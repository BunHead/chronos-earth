import * as THREE from 'three';
import { HW_DATA, type HwData, type HwPoint } from '../data/hadriansWall';
import { hwStageKind, type HwKind } from '../lib/hwStages';

/**
 * HADRIAN'S WALL THROUGH TIME — one real stretch, Turret 35A (Sewingshields
 * Crag) to Turret 33B (Coesike), about 2.1 km in the Wall's central sector,
 * round the app's Hadrian's Wall pin (Wikidata Q57357). A REPRESENTATION, not
 * a survey.
 *
 * WHERE THE SHAPES COME FROM (scripts/fetch-hadrians-wall.py, Dec 2026):
 *  - the Wall's line, Turrets 33B, 34A, 35A, Milecastle 35, the clump of trees
 *    at Milecastle 34 and Sewingshields farm: © OpenStreetMap contributors
 *    (ODbL), read from the Overture Maps copy;
 *  - Milecastle 34 and Sewingshields Castle: Wikidata (CC0) points; Turret
 *    34B: Wikipedia's predicted place ('Milecastle 34');
 *  - the ground: AWS Terrain Tiles (UK: Environment Agency, OGL v3).
 *
 * SIZES (Wikipedia 'Hadrian's Wall', 'Milecastle', 'Turret (Hadrian's Wall)',
 * 'Milecastle 34', 'Milecastle 35'; English Heritage via search results):
 *  - the curtain about 4.5 m high (English Heritage gives about 4.6 m,
 *    Historic England about 4.4 m) and 2.4 m thick (a Narrow Wall). Whether it
 *    had a walkway or battlements is not known, so its top is drawn plain;
 *  - turrets about 6 m square, set into the wall, about 9 m to the top (the
 *    "favoured" height; the roof is not known, so a plain platform);
 *  - Milecastle 35: 18.3 m by 15.2 m inside, gates north and south. Milecastle
 *    34 has no remains above ground and is drawn to the same plan (a guess);
 *  - the ditch in front of the Wall only from Milecastle 34 eastwards: on
 *    Sewingshields Crags there was none (the crags made it needless). Its size
 *    (about 9 m wide, 6 m out from the Wall) is a typical figure.
 *  - the Vallum (the earthwork south of the Wall) and the Military Way are NOT
 *    drawn: their lines here could not be read from open data.
 *
 * FRAME: true metres, x east, z SOUTH (real north is −Z), origin at
 * HW_DATA.origin, y up from `base` m above sea level. The ground is viewerOnly
 * (the globe's own hills carry the wall), and on the globe the stretch is
 * DRAPED like the Great Wall sections (lib/gwDrape.ts): rebuilt by this same
 * builder on heights sampled from the globe's terrain.
 *
 * THROUGH TIME: HwKind below; dates in lib/stageTable.ts, words in
 * lib/monumentPhases.ts. Every stage is ONE piece (vertex colours, one
 * material), and only two stages are files on disk ('' and '-ruin'): the fleet
 * budget (modelFiles.test.ts) had two pieces left.
 */

export { HW_STAGES, hwKindForSuffix, hwStockSuffix, hwStageKind, type HwKind } from '../lib/hwStages';

// ── sizes (m) ──────────────────────────────────────────────────────────────
export const HW_WALL_H = 4.5;
export const HW_WALL_W = 2.4;
export const HW_TURRET = 5.9;
export const HW_TURRET_H = 9;
const MC_IN_ALONG = 15.2, MC_IN_ACROSS = 18.3, MC_SIDE = 2.8;
const BERM = 6, DITCH_W = 9;
const FOOT = 0.8; // footings run this far below the ground, so slopes leave no gaps

// ── deterministic noise ───────────────────────────────────────────────────
const rnd = (a: number, b = 0): number => {
  const v = Math.sin(a * 127.1 + b * 311.7 + 74.7) * 43758.5453;
  return v - Math.floor(v);
};
function vnoise(x: number, cell: number, seed: number): number {
  const f = x / cell, i = Math.floor(f), t = f - i, s = t * t * (3 - 2 * t);
  return rnd(i, seed) * (1 - s) + rnd(i + 1, seed) * s;
}

// ── the site: ground and the line ─────────────────────────────────────────
function b64ToBytes(s: string): Uint8Array {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const lut = new Int16Array(128).fill(-1);
  for (let i = 0; i < A.length; i++) lut[A.charCodeAt(i)] = i;
  const clean = s.replace(/=+$/, '');
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let o = 0, buf = 0, bits = 0;
  for (let i = 0; i < clean.length; i++) {
    buf = (buf << 6) | lut[clean.charCodeAt(i)];
    bits += 6;
    if (bits >= 8) { bits -= 8; out[o++] = (buf >> bits) & 255; }
  }
  return out;
}

export interface HwSite {
  d: HwData;
  /** Ground (m above the datum) at a point. */
  ground: (x: number, z: number) => number;
  /** The line: x, z, ground (m above the datum), unit direction. */
  st: Array<{ x: number; z: number; g: number; ux: number; uz: number }>;
  /** The model's y = 0, m above the datum. */
  base: number;
}

let bakedSite: HwSite | null = null;

/** The lowest point of the baked ground grid (m above the datum). */
let gridMin = Infinity;

