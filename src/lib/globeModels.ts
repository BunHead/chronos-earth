/**
 * globeModels.ts — STAGE E: the monuments stand on the living Earth.
 *
 * Places the exported .glb fleet (public/models/, built by
 * scripts/export-models.mjs from the same buildModel() recipes as the
 * viewer) directly on the Cesium globe: clamped to the ground, scaled to
 * true metres via the fit table, facing their calibrated bearings, appearing
 * as you fly below ~80 km — and obeying the TIMELINE: a monument stands only
 * after it is built (and Atlantis only until she drowns).
 *
 * HEADING CONVERSION (the trap the Stage E brief flags): our models author
 * the front at local +Z, and fitFor().facingDeg stores the three.js
 * rotation θ where the front faces compass bearing B = 180 − θ. Cesium's
 * headingPitchRollQuaternion uses a north-west-up local frame and glTF's
 * y-up→z-up lift, which leaves glTF +Z pointing EAST at heading 0 — so
 * heading = B − 90 = 90 − θ. GLOBE_HEADING_CAL is the one knob to turn if
 * the Captain's Westminster check reads otherwise.
 */
import { isDrapedModel, drapePlacement, drapeStatus, drapeUri, requestDrape, resetDrapes } from './gwDrape';
import { hwStockSuffix } from './hwStages';
import WESTMINSTER_PLAN from '../data/westminster-plan.json';
import BUCKINGHAM_PLAN from '../data/buckingham-plan.json';
import { periodGround, periodTrees, PERIOD_GROUND_UNTIL } from './buckinghamGround';
import * as Cesium from 'cesium';
import { isRemadeArchetype } from './archetypeNote';
import { ANGKOR, KHAZNEH, KHAZNEH_CLIP, KHAZNEH_COURT, PARTHENON, TAJ } from './iconDims';
import { embedMetres, finishesWithin, footingHeight, GROUND_WAIT_MS } from './archetypeGround';
import { fitFor, curatedCovers } from './monumentFit';
import { eclipseLightFactor } from './eclipseDim';
import { yearToYearsBP, yearsBPToYear } from './timeScale';
import { loadReview, loadLocalTransforms, type ModelTransform } from './review';
import { STAGE_TABLE, buildStages, stageFor } from './stageTable';
import { GREAT_WALL_SINK_M } from './landmarkMesh';
import { isBuilderActive, sitePlanNear, supplantSitePlans } from './sitePlanRender';
import MESO_TEMPLES from '../data/meso-temples.json';
import { budgetTier } from './renderTier';
import { isLite, lightModelName, preferSmallModels } from './liteMode';
import { startMingWall, updateMingWall } from './mingWallLine';
import { ATLANTIS_CENTRE, ATLANTIS_LOAD_M, ATLANTIS_REVEAL_M, chuteRibbons, estuaryRibbon, riverRibbons } from './atlantisVision';
import { cityShader } from './atlantisCityShader';
import { shareModel } from './shareModel';
import { createModelLoadWatch, type LoadState, type ModelLoad, type ModelLoadWatch } from './modelLoadWatch';

/** Calibration trim for the heading conversion — adjust ONCE, off Westminster. */
const GLOBE_HEADING_CAL = 0;

/** Models appear when the camera is nearer than this (metres). */
const REVEAL_DISTANCE = 80_000;
/** The parts of "Plato's Atlantis, imagined": shown only with the vision on. */
const isVision = (p: Pick<Placement, 'model'>) => p.model === 'rings' || p.model === 'atlantis-falls';

interface Placement {
  model: string;
  title: string;
  lat: number;
  lon: number;
  /** Signed year the monument rises. */
  builtYear: number;
  /** Optional signed year it leaves the world (Atlantis drowns). */
  endYear?: number;
  /** Optional signed year it becomes the ruin we know — from then on the
   * timeline shows the exported `{model}-ruin.glb` instead. */
  ruinYear?: number;
  /** Years of CONSTRUCTION before builtYear — the monument rises course by
   * course over this span, swapping through exported `{model}-b30/-b60/-b90`
   * stages before standing complete at builtYear. */
  buildYears?: number;
  /** Metres to sink the model below the clamped ground — for a model that
   * carries its own landform (Machu Picchu's ridge), so it sits INTO the real
   * terrain instead of standing on it as a raised plinth. The maker's upM trim
   * still adds on top. */
  sinkM?: number;
  /** Optional [from, until) signed years the monument lies BURIED and is not
   * shown — the Terracotta Army, burned and buried in 206 BCE, dug up 1974. */
  buried?: [number, number];
  /** Patches of plain ground laid over the satellite photo until the photo
   * comes TRUE. The photo is today's site, so at a stand-alone monument its
   * stones showed through a half-built Stonehenge, and Giza's pyramids and
   * Stonehenge's circle stood in the photo long BEFORE they were built (the
   * Captain, 11 Oct 2026). Covered from the dawn of time until the ruin date
   * (the ruin model stands on the real photo), or the build date for a
   * monument with no ruin. Each patch is [lat, lon, radius m] in the ground's
   * own colour, sampled from the rendered photo. City monuments get none: the
   * whole city around them is a modern photo anyway. until 'built': a SOLID
   * finished model hides the photo's monument by itself (Giza's pyramids sit
   * on the real ones to ~20 m, measured top-down), so cover only until it
   * stands complete — not around it for 4,000 years. */
  cover?: { rgb: [number, number, number]; at: Array<[number, number, number]>;
    /** When the photo comes true: the build year ('built') or a year of its own. */
    until?: 'built' | number;
    /** Exact plan-shaped patches instead of discs: rings of [lat, lon]. */
    poly?: Array<Array<[number, number]>>;
    /** A colour per poly ring (falls back to rgb): e.g. a gravel forecourt. */
    polyRgb?: Array<[number, number, number] | undefined>;
    /** An alpha (0-1) per poly ring, for feathered edges that fade into the
     * photo (Buckingham's period lawn and roads); solid otherwise. */
    polyAlpha?: Array<number | undefined>;
    /** A year window per poly ring, inside the cover's own: shown from
     * polyFrom[i] and only before polyUntil[i] (the cover's `until` otherwise).
     * Buckingham's period ground goes when the Memorial's roads come (1911). */
    polyFrom?: Array<number | undefined>;
    polyUntil?: Array<number | undefined>;
    /** Drape these rings on the terrain even on a `flat` cover: a long road
     * (the old Mall, Constitution Hill) runs over too much rise for one sheet. */
    polyDrape?: boolean[];
    /** Period trees on the cover ([lat, lon, crown radius m, height m, leaf
     * tone]), standing until treesUntil (Buckingham's park before the Memorial). */
    trees?: Array<[number, number, number, number, number?]>;
    treesUntil?: number;
    /** Lay the poly rings flat FLAT_COVER_M above the ground at their centre
     * instead of draping them (terrain classification). A draped patch whose
     * edge meets ground dropping to a river draws its shadow volume as thin
     * vertical streaks down into the water (Westminster's embankment, 19 Oct
     * 2026); a flat sheet has no volume. Only for a level site. */
    flat?: boolean };
  /** Radius (m) of the ring whose ground the monument stands on — default
   * half its width + 40 m. Giza's model is the whole 1 km plateau but anchors
   * at Khufu, so it reads the plateau round Khufu, not the Nile-side edge. */
  baseRingM?: number;
  /** [E–W, N–S] metres of TERRAIN to cut away and floor flat (in the cover
   * colour) until builtYear. The terrain is a surface model that holds the real
   * pyramids themselves (THE BUMP, below): before and while one is built, its
   * 140 m terrain hill stood there under the half-built course (the Captain's
   * Giza redo, 15 Oct 2026). Square, north-aligned, centred on lat/lon. */
  clipM?: [number, number];
  /** The cut's outline as a [lat, lon] ring, where a square will not do (the
   * Khazneh: only the court before its front, not the cliff it is cut into). */
  clipRing?: Array<[number, number]>;
  /** Read the ground at this one [lat, lon] instead of a ring round the model:
   * for a front at the foot of a cliff, where a ring is mostly cliff. */
  groundAt?: [number, number];
  /** Keep the clipM cut at every date, not only until builtYear (the great
   * pyramids: the surface model's hill pokes through their stripped ruins). */
  clipAlways?: boolean;
  /** Added on the fly by ensurePlacement (a site visited on the globe), not
   * from the curated list — a curated placement at the same spot replaces it. */
  generic?: boolean;
}

// The Giza pyramids and queens' pyramids (see PLACEMENTS). built = complete;
// buildYears = the rise before it; clip = the square of terrain hill cut away
// until then (base + ~30 m: the surface model's hill spreads past the stone).
/** The Giza plateau's sand as the satellite photo shows it. */
export const GIZA_SAND: [number, number, number] = [200, 177, 134];
const GIZA_PYRAMIDS: Array<{ model: string; title: string; lat: number; lon: number; built: number; buildYears?: number; ring?: number; clip: number; cover: number; always?: boolean }> = [
  { model: 'giza-khufu', title: 'Pyramid of Khufu', lat: 29.97917, lon: 31.13421, built: -2566, buildYears: 23, ring: 175, clip: 262, cover: 170 , always: true },
  { model: 'giza-khafre', title: 'Pyramid of Khafre', lat: 29.97599, lon: 31.13074, built: -2532, buildYears: 26, ring: 165, clip: 246, cover: 160 , always: true },
  // Menkaure's present-day stage (giza-menkaure-ruin, from 1356) is a REAL SCAN
  // (26 Oct 2026): 'Pyramid of Menkaure' by PolarNick239, CC BY 4.0, cropped to
  // 104 m round the apex, scaled to the 61 m it stands today (faces 51.9 deg), north
  // set from the 1196 breach on the north face. Built in true metres, so seat()'s
  // scale stays 1 against the in-house base. Earlier stages stay in-house.
  { model: 'giza-menkaure', title: 'Pyramid of Menkaure', lat: 29.97251, lon: 31.12826, built: -2503, buildYears: 29, ring: 95, clip: 132, cover: 90 , always: true },
  // The queens' pyramids east of Khufu (Khufu's reign) and south of Menkaure.
  { model: 'giza-queen', title: 'Pyramid G1-a (Hetepheres I)', lat: 29.97887, lon: 31.13621, built: -2570, clip: 68, cover: 38 },
  { model: 'giza-queen', title: 'Pyramid G1-b (Meritites I)', lat: 29.97834, lon: 31.13621, built: -2570, clip: 68, cover: 38 },
  { model: 'giza-queen', title: 'Pyramid G1-c (Henutsen)', lat: 29.97788, lon: 31.1362, built: -2566, clip: 64, cover: 36 },
  { model: 'giza-queen', title: 'Pyramid G3-a', lat: 29.97162, lon: 31.1283, built: -2510, clip: 60, cover: 34 },
  { model: 'giza-queen-step', title: 'Pyramid G3-b', lat: 29.97163, lon: 31.12781, built: -2510, clip: 44, cover: 26 },
  { model: 'giza-queen-step', title: 'Pyramid G3-c', lat: 29.97162, lon: 31.12734, built: -2510, clip: 44, cover: 26 },
];
/** The Sphinx stands in her hollow, ~20 m below the plateau: her ring is read
 * INSIDE the enclosure, not out on the plateau rim round it. */
const SPHINX_RING_M = 46;
/** The Tower of London's walled area (OSM way 370870741), grassed over until
 * Henry III's curtain walls (1240): the photo holds today's castle. */
