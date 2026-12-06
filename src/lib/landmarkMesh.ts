/**
 * landmarkMesh.ts — 3D monuments batch 2 (18 Oct 2026): three landmarks whose
 * shape is well documented, built procedurally in TRUE METRES.
 *
 * Spencer's rules: only where the shape is well documented; no model is better
 * than a wrong one; small files. Each is a representation based on best known
 * evidence — the info panel says so (LANDMARK_NOTE).
 *
 *  - 'temple-of-heaven'  Hall of Prayer for Good Harvests, Temple of Heaven,
 *                        Beijing (1420; rebuilt 1890 after the 1889 fire).
 *                        Round hall with three blue-tiled eaves and a gilded
 *                        finial, ~32.7 m across, on the three-tier white
 *                        marble Altar of Prayer for Grain (5.6 m high; tiers
 *                        91 / 80 / 68 m across). Top of finial 38 m above the
 *                        ground. Sources give 38 m both with and without the
 *                        terrace; we take it to the ground (the lower figure).
 *                        https://en.wikipedia.org/wiki/Hall_of_Prayer_for_Good_Harvests
 *  - 'trajans-column'    Trajan's Column, Rome (AD 113). Carrara marble: the
 *                        column proper 29.78 m on a 5.29 m pedestal, 35.07 m in
 *                        all; shaft 3.7 m across. The bronze St Peter (1587)
 *                        on top is LEFT OFF — its size is not well documented.
 *                        https://en.wikipedia.org/wiki/Trajan%27s_Column ·
 *                        https://www.wikidata.org/wiki/Q192784
 *  - 'pompeys-pillar'    Pompey's Pillar, Alexandria (AD 298–302). One red
 *                        Aswan granite shaft 20.46 m tall, 2.71 m across at
 *                        its foot, with a Corinthian capital on a pedestal:
 *                        26.85 m in all.
 *                        https://en.wikipedia.org/wiki/Pompey%27s_Pillar_(column)
 *
 * Proportions not in those sources (eave heights, the pedestals' widths, the
 * capitals) are read off photographs and drawings and are approximate.
 *
 * Units: y up, y = 0 the ground; x east, z south (facing 0 on the globe). All
 * three are symmetric about y, so facing does not matter. Pure numbers, no
 * three.js: the in-app viewer (Monument3D) and the .glb generator
 * (scripts/build-landmark-models.mjs) both draw from it. Deterministic.
 */

export type LandmarkModel = 'temple-of-heaven' | 'trajans-column' | 'pompeys-pillar' | 'great-wall' | 'forbidden-city';
export const LANDMARK_MODELS: readonly LandmarkModel[] = [
  'temple-of-heaven', 'trajans-column', 'pompeys-pillar', 'great-wall', 'forbidden-city',
];

/**
 * Dated stage files beside the base .glb (`{model}{suffix}.glb`), each in the
 * base model's own frame so the globe scales them alike. The years they stand
 * are in lib/stageTable.ts (the Great Wall) and lib/globeModels.ts (the
 * Forbidden City's 1406-1420 build window).
 */
export const LANDMARK_STAGES: Partial<Record<LandmarkModel, readonly string[]>> = {
  'great-wall': ['-b30', '-b60', '-ruin'],
  'forbidden-city': ['-b30', '-b60', '-b90'],
};

/** Documented heights (m), ground to top, as built here — the tests hold the models to these. */
export const LANDMARK_HEIGHT_M: Record<LandmarkModel, number> = {
  'temple-of-heaven': 38,
  'trajans-column': 35.07,
  'pompeys-pillar': 26.85,
  // Not a documented figure: the wall is 7.8 m on its ridge, and the ridge's
  // rise (55 m) is representative — see greatWall(). On a survey, the top of
  // the summit tower (13.8 m) above the highest crest.
  'great-wall': GREAT_WALL_PROFILE.path ? greatWallTop() : 68.8,
  'forbidden-city': 37.95, // the Meridian Gate, the tallest building in the palace (the Hall of Supreme Harmony is 35.05 m)
};

export type { LandmarkMesh } from './meshBuilder.ts';