/** The baked ground grid (AWS Terrain Tiles) as a bilinear lookup. */
function demOf(d: HwData): (x: number, z: number) => number {
  const bytes = b64ToBytes(d.dem), n = d.n, half = d.half;
  const grid = new Float32Array((n + 1) * (n + 1));
  for (let i = 0; i < grid.length; i++) grid[i] = d.base + (bytes[2 * i] | (bytes[2 * i + 1] << 8)) / 10;
  for (const g of grid) gridMin = Math.min(gridMin, g);
  return (x, z) => {
    const fi = Math.min(n - 1e-6, Math.max(0, ((x + half) / (2 * half)) * n));
    const fj = Math.min(n - 1e-6, Math.max(0, ((z + half) / (2 * half)) * n));
    const i = Math.floor(fi), j = Math.floor(fj), tx = fi - i, tz = fj - j;
    const g = (a: number, b: number) => grid[b * (n + 1) + a];
    return (g(i, j) * (1 - tx) + g(i + 1, j) * tx) * (1 - tz) + (g(i, j + 1) * (1 - tx) + g(i + 1, j + 1) * tx) * tz;
  };
}

function makeSite(d: HwData, ground: (x: number, z: number) => number, lineG: number[], fixedBase?: number): HwSite {
  const L = d.line;
  const st = L.map((p, i) => {
    const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return { x: p[0], z: p[1], g: lineG[i], ux: (b[0] - a[0]) / l, uz: (b[1] - a[1]) / l };
  });
  let lo = Infinity;
  for (const s of st) lo = Math.min(lo, s.g);
  for (const p of [...d.turrets, ...d.milecastles, d.castle]) lo = Math.min(lo, ground(p.x, p.z));
  const base = fixedBase ?? Math.floor(lo - FOOT - 2);
  return { d, ground, st, base };
}

export function hwSite(): HwSite {
  if (bakedSite) return bakedSite;
  const d = HW_DATA;
  const dem = demOf(d);
  // The line's own surveyed heights (sampled at each station by the script).
  bakedSite = makeSite(d, dem, d.line.map((p) => p[2]), d.base);
  return bakedSite;
}

/** The nearest line station to x (the line runs west → east). */
function stationAt(site: HwSite, x: number) {
  const st = site.st;
  let lo = 0, hi = st.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (st[m].x < x) lo = m; else hi = m; }
  return Math.abs(st[lo].x - x) < Math.abs(st[hi].x - x) ? st[lo] : st[hi];
}

// ── draping on the globe's terrain (see lib/gwDrape.ts) ────────────────────
/** The points the globe samples its terrain at: the line, and each structure. */
export function hwDrapePoints(): Array<[number, number]> {
  const d = HW_DATA, out: Array<[number, number]> = [];
  for (const p of d.line) out.push([p[0], p[1]]);
  // Each structure's middle, and points 14 m and 28 m south of it (milecastles,
  // turrets), so a building on a slope keeps its own lift.
  for (const p of [...d.turrets, ...d.milecastles]) { out.push([p.x, p.z]); out.push([p.x, p.z + 14]); out.push([p.x, p.z + 28]); }
  out.push([d.castle.x, d.castle.z]);
  for (const b of d.farm) {
    let cx = 0, cz = 0;
    for (const [x, z] of b.ring) { cx += x; cz += z; }
    out.push([cx / b.ring.length, cz / b.ring.length]);
  }
  if (d.plantation) for (const [x, z] of d.plantation) out.push([x, z]);
  // The ditch, north of the Wall east of Milecastle 34: every 4th station, 12 m out.
  for (let i = 0; i < d.line.length; i += 4) {
    const p = d.line[i];
    out.push([p[0], p[1] - 12]);
  }
  return out;
}

/** A site on the globe's ground: heights[i] (m) at hwDrapePoints()[i]. Null when too few were sampled. */
export function hwDrapedSite(heights: ArrayLike<number>): HwSite | null {
  const baked = hwSite();
  const pts = hwDrapePoints();
  if (heights.length !== pts.length) return null;
  const nodes: Array<{ x: number; z: number; dl: number }> = [];
  for (let i = 0; i < pts.length; i++) {
    const h = heights[i];
    if (!Number.isFinite(h)) continue;
    const isLine = i < baked.st.length;
    const bg = isLine ? baked.st[i].g : baked.ground(pts[i][0], pts[i][1]);
    nodes.push({ x: pts[i][0], z: pts[i][1], dl: h - bg });
  }
  if (nodes.length < Math.max(3, pts.length * 0.5)) return null;
  const mean = nodes.reduce((s, n) => s + n.dl, 0) / nodes.length;
  const R = 40, hash = new Map<string, typeof nodes>();
  for (const n of nodes) {
    const k = `${Math.floor(n.x / R)},${Math.floor(n.z / R)}`;
    (hash.get(k) ?? hash.set(k, []).get(k)!).push(n);
  }
  const delta = (x: number, z: number): number => {
    for (let reach = 1; reach <= 16; reach *= 2) {
      let num = 0, den = 0;
      const ci = Math.floor(x / R), cj = Math.floor(z / R);
      for (let a = ci - reach; a <= ci + reach; a++) {
        for (let b = cj - reach; b <= cj + reach; b++) {
          for (const n of hash.get(`${a},${b}`) ?? []) {
            const dd = Math.hypot(n.x - x, n.z - z);
            if (dd < 0.5) return n.dl;
            if (dd > reach * R) continue;
            const w = 1 / (dd * dd);
            num += w * n.dl; den += w;
          }
        }
      }
      if (den > 0) return num / den;
    }
    return mean;
  };
  const ground = (x: number, z: number) => baked.ground(x, z) + delta(x, z);
  const lineG = baked.st.map((s, i) => (Number.isFinite(heights[i]) ? heights[i] : s.g + delta(s.x, s.z)));
  return makeSite(baked.d, ground, lineG);
}