const TOWER_OF_LONDON_COVER: Array<[number, number]> = [[51.507724,-0.077822],[51.507676,-0.077899],[51.507744,-0.077903],[51.507742,-0.077967],[51.507739,-0.078021],[51.507766,-0.078052],[51.507797,-0.078029],[51.5078,-0.077975],[51.507837,-0.077952],[51.507864,-0.077984],[51.507895,-0.077961],[51.507898,-0.077907],[51.507969,-0.077841],[51.508394,-0.077583],[51.508878,-0.077304],[51.508916,-0.077306],[51.508953,-0.077284],[51.508984,-0.077239],[51.508997,-0.077183],[51.509,-0.077125],[51.508992,-0.077067],[51.509111,-0.075701],[51.508879,-0.074837],[51.508869,-0.074761],[51.508875,-0.07469],[51.508858,-0.074615],[51.508822,-0.074556],[51.50878,-0.074528],[51.508742,-0.074521],[51.508702,-0.074534],[51.508672,-0.074564],[51.508651,-0.074609],[51.508374,-0.074668],[51.508339,-0.074615],[51.507298,-0.07478],[51.50721,-0.074662],[51.507172,-0.074804],[51.507179,-0.074985],[51.507157,-0.075054],[51.507192,-0.075348],[51.507193,-0.075372],[51.5072,-0.075541],[51.507178,-0.075565],[51.507204,-0.075639],[51.507448,-0.076736],[51.507434,-0.076757],[51.507367,-0.076791],[51.507358,-0.076784],[51.507347,-0.076786],[51.507339,-0.076795],[51.507335,-0.07681],[51.507335,-0.076826],[51.50734,-0.07684],[51.507349,-0.076848],[51.507359,-0.076848],[51.507429,-0.077138],[51.507422,-0.07715],[51.50742,-0.077165],[51.507423,-0.07718],[51.50743,-0.077191],[51.507439,-0.077195],[51.507449,-0.077192],[51.507457,-0.077181],[51.50746,-0.077166],[51.507458,-0.07715],[51.507676,-0.077625]];

/** The three causeways from each pyramid's mortuary temple down to its valley
 * temple, DRAPED on the terrain (the old one was a beam 14 m in the air). Ends
 * from OpenStreetMap: the temples' footprints and Khufu's causeway path (way
 * 354844304, as far as it is traced before the village covers it). Widths are
 * approximate. Drawn from completion until the photo's own remains take over. */
const GIZA_CAUSEWAYS: Array<{ from: number; widthM: number; lonLat: number[] }> = [
  { from: -2566, widthM: 10, lonLat: [31.13538, 29.97917, 31.135905, 29.979196, 31.136046, 29.979208, 31.136246, 29.979239, 31.136442, 29.979308, 31.136568, 29.979361, 31.137079, 29.979467, 31.137932, 29.979647] },
  { from: -2532, widthM: 5, lonLat: [31.133104, 29.975992, 31.138066, 29.974745] },
  { from: -2503, widthM: 5, lonLat: [31.129813, 29.97249, 31.1361, 29.972507] },
];
const CAUSEWAY_UNTIL = 1356;
/** The Stonehenge Avenue (c. 2400–2200 BCE): its two banks, ~14 m apart,
 * DRAPED on the terrain so they follow the real ground down into Stonehenge
 * Bottom. Only the straight first leg — 530 m NE from the entrance along the
 * solstice axis (49.9°) — is drawn; the rest of its 2.8 km to the Avon bends
 * east and is left to the photo. */
/** Today's palace, traced from OpenStreetMap (westminster-plan.json), as lat/lon
 * rings: the photo of Barry's palace is covered exactly to its own outline,
 * so before 1860 no disc of plain ground spills over Old Palace Yard or the river. */
const WESTMINSTER_COVER: Array<Array<[number, number]>> = (() => {
  const k = 111320 * Math.cos((51.4995 * Math.PI) / 180);
  const ll = (r: number[][]) => r.map(([x, y]) => [51.4995 + y / 110574, -0.1248 + x / k] as [number, number]);
  return [WESTMINSTER_PLAN.outer, ...Object.values(WESTMINSTER_PLAN.parts)].map(ll);
})();

/** Today's palace and the Victoria Memorial with its gardens, traced from
 * OpenStreetMap (buckingham-plan.json), as lat/lon rings for the photo cover;
 * the third ring is the forecourt inside Webb's 1911 railings, whose modern
 * pink gravel and parade lines showed in the photo before 1913 (19 Oct 2026). */
export const BUCKINGHAM_COVER: Array<Array<[number, number]>> = (() => {
  const k = 111320 * Math.cos((51.5014 * Math.PI) / 180);
  const ll = (r: number[][]) => r.map(([x, y]) => [51.5014 + y / 110574, -0.1419 + x / k] as [number, number]);
  const m = BUCKINGHAM_PLAN.memorial;
  const cx = m.reduce((a, p) => a + p[0], 0) / m.length;
  const cy = m.reduce((a, p) => a + p[1], 0) / m.length;
  const disc = Array.from({ length: 32 }, (_, i) => [cx + 37 * Math.cos((i * Math.PI) / 16), cy + 37 * Math.sin((i * Math.PI) / 16)]);
  return [BUCKINGHAM_PLAN.outer, disc, ...periodGround().map(([r]) => r), BUCKINGHAM_PLAN.railings].map(ll);
})();
/** Per ring: the palace patch, the Memorial disc (1911-13 only), the period
 * ground (before 1911), then the gravel forecourt on top. */
const BUCKINGHAM_GROUND = periodGround();
const BUCKINGHAM_POLY_RGB = [undefined, undefined, ...BUCKINGHAM_GROUND.map(([, c]) => c), [150, 140, 118] as [number, number, number]];
const BUCKINGHAM_POLY_ALPHA = [undefined, undefined, ...BUCKINGHAM_GROUND.map(([, , a]) => a)];
const BUCKINGHAM_POLY_FROM = [undefined, PERIOD_GROUND_UNTIL];
const BUCKINGHAM_POLY_UNTIL = [undefined, undefined, ...BUCKINGHAM_GROUND.map(() => PERIOD_GROUND_UNTIL)];
const BUCKINGHAM_POLY_DRAPE = [false, false, ...BUCKINGHAM_GROUND.map(() => true)];
const BUCKINGHAM_TREES: Array<[number, number, number, number, number]> = periodTrees().map(([x, y, r, h, tone]) => [
  51.5014 + y / 110574, -0.1419 + x / (111320 * Math.cos((51.5014 * Math.PI) / 180)), r, h, tone,
]);

const STONEHENGE_AVENUE: Array<{ from: number; until: number; widthM: number; lonLat: number[] }> = [
  { from: -2300, until: 400, widthM: 4, lonLat: [-1.825607, 51.179295, -1.819798, 51.182362] },
  { from: -2300, until: 400, widthM: 4, lonLat: [-1.825478, 51.179199, -1.819668, 51.182266] },
];
const STONEHENGE_BARROWS = [
  { title: 'Bell barrow 100 m east of Stonehenge', lat: 51.1786, lon: -1.82365 }, // Q17673274
  { title: 'Bowl barrow 230 m west of Stonehenge', lat: 51.1786, lon: -1.83063 }, // Q17673197
  { title: 'Bowl barrow 300 m WSW of Stonehenge', lat: 51.1779, lon: -1.83135 }, // Q17673316
  { title: 'Bowl barrow 650 m SSE of Stonehenge', lat: 51.173, lon: -1.82108 }, // Q17672522
];