import { GREAT_WALL_PROFILE, type GreatWallProfile } from '../data/greatWallProfile.ts';
import { Builder, type LandmarkMesh, type V3 } from './meshBuilder.ts';
import { forbiddenCityMesh } from './forbiddenCity.ts';

const MARBLE = '#e9e5da';
const MARBLE_SHADE = '#d6d1c4';
const HALL_RED = '#9e2f22';
const ROOF_BLUE = '#1f3c78'; // deep cobalt glazed tiles
const ROOF_RIB = '#1a3363'; // the darker tile courses
const LATTICE = '#7c2a1e'; // the lattice doors and windows between the columns
const LATTICE_GILT = '#b8913a';
const EAVE_PAINT = '#2f6b62'; // the blue-green painted brackets under each eave
const GILT = '#c9a23a';

/** The Hall of Prayer for Good Harvests on its three-tier marble altar. */
function templeOfHeaven(): LandmarkMesh {
  const b = new Builder();
  const SEG = 48;
  // The Altar of Prayer for Grain: three round tiers, 91 / 80 / 68 m across,
  // 5.6 m high in all, each ringed by a white marble balustrade.
  const TIERS: Array<[number, number, number]> = [
    [45.5, 0, 1.9],
    [40, 1.9, 3.75],
    [34, 3.75, 5.6],
  ];
  for (const [r, y0, y1] of TIERS) {
    b.lathe([[0, y0], [r, y0], [r, y1], [0, y1]], MARBLE, SEG);
    // Balustrade: a thin ring 1 m tall just inside the edge.
    b.lathe([[r - 0.1, y1], [r - 0.1, y1 + 1], [r - 0.5, y1 + 1], [r - 0.5, y1]], MARBLE_SHADE, SEG);
  }
  // The flights of steps up the altar on its four sides (the grand approach
  // is from the south), as plain ramps of stair-coloured marble.
  for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
    const len = 12, w = 9, mid = 34 + len / 2 - 1;
    for (let s = 0; s < 6; s++) {
      const h = 5.6 * (1 - s / 6);
      const off = mid - len / 2 + (s + 0.5) * (len / 6);
      b.box(dx * off, h / 2, dz * off, dx ? len / 6 : w, h, dz ? len / 6 : w, MARBLE_SHADE);
    }
  }
  // The hall (rebuilt 1889-96 to the Ming design): a ring of red columns with
  // lattice doors between, under three deep-blue glazed roofs that sweep up
  // at the eaves, the lowest 32.7 m across, to the gilded finial at 38 m.
  const Y0 = 5.6;
  b.lathe([[0, Y0], [15.2, Y0], [15.2, Y0 + 0.45], [14.6, Y0 + 0.45], [14.6, Y0 + 0.9], [0, Y0 + 0.9]], MARBLE, SEG); // the hall's own plinth
  const tiers: Array<{ wallR: number; wall0: number; wall1: number; eaveR: number; eaveY: number; topR: number; topY: number; cols: number }> = [
    { wallR: 12.5, wall0: Y0 + 0.9, wall1: 15.6, eaveR: 16.35, eaveY: 14.4, topR: 11.0, topY: 18.0, cols: 24 },
    { wallR: 10.4, wall0: 18.0, wall1: 21.7, eaveR: 13.7, eaveY: 20.9, topR: 8.8, topY: 24.3, cols: 16 },
    { wallR: 8.4, wall0: 24.3, wall1: 27.5, eaveR: 11.3, eaveY: 26.8, topR: 0.9, topY: 35.6, cols: 12 },
  ];
  for (const t of tiers) {
    // the drum: lattice doors, a gilt lintel band, and the red columns proud of it
    b.lathe([[t.wallR - 0.4, t.wall0], [t.wallR - 0.4, t.wall1 - 1.6]], LATTICE, SEG);
    b.lathe([[t.wallR - 0.4, t.wall1 - 1.6], [t.wallR - 0.4, t.wall1 - 1.1]], LATTICE_GILT, SEG);
    b.lathe([[t.wallR - 0.4, t.wall1 - 1.1], [t.wallR - 0.4, t.wall1]], HALL_RED, SEG);
    const colH = t.wall1 - 1.1 - t.wall0;
    for (let k = 0; k < t.cols; k++) {
      const a = (k / t.cols) * Math.PI * 2;
      b.box(Math.cos(a) * t.wallR, t.wall0 + colH / 2, Math.sin(a) * t.wallR, 0.75, colH, 0.75, HALL_RED);
    }
    // painted brackets under the eave
    b.lathe([[t.wallR, t.eaveY - 1.3], [t.eaveR - 0.6, t.eaveY - 0.35]], EAVE_PAINT, SEG);
    // the roof: a concave sweep, steep near the top and lifting at the eave,
    // in alternating tile courses so the glaze reads as rows of tiles
    const N = 8;
    const prof: Array<[number, number]> = [[t.eaveR - 0.6, t.eaveY - 0.35], [t.eaveR, t.eaveY + 0.15]];
    for (let k = 1; k <= N; k++) {
      const f = k / N;
      const r = t.eaveR + (t.topR - t.eaveR) * f;
      const y = t.eaveY + 0.15 + (t.topY - t.eaveY - 0.15) * Math.pow(f, 1.7); // concave
      prof.push([r, y]);
    }
    for (let k = 0; k < prof.length - 1; k++) b.lathe([prof[k], prof[k + 1]], k % 2 ? ROOF_RIB : ROOF_BLUE, SEG);
    if (t.topR > 1) {
      b.lathe([[t.topR, t.topY], [t.topR - 0.3, t.topY + 0.25], [0, t.topY + 0.25]], ROOF_RIB, SEG);
    }
  }
  // The gilded finial: a ring, a ball and a point.
  b.lathe([[0.95, 35.6], [1.35, 35.9], [1.35, 36.2], [0.7, 36.3], [1.05, 36.8], [0.95, 37.2], [0.45, 37.5], [0.12, 38], [0, 38]], GILT, 16);
  return b.done();
}

