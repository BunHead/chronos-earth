import * as THREE from 'three';
import { GW_SECTIONS, type WallSectionData } from '../data/greatWallSections';

/**
 * The Great Wall of China, section by section: ten more stretches of the wall
 * beside Badaling (lib/landmarkMesh.ts), each on its own pin and through its
 * own history. A REPRESENTATION, not a survey.
 *
 * WHERE THE SHAPES COME FROM (scripts/fetch-great-wall-sections.py, Dec 2026):
 *  - The wall's line: OpenStreetMap's wall ways (barrier=city_wall), read from
 *    the Overture Maps copy of OpenStreetMap. Where OSM draws a wall by its
 *    centre line, the line is widened to the wall's width; where it draws
 *    both faces (Jiayuguan, Old Dragon's Head), the two faces become one wall.
 *  - The watchtowers: OpenStreetMap's defensive towers (with their names).
 *  - Gate towers, platforms and the Jade Gate fort: OpenStreetMap building
 *    footprints with their names (光化楼, 居庸关云台, 澄海楼, 玉门关 ...).
 *  - The ground: AWS Terrain Tiles (SRTM 30 m). It smooths a knife-edge crest
 *    by a few metres, so the wall may sit a little low on the sharpest ridges.
 *  - Checked against Sentinel-2 satellite pictures (10 m) where they were
 *    clear: the lines lie along the ridges and the forts sit where they show.
 *  - Sizes (wall heights, tower sizes) are typical figures for each section,
 *    given in the notes (lib/monumentPhases.ts) and hedged there.
 *
 * FRAME: true metres, the pin at the origin, x east, z SOUTH (real north is
 * -Z), y up from the model's lowest point. The ground under and round each
 * wall is viewerOnly: on the globe the real hills carry the wall. The globe
 * does not stand these baked models: it builds each section again on heights
 * sampled from its own terrain (buildGreatWallDraped, lib/gwDrape.ts), so the
 * wall's footing follows the globe's hills all along the line.
 *
 * THROUGH TIME (buildFrac, and `ruined`): each section lists its stages in
 * SPECS below; the dates are in lib/stageTable.ts. Ruins are "aged, not
 * blown up": the walk worn down unevenly with a breach here and there,
 * battlements mostly fallen, tower roofs gone, scrub on the walk.
 */

export type GwKey =
  | 'mutianyu' | 'jinshanling' | 'simatai' | 'juyongguan' | 'jiayuguan'
  | 'laolongtou' | 'gubeikou' | 'huangyaguan' | 'han-wall' | 'yumenguan'
  | 'badaling';

/** Model name → section key. */
export const GW_SECTION_MODELS: Record<string, GwKey> = {
  'great-wall-mutianyu': 'mutianyu',
  'great-wall-jinshanling': 'jinshanling',
  'great-wall-simatai': 'simatai',
  'great-wall-juyongguan': 'juyongguan',
  'great-wall-jiayuguan': 'jiayuguan',
  'great-wall-laolongtou': 'laolongtou',
  'great-wall-gubeikou': 'gubeikou',
  'great-wall-huangyaguan': 'huangyaguan',
  'great-wall-han': 'han-wall',
  'great-wall-yumenguan': 'yumenguan',
};

export function isGwSectionModel(model: string): boolean {
  return model in GW_SECTION_MODELS;
}

/**
 * The models the GLOBE drapes on its own terrain (lib/gwDrape.ts): the ten
 * sections, and Badaling. Badaling is NOT a section model (the workshop keeps
 * its own ridge in lib/landmarkMesh.ts); on the globe its surveyed line (the
 * 'badaling' entry of data/greatWallSections.ts) replaces that made-up ridge.
 */
export const GW_GLOBE_MODELS: Record<string, GwKey> = { ...GW_SECTION_MODELS, 'great-wall': 'badaling' };

/** What stands in a stage. */
export type GwKind =
  | 'earth'      // a rammed-earth wall (Northern Qi), earthen beacon mounds
  | 'early'      // early Ming: rubble-faced wall, low parapets, solid towers
  | 'ming'       // the brick wall with battlements and hollow watchtowers
  | 'ruin'       // the Ming wall unkept: aged, not blown up
  | 'yuan'       // Juyongguan's Cloud Platform alone, with its three stupas
  | 'fort-earth' // Jiayuguan's first fort: the earthen inner city alone
  | 'han'        // Han rammed earth: gravel and reed layers
  | 'han-ruin';  // the Han wall worn low by two thousand years of wind

interface Spec {
  /** Wall height from the ground to the walk (m). */
  H: number;
  /** Battlements on both sides (Mutianyu), else on the outer side only. */
  both: boolean;
  /** The outer (enemy) side: a direction (x east, z south), or away from a centre point. */
  outer: [number, number] | null;
  centre?: [number, number];
  /** Watchtower: length along the wall, width, height above the walk (m). */
  tower: [number, number, number];
  land: 'hills' | 'gobi' | 'coast';
  /** Stage files: suffix → what stands. '' is the base glb. */
  stages: Array<[string, GwKind]>;
  /** What stands when the life-phase says ruin ('-ruin' glb). */
  ruin: GwKind;
  wall: string; walk: string; merlon: string;
}

const N: [number, number] = [0, -1];
export const SPECS: Record<GwKey, Spec> = {
  mutianyu: { H: 7.2, both: true, outer: N, tower: [10, 10, 6], land: 'hills',
    stages: [['-b20', 'earth'], ['-b50', 'early'], ['', 'ming']], ruin: 'ruin',
    wall: '#8f897d', walk: '#a39d90', merlon: '#878175' },
  jinshanling: { H: 6.2, both: false, outer: N, tower: [11, 9, 6], land: 'hills',
    stages: [['-b40', 'early'], ['', 'ming']], ruin: 'ruin',
    wall: '#938b7c', walk: '#a8a090', merlon: '#8a8376' },
  simatai: { H: 5.2, both: false, outer: N, tower: [9, 9, 5.5], land: 'hills',
    stages: [['-b20', 'earth'], ['-b50', 'early'], ['', 'ming']], ruin: 'ruin',
    wall: '#8d8576', walk: '#9f9888', merlon: '#857e70' },
  juyongguan: { H: 7.6, both: false, outer: null, centre: [-200, -300], tower: [10, 9, 6], land: 'hills',
    stages: [['-b40', 'yuan'], ['', 'ming']], ruin: 'ruin',
    wall: '#918b80', walk: '#a7a194', merlon: '#898377' },
  jiayuguan: { H: 9, both: false, outer: null, centre: [-10, 10], tower: [8, 8, 5], land: 'gobi',
    stages: [['-b30', 'fort-earth'], ['', 'ming']], ruin: 'ruin',
    wall: '#b49a6c', walk: '#a8936d', merlon: '#9a9284' },
  laolongtou: { H: 7, both: false, outer: [0.95, -0.31], tower: [9, 9, 5], land: 'coast',
    stages: [['', 'ming']], ruin: 'ruin',
    wall: '#8c8a84', walk: '#a3a097', merlon: '#85837c' },
  gubeikou: { H: 6, both: false, outer: N, tower: [10, 9, 5.5], land: 'hills',
    stages: [['-b30', 'earth'], ['', 'ming']], ruin: 'ruin',
    wall: '#918878', walk: '#a39b8b', merlon: '#888072' },
  huangyaguan: { H: 6, both: false, outer: N, tower: [10, 9, 5.5], land: 'hills',
    stages: [['-b30', 'earth'], ['', 'ming']], ruin: 'ruin',
    wall: '#968d7c', walk: '#a9a191', merlon: '#8c8475' },
  // Badaling: the brick wall 7.8 m high on the ridge, battlements on the outer (north) side.
  // Its stages are those of lib/stageTable.ts's 'great-wall'.
  badaling: { H: 7.8, both: false, outer: N, tower: [11, 9, 6], land: 'hills',
    stages: [['-b30', 'earth'], ['-b60', 'early'], ['', 'ming']], ruin: 'ruin',
    wall: '#938b7c', walk: '#a8a090', merlon: '#8a8376' },
  'han-wall': { H: 3.8, both: false, outer: N, tower: [8, 8, 6], land: 'gobi',
    stages: [['', 'han']], ruin: 'han-ruin',
    wall: '#a8916a', walk: '#b29c74', merlon: '#a8916a' },
  yumenguan: { H: 9.7, both: false, outer: null, centre: [0, 0], tower: [0, 0, 0], land: 'gobi',
    stages: [['', 'han']], ruin: 'han-ruin',
    wall: '#ad946a', walk: '#b39b72', merlon: '#a58d64' },
};