// The MVP fleet — the same marquee sites the Workshop calibrated.
const PLACEMENTS: Placement[] = [
  // WHOLE SITES (the Captain, 10 Oct 2026): each great temple its own true-
  // metre model on its own patch of ground, from scripts/build-meso-site.mjs;
  // the rest of the site is a ground-hugging plan (public/data/siteplans).
  // Each site's recipe sets when it became the ruin (Tikal: abandoned c. AD 900).
  ...(MESO_TEMPLES as Array<{ model: string; title: string; lat: number; lon: number; builtYear: number; ruinYear?: number; buried?: [number, number] }>).map((t) => ({
    model: t.model, title: t.title, lat: t.lat, lon: t.lon, builtYear: t.builtYear, ruinYear: t.ruinYear ?? 900,
    ...(t.buried ? { buried: t.buried } : {}),
  })),
  // ruinYear: when the monument became the ruin we know — the casing goes
  // to Cairo's mosques, the earthquake fells the Colosseum's south ring,
  // the Venetian shell guts the Parthenon, the sarsens topple.
  // THE GIZA PYRAMIDS, one true-metre model each (the Captain, 15 Oct 2026), so
  // each stands on its OWN ground — the plateau falls ~45 m from Khafre down to
  // the Sphinx, and the old single 1 km plateau model (still exported as
  // giza*.glb for the 3D viewer) could only sit right at one point.
  // Centres: the OpenStreetMap footprints (ways 4420397 / 4420396 / 4420398 and
  // the queens' ways), which agree with Wikipedia's coordinates to ~10–40 m
  // and match the satellite photo they were traced from. Each rises in its own
  // king's reign (Wikipedia, conventional dates): Khufu c. 2589–2566 BCE,
  // Khafre c. 2558–2532, Menkaure c. 2532–2503. The casing was stripped for
  // Cairo after the 1303 earthquake; 1356 (Sultan Hasan's works) is the date
  // the stripped cores take over.
  ...GIZA_PYRAMIDS.map((g) => ({
    model: g.model, title: g.title, lat: g.lat, lon: g.lon, builtYear: g.built,
    // The queens' ruins are left to the photo's own surface model (it holds them
    // as they stand): a ruin model on top of that hill read as stacked beige
    // blocks by Khufu (the PR #12 review). The great three keep their ruins.
    ...(g.always ? { ruinYear: 1356 } : { endYear: 1356 }),
    ...(g.buildYears ? { buildYears: g.buildYears } : {}),
    ...(g.ring ? { baseRingM: g.ring } : {}),
    clipM: [g.clip, g.clip] as [number, number],
    ...(g.always ? { clipAlways: true } : {}),
    // The plateau's own sand as the photo shows it round the pyramids (sampled
    // on the globe, 19 Oct 2026), so the patch over today's pyramids, and the
    // cut floor under it, sink into the desert instead of reading as cream slabs.
    cover: { rgb: GIZA_SAND, at: [[g.lat, g.lon, g.cover] as [number, number, number]], until: 'built' as const },
  })),
  // The Great Sphinx stands as her OWN model at her true coordinates — SE of and
  // lower than the pyramids — so she clamps to her own (lower) ground and sits in
  // her hollow instead of floating at plateau height baked into the flat giza
  // model. Carved under Khafre, ~2500 BCE. (The plateau model no longer draws its
  // own Sphinx — see Monument3D 'giza'.)
  { model: 'sphinx', title: 'Great Sphinx of Giza', lat: 29.9753, lon: 31.1376, builtYear: -2500, baseRingM: SPHINX_RING_M,
    cover: { rgb: [214, 192, 148], at: [[29.97526, 31.13758, 50]], until: 'built' } },
  // REAL SCANS (24 Oct 2026), true metres with north = -Z baked in, so scale 1:
  // Göbekli Tepe's main excavation (enclosures A–D; photogrammetry by rmark,
  // CC BY 4.0) and Pumapunku's Plataforma Lítica (drone scan by NeoTec, CC BY
  // 4.0). Karahan Tepe and Gunung Padang keep the tpillars / megalith archetypes.
  // The excavation (under the shelter roof) is ~18 m N, ~4 m W of the site pin, read
  // off the satellite photo on the globe.
  { model: 'gobekli-scan', title: 'Göbekli Tepe', lat: 37.22322, lon: 38.92245, builtYear: -9500 },
  { model: 'pumapunku-scan', title: 'Pumapunku', lat: -16.56139, lon: -68.67944, builtYear: 550 },
  // REAL SCAN (26 Oct 2026): Karahan Tepe's main excavation (drone photogrammetry
  // by 333DDD-oficial, CC BY 4.0), centred on round building Str. AD, read off the
  // satellite photo ~100 m N / 80 m E of the site pin. Its own model, so Göbekli's
  // scan is untouched; the tpillars archetype is suppressed here (curated, < 1 km).
  { model: 'karahan-scan', title: 'Karahan Tepe', lat: 37.0925, lon: 39.30361, builtYear: -9400 },
  // REAL SCAN (26 Oct 2026): the Nazca Lines Hummingbird geoglyph (photogrammetry by
  // juanbrualla, CC BY 4.0), cropped to the bird and its plateau, set north-up and
  // centred on the figure by matching the scan to the satellite photo. Nazca period
  // geoglyph (c. 500 BCE-500 CE); 1.5 km from the 'Nazca Lines' site pin.
  { model: 'nazca-hummingbird-scan', title: 'Nazca Hummingbird', lat: -14.69208, lon: -75.14883, builtYear: -100 },
  // The Colosseum pin uses the true-metre 'colosseum' model only (issue #172).
  // Other amphitheatres keep the stylised 'amphitheatre' archetype.
  { model: 'colosseum', title: 'Colosseum', lat: 41.8902, lon: 12.4922, builtYear: 80, ruinYear: 1349, buildYears: 10 },
  // The Parthenon in true metres on its OpenStreetMap line (components/parthenon.ts).
  // Its bearing and size are the map's; the satellite photo puts the same temple
  // about 10 m east and 9 m north of the map's outline (read off the globe, 23
  // Dec 2026), so it stands there, over the photo's own ruin and not beside it.
  { model: 'parthenon', title: 'Parthenon', lat: PARTHENON.lat + 0.00008, lon: PARTHENON.lon + 0.000114, builtYear: -438, ruinYear: 1687,
    baseRingM: 45 }, // on the Acropolis: a wider ring falls off its cliffs
  // ruinYear 400 CE is an ESTIMATE, not a recorded date: the stones fell and
  // were taken over millennia, unrecorded until the falls of 1797 and 1900.
  // The last sourced use is late-4th-century Roman coins and pottery — still
  // a ceremonial site (2008 excavation). It was 1500 BCE (the end of building
  // work), which showed the ruin through the whole Bronze and Iron Ages.
  // STONEHENGE AS A WHOLE SITE OVER TIME (the Captain, 18 Oct 2026), true
  // metres — stonehengeSite.ts, staged by STAGE_TABLE['stonehenge-site'].
  { model: 'stonehenge-site', title: 'Stonehenge', lat: 51.1789, lon: -1.8262, builtYear: -1900, ruinYear: 400,
    cover: { rgb: [64, 91, 52], at: [[51.1789, -1.8262, 26]] } },
  // A few of the round barrows nearest the stones (Bronze Age, c. 2200–1500
  // BCE; here all from 1900 BCE). Positions: Wikidata / Historic England
  // scheduling records. Representative, not the whole cemetery.
  ...STONEHENGE_BARROWS.map((b) => ({ model: 'round-barrow', title: b.title, lat: b.lat, lon: b.lon, builtYear: -1900 })),
  { model: 'cathedral', title: 'Notre-Dame de Paris', lat: 48.853, lon: 2.3499, builtYear: 1345 },
  // The Paris trio — all of Paris standing together from 1989 onward.
  { model: 'eiffel', title: 'Eiffel Tower', lat: 48.8584, lon: 2.2945, builtYear: 1889 },
  { model: 'arc-triomphe', title: 'Arc de Triomphe', lat: 48.8738, lon: 2.295, builtYear: 1836 },
  // The model includes Pei's glass pyramid, so it stands from the pyramid's
  // year — an 1800s Louvre without it would be the honest earlier form.
  // Pinned on the pyramid (48°51′40″N 2°20′08″E), the middle of the model's
  // Cour Napoléon; the old pin (48.8606, 2.3376) stood the U ~130 m east, over
  // the Cour Carrée (geo plan render, modeller sweep 29 Dec 2026).
  { model: 'louvre', title: 'Louvre', lat: 48.8611, lon: 2.3357, builtYear: 1989 },
  // The whole palace through time (westminsterSite.ts): Westminster Hall from
  // 1097, the medieval palace, the 1834 fire, Barry & Pugin's rebuild. The photo
  // is today's palace, so it is covered until the Victoria Tower is done.
  { model: 'westminster-site', title: 'Palace of Westminster', lat: 51.4995, lon: -0.1248, builtYear: 1860,
    cover: { rgb: [98, 102, 84], at: [], poly: WESTMINSTER_COVER, until: 'built', flat: true } },
  // The whole palace through time (buckinghamSite.ts): Buckingham House 1703,
  // Nash, Blore's East Front, the Victoria Memorial and Webb's 1913 front. The
  // photo is today's palace, so it is covered to its own outline until 1913.
  { model: 'buckingham-site', title: 'Buckingham Palace', lat: 51.5014, lon: -0.1419, builtYear: 1913,
    cover: { rgb: [86, 98, 70], at: [], poly: BUCKINGHAM_COVER, polyRgb: BUCKINGHAM_POLY_RGB, polyAlpha: BUCKINGHAM_POLY_ALPHA,
      polyFrom: BUCKINGHAM_POLY_FROM, polyUntil: BUCKINGHAM_POLY_UNTIL, polyDrape: BUCKINGHAM_POLY_DRAPE,
      trees: BUCKINGHAM_TREES, treesUntil: PERIOD_GROUND_UNTIL, until: 'built', flat: true } },
  { model: 'london-eye', title: 'London Eye', lat: 51.5033, lon: -0.1196, builtYear: 2000 },
  // The London expansion.
  // Tower Bridge in true metres on its OSM plan (towerBridgeSite.ts): piers,
  // towers, bascules, walkways, suspension chains and shore towers, from 1894,
  // repainted 1977 and 2010. No ground patch: the river is the photo's own.
  { model: 'tower-bridge-site', title: 'Tower Bridge', lat: 51.5055, lon: -0.0754, builtYear: 1894 },
  // St Paul's in true metres (stPaulsSite.ts): Old St Paul's (1087, spire
  // 1221-1561, burned 1666), then Wren's cathedral on its OSM plan (1697, dome 1710).
  { model: 'st-pauls-site', title: "St Paul's Cathedral", lat: 51.5138, lon: -0.0984, builtYear: 1087 },
  // The Tower of London in true metres on its OSM plan (towerOfLondonSite.ts),
  // phased from William's timber fort (1067) to today.
  { model: 'tower-of-london-site', title: 'Tower of London', lat: 51.5081, lon: -0.0759, builtYear: 1067,
    cover: { rgb: [96, 106, 76], at: [], poly: [TOWER_OF_LONDON_COVER], until: 1240 } },
  { model: 'shard', title: 'The Shard', lat: 51.5045, lon: -0.0865, builtYear: 2012 },
  { model: 'gherkin', title: '30 St Mary Axe (The Gherkin)', lat: 51.5145, lon: -0.0803, builtYear: 2003 },
  { model: 'opera-house-site', title: 'Sydney Opera House', lat: -33.8568, lon: 151.2153, builtYear: 1973 },
  // Built for Pachacuti c.1450; abandoned by c.1572, as the Inca state fell to
  // the Spanish — the thatch went, the stone stayed: the ruin we know.
  // It carries its OWN ridge (DEM, terraced), so it is sunk into the real
  // terrain: its base is 2385 m and the globe's ground at the pin is 2439 m
  // (ArcGIS, sampled 2026-09-24) — 51 m down leaves its terraces ~3 m proud of
  // the real slope and lets its forest collar run into the real flanks.
  { model: 'machu-picchu', title: 'Machu Picchu', lat: -13.163, lon: -72.545, builtYear: 1450, ruinYear: 1572, sinkM: 51 },
  // Edinburgh Castle carries its OWN Castle Rock (components/edinburghCastle.ts):
  // its lowest point is the gardens' level, and its ground at the pin (the
  // middle ward) stands 55 m above that. Sinking it 55 m puts that ward on the
  // real ground at the pin, whatever the terrain's resolution there, and lets
  // the model's crag run down into the real slopes. Stages by date in
  // STAGE_TABLE, from the hillfort to today.
  { model: 'edinburgh-castle', title: 'Edinburgh Castle', lat: 55.9486, lon: -3.2008, builtYear: -900, sinkM: 55 },
  // The Royal Mile, Castlehill to the Netherbow (components/royalMile.ts). Its
  // lowest point is 55 m above the sea (the foot of its viewer-only ridge,
  // left out of the .glb); the street at the pin, beside St Giles', is about
  // 89 m. Sinking it 34 m puts the street on the real ground at the pin; the
  // lands' feet run down into the real slopes. Stages by date in STAGE_TABLE,
  // from David I's burgh (c. 1130) to today.
  { model: 'royal-mile', title: 'Royal Mile', lat: 55.9495, lon: -3.191, builtYear: 1130, sinkM: 34 },
  // The Canongate, Netherbow to Holyrood (components/canongate.ts), at
  // Wikidata's point for the street (Q4251125). Its lowest point is 38 m above
  // the sea (the foot of its viewer-only ground, left out of the .glb); the
  // street at the pin is about 50 m. Sinking it 12 m puts the street on the
  // real ground at the pin. Its west edge meets the Royal Mile model's east
  // edge at the Netherbow. Stages by date in STAGE_TABLE, from the abbey's
  // founding (1128) to today.
  { model: 'canongate', title: 'Canongate', lat: 55.9518, lon: -3.1777, builtYear: 1128, sinkM: 12 },
  // Neuschwanstein carries its OWN ridge (components/neuschwanstein.ts): its
  // courtyard at the pin stands 80 m over the model's lowest point, so sinking
  // it 80 m puts the courtyard on the real ground at the pin and lets the
  // model's slopes run into the real ones. Stages by date in STAGE_TABLE.
  { model: 'neuschwanstein', title: 'Neuschwanstein Castle', lat: 47.5576, lon: 10.7498, builtYear: 1100, sinkM: 80 },
  // Nottingham Castle carries its OWN Castle Rock (components/nottinghamCastle.ts):
  // the mansion's terrace at the pin stands 40 m over the model's lowest point
  // (the foot of the south cliff), so sinking it 40 m puts the terrace on the
  // real ground at the pin and lets the cliffs run into the real slopes.
  // Stages by date in STAGE_TABLE, from the timber castle of 1068 to today.
  { model: 'nottingham-castle', title: 'Nottingham Castle', lat: 52.9495, lon: -1.1545, builtYear: 1068, sinkM: 40 },
  // Chesterfield's Crooked Spire (components/crookedSpire.ts): the parish church
  // in true metres with the pin in the middle of the crossing tower, under the
  // spire. Esri's photo of it is taken at a slant (the spire lies 40 m along the
  // ground), so the model stands on the FOOT of the walls, as Esri's map draws
  // them. Stages by date in STAGE_TABLE, from the building site of 1234 to today.
  { model: 'crooked-spire', title: 'Chesterfield Crooked Spire', lat: 53.23623, lon: -1.42431, builtYear: 1234 },
  // Chatsworth House carries the ground it stands on (components/chatsworth.ts):
  // the south lawn's level is 5 m over the model's underside, so sinking it 5 m
  // puts that lawn on the real ground at the pin (the middle of the main
  // block). The west garden is lower, as it really is. Stages by date in
  // STAGE_TABLE, from Bess of Hardwick's house going up in 1553 to today.
  { model: 'chatsworth', title: 'Chatsworth House', lat: 53.2272, lon: -1.6117, builtYear: 1553, sinkM: 5 },
  // Bolsover Castle (components/bolsoverCastle.ts), in true metres round the
  // Wikidata point (in the Great Court). Laid on the walls' feet as Esri's map
  // draws them; the photo's roofs lean about 4 m west. Stages by date in
  // STAGE_TABLE, from the Peverel earthworks (c. 1100) to today. Sunk 1 m: the
  // walls carry footings below the court so the scarp side does not float.
  { model: 'bolsover-castle', title: 'Bolsover Castle', lat: 53.2307, lon: -1.29611, builtYear: 1100, sinkM: 1 },
  // Hardwick Hall and the Old Hall beside it (components/hardwickHall.ts): the
  // pin is the middle of the New Hall's main block. The Old Hall's basement is
  // carried 4 m below the New Hall's level (the ground falls west of it), so the
  // model's underside is 4 m down and it is sunk 4 m. Stages by date in
  // STAGE_TABLE, from Bess rebuilding the Old Hall (c. 1587) to today.
  { model: 'hardwick-hall', title: 'Hardwick Hall', lat: 53.16883, lon: -1.30874, builtYear: 1587, sinkM: 4 },
  // Wollaton Hall (components/wollatonHall.ts), turned in its own code to face
  // as it really does (entrance front to bearing 319). The pin is the middle
  // of the house's feet, read off Esri's photo and topo map (Wikipedia gives
  // 52.9480, −1.2096). Its lowest point is the basement, 2 m below the
  // ground at the walls' feet, so it sinks 2 m. Stages by date in STAGE_TABLE.
  { model: 'wollaton-hall', title: 'Wollaton Hall', lat: 52.948, lon: -1.2096, builtYear: 1580, sinkM: 2 },
  // Derby Cathedral (components/derbyCathedral.ts), in true metres round the
  // Wikidata point (inside the body), laid on the walls' feet as Esri's map
  // draws them. The model's y = 0 is the ground at the east end, about 1 m
  // below the pin's ground (the street falls east to Full Street), so it is
  // sunk 1 m. Stages by date in STAGE_TABLE, from the tower going up (1510).
  { model: 'derby-cathedral', title: 'Derby Cathedral', lat: 52.9248, lon: -1.4773, builtYear: 1510, sinkM: 1 },
  // Peveril Castle carries its OWN crag (components/peverilCastle.ts), in true
  // metres round Wikipedia's point in the bailey (53.34028, -1.77722), with
  // OpenStreetMap's walls placed as published (ODbL; no shift onto any aerial
  // photo, and no Esri imagery used: see its header). Its y = 0 is 190 m
  // above sea level and the bailey at the pin is 265.4 m (AWS Terrain Tiles),
  // so sinking it 75.4 m puts its ground on the real ground at the pin. Only
  // the crag's top goes to the globe: the falls round it are viewer-only.
  // Attached to the existing pin (cur-peveril-castle, from 1086). Stages by
  // date in STAGE_TABLE, from the Norman castle to today's ruin.
  { model: 'peveril-castle', title: 'Peveril Castle', lat: 53.34028, lon: -1.77722, builtYear: 1086, sinkM: 75.4 },
  // Haddon Hall carries its OWN slope and garden (components/haddonHall.ts),
  // in true metres round Wikipedia's point (53.1939, -1.6498, inside the
  // house), with OpenStreetMap's plan placed as published (ODbL; no aerial
  // photo used). Its y = 0 is 106 m above sea level and the ground at the pin
  // is 126.8 m (AWS Terrain Tiles), so sinking it 20.8 m puts its ground on
  // the real ground at the pin. Attached to the existing pin (cur-haddon-hall,
  // from 1087); the model itself stands from c. 1370 (STAGE_TABLE).
  // Hadrian's Wall: one real stretch at Sewingshields, Turret 35A to Turret 33B
  // (components/hadriansWall.ts), in true metres round a point on the Wall line;
  // the app's pin (Q57357, 55.0242, -2.2925) lies 450 m SSE of it. Like the Great
  // Wall sections it is DRAPED on the globe's own terrain (lib/gwDrape.ts);
  // sinkM (its baked ground at the origin) is only the fallback. Stages by date
  // in STAGE_TABLE, from c. 122 to today.
  { model: 'hadrians-wall', title: "Hadrian's Wall", lat: 55.0272, lon: -2.2971, builtYear: 122, sinkM: 45.4 },
  { model: 'haddon-hall', title: 'Haddon Hall', lat: 53.1939, lon: -1.6498, builtYear: 1370, sinkM: 20.8 },
  // The White House (components/whiteHouse.ts), in true metres round the main
  // block's centroid in OpenStreetMap (ODbL; no aerial photo used to place it).
  // Its y = 0 is the lowest ground, at the new East Wing's south end (about
  // 14.2 m above sea level, AWS Terrain Tiles); the ground at the pin is about
  // 18.1 m (the south lawn at the house 16.2 m, the north lawn 18.5-19 m), so
  // it is sunk 4 m and the house's foundations go into the ground. New pin
  // cur-white-house (scripts/add-white-house.mjs). Stages by date in STAGE_TABLE.
  { model: 'white-house', title: 'The White House', lat: 38.897674, lon: -77.036553, builtYear: 1792, sinkM: 4 },
  // THE TERRACOTTA ARMY, Pit 1 (the Captain, 8 Oct 2026). Shown painted and
  // complete, roof cut away, from c. 210 BCE; the pits were burned and caved
  // in by 206 BCE (traditionally blamed on Xiang Yu's rebels) and lay buried
  // until well-diggers found them in 1974 — from then on, the excavation as it
  // is today. Its pit floor is 5 m below its own rim, so it sinks 5 m.
  { model: 'terracotta-army', title: 'Terracotta Army', lat: 34.3847, lon: 109.2731, builtYear: -210, ruinYear: 1974, buried: [-206, 1974], sinkM: 5 },
  // The Colossus of Rhodes (components/colossus.ts): a representation on its
  // pin, standing upright on its own pedestal (NOT astride the harbour, a
  // later legend). The pin's own dates: built c. 280 BCE, gone with the scrap
  // sale of c. 654 CE (traditional, Theophanes). Its building (from c. 292
  // BCE), its fall (c. 226 BCE) and its remains are dated in STAGE_TABLE.
  { model: 'colossus', title: 'Colossus of Rhodes', lat: 36.451, lon: 28.2278, builtYear: -280, endYear: 654 },
  // The Lighthouse of Alexandria (components/pharos.ts): a representation on
  // its pin at the Qaitbay fort, which stands on its site. The pin's own dates:
  // finished c. 280 BCE, gone by 1480 (the fort). Its building (from c. 297
  // BCE), the fall of its top (956) and its ruin (1303) are in STAGE_TABLE.
  { model: 'pharos', title: 'Lighthouse of Alexandria', lat: 31.2139, lon: 29.8856, builtYear: -280, endYear: 1480 },
  // The Mausoleum at Halicarnassus (components/mausoleum.ts): a representation
  // on its pin at Bodrum. The pin's own dates: finished c. 350 BCE, gone by
  // 1522 (broken up for the Knights' castle). Its building (from c. 355 BCE),
  // its earthquakes (from the 1100s) and its ruin (1402) are in STAGE_TABLE.
  { model: 'mausoleum', title: 'Mausoleum at Halicarnassus', lat: 37.038, lon: 27.4241, builtYear: -350, endYear: 1522 },
  // The Hanging Gardens of Babylon (components/hangingGardens.ts): a
  // REPRESENTATION on the traditional pin; whether they existed, and whether
  // here, is debated. Shown from c. 600 BCE (the pin's date) until 1899, when
  // Koldewey began digging Babylon and found no certain trace: from then on
  // the real site's photo stands alone.
  { model: 'hanging-gardens', title: 'Hanging Gardens of Babylon', lat: 32.5424, lon: 44.4209, builtYear: -600, endYear: 1899 },
  // Sennacherib's palace garden at Nineveh (components/ninevehGarden.ts): the
  // second variant, a REPRESENTATION of the leading theory (Dalley, 2013) and
  // not a second Wonder. On the Kuyunjik mound. Building from c. 705 BCE, the
  // garden from c. 700 BCE, grown by c. 645 BCE, a worn mound from 612 BCE
  // (Nineveh falls), shown until 1846, when Layard began digging Kuyunjik.
  { model: 'nineveh-garden', title: "Sennacherib's garden at Nineveh", lat: 36.3594, lon: 43.1528, builtYear: -700, endYear: 1846 },
  // The Statue of Zeus at Olympia in its temple (components/zeus.ts): a
  // representation on its pin. The pin fades in 475, when the statue was
  // lost; the TEMPLE stays on the globe: begun c. 472 BCE, burned 426 CE,
  // thrown down by the earthquakes of 522 and 551 (all in STAGE_TABLE).
  // Floods then buried it under up to 8 m of silt (a hedged date: the site
  // was abandoned in the 6th century) until the German dig began in 1875.
  { model: 'zeus-statue', title: 'Statue of Zeus at Olympia', lat: 37.6379, lon: 21.63, builtYear: -435, buried: [600, 1875] },
  { model: 'liberty', title: 'Statue of Liberty', lat: 40.6892, lon: -74.0445, builtYear: 1886 },
  { model: 'leaning-tower', title: 'Leaning Tower of Pisa', lat: 43.723, lon: 10.3966, builtYear: 1372 },
  { model: 'aqueduct', title: 'Pont du Gard', lat: 43.9475, lon: 4.535, builtYear: 60 },
  // ERIDU. No buildYears window: this is not one building going up, it is
  // eighteen temple levels over 3,400 years, so its phases are listed by real
  // date in STAGE_TABLE (see lib/stageTable.ts) exactly as the Tower of London
  // is. builtYear is the LAST of them — Amar-Sin's ziggurat, c. 2050 BCE.
  { model: 'ziggurat', title: 'Eridu', lat: 30.8158, lon: 45.9958, builtYear: -2050 },
  // Built under Suryavarman II between about 1113 and 1150. Deliberately NO
  // ruinYear: unlike most of Angkor it was never abandoned to the forest — it
  // stayed in use as a Buddhist temple and is on Cambodia's flag today.
  // The surface model holds the temple itself (+13 m), so the hill is cut away
  // at every date and floored in the lawn's green.
  { model: 'angkor', title: 'Angkor Wat', lat: ANGKOR.lat, lon: ANGKOR.lon, builtYear: 1150,
    clipM: [222, 196], clipAlways: true, cover: { rgb: [96, 104, 66], at: [], until: 1113 } },
  // The Taj Mahal with its mosque and guest house (components/tajMahal.ts).
  { model: 'taj-mahal', title: 'Taj Mahal', lat: TAJ.lat, lon: TAJ.lon, builtYear: 1648, baseRingM: 75 },
  // Petra's Treasury (components/khazneh.ts). Its year is not known: early 1st
  // century CE, so it stands from the end of Aretas IV's reign (40 CE).
  { model: 'khazneh', title: 'Al-Khazneh', lat: KHAZNEH.lat, lon: KHAZNEH.lon, builtYear: 40,
    groundAt: KHAZNEH_COURT, clipRing: KHAZNEH_CLIP, clipAlways: true, cover: { rgb: [186, 142, 112], at: [], until: 40 } },
  // The Great Wall at Badaling, in true metres on its own ridge
  // (lib/landmarkMesh.ts). builtYear is the Ming brick wall (1505); its
  // earlier rammed-earth and early Ming walls, its Qing decay and its 1957
  // restoration are dated in STAGE_TABLE.
  // On the GLOBE it is not this model: its surveyed line (the 'badaling' entry
  // of data/greatWallSections.ts) is draped on the globe's own terrain
  // (lib/gwDrape.ts), and the made-up ridge of the workshop model never shows.
  { model: 'great-wall', title: 'Great Wall of China (Badaling)', lat: 40.36, lon: 116.02, builtYear: 1505,
    ...(GREAT_WALL_SINK_M != null ? { sinkM: GREAT_WALL_SINK_M } : {}) },
  // More Great Wall sections, west to east (components/greatWallSections.ts),
  // each in true metres on its surveyed ridge, the pin at the model's origin.
  // On the globe each is DRAPED (lib/gwDrape.ts): rebuilt on heights sampled
  // from the globe's own terrain along its surveyed line, so the wall meets the
  // hills all along it. sinkM (the baked ground at the pin) is only the fallback
  // when the terrain cannot be sampled. Stages by date in STAGE_TABLE.
  // builtYear is the wall the section is known for.
  { model: 'great-wall-han', title: 'Han Great Wall near Yumen Pass', lat: 40.35631, lon: 93.81483, builtYear: -101, sinkM: 7.5 },
  { model: 'great-wall-yumenguan', title: 'Yumen Pass (Jade Gate)', lat: 40.35356, lon: 93.8641, builtYear: -111, sinkM: 6.5 },
  { model: 'great-wall-jiayuguan', title: 'Jiayu Pass', lat: 39.80146, lon: 98.21618, builtYear: 1372, sinkM: 37 },
  { model: 'great-wall-juyongguan', title: 'Juyong Pass', lat: 40.287778, lon: 116.068611, builtYear: 1368, sinkM: 54.2 },
  { model: 'great-wall-mutianyu', title: 'Mutianyu Great Wall', lat: 40.4335, lon: 116.5635, builtYear: 1569, sinkM: 232.6 },
  { model: 'great-wall-gubeikou', title: 'Gubeikou Great Wall', lat: 40.6901, lon: 117.15718, builtYear: 1567, sinkM: 10 },
  { model: 'great-wall-jinshanling', title: 'Jinshanling Great Wall', lat: 40.678766, lon: 117.25084, builtYear: 1570, sinkM: 196.9 },
  { model: 'great-wall-simatai', title: 'Simatai Great Wall', lat: 40.6582, lon: 117.295, builtYear: 1569, sinkM: 402.9 },
  { model: 'great-wall-huangyaguan', title: 'Huangya Pass Great Wall', lat: 40.232265, lon: 117.406082, builtYear: 1567, sinkM: 139.6 },
  { model: 'great-wall-laolongtou', title: "Old Dragon's Head (Laolongtou)", lat: 39.96653, lon: 119.79549, builtYear: 1579, sinkM: 5.3 },
  // The Forbidden City, built 1406-1420 for the Yongle Emperor: the whole
  // palace (lib/forbiddenCity.ts), the Hall of Supreme Harmony at the pin.
  { model: 'forbidden-city', title: 'Forbidden City', lat: 39.916, lon: 116.397, builtYear: 1420, buildYears: 14 },
  // PLATO'S ATLANTIS, IMAGINED — a flagged artistic reconstruction. It never
  // stands by default: the real Richat landform is the view. It shows only
  // while the visitor has the vision switched on in the Richat panel
  // (setAtlantisVision). While it is on, the timeline plays its destruction
  // (9600 to 9598 BCE): lib/atlantisDeluge.ts, drawn by atlantisDelugeScene.ts.
  // Seated on the middle of the inner ridge. The ground there is a 430 m knoll:
  // sinkM puts the model's footing 40 m below the moats' water, which stands at
  // the real basin floor (400 m). The falls' foot is 75 m below it.
  { model: 'rings', title: 'Atlantis', ...ATLANTIS_CENTRE, builtYear: -9600, sinkM: 70 },
  { model: 'atlantis-falls', title: 'Atlantis', ...ATLANTIS_CENTRE, builtYear: -9600, sinkM: 105 },
];