const COLUMN_MARBLE = '#ddd6c8';

/** Trajan's Column: pedestal, torus base, tapering shaft, Doric capital. */
function trajansColumn(): LandmarkMesh {
  const b = new Builder();
  const SEG = 36;
  // The pedestal (5.29 m), about 5.5 m square, with a plinth and a cornice.
  b.box(0, 0.25, 0, 6.2, 0.5, 6.2, COLUMN_MARBLE);
  b.box(0, 2.7, 0, 5.5, 4.4, 5.5, COLUMN_MARBLE);
  b.box(0, 5.04, 0, 6.0, 0.5, 6.0, '#d2cbbc');
  // The column proper, 29.78 m: a laurel torus base, the frieze-wound shaft
  // (3.7 m across at its foot, narrowing a little), the capital and abacus.
  const P = 5.29;
  b.lathe([[0, P], [2.4, P], [2.5, P + 0.6], [2.25, P + 1.4], [1.85, P + 1.6]], COLUMN_MARBLE, SEG);
  b.lathe([[1.85, P + 1.6], [1.8, P + 10], [1.72, P + 18], [1.6, P + 26.2]], COLUMN_MARBLE, SEG);
  b.lathe([[1.6, P + 26.2], [1.75, P + 26.5], [2.15, P + 27.4]], '#d2cbbc', SEG);
  b.box(0, P + 27.9, 0, 4.3, 1.0, 4.3, COLUMN_MARBLE);
  // The small drum on top that now carries St Peter (statue not modelled).
  b.lathe([[0, P + 28.4], [1.3, P + 28.4], [1.3, P + 29.78], [0, P + 29.78]], '#d2cbbc', 24);
  return b.done();
}

const GRANITE = '#b47766';
const GRANITE_DARK = '#9a6556';