/** Which kind a stage-table suffix ('', '-b50', '-ruin') stands for. */
export function gwKindForSuffix(key: GwKey, suffix: string): GwKind {
  const sp = SPECS[key];
  if (suffix === '-ruin') return sp.ruin;
  return (sp.stages.find(([s]) => s === suffix) ?? sp.stages.find(([s]) => s === '')!)[1];
}

/** Which kind stands for a build fraction (the '-bNN' stage nearest it) or the ruin. */
export function gwStageKind(key: GwKey, buildFrac?: number, ruined = false): GwKind {
  const sp = SPECS[key];
  if (ruined) return sp.ruin;
  const base = sp.stages.find(([s]) => s === '')![1];
  if (buildFrac == null || buildFrac >= 0.999) return base;
  let best: GwKind = base, d = Infinity;
  for (const [s, k] of sp.stages) {
    if (!s.startsWith('-b')) continue;
    const f = +s.slice(2) / 100;
    if (Math.abs(f - buildFrac) < d) { d = Math.abs(f - buildFrac); best = k; }
  }
  return best;
}

// ── deterministic noise ───────────────────────────────────────────────────
const rnd = (a: number, b = 0): number => {
  const v = Math.sin(a * 127.1 + b * 311.7 + 74.7) * 43758.5453;
  return v - Math.floor(v);
};
/** Smooth value noise in [0,1) on a `cell`-metre grid. */
function vnoise(x: number, z: number, cell: number, seed: number): number {
  const fx = x / cell, fz = z / cell, i = Math.floor(fx), j = Math.floor(fz);
  const tx = fx - i, tz = fz - j, sx = tx * tx * (3 - 2 * tx), sz = tz * tz * (3 - 2 * tz);
  const h = (a: number, b: number) => rnd(a + seed * 13.1, b - seed * 7.7);
  return (h(i, j) * (1 - sx) + h(i + 1, j) * sx) * (1 - sz) + (h(i, j + 1) * (1 - sx) + h(i + 1, j + 1) * sx) * sz;
}

// ── the data ──────────────────────────────────────────────────────────────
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

interface Site {
  d: WallSectionData;
  /** Ground height (m above sea level) at a point, from the DEM grid. */
  dem: (x: number, z: number) => number;
  /** The wall's ground at a point: the nearest surveyed line station, else the DEM. */
  crest: (x: number, z: number) => number;
  /** The nearest line station within `r` m: position, ground and direction. */
  station: (x: number, z: number, r: number) => { x: number; z: number; g: number; ux: number; uz: number; d: number } | null;
  /** Elevation (m above sea level) of the model's y = 0. */
  base: number;
}

const siteCache = new Map<GwKey, Site>();

/** The surveyed section's ground grid as a bilinear lookup (the baked SRTM DEM). */
function demOf(d: WallSectionData): (x: number, z: number) => number {
  const bytes = b64ToBytes(d.dem), n = d.n, half = d.half;
  const grid = new Float32Array((n + 1) * (n + 1));
  for (let i = 0; i < grid.length; i++) grid[i] = d.base + (bytes[2 * i] | (bytes[2 * i + 1] << 8)) / 10;
  gridCache.set(d, grid);
  return (x: number, z: number): number => {
    const fi = Math.min(n - 1e-6, Math.max(0, ((x + half) / (2 * half)) * n));
    const fj = Math.min(n - 1e-6, Math.max(0, ((z + half) / (2 * half)) * n));
    const i = Math.floor(fi), j = Math.floor(fj), tx = fi - i, tz = fj - j;
    const g = (a: number, b: number) => grid[b * (n + 1) + a];
    return (g(i, j) * (1 - tx) + g(i + 1, j) * tx) * (1 - tz) + (g(i, j + 1) * (1 - tx) + g(i + 1, j + 1) * tx) * tz;
  };
}
const gridCache = new WeakMap<WallSectionData, Float32Array>();

/** A Site from section data and a ground lookup. `base` (the model's y = 0, m above
 * the datum) is the lowest surveyed ground unless a draped site fixes it. */
function makeSite(d: WallSectionData, dem: (x: number, z: number) => number, fixedBase?: number): Site {
  // Line stations in a 20 m hash, with their directions.
  type St = { x: number; z: number; g: number; ux: number; uz: number };
  const cell = 20, hash = new Map<string, St[]>();
  for (const line of d.lines) {
    for (let i = 0; i < line.length; i++) {
      const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const st = { x: line[i][0], z: line[i][1], g: line[i][2], ux: (b[0] - a[0]) / l, uz: (b[1] - a[1]) / l };
      const k = `${Math.floor(st.x / cell)},${Math.floor(st.z / cell)}`;
      (hash.get(k) ?? hash.set(k, []).get(k)!).push(st);
    }
  }
  const station = (x: number, z: number, r: number) => {
    let best: (St & { d: number }) | null = null;
    const ci = Math.floor(x / cell), cj = Math.floor(z / cell), reach = Math.ceil(r / cell);
    for (let a = ci - reach; a <= ci + reach; a++) {
      for (let b = cj - reach; b <= cj + reach; b++) {
        for (const s of hash.get(`${a},${b}`) ?? []) {
          const dd = Math.hypot(s.x - x, s.z - z);
          if (dd <= r && (!best || dd < best.d)) best = { ...s, d: dd };
        }
      }
    }
    return best;
  };
  const crest = (x: number, z: number) => station(x, z, 14)?.g ?? dem(x, z);
  let lo = Infinity;
  if (fixedBase == null) for (const h of gridCache.get(d) ?? []) lo = Math.min(lo, h);
  for (const w of d.walls) for (const ring of w) for (const p of ring) lo = Math.min(lo, p[2] - 1.5);
  for (const line of d.lines) for (const p of line) lo = Math.min(lo, p[2] - 1.5);
  for (const b of d.buildings) lo = Math.min(lo, b[2] - 1.5);
  return { d, dem, crest, station, base: fixedBase ?? Math.floor(lo - 0.5) };
}

export function gwSite(key: GwKey): Site {
  const hit = siteCache.get(key);
  if (hit) return hit;
  const d = GW_SECTIONS[key];
  const site = makeSite(d, demOf(d));
  siteCache.set(key, site);
  return site;
}

// ── draping on the globe's own terrain ─────────────────────────────────────
/**
 * THE DRAPE (Dec 2026). The baked ground above is a 30 m SRTM DEM; the globe's
 * hills are Esri's World Elevation, a different surface that changes detail as
 * you fly. A rigid model planted at one pin (`sinkM`) can only be right at that
 * pin: along a 2 km ridge it floated or cut through the hills. So on the globe
 * the section is BUILT AGAIN, by this same builder, on heights sampled from the
 * globe's own terrain at the surveyed points: `delta` = sampled − baked ground
 * at each point, and every vertex is lifted by the delta there
 * (y = sampled + (modelY − bakedGround)): the wall's own height above ground,
 * and its buried footing, are kept. The workshop keeps the baked ground.
 */
