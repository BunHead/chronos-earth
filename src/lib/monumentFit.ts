// Chronos Earth — sizing & orienting every monument on real ground.
//
// The Stonehenge fix taught us a monument needs three real-world facts to sit
// right on the satellite: its real SIZE (so it doesn't dwarf the imagery), the
// ZOOM that frames it, and which way it FACES. This turns that hand-work into a
// table + a formula so every archetype sizes and orients itself. Marquee sites
// get exact figures; the long tail falls back to a sensible per-archetype guess
// until the harvest can fetch real dimensions from Wikidata.

import MESO_TEMPLES from '../data/meso-temples.json';
import { PEVERIL_FIT_WIDTH_M } from './peverilFit';
import { HADDON_FIT_WIDTH_M } from './haddonFit';
import { HW_FIT_WIDTH_M } from './hwStages';
import { ANGKOR, KHAZNEH, PARTHENON, TAJ } from './iconDims';
import { AQUEDUCT, LOUVRE, PONT, TBRIDGE, TOWER_LONDON } from './remodelDims';
import { OPERA_FIT } from './operaHouseDims';
import {
  AMPH_EARTH, AMPH_ELJEM, AMPH_NIMES, BENT, CASTLE, CESTIUS, DJOSER, HILLFORT, MEROE, PYRAMID_GENERIC, RED,
  ROMAN_FORT, SACRE_COEUR, genericPyramidWidth,
} from './archetypeDims';

export interface MonumentFit {
  /** Real-world footprint width in metres. */
  widthM: number;
  /** Compass bearing the model's front (local +Z) should face, degrees from N. */
  facingDeg: number;
}