const entities: Array<{ entity: Cesium.Entity; p: Placement }> = [];

// Kept module-level so any site — not just the curated fleet — can be placed
// on the globe the moment the visitor asks to see it (`ensurePlacement`).
let theViewer: Cesium.Viewer | null = null;
let theManifest: Record<string, { footprint: number; kb?: number }> = {};
/** Draws frames while a shown model is still being built (lib/modelLoadWatch). */
let loadWatch: ModelLoadWatch | null = null;
const scratchSphere = new Cesium.BoundingSphere();
function modelState(id: string): LoadState {
  const v = theViewer;
  const entity = v && !v.isDestroyed() ? rendered.get(id) : undefined;
  if (!v || !entity) return 'failed';
  if (!entity.isShowing) return 'hidden';
  // Held back while findBase measures its ground: still to come, not a failure.
  if (entity.model?.show?.getValue(v.clock.currentTime) === false) return 'pending';
  // Cesium's own readiness test (what viewer.zoomTo waits on) — present at
  // runtime but left out of its typings. BoundingSphereState: 0 DONE, 1 PENDING.
  const display = v.dataSourceDisplay as unknown as {
    getBoundingSphere(e: Cesium.Entity, allowPartial: boolean, result: Cesium.BoundingSphere): number;
  };
  const s = display.getBoundingSphere(entity, false, scratchSphere);
  return s === 0 ? 'done' : s === 1 ? 'pending' : 'failed';
}
/** The glb to load for a model: a heavy scan (the 509 KB Sphinx) swaps for
 * its small `-lite` build on phones and in lite mode — see lib/liteMode. */