export function gwDrapePoints(key: GwKey): Array<[number, number]> {
  const d = GW_SECTIONS[key];
  const seen = new Set<string>(), out: Array<[number, number]> = [];
  const add = (x: number, z: number) => {
    const k = `${Math.round(x / 2)},${Math.round(z / 2)}`;
    if (seen.has(k)) return;
    seen.add(k);
    out.push([x, z]);
  };
  for (const line of d.lines) for (const p of line) add(p[0], p[1]);
  for (const [x, z] of d.towers) add(x, z);
  for (const [, ring] of d.buildings) {
    let cx = 0, cz = 0;
    for (const [x, z] of ring) { add(x, z); cx += x; cz += z; }
    add(cx / ring.length, cz / ring.length);
  }
  return out;
}

/**
 * A draped Site: `heights[i]` is the globe's ground (m, in the globe's own
 * datum) at gwDrapePoints(key)[i]. A point with no height (NaN) takes the mean
 * lift of the others. Returns null when too few points were sampled to trust.
 */
export function gwDrapedSite(key: GwKey, heights: ArrayLike<number>): Site | null {
  const baked = gwSite(key);
  const pts = gwDrapePoints(key);
  if (heights.length !== pts.length) return null;
  const nodes: Array<{ x: number; z: number; dl: number }> = [];
  for (let i = 0; i < pts.length; i++) {
    const h = heights[i];
    if (!Number.isFinite(h)) continue;
    nodes.push({ x: pts[i][0], z: pts[i][1], dl: h - baked.crest(pts[i][0], pts[i][1]) });
  }
  if (nodes.length < Math.max(3, pts.length * 0.5)) return null;
  const R = 40, hash = new Map<string, typeof nodes>();
  for (const n of nodes) {
    const k = `${Math.floor(n.x / R)},${Math.floor(n.z / R)}`;
    (hash.get(k) ?? hash.set(k, []).get(k)!).push(n);
  }
  const mean = nodes.reduce((s, n) => s + n.dl, 0) / nodes.length;
  /** The lift at a point: that of the sampled points near it, weighted by 1/distance². */
  const delta = (x: number, z: number): number => {
    for (let reach = 1; reach <= 8; reach *= 2) {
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
  const d0 = baked.d;
  const lift = <T extends [number, number, number]>(p: T): T => [p[0], p[1], p[2] + delta(p[0], p[1])] as unknown as T;
  const d: WallSectionData = {
    ...d0,
    lines: d0.lines.map((l) => l.map(lift)),
    walls: d0.walls.map((w) => w.map((ring) => ring.map(lift))),
    buildings: d0.buildings.map(([nm, ring, g]) => {
      let cx = 0, cz = 0;
      for (const [x, z] of ring) { cx += x; cz += z; }
      return [nm, ring, g + delta(cx / ring.length, cz / ring.length)] as [string, Array<[number, number]>, number];
    }),
  };
  return makeSite(d, (x, z) => baked.dem(x, z) + delta(x, z));
}

/** How far to sink the baked model so its ground at the pin meets the real
 * ground there (m). Only a fallback now: the globe drapes (lib/gwDrape.ts) and
 * uses this only if its terrain cannot be sampled. */
export function gwSinkM(key: GwKey): number {
  const s = gwSite(key);
  return Math.round((s.dem(0, 0) - s.base) * 10) / 10;
}

/** The model's fit width (m): its ground square, the widest thing it carries. */
export function gwWidthM(key: GwKey): number {
  return 2 * GW_SECTIONS[key].half;
}

// ── geometry bins: one mesh per colour ─────────────────────────────────────
type V3 = [number, number, number];
class Bins {
  private bins = new Map<string, { pos: number[]; nor: number[]; idx: number[] }>();
  private bin(col: string) {
    let b = this.bins.get(col);
    if (!b) { b = { pos: [], nor: [], idx: [] }; this.bins.set(col, b); }
    return b;
  }
  /** A flat polygon (3 or 4 points), turned so its normal faces `out`. */
  face(col: string, pts: V3[], out: V3): void {
    const [a, b, c] = pts;
    let nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
    let ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    let nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const l = Math.hypot(nx, ny, nz);
    if (l < 1e-9) return;
    nx /= l; ny /= l; nz /= l;
    let p = pts;
    if (nx * out[0] + ny * out[1] + nz * out[2] < 0) { p = [...pts].reverse(); nx = -nx; ny = -ny; nz = -nz; }
    const bb = this.bin(col), o = bb.pos.length / 3;
    for (const q of p) { bb.pos.push(q[0], q[1], q[2]); bb.nor.push(nx, ny, nz); }
    bb.idx.push(o, o + 1, o + 2);
    if (p.length === 4) bb.idx.push(o, o + 2, o + 3);
  }
  /** A prism from 4 bottom and 4 top corners (in order round), sides + top (+ bottom). */
  prism(col: string, bot: V3[], top: V3[], topCol = col, bottom = false): void {
    const cx = (bot[0][0] + bot[2][0]) / 2, cz = (bot[0][2] + bot[2][2]) / 2;
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const mx = (bot[i][0] + bot[j][0]) / 2 - cx, mz = (bot[i][2] + bot[j][2]) / 2 - cz;
      this.face(col, [bot[i], bot[j], top[j], top[i]], [mx, 0, mz]);
    }
    this.face(topCol, top, [0, 1, 0]);
    if (bottom) this.face(col, bot, [0, -1, 0]);
  }
  /** A box along direction (ux,uz): `len` along it, `wid` across, from y0 to y1. */
  obox(col: string, cx: number, cz: number, ux: number, uz: number, len: number, wid: number, y0: number, y1: number, topCol = col): void {
    const vx = -uz, vz = ux, a = len / 2, w = wid / 2;
    const c = (s: number, t: number, y: number): V3 => [cx + ux * s * a + vx * t * w, y, cz + uz * s * a + vz * t * w];
    this.prism(col, [c(-1, -1, y0), c(1, -1, y0), c(1, 1, y0), c(-1, 1, y0)], [c(-1, -1, y1), c(1, -1, y1), c(1, 1, y1), c(-1, 1, y1)], topCol);
  }
  /** One mesh per colour; colours within MERGE (0-255, per channel) of a
   * bigger one join it. The light still parts a merlon from its wall, and every
   * colour is one piece Cesium unpacks on its own (models stay well under
   * modelFiles.test.ts's fleet budget). */
  flush(root: THREE.Group): void {
    const MERGE = 16;
    const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const order = [...this.bins.entries()].filter(([, b]) => b.idx.length).sort((a, c) => c[1].idx.length - a[1].idx.length);
    const kept: Array<[string, { pos: number[]; nor: number[]; idx: number[] }]> = [];
    for (const [col, b] of order) {
      const c = rgb(col);
      const into = kept.find(([k]) => rgb(k).every((v, i) => Math.abs(v - c[i]) <= MERGE));
      if (!into) { kept.push([col, b]); continue; }
      const t = into[1], o = t.pos.length / 3;
      for (const v of b.pos) t.pos.push(v);
      for (const v of b.nor) t.nor.push(v);
      for (const i of b.idx) t.idx.push(i + o);
    }
    for (const [col, b] of kept) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
      g.setIndex(b.idx);
      root.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: col, roughness: 0.93 })));
    }
  }
}

const EARTH = '#a88a62', EARTH_TOP = '#b39670', RUBBLE = '#8a7f6e', RUBBLE_TOP = '#978c7a';
const WINDOW = '#3e3832', SCRUB = '#66703f', DEBRIS = '#7d776c';
const TIMBER = '#8e3a2c', PLASTER = '#b8a98e', ROOF = '#4d5753', MARBLE = '#d8d2c4', MARBLE_DK = '#c3bcad';
const GRAVEL = '#958a74', REED = '#b49a68';

/** Darker, for weathered stone. */
function aged(hex: string, k = 0.86): string {
  const c = new THREE.Color(hex).multiplyScalar(k);
  return '#' + c.getHexString();
}