// Specific, well-known monuments — real footprint (m) and facing where known.
// `match` is a lowercase substring of the title (first hit wins).
const KNOWN: Array<{ match: string; widthM: number; facingDeg?: number }> = [
  // The Monument Model Audit's remade archetypes (Dec 2026), each in true
  // metres (lib/archetypeDims.ts): a named site at its own published size.
  // Before 'giza' and the rest — first hit wins.
  { match: 'pyramid of djoser', widthM: DJOSER.extentM, facingDeg: 0 },
  { match: 'bent pyramid', widthM: BENT.extentM, facingDeg: 0 },
  { match: 'red pyramid', widthM: RED.extentM, facingDeg: 0 },
  { match: 'pyramid of cestius', widthM: CESTIUS.extentM, facingDeg: 0 },
  { match: 'pyramids of meroe', widthM: MEROE.extentM, facingDeg: 0 },
  // Pyramids drawn with the generic complex, at their own base (Lehner 2008:
  // Sahure 78.75 m; Senusret III 105 m), so the court scales with them.
  { match: 'pyramid of sahure', widthM: genericPyramidWidth(78.75), facingDeg: 0 },
  { match: 'senusret iii', widthM: genericPyramidWidth(105), facingDeg: 0 },
  // The great stone amphitheatres, each lying along its own ruins: the long
  // axis was measured on satellite imagery (audit, 21 Dec 2026) and the model's
  // long axis runs east-west at facing 0, so facing = 90 − the axis's bearing
  // (as the Colosseum's −19.5 for 109.5°). Sizes are the published long axis:
  // Pula 132 m and Capua 170 m (Wikipedia); Verona's 152 m is measured on the
  // same imagery.
  { match: 'amphitheater of nîmes', widthM: AMPH_NIMES.extentM, facingDeg: 30 },
  { match: 'amphitheatre of nîmes', widthM: AMPH_NIMES.extentM, facingDeg: 30 },
  { match: 'arena of nîmes', widthM: AMPH_NIMES.extentM, facingDeg: 30 },
  { match: 'el jem', widthM: AMPH_ELJEM.extentM, facingDeg: 22 },
  { match: 'el djem', widthM: AMPH_ELJEM.extentM, facingDeg: 22 },
  { match: 'pula arena', widthM: 132, facingDeg: 68 },
  { match: 'verona arena', widthM: 152, facingDeg: -56 },
  { match: 'capua vetere', widthM: 170, facingDeg: 86 },
  // Maiden Castle, Dorset: 19 ha inside its ramparts (Sharples 1991, as given
  // by Wikipedia), about 2.2 times as long as it is wide. Its long axis with
  // the ramparts comes to roughly 850 m — an estimate from the area, stated.
  { match: 'maiden castle', widthM: 850, facingDeg: 0 },
  // The Saalburg's cohort fort: 3.2 ha (Wikipedia), about 221 × 147 m inside
  // the wall; the fort plan's 140 m long side scaled to its 221 m.
  { match: 'saalburg', widthM: Math.round((ROMAN_FORT.extentM * 221) / ROMAN_FORT.fortZ), facingDeg: 0 },
  // The Sacré-Cœur: 85 m long, its portico facing south over Paris.
  { match: 'sacré-cœur', widthM: SACRE_COEUR.extentM, facingDeg: 0 },
  { match: 'sacre-coeur', widthM: SACRE_COEUR.extentM, facingDeg: 0 },
  // The Giza pyramids, each its own true-metre model (Monument3D buildGizaPart):
  // widths are the real bases (Wikipedia; Verner 2007). Before 'giza' — first hit wins.
  { match: 'pyramid of khufu', widthM: 230.33, facingDeg: 0 },
  { match: 'pyramid of khafre', widthM: 215.25, facingDeg: 0 },
  { match: 'pyramid of menkaure', widthM: 104.6, facingDeg: 0 },
  { match: 'pyramid g1-a', widthM: 49.5, facingDeg: 0 },
  { match: 'pyramid g1-b', widthM: 49.5, facingDeg: 0 },
  { match: 'pyramid g1-c', widthM: 46.25, facingDeg: 0 },
  { match: 'pyramid g3-a', widthM: 44, facingDeg: 0 },
  { match: 'pyramid g3-b', widthM: 31, facingDeg: 0 },
  { match: 'pyramid g3-c', widthM: 31, facingDeg: 0 },
  { match: 'giza pyramids', widthM: 1000 }, // whole plateau: Menkaure west edge → Sphinx east edge
  // 'sphinx' MUST precede 'giza': first-hit-wins, and "Great Sphinx of Giza"
  // contains "giza" — without this it sized as the 230 m pyramid base, not the
  // 73 m lion (the Captain's "grew up" behemoth).
  { match: 'sphinx', widthM: 73, facingDeg: 90 }, // the Sphinx faces due east
  { match: 'giza', widthM: 230 },
  { match: 'great pyramid', widthM: 230 },
  { match: 'pyramid of the sun', widthM: 220 },
  { match: 'teotihuac', widthM: 220 },
  { match: 'colosseum', widthM: 190 },
  // Its long axis points to bearing 77.1° (OpenStreetMap), not due east.
  { match: 'parthenon', widthM: PARTHENON.extentM, facingDeg: PARTHENON.facingDeg },
  { match: 'notre-dame', widthM: 130, facingDeg: 242.5 }, // Captain's globe eyeball 2026-07-12: 30° clockwise from 270 overshot by 2–3°, eased back
  { match: 'notre dame', widthM: 130, facingDeg: 242.5 }, // Captain's globe eyeball 2026-07-12: matches the hyphenated entry above
  // The Paris trio. Bearings READ off geo calibration plan-renders 2026-07-12:
  // the Eiffel Tower's faces look NW to the Trocadéro, piers at the cardinal
  // corners (B≈315 → θ=180−315≡225 — confirmed against the Champ-de-Mars axis);
  // the Arc's front faces SE down the Champs-Élysées (B≈115 → θ=65, long axis
  // 25/205 matches the real footprint). The Louvre
  // is north-up on its OSM plan (louvrePalace.ts).
  { match: 'eiffel', widthM: 125, facingDeg: 225 },
  { match: 'arc de triomphe', widthM: 45, facingDeg: 65 },
  { match: 'arc-triomphe', widthM: 45, facingDeg: 65 },
  { match: 'louvre', widthM: LOUVRE.extentM, facingDeg: LOUVRE.facingDeg },
  { match: 'hagia sophia', widthM: 82 },
  { match: 'pantheon', widthM: 44 },
  { match: 'taj mahal', widthM: TAJ.extentM, facingDeg: TAJ.facingDeg }, // with its mosque and guest house
  { match: 'angkor wat', widthM: ANGKOR.extentM, facingDeg: ANGKOR.facingDeg }, // Angkor Wat faces west
  { match: 'borobudur', widthM: 123 },
  // Eridu's ziggurat platform is about 61 m × 46 m; the model carries the tell
  // it stands on as well, so the fit is set to the mound, not the brickwork.
  // Amar-Sin's stair faced north-east → θ = 180 − 45 = 135, so facingDeg 45.
  { match: 'eridu', widthM: 95, facingDeg: 45 },
  { match: 'ziggurat', widthM: 85, facingDeg: 45 },
  { match: 'chich', widthM: 55 },
  { match: 'kukulc', widthM: 55 },
  { match: 'tikal', widthM: 55 },
  // Machu Picchu is authored in TRUE site metres around its pin (x east, z
  // south; OSM footprints + DEM), so its facing is 0 and its width is simply
  // the model's own span: the citadel, its terraces and the forested fall
  // around them run 560 m north–south.
  { match: 'machu picchu', widthM: 560, facingDeg: 0 },
  { match: 'khazneh', widthM: KHAZNEH.extentM, facingDeg: KHAZNEH.facingDeg },
  { match: 'petra', widthM: 40 },
  { match: 'karnak', widthM: 200 },
  { match: 'abu simbel', widthM: 38, facingDeg: 90 }, // the great temple faces east
  { match: 'richat', widthM: 12000 }, // ~40 km across — 'Visit' frames the real landform (Plato's city is a toggle)
  // London expansion — real footprints (m); facings READ off geo plan-renders
  // on the real satellite imagery 2026-07-12 (world −Z = north, +X = east).
  { match: 'tower bridge', widthM: TBRIDGE.extentM, facingDeg: TBRIDGE.facingDeg },
  { match: "st paul", widthM: 75, facingDeg: 245 }, // west front to the WSW, nave ENE–WSW
  { match: "st. paul", widthM: 75, facingDeg: 245 },
  // The whole fortress on its plan, north-up (towerOfLondon.ts).
  { match: 'tower of london', widthM: TOWER_LONDON.extentM, facingDeg: TOWER_LONDON.facingDeg },
  { match: 'the shard', widthM: 55 }, // rotationally near-symmetric — facing immaterial
  { match: '30 st mary axe', widthM: 50 },
  { match: 'gherkin', widthM: 50 },
  // Sydney Opera House: authored north-up on its OSM plan (operaHouse.ts).
  { match: 'sydney opera', ...OPERA_FIT },
];