// ── one merged mesh, coloured per vertex ──────────────────────────────────
type V3 = [number, number, number];
class Mesher {
  pos: number[] = []; nor: number[] = []; col: number[] = [];
  private c = new THREE.Color();
  /** A flat polygon (3 or 4 points), turned so its normal faces `out`. */
  face(color: string, pts: V3[], out: V3, shade = 1): void {
    const [a, b, c] = pts;
    let nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
    let ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    let nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const l = Math.hypot(nx, ny, nz);
    if (l < 1e-9) return;
    nx /= l; ny /= l; nz /= l;
    let p = pts;
    if (nx * out[0] + ny * out[1] + nz * out[2] < 0) { p = [...pts].reverse(); nx = -nx; ny = -ny; nz = -nz; }
    this.c.set(color).multiplyScalar(shade);
    const tris = p.length === 4 ? [p[0], p[1], p[2], p[0], p[2], p[3]] : [p[0], p[1], p[2]];
    for (const q of tris) {
      this.pos.push(q[0], q[1], q[2]); this.nor.push(nx, ny, nz); this.col.push(this.c.r, this.c.g, this.c.b);
    }
  }
  /** A prism from 4 bottom and 4 top corners (in order round): sides and top. */
  prism(color: string, bot: V3[], top: V3[], topColor = color, shade = 1): void {
    const cx = (bot[0][0] + bot[2][0]) / 2, cz = (bot[0][2] + bot[2][2]) / 2;
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const mx = (bot[i][0] + bot[j][0]) / 2 - cx, mz = (bot[i][2] + bot[j][2]) / 2 - cz;
      this.face(color, [bot[i], bot[j], top[j], top[i]], [mx, 0, mz], shade);
    }
    this.face(topColor, top, [0, 1, 0], shade);
  }
  mesh(): THREE.Mesh {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, metalness: 0 }));
  }
}

// ── colours ───────────────────────────────────────────────────────────────
const STONE = '#b1a58c', STONE_TOP = '#a39880';      // fresh Roman sandstone facing
const AGED = '#8f8777', AGED_TOP = '#7f7a6b';        // weathered, robbed
const CONSOL = '#9b9282', CONSOL_TOP = '#8a8676';    // consolidated (1900s)
const FOUND = '#a89b80', TURF = '#6c7a46', TURF_DK = '#5a6838';
const DITCH = '#3f4a2c', DITCH_EDGE = '#55613a', SPOIL = '#8c7d5f';
const DOOR = '#2e2a25', TIMBER = '#6b4b2e', ROOF_TILE = '#6e5446', SLATE = '#4f5357';
const THATCH = '#6e5f40', FARM = '#8d8474', TREE = '#2f4a26', TREE_LT = '#3d5a2f';

// ── the builder ───────────────────────────────────────────────────────────
interface Ctx { m: Mesher; s: HwSite; kind: HwKind }

/** y in the model (m) of a datum height. */
const Y = (c: Ctx, h: number) => h - c.s.base;

/**
 * The curtain: a band along the line from station i to j with height h(i)
 * above its ground (0 = none), `w` wide, its middle `off` m south of the line.
 */
function curtain(c: Ctx, h: (i: number) => number, w: number, col: string, top: string, off = 0): void {
  const st = c.s.st;
  const corner = (i: number, side: -1 | 1, y: number): V3 => {
    const s = st[i], vx = -s.uz, vz = s.ux; // (vx, vz) points south (left of west→east)
    const o = off + (side * w) / 2;
    return [s.x + vx * o, y, s.z + vz * o];
  };
  for (let i = 0; i + 1 < st.length; i++) {
    const h0 = h(i), h1 = h(i + 1);
    if (h0 <= 0 && h1 <= 0) continue;
    const a = st[i], b = st[i + 1];
    const t0 = Y(c, a.g) + Math.max(h0, 0.05), t1 = Y(c, b.g) + Math.max(h1, 0.05);
    const b0 = Y(c, a.g) - FOOT, b1 = Y(c, b.g) - FOOT;
    const shade = 0.95 + 0.1 * rnd(i, 7);
    const bot: V3[] = [corner(i, -1, b0), corner(i + 1, -1, b1), corner(i + 1, 1, b1), corner(i, 1, b0)];
    const tp: V3[] = [corner(i, -1, t0), corner(i + 1, -1, t1), corner(i + 1, 1, t1), corner(i, 1, t0)];
    // North face, south face, top.
    c.m.face(col, [bot[0], bot[1], tp[1], tp[0]], [a.uz, 0, -a.ux], shade);
    c.m.face(col, [bot[3], bot[2], tp[2], tp[3]], [-a.uz, 0, a.ux], shade);
    c.m.face(top, tp, [0, 1, 0], shade);
    // End caps where a run starts or stops.
    if (h(i - 1) <= 0 || i === 0) c.m.face(col, [bot[0], bot[3], tp[3], tp[0]], [-a.ux, 0, -a.uz], shade);
    if (h(i + 2) <= 0 || i + 2 === st.length) c.m.face(col, [bot[1], bot[2], tp[2], tp[1]], [a.ux, 0, a.uz], shade);
  }
}

/**
 * A box turned to the line's direction at (cx, cz): `len` along it, `wid`
 * across, its bottom corners each FOOT below their own ground, its top flat
 * at `topY` (model y).
 */
function obox(c: Ctx, cx: number, cz: number, ux: number, uz: number, len: number, wid: number, topY: number,
  col: string, top = col, shade = 1): void {
  const vx = -uz, vz = ux, a = len / 2, w = wid / 2;
  const pt = (s: number, t: number): [number, number] => [cx + ux * s * a + vx * t * w, cz + uz * s * a + vz * t * w];
  const cs = [pt(-1, -1), pt(1, -1), pt(1, 1), pt(-1, 1)];
  const bot = cs.map(([x, z]) => [x, Y(c, c.s.ground(x, z)) - FOOT, z] as V3);
  const tp = cs.map(([x, z]) => [x, topY, z] as V3);
  c.m.prism(col, bot, tp, top, shade);
}