// ── the wall body from its footprints ──────────────────────────────────────
interface WallOpts {
  H: number;
  col: string; walkCol: string; merlonCol: string;
  /** 'battle' = parapet with merlons on the outer side; 'low' = low parapets both sides; 'none'. */
  parapet: 'battle' | 'low' | 'none';
  both: boolean;
  ruin: boolean;
  /** Earth walls: a slight unevenness of the top. */
  earthy: boolean;
  /** Han walls: the sides in layers of gravel and reed. */
  layered: boolean;
}

function buildWalls(b: Bins, site: Site, sp: Spec, o: WallOpts): void {
  const { d, crest, base } = site;
  const half = d.half;
  const drop = (x: number, z: number): number => {
    if (o.layered && o.ruin) {
      // The Han wall worn by wind: 0.8-3.2 m left, here and there down to a bank.
      const n1 = vnoise(x, z, 22, 3), n2 = vnoise(x, z, 9, 5);
      const left = n1 < 0.18 ? 0.4 : 0.8 + 2.4 * n2;
      return Math.max(0, o.H - left);
    }
    if (o.ruin) {
      const n1 = vnoise(x, z, 14, 1), n2 = vnoise(x, z, 40, 2);
      return n1 * 1.3 + (n2 > 0.8 ? (n2 - 0.8) * 16 : 0); // worn, and a breach here and there
    }
    if (o.earthy) return vnoise(x, z, 10, 4) * 0.5;
    return 0;
  };
  const topY = (x: number, z: number) => crest(x, z) - base + o.H - drop(x, z);
  const outerVec = (x: number, z: number): [number, number] => {
    if (sp.outer) return sp.outer;
    const [cx, cz] = sp.centre!;
    const l = Math.hypot(x - cx, z - cz) || 1;
    return [(x - cx) / l, (z - cz) / l];
  };
  const onEdge = (x: number, z: number) => Math.abs(x) > half - 0.6 || Math.abs(z) > half - 0.6;
  const t = 0.55; // parapet thickness

  for (const rings of d.walls) {
    // Top: triangulated outline with holes.
    const contour = rings[0].map((p) => new THREE.Vector2(p[0], p[1]));
    const holes = rings.slice(1).map((r) => r.map((p) => new THREE.Vector2(p[0], p[1])));
    const all = [...rings[0], ...rings.slice(1).flat()];
    const tops = all.map((p) => topY(p[0], p[1]));
    let tris: number[][] = [];
    try { tris = THREE.ShapeUtils.triangulateShape(contour, holes); } catch { tris = []; }
    for (const [i, j, k] of tris) {
      const P = (q: number): V3 => [all[q][0], tops[q], all[q][1]];
      const mx = (all[i][0] + all[j][0] + all[k][0]) / 3, mz = (all[i][1] + all[j][1] + all[k][1]) / 3;
      const scrub = o.ruin && !o.layered && vnoise(mx, mz, 7, 9) > 0.58;
      b.face(scrub ? SCRUB : o.walkCol, [P(i), P(j), P(k)], [0, 1, 0]);
    }
    rings.forEach((ring, ri) => {
      const hole = ri > 0;
      let area = 0;
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i], c = ring[(i + 1) % ring.length];
        area += a[0] * c[1] - c[0] * a[1];
      }
      const sgn = (area > 0 ? 1 : -1) * (hole ? -1 : 1);
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i], c = ring[(i + 1) % ring.length];
        const dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz);
        if (L < 0.05) continue;
        // Outward from the wall's body, in plan.
        const mx = (dz / L) * sgn, mz = (-dx / L) * sgn;
        const ya = topY(a[0], a[1]), yc = topY(c[0], c[1]);
        const fa = Math.min(a[2], crest(a[0], a[1])) - base - 1.2, fc = Math.min(c[2], crest(c[0], c[1])) - base - 1.2;
        const out: V3 = [mx, 0, mz];
        if (o.layered) {
          // Bands of gravel and reed, about 0.35 m each (the Han way of building).
          const top = Math.max(ya, yc), bot = Math.min(fa, fc);
          for (let k = 0, y = bot; y < top; k++, y += 0.35) {
            const y0 = y, y1 = y + 0.35;
            const qa0 = Math.max(fa, Math.min(ya, y0)), qa1 = Math.max(fa, Math.min(ya, y1));
            const qc0 = Math.max(fc, Math.min(yc, y0)), qc1 = Math.max(fc, Math.min(yc, y1));
            if (qa1 - qa0 < 0.01 && qc1 - qc0 < 0.01) continue;
            b.face(k % 2 ? REED : GRAVEL, [[a[0], qa0, a[1]], [c[0], qc0, c[1]], [c[0], qc1, c[1]], [a[0], qa1, a[1]]], out);
          }
        } else {
          b.face(o.col, [[a[0], fa, a[1]], [c[0], fc, c[1]], [c[0], yc, c[1]], [a[0], ya, a[1]]], out);
        }
        if (o.parapet === 'none' || (onEdge(a[0], a[1]) && onEdge(c[0], c[1]))) continue;
        const [ox, oz] = outerVec((a[0] + c[0]) / 2, (a[1] + c[1]) / 2);
        const score = hole ? -1 : mx * ox + mz * oz;
        const side = score > 0.3 ? 'outer' : score < -0.3 ? 'inner' : 'end';
        if (side === 'end') continue;
        const seed = Math.round(a[0] * 7 + a[1] * 13);
        if (o.ruin && rnd(seed, 3) > 0.35) continue; // most of the parapet has fallen
        const battle = o.parapet === 'battle' && (side === 'outer' || o.both);
        const ph = o.parapet === 'low' ? 0.8 : battle ? 1.05 : 1.0;
        const ia: V3 = [a[0] - mx * t, ya - 0.02, a[1] - mz * t], ic: V3 = [c[0] - mx * t, yc - 0.02, c[1] - mz * t];
        const oa: V3 = [a[0], ya - 0.02, a[1]], oc: V3 = [c[0], yc - 0.02, c[1]];
        const up = (p: V3): V3 => [p[0], p[1] + 0.02 + ph, p[2]];
        b.face(o.merlonCol, [oa, oc, up(oc), up(oa)], out);
        b.face(o.merlonCol, [ia, ic, up(ic), up(ia)], [-mx, 0, -mz]);
        b.face(o.merlonCol, [up(oa), up(oc), up(ic), up(ia)], [0, 1, 0]);
        if (!battle) continue;
        // Merlons: 1.5 m long, 0.75 m tall, every 2.3 m (crenels between).
        const ux = dx / L, uz = dz / L;
        for (let s = 1.15; s < L - 0.4; s += 2.3) {
          if (o.ruin && rnd(seed + s, 5) > 0.45) continue;
          const f = s / L, y = ya + (yc - ya) * f + ph;
          const len = Math.min(1.5, 2 * Math.min(s, L - s));
          b.obox(o.merlonCol, a[0] + dx * f - mx * t / 2, a[1] + dz * f - mz * t / 2, ux, uz, len, t, y - 0.02, y + 0.75);
        }
      }
    });
  }
}