// Per-archetype fallback: a typical real footprint (m) and a default facing.
const BY_MODEL: Record<string, MonumentFit> = {
  // Four world icons in true metres (lib/iconDims.ts): scale 1 on the globe.
  parthenon: { widthM: PARTHENON.extentM, facingDeg: PARTHENON.facingDeg },
  angkor: { widthM: ANGKOR.extentM, facingDeg: ANGKOR.facingDeg },
  'taj-mahal': { widthM: TAJ.extentM, facingDeg: TAJ.facingDeg },
  khazneh: { widthM: KHAZNEH.extentM, facingDeg: KHAZNEH.facingDeg },
  tpillars: { widthM: 30, facingDeg: 0 },
  stonehenge: { widthM: 110, facingDeg: 0 },
  // Authored in true metres (stonehengeSite.ts), so widthM = the exported
  // footprint and the site stands at scale 1; north-aligned like Giza.
  'stonehenge-site': { widthM: 124.3, facingDeg: 0 },
  'round-barrow': { widthM: 24, facingDeg: 0 },
  // The remade archetypes (Monument Model Audit, Dec 2026) are authored in
  // true metres (lib/archetypeDims.ts): widthM is each one's own extent, so a
  // site of the typical size stands at scale 1.
  pyramid: { widthM: PYRAMID_GENERIC.extentM, facingDeg: 0 },
  'pyramid-djoser': { widthM: DJOSER.extentM, facingDeg: 0 },
  'pyramid-bent': { widthM: BENT.extentM, facingDeg: 0 },
  'pyramid-red': { widthM: RED.extentM, facingDeg: 0 },
  'pyramid-cestius': { widthM: CESTIUS.extentM, facingDeg: 0 },
  'pyramid-meroe': { widthM: MEROE.extentM, facingDeg: 0 },
  hillfort: { widthM: HILLFORT.extentM, facingDeg: 0 },
  'roman-fort': { widthM: ROMAN_FORT.extentM, facingDeg: 0 },
  'amphitheatre-masonry': { widthM: AMPH_NIMES.extentM, facingDeg: 0 },
  'amphitheatre-great': { widthM: AMPH_ELJEM.extentM, facingDeg: 0 },
  'sacre-coeur': { widthM: SACRE_COEUR.extentM, facingDeg: 0 },
  'stepped-pyramid': { widthM: 120, facingDeg: 0 },
  sphinx: { widthM: 73, facingDeg: 90 },
  circle: { widthM: 40, facingDeg: 0 },
  settlement: { widthM: 90, facingDeg: 0 },
  castle: { widthM: CASTLE.extentM, facingDeg: 0 },
  mansion: { widthM: 65, facingDeg: 0 },
  cathedral: { widthM: 110, facingDeg: 90 },
  'greek-temple': { widthM: 65, facingDeg: 90 },
  'temple-tower': { widthM: 60, facingDeg: 0 },
  aqueduct: { widthM: AQUEDUCT.extentM, facingDeg: AQUEDUCT.facingDeg },
  'pont-du-gard': { widthM: PONT.extentM, facingDeg: PONT.facingDeg }, // its real line, SE by bearing 131.5 (pontDuGard.ts)
  pagoda: { widthM: 30, facingDeg: 0 },
  lighthouse: { widthM: 25, facingDeg: 0 },
  'leaning-tower': { widthM: 21, facingDeg: 0 }, // widest axis N–S: 18.8 m base steps plus the ~3.9 m southward lean of the top; facing 0 keeps the authored +Z lean pointing south
  amphitheatre: { widthM: AMPH_EARTH.extentM, facingDeg: 0 },
  // The true-metre Colosseum (components/colosseum.ts): 189 m on its long axis,
  // authored east–west and turned 19.5° clockwise to the real bearing (109.5°).
  colosseum: { widthM: 189, facingDeg: -19.5 },
  impact: { widthM: 120, facingDeg: 0 },
  // Built in TRUE METRES (lib/precursorMesh.ts), so the width is the model's
  // own span — scale ×1 — and facing 0 keeps its x east, z south.
  'ravne-tunnels': { widthM: 144.164, facingDeg: 0 },
  'bimini-beachrock': { widthM: 570.995, facingDeg: 0 },
  'yonaguni-rock': { widthM: 220, facingDeg: 0 },
  megalith: { widthM: 45, facingDeg: 0 },
  // Real scans, baked in true metres (north = -Z): widthM = manifest footprint,
  // so they stand at scale 1. Göbekli: scaled so the central pillars stand
  // ~5.5 m (Taş Tepeler, Enclosure D) — ~36 x 47 m, under the ~39 x 45 m roof.
  // Pumapunku: the largest slab = 8.12 m (Vranich 2018), platform row N–S on
  // the east edge as published.
  'gobekli-scan': { widthM: 46.758, facingDeg: 0 },
  'pumapunku-scan': { widthM: 41.46, facingDeg: 0 },
  // Karahan Tepe: x1.7 m/unit so Str. AD's final-phase interior is ~18 m (Karul
  // 2021/2025), matching the AD-AB-AA spacing on the satellite photo.
  'karahan-scan': { widthM: 98.121, facingDeg: 0 },
  // Nazca Hummingbird: x22.4 m/unit, registered against the satellite photo
  // (lines, scarp and hills overlay), giving the published ~66 m wingspan.
  'nazca-hummingbird-scan': { widthM: 121.812, facingDeg: 0 },
  // Plato's Atlantis, imagined (components/atlantisCity.ts), fitted to the
  // Richat's own ridges: the city is 16 km across and its plain 24 km, 960
  // units of 25 m in both builds. facingDeg −48 turns the canal (local +Z) to
  // bearing 228°: south-west, out through the groove that breaches the outer ridge.
  rings: { widthM: 24000, facingDeg: -48 },
  // Its northern waterfalls, in the same frame and at the same scale.
  'atlantis-falls': { widthM: 25302, facingDeg: -48 },
  // Seven Wonders of the Ancient World — real footprints (m) of what stood.
  // The Hanging Gardens (components/hangingGardens.ts), a representation in
  // true metres: Diodorus' 4 plethra (120 m) on a 128 m ground slab.
  'hanging-gardens': { widthM: 128, facingDeg: 0 },
  // Sennacherib's garden at Nineveh (components/ninevehGarden.ts), a
  // representation on a 140 m ground slab. facingDeg 90 turns the front (local
  // +Z, the low side) to bearing 90: east, toward the river Khosr, which the
  // mound's slope falls to in the Esri imagery (read 06 Dec 2026).
  'nineveh-garden': { widthM: 140, facingDeg: 90 },
  'zeus-statue': { widthM: 88, facingDeg: 0 }, // the temple's precinct (zeus.ts): long axis east-west
  'artemis-temple': { widthM: 115, facingDeg: 0 },
  // The Mausoleum (components/mausoleum.ts) in true metres on its 60 m court,
  // so widthM is the court's span. Its long axis runs east-west (Pliny).
  mausoleum: { widthM: 60, facingDeg: 0 },
  // The Colossus (components/colossus.ts) in true metres on its 50 m apron, so
  // widthM is its own span (scale ×1). No source gives its facing: left at 0.
  colossus: { widthM: 50, facingDeg: 0 },
  // The Pharos (components/pharos.ts) in true metres on its 64 m walled court,
  // so widthM is the court's span. Its door faces +Z (south), toward the city.
  pharos: { widthM: 64, facingDeg: 0 },
  giza: { widthM: 1000, facingDeg: 0 }, // the whole plateau scene
  'giza-khufu': { widthM: 230.33, facingDeg: 0 },
  'giza-khafre': { widthM: 215.25, facingDeg: 0 },
  'giza-menkaure': { widthM: 104.6, facingDeg: 0 },
  'giza-queen': { widthM: 49.5, facingDeg: 0 },
  'giza-queen-step': { widthM: 31, facingDeg: 0 },
  // London landmarks — real footprints (m). Facing numbers were READ off
  // calibration plan-renders on real satellite terrain (world −Z = imagery
  // north, +X = imagery east — confirmed at Westminster), not guessed.
  buckingham: { widthM: 108, facingDeg: 90 }, // East Front faces the Victoria Memorial (east)
  westminster: { widthM: 265, facingDeg: 90 },
  // True metres on the OSM plan, north-aligned (westminsterSite.ts): scale 1.
  'st-pauls-site': { widthM: 157.5, facingDeg: 0 }, // true metres (stPaulsSite.ts)
  'tower-of-london-site': { widthM: 281.3, facingDeg: 0 }, // true metres on the OSM plan (towerOfLondonSite.ts)
  'tower-bridge-site': { widthM: 331.8, facingDeg: 0 }, // true metres on the OSM plan (towerBridgeSite.ts)
  'buckingham-site': { widthM: 313.0, facingDeg: 0 }, // true metres on the OSM plan (buckinghamSite.ts)
  'westminster-site': { widthM: 303.7, facingDeg: 0 }, // long axis along the Thames, Elizabeth Tower at the north end
  'london-eye': { widthM: 130, facingDeg: 270 }, // wheel parallel to the river, A-frame on the east (land) side
  'tower-bridge': { widthM: TBRIDGE.extentM, facingDeg: TBRIDGE.facingDeg }, // true metres (towerBridge.ts)
  'st-pauls': { widthM: 75, facingDeg: 245 }, // west front to the WSW
  'tower-of-london': { widthM: TOWER_LONDON.extentM, facingDeg: TOWER_LONDON.facingDeg }, // true metres on the OSM plan (towerOfLondon.ts)
  shard: { widthM: 55, facingDeg: 0 }, // rotationally symmetric
  gherkin: { widthM: 50, facingDeg: 0 },
  // The Paris trio — same bearings as their KNOWN rows above.
  eiffel: { widthM: 125, facingDeg: 225 },
  'arc-triomphe': { widthM: 45, facingDeg: 65 },
  louvre: { widthM: LOUVRE.extentM, facingDeg: LOUVRE.facingDeg }, // the whole palace, north-up (louvrePalace.ts)
  // Liberty Island: Fort Wood's star is ~100 m across; she faces ~SE (bearing
  // ~135°, toward ships entering the harbour) → θ = 180 − 135 = 45.
  liberty: { widthM: 100, facingDeg: 45 },
  'machu-picchu': { widthM: 560, facingDeg: 0 }, // authored north-up in true metres
  'edinburgh-castle': { widthM: 580, facingDeg: 0 },
  // Castlehill to the Netherbow and the ridge under it, authored north-up in
  // true metres (components/royalMile.ts): 835 m west to east.
  'royal-mile': { widthM: 835, facingDeg: 0 }, // Castle Rock and its tail, authored north-up in true metres
  // The Canongate, Netherbow to Holyrood, and the ground under it, authored
  // north-up in true metres (components/canongate.ts): 830 m west to east.
  canongate: { widthM: 830, facingDeg: 0 },
  'neuschwanstein': { widthM: 320, facingDeg: 0 }, // its ridge, authored north-up in true metres
  // Castle Rock and its skirt, authored north-up in true metres. (The old title
  // rule, 85 m facing 200, was for the generic boxes; the mansion's east front
  // really faces bearing 53, read off the imagery: components/nottinghamCastle.ts.)
  'nottingham-castle': { widthM: 366, facingDeg: 0 },
  // Chesterfield's parish church (components/crookedSpire.ts), authored north-up
  // in true metres: 52.7 m long (173 ft), turned 3.5 degrees, so 55.64 m from
  // west to east over its end buttresses.
  'crooked-spire': { widthM: 55.64, facingDeg: 0 },
  // The house, its wing, the garden beside it, the Canal Pond and the Cascade,
  // authored north-up in true metres: the walls run north–south and east–west
  // to within 1°, read off Esri's map and photo (components/chatsworth.ts).
  // 664 m is its longest span, north to south: the viewer's bank north of the
  // gatehouse to the grass beyond the pond's south end.
  'chatsworth': { widthM: 664, facingDeg: 0 },
  // Bolsover Castle (components/bolsoverCastle.ts), authored north-up in true
  // metres round the Wikidata point; the width is its own longest span, north
  // to south, the same in every stage (SITE_SPAN_M: 97 m north to 54 m south).
  'bolsover-castle': { widthM: 151, facingDeg: 0 },
  // Hardwick Hall and the Old Hall (components/hardwickHall.ts), authored
  // north-up in true metres: its ground slab and bank run 236 m west to east
  // (the Old Hall stands 130 m west of the New Hall). The houses' own 6.5°
  // turn is built in, read off Esri's map and photo.
  'hardwick-hall': { widthM: 236, facingDeg: 0 },
  // The house, its 1823 wing and a pad of ground, in true metres. It turns
  // itself to face as it really does (components/wollatonHall.ts: the
  // entrance front to bearing 319, read off Esri's photo), so the facing is 0.
  'wollaton-hall': { widthM: 88.6, facingDeg: 0 },
  // Derby Cathedral (components/derbyCathedral.ts): built in its own axes and
  // turned onto its real bearing (82.8, read off Esri's map), so the facing is 0.
  // The width is the world span of its invisible pad (derbyFitWidthM()).
  'derby-cathedral': { widthM: 71.85, facingDeg: 0 },
  // Peveril Castle (components/peverilCastle.ts), authored north-up in true
  // metres round the pin, on its crag's ground block (168 m square, the same in
  // every stage: one shared constant, lib/peverilFit.ts), so the facing is 0.
  'peveril-castle': { widthM: PEVERIL_FIT_WIDTH_M, facingDeg: 0 },
  // Haddon Hall (components/haddonHall.ts), authored north-up in true metres
  // round the pin on its ground block (165 m east to west, the same in every
  // stage: one shared constant, lib/haddonFit.ts), so the facing is 0.
  'haddon-hall': { widthM: HADDON_FIT_WIDTH_M, facingDeg: 0 },
  // Hadrian's Wall (components/hadriansWall.ts), authored north-up in true
  // metres on its ground square (2.2 km, the same in every stage), so the
  // facing is 0. On the globe it is draped (lib/gwDrape.ts) and takes scale 1.
  'hadrians-wall': { widthM: HW_FIT_WIDTH_M, facingDeg: 0 },
  // The White House (components/whiteHouse.ts), authored north-up in true
  // metres (its walls run due east-west in OpenStreetMap), so the facing is 0.
  // The width is its invisible pad's east-west side (whFitWidthM()): the West
  // Wing to the new East Wing, the same in every stage.
  'white-house': { widthM: 223, facingDeg: 0 },
  'terracotta-army': { widthM: 266, facingDeg: 0 }, // Pit 1 (230 m) + its rim, authored north-up in true metres
  // 3D monuments batch 2, built in TRUE METRES (lib/landmarkMesh.ts): the
  // width is each model's own span (manifest footprint), so scale ×1.
  'temple-of-heaven': { widthM: 91, facingDeg: 0 }, // the altar's lowest tier, 91 m across
  'trajans-column': { widthM: 6.2, facingDeg: 0 }, // pedestal plinth
  'pompeys-pillar': { widthM: 5.4, facingDeg: 0 }, // pedestal footing
  // More Great Wall sections (components/greatWallSections.ts): each is its
  // ground square in true metres, north-up (the ground is viewer-only; the
  // width is still what the .glb footprint is measured over).
  'great-wall-mutianyu': { widthM: 2000, facingDeg: 0 },
  'great-wall-jinshanling': { widthM: 2000, facingDeg: 0 },
  'great-wall-simatai': { widthM: 1800, facingDeg: 0 },
  'great-wall-juyongguan': { widthM: 1400, facingDeg: 0 },
  'great-wall-jiayuguan': { widthM: 1200, facingDeg: 0 },
  'great-wall-laolongtou': { widthM: 900, facingDeg: 0 },
  'great-wall-gubeikou': { widthM: 2000, facingDeg: 0 },
  'great-wall-huangyaguan': { widthM: 1800, facingDeg: 0 },
  'great-wall-han': { widthM: 900, facingDeg: 0 },
  'great-wall-yumenguan': { widthM: 240, facingDeg: 0 },
  'great-wall': { widthM: 671.926, facingDeg: 0 }, // the ridge strip, authored north-up (the wall runs SW-NE)
  'forbidden-city': { widthM: 1150.45, facingDeg: 0 }, // the whole palace: the north moat's far bank to the Meridian Gate's wing pavilions, north-up
  'opera-house-site': { ...OPERA_FIT }, // the OSM plan, north-up (operaHouse.ts)
  // Whole-site temples (src/data/meso-temples.json): authored in true metres
  // with the stair at +Z, so width = their own footprint and θ = 180 − bearing.
  ...Object.fromEntries(
    (MESO_TEMPLES as Array<{ model: string; widthM: number; depthM: number; stairBearing: number; radial?: boolean; stairsInOutline?: boolean }>).map((t) => [
      t.model,
      // A radial pyramid's stairs stand 4 m proud on every side (mesoTemple.ts),
      // so its exported footprint is 8 m wider than the measured body.
      { widthM: Math.max(t.widthM, t.depthM) + (t.radial && !t.stairsInOutline ? 8 : 0), facingDeg: (180 - t.stairBearing + 360) % 360 },
    ]),
  ),
};