/** Pompey's Pillar: pedestal, base, the red granite shaft, Corinthian capital. */
function pompeysPillar(): LandmarkMesh {
  const b = new Builder();
  const SEG = 32;
  // The pedestal, about 3 m tall and 4.5 m square, on its stone footing.
  b.box(0, 0.3, 0, 5.4, 0.6, 5.4, '#a99a86');
  b.box(0, 1.8, 0, 4.5, 2.4, 4.5, GRANITE_DARK);
  // Attic base under the shaft.
  const B = 3.0;
  b.lathe([[0, B], [1.75, B], [1.75, B + 0.3], [1.55, B + 0.5], [1.36, B + 0.6]], GRANITE, SEG);
  // The monolithic shaft: 20.46 m, 2.71 m across at its foot, ~2.3 m at its top.
  const S0 = B + 0.6, S1 = S0 + 20.46;
  b.lathe([[1.355, S0], [1.33, S0 + 8], [1.25, S0 + 15], [1.15, S1]], GRANITE, SEG);
  // The Corinthian capital (a flared bell) and its square abacus: 26.85 m in all.
  b.lathe([[1.15, S1], [1.3, S1 + 0.8], [1.6, S1 + 1.5], [1.85, S1 + 1.9]], GRANITE_DARK, SEG);
  b.box(0, (S1 + 1.9 + 26.85) / 2, 0, 3.9, 26.85 - (S1 + 1.9), 3.9, GRANITE_DARK);
  return b.done();
}