// ── towers ─────────────────────────────────────────────────────────────────
/** A Ming hollow watchtower astride the wall. */
function mingTower(b: Bins, x: number, z: number, ux: number, uz: number, len: number, wid: number,
  foot: number, walk: number, up: number, col: string, ruin: boolean, seed: number, storeys = 1): void {
  const top = walk + up * storeys;
  const vx = -uz, vz = ux;
  const c = (s: number, t: number, y: number): V3 => [x + ux * s * len / 2 + vx * t * wid / 2, y, z + uz * s * len / 2 + vz * t * wid / 2];
  const corners: Array<[number, number]> = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  // The ruin: the roof parapet gone and the top worn unevenly, one corner lower.
  const tops = corners.map((_, k) => (ruin ? top - 0.4 - rnd(seed, k) * (k === Math.floor(rnd(seed, 9) * 4) ? 3.2 : 1.2) : top));
  b.prism(col, corners.map(([s, t]) => c(s, t, foot)), corners.map(([s, t], k) => c(s, t, tops[k])), ruin ? aged(col, 0.95) : col);
  // Arched windows (dark), two or three a side, a whisker proud of the wall.
  for (let st = 0; st < storeys; st++) {
    const y0 = walk + st * up + 1.2, y1 = y0 + 1.7;
    for (const [s, t, n, along] of [[0, -1, 3, true], [0, 1, 3, true], [-1, 0, 2, false], [1, 0, 2, false]] as Array<[number, number, number, boolean]>) {
      const span = along ? len : wid;
      for (let k = 0; k < n; k++) {
        const f = ((k + 0.5) / n - 0.5) * span * 0.8;
        const px = x + (along ? ux * f : ux * s * (len / 2 + 0.05)) + (along ? vx * t * (wid / 2 + 0.05) : vx * f);
        const pz = z + (along ? uz * f : uz * s * (len / 2 + 0.05)) + (along ? vz * t * (wid / 2 + 0.05) : vz * f);
        const ax = along ? ux : vx, az = along ? uz : vz;
        const out: V3 = along ? [vx * t, 0, vz * t] : [ux * s, 0, uz * s];
        if (y1 > Math.min(...tops) - 0.2) continue;
        b.face(WINDOW, [[px - ax * 0.5, y0, pz - az * 0.5], [px + ax * 0.5, y0, pz + az * 0.5], [px + ax * 0.5, y1, pz + az * 0.5], [px - ax * 0.5, y1, pz - az * 0.5]], out);
      }
    }
  }
  if (ruin) return;
  // The roof: a crenellated parapet round the edge.
  for (let k = 0; k < 4; k++) {
    const [s0, t0] = corners[k], [s1, t1] = corners[(k + 1) % 4];
    const a = c(s0 * 0.97, t0 * 0.97, top), e = c(s1 * 0.97, t1 * 0.97, top);
    const dx = e[0] - a[0], dz = e[2] - a[2], L = Math.hypot(dx, dz);
    b.obox(col, (a[0] + e[0]) / 2, (a[2] + e[2]) / 2, dx / L, dz / L, L, 0.5, top - 0.02, top + 1.0);
    for (let s = 0.9; s < L - 0.6; s += 2.1) {
      const f = s / L;
      b.obox(col, a[0] + dx * f, a[2] + dz * f, dx / L, dz / L, 1.3, 0.5, top + 0.98, top + 1.7);
    }
  }
}

/** A solid tapered tower: an early Ming beacon, or (earthy) a Northern Qi earthen mound. */
function beacon(b: Bins, x: number, z: number, ux: number, uz: number, w: number, foot: number, top: number, col: string, topCol: string): void {
  const vx = -uz, vz = ux;
  const c = (s: number, t: number, y: number, k: number): V3 => [x + (ux * s + vx * t) * k / 2, y, z + (uz * s + vz * t) * k / 2];
  const cs: Array<[number, number]> = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  b.prism(col, cs.map(([s, t]) => c(s, t, foot, w)), cs.map(([s, t]) => c(s, t, top, w * 0.72)), topCol);
}

/** A timber pavilion of one or more storeys under hipped tiled roofs (gate towers). */
function pavilion(b: Bins, x: number, z: number, ux: number, uz: number, len: number, wid: number, y: number, storeys: number, sh = 4.2): void {
  const vx = -uz, vz = ux;
  let yy = y;
  for (let s = 0; s < storeys; s++) {
    const k = 1 - s * 0.12, L = len * k * 0.86, W = wid * k * 0.82;
    b.obox(s === 0 ? TIMBER : PLASTER, x, z, ux, uz, L, W, yy, yy + sh * 0.62);
    if (s > 0) b.obox(TIMBER, x, z, ux, uz, L * 0.98, W * 0.98, yy, yy + 0.6);
    // Hipped roof: eaves 1.1 m out, ridge along the long axis.
    const EL = L / 2 + 1.1, EW = W / 2 + 1.1, ye = yy + sh * 0.62, rise = s === storeys - 1 ? W * 0.42 + 0.8 : W * 0.22 + 0.4;
    const r = Math.max(0.3, EL - EW);
    const P = (a: number, t: number, h: number): V3 => [x + ux * a + vx * t, h, z + uz * a + vz * t];
    const e1 = P(-EL, -EW, ye), e2 = P(EL, -EW, ye), e3 = P(EL, EW, ye), e4 = P(-EL, EW, ye);
    const r1 = P(-r, 0, ye + rise), r2 = P(r, 0, ye + rise);
    b.face(ROOF, [e1, e2, r2, r1], [-vx, 0.6, -vz]);
    b.face(ROOF, [e3, e4, r1, r2], [vx, 0.6, vz]);
    b.face(ROOF, [e2, e3, r2], [ux, 0.6, uz]);
    b.face(ROOF, [e4, e1, r1], [-ux, 0.6, -uz]);
    b.face(ROOF, [e1, e2, e3, e4], [0, -1, 0]);
    yy = ye + (s === storeys - 1 ? 0 : rise * 0.55);
  }
}

/** The long axis, centre and size of a footprint (its minimum-area rectangle, roughly). */
function rect(pts: Array<[number, number]>): { x: number; z: number; ux: number; uz: number; len: number; wid: number } {
  let best = { x: 0, z: 0, ux: 1, uz: 0, len: 0, wid: 0, area: Infinity };
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], c = pts[(i + 1) % pts.length];
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (l < 0.5) continue;
    const ux = (c[0] - a[0]) / l, uz = (c[1] - a[1]) / l;
    let s0 = Infinity, s1 = -Infinity, t0 = Infinity, t1 = -Infinity;
    for (const p of pts) {
      const s = p[0] * ux + p[1] * uz, t = -p[0] * uz + p[1] * ux;
      s0 = Math.min(s0, s); s1 = Math.max(s1, s); t0 = Math.min(t0, t); t1 = Math.max(t1, t);
    }
    const area = (s1 - s0) * (t1 - t0);
    if (area < best.area) {
      const sm = (s0 + s1) / 2, tm = (t0 + t1) / 2;
      const long = s1 - s0 >= t1 - t0;
      best = {
        x: ux * sm - uz * tm, z: uz * sm + ux * tm,
        ux: long ? ux : -uz, uz: long ? uz : ux,
        len: Math.max(s1 - s0, t1 - t0), wid: Math.min(s1 - s0, t1 - t0), area,
      };
    }
  }
  return best;
}