function fileFor(model: string): string {
  return lightModelName(model, theManifest, preferSmallModels());
}
// Last visibility gate, so a just-placed model obeys it immediately.
let lastYearsBP = Number.NEGATIVE_INFINITY;

/**
 * ONLY LOAD WHAT COULD BE SEEN (roadmap 13, the freezes — 11 Oct 2026).
 * Every model already hides beyond REVEAL_DISTANCE, but a SHOWN entity is
 * still loaded and its shaders compiled wherever the camera is. So when Play
 * swept into the eras where monuments are born, dozens of model programs were
 * compiled in a burst — 58 of the 76 built during one traced play-through —
 * with the camera thousands of kilometres up. Now a model is shown only when
 * the camera is within reach of it (a margin past the reveal distance, so it
 * is ready by the time it is visible).
 */
const LOAD_DISTANCE = REVEAL_DISTANCE * 1.6;
const positionCache = new Map<Placement, Cesium.Cartesian3>();
function cameraNear(p: Placement): boolean {
  const cam = theViewer?.camera;
  if (!cam) return false;
  let pos = positionCache.get(p);
  if (!pos) {
    pos = Cesium.Cartesian3.fromDegrees(p.lon, p.lat);
    positionCache.set(p, pos);
  }
  return Cesium.Cartesian3.distance(cam.positionWC, pos) < (isVision(p) ? ATLANTIS_LOAD_M : LOAD_DISTANCE);
}
let lastShowSites = true;

// The Captain's hand-tuned placement trims, loaded from the review file and
// keyed per site — his eyeball is the calibration instrument.
let transforms: Record<string, ModelTransform> = {};

/**
 * THE BUMP (found 11 Oct 2026). The terrain is a surface model, so it holds
 * the great monuments THEMSELVES: at Khufu's centre it reads 197 m against
 * a 60 m plateau, and a model clamped there stood on the terrain's own
 * pyramid, floating ~140 m up with the photo's pyramids showing beneath it
 * (the Captain: "monuments seem to persist"). Surveyed: Giza +149 m, Pyramid
 * of the Sun +62, Moon +33, Nohoch Mul +14, Angkor Wat +13, La Venta +10.
 * So a monument stands on the ground AROUND it — the median of a ring at its
 * edge, sampled at full detail once the camera is near — whenever its centre
 * reads more than BUMP_M above that. Never raised, only lowered; a model that
 * carries its own landform (sinkM — Machu Picchu's ridge) keeps its clamp.
 * Absolute metres per entity id; null = no bump, the clamp is right.
 */
const BUMP_M = 5;
const baseGround = new Map<string, number | null>();
const grounding = new Set<string>();
/** The ring's median ground (m) per entity id — the floor laid in a clipM hole. */
const ringGround = new Map<string, number>();

/** CLIPPED TERRAIN (Placement.clipM): the hole cut in the surface model, and the
 * flat floor laid in it, per entity id — on until the monument stands complete. */
const clips = new Map<string, { poly: Cesium.ClippingPolygon; floor: Cesium.Entity; on: boolean; h: number; unbuilt: boolean }>();
/** The cut's flat floor. The floor polygon renders ~17% brighter than its
 * material (measured on the globe, 19 Oct 2026: 193 → 225), while the draped
 * sand cover renders true. So before the work starts the floor is laid at
 * 0.85 × the cover colour, which renders as the cover itself and vanishes into
 * it; once building it is 0.9 ×, a touch paler: the levelled pavement. */
export function floorRgb(p: Pick<Placement, 'cover'>, unbuilt: boolean): [number, number, number] {
  const rgb = p.cover?.rgb ?? [214, 192, 148];
  const k = unbuilt ? 0.85 : 0.9;
  return [Math.round(rgb[0] * k), Math.round(rgb[1] * k), Math.round(rgb[2] * k)];
}
const floorColour = (p: Placement, unbuilt: boolean): Cesium.Color => Cesium.Color.fromBytes(...floorRgb(p, unbuilt), 255);

function gateClip(entity: Cesium.Entity, p: Placement): void {
  const viewer = theViewer;
  const coll = viewer?.scene.globe.clippingPolygons;
  if (!viewer || viewer.isDestroyed() || !(p.clipM || p.clipRing) || !coll) return;
  const id = entity.id;
  const modern = !(viewer.terrainProvider instanceof Cesium.EllipsoidTerrainProvider);
  // The great pyramids are cut at EVERY date: the surface model's hill pokes
  // through their stripped ruins (Khafre's dark photo top). The queens only until
  // built — their floors left flat slabs by Khufu in 2026 (the PR #12 review).
  const curYear = yearsBPToYear(lastYearsBP);
  // Before the work starts (bornYear) the cut must stay — the terrain model
  // holds today's pyramids as sand-coloured hills — but its floor must not read
  // as a slab: at 5406 BCE the great three's darker floors showed as flat cream
  // squares where the pyramids would one day stand (the Captain, 19 Oct 2026).
  // So until then the floor wears exactly the sand cover's colour and merges into it.
  const { bornYear } = stageFor(p.model, p.builtYear, curYear);
  const unbuilt = curYear < bornYear;
  let want = modern && lastShowSites && (p.clipAlways || curYear < p.builtYear) && cameraNear(p);
  if (want && !ringGround.has(id)) {
    // The floor's height is the ring's ground: find it first (never a hole into the void).
    if (!grounding.has(id)) void findBase(entity, p);
    want = false;
  }
  let c = clips.get(id);
  const h = ringGround.get(id) ?? 0;
  if (want && (!c || c.h !== h)) {
    if (c) {
      if (c.on) coll.remove(c.poly);
      viewer.entities.remove(c.floor);
    }
    const [ew, ns] = p.clipM ?? [0, 0];
    const ring = p.clipRing && Cesium.Cartesian3.fromDegreesArray(p.clipRing.flatMap(([la, lo]) => [lo, la]));
    const dLat = 1 / 111_320;
    const dLon = 1 / (111_320 * Math.cos((p.lat * Math.PI) / 180));
    const square = (ew2: number, ns2: number) => Cesium.Cartesian3.fromDegreesArray([
      p.lon - ew2 * dLon, p.lat - ns2 * dLat, p.lon + ew2 * dLon, p.lat - ns2 * dLat,
      p.lon + ew2 * dLon, p.lat + ns2 * dLat, p.lon - ew2 * dLon, p.lat + ns2 * dLat,
    ]);
    c = {
      poly: new Cesium.ClippingPolygon({ positions: ring ?? square(ew / 2, ns / 2) }),
      floor: viewer.entities.add({
        show: false,
        polygon: {
          hierarchy: new Cesium.PolygonHierarchy(ring ?? square(ew / 2 + 3, ns / 2 + 3)),
          height: h,
          material: floorColour(p, unbuilt),
        },
      }),
      on: false,
      h,
      unbuilt,
    };
    clips.set(id, c);
  }
  if (c && c.unbuilt !== unbuilt && c.floor.polygon) {
    c.unbuilt = unbuilt;
    c.floor.polygon.material = new Cesium.ColorMaterialProperty(floorColour(p, unbuilt));
    viewer.scene.requestRender();
  }
  if (!c || c.on === want) return;
  if (want) coll.add(c.poly);
  else coll.remove(c.poly);
  c.floor.show = want;
  c.on = want;
  viewer.scene.requestRender();
}