/** A small deterministic hash in [0, 1), so the ruin crumbles the same way every build. */
function rnd(k: number): number {
  const x = Math.sin(k * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

const WALL_BRICK = '#948e83'; // Ming grey brick on dressed granite courses
const WALL_WALK = '#a8a294';
const WALL_MERLON = '#8b857a';
const WALL_WINDOW = '#5a5048';
const RAMMED_EARTH = '#a88a62';
const RUBBLE = '#8c8172';
const RIDGE = '#66723f'; // scrub and pine on the ridge
const RIDGE_ROCK = '#857c62';
const RUIN_GREEN = '#6f7a48';

/**
 * The Great Wall at Badaling, north-west of Beijing: a representative Ming
 * section (built 1505), about 740 m of wall climbing a ridge to two peaks,
 * with three brick watchtowers. The wall is 7.8 m tall, 6.5 m wide at its
 * foot and 5.8 m on top, with crenellated battlements on the outer (north-west)
 * side and a low parapet on the inner. It carries its own ridge (55 m at the
 * high peak): the real hills at Badaling are steeper and the real line winds
 * more — this is a representative section, not a survey of one.
 *
 * Stages (lib/stageTable.ts):
 *  -b30   555, Northern Qi: a rammed-earth wall along the pass, with beacon mounds
 *  -b60   1368 onward, early Ming (Xu Da fortifies Juyong Pass): rubble-faced wall, solid beacon towers
 *  ''     1505, the brick and stone wall with watchtowers (and again from 1957, restored)
 *  -ruin  Qing, unmaintained: battlements fallen, towers roofless, scrub on the walk
 * The earlier walls at this pass are known from texts and traces; their line
 * here is taken to be the Ming one, which is a simplification.
 */
/**
 * The wall's line in plan and its crest height along it, from the surveyed
 * profile when there is one (lib/data/greatWallProfile.ts), else the
 * representative ridge. `s` is metres along the wall; x east, z south, y up.
 * With a survey the real terrain carries the wall, so no ridge is drawn and
 * heights are relative to 1.5 m below its lowest ground (its buried footing);
 * `sinkM` is how far below the pin's ground that lies.
 */
function wallLine(profile: GreatWallProfile): {
  L: number; plan: (s: number) => [number, number]; crest: (s: number) => number; surveyed: boolean; sinkM: number | null;
} {
  if (profile.path && profile.path.length > 1 && profile.pin) {
    const { lat: lat0, lon: lon0, elevM } = profile.pin;
    const kx = 111_320 * Math.cos((lat0 * Math.PI) / 180), kz = 111_320;
    const pts = profile.path.map(([la, lo, e]) => [(lo - lon0) * kx, -(la - lat0) * kz, e]);
    const base = Math.min(...pts.map((p) => p[2])) - 1.5;
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const L = cum[cum.length - 1];
    const lerp = (s: number, k: number) => {
      const t = Math.min(L, Math.max(0, s));
      let i = 1;
      while (i < cum.length - 1 && cum[i] < t) i++;
      const f = (t - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
      return pts[i - 1][k] + (pts[i][k] - pts[i - 1][k]) * f;
    };
    return { L, plan: (s) => [lerp(s, 0), lerp(s, 1)], crest: (s) => lerp(s, 2) - base, surveyed: true, sinkM: elevM - base };
  }
  const L = 740;
  // The ridge's crest height along the wall: up to a peak, a saddle, a higher peak, down.
  const CTRL: Array<[number, number]> = [[0, 0], [60, 6], [200, 37], [255, 40], [390, 22], [520, 51], [575, 55], [690, 12], [740, 0]];
  const crest = (s: number): number => {
    for (let k = 0; k < CTRL.length - 1; k++) {
      const [s0, h0] = CTRL[k], [s1, h1] = CTRL[k + 1];
      if (s <= s1) return h0 + (h1 - h0) * (1 - Math.cos(((s - s0) / (s1 - s0)) * Math.PI)) / 2;
    }
    return 0;
  };
  // Plan: running SW → NE (bearing ~50°), winding gently. x east, z south.
  const ROT = (40 * Math.PI) / 180;
  const plan = (s: number): [number, number] => {
    const u = s - L / 2, w = 26 * Math.sin((s / L) * Math.PI * 2.6);
    return [u * Math.cos(ROT) + w * Math.sin(ROT), -u * Math.sin(ROT) + w * Math.cos(ROT)];
  };
  return { L, plan, crest, surveyed: false, sinkM: null };
}

function greatWallTop(): number {
  const { L, crest } = wallLine(GREAT_WALL_PROFILE);
  let top = 0;
  for (let s = 0; s <= L; s += 1) top = Math.max(top, crest(s));
  return top + 13.8;
}

/** Metres to sink the wall below the pin's ground on the globe: set only once it is surveyed. */
export const GREAT_WALL_SINK_M = wallLine(GREAT_WALL_PROFILE).sinkM;

/** Where the towers stand: the representative ones, or on a survey the three
 * highest crests at least 150 m apart (where Badaling's towers stand, on the
 * summits — their surveyed positions are not used). */
function towerSites(L: number, crest: (s: number) => number, surveyed: boolean): number[] {
  if (!surveyed) return [40, 255, 575];
  const cand: Array<[number, number]> = [];
  for (let s = 20; s <= L - 20; s += 5) {
    const h = crest(s);
    if (h >= crest(s - 15) && h >= crest(s + 15)) cand.push([s, h]);
  }
  const out: number[] = [];
  for (const [s] of cand.sort((a, c) => c[1] - a[1])) if (out.length < 3 && out.every((t) => Math.abs(t - s) >= 150)) out.push(s);
  return out.sort((a, c) => a - c);
}

function greatWall(stage: string, profile: GreatWallProfile = GREAT_WALL_PROFILE): LandmarkMesh {
  const b = new Builder();
  const { L, plan, crest, surveyed } = wallLine(profile);
  const dir = (s: number): [number, number] => {
    // On a survey, held 1 m inside the ends: past them plan() clamps, and a
    // zero-length step gives no direction (NaN vertices, and Draco refuses).
    if (surveyed) s = Math.min(L - 1, Math.max(1, s));
    const [x0, z0] = plan(s - 1), [x1, z1] = plan(s + 1);
    const l = Math.hypot(x1 - x0, z1 - z0);
    return [(x1 - x0) / l, (z1 - z0) / l];
  };

  // The ridge: a strip of ground either side of the crest, falling to y = 0
  // (only on the representative ridge — a surveyed wall stands on the real one).
  const OFF = [-80, -45, -20, -7, 0, 7, 20, 45, 80];
  const fall = (o: number) => Math.pow(Math.max(0, 1 - Math.abs(o) / 80), 1.4);
  const STEP = 10;
  const grid: V3[][] = [];
  for (let s = 0; s <= L && !surveyed; s += STEP) {
    const [x, z] = plan(s), [ux, uz] = dir(s), h = crest(s);
    grid.push(OFF.map((o): V3 => [x - uz * o, Math.abs(o) < 8 ? h : h * fall(o), z + ux * o]));
  }
  for (let r = 0; r < grid.length - 1; r++) {
    for (let c = 0; c < OFF.length - 1; c++) {
      const a = grid[r][c], d = grid[r][c + 1], ref: V3 = [(a[0] + d[0]) / 2, -200, (a[2] + d[2]) / 2];
      b.quad(a, grid[r + 1][c], grid[r + 1][c + 1], d, rnd(r * 17 + c) < 0.14 ? RIDGE_ROCK : RIDGE, ref);
    }
  }

  // The wall, segment by segment along the crest.
  const SEG = 8;
  const towersAt = stage === '-b30' ? [] : towerSites(L, crest, surveyed);
  const inTower = (s: number) => towersAt.some((t) => Math.abs(s - t) < 6);
  const spec = stage === '-b30'
    ? { h: 4.5, wb: 6, wt: 2.6, hex: RAMMED_EARTH, walk: RAMMED_EARTH }
    : stage === '-b60'
    ? { h: 5.5, wb: 6, wt: 4.6, hex: RUBBLE, walk: RUBBLE }
    : { h: 6.1, wb: 6.5, wt: 5.8, hex: WALL_BRICK, walk: WALL_WALK };
  // On a survey the lowest segment end need not fall on a sample, so the
  // footing is carried down by the difference to stand exactly on y = 0.
  let foot = 0;
  if (surveyed) {
    foot = Infinity;
    for (let s = 0; s < L; s += SEG) foot = Math.min(foot, crest(s), crest(Math.min(L, s + SEG + 0.3)));
    foot -= 1.5;
  }
  for (let s = 0, k = 0; s < L; s += SEG, k++) {
    const s1 = Math.min(L, s + SEG + 0.3);
    const [x0, z0] = plan(s), [x1, z1] = plan(s1), g0 = crest(s), g1 = crest(s1);
    const [ux0, uz0] = dir(s), [ux1, uz1] = dir(s1);
    // The ruin: the walk worn down unevenly, a breach here and there.
    const drop = stage === '-ruin' ? (rnd(k) < 0.12 ? 3.2 : rnd(k + 99) * 1.2) : 0;
    const h = spec.h - drop;
    const at = (x: number, z: number, ux: number, uz: number, w: number, y: number, side: number): V3 => [x - uz * side * w / 2, y, z + ux * side * w / 2];
    const lo0 = Math.max(0, g0 - 1.5 - foot), lo1 = Math.max(0, g1 - 1.5 - foot);
    b.hex8([
      at(x0, z0, ux0, uz0, spec.wb, lo0, -1), at(x1, z1, ux1, uz1, spec.wb, lo1, -1),
      at(x1, z1, ux1, uz1, spec.wb, lo1, 1), at(x0, z0, ux0, uz0, spec.wb, lo0, 1),
      at(x0, z0, ux0, uz0, spec.wt, g0 + h, -1), at(x1, z1, ux1, uz1, spec.wt, g1 + h, -1),
      at(x1, z1, ux1, uz1, spec.wt, g1 + h, 1), at(x0, z0, ux0, uz0, spec.wt, g0 + h, 1),
    ], spec.hex, stage === '-ruin' && rnd(k + 7) < 0.4 ? RUIN_GREEN : spec.walk);
    if (stage === '-b30') continue;
    // Steep stretches of the Ming walk are stepped, not ramped: treads about
    // 0.3 m high (on the gentler ones, a plain ramp).
    if (stage !== '-b60' && Math.abs(g1 - g0) / (s1 - s) > 0.15) {
      const n = Math.max(2, Math.round(Math.abs(g1 - g0) / 0.3)), ds = (s1 - s) / n;
      for (let q = 0; q < n; q++) {
        const sa = s + q * ds, sb = sa + ds, [qx, qz] = plan((sa + sb) / 2), [qux, quz] = dir((sa + sb) / 2);
        const wa = crest(sa) + h, wb = crest(sb) + h;
        b.obox(qx, qz, qux, quz, ds + 0.02, spec.wt - 1.2, Math.min(wa, wb) - 0.05, Math.max(wa, wb), spec.walk);
      }
    }
    const mid = s + SEG / 2, [ux, uz] = dir(mid);
    if (inTower(mid)) continue;
    // A parapet strip along this segment, following the slope: `side` +1 the
    // inner (south-east) face, its 0.5 m thickness set in from the wall's edge.
    const parapet = (side: number, rise: number, hex: string) => {
      const o0 = spec.wt / 2, o1 = spec.wt / 2 - 0.5;
      const p = (x: number, z: number, ux: number, uz: number, o: number, y: number): V3 => [x - uz * side * o, y, z + ux * side * o];
      b.hex8([
        p(x0, z0, ux0, uz0, o0, g0 + h - 0.1), p(x1, z1, ux1, uz1, o0, g1 + h - 0.1), p(x1, z1, ux1, uz1, o1, g1 + h - 0.1), p(x0, z0, ux0, uz0, o1, g0 + h - 0.1),
        p(x0, z0, ux0, uz0, o0, g0 + h + rise), p(x1, z1, ux1, uz1, o0, g1 + h + rise), p(x1, z1, ux1, uz1, o1, g1 + h + rise), p(x0, z0, ux0, uz0, o1, g0 + h + rise),
      ], hex);
    };
    if (stage === '-b60') {
      // a low parapet both sides
      for (const side of [-1, 1]) parapet(side, 0.8, RUBBLE);
      continue;
    }
    // Inner (south-east) parapet, 1 m; mostly fallen in the ruin.
    if (stage !== '-ruin' || rnd(k + 31) < 0.3) {
      parapet(1, 1.0, WALL_MERLON);
    }
    // Outer battlements: three merlons per segment, 1.7 m, with crenels between.
    for (let m = 0; m < 3; m++) {
      if (stage === '-ruin' && rnd(k * 3 + m + 500) < 0.6) continue;
      const sm = s + (m + 0.5) * (SEG / 3), [px, pz] = plan(sm), gp = crest(sm) + h;
      b.obox(px + uz * (spec.wt / 2 - 0.28), pz - ux * (spec.wt / 2 - 0.28), ux, uz, 1.6, 0.56, gp - 0.1, gp + 1.7, WALL_MERLON);
    }
  }

  // Towers: the Ming wall's brick watchtowers (two storeys, arched windows,
  // a crenellated roof); the early Ming ones solid beacon towers. The Northern
  // Qi wall gets earthen beacon mounds on its two peaks.
  if (stage === '-b30') {
    for (const t of towerSites(L, crest, surveyed).slice(-2)) {
      const [x, z] = plan(t), g = crest(t), [ux, uz] = dir(t);
      const ring = (w: number, y: number): V3[] => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, c]): V3 => [x + (ux * a - uz * c) * w / 2, y, z + (uz * a + ux * c) * w / 2]);
      b.hex8([...ring(9, Math.max(0, g - 1.5)), ...ring(5, g + 7)], RAMMED_EARTH);
    }
  }
  for (const [ti, t] of towersAt.entries()) {
    const [x, z] = plan(t), g = crest(t), [ux, uz] = dir(t), lo = Math.max(0, g - 1.5);
    if (stage === '-b60') {
      b.obox(x, z, ux, uz, 8, 8, lo, g + 9, RUBBLE);
      continue;
    }
    // The ruin: the upper storey gone, one tower half fallen.
    const bodyTop = stage === '-ruin' ? g + (ti === 1 ? 7.5 : 10.5) : g + 12.5;
    b.obox(x, z, ux, uz, 11, 10.5, lo, bodyTop, WALL_BRICK);
    // A dressed stone footing, a band between the storeys.
    b.obox(x, z, ux, uz, 11.3, 10.8, lo, g + 2.2, '#a19a8c');
    if (bodyTop > g + 7.4) b.obox(x, z, ux, uz, 11.3, 10.8, g + 6.8, g + 7.4, WALL_WALK);
    // Arched windows, three a side along the wall and two at the ends.
    for (const [fu, fv, n, span] of [[0, 1, 3, 11], [0, -1, 3, 11], [1, 0, 2, 10.5], [-1, 0, 2, 10.5]] as const) {
      for (let w = 0; w < n; w++) {
        const off = (w - (n - 1) / 2) * (span / (n + 0.4));
        const depth = fu ? 5.55 : 5.3;
        const cx = x + ux * (fu * depth + (fv ? off : 0)) - uz * (fv * depth + (fu ? off : 0));
        const cz = z + uz * (fu * depth + (fv ? off : 0)) + ux * (fv * depth + (fu ? off : 0));
        const y0 = g + 8.2;
        if (y0 + 2.6 > bodyTop) continue;
        b.obox(cx, cz, fu ? -uz : ux, fu ? ux : uz, 1.3, 0.2, y0, y0 + 2.6, WALL_WINDOW);
      }
    }
    if (stage === '-ruin') continue;
    // Crenellated roof parapet: merlons round the top.
    for (let m = 0; m < 16; m++) {
      const e = m >> 2, f = ((m & 3) - 1.5) * 2.6;
      const [a, c] = [[f, -5.2], [5.5, f], [-f, 5.2], [-5.5, -f]][e];
      const along = e % 2 === 0;
      b.obox(x + ux * a - uz * c, z + uz * a + ux * c, along ? ux : -uz, along ? uz : ux, 1.5, 0.5, g + 12.4, g + 13.8, WALL_MERLON);
    }
    // the little guard-room on the roof of the highest tower
    if (ti === 2) b.obox(x, z, ux, uz, 4, 4, g + 12.4, g + 13.6, WALL_BRICK);
  }
  return b.done();
}