// ── the ground (viewer only) ───────────────────────────────────────────────
function buildGround(root: THREE.Group, site: Site, sp: Spec): void {
  const { d, base, dem } = site;
  const n = d.n, half = d.half;
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  const lowGrass = new THREE.Color(sp.land === 'gobi' ? '#a48d66' : sp.land === 'coast' ? '#6f7c4c' : '#45532c');
  const hiGrass = new THREE.Color(sp.land === 'gobi' ? '#9a8560' : sp.land === 'coast' ? '#7c8552' : '#536035');
  const rock = new THREE.Color(sp.land === 'gobi' ? '#8f7e5e' : '#6f6a58');
  const sand = new THREE.Color('#c3b285'), sea = new THREE.Color('#3f6f86');
  const h = (i: number, j: number) => {
    const x = -half + (2 * half * i) / n, z = -half + (2 * half * j) / n;
    let y = dem(x, z);
    // The Bohai Sea: the DEM reads 0-2 m over the water; lay it flat (the globe has its own sea).
    if (sp.land === 'coast' && y < 2) y = 0.6;
    // Meet the wall's footing: lift the ground a little where a station's ground is higher.
    const st = site.station(x, z, (2 * half) / n);
    if (st) y = Math.max(y, st.g - 0.6 - 0.3 * st.d);
    return y - base;
  };
  for (let j = 0; j <= n; j++) {
    for (let i = 0; i <= n; i++) {
      const x = -half + (2 * half * i) / n, z = -half + (2 * half * j) / n, y = h(i, j);
      pos.push(x, y, z);
      const slope = Math.abs(h(Math.min(n, i + 1), j) - h(Math.max(0, i - 1), j)) + Math.abs(h(i, Math.min(n, j + 1)) - h(i, Math.max(0, j - 1)));
      const steep = slope / ((4 * half) / n);
      const c = sp.land === 'coast' && y + base < 0.7 ? sea : sp.land === 'coast' && y + base < 3.5 ? sand : steep > 0.9 ? rock : vnoise(x, z, 60, 11) > 0.5 ? hiGrass : lowGrass;
      col.push(c.r, c.g, c.b);
    }
  }
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i, bb = a + 1, c = a + n + 1, e = c + 1;
      idx.push(a, c, bb, bb, c, e);
    }
  }
  // A skirt down to y = 0 round the edge, so the viewer's flat ground meets it.
  const edge: number[] = [];
  for (let i = 0; i < n; i++) edge.push(i);
  for (let j = 0; j < n; j++) edge.push(j * (n + 1) + n);
  for (let i = n; i > 0; i--) edge.push(n * (n + 1) + i);
  for (let j = n; j > 0; j--) edge.push(j * (n + 1));
  const skirtCol = new THREE.Color(sp.land === 'gobi' ? '#8a7656' : '#4f5634');
  for (let k = 0; k < edge.length; k++) {
    const a = edge[k], c = edge[(k + 1) % edge.length];
    const o = pos.length / 3;
    pos.push(pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2], pos[c * 3], pos[c * 3 + 1], pos[c * 3 + 2]);
    pos.push(pos[c * 3], 0, pos[c * 3 + 2], pos[a * 3], 0, pos[a * 3 + 2]);
    for (let q = 0; q < 4; q++) col.push(skirtCol.r, skirtCol.g, skirtCol.b);
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3, o, o + 2, o + 1, o, o + 3, o + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const ground = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true, side: THREE.DoubleSide }));
  ground.userData.viewerOnly = true;
  ground.userData.gwHalf = half; // the render harness can drape a picture on it (?groundimg=)
  root.add(ground);
}

// ── section by section ─────────────────────────────────────────────────────
const TOWER_SNAP = 18; // m: a mapped tower this near the wall stands astride it

function towersAndBeacons(b: Bins, site: Site, sp: Spec, kind: GwKind, skipNear: Array<[number, number]>, tall: (name: string) => number): void {
  const { d, base, dem } = site;
  const [tl, tw, th] = sp.tower;
  d.towers.forEach(([x, z, name], i) => {
    if (skipNear.some(([sx, sz]) => Math.hypot(sx - x, sz - z) < 10)) return;
    if (d.towers.slice(0, i).some(([px, pz]) => Math.hypot(px - x, pz - z) < 4)) return; // mapped twice
    const st = site.station(x, z, TOWER_SNAP);
    const g = st ? st.g : dem(x, z);
    const ux = st ? st.ux : 1, uz = st ? st.uz : 0;
    const cx = st ? st.x : x, cz = st ? st.z : z;
    const foot = Math.min(g, dem(cx + 4, cz), dem(cx - 4, cz), dem(cx, cz + 4), dem(cx, cz - 4)) - base - 1.5;
    const walk = g - base + sp.H;
    const isBeacon = !st || /墩|烽/.test(name);
    if (kind === 'earth') {
      if (i % 2 === 0) beacon(b, cx, cz, ux, uz, 9, foot, g - base + 6.5, EARTH, EARTH_TOP);
      return;
    }
    if (kind === 'early') {
      if (i % 2 === 0) beacon(b, cx, cz, ux, uz, 8.5, foot, walk + 3.5, RUBBLE, RUBBLE_TOP);
      return;
    }
    if (isBeacon) {
      beacon(b, cx, cz, ux, uz, 8, foot, g - base + 9, kind === 'ruin' ? aged(sp.wall) : sp.wall, kind === 'ruin' ? SCRUB : sp.walk);
      return;
    }
    // Keep the tower inside the model's square (a tower mapped right at the
    // edge, as at Jinshanling's west end, would poke past it and change the
    // footprint, so the stages would not swap at the same scale). Slide it in
    // along x/z by the little it overhangs, windows and parapet included.
    const len = tl * tall(name), wid = tw * tall(name), pad = 1;
    const ex = (Math.abs(ux) * len + Math.abs(uz) * wid) / 2 + pad, ez = (Math.abs(uz) * len + Math.abs(ux) * wid) / 2 + pad;
    const lim = site.d.half;
    const tx = Math.max(-lim + ex, Math.min(lim - ex, cx)), tz = Math.max(-lim + ez, Math.min(lim - ez, cz));
    mingTower(b, tx, tz, ux, uz, len, wid, foot, walk, th, sp.wall, kind === 'ruin', i * 7 + 3, tall(name) > 1.15 ? 2 : 1);
  });
}

function buildSection(root: THREE.Group, key: GwKey, kind: GwKind, site: Site = gwSite(key)): void {
  const sp = SPECS[key], { d, base, dem } = site;
  const b = new Bins();
  const ruin = kind === 'ruin' || kind === 'han-ruin';
  const wallCol = ruin ? aged(sp.wall) : sp.wall, merlonCol = ruin ? aged(sp.merlon) : sp.merlon;
  const named = (re: RegExp) => d.buildings.filter(([nm]) => re.test(nm));

  if (key === 'yumenguan') {
    buildJadeGate(b, site, kind);
  } else if (kind === 'yuan') {
    // Juyongguan before the Ming fort: the Cloud Platform alone (below).
  } else if (kind === 'fort-earth') {
    // Jiayuguan's first fort (1372): the earthen inner city, its corners at the four corner towers.
    const cs = named(/^角楼$/).map(([, ring]) => { const r = rect(ring); return [r.x, r.z] as [number, number]; });
    const cx = cs.reduce((s, p) => s + p[0], 0) / cs.length, cz = cs.reduce((s, p) => s + p[1], 0) / cs.length;
    cs.sort((p, q) => Math.atan2(p[1] - cz, p[0] - cx) - Math.atan2(q[1] - cz, q[0] - cx));
    for (let k = 0; k < cs.length; k++) {
      const a = cs[k], c = cs[(k + 1) % cs.length], dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz);
      const g = Math.min(dem(a[0], a[1]), dem(c[0], c[1])) - base;
      b.obox(EARTH, (a[0] + c[0]) / 2, (a[1] + c[1]) / 2, dx / L, dz / L, L + 5, 5, g - 1.2, g + 6.5, EARTH_TOP);
    }
  } else {
    const earth = kind === 'earth', early = kind === 'early', han = kind === 'han' || kind === 'han-ruin';
    buildWalls(b, site, sp, {
      H: earth ? Math.min(sp.H, 4.5) : early ? sp.H * 0.8 : sp.H,
      col: earth ? EARTH : early ? RUBBLE : wallCol,
      walkCol: earth ? EARTH_TOP : early ? RUBBLE_TOP : ruin ? aged(sp.walk, 0.9) : sp.walk,
      merlonCol: early ? RUBBLE : merlonCol,
      parapet: earth || han ? 'none' : early ? 'low' : 'battle',
      both: sp.both,
      ruin,
      earthy: earth || han,
      layered: han,
    });
  }

  // Towers. Some sections' towers are drawn from their building footprints instead.
  const skip: Array<[number, number]> = [];
  const fromFootprints = key === 'jiayuguan' || key === 'juyongguan' || key === 'laolongtou' || key === 'mutianyu';
  if (fromFootprints) for (const [, ring] of d.buildings) { const r = rect(ring); skip.push([r.x, r.z]); }
  const tall = (name: string) => (/大金山楼|望京楼/.test(name) ? 1.25 : 1);
  if (kind !== 'yuan' && kind !== 'fort-earth' && key !== 'yumenguan' && key !== 'han-wall') {
    towersAndBeacons(b, site, sp, kind, skip, tall);
  }
  if (key === 'han-wall' && kind === 'han') {
    // The one beacon mapped near this stretch: a Han beacon of rammed earth.
    for (const [x, z] of d.towers) beacon(b, x, z, 1, 0, 8, dem(x, z) - base - 1, dem(x, z) - base + 7, GRAVEL, REED);
  }
  if (key === 'han-wall' && kind === 'han-ruin') {
    for (const [x, z] of d.towers) beacon(b, x, z, 1, 0, 7, dem(x, z) - base - 1, dem(x, z) - base + 4.5, aged(GRAVEL, 0.93), REED);
  }

  if (key === 'mutianyu' && (kind === 'ming' || kind === 'ruin')) {
    // Zhengguantai: three watchtowers side by side on one platform, the
    // middle one the tallest; and the corner tower (Mu No. 1, 大角楼).
    for (const [nm, ring] of d.buildings) {
      const r = rect(ring), st = site.station(r.x, r.z, 25), g = st ? st.g : dem(r.x, r.z);
      const foot = g - base - 2, walk = g - base + sp.H;
      if (/正关台/.test(nm)) {
        const L = Math.max(r.len, 24), w3 = L / 3;
        for (let k = -1; k <= 1; k++) {
          mingTower(b, r.x + r.ux * k * w3, r.z + r.uz * k * w3, r.ux, r.uz, w3 * 0.94, Math.max(r.wid, 9), foot, walk, k === 0 ? 7.5 : 6, wallCol, kind === 'ruin', 50 + k, 1);
        }
      } else {
        mingTower(b, r.x, r.z, r.ux, r.uz, Math.max(r.len, 9), Math.max(r.wid, 9), foot, walk, sp.tower[2], wallCol, kind === 'ruin', 60, 1);
      }
    }
  }
  if (key === 'jiayuguan') buildJiayuguan(b, site, kind);
  if (key === 'juyongguan') buildJuyongguan(root, b, site, kind);
  if (key === 'laolongtou') buildLaolongtou(b, site, kind);

  // Fallen stone: small heaps at the wall's foot where it is breached (ruins only).
  if (kind === 'ruin') {
    for (const line of d.lines) {
      for (let i = 2; i < line.length - 2; i += 3) {
        const [x, z, g] = line[i];
        if (vnoise(x, z, 40, 2) < 0.83) continue;
        const st = site.station(x, z, 10)!;
        for (const side of [-1, 1]) {
          const px = x - st.uz * side * 5.2, pz = z + st.ux * side * 5.2;
          const gy = dem(px, pz) - base;
          b.obox(DEBRIS, px, pz, st.ux, st.uz, 3 + rnd(i, side) * 2, 1.6, Math.min(gy, g - base) - 0.6, Math.min(gy, g - base) + 0.5 + rnd(i, 4) * 0.5);
        }
      }
    }
  }
  b.flush(root);
}