/** The Giza causeways, draped on the terrain (GIZA_CAUSEWAYS). */
// (Also the Stonehenge Avenue's banks — any dated, terrain-draped line.)
const causeways: Array<{ entity: Cesium.Entity; from: number; until: number; at: Cesium.Cartesian3 }> = [];
function gateCauseways(): void {
  const cam = theViewer?.camera;
  if (!cam) return;
  const curYear = yearsBPToYear(lastYearsBP);
  for (const c of causeways) {
    const near = Cesium.Cartesian3.distance(cam.positionWC, c.at) < LOAD_DISTANCE;
    const on = lastShowSites && near && curYear >= c.from && curYear < c.until;
    if (c.entity.show !== on) c.entity.show = on;
  }
}

async function findBase(entity: Cesium.Entity, p: Placement): Promise<void> {
  const viewer = theViewer;
  if (!viewer || viewer.isDestroyed() || viewer.terrainProvider instanceof Cesium.EllipsoidTerrainProvider) return;
  const id = entity.id;
  grounding.add(id);
  const remade = isRemadeArchetype(p);
  const terrain = viewer.terrainProvider;
  // Do not flash a second pyramid on the summit while the ring loads.
  if (remade && entity.model && !entity.model.show) entity.model.show = new Cesium.ConstantProperty(false);
  const reveal = () => {
    if (!remade || !entity.model || viewer.isDestroyed()) return;
    entity.model.show = new Cesium.ConstantProperty(true);
    viewer.scene.requestRender();
  };
  try {
    const widthM = fitFor(p.title, p.model).widthM;
    // A landform-sized model (over 1.5 km) carries its own ground; it
    // keeps its clamp unless given a ring of its own (Giza's baseRingM).
    if (p.baseRingM == null && widthM > 1500) {
      baseGround.set(id, null);
      return;
    }
    const R = p.baseRingM ?? (remade ? widthM * .72 + 5 : widthM / 2 + 40);
    const dLat = 1 / 111_320;
    const dLon = 1 / (111_320 * Math.cos((p.lat * Math.PI) / 180));
    const cartos = [Cesium.Cartographic.fromDegrees(p.lon, p.lat)];
    if (p.groundAt) cartos.push(Cesium.Cartographic.fromDegrees(p.groundAt[1], p.groundAt[0]));
    else for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      cartos.push(Cesium.Cartographic.fromDegrees(p.lon + Math.cos(a) * R * dLon, p.lat + Math.sin(a) * R * dLat));
    }
    if (remade) {
      // ArcGIS may fail individual tiles or the entire availability request.
      // Use resident terrain for missing samples, never a default zero height.
      const sampling = Cesium.sampleTerrainMostDetailed(terrain, cartos).catch(() => undefined);
      const stale = () => viewer.isDestroyed() || viewer.terrainProvider !== terrain;
      if (!(await finishesWithin(sampling, GROUND_WAIT_MS))) {
        // Too slow: show it on Cesium's own terrain clamp, which sharpens as
        // tiles arrive. The coarse tiles on screen are no floor to fix it to:
        // at El Jem they read 65 m under the ground.
        if (stale()) return;
        reveal();
      }
      const sampled = await sampling;
      if (stale()) return;
      const heights = cartos.map((c, i) => {
        const h = sampled?.[i].height;
        return h != null && Number.isFinite(h) ? h : viewer.scene.globe.getHeight(c) ?? NaN;
      });
      const ground = footingHeight(heights[0], heights.slice(1));
      if (ground != null) {
        baseGround.set(id, ground);
        seat(entity, p);
      }
      return;
    }
    const sampled = await Cesium.sampleTerrainMostDetailed(terrain, cartos);
    if (viewer.isDestroyed() || viewer.terrainProvider !== terrain) return; // era changed meanwhile
    const ring = sampled.slice(1).map((c) => c.height).filter(Number.isFinite).sort((a, b) => a - b);
    const centre = sampled[0].height;
    const edge = ring.length ? ring[Math.floor(ring.length / 2)] : NaN;
    baseGround.set(id, Number.isFinite(centre) && Number.isFinite(edge) && centre - edge > BUMP_M ? edge : null);
    seat(entity, p);
    if (Number.isFinite(edge)) ringGround.set(id, edge);
    gateClip(entity, p);
  } catch {
    /* terrain unavailable — the clamp stands */
  } finally {
    grounding.delete(id);
    reveal();
    if (remade && !viewer.isDestroyed() && viewer.terrainProvider !== terrain && entity.show) gate(entity, p);
  }
}

// Soft globe relief also enables Cesium lighting. Only the user-controlled
// solar clock should dim buildings by longitude (Sydney can be at midnight).
const solarViewers = new WeakSet<Cesium.Viewer>();
export function setModelSolarLighting(viewer: Cesium.Viewer, enabled: boolean) {
  if (enabled) solarViewers.add(viewer);
  else solarViewers.delete(viewer);
}

/** Review-file key for one monument's placement trim. */
export function transformKey(model: string, lat: number, lon: number): string {
  return `place:${model}@${lat.toFixed(3)},${lon.toFixed(3)}`;
}

/**
 * Seat (or re-seat) a monument on the globe: computed placement plus the
 * maker's trim — nudges in metres, extra heading, scale multiplier, and a
 * lift for terrain that swallows an edge. Also the cure for stale ground
 * clamps: re-assigning the position forces Cesium to re-clamp.
 */
function seat(entity: Cesium.Entity, p: Placement): void {
  const model = p.model;
  const info = theManifest[fileFor(model)];
  if (!entity.model || !info?.footprint) return;
  // The imagined Atlantis is fitted to the Richat's own ridges, so it takes
  // no maker trim: the saved ×21.6 was for the old 2.5 km stylised rings.
  // An alternative model takes only its OWN trims (keyed by its own id), never
  // the ones the maker saved for the default model.
  const t = isVision(p) ? {} : transforms[transformKey(model, p.lat, p.lon)] ?? {};
  const { widthM, facingDeg } = fitFor(p.title, model);
  // A DRAPED Great Wall section hangs at an absolute height in its own frame,
  // built on this very terrain (lib/gwDrape.ts): no trim, no sink, no clamp.
  const dp = isDrapedModel(model) && modernTerrain() ? drapePlacement(model) : null;
  if (dp) {
    const at = Cesium.Cartesian3.fromDegrees(dp.lon, dp.lat, dp.refM);
    entity.position = new Cesium.ConstantPositionProperty(at);
    const hd = Cesium.Math.toRadians(90 - facingDeg + GLOBE_HEADING_CAL);
    entity.orientation = new Cesium.ConstantProperty(
      Cesium.Transforms.headingPitchRollQuaternion(at, new Cesium.HeadingPitchRoll(hd, 0, 0)),
    );
    entity.model.scale = new Cesium.ConstantProperty(1);
    entity.model.heightReference = new Cesium.ConstantProperty(Cesium.HeightReference.NONE);
    syncSeat(entity);
    theViewer?.scene.requestRender();
    return;
  }
  const mPerDeg = 111_320;
  const lat = p.lat + (t.northM ?? 0) / mPerDeg;
  const lon = p.lon + (t.eastM ?? 0) / (mPerDeg * Math.cos((p.lat * Math.PI) / 180));
  const embed = isRemadeArchetype(p) ? embedMetres(widthM) : 0;
  const up = (t.upM ?? 0) - (p.sinkM ?? 0) - embed;
  const base = baseGround.get(entity.id);
  const position = Cesium.Cartesian3.fromDegrees(lon, lat, (base ?? 0) + up);
  entity.position = new Cesium.ConstantPositionProperty(position);
  const heading = Cesium.Math.toRadians(90 - facingDeg + GLOBE_HEADING_CAL + (t.headingDeg ?? 0));
  entity.orientation = new Cesium.ConstantProperty(
    Cesium.Transforms.headingPitchRollQuaternion(position, new Cesium.HeadingPitchRoll(heading, 0, 0)),
  );
  entity.model.scale = new Cesium.ConstantProperty((widthM / info.footprint) * (t.scale ?? 1));
  entity.model.heightReference = new Cesium.ConstantProperty(
    base != null ? Cesium.HeightReference.NONE
      : embed ? Cesium.HeightReference.RELATIVE_TO_TERRAIN
      : up !== 0 ? Cesium.HeightReference.RELATIVE_TO_GROUND : Cesium.HeightReference.CLAMP_TO_GROUND,
  );
  syncSeat(entity);
  theViewer?.scene.requestRender();
}

/** Live preview of a trim (maker's Adjust panel) — not persisted here. */
export function applyLiveTransform(model: string, lat: number, lon: number, t: ModelTransform): void {
  const found = entities.find(
    (e) => e.p.model === model && Math.abs(e.p.lat - lat) < 0.03 && Math.abs(e.p.lon - lon) < 0.03,
  );
  // Key by the PLACEMENT's own coords, not the caller's (event) coords —
  // seat() reads the key from p.lat/p.lon, and floating-point rounding can
  // make the two disagree in the 3rd decimal (Tower Bridge: 51.5055 → .505
  // but the event's 51.505556 → .506), which silently stranded the trim.
  const p = found ? found.p : { model, lat, lon };
  transforms[transformKey(p.model, p.lat, p.lon)] = t;
  if (found) seat(found.entity, found.p);
}

/** The review/local key for a monument's saved trim — always the
 * PLACEMENT's key when one is standing, so save and apply agree. */
export function placementKeyFor(model: string, lat: number, lon: number): string {
  const found = entities.find(
    (e) => e.p.model === model && Math.abs(e.p.lat - lat) < 0.03 && Math.abs(e.p.lon - lon) < 0.03,
  );
  const p = found ? found.p : { model, lat, lon };
  return transformKey(p.model, p.lat, p.lon);
}

/** Terrain provider changed (era crossed the paleo line): every clamped
 * model must re-seat, or it floats at the OLD ground's height. */
export function reseatAll(): void {
  baseGround.clear(); // a new terrain has new bumps — re-found as each comes near
  ringGround.clear();
  // The Great Wall is draped on the old terrain's heights: forget them (and the
  // wall) so it is sampled again on the new one when the camera is near.
  resetDrapes();
  for (const { entity, p } of entities) {
    if (isDrapedModel(p.model)) entity.show = false;
    seat(entity, p);
    if (isDrapedModel(p.model) || isRemadeArchetype(p)) gate(entity, p);
  }
  // The Ming wall's line samples the new terrain itself (lib/mingWallLine.ts).
  gateMingWall();
}

/** True on the modern globe (real hills), false on the deep-time ellipsoid. */
function modernTerrain(): boolean {
  const v = theViewer;
  return !!v && !v.isDestroyed() && !(v.terrainProvider instanceof Cesium.EllipsoidTerrainProvider);
}

/** How far a flat cover sheet floats over the ground at its centre (m). */
export const FLAT_COVER_M = 0.4;
/** Ground patches over today's photo (Placement.cover), by monument entity id. */
const covers = new Map<string, Cesium.Entity[]>();
/** A cover ring's own [from, until) years, where it has one. */
const coverWindow = new Map<Cesium.Entity, [number | undefined, number | undefined]>();

/** Models given the soft sky fill (see customShader below). */
const SKY_FILL = new Set(['parthenon', 'angkor', 'taj-mahal', 'khazneh']);