const DEFAULT: MonumentFit = { widthM: 80, facingDeg: 0 };

/** Real size + facing for a monument, by name first, then archetype. */
export function fitFor(title: string, model: string): MonumentFit {
  // A true-metre site model (westminster-site, tower-bridge-site …) carries its
  // own size and north-up frame; the title rules were for the old stylised
  // models and would rescale and turn it.
  if (model.endsWith('-site') && BY_MODEL[model]) return BY_MODEL[model];
  const t = String(title).toLowerCase();
  for (const k of KNOWN) {
    if (t.includes(k.match)) {
      const base = BY_MODEL[model] ?? DEFAULT;
      return { widthM: k.widthM, facingDeg: k.facingDeg ?? base.facingDeg };
    }
  }
  return BY_MODEL[model] ?? DEFAULT;
}

/** The globe's default dive: the camera looks down at 38 degrees. */
export const DEFAULT_VIEW_PITCH_DEG = 38;
/** Models that read better from a little higher. Peveril Castle: from 50
 * degrees the roofless keep's hollow and the low ruin round it show (Data's
 * review of PR #212); from 38 the keep's wall hides its own inside. */
const VIEW_PITCH_DEG: Record<string, number> = {
  'peveril-castle': 50,
};
/** How steeply (degrees below level) the globe's dive looks down at a model. */
export function viewPitchFor(model: string): number {
  return VIEW_PITCH_DEG[model] ?? DEFAULT_VIEW_PITCH_DEG;
}