/** Xiaofangpan, the Jade Gate: a square fort of rammed earth, gates west and north. */
function buildJadeGate(b: Bins, site: Site, kind: GwKind): void {
  const { d, base, dem } = site;
  const fort = d.buildings.find(([nm]) => nm === '玉门关');
  if (!fort) return;
  const ring = fort[1];
  const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length, cz = ring.reduce((s, p) => s + p[1], 0) / ring.length;
  const g = fort[2] - base, H = 9.7, T = 3.6;
  const ruin = kind === 'han-ruin';
  const col = ruin ? aged(EARTH, 0.95) : EARTH;
  // Which sides face west and north: they hold the gates.
  const sides = ring.map((a, k) => {
    const c = ring[(k + 1) % ring.length];
    const mx = (a[0] + c[0]) / 2 - cx, mz = (a[1] + c[1]) / 2 - cz, l = Math.hypot(mx, mz);
    return { a, c, nx: mx / l, nz: mz / l };
  });
  const west = sides.reduce((p, q) => (q.nx < p.nx ? q : p)), north = sides.reduce((p, q) => (q.nz < p.nz ? q : p));
  for (const s of sides) {
    const dx = s.c[0] - s.a[0], dz = s.c[1] - s.a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
    const gate = s === west || s === north;
    // Lay the side as blocks along it, so the ruin's top can wear unevenly.
    const nb = 8;
    for (let k = 0; k < nb; k++) {
      const s0 = (k / nb) * L, s1 = ((k + 1) / nb) * L, sm = (s0 + s1) / 2;
      const px = s.a[0] + ux * sm - s.nx * T / 2, pz = s.a[1] + uz * sm - s.nz * T / 2;
      // Corners overlap the next side by T so the fort closes.
      const len = s1 - s0 + (k === 0 || k === nb - 1 ? 0.01 : 0.01);
      const top = g + H - (ruin ? 0.3 + vnoise(px, pz, 5, 7) * 1.6 + (k === 0 || k === nb - 1 ? 0.8 : 0) : 0);
      const mid = Math.abs(sm - L / 2) < L / nb / 2 + 0.01;
      if (gate && mid) {
        // The gateway: an opening 2.6 m wide and 3.8 m high, the wall above it.
        const gw = 2.6;
        for (const e of [-1, 1]) {
          const ex = px + ux * e * ((s1 - s0) / 4 + gw / 4), ez = pz + uz * e * ((s1 - s0) / 4 + gw / 4);
          b.obox(col, ex, ez, ux, uz, (s1 - s0 - gw) / 2, T, g - 1, top, ruin ? aged(EARTH_TOP, 0.95) : EARTH_TOP);
        }
        b.obox(col, px, pz, ux, uz, gw + 0.02, T, g + 3.8, top, ruin ? aged(EARTH_TOP, 0.95) : EARTH_TOP);
        b.obox(WINDOW, px, pz, ux, uz, gw, T - 0.02, g - 0.05, g + 0.02);
      } else {
        b.obox(col, px, pz, ux, uz, len, T, g - 1, top, ruin ? aged(EARTH_TOP, 0.95) : EARTH_TOP);
      }
    }
    if (!ruin) {
      // A parapet on the outer edge (Han forts had one; its form is not known).
      const ox = s.a[0] + ux * L / 2 - s.nx * 0.3, oz = s.a[1] + uz * L / 2 - s.nz * 0.3;
      b.obox(EARTH_TOP, ox, oz, ux, uz, L, 0.6, g + H - 0.02, g + H + 1.2);
    }
  }
  // The ground inside the fort, a little raised by drifted sand.
  void dem;
}

/** Jiayuguan's gate towers, corner and arrow towers, from their OSM footprints. */
function buildJiayuguan(b: Bins, site: Site, kind: GwKind): void {
  const { d, base, dem } = site;
  for (const [nm, ring, g0] of d.buildings) {
    const r = rect(ring), g = g0 - base;
    if (/^(光化楼|柔远楼|嘉峪关楼)$/.test(nm)) {
      // The three great gate towers: three storeys on the gate (about 17 m above the wall).
      if (kind === 'fort-earth' && nm === '嘉峪关楼') continue; // the outer gate came later
      if (kind === 'fort-earth') { pavilion(b, r.x, r.z, r.ux, r.uz, r.len, r.wid, g + 6.5, 1, 4.5); continue; }
      pavilion(b, r.x, r.z, r.ux, r.uz, r.len, r.wid, g + SPECS.jiayuguan.H, 3, 5.2);
    } else if (/角楼|敌楼|箭楼|闸门/.test(nm) && kind !== 'fort-earth') {
      // Corner, enemy and arrow towers: small one-storey pavilions on the wall.
      pavilion(b, r.x, r.z, r.ux, r.uz, Math.max(r.len, 5), Math.max(r.wid, 4.5), g + SPECS.jiayuguan.H - (nm === '东闸门' ? 3 : 0), 1, 3.8);
    } else if (/文昌阁/.test(nm) && kind !== 'fort-earth') {
      pavilion(b, r.x, r.z, r.ux, r.uz, r.len, r.wid, dem(r.x, r.z) - base, 2, 4.2);
    }
  }
}