/** A flat dark patch on a face (a doorway or gate), a whisker proud of it. */
function opening(c: Ctx, cx: number, cz: number, nx: number, nz: number, w: number, y0: number, y1: number): void {
  const tx = -nz, tz = nx;
  const p = (s: number, y: number): V3 => [cx + nx * 0.06 + tx * s * w / 2, y, cz + nz * 0.06 + tz * s * w / 2];
  c.m.face(DOOR, [p(-1, y0), p(1, y0), p(1, y1), p(-1, y1)], [nx, 0, nz]);
}

/** A simple ridged roof over a rectangle turned to (ux, uz), ridge along the length. */
function gable(c: Ctx, cx: number, cz: number, ux: number, uz: number, len: number, wid: number, eaveY: number, rise: number, col: string): void {
  const vx = -uz, vz = ux, a = len / 2 + 0.3, w = wid / 2 + 0.3;
  const P = (s: number, t: number, y: number): V3 => [cx + ux * s * a + vx * t * w, y, cz + uz * s * a + vz * t * w];
  const r = eaveY + rise;
  c.m.face(col, [P(-1, -1, eaveY), P(1, -1, eaveY), P(1, 0, r), P(-1, 0, r)], [vx * -1, 0.6, vz * -1]);
  c.m.face(col, [P(-1, 1, eaveY), P(1, 1, eaveY), P(1, 0, r), P(-1, 0, r)], [vx, 0.6, vz]);
  c.m.face(col, [P(-1, -1, eaveY), P(-1, 1, eaveY), P(-1, 0, r)], [-ux, 0, -uz]);
  c.m.face(col, [P(1, -1, eaveY), P(1, 1, eaveY), P(1, 0, r)], [ux, 0, uz]);
}

/** A thin pole (scaffold), a small box. */
function pole(c: Ctx, x: number, z: number, h: number): void {
  const g = Y(c, c.s.ground(x, z));
  c.m.prism(TIMBER, [[x - 0.1, g - 0.3, z - 0.1], [x + 0.1, g - 0.3, z - 0.1], [x + 0.1, g - 0.3, z + 0.1], [x - 0.1, g - 0.3, z + 0.1]],
    [[x - 0.1, g + h, z - 0.1], [x + 0.1, g + h, z - 0.1], [x + 0.1, g + h, z + 0.1], [x - 0.1, g + h, z + 0.1]]);
}

// ── the parts ─────────────────────────────────────────────────────────────
const isRoman = (k: HwKind) => k === 'build' || k === 'wall' || k === 'antonine' || k === 'late' || k === 'abandoned';

/** The farm's span along the Wall (no Wall stands here once the farm is built: its stone is in it). */
function farmSpan(d: HwData): [number, number] {
  let lo = Infinity, hi = -Infinity;
  for (const b of d.farm) for (const [x] of b.ring) { lo = Math.min(lo, x); hi = Math.max(hi, x); }
  return [lo - 6, hi + 6];
}

function wallHeight(c: Ctx, i: number): number {
  const st = c.s.st, s = st[i];
  if (!s) return 0;
  const d = c.s.d, k = c.kind, x = s.x;
  const [f0, f1] = farmSpan(d);
  const mc34 = d.milecastles.find((p) => p.key === 'MC34')!;
  switch (k) {
    case 'build': {
      // Turrets and milecastles went up first with short stubs of wall
      // (wing walls); the curtain followed in stretches by different gangs.
      for (const p of [...d.turrets, ...d.milecastles]) {
        if (p.key === 'T34A') continue; // built late in the scheme (short wing walls)
        if (Math.abs(x - p.x) < 9) return HW_WALL_H;
      }
      const gang = Math.floor((x + 2000) / 140);
      const r = rnd(gang, 3);
      return r < 0.3 ? 0 : r < 0.55 ? 1.6 : r < 0.8 ? 3 : HW_WALL_H;
    }
    case 'wall': case 'antonine': case 'late': return HW_WALL_H;
    case 'abandoned':
      // No garrison: the facing starts to go. Bede (died 735) still gave
      // twelve feet (about 3.7 m) for the Wall he knew near Jarrow.
      return HW_WALL_H - 0.9 * vnoise(x, 30, 2);
    case 'medieval': {
      // Stone taken for building: knee to head height, with gaps.
      const n = vnoise(x, 45, 4), m = vnoise(x, 12, 5);
      return n < 0.2 ? 0.3 : 0.9 + 2.0 * m;
    }
    case 'farm': {
      if (x > f0 && x < f1) return 0;
      return 0.35 + 0.8 * vnoise(x, 25, 6);
    }
    case 'today': {
      if (x > f0 && x < f1) return 0;
      if (x > mc34.x + 12) return 0.45; // east of Milecastle 34: a low grassy line
      return x < f0 ? 1.1 + 0.4 * vnoise(x, 30, 8) : 0.8;
    }
  }
}