const EARTH_M = 40_075_016.686; // equatorial circumference
/** Fraction of the ground view the monument should occupy — leaves context and
 * keeps the fixed camera framing it well for every archetype. */
const OCCUPANCY = 0.24;
/** The ground disc is CircleGeometry(40) → 80 units across, textured by a 3×3
 * satellite tile patch. */
const GROUND_UNITS = 80;
const TILE_PATCH = 3;

/**
 * Given a model's measured footprint (in scene units) and its real width, pick
 * the satellite zoom that frames it and the scale that makes it real-sized.
 * The result: every monument occupies ~OCCUPANCY of the view, at true scale on
 * imagery zoomed to match — so a 33 m ring and a 230 m pyramid both sit right.
 */
export function computeFit(footprintUnits: number, widthM: number, latDeg: number): { scale: number; zoom: number } {
  const cos = Math.max(0.05, Math.cos((latDeg * Math.PI) / 180));
  const targetGroundM = widthM / OCCUPANCY; // the 3-tile patch should span ~this
  const tileMeters = (z: number) => (EARTH_M / 2 ** z) * cos;
  let zoom = Math.round(Math.log2((EARTH_M * cos * TILE_PATCH) / targetGroundM));
  zoom = Math.min(19, Math.max(14, zoom));
  const metersPerUnit = (TILE_PATCH * tileMeters(zoom)) / GROUND_UNITS;
  const scale = widthM / (Math.max(0.001, footprintUnits) * metersPerUnit);
  return { scale, zoom };
}