/** Juyongguan: the Cloud Platform (1342-45), and the gate towers of the Ming fort. */
function buildJuyongguan(root: THREE.Group, b: Bins, site: Site, kind: GwKind): void {
  const { d, base } = site;
  for (const [nm, ring, g0] of d.buildings) {
    const r = rect(ring), g = g0 - base;
    if (nm === '居庸关云台') {
      root.add(cloudPlatform(r, g, kind === 'yuan'));
    } else if (kind !== 'yuan' && /^(南关城楼|北关城楼)$/.test(nm)) {
      pavilion(b, r.x, r.z, r.ux, r.uz, r.len, r.wid, g + SPECS.juyongguan.H, 2, 4.8);
    } else if (kind !== 'yuan' && /敌楼|角楼|箭楼|闸楼/.test(nm)) {
      const st = site.station(r.x, r.z, 25), gg = (st ? st.g : g0) - base;
      mingTower(b, r.x, r.z, st ? st.ux : r.ux, st ? st.uz : r.uz, Math.max(r.len, 8), Math.max(r.wid, 7), gg - 1.5, gg + SPECS.juyongguan.H, 6, kind === 'ruin' ? aged(SPECS.juyongguan.wall) : SPECS.juyongguan.wall, kind === 'ruin', nm.length * 11, 1);
    } else if (kind !== 'yuan' && /烽火台/.test(nm)) {
      beacon(b, r.x, r.z, r.ux, r.uz, Math.max(r.len, 8), g - 1, g + 9, kind === 'ruin' ? aged(SPECS.juyongguan.wall) : SPECS.juyongguan.wall, SPECS.juyongguan.walk);
    }
  }
}

/** The Cloud Platform: white marble, about 27 x 18 m and 9.5 m tall, an arch through it. */
function cloudPlatform(r: { x: number; z: number; ux: number; uz: number; len: number; wid: number }, g: number, stupas: boolean): THREE.Group {
  const grp = new THREE.Group();
  const W = Math.max(r.len, 26.8), D = Math.max(r.wid, 17.6), H = 9.5;
  // The face across the passage, with its five-sided (half-hexagon) arch, extruded through.
  const sh = new THREE.Shape();
  sh.moveTo(-W / 2, 0); sh.lineTo(W / 2, 0); sh.lineTo(W / 2 - 0.8, H); sh.lineTo(-W / 2 + 0.8, H); sh.closePath();
  const hole = new THREE.Path();
  const aw = 6.3, ah = 4.4;
  hole.moveTo(-aw / 2, 0.05); hole.lineTo(aw / 2, 0.05); hole.lineTo(aw / 2, ah); hole.lineTo(aw / 4, ah + 2.4);
  hole.lineTo(-aw / 4, ah + 2.4); hole.lineTo(-aw / 2, ah); hole.closePath();
  sh.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: D, bevelEnabled: false });
  geo.translate(0, 0, -D / 2);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: MARBLE, roughness: 0.7 }));
  // The face's x runs along the platform's long side; the passage (z) across it.
  mesh.rotation.y = Math.atan2(r.uz, r.ux) * -1;
  mesh.position.set(r.x, g - 0.5, r.z);
  grp.add(mesh);
  // A low marble balustrade round the top.
  const rail = new THREE.Mesh(new THREE.BoxGeometry(W - 1.6, 0.9, D - 0.2), new THREE.MeshStandardMaterial({ color: MARBLE_DK, roughness: 0.8 }));
  rail.rotation.y = mesh.rotation.y;
  rail.position.set(r.x, g - 0.5 + H + 0.45, r.z);
  rail.scale.set(1, 1, 1);
  if (!stupas) grp.add(rail);
  if (stupas) {
    // Three white stupas on top, as the Yuan built it (the "Crossing-Street
    // Tower"). Their exact form is not known: a drum, a dome and a spire.
    const prof = [[0, 0], [3.2, 0], [3.2, 1.2], [2.6, 1.4], [2.9, 3.2], [2.4, 4.6], [1.2, 5.4], [0.7, 5.6], [0.6, 8.2], [0.3, 8.9], [0, 9.2]].map(([a, c]) => new THREE.Vector2(a, c));
    const lg = new THREE.LatheGeometry(prof, 16);
    for (let k = -1; k <= 1; k++) {
      const s = new THREE.Mesh(lg, new THREE.MeshStandardMaterial({ color: '#ece8de', roughness: 0.6, flatShading: true }));
      s.position.set(r.x + r.ux * k * (W / 3), g - 0.5 + H, r.z + r.uz * k * (W / 3));
      grp.add(s);
    }
  }
  return grp;
}

/** Old Dragon's Head: the stone head in the sea, Chenghai Tower, Qi Jiguang's command platform. */
function buildLaolongtou(b: Bins, site: Site, kind: GwKind): void {
  const { d, base } = site;
  const ruin = kind === 'ruin';
  const stone = ruin ? aged(SPECS.laolongtou.wall) : SPECS.laolongtou.wall;
  for (const [nm, ring, g0] of d.buildings) {
    const r = rect(ring), g = Math.max(0, g0) - base;
    if (nm === '老龙头') {
      // The head: a stone platform built out into the sea, as high as the wall.
      const H = SPECS.laolongtou.H - (ruin ? 2.5 : 0);
      const cs: V3[] = [], ts: V3[] = [];
      const pts = ring.length === 4 ? ring : (() => {
        const c = (s: number, t: number): [number, number] => [r.x + r.ux * s * r.len / 2 - r.uz * t * r.wid / 2, r.z + r.uz * s * r.len / 2 + r.ux * t * r.wid / 2];
        return [c(-1, -1), c(1, -1), c(1, 1), c(-1, 1)];
      })();
      for (const [x, z] of pts) { cs.push([x, -base - 1.5, z]); ts.push([x, -base + H, z]); }
      b.prism(stone, cs, ts, ruin ? aged(SPECS.laolongtou.walk) : SPECS.laolongtou.walk);
    } else if (nm === '澄海楼' && !ruin) {
      // Chenghai Tower ("the tower that calms the sea"): two storeys on the wall.
      pavilion(b, r.x, r.z, r.ux, r.uz, r.len, r.wid, g + SPECS.laolongtou.H - 1, 2, 4.6);
    } else if (nm === '戚继光将台') {
      b.obox(stone, r.x, r.z, r.ux, r.uz, r.len, r.wid, g - 1, g + 3, SPECS.laolongtou.walk);
    }
  }
}

/**
 * Build one Great Wall section into `group`, for a build fraction (a dated
 * stage, see SPECS) or the ruin. True metres, north-up, the pin at the origin.
 */
export function buildGreatWallSection(group: THREE.Group, model: string, buildFrac?: number, ruined = false): void {
  const key = GW_SECTION_MODELS[model];
  if (!key) return;
  const kind = gwStageKind(key, buildFrac, ruined);
  const root = new THREE.Group();
  root.name = model;
  buildSection(root, key, kind);
  buildGround(root, gwSite(key), SPECS[key]);
  group.add(root);
  // Every stage builds its own ruin form, so callers skip the generic one.
  group.userData.selfRuined = true;
}

/**
 * One section for the GLOBE: the same builder, on heights sampled from the
 * globe's own terrain (see "draping" above), with no ground of its own. y = 0
 * is `refM` metres in the globe's terrain datum (the model is hung there with
 * an absolute height); x east, z south, from the section's own pin
 * (GW_SECTIONS[key].pin). Returns null when too few heights were sampled.
 */
export function buildGreatWallDraped(group: THREE.Group, key: GwKey, kind: GwKind, heights: ArrayLike<number>): { refM: number } | null {
  const site = gwDrapedSite(key, heights);
  if (!site) return null;
  const root = new THREE.Group();
  root.name = `${key}-draped`;
  buildSection(root, key, kind, site);
  group.add(root);
  return { refM: site.base };
}