function buildCurtain(c: Ctx): void {
  const k = c.kind, d = c.s.d;
  const mc34 = d.milecastles.find((p) => p.key === 'MC34')!;
  if (k === 'build') {
    // The broad foundation, laid first along the whole line (hedged: here the
    // curtain may have been the Narrow Wall on it).
    curtain(c, () => 0.35, 3.0, FOUND, FOUND);
  }
  const roman = isRoman(k);
  const col = roman ? (k === 'abandoned' ? AGED : STONE) : k === 'today' ? CONSOL : AGED;
  const top = roman ? (k === 'abandoned' ? AGED_TOP : STONE_TOP) : k === 'today' ? CONSOL_TOP : AGED_TOP;
  if (k === 'farm') {
    // A grassy bank, the robbed wall's stones showing along it.
    curtain(c, (i) => Math.min(wallHeight(c, i), 0.5), 4.2, TURF, TURF);
    curtain(c, (i) => wallHeight(c, i), HW_WALL_W - 0.4, col, top);
    return;
  }
  if (k === 'today') {
    // West of Milecastle 34 the Wall shows as consolidated masonry (its
    // heights judged); east of it, a low grassy line (the Wall is in state
    // care there with its ditch, but what shows was not found).
    const east = (i: number) => (c.s.st[i] ? c.s.st[i].x > mc34.x + 12 : false);
    curtain(c, (i) => (east(i) ? 0 : wallHeight(c, i)), HW_WALL_W, col, top);
    curtain(c, (i) => (east(i) ? wallHeight(c, i) : 0), 4.2, TURF, TURF);
    return;
  }
  curtain(c, (i) => wallHeight(c, i), HW_WALL_W, col, top);
  if (k === 'build') {
    // Scaffold poles where a stretch is still rising.
    const st = c.s.st;
    for (let i = 2; i < st.length - 2; i += 6) {
      const h = wallHeight(c, i);
      if (h > 0 && h < HW_WALL_H) {
        const s = st[i];
        pole(c, s.x - s.uz * -2.2, s.z + s.ux * 2.2, h + 1.4);
        pole(c, s.x - s.uz * 2.2, s.z - s.ux * 2.2, h + 1.4);
      }
    }
  }
}

/** The ditch, north of the Wall, from Milecastle 34 eastwards (none on the crags). */
function buildDitch(c: Ctx): void {
  const k = c.kind, d = c.s.d;
  const mc34 = d.milecastles.find((p) => p.key === 'MC34')!;
  const x0 = mc34.x + 12; // the causeway at the milecastle's north gate
  const st = c.s.st;
  const lift = 0.12;
  const off0 = -(HW_WALL_W / 2 + BERM), off1 = off0 - DITCH_W, mid = (off0 + off1) / 2;
  const soft = k === 'medieval' || k === 'farm' || k === 'today';
  for (let i = 0; i + 1 < st.length; i++) {
    const a = st[i], b = st[i + 1];
    if (a.x < x0) continue;
    if (k === 'build' && rnd(Math.floor((a.x + 2000) / 90), 11) < 0.45) {
      // Not dug yet: the line marked out, with spoil.
      continue;
    }
    const at = (s: typeof a, o: number, dy: number): V3 => {
      const vx = -s.uz, vz = s.ux; // south
      const x = s.x + vx * o, z = s.z + vz * o;
      return [x, Y(c, c.s.ground(x, z)) + dy, z];
    };
    const edge = soft ? TURF_DK : DITCH_EDGE, bottom = soft ? '#4c5a33' : DITCH;
    c.m.face(edge, [at(a, off0, lift), at(b, off0, lift), at(b, mid, lift), at(a, mid, lift)], [0, 1, 0]);
    c.m.face(bottom, [at(a, mid + 1.5, lift + 0.01), at(b, mid + 1.5, lift + 0.01), at(b, mid - 1.5, lift + 0.01), at(a, mid - 1.5, lift + 0.01)], [0, 1, 0]);
    c.m.face(edge, [at(a, mid, lift), at(b, mid, lift), at(b, off1, lift), at(a, off1, lift)], [0, 1, 0]);
    // The upcast mound beyond the ditch (the "glacis").
    const hm = soft ? 0.4 : 0.9;
    // Fresh spoil while it is being dug; grassed over once the Wall is in use.
    const mcol = k === 'build' ? SPOIL : soft ? TURF : TURF_DK;
    c.m.face(mcol, [at(a, off1, lift), at(b, off1, lift), at(b, off1 - 4, hm), at(a, off1 - 4, hm)], [a.uz, 1, -a.ux]);
    c.m.face(mcol, [at(a, off1 - 4, hm), at(b, off1 - 4, hm), at(b, off1 - 9, lift), at(a, off1 - 9, lift)], [-a.uz, 1, a.ux]);
  }
}