/** A landmark this small (fit width, m) is its own thing, not a stand-in for a site. */
export const SMALL_LANDMARK_M = 30;

/**
 * Does a curated model at `c` already stand for the spot `t`? Within ~1 km a
 * generic archetype beside a curated site would only be wrong (a dark stepped
 * pyramid on Uxmal's pin), so the curated one wins. A SMALL landmark (a column,
 * an obelisk, a statue: fit width <= SMALL_LANDMARK_M) is a separate monument,
 * though, and stands unless it falls on the curated model's own ground (its
 * half-width + 40 m): Trajan's Column ~0.9 km from the Colosseum.
 */
export function curatedCovers(
  c: { model: string; title: string; lat: number; lon: number },
  t: { model: string; title: string; lat: number; lon: number },
): boolean {
  if (Math.abs(c.lat - t.lat) >= 0.01 || Math.abs(c.lon - t.lon) >= 0.01) return false;
  // The SAME site by name: a real scan sits on the excavation, which can be
  // ~130 m from the gazetteer pin (Karahan Tepe), so its archetype goes too.
  if (c.title === t.title) return true;
  const small = fitFor(t.title, t.model).widthM <= SMALL_LANDMARK_M;
  if (!small) return true;
  const dN = (t.lat - c.lat) * 111_320;
  const dE = (t.lon - c.lon) * 111_320 * Math.cos((c.lat * Math.PI) / 180);
  return Math.hypot(dN, dE) < fitFor(c.title, c.model).widthM / 2 + 40;
}