// The Forbidden City, the whole palace: lib/forbiddenCity.ts.

export function landmarkMesh(model: LandmarkModel, stage = '', profile?: GreatWallProfile): LandmarkMesh {
  if (model === 'great-wall') return greatWall(stage, profile);
  if (model === 'forbidden-city') return forbiddenCityMesh(stage);
  if (model === 'temple-of-heaven') return templeOfHeaven();
  if (model === 'trajans-column') return trajansColumn();
  return pompeysPillar();
}

export function isLandmarkModel(model: string): model is LandmarkModel {
  return (LANDMARK_MODELS as readonly string[]).includes(model);
}

/** Lowest and highest y, and the widest horizontal span (m). */
export function landmarkBounds(m: LandmarkMesh): { minY: number; maxY: number; span: number } {
  let minY = Infinity, maxY = -Infinity, x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < m.positions.length; i += 3) {
    const x = m.positions[i], y = m.positions[i + 1], z = m.positions[i + 2];
    minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    x0 = Math.min(x0, x); x1 = Math.max(x1, x);
    z0 = Math.min(z0, z); z1 = Math.max(z1, z);
  }
  return { minY, maxY, span: Math.max(x1 - x0, z1 - z0) };
}

/** The info-panel note: each is a representation, and says so. */
export const LANDMARK_NOTE: Record<LandmarkModel, string> = {
  'temple-of-heaven':
    '3D Hall of Prayer for Good Harvests: a representation based on best known evidence (about 38 m tall and ' +
    '32.7 m across, on a three-tier white marble terrace 5.6 m high). Eave heights are approximate.',
  'trajans-column':
    "3D Trajan's Column: a representation based on best known evidence (35.07 m with its pedestal; shaft 3.7 m " +
    'across). The spiral frieze and the statue of St Peter on top are not modelled.',
  'pompeys-pillar':
    "3D Pompey's Pillar: a representation based on best known evidence (26.85 m in all; one red granite shaft " +
    '20.46 m tall, 2.71 m across at its foot). Pedestal and capital proportions are approximate.',
  'great-wall':
    '3D Great Wall at Badaling: a representation based on best known evidence — a representative Ming section ' +
    '(1505) with brick watchtowers, 7.8 m tall and 5.8 m wide on top, on a simplified ridge. The real line winds ' +
    'more and climbs more steeply; the earlier rammed-earth (Northern Qi, 555) and early Ming walls are shown on the same line.',
  'forbidden-city':
    '3D Forbidden City: a representation based on best known evidence, simplified — the whole palace, 961 m by ' +
    '753 m inside its 7.9 m wall and 52 m moat, with its corner towers and four gates (the Meridian Gate, 37.95 m, is ' +
    'the tallest). The great halls on the axis are placed from Wikidata; most other halls, the six East and West ' +
    'Palaces and the side palaces are placed from the published plan and are approximate. Prospect Hill (Jingshan) ' +
    'is not modelled. Most buildings shown are later rebuilds to the Ming design.',
};

export function landmarkNote(monument: { model: string } | null | undefined): string | null {
  return monument && isLandmarkModel(monument.model) ? LANDMARK_NOTE[monument.model] : null;
}