function buildTurret(c: Ctx, p: HwPoint): void {
  const k = c.kind;
  const s = stationAt(c.s, p.x);
  const ux = s.ux, uz = s.uz, vx = -uz, vz = ux; // v points south
  // The turret's north face lies flush with the Wall's north face; it stands
  // out to the south. Its middle is on the line where it is known.
  const off = HW_TURRET / 2 - HW_WALL_W / 2;
  const cx = s.x + vx * off, cz = s.z + vz * off;
  const g = Y(c, c.s.ground(cx, cz));
  const lineTop = Y(c, s.g);
  if (k === 'build') {
    if (p.key === 'T34A') {
      obox(c, cx, cz, ux, uz, HW_TURRET, HW_TURRET, g + 0.3, FOUND); // marked out: built late in the scheme
      return;
    }
    obox(c, cx, cz, ux, uz, HW_TURRET, HW_TURRET, lineTop + HW_TURRET_H, STONE, STONE_TOP);
    for (const t of [-1, 1]) pole(c, cx + ux * t * 3.6 + vx * 3.6, cz + uz * t * 3.6 + vz * 3.6, HW_TURRET_H + 1.5);
    return;
  }
  if (k === 'wall') {
    obox(c, cx, cz, ux, uz, HW_TURRET, HW_TURRET, lineTop + HW_TURRET_H, STONE, STONE_TOP);
    // A low parapet round the top (its form is not known).
    const t = lineTop + HW_TURRET_H;
    for (const [sa, sw, l, w] of [[0, -1, HW_TURRET, 0.5], [0, 1, HW_TURRET, 0.5], [-1, 0, 0.5, HW_TURRET - 1], [1, 0, 0.5, HW_TURRET - 1]] as const) {
      const ox = ux * sa * (HW_TURRET / 2 - 0.25) + vx * sw * (HW_TURRET / 2 - 0.25);
      const oz = uz * sa * (HW_TURRET / 2 - 0.25) + vz * sw * (HW_TURRET / 2 - 0.25);
      const bx = cx + ox, bz = cz + oz;
      const hx = ux * l / 2, hz = uz * l / 2, wx = vx * w / 2, wz = vz * w / 2;
      c.m.prism(STONE, [[bx - hx - wx, t, bz - hz - wz], [bx + hx - wx, t, bz + hz - wz], [bx + hx + wx, t, bz + hz + wz], [bx - hx + wx, t, bz - hz + wz]],
        [[bx - hx - wx, t + 1.1, bz - hz - wz], [bx + hx - wx, t + 1.1, bz + hz - wz], [bx + hx + wx, t + 1.1, bz + hz + wz], [bx - hx + wx, t + 1.1, bz - hz + wz]], STONE_TOP);
    }
    // The door: on the south face, towards its east end.
    opening(c, cx + vx * HW_TURRET / 2 + ux * 1.6, cz + vz * HW_TURRET / 2 + uz * 1.6, vx, vz, 1.15, g, g + 2.1);
    return;
  }
  if (k === 'antonine') {
    // Left empty; many turrets were robbed of stone, possibly by the garrisons left behind.
    const h = 5.2 + 2.5 * rnd(p.x, 9);
    obox(c, cx, cz, ux, uz, HW_TURRET, HW_TURRET, lineTop + h, AGED, AGED_TOP);
    opening(c, cx + vx * HW_TURRET / 2 + ux * 1.6, cz + vz * HW_TURRET / 2 + uz * 1.6, vx, vz, 1.15, g, g + 2.1);
    return;
  }
  // From the late 2nd or early 3rd century the turrets between 33B and 41B
  // were demolished and their recesses filled: a stump behind the Wall.
  const stump = k === 'late' ? 1.2 : k === 'abandoned' ? 1.0 : k === 'medieval' ? 0.7 : 0;
  if (stump > 0) {
    obox(c, cx + vx * (HW_WALL_W / 2), cz + vz * (HW_WALL_W / 2), ux, uz, HW_TURRET, HW_TURRET - HW_WALL_W, g + stump, AGED, AGED_TOP);
    return;
  }
  if (k === 'farm') {
    if (p.key !== 'T34B') obox(c, cx, cz, ux, uz, HW_TURRET + 1, HW_TURRET + 1, g + 0.4, TURF, TURF); // a grassy hump
    return;
  }
  // Today: consolidated low walls (Turret 34A to 0.6 m in 1971; 35A up to
  // 0.75 m); 33B shown as low walls too (judged); 34B is under the farm.
  if (p.key === 'T34B') return;
  const h = p.key === 'T35A' ? 0.75 : p.key === 'T34A' ? 0.6 : 0.4;
  ring(c, cx, cz, ux, uz, HW_TURRET, HW_TURRET, 0.95, g + h, CONSOL, CONSOL_TOP);
}

/** Four walls round a rectangle turned to (ux, uz): `len` along, `wid` across, `t` thick. */
function ring(c: Ctx, cx: number, cz: number, ux: number, uz: number, len: number, wid: number, t: number, topY: number,
  col: string, top: string, skipNorth = false): void {
  const vx = -uz, vz = ux;
  // north (−v) and south (+v) walls run the full length; east and west fit between.
  if (!skipNorth) obox(c, cx - vx * (wid / 2 - t / 2), cz - vz * (wid / 2 - t / 2), ux, uz, len, t, topY, col, top);
  obox(c, cx + vx * (wid / 2 - t / 2), cz + vz * (wid / 2 - t / 2), ux, uz, len, t, topY, col, top);
  for (const sgn of [-1, 1]) {
    obox(c, cx + ux * sgn * (len / 2 - t / 2), cz + uz * sgn * (len / 2 - t / 2), ux, uz, t, wid - 2 * t + 0.02, topY, col, top);
  }
}