function addPlacement(p: Placement): void {
  const viewer = theViewer;
  const info = theManifest[p.model];
  if (!viewer || !info?.footprint) return;
  // The Giza queens stand ~50 m apart — one more decimal keeps their ids apart.
  const dp = p.model.startsWith('giza-') ? 4 : 3;
  const id = `mon3d-${p.model}-${p.lat.toFixed(dp)}-${p.lon.toFixed(dp)}`;
  // THE LOAD RACE (found 8 Oct 2026). loadGlobeModels awaits the review file
  // between reading the manifest and adding the curated list, and a camera
  // that opens near a monument can ensurePlacement() a generic one in that
  // gap. The curated add then hit Cesium's duplicate-id DeveloperError, which
  // ABORTED the loop: every curated monument after it never stood at all.
  // The curated placement (with its ruin, burial and sink) replaces the
  // generic one; a generic one never replaces anything.
  const prior = entities.findIndex((e) => e.entity.id === id);
  if (prior >= 0) {
    if (p.generic || !entities[prior].p.generic) return;
    removeRendered(viewer, id);
    entities.splice(prior, 1);
  }
  // …and a curated model clears any GENERIC stand-in within ~1 km, whatever
  // its archetype: a dive at load can place one before this list arrives.
  if (!p.generic) {
    for (let i = entities.length - 1; i >= 0; i--) {
      const e = entities[i];
      if (e.p.generic && curatedCovers(p, e.p)) {
        removeRendered(viewer, e.entity.id);
        entities.splice(i, 1);
      }
    }
  }
  const entity = new Cesium.Entity({
    id,
    position: Cesium.Cartesian3.fromDegrees(p.lon, p.lat),
    model: {
      uri: `./models/${fileFor(p.model)}.glb`,
      // The tiled shells face away from Cesium's sun for much of the day.
      // Approximate diffuse sky fill in linear space, before the local night
      // and eclipse tint. Preserve both the granite colour and direct shading.
      // The four world icons take the same fill: pale marble and a cliff that
      // is in shade by noon went flat grey and near black without it.
      customShader: p.model === 'rings' ? cityShader() : p.model === 'opera-house-site' || SKY_FILL.has(p.model) ? new Cesium.CustomShader({
        fragmentShaderText: `
          void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial material) {
            material.emissive += 0.32 * material.diffuse;
          }
        `,
      }) : undefined,
      heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
      distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, isVision(p) ? ATLANTIS_REVEAL_M : REVEAL_DISTANCE),
      // Monuments sleep at night: glTF models carry their own light, so
      // when the Weather & Sky dial darkens the real globe they would
      // otherwise glow against black ground ("raised into the heavens" —
      // the Captain, 2026-07-12). Dim them by local solar time whenever
      // real sun lighting is on.
      color: new Cesium.CallbackProperty(() => {
        // While the site builder is open the exported model turns GHOST —
        // translucent, so the Captain can trace the real satellite footprint
        // underneath instead of the model's own roof.
        const ghost = isBuilderActive() ? 0.25 : 1;
        const v = theViewer;
        if (!v || !solarViewers.has(v)) return Cesium.Color.WHITE.withAlpha(ghost);
        const d = Cesium.JulianDate.toDate(v.clock.currentTime);
        const solar = (d.getUTCHours() + d.getUTCMinutes() / 60 + p.lon / 15 + 24) % 24;
        const day = Math.max(0, Math.min(1, (Math.cos(((solar - 12) / 12) * Math.PI) + 0.3) / 0.9));
        // An eclipse overhead darkens a monument in broad daylight — the same
        // dimmer, driven by the moon instead of the hour (queue item 9).
        const k = (0.12 + 0.88 * day) * eclipseLightFactor(p.lat, p.lon);
        return new Cesium.Color(k, k, k, ghost);
      }, false) as unknown as Cesium.Property,
    },
    show: false, // the timeline decides
  });
  entities.push({ entity, p });
  if (p.cover && !covers.has(id)) {
    // A solid patch plus two faint wider rings, so the edge fades into the
    // photo's texture instead of ending in a hard line.
    const colour = Cesium.Color.fromBytes(...p.cover.rgb, 255);
    const FEATHER: Array<[number, number]> = [[1, 1], [1.15, 0.45], [1.3, 0.25]];
    covers.set(id, [
      ...p.cover.at.flatMap(([lat, lon, r]) => FEATHER.map(([k, alpha]) => viewer.entities.add({
        position: Cesium.Cartesian3.fromDegrees(lon, lat),
        show: false,
        ellipse: {
          semiMajorAxis: r * k,
          semiMinorAxis: r * k,
          material: colour.withAlpha(alpha),
          classificationType: Cesium.ClassificationType.TERRAIN,
        },
      }))),
      ...(p.cover.poly ?? []).map((ring, i) => {
        const e = viewer.entities.add({
          show: false,
          polygon: {
            hierarchy: new Cesium.PolygonHierarchy(ring.map(([lat, lon]) => Cesium.Cartesian3.fromDegrees(lon, lat))),
            material: (p.cover!.polyRgb?.[i] ? Cesium.Color.fromBytes(...p.cover!.polyRgb[i]!, 255) : colour)
              .withAlpha(p.cover!.polyAlpha?.[i] ?? 1),
            // Later rings lie a hair higher, so overlapping sheets (a road on
            // the lawn) draw in order instead of z-fighting.
            ...(p.cover!.flat && !p.cover!.polyDrape?.[i]
              ? { height: FLAT_COVER_M + 0.04 * i, heightReference: Cesium.HeightReference.RELATIVE_TO_GROUND }
              : { classificationType: Cesium.ClassificationType.TERRAIN, zIndex: i }),
          },
        });
        const from = p.cover!.polyFrom?.[i], until = p.cover!.polyUntil?.[i];
        if (from != null || until != null) coverWindow.set(e, [from, until]);
        return e;
      }),
      // Period trees: a trunk and a rounded crown each, low-poly. Phones and
      // lite mode stand every other tree.
      ...(p.cover.trees ?? []).filter((_, i) => !preferSmallModels() || i % 2 === 0).flatMap(([lat, lon, r, h, tone = 1]) => {
        const trunk = viewer.entities.add({
          show: false,
          position: Cesium.Cartesian3.fromDegrees(lon, lat, h * 0.2),
          cylinder: {
            length: h * 0.4,
            topRadius: 0.25 + h * 0.012,
            bottomRadius: 0.3 + h * 0.016,
            heightReference: Cesium.HeightReference.RELATIVE_TO_GROUND,
            material: Cesium.Color.fromBytes(92, 84, 70, 255),
            slices: 6,
          },
        });
        const crown = viewer.entities.add({
          show: false,
          position: Cesium.Cartesian3.fromDegrees(lon, lat, h * 0.66),
          ellipsoid: {
            radii: new Cesium.Cartesian3(r, r, h * 0.34),
            heightReference: Cesium.HeightReference.RELATIVE_TO_GROUND,
            material: Cesium.Color.fromBytes(Math.round(62 * tone), Math.round(80 * tone), Math.round(44 * tone), 255),
            slicePartitions: 8,
            stackPartitions: 5,
          },
        });
        if (p.cover!.treesUntil != null) for (const e of [trunk, crown]) coverWindow.set(e, [undefined, p.cover!.treesUntil]);
        return [trunk, crown];
      }),
    ]);
  }
  seat(entity, p);
  gate(entity, p);
}

/** Create the curated monument entities (once, after the viewer exists). */
export async function loadGlobeModels(viewer: Cesium.Viewer): Promise<void> {
  theViewer = viewer;
  startMingWall(viewer, isLite());
  loadWatch?.dispose();
  const log: ModelLoad[] = [];
  (window as unknown as { __chronosModelLog?: ModelLoad[] }).__chronosModelLog = log;
  loadWatch = createModelLoadWatch({
    stateOf: modelState,
    requestFrame: () => {
      if (!viewer.isDestroyed()) viewer.scene.requestRender();
    },
    now: () => performance.now(),
    setInterval: (fn, ms) => window.setInterval(fn, ms),
    clearInterval: (h) => window.clearInterval(h),
    log,
  });
  // The manifest and the review file are fetched side by side, not one after
  // the other: no monument can start loading until both are in.
  const reviewing = loadReview().catch(() => ({}));
  try {
    const r = await fetch('./models/manifest.json');
    if (!r.ok) return; // no fleet exported — the globe just shows markers
    theManifest = await r.json();
  } catch {
    return;
  }
  // The maker's saved placement trims ride in the review file (published for
  // everyone)…
  try {
    const review = await reviewing;
    for (const [key, rec] of Object.entries(review)) {
      if (key.startsWith('place:') && rec.transform) transforms[key] = rec.transform;
    }
  } catch {
    /* trims are optional */
  }
  // …and this device's own local tweaks win on top (maker mode, no key).
  Object.assign(transforms, loadLocalTransforms());
  if (Cesium.ClippingPolygonCollection.isSupported(viewer.scene) && !viewer.scene.globe.clippingPolygons) {
    viewer.scene.globe.clippingPolygons = new Cesium.ClippingPolygonCollection();
  }
  const drapes = [
    ...GIZA_CAUSEWAYS.map((c) => ({ ...c, until: CAUSEWAY_UNTIL, rgb: [205, 190, 158], at: [31.1335, 29.976] })),
    // The Avenue's banks: fresh chalk, greying as the turf takes them.
    ...STONEHENGE_AVENUE.map((c) => ({ ...c, rgb: [176, 180, 140], at: [-1.8262, 51.1789] })),
  ];
  for (const c of drapes) {
    causeways.push({
      from: c.from,
      until: c.until,
      at: Cesium.Cartesian3.fromDegrees(c.at[0], c.at[1]),
      entity: viewer.entities.add({
        show: false,
        corridor: {
          positions: Cesium.Cartesian3.fromDegreesArray(c.lonLat),
          width: c.widthM,
          material: Cesium.Color.fromBytes(c.rgb[0], c.rgb[1], c.rgb[2], 255),
          classificationType: Cesium.ClassificationType.TERRAIN,
        },
      }),
    });
  }
  for (const p of PLACEMENTS) {
    addPlacement(p);
    // A true-metre OSM site model replaces a hand-traced plan of the same site.
    if (p.model === 'tower-of-london-site') supplantSitePlans(p.lat, p.lon, p.builtYear);
  }
  // The camera moving brings models into (and out of) reach.
  viewer.camera.percentageChanged = 0.05;
  viewer.camera.changed.addEventListener(() => {
    for (const { entity, p } of entities) gate(entity, p);
    gateCauseways();
    gateMingWall();
  });
  // Whole-site plans arriving later supplant any generic stand-in (gate()).
  window.addEventListener('chronos:siteplans-loaded', () => {
    for (const { entity, p } of entities) gate(entity, p);
  });
}

/**
 * THE GLOBE IS THE VIEWER: place any site's archetype at its own coordinates
 * (once), so "Visit on the globe" always has something standing there.
 * Returns true when a model does (or already did) stand at this spot.
 */
export function ensurePlacement(t: { model: string; title: string; lat: number; lon: number; builtYear?: number }): number | null {
  if (!theViewer || !theManifest[t.model]?.footprint) return null;
  // Already standing here (curated or previously visited)? ~0.03° ≈ 3 km.
  // Return ITS build year — a curated placement's year (e.g. the Eye's 2000)
  // wins over the event's looser date (1999), so the dive nudges to a year
  // where the model is actually born, not a hair before it.
  const existing = entities.find(
    (e) => e.p.model === t.model && Math.abs(e.p.lat - t.lat) < 0.03 && Math.abs(e.p.lon - t.lon) < 0.03,
  );
  if (existing) return existing.p.builtYear;
  // A CURATED model of the real site already stands here (a whole-site
  // temple — Uxmal's Magician — or any hand-placed monument within ~1 km):
  // a generic archetype beside it would only be wrong (a dark stepped
  // pyramid sat on Uxmal's pin, 11 Oct 2026). Dive to the real one instead.
  const curated = entities.find((e) => !e.p.generic && curatedCovers(e.p, t));
  if (curated) return curated.p.builtYear;
  // …nor beside a whole-site ground plan (Monte Albán is plan-only).
  if (sitePlanNear(t.lat, t.lon)) return t.builtYear ?? null;
  const builtYear = t.builtYear ?? -3000;
  addPlacement({ model: t.model, title: t.title, lat: t.lat, lon: t.lon, builtYear, generic: true });
  return builtYear;
}