function buildMilecastle(c: Ctx, p: HwPoint): void {
  const k = c.kind;
  const s = stationAt(c.s, p.x);
  const ux = s.ux, uz = s.uz, vx = -uz, vz = ux;
  // Inside: MC_IN_ALONG along the Wall, MC_IN_ACROSS from the Wall's south
  // face southwards; side and south walls MC_SIDE thick. The Wall itself is
  // its north side.
  const len = MC_IN_ALONG + 2 * MC_SIDE;
  const wid = HW_WALL_W + MC_IN_ACROSS + MC_SIDE;
  const north = -HW_WALL_W / 2; // offset of the Wall's north face
  const cxo = north + wid / 2;
  const cx = s.x + vx * cxo, cz = s.z + vz * cxo;
  const gC = Y(c, c.s.ground(cx, cz));
  const lineTop = Y(c, s.g);
  const southX = cx + vx * (wid / 2), southZ = cz + vz * (wid / 2);
  const gS = Y(c, c.s.ground(southX, southZ));
  const inner = (along: number, across: number): [number, number] => {
    // across from the Wall's south face (0) southwards
    const o = HW_WALL_W / 2 + across;
    return [s.x + ux * along + vx * o, s.z + uz * along + vz * o];
  };
  const roman = isRoman(k);
  const gate = (top: number) => {
    // The north gate through the Wall and the south gate.
    opening(c, s.x - vx * (HW_WALL_W / 2), s.z - vz * (HW_WALL_W / 2), -vx, -vz, 3, Y(c, s.g), Math.min(top, Y(c, s.g) + 3.4));
    opening(c, southX, southZ, vx, vz, 3, gS, Math.min(top, gS + 3.4));
  };
  if (roman) {
    const topY = k === 'build' ? lineTop + HW_WALL_H : k === 'abandoned' ? lineTop + HW_WALL_H - 0.6 : lineTop + HW_WALL_H;
    const col = k === 'abandoned' ? AGED : STONE, top = k === 'abandoned' ? AGED_TOP : STONE_TOP;
    ring(c, cx, cz, ux, uz, len, wid, MC_SIDE, topY, col, top, true);
    gate(topY);
    // Inside: a small stone building (Milecastle 35's first, 4.25 m by 7.45 m);
    // later two new ones, east and west. Where each stood inside is judged.
    const bld = (along: number, across: number, l: number, w: number, roofed: boolean) => {
      const [bx, bz] = inner(along, across);
      const g = Y(c, c.s.ground(bx, bz));
      obox(c, bx, bz, vx, vz, l, w, g + 2.6, roofed ? STONE : AGED, roofed ? STONE_TOP : AGED_TOP);
      if (roofed) gable(c, bx, bz, vx, vz, l, w, g + 2.6, 1.6, ROOF_TILE);
    };
    if (k === 'build') {
      for (const t of [-1, 1]) pole(c, s.x + ux * t * (len / 2 + 1) + vx * 6, s.z + uz * t * (len / 2 + 1) + vz * 6, HW_WALL_H + 1.5);
    } else if (k === 'late' || k === 'abandoned') {
      bld(-4.2, 8.5, 9, 4.2, k === 'late');
      bld(4.2, 8.5, 9, 4.2, k === 'late');
    } else {
      bld(3.6, 9.5, 7.45, 4.25, true);
    }
    return;
  }
  if (k === 'medieval') {
    // The walls taken down to about chest height; in Milecastle 35 two
    // longhouses of the 13th to 16th century, built of its stone. Their size
    // and roofs (thatch) are judged.
    ring(c, cx, cz, ux, uz, len, wid, MC_SIDE, gC + 1.4, AGED, AGED_TOP, true);
    if (p.key === 'MC35') {
      for (const [along, across] of [[-3.6, 5.5], [3.6, 12.5]] as const) {
        const [bx, bz] = inner(along, across);
        const g = Y(c, c.s.ground(bx, bz));
        obox(c, bx, bz, ux, uz, 12, 5, g + 2.0, AGED, AGED_TOP);
        gable(c, bx, bz, ux, uz, 12, 5, g + 2.0, 2.2, THATCH);
      }
    }
    return;
  }
  if (k === 'farm') {
    ring(c, cx, cz, ux, uz, len + 1, wid + 1, MC_SIDE + 1, gC + 0.6, TURF, TURF, true);
    return;
  }
  // Today. Milecastle 35 lies open, its walls consolidated (the medieval
  // houses were removed in the 1978-80 digs). Milecastle 34 has no remains:
  // a walled clump of trees marks it (drawn from OpenStreetMap).
  if (p.key === 'MC35') ring(c, cx, cz, ux, uz, len, wid, MC_SIDE, gC + 1.0, CONSOL, CONSOL_TOP, true);
  else plantation(c);
}

function plantation(c: Ctx): void {
  const pl = c.s.d.plantation;
  if (!pl || pl.length < 3) return;
  let cx = 0, cz = 0;
  for (const [x, z] of pl) { cx += x; cz += z; }
  cx /= pl.length; cz /= pl.length;
  // The drystone wall round it (1.3 m, judged).
  for (let i = 0; i < pl.length; i++) {
    const [ax, az] = pl[i], [bx, bz] = pl[(i + 1) % pl.length];
    const l = Math.hypot(bx - ax, bz - az);
    obox(c, (ax + bx) / 2, (az + bz) / 2, (bx - ax) / l, (bz - az) / l, l + 0.6, 0.6, Y(c, c.s.ground((ax + bx) / 2, (az + bz) / 2)) + 1.3, FARM, FARM);
  }
  // Trees: a trunk and a rounded crown (two tapered rings), deterministic.
  for (let i = 0; i < 9; i++) {
    const tx = cx + (rnd(i, 21) - 0.5) * 16, tz = cz + (rnd(i, 22) - 0.5) * 14;
    const g = Y(c, c.s.ground(tx, tz));
    const h = 9 + 5 * rnd(i, 23), r = 2.6 + 1.2 * rnd(i, 24);
    obox(c, tx, tz, 1, 0, 0.5, 0.5, g + h * 0.4, TIMBER);
    crown(c, tx, tz, g + h * 0.3, g + h, r, i % 2 ? TREE : TREE_LT);
  }
}

/** A tree crown: a ring of 7 widening from y0 to the middle, then closing to a point at y1. */
function crown(c: Ctx, x: number, z: number, y0: number, y1: number, r: number, col: string): void {
  const n = 7, ym = y0 + (y1 - y0) * 0.45;
  const P = (k: number, rr: number, y: number): V3 => [x + Math.cos((k / n) * Math.PI * 2) * rr, y, z + Math.sin((k / n) * Math.PI * 2) * rr];
  for (let k = 0; k < n; k++) {
    const a = (k + 0.5) / n * Math.PI * 2, out: V3 = [Math.cos(a), 0, Math.sin(a)];
    c.m.face(col, [P(k, r * 0.45, y0), P(k + 1, r * 0.45, y0), P(k + 1, r, ym), P(k, r, ym)], [out[0], -0.6, out[2]]);
    c.m.face(col, [P(k, r, ym), P(k + 1, r, ym), [x, y1, z]], [out[0], 0.7, out[2]], 1.08);
  }
}

/** Sewingshields farm (early 1800s house, its back wall of stone from the Wall; Historic England 1045001). */
function buildFarm(c: Ctx): void {
  for (const b of c.s.d.farm) {
    const r = b.ring;
    if (r.length < 3) continue;
    let gmin = Infinity;
    for (const [x, z] of r) gmin = Math.min(gmin, Y(c, c.s.ground(x, z)));
    let gmax = -Infinity;
    for (const [x, z] of r) gmax = Math.max(gmax, Y(c, c.s.ground(x, z)));
    const h = b.h ?? 4.5;
    const top = gmax + h;
    for (let i = 0; i < r.length; i++) {
      const [ax, az] = r[i], [bx, bz] = r[(i + 1) % r.length];
      c.m.face(FARM, [[ax, gmin - FOOT, az], [bx, gmin - FOOT, bz], [bx, top, bz], [ax, top, az]], [bz - az, 0, -(bx - ax)]);
      c.m.face(FARM, [[ax, gmin - FOOT, az], [bx, gmin - FOOT, bz], [bx, top, bz], [ax, top, az]], [-(bz - az), 0, bx - ax]);
    }
    // A dark slate roof: the outline capped a little above the walls.
    const tris = THREE.ShapeUtils.triangulateShape(r.map(([x, z]) => new THREE.Vector2(x, z)), []);
    for (const [a, bb, cc] of tris) {
      c.m.face(SLATE, [[r[a][0], top + 0.4, r[a][1]], [r[bb][0], top + 0.4, r[bb][1]], [r[cc][0], top + 0.4, r[cc][1]]], [0, 1, 0]);
    }
  }
}

/** Sewingshields Castle: a tower by 1415 ("castrum"), probably simple; no remains, its exact place not known. */
function buildCastle(c: Ctx): void {
  const p = c.s.d.castle;
  const g = Y(c, c.s.ground(p.x, p.z));
  if (c.kind === 'medieval') {
    obox(c, p.x, p.z, 1, 0, 11, 9, g + 12, AGED, AGED_TOP);
    gable(c, p.x, p.z, 1, 0, 11, 9, g + 12, 3, SLATE);
  } else if (c.kind === 'farm') {
    // A broken shell: when it went is not recorded in the sources read.
    ring(c, p.x, p.z, 1, 0, 11, 9, 1.6, g + 4.5, AGED, AGED_TOP);
  }
}

function buildGround(group: THREE.Object3D, site: HwSite): void {
  const d = site.d, n = d.n, half = d.half;
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  const c = new THREE.Color();
  for (let j = 0; j <= n; j++) {
    for (let i = 0; i <= n; i++) {
      const x = -half + (2 * half * i) / n, z = -half + (2 * half * j) / n;
      const h = site.ground(x, z) - site.base;
      pos.push(x, h, z);
      c.set(TURF).multiplyScalar(0.92 + 0.12 * rnd(i, j));
      col.push(c.r, c.g, c.b);
    }
  }
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i, b = a + 1, e = a + n + 1, f = e + 1;
      idx.push(a, e, b, b, e, f);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  // viewerOnly: the globe's hills carry the wall. It still counts in the
  // export's footprint, so every stage keeps the same 2.2 km square (one scale).
  m.userData.viewerOnly = true;
  m.name = 'hadrians-wall-ground';
  group.add(m);
}

function buildStretch(root: THREE.Object3D, site: HwSite, kind: HwKind): void {
  const c: Ctx = { m: new Mesher(), s: site, kind };
  buildCurtain(c);
  buildDitch(c);
  for (const t of site.d.turrets) buildTurret(c, t);
  for (const mc of site.d.milecastles) buildMilecastle(c, mc);
  if (kind === 'farm' || kind === 'today') buildFarm(c);
  buildCastle(c);
  const mesh = c.m.mesh();
  mesh.name = `hadrians-wall-${kind}`;
  root.add(mesh);
}

/** The workshop / export model: the stage for buildFrac (or today's remains), on its baked ground. */
export function buildHadriansWall(group: THREE.Group, buildFrac?: number, ruined = false): void {
  const kind = hwStageKind(buildFrac, ruined);
  const site = hwSite();
  const root = new THREE.Group();
  root.name = 'hadrians-wall';
  buildStretch(root, site, kind);
  buildGround(root, site);
  group.add(root);
  group.userData.selfRuined = true;
}

/** The stretch for the GLOBE, on heights sampled from its terrain, with no ground of its own. */
export function buildHadriansWallDraped(group: THREE.Group, kind: HwKind, heights: ArrayLike<number>): { refM: number } | null {
  const site = hwDrapedSite(heights);
  if (!site) return null;
  const root = new THREE.Group();
  root.name = 'hadrians-wall-draped';
  buildStretch(root, site, kind);
  group.add(root);
  return { refM: site.base };
}


/** How far to sink the stock model so its ground at the origin meets the real
 * ground there (m); only the fallback when the globe cannot drape. The export
 * stands the model on its lowest point, the lowest corner of its ground grid. */
export function hwSinkM(): number {
  const s = hwSite();
  return Math.round((s.ground(0, 0) - gridMin) * 10) / 10;
}