/** The live Cesium viewer, for other on-globe stages (battles). */
export function getViewer(): Cesium.Viewer | null {
  return theViewer;
}

// Register the regular build-window monuments (giza, stonehenge, amphitheatre)
// into the shared STAGE_TABLE from their own builtYear/buildYears, so every
// additive-phase model — the hand-listed irregular ones (Tower of London) and
// these — resolves through the one stageFor() lookup in ./stageTable.
for (const s of PLACEMENTS) {
  if (!s.buildYears || STAGE_TABLE[s.model]) continue;
  STAGE_TABLE[s.model] = buildStages(s.builtYear, s.buildYears);
}

/** "Plato's Atlantis, imagined" switched on in the Richat panel. */
let atlantisVision = false;
/** Show (or hide) the imagined Atlantis on the Richat. */
export function setAtlantisVision(on: boolean): void {
  if (on === atlantisVision) return;
  atlantisVision = on;
  watersDry = false;
  watersMud = 0;
  for (const { entity, p } of entities) if (isVision(p)) gate(entity, p);
  showWaters(on);
  theViewer?.scene.requestRender();
}
/** The deluge's hold on the vision: 0-1 brown in the draped waters, and the
 * northern rivers and falls dry once the lake that feeds them is empty. */
let watersMud = 0;
let watersDry = false;
export function setAtlantisWaters(mud: number, dry: boolean): void {
  watersMud = mud;
  if (dry === watersDry) return;
  watersDry = dry;
  for (const { entity, p } of entities) if (p.model === 'atlantis-falls') gate(entity, p);
  for (const e of northernWaters) e.show = atlantisVision && !dry;
}
/** The rivers and the outflow (our invention, not Plato's), built on first use. */
let northernWaters: Cesium.Entity[] = [];
let waters: Cesium.Entity[] = [];
function showWaters(on: boolean): void {
  if (!theViewer) return;
  if (on && !waters.length) {
    const look = {
      margin: { colour: Cesium.Color.fromCssColorString('#7c8a58'), z: 0 }, // damp, green banks
      water: { colour: Cesium.Color.fromCssColorString('#2b7f99'), z: 1 },
      white: { colour: Cesium.Color.fromCssColorString('#eef8fa'), z: 2 },
    };
    const lite = budgetTier() === 'software';
    // Lite gets fewer lengths and no margins on the rivers; either way a few KB
    // of polygons, draped on the real terrain.
    const rivers = [...riverRibbons(), ...chuteRibbons()].filter((g) => !lite || g.band !== 'margin');
    const mud = Cesium.Color.fromCssColorString('#7a5c3a');
    waters = [...rivers, ...estuaryRibbon(lite ? 6 : 12)].map((g) => {
      const base = look[g.band].colour.withAlpha(g.alpha), to = mud.withAlpha(g.alpha);
      return theViewer!.entities.add({
        polygon: {
          hierarchy: new Cesium.PolygonHierarchy(Cesium.Cartesian3.fromDegreesArray(g.ring.flat())),
          // A callback colour changes in place; a new material would rebuild the polygon.
          material: new Cesium.ColorMaterialProperty(new Cesium.CallbackProperty(
            (_, result) => Cesium.Color.lerp(base, to, watersMud, (result as Cesium.Color | undefined) ?? new Cesium.Color()), false)),
          classificationType: Cesium.ClassificationType.TERRAIN,
          zIndex: look[g.band].z,
        },
      });
    });
    northernWaters = waters.slice(0, rivers.length);
  }
  for (const e of waters) e.show = on;
}

// Cesium ModelVisualizer accepts a completed async load by entity id alone.
// Changing URI in place can leave two primitives alive under one id. Keep the
// placement off-scene and retire its render entity before loading another URI.
const rendered = new Map<string, Cesium.Entity>();
let generation = 0;

function removeRendered(viewer: Cesium.Viewer, id: string): void {
  const old = rendered.get(id);
  if (!old) return;
  viewer.entities.remove(old);
  // Release subscriptions to the placement's shared properties.
  old.model = undefined;
  old.position = undefined;
  old.orientation = undefined;
  rendered.delete(id);
  loadWatch?.forget(id);
}

function syncSeat(entity: Cesium.Entity): void {
  const active = rendered.get(entity.id);
  if (!active || !entity.model) return;
  active.position = entity.position;
  active.orientation = entity.orientation;
}

function gate(entity: Cesium.Entity, p: Placement): void {
  const viewer = theViewer;
  if (!viewer || viewer.isDestroyed()) return;
  const previousUri = entity.model?.uri;
  resolveModel(entity, p);
  const active = rendered.get(entity.id);
  if (active && previousUri === entity.model?.uri) {
    if (active.show !== entity.show) {
      active.show = entity.show;
      if (entity.show) {
        const uri = entity.model?.uri?.getValue(viewer.clock.currentTime);
        if (uri) loadWatch?.watch(entity.id, uri);
      }
      viewer.scene.requestRender();
    }
    return;
  }
  removeRendered(viewer, entity.id);
  if (entity.show && entity.model) {
    const next = viewer.entities.add({
      id: `${entity.id}:${++generation}`,
      position: entity.position,
      orientation: entity.orientation,
    });
    shareModel(next, entity);
    rendered.set(entity.id, next);
    const uri = entity.model.uri?.getValue(viewer.clock.currentTime);
    if (uri) loadWatch?.watch(entity.id, uri);
  }
  if (active || entity.show) viewer.scene.requestRender();
}

function resolveModel(entity: Cesium.Entity, p: Placement): void {
  if (isVision(p)) {
    // The vision is a toggle, never the default. The timeline only moves its
    // destruction, and only while it is on (lib/atlantisDeluge.ts).
    entity.show = atlantisVision && cameraNear(p) && !(watersDry && p.model === 'atlantis-falls');
    if (!entity.model || p.model !== 'rings') return;
    // Phones / no-GPU machines get the light build (same plan, same footprint).
    const lite = budgetTier() === 'software' && theManifest['rings-lite']?.footprint;
    const uri = `./models/${lite ? 'rings-lite' : 'rings'}.glb`;
    const current = (entity.model.uri as Cesium.Property | undefined)?.getValue(Cesium.JulianDate.now());
    if (current !== uri) entity.model.uri = new Cesium.ConstantProperty(uri);
    return;
  }
  const curYear = yearsBPToYear(lastYearsBP);
  // The stage TIMES are the placement's own (same for both Colosseum models);
  // the FILES are the shown model's.
  const model = p.model;
  const { suffix: staged, bornYear } = stageFor(p.model, p.builtYear, curYear);
  // Only ever point at a stage glb we actually exported; else fall back to base.
  // Hadrian's Wall builds every stage in the browser (lib/gwDrape.ts) and maps
  // a stage with no file to its stock file below (lib/hwStages.ts).
  let suffix = staged && (theManifest[`${model}${staged}`]?.footprint || model === 'hadrians-wall') ? staged : '';
  // The ruin we know overrides once its date arrives.
  if (p.ruinYear != null && curYear >= p.ruinYear && theManifest[`${model}-ruin`]?.footprint) {
    suffix = '-ruin';
  }

  const born = curYear >= bornYear;
  const gone = p.endYear != null && lastYearsBP < yearToYearsBP(p.endYear);
  const buried = p.buried != null && curYear >= p.buried[0] && curYear < p.buried[1];
  // A generic stand-in never shows beside a whole-site ground plan — even one
  // placed by a dive before the plans finished loading.
  const supplanted = !!p.generic && sitePlanNear(p.lat, p.lon);
  entity.show = lastShowSites && born && !gone && !buried && !supplanted && cameraNear(p);
  if (entity.show && !p.sinkM && !isDrapedModel(model) && !baseGround.has(entity.id) && !grounding.has(entity.id)) void findBase(entity, p);
  gateClip(entity, p);
  // The photo comes true at the ruin date (or, with no ruin, the build date).
  const patches = covers.get(entity.id);
  if (patches) {
    const trueFrom = typeof p.cover?.until === 'number'
      ? p.cover.until
      : p.cover?.until === 'built'
      ? p.builtYear
      : p.ruinYear != null && theManifest[`${p.model}-ruin`]?.footprint ? p.ruinYear : bornYear;
    const on = lastShowSites && !supplanted && cameraNear(p) && curYear < trueFrom;
    for (const c of patches) {
      const w = coverWindow.get(c);
      const show = on && (!w || ((w[0] == null || curYear >= w[0]) && (w[1] == null || curYear < w[1])));
      if (c.show !== show) c.show = show;
    }
  }

  if (!entity.model) return;
  if (isDrapedModel(model) && entity.show && gateDraped(entity, p, suffix)) return;
  // Hadrian's Wall keeps only two stage files on disk (lib/hwStages.ts): when
  // it cannot be draped, the nearer of the two stands in for the stage.
  if (model === 'hadrians-wall') suffix = hwStockSuffix(suffix);
  const uri = `./models/${fileFor(model + suffix)}.glb`;
  const current = (entity.model.uri as Cesium.Property | undefined)?.getValue(Cesium.JulianDate.now());
  if (current !== uri) entity.model.uri = new Cesium.ConstantProperty(uri);
}

/**
 * A Great Wall section that should be standing: stand its DRAPED build (sampled
 * from the globe's terrain, lib/gwDrape.ts) instead of the rigid stock glb.
 * Returns true when this took care of the entity (shown draped, hidden while
 * the terrain is being sampled, or hidden on the ellipsoid); false to let the
 * stock glb stand (sections only, when the terrain could not be sampled).
 */
function gateDraped(entity: Cesium.Entity, p: Placement, suffix: string): boolean {
  const viewer = theViewer;
  if (!viewer || !entity.model) return false;
  if (!modernTerrain()) {
    entity.show = false; // deep time: the smooth ellipsoid carries no wall
    return true;
  }
  const again = () => gate(entity, p);
  if (drapeStatus(p.model) === 'idle') requestDrape(viewer, p.model, again);
  if (drapeStatus(p.model) === 'failed') {
    // No terrain heights: a section keeps its stock glb; Badaling's stock one
    // carries a made-up ridge, so it stays hidden rather than float on the hills.
    if (p.model === 'great-wall') entity.show = false;
    // Hung draped before (a later stage failed to build)? Seat it as stock again.
    const was = (entity.model.uri as Cesium.Property | undefined)?.getValue(Cesium.JulianDate.now());
    if (typeof was === 'string' && was.startsWith('blob:')) seat(entity, p);
    return p.model === 'great-wall';
  }
  const uri = drapeUri(p.model, suffix, again);
  if (!uri) {
    entity.show = false; // not built yet: never the rigid model meanwhile
    return true;
  }
  const current = (entity.model.uri as Cesium.Property | undefined)?.getValue(Cesium.JulianDate.now());
  if (current !== uri) {
    seat(entity, p);
    entity.model.uri = new Cesium.ConstantProperty(uri);
  }
  return true;
}

/** Timeline + layer gate — call whenever the year or the Sites toggle moves. */
export function updateGlobeModelVisibility(currentYearsBP: number, showSites: boolean): void {
  // Match the calendar year displayed for fractional slider positions.
  lastYearsBP = yearToYearsBP(Math.round(yearsBPToYear(currentYearsBP)));
  lastShowSites = showSites;
  for (const { entity, p } of entities) gate(entity, p);
  gateCauseways();
  gateMingWall();
}

/**
 * The Ming wall's whole line (lib/mingWallLine.ts), Jiayu Pass to Old Dragon's
 * Head, in the Ming years. Inside a surveyed stretch's window it gives way to
 * that stretch's own model while the model stands.
 */
function gateMingWall(): void {
  updateMingWall(yearsBPToYear(lastYearsBP), lastShowSites, (model) =>
    entities.some(({ entity, p }) => p.model === model && entity.show),
  );
}
