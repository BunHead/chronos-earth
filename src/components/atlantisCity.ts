/**
 * atlantisCity.ts — "Plato's Atlantis, imagined" (the Captain, 15 Oct 2026:
 * "Go nuts computer, show me a vision of Atlantis"; remodelled Dec 2026,
 * when it read from the air as flat blue circles and a ruler line).
 *
 * An ARTISTIC RECONSTRUCTION built from Plato's own numbers in the Critias
 * (113c–117e) — not evidence of anything. The real Richat Structure is a
 * natural eroded dome; this model only ever shows when the visitor switches
 * the vision on in the Richat panel.
 *
 * UNITS: 1 unit = 25 m. Local +Z is the canal axis (monumentFit turns it to
 * CANAL_BEARING, south-west). y = 0 is the water level of the moats and
 * the canal, WATER_M above today's sea.
 *
 * SCALED TO THE RICHAT, NOT TO PLATO (the Captain, 24 Dec 2026). Plato's own
 * city would be 5 km across and is lost in the 40 km Richat. Here the plan is
 * stretched over the real rock: the citadel covers the central dome, the inner
 * land ring the low ring round it, the outer land ring the great inner ridge
 * (crest 6.5 km out), and the water rings lie in the low ground between them.
 * 16 km across. Buildings, trees and ships are drawn far larger than life.
 *
 * What Plato gives, and where it is here (his sizes are in brackets):
 *  - central island 5 stadia across, with a low hill (113c): Poseidon &
 *    Cleito's temple (1 stadium × half a stadium, silver outside, gold
 *    pinnacles), the god in his chariot of six winged horses, Cleito's shrine
 *    in its gold wall, the royal palace, the hot and cold springs (116c–117b)
 *  - rings outward: water 1 st, land 2, water 2, land 3, water 3 (115e–116a)
 *  - red, white and black stone, "varying the colour to please the eye", and
 *    docks hollowed into the quays and roofed with the native rock (116a–b)
 *  - the outer wall clad in brass, the next in tin, the citadel's in
 *    orichalcum "flashing with the red light" (116b–c)
 *  - bridges with towers and gates over the rings, and a way for ships through
 *    the land rings (115d–116a; his was roofed, for a single trireme: ours is an
 *    open ship channel through every ring, with a water gate at each)
 *  - the canal from the sea: 3 plethra (~300 ft) wide, 50 stadia long (115d);
 *    docks full of triremes (117d)
 *  - a racecourse a stadium wide right round the outer land ring (117c)
 *  - gardens, groves and gymnasia on the rings (117b–c); a plain "densely
 *    crowded with habitations" (117e)
 *
 * What is OURS, not Plato's: the size and the ring widths, every height, the
 * stepped terraces, the bends of the canal, the rivers and falls from the north,
 * the way out to the sea, and how the watered plain thins into the real desert.
 *
 * LITE (phones, no GPU): the same plan, terraces and footprint, with far
 * fewer houses, trees and small parts, and no textures.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CANAL_BEARING, CITY_KM, FEEDER_KM, feederAngle, waterwayAngle, waterwayWidth } from '../lib/atlantisVision';
import { GROUND_M } from '../lib/atlantisTerrain';

/** Metres to a model unit. */
export const UNIT_M = 25;
const km = (n: number) => (n * 1000) / UNIT_M;
/** Units per stadium for the BUILDINGS (temple, racecourse), drawn 2.5 × life. */
export const STADIUM = 18.5;
const st = (n: number) => n * STADIUM;

/** Ring radii (inner, outer) in units, fitted to the Richat's own rock (mean
 * ground by distance from the centre, metres: 435 at 0.5 km, 407 at 2, 411 at
 * 3.25, 394 at 4.25, 458 at 6.5, 413 at 8). */
export const ATLANTIS_RINGS = {
  island: [0, km(1.6)],
  water1: [km(1.6), km(2.2)],
  land1: [km(2.2), km(3.5)],
  water2: [km(3.5), km(5.4)],
  land2: [km(5.4), km(7)],
  water3: [km(7), km(CITY_KM)],
} as const;
/** The model's edge, 12 km out: past the Richat's second ridge, where the last
 * of the watered plain has already faded into the desert. */
export const PLAIN_R = km(12);
/** Canal width at the harbour, units. */
export const CANAL_W = km(waterwayWidth(CITY_KM));
/** The moats' water level, metres above today's sea: the real basin floor. */
export const WATER_M = 400;
/** Depth of the model's footing below the water line. The globe seats the
 * footing (Placement.sinkM), so the water stands at WATER_M. */
export const FOUNDATION = 1.6;

/** Heights above the water, in units. The city climbs toward the temple. */
export const LEVELS = {
  quay: 1.6,
  plain: 0.6,
  land2: { terrace: 4.2, top: 6.4 },
  land1: { terrace: 5, top: 8.2 },
  island: { terrace: 5, middle: 8.6, step: 10.8, summit: 13 },
} as const;

/** The workshop's sea slider (0.16 her height … 3.1 lost) as a flood height:
 * the last phase leaves only the temple's gilded finials above the water. */
export function floodHeight(sea: number): number {
  return Math.max(0, (sea - 0.16) * 8.5);
}

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type MatKey = string;
type V3 = [number, number, number];

const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const TAU = Math.PI * 2;

/** Collects geometry per material, merged into one mesh each at the end —
 * a few dozen draw calls for the whole city. */
class Batch {
  private parts = new Map<MatKey, THREE.BufferGeometry[]>();
  constructor(private mats: Record<MatKey, THREE.Material>, private keepUv = new Set<MatKey>()) {}
  add(key: MatKey, g: THREE.BufferGeometry, m?: THREE.Matrix4): void {
    if (!this.mats[key]) throw new Error(`atlantis: no material ${key}`);
    if (m) g.applyMatrix4(m);
    if (!this.keepUv.has(key)) g.deleteAttribute('uv');
    if (!g.index) {
      const n = g.getAttribute('position').count;
      g.setIndex(Array.from({ length: n }, (_, i) => i));
    }
    const list = this.parts.get(key) ?? [];
    list.push(g);
    this.parts.set(key, list);
  }
  box(key: MatKey, w: number, h: number, d: number, x: number, y: number, z: number, rotY = 0): void {
    const g = new THREE.BoxGeometry(w, h, d);
    this.add(key, g, place(x, y + h / 2, z, rotY));
  }
  flush(group: THREE.Group): void {
    for (const [key, list] of this.parts) {
      const merged = mergeGeometries(list, false);
      if (!merged) throw new Error(`atlantis: ${key} did not merge`);
      const mesh = new THREE.Mesh(merged, this.mats[key]);
      mesh.name = `atlantis-${key}`;
      group.add(mesh);
    }
  }
}

function place(x: number, y: number, z: number, rotY = 0): THREE.Matrix4 {
  return new THREE.Matrix4().makeRotationY(rotY).setPosition(x, y, z);
}
/** Local frame at angle a, radius r: +X points outward, +Z along the ring. */
const radial = (a: number, r: number, y = 0) => place(Math.cos(a) * r, y, Math.sin(a) * r, -a);

/** Triangles wound to agree with their normals (materials are double-sided, so
 * a back-to-front face would be lit from the wrong side). */
function soup(pos: number[], nor: number[], idx: number[]): THREE.BufferGeometry {
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3];
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
    const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const d = (uy * vz - uz * vy) * nor[a] + (uz * vx - ux * vz) * nor[a + 1] + (ux * vy - uy * vx) * nor[a + 2];
    if (d < 0) [idx[t + 1], idx[t + 2]] = [idx[t + 2], idx[t + 1]];
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

/** One crisp-edged face of a ring: the line (r0,y0)→(r1,y1) swept round an arc.
 * `up` picks the side: +1 faces outward or upward, −1 inward or downward. */
function sweep(r0: number, y0: number, r1: number, y1: number, seg: number, up: 1 | -1 = 1, a0 = 0, len = TAU): THREE.BufferGeometry {
  const L = Math.hypot(r1 - r0, y1 - y0) || 1;
  let nr = (y1 - y0) / L, ny = -(r1 - r0) / L;
  const flat = Math.abs(ny) > Math.abs(nr);
  if ((flat ? ny : nr) * up < 0) { nr = -nr; ny = -ny; }
  const pos: number[] = [], nor: number[] = [], idx: number[] = [];
  for (let i = 0; i <= seg; i++) {
    const a = a0 + (len * i) / seg, c = Math.cos(a), s = Math.sin(a);
    pos.push(c * r0, y0, s * r0, c * r1, y1, s * r1);
    nor.push(c * nr, ny, s * nr, c * nr, ny, s * nr);
    if (i < seg) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  return soup(pos, nor, idx);
}
const annulus = (rIn: number, rOut: number, y: number, seg: number, a0 = 0, len = TAU) => sweep(rIn, y, rOut, y, seg, 1, a0, len);

function planarUv(g: THREE.BufferGeometry, R: number): THREE.BufferGeometry {
  const p = g.getAttribute('position');
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    uv[i * 2] = p.getX(i) / (2 * R) + 0.5;
    uv[i * 2 + 1] = 1 - (p.getZ(i) / (2 * R) + 0.5);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

/** Triangular-prism gable roof, ridge along local X. */
function gable(w: number, d: number, h: number): THREE.BufferGeometry {
  const x = w / 2, z = d / 2;
  const v = [
    -x, 0, -z, x, 0, -z, x, 0, z, -x, 0, z, // eaves
    -x, h, 0, x, h, 0, // ridge
  ];
  const idx = [0, 4, 5, 0, 5, 1, 3, 2, 5, 3, 5, 4, 0, 3, 4, 1, 5, 2];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setIndex(idx);
  const ng = g.toNonIndexed();
  ng.computeVertexNormals();
  return ng;
}

/** A flat arched opening (dark niche), w wide and h high, facing local +Z. */
function archFace(w: number, h: number, seg = 8): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, h - w / 2);
  s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false);
  s.lineTo(-w / 2, 0);
  return new THREE.ShapeGeometry(s, seg);
}

/** Arc gaps (radians, centred on these angles) for gates and bridges. */
function arcsBetween(gaps: readonly number[], halfGap: number): Array<[number, number]> {
  const sorted = [...gaps].sort((a, b) => a - b);
  const out: Array<[number, number]> = [];
  for (let i = 0; i < sorted.length; i++) {
    const a = sorted[i] + halfGap;
    const b = (i + 1 < sorted.length ? sorted[i + 1] : sorted[0] + TAU) - halfGap;
    if (b > a) out.push([a, b - a]);
  }
  return out;
}

/** The outer harbour's quay: the full circle less the canal's mouth and the
 * northern river's. */
function plainQuay(north: number, mouth: number, nMouth: number): Array<[number, number]> {
  const n = ((north - Math.PI / 2) % TAU + TAU) % TAU;
  return [[Math.PI / 2 + mouth, n - nMouth - mouth], [Math.PI / 2 + n + nMouth, TAU - n - nMouth - mouth]];
}

// ── the land: a watered plain that thins into the real desert ────────────────

function hash2(x: number, y: number): number {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Soft value noise, −1..1, two octaves, `scale` units to a hill. */
function noise(x: number, z: number, scale: number): number {
  const one = (px: number, pz: number) => {
    const ix = Math.floor(px), iz = Math.floor(pz);
    const fx = px - ix, fz = pz - iz;
    const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
    return (hash2(ix, iz) * (1 - u) + hash2(ix + 1, iz) * u) * (1 - v)
      + (hash2(ix, iz + 1) * (1 - u) + hash2(ix + 1, iz + 1) * u) * v;
  };
  return (one(x / scale, z / scale) * 0.68 + one(x / scale * 2.3 + 17, z / scale * 2.3 - 9) * 0.32) * 2 - 1;
}

const CANAL_A = Math.PI / 2;
/** Angle of the waterway's middle at radius r (local x→z convention). */
export const canalAngle = (r: number) => CANAL_A + waterwayAngle((r * UNIT_M) / 1000);
/** Half-width of its open water, units. */
export const canalHalf = (r: number) => Math.max(CANAL_W, km(waterwayWidth((r * UNIT_M) / 1000))) / 2;
/** The due-north river's last reach, into the outer moat. */
const northAngle = (r: number) => CANAL_A + feederAngle((r * UNIT_M) / 1000);
const northHalf = km(FEEDER_KM) / 2;
const turn = (d: number) => Math.atan2(Math.sin(d), Math.cos(d));
/** Distance (units, along the ring) of a point from the nearest water's edge. */
function fromWater(r: number, a: number): number {
  return Math.min(Math.abs(turn(a - canalAngle(r))) * r - canalHalf(r), Math.abs(turn(a - northAngle(r))) * r - northHalf);
}

/** The real ground (SRTM) at radius r, angle a, in units above the water, less
 * the Earth's curve: the model is flat and 24 km across. */
export function realY(r: number, a: number): number {
  const kmOut = (r * UNIT_M) / 1000;
  const row = Math.max(0, Math.min(GROUND_M.length - 1.001, (kmOut - 7.5) / 0.25));
  const col = ((((CANAL_BEARING + ((a - CANAL_A) * 180) / Math.PI) % 360) + 360) % 360) / 5;
  const i = Math.floor(row), j = Math.floor(col), u = row - i, v = col - j, n = GROUND_M[0].length;
  const at = (k: number) => GROUND_M[k][j % n] * (1 - v) + GROUND_M[k][(j + 1) % n] * v;
  return (at(i) * (1 - u) + at(i + 1) * u - WATER_M - (kmOut * kmOut * 1000) / (2 * 6371)) / UNIT_M;
}
/** Ground height of the plain: the city's quay, then the Richat's own relief,
 * dipping to the water along the banks. */
function groundY(r: number, a: number): number {
  const cityR = ATLANTIS_RINGS.water3[1];
  const real = Math.max(-FOUNDATION + 0.2, realY(r, a) + 0.25);
  const out = smooth(cityR + 6, cityR + 40, r);
  const land = LEVELS.plain + (real - LEVELS.plain) * out;
  const s = fromWater(r, a);
  return s < 24 ? waterY(r) + 0.25 + (land - waterY(r) - 0.25) * smooth(0, 24, s) : land;
}
/** The canal's surface: level by the city, easing down to the real basin. */
const waterY = (r: number) => -0.7 * smooth(380, PLAIN_R, r);

const C = (hex: string) => new THREE.Color(hex);
const GROUND = {
  town: C('#d9b88c'), olive: C('#a9a758'), green: C('#7f9f4b'), lush: C('#5f9140'),
  savanna: C('#cdb273'), sand: C('#dcb381'), mud: C('#a98f62'), bed: C('#2f8fa3'),
};
const WATER = { deep: C('#1f7f9c'), shallow: C('#63c2bd') };

interface Vtx { p: V3; c: THREE.Color; alpha: number }
/** A grid of vertices as up to two meshes: solid where opaque, blended where it
 * fades. (Kept apart so the city's own ground still writes depth.) */
function gridMeshes(group: THREE.Group, name: string, rows: Vtx[][], closed: boolean, solid: THREE.Material, fade: THREE.Material, uvR?: number, keepRim = false): void {
  const cols = rows[0].length;
  const verts = rows.flat();
  const nor = verts.map(() => new THREE.Vector3());
  const tris: number[][] = [];
  const A = new THREE.Vector3(), B = new THREE.Vector3(), O = new THREE.Vector3();
  for (let i = 0; i + 1 < rows.length; i++) {
    for (let j = 0; j < (closed ? cols : cols - 1); j++) {
      const j1 = (j + 1) % cols;
      const q = [i * cols + j, i * cols + j1, (i + 1) * cols + j, (i + 1) * cols + j1];
      for (const t of [[q[0], q[1], q[2]], [q[1], q[3], q[2]]]) {
        O.fromArray(verts[t[0]].p);
        A.fromArray(verts[t[1]].p).sub(O);
        B.fromArray(verts[t[2]].p).sub(O);
        A.cross(B);
        if (A.y < 0) { A.negate(); [t[1], t[2]] = [t[2], t[1]]; }
        for (const k of t) nor[k].add(A);
        // Faded-out ground is dropped, except the rim: it is invisible, but it
        // sets the footprint, so every build takes the same true scale.
        if (t.some((k) => verts[k].alpha > 0.004) || (keepRim && i === rows.length - 2)) tris.push(t);
      }
    }
  }
  const isSolid = (t: number[]) => t.every((k) => verts[k].alpha >= 0.999);
  // The fading part laps one triangle over the solid part: the two are packed
  // separately, and a mere shared edge opened hairline cracks along the join.
  // It rides 1.5 m higher, so that lap is never lost to the solid part's depth.
  const seam = new Set(tris.filter((t) => !isSolid(t)).flat());
  for (const [part, mat, keep] of [['', solid, isSolid], ['-fade', fade, (t: number[]) => t.some((k) => seam.has(k))]] as const) {
    const remap = new Map<number, number>();
    const pos: number[] = [], nn: number[] = [], col: number[] = [], uv: number[] = [], idx: number[] = [];
    for (const t of tris) {
      if (!keep(t)) continue;
      for (const k of t) {
        let m = remap.get(k);
        if (m === undefined) {
          m = remap.size;
          remap.set(k, m);
          const v = verts[k], n = nor[k].clone().normalize();
          pos.push(v.p[0], v.p[1] + (part ? 0.15 : 0), v.p[2]);
          nn.push(n.x, n.y, n.z);
          col.push(v.c.r, v.c.g, v.c.b);
          if (part) col.push(v.alpha);
          if (uvR) uv.push(v.p[0] / (2 * uvR) + 0.5, 0.5 - v.p[2] / (2 * uvR));
        }
        idx.push(m);
      }
    }
    if (!idx.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, part ? 4 : 3));
    if (uvR && !part) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    const mesh = new THREE.Mesh(g, mat);
    mesh.name = `atlantis-${name}${part}`;
    group.add(mesh);
  }
}

/** The plain and the two channels carved into it: one grid whose columns follow
 * the banks, so the water's edge is a natural line, never a laid-on strip. */
function buildLand(group: THREE.Group, lite: boolean, mats: Record<MatKey, THREE.Material>, textured: boolean): void {
  const R0 = ATLANTIS_RINGS.water3[1];
  const nr = lite ? 22 : 40;
  const fill = lite ? 20 : 52; // columns between the two channels, each side
  const radii = Array.from({ length: nr + 1 }, (_, i) => R0 + (PLAIN_R - R0) * Math.pow(i / nr, 1.12));
  const banks = [0, 1.4, 5, 12, 22]; // units beyond the waterline
  const land: Vtx[][] = [];
  const canal: Vtx[][] = [], north: Vtx[][] = [];
  for (const r of radii) {
    const h = canalHalf(r), mid = canalAngle(r);
    const across = (half: number) => [half - 1.4, ...banks.map((b) => half + b)].map((s) => s / r);
    const c = across(h), f = across(northHalf);
    const nd = ((turn(northAngle(r) - mid) % TAU) + TAU) % TAU; // the feeder, clockwise of the canal
    const between = (d0: number, d1: number) => Array.from({ length: fill - 1 }, (_, k) => d0 + ((d1 - d0) * (k + 1)) / fill);
    const last = c[c.length - 1], lastF = f[f.length - 1];
    const angles = [
      0, ...c, ...between(last, nd - lastF),
      ...[...f].reverse().map((d) => nd - d), nd, ...f.map((d) => nd + d),
      ...between(nd + lastF, TAU - last), ...[...c].reverse().map((d) => TAU - d),
    ];
    land.push(angles.map((d) => {
      const a = mid + d;
      const s = fromWater(r, a);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const n = noise(x, z, 70), n2 = noise(x + 900, z - 400, 26);
      const inWater = s < -0.7;
      const y = inWater ? waterY(r) - 0.9 : s < 0.7 ? waterY(r) : groundY(r, a);
      // How watered the land is: by the city, and along the banks. The bare
      // rock of the second ridge stays bare.
      const byCity = 1 - smooth(R0 + 18, R0 + 92 + n * 44, r);
      const byWater = 1 - smooth(4, 34 + n2 * 14, s);
      const rock = smooth(0.7, 2, realY(r, a) + n2 * 0.4) * smooth(R0 + 14, R0 + 40, r);
      const wet = Math.max(byCity * (1 - rock * 0.9), byWater * 0.95 * (1 - rock * 0.5));
      const col = GROUND.sand.clone().lerp(GROUND.savanna, Math.min(1, wet * 1.6 + 0.15));
      col.lerp(n2 > 0 ? GROUND.olive : GROUND.green, smooth(0.25, 0.8, wet + n2 * 0.22) * 0.85);
      col.lerp(GROUND.town, (1 - smooth(R0 + 8, R0 + 46 + n * 24, r)) * 0.7);
      col.lerp(GROUND.lush, (1 - smooth(2, 20 + n2 * 8, s)) * smooth(R0 + 12, R0 + 50, r) * 0.7);
      if (s < 2) col.lerp(GROUND.mud, 0.6);
      if (inWater) col.copy(GROUND.bed);
      // Only watered ground is painted: where it dries out, the real desert shows.
      let alpha = smooth(0.02, 0.42, wet);
      alpha *= 1 - smooth(R0 + 70, PLAIN_R - 6, r);
      if (r >= PLAIN_R - 0.01) alpha = 0;
      return { p: [x, y, z], c: col, alpha };
    }));
    const strip = (half: number, at: number) => [-1, -0.82, -0.5, 0, 0.5, 0.82, 1].map((u): Vtx => {
      const a = at + (u * (half + 0.5)) / r;
      return {
        p: [Math.cos(a) * r, waterY(r), Math.sin(a) * r],
        c: WATER.deep.clone().lerp(WATER.shallow, Math.pow(Math.abs(u), 2.2) * 0.4),
        // The ribbon draped on the terrain lies under all of it and takes over.
        alpha: r >= PLAIN_R - 0.01 ? 0 : 1 - smooth(R0 + 70, PLAIN_R - 6, r),
      };
    });
    canal.push(strip(h, mid));
    north.push(strip(northHalf, northAngle(r)));
  }
  gridMeshes(group, 'land', land, true, mats.land, mats.landFade, textured ? PLAIN_R : undefined, true);
  gridMeshes(group, 'canal', canal, false, mats.water, mats.waterFade);
  gridMeshes(group, 'north', north, false, mats.water, mats.waterFade);

  // The harbour rings: pale shallows by the quays, deep water between.
  const seg = lite ? 72 : 144;
  const { water1, water2, water3 } = ATLANTIS_RINGS;
  for (const [i, [r0, r1]] of [water1, water2, water3].entries()) {
    const rows = [0, 0.07, 0.25, 0.75, 0.93, 1].map((t) => {
      const c = WATER.deep.clone().lerp(WATER.shallow, Math.pow(Math.abs(t * 2 - 1), 4) * 0.6);
      const r = r0 - 0.3 + (r1 - r0 + 0.6) * t;
      return Array.from({ length: seg }, (_, j): Vtx => {
        const a = (j / seg) * TAU;
        return { p: [Math.cos(a) * r, 0, Math.sin(a) * r], c, alpha: 1 };
      });
    });
    gridMeshes(group, `harbour${i + 1}`, rows, true, mats.water, mats.waterFade);
  }
}

function makeMaterials(landTex?: THREE.Texture, cityTex?: THREE.Texture): Record<MatKey, THREE.Material> {
  const std = (color: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, side: THREE.DoubleSide, ...o });
  return {
    land: std('#ffffff', { map: landTex ?? null, vertexColors: true, roughness: 0.95, emissive: '#574b31' }),
    landFade: std('#ffffff', { vertexColors: true, roughness: 0.95, emissive: '#574b31', transparent: true, depthWrite: false }),
    water: std('#ffffff', { vertexColors: true, roughness: 0.12, metalness: 0.05, emissive: '#06303a' }),
    waterFade: std('#ffffff', { vertexColors: true, roughness: 0.12, metalness: 0.05, emissive: '#06303a', transparent: true, depthWrite: false }),
    garden: cityTex ? std('#ffffff', { map: cityTex, roughness: 0.9 }) : std('#7fa652', { roughness: 0.9 }),
    white: std('#f7f2e6', { roughness: 0.55, emissive: '#2b2720' }),
    red: std('#b4503f', { roughness: 0.75, emissive: '#1c0a07' }),
    black: std('#3a3634', { roughness: 0.7 }),
    paving: std('#eadfc8', { roughness: 0.7, emissive: '#1e1b16' }),
    sand: std('#e2c38b', { roughness: 0.95 }),
    earth: std('#c9a777', { roughness: 0.95 }),
    brass: std('#dcae55', { metalness: 0.5, roughness: 0.28, emissive: '#4a3205' }),
    tin: std('#e6ecf0', { metalness: 0.45, roughness: 0.22, emissive: '#2a3238' }),
    orichalcum: std('#e8843f', { metalness: 0.55, roughness: 0.22, emissive: '#d9420e', emissiveIntensity: 0.32 }),
    gold: std('#f5c64f', { metalness: 0.5, roughness: 0.22, emissive: '#7a4f00', emissiveIntensity: 0.6 }),
    silver: std('#f4f6f9', { metalness: 0.3, roughness: 0.18, emissive: '#3a4250' }),
    roof: std('#c4643c', { roughness: 0.7 }),
    roofDark: std('#8f4831', { roughness: 0.75 }),
    wood: std('#7a5233', { roughness: 0.8 }),
    sail: std('#f6eedb', { roughness: 0.85, emissive: '#2a261c' }),
    tree: std('#40763a', { roughness: 0.9 }),
    olive: std('#7f9d57', { roughness: 0.9 }),
    hot: std('#62c4b6', { roughness: 0.1, emissive: '#0d3a33' }),
    cold: std('#3c97cf', { roughness: 0.1 }),
    portal: std('#1c1714', { roughness: 1 }),
  };
}

// ── textures (plan-view paintings, full only) ────────────────────────────────

/** Farm lots and orchards as light and shade over the plain's own colours,
 * fading to plain white (no change) before the desert. */
function paintPlain(size = 1024): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const rand = rng(1175);
  const S = size / 2;
  const px = (u: number) => (u / PLAIN_R) * S;
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, size, size);
  const R0 = ATLANTIS_RINGS.water3[1];
  // Lots cut by ditches (118c–e), laid round the city and broken by gaps so
  // they never read as a board.
  const tones = ['#e6e3b4', '#f3e7bd', '#cfdca6', '#fff6d6', '#dcd39c', '#c3d29b'];
  g.translate(S, S);
  for (let r = R0 + 12; r < R0 + 120; r += 9) {
    const n = Math.round((TAU * r) / 22);
    for (let k = 0; k < n; k++) {
      if (rand() < 0.3 + 0.6 * smooth(R0 + 40, R0 + 110, r)) continue;
      const a = ((k + (Math.round((r - R0) / 9) % 2) * 0.5) / n) * TAU;
      g.globalAlpha = 0.75 * (1 - smooth(R0 + 50, R0 + 120, r));
      g.fillStyle = tones[Math.floor(rand() * tones.length)];
      g.beginPath();
      g.arc(0, 0, px(r + 8.1), a, a + (TAU / n) * 0.95);
      g.arc(0, 0, px(r), a + (TAU / n) * 0.95, a, true);
      g.fill();
    }
  }
  for (let i = 0; i < 900; i++) {
    const a = rand() * TAU, r = R0 + 10 + rand() * 110;
    g.globalAlpha = 0.5 * (1 - smooth(R0 + 50, R0 + 118, r));
    g.fillStyle = '#86a565';
    g.beginPath();
    g.arc(px(Math.cos(a) * r), px(Math.sin(a) * r), 1 + rand() * 2.6, 0, TAU);
    g.fill();
  }
  return c;
}

/** Garden beds, walks and flower borders for the terraces. */
function paintCity(size = 1024): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const S = size / 2;
  const k = S / ATLANTIS_RINGS.land2[1];
  const rand = rng(116);
  g.translate(S, S);
  g.lineWidth = 1.7 * k;
  for (let r = ATLANTIS_RINGS.land2[1] + 60; r > 0; r -= 1.6) {
    g.strokeStyle = ['#87b25a', '#79a54e', '#94b965', '#6f9c48'][Math.round(r / 1.6) % 4];
    g.beginPath(); g.arc(0, 0, r * k, 0, TAU); g.stroke();
  }
  g.strokeStyle = '#eadfc4';
  g.lineWidth = 1.2;
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * TAU;
    g.beginPath();
    g.moveTo(Math.cos(a) * ATLANTIS_RINGS.water1[1] * k, Math.sin(a) * ATLANTIS_RINGS.water1[1] * k);
    g.lineTo(Math.cos(a) * ATLANTIS_RINGS.land2[1] * k, Math.sin(a) * ATLANTIS_RINGS.land2[1] * k);
    g.stroke();
  }
  const flowers = ['#e2be55', '#cc654d', '#f3ead2', '#a4c36c', '#4f7f3c'];
  for (let i = 0; i < 6000; i++) {
    const a = rand() * TAU, r = rand() * S;
    g.fillStyle = flowers[Math.floor(rand() * flowers.length)];
    g.fillRect(Math.cos(a) * r, Math.sin(a) * r, 1.5, 1.5);
  }
  return c;
}

function canvasTex(c: HTMLCanvasElement | null): THREE.Texture | undefined {
  if (!c) return undefined;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.userData.mimeType = 'image/jpeg';
  t.anisotropy = 4;
  return t;
}

// ── the builders ─────────────────────────────────────────────────────────────

export interface AtlantisOptions {
  lite?: boolean;
  /** Workshop / panel viewer only: a flood plane at this height (units). */
  floodY?: number;
}

/** Build Plato's Atlantis into `group`. Returns the ground colour. */
export function buildAtlantis(group: THREE.Group, opts: AtlantisOptions = {}): string {
  const lite = !!opts.lite;
  const landTex = canvasTex(lite ? null : paintPlain());
  const mats = makeMaterials(landTex, canvasTex(lite ? null : paintCity()));
  const B = new Batch(mats, new Set(['garden']));
  const rand = rng(9600);
  const SEG = lite ? 72 : 168;
  const R = ATLANTIS_RINGS;
  const cityR = R.water3[1];
  const L = LEVELS;
  // Bridges and gates on the four axes; the canal comes in along +Z.
  const AXES = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2] as const;
  // THE SHIP CHANNEL: open water straight from the canal through every land ring
  // into a harbour cut in the citadel's own terrace.
  const HW = CANAL_W / 2, DOCK_HW = 15, DOCK = [34, 50] as const;
  /** Half-width of the channel where it crosses radius r (0: not cut). */
  const cutHalf = (r: number) => (r < DOCK[0] - 0.01 ? 0 : r < DOCK[1] - 0.01 ? DOCK_HW : HW);
  /** Distance (units) of an angle from the nearest road or channel at radius r. */
  const offAxis = (a: number, r: number) => {
    const q = Math.PI / 2, k = Math.round(a / q);
    const d = Math.abs(a - k * q) * r;
    return ((k % 4) + 4) % 4 === 1 && r > DOCK[0] - 4 ? d - cutHalf(Math.max(r, DOCK[0])) + 1 : d;
  };
  /** A ring face with the ship channel cut clean through it, straight-sided. */
  const ringFace = (r0: number, y0: number, r1: number, y1: number, face: 1 | -1 = 1): THREE.BufferGeometry => {
    const half = cutHalf((r0 + r1) / 2);
    if (!half) return sweep(r0, y0, r1, y1, SEG, face);
    const pos: number[] = [], nor: number[] = [], idx: number[] = [];
    const flat = Math.abs(r1 - r0) > Math.abs(y1 - y0);
    for (let i = 0; i <= SEG; i++) {
      for (const [r, y] of [[r0, y0], [r1, y1]]) {
        const g = Math.asin(half / r);
        const a = CANAL_A + g + ((TAU - 2 * g) * i) / SEG;
        pos.push(Math.cos(a) * r, y, Math.sin(a) * r);
        nor.push(flat ? 0 : Math.cos(a) * face, flat ? 1 : 0, flat ? 0 : Math.sin(a) * face);
      }
      if (i < SEG) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    return soup(pos, nor, idx);
  };
  const ringFloor = (r0: number, r1: number, y: number) => ringFace(r0, y, r1, y);
  const at = (a: number, r: number): [number, number] => [Math.cos(a) * r, Math.sin(a) * r];

  // 1. THE LAND, the canal carved through it, and the harbour water.
  buildLand(group, lite, mats, !!landTex);

  // 2. THE STEPPED RINGS. Every wall is coursed in Plato's red, white and black
  //    stone (116a–b), with buttresses of alternating colour and, in the quays,
  //    the arched mouths of docks hollowed from the rock.
  const COURSES: Record<string, Array<[MatKey, number]>> = {
    quay: [['black', 0.38], ['white', 0.34], ['red', 0.28]],
    red: [['black', 0.2], ['red', 0.45], ['white', 0.35]],
    white: [['red', 0.22], ['white', 0.5], ['black', 0.28]],
  };
  /** A coursed wall at r facing out (+1) or in (−1), with a pale coping. */
  const stoneWall = (r: number, y0: number, y1: number, face: 1 | -1, courses: keyof typeof COURSES, pitch: number, arches = false) => {
    let y = y0;
    for (const [mat, share] of COURSES[courses]) {
      const y2 = y + (y1 - y0) * share;
      B.add(mat, ringFace(r, y, r, y2, face));
      y = y2;
    }
    B.add('paving', ringFace(r + face * 0.35, y1 - 0.28, r + face * 0.35, y1 + 0.06, face));
    B.add('paving', ringFloor(Math.min(r + face * 0.35, r - face * 0.9), Math.max(r + face * 0.35, r - face * 0.9), y1 + 0.06));
    const base = Math.max(y0, 0);
    const n = Math.round((TAU * r) / (lite ? pitch * 2.4 : pitch));
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * TAU;
      if (offAxis(a, r) < 4.6) continue;
      B.add(i % 3 === 0 ? 'red' : i % 3 === 1 ? 'white' : 'black', new THREE.BoxGeometry(0.8, y1 - base - 0.25, 1), radial(a, r + face * 0.2, (y1 + base - 0.25) / 2));
      if (!arches || (lite && i % 2)) continue;
      const b = a + Math.PI / n;
      if (offAxis(b, r) < 5) continue;
      const w = Math.min(pitch * 0.5, (y1 - base) * 0.95);
      const g = archFace(w, y1 - base - 0.4, lite ? 5 : 8);
      B.add('portal', g, radial(b, r + face * 0.09, base + 0.02).multiply(new THREE.Matrix4().makeRotationY((face * Math.PI) / 2)));
    }
  };
  const floor = (mat: MatKey, r0: number, r1: number, y: number) => {
    // Split where the channel changes width, so its sides stay straight.
    const at = [r0, ...DOCK.filter((d) => d > r0 && d < r1), r1];
    for (let i = 0; i + 1 < at.length; i++) {
      const g = ringFloor(at[i], at[i + 1], y);
      B.add(mat, mat === 'garden' ? planarUv(g, R.land2[1]) : g);
    }
  };
  const SUNK = -FOUNDATION; // the inmost quay goes to the footing: the model's lowest point
  const D = -0.8;

  // Outer land ring: quay, garden terrace, racecourse plateau, and down again.
  const [a0, a1] = R.land2;
  stoneWall(a1, D, L.quay, 1, 'quay', 5, true);
  floor('paving', a1 - 6, a1, L.quay);
  stoneWall(a1 - 6, L.quay, L.land2.terrace, 1, 'red', 5.4, true);
  floor('garden', a1 - 14, a1 - 6, L.land2.terrace);
  stoneWall(a1 - 14, L.land2.terrace, L.land2.top, 1, 'white', 6);
  floor('garden', a0 + 14, a1 - 14, L.land2.top);
  stoneWall(a0 + 14, L.land2.terrace, L.land2.top, -1, 'white', 6);
  floor('garden', a0 + 6, a0 + 14, L.land2.terrace);
  stoneWall(a0 + 6, L.quay, L.land2.terrace, -1, 'red', 5.4, true);
  floor('paving', a0, a0 + 6, L.quay);
  stoneWall(a0, D, L.quay, -1, 'quay', 5, true);
  // Inner land ring, a step higher.
  const [b0, b1] = R.land1;
  stoneWall(b1, D, L.quay, 1, 'quay', 4.6, true);
  floor('paving', b1 - 4, b1, L.quay);
  stoneWall(b1 - 4, L.quay, L.land1.terrace, 1, 'white', 5, true);
  floor('garden', b1 - 10, b1 - 4, L.land1.terrace);
  stoneWall(b1 - 10, L.land1.terrace, L.land1.top, 1, 'red', 5.4);
  floor('garden', b0 + 10, b1 - 10, L.land1.top);
  stoneWall(b0 + 10, L.land1.terrace, L.land1.top, -1, 'red', 5.4);
  floor('garden', b0 + 4, b0 + 10, L.land1.terrace);
  stoneWall(b0 + 4, L.quay, L.land1.terrace, -1, 'white', 5, true);
  floor('paving', b0, b0 + 4, L.quay);
  stoneWall(b0, D, L.quay, -1, 'quay', 4.6, true);
  // The citadel: four steps up to the temple's hill.
  const c1 = R.island[1];
  stoneWall(c1, SUNK, L.quay, 1, 'quay', 4.2, true);
  floor('paving', c1 - 3.6, c1, L.quay);
  stoneWall(c1 - 3.6, L.quay, L.island.terrace, 1, 'red', 4.6, true);
  floor('paving', c1 - 8.8, c1 - 3.6, L.island.terrace);
  stoneWall(c1 - 8.8, L.island.terrace, L.island.middle, 1, 'white', 4.6);
  floor('garden', 22.5, c1 - 8.8, L.island.middle);
  stoneWall(22.5, L.island.middle, L.island.step, 1, 'red', 4);
  floor('paving', 20, 22.5, L.island.step);
  stoneWall(20, L.island.step, L.island.summit, 1, 'white', 4);
  floor('paving', 0, 20, L.island.summit);
  // The plain's own quay round the outer harbour, open where the canal enters.
  const mouth = (CANAL_W / 2 + 0.4) / cityR;
  const nMouth = (northHalf + 0.4) / cityR;
  for (const [s0, len] of plainQuay(northAngle(cityR), mouth, nMouth)) {
    const seg = lite ? 90 : 200;
    B.add('black', sweep(cityR, D, cityR, 0.25, seg, -1, s0, len));
    B.add('white', sweep(cityR, 0.25, cityR, 0.6, seg, -1, s0, len));
    B.add('red', sweep(cityR, 0.6, cityR, 1, seg, -1, s0, len));
    B.add('paving', sweep(cityR, 1, cityR + 5, 1, seg, 1, s0, len));
    B.add('paving', sweep(cityR + 5, 0.3, cityR + 5, 1, seg, 1, s0, len));
  }

  // The racecourse — a stadium wide, right round the outer land ring (117c),
  // with stepped seating either side and a spine of columns and obelisks.
  const mid2 = (a0 + a1) / 2;
  const top2 = L.land2.top;
  B.add('sand', ringFloor(mid2 - st(0.5), mid2 + st(0.5), top2 + 0.06));
  for (const s of [-1, 1] as const) {
    const e = mid2 + s * st(0.5);
    for (let k = 0; k < 2; k++) {
      const near = e + s * (0.4 + k * 1.2), far = e + s * (0.4 + (k + 1) * 1.2), h = top2 + 0.6 * (k + 1);
      B.add(k ? 'red' : 'white', ringFace(near, top2, near, h, s === 1 ? -1 : 1));
      B.add('white', ringFloor(Math.min(near, far), Math.max(near, far), h));
      if (k) B.add('red', ringFace(far, top2, far, h, s));
    }
  }
  B.add('white', ringFace(mid2 - 0.5, top2, mid2 - 0.5, top2 + 0.6, -1));
  B.add('white', ringFace(mid2 + 0.5, top2, mid2 + 0.5, top2 + 0.6, 1));
  B.add('paving', ringFloor(mid2 - 0.5, mid2 + 0.5, top2 + 0.6));
  for (let i = 0, n = lite ? 24 : 72; i < n; i++) {
    const a = ((i + 0.5) / n) * TAU;
    if (offAxis(a, mid2) < 2) continue;
    const [x, z] = at(a, mid2);
    if (i % 6 === 0) {
      B.add('gold', new THREE.ConeGeometry(0.5, 3.6, 4), place(x, top2 + 2.4, z, -a));
    } else B.add('white', new THREE.CylinderGeometry(0.22, 0.26, 1.5, 6), place(x, top2 + 1.35, z));
  }

  // 3. THE METAL-CLAD WALLS (116b–c), battlemented, towered, gated at the bridges.
  const gateHalf = 3.4;
  const wall = (r: number, y: number, mat: MatKey, h: number, towers: number) => {
    const t = 0.7;
    // The channel's own gap is wider than a road's.
    for (const [g0, l0] of arcsBetween(AXES, gateHalf / r)) {
      const more = (HW - gateHalf + 0.4) / r;
      const before = Math.abs(turn(g0 + l0 + gateHalf / r - CANAL_A)) < 0.01, after = Math.abs(turn(g0 - gateHalf / r - CANAL_A)) < 0.01;
      const s0 = after ? g0 + more : g0, len = l0 - (before || after ? more : 0);
      const seg = Math.max(8, Math.round(SEG / 4));
      for (const [face, rr] of [[1, r + t], [-1, r - t]] as const) {
        B.add('black', sweep(rr + face * 0.12, y, rr + face * 0.12, y + h * 0.22, seg, face, s0, len));
        B.add(mat, sweep(rr, y + h * 0.2, rr, y + h, seg, face, s0, len));
      }
      B.add('paving', annulus(r - t, r + t, y + h, seg, s0, len));
      if (!lite) {
        const n = Math.floor((len * r) / 2.6);
        for (let i = 0; i < n; i++) {
          const a = s0 + ((i + 0.5) / n) * len;
          B.add(mat, new THREE.BoxGeometry(0.45, 0.6, 1.3), radial(a, r + t - 0.1, y + h + 0.3));
        }
      }
    }
    const tower = (a: number, rad: number, th: number, cap: MatKey) => {
      const [x, z] = at(a, r);
      B.add('black', new THREE.CylinderGeometry(rad * 1.12, rad * 1.18, th * 0.2, 10), place(x, y + th * 0.1, z));
      B.add('white', new THREE.CylinderGeometry(rad, rad * 1.08, th * 0.5, 10), place(x, y + th * 0.45, z));
      B.add(mat, new THREE.CylinderGeometry(rad * 1.14, rad * 1.02, th * 0.3, 10), place(x, y + th * 0.85, z));
      B.add(cap, new THREE.ConeGeometry(rad * 1.3, rad * 1.15, 10), place(x, y + th + rad * 0.55, z));
    };
    const per = Math.ceil(towers / 4);
    for (const ax of AXES) {
      for (let i = 1; i < per; i++) tower(ax + (i / per) * (Math.PI / 2), 1.5, h + 1.8, 'roof');
      if (ax === CANAL_A) continue; // a water gate stands there instead
      // Gatehouses: twin towers and a lintel arch over the road.
      for (const s of [-1, 1]) tower(ax + (s * (gateHalf + 1)) / r, 1.9, h + 3.4, mat);
      const [x, z] = at(ax, r);
      B.add('white', gateArch(gateHalf * 2 + 1, h + 2.2, 4.4, h + 0.9, 1.6), place(x, y, z, -ax + Math.PI / 2));
      B.add(mat, new THREE.BoxGeometry(2, 0.5, gateHalf * 2 + 1.2), radial(ax, r, y + h + 2.45));
    }
  };
  wall(a1 - 7.4, L.land2.terrace, 'brass', 2.7, lite ? 16 : 40);
  wall(b1 - 5.4, L.land1.terrace, 'tin', 2.7, lite ? 12 : 28);
  wall(c1 - 5, L.island.terrace, 'orichalcum', 2.8, lite ? 8 : 20);

  // 4. ARCHED BRIDGES with towers over the water rings (115d–116a).
  const bridge = (a: number, r0: number, y0: number, r1: number, y1: number, w0: number, w1: number, n: number) => {
    const W = 4.6;
    const yAt = (r: number) => y0 + ((y1 - y0) * (r - r0)) / (r1 - r0);
    const pitch = (w1 - w0) / n;
    const half = pitch * 0.4;
    const foot = -0.8, spring = 0.35;
    const s = new THREE.Shape();
    s.moveTo(r0, foot);
    for (let i = 0; i < n; i++) {
      const m = w0 + (i + 0.5) * pitch;
      const rise = Math.min(half * 1.05, yAt(m) - spring - 0.75);
      s.lineTo(m - half, foot);
      s.lineTo(m - half, spring);
      s.absellipse(m, spring, half, rise, Math.PI, 0, true, 0);
      s.lineTo(m + half, foot);
      // Red voussoirs round each arch, standing proud of the spandrel.
      const v = new THREE.Shape();
      v.absellipse(m, spring, half + 0.5, rise + 0.5, Math.PI, 0, true, 0);
      v.lineTo(m + half, spring);
      v.absellipse(m, spring, half, rise, 0, Math.PI, false, 0);
      v.lineTo(m - half - 0.5, spring);
      B.add('red', new THREE.ExtrudeGeometry(v, { depth: W + 0.4, bevelEnabled: false, curveSegments: lite ? 6 : 10 }), radial(a, 0).multiply(new THREE.Matrix4().makeTranslation(0, 0, -W / 2 - 0.2)));
      // Dark cutwaters at the foot of each pier.
      if (i) B.add('black', new THREE.CylinderGeometry(pitch * 0.13, pitch * 0.15, 1.3, 8), radial(a, w0 + i * pitch, 0.1).multiply(new THREE.Matrix4().makeTranslation(0, 0, W / 2 + 0.2)));
      if (i) B.add('black', new THREE.CylinderGeometry(pitch * 0.13, pitch * 0.15, 1.3, 8), radial(a, w0 + i * pitch, 0.1).multiply(new THREE.Matrix4().makeTranslation(0, 0, -W / 2 - 0.2)));
    }
    s.lineTo(r1, foot);
    s.lineTo(r1, y1);
    s.lineTo(r0, y0);
    B.add('white', new THREE.ExtrudeGeometry(s, { depth: W, bevelEnabled: false, curveSegments: lite ? 6 : 10 }), radial(a, 0).multiply(new THREE.Matrix4().makeTranslation(0, 0, -W / 2)));
    // Deck, black string course and parapets.
    const len = Math.hypot(r1 - r0, y1 - y0);
    const tilt = new THREE.Matrix4().makeRotationZ(Math.atan2(y1 - y0, r1 - r0));
    const along = (mat: MatKey, h: number, d: number, dy: number, dz: number) =>
      B.add(mat, new THREE.BoxGeometry(len, h, d), radial(a, (r0 + r1) / 2, (y0 + y1) / 2).multiply(tilt).multiply(new THREE.Matrix4().makeTranslation(0, dy, dz)));
    along('paving', 0.16, W - 0.6, 0.08, 0);
    for (const sd of [-1, 1]) {
      along('black', 0.22, 0.5, -0.12, (sd * W) / 2);
      along('white', 0.7, 0.36, 0.34, sd * (W / 2 - 0.12));
      // Towers at both ends of the water (115e).
      for (const r of [w0 - 1.4, w1 + 1.4]) {
        const m = radial(a, r).multiply(new THREE.Matrix4().makeTranslation(0, 0, sd * (W / 2 + 1)));
        const p = new THREE.Vector3().setFromMatrixPosition(m);
        const y = yAt(r);
        B.add('red', new THREE.CylinderGeometry(1.05, 1.2, y, 10), place(p.x, y / 2, p.z));
        B.add('white', new THREE.CylinderGeometry(0.95, 1.05, 3.4, 10), place(p.x, y + 1.7, p.z));
        B.add('black', new THREE.CylinderGeometry(1.15, 1.15, 0.4, 10), place(p.x, y + 3.6, p.z));
        B.add('orichalcum', new THREE.ConeGeometry(1.25, 1.5, 10), place(p.x, y + 4.5, p.z));
      }
    }
  };
  /** A broad flight of steps from (r0,y0) up to (r1,y1). */
  const stairs = (a: number, r0: number, y0: number, r1: number, y1: number, w: number) => {
    const n = lite ? 4 : 7;
    for (let i = 0; i < n; i++) {
      const rA = r0 + ((r1 - r0) * i) / n, h = ((y1 - y0) * (i + 1)) / n;
      B.add(i % 2 ? 'white' : 'paving', new THREE.BoxGeometry(Math.abs(r1 - rA), (y1 - y0) / n, w), radial(a, (rA + r1) / 2, y0 + h - (y1 - y0) / n / 2 + 0.02));
    }
    for (const s of [-1, 1]) {
      B.add('red', new THREE.BoxGeometry(Math.abs(r1 - r0), 0.7, 0.5), radial(a, (r0 + r1) / 2, (y0 + y1) / 2 + 0.35)
        .multiply(new THREE.Matrix4().makeTranslation(0, 0, s * (w / 2 + 0.2)))
        .multiply(new THREE.Matrix4().makeRotationZ(Math.atan2(y1 - y0, r1 - r0))));
    }
  };
  const roadDeck = (a: number, r0: number, r1: number, y: number) =>
    B.add('paving', new THREE.BoxGeometry(r1 - r0, 0.14, 4), radial(a, (r0 + r1) / 2, y + 0.07));
  // The way up from the citadel harbour to the temple.
  stairs(CANAL_A, 26, L.island.middle, 20, L.island.summit, 11);
  for (const a of AXES) {
    if (a === CANAL_A) continue; // ships only: the channel stays open
    bridge(a, c1 - 3.8, L.island.terrace, b0 + 4.2, L.land1.terrace, R.water1[0], R.water1[1], 2);
    bridge(a, b1 - 4.2, L.land1.terrace, a0 + 6.2, L.land2.terrace, R.water2[0], R.water2[1], 9);
    {
      bridge(a, a1 - 6.2, L.land2.terrace, cityR + 6, L.land2.terrace, R.water3[0], R.water3[1], 5);
      const len = Math.hypot(20, L.land2.terrace - L.plain);
      B.add('paving', new THREE.BoxGeometry(len, 0.5, 4.2), radial(a, cityR + 15.8, (L.land2.terrace + L.plain) / 2 - 0.2)
        .multiply(new THREE.Matrix4().makeRotationZ(-Math.atan2(L.land2.terrace - L.plain, 20))));
      B.add('red', new THREE.BoxGeometry(7, 2, 4), radial(a, cityR + 8.5, 1.6));
    }
    // The way through: over the outer ring, the inner ring, and up the citadel.
    roadDeck(a, a1 - 11, a1 - 6, L.land2.terrace);
    stairs(a, a1 - 11, L.land2.terrace, a1 - 14, top2, 5);
    stairs(a, a0 + 11, L.land2.terrace, a0 + 14, top2, 5);
    roadDeck(a, a0 + 6, a0 + 11, L.land2.terrace);
    stairs(a, b1 - 7, L.land1.terrace, b1 - 10, L.land1.top, 5);
    stairs(a, b0 + 7, L.land1.terrace, b0 + 10, L.land1.top, 5);
    roadDeck(a, b0 + 10, b1 - 10, L.land1.top);
    stairs(a, c1 - 5.8, L.island.terrace, c1 - 8.8, L.island.middle, 4.6);
    roadDeck(a, 26, c1 - 8.8, L.island.middle);
    stairs(a, 26, L.island.middle, 20, L.island.summit, 5);
  }
  // THE SHIP CHANNEL's walls, water and gates (after 115d–e). `reach` is each
  // stretch of bank: from, to, the height of the ground behind it.
  {
    const side = (hw: number, rA: number, rB: number, topY: number) => {
      const zA = Math.sqrt(rA * rA - hw * hw), zB = Math.sqrt(rB * rB - hw * hw), len = zB - zA, mid = (zA + zB) / 2;
      for (const sd of [-1, 1]) {
        let y = -0.8;
        for (const [mat, share] of COURSES.quay) {
          const h = (topY + 0.8) * share;
          B.box(mat, 0.5, h, len, sd * (hw + 0.2), y, mid);
          y += h;
        }
        B.box('paving', 1.3, 0.2, len + 0.3, sd * (hw + 0.45), topY, mid);
      }
    };
    const steps = (r0: number, r1: number, l: { terrace: number; top: number }, quay: number, rim: number): Array<[number, number, number]> => [
      [r0, r0 + quay, L.quay], [r0 + quay, r0 + rim, l.terrace], [r0 + rim, r1 - rim, l.top], [r1 - rim, r1 - quay, l.terrace], [r1 - quay, r1, L.quay],
    ];
    const reach = [
      ...steps(a0, a1, L.land2, 6, 14), ...steps(b0, b1, L.land1, 4, 10),
      [DOCK[1], c1 - 8.8, L.island.middle], [c1 - 8.8, c1 - 3.6, L.island.terrace], [c1 - 3.6, c1, L.quay],
    ] as Array<[number, number, number]>;
    for (const [rA, rB, y] of reach) side(HW, rA, rB, y);
    // The citadel harbour: a broad dock under the temple steps.
    side(DOCK_HW, DOCK[0], DOCK[1], L.island.middle);
    const gIn = Math.asin(DOCK_HW / DOCK[0]), gOut = Math.asin(DOCK_HW / DOCK[1]), gCh = Math.asin(HW / DOCK[1]);
    let y0 = -0.8;
    for (const [mat, share] of COURSES.quay) {
      const y1 = y0 + (L.island.middle + 0.8) * share;
      B.add(mat, sweep(DOCK[0], y0, DOCK[0], y1, 16, 1, CANAL_A - gIn, 2 * gIn));
      for (const s0 of [CANAL_A - gOut, CANAL_A + gCh]) B.add(mat, sweep(DOCK[1], y0, DOCK[1], y1, 8, -1, s0, gOut - gCh));
      y0 = y1;
    }
    for (const x of [-8, 0, 8]) B.box('paving', 1.6, 0.4, 7, x, 0.7, DOCK[0] + 2.2); // jetties
    // Its water, lapping a little under the water rings either end.
    const water = (hw: number, z0: number, z1: number) => gridMeshes(group, 'channel', [z0, z1].map((z) =>
      [-1, -0.8, 0, 0.8, 1].map((u): Vtx => ({ p: [u * hw, 0.02, z], c: WATER.deep.clone().lerp(WATER.shallow, u * u * 0.4), alpha: 1 }))), false, mats.water, mats.waterFade);
    water(DOCK_HW, DOCK[0] - 4, DOCK[1] - 1);
    water(HW, DOCK[1] - 1, c1 + 0.8);
    water(HW, b0 - 0.8, b1 + 0.8);
    water(HW, a0 - 0.8, a1 + 0.8);
    // WATER GATES: a towered arch over the channel at every ring's wall, with
    // its grille drawn up, and a plainer arch where it leaves the ring.
    const waterGate = (r: number, mat: MatKey, h: number) => {
      B.add('white', gateArch(CANAL_W + 5, h, CANAL_W, h - 2, 4), place(0, 0, r));
      B.box(mat, CANAL_W + 5.6, 0.9, 4.6, 0, h, r);
      for (let i = -3; i <= 3; i++) B.box('black', 0.35, 1.7, 0.35, i * 2, h - 3.4 - Math.abs(i) * 0.25, r + 1.6);
      for (const s of [-1, 1]) {
        const x = s * (HW + 3.4);
        B.add('black', new THREE.CylinderGeometry(2.9, 3.1, 3, 12), place(x, 0.7, r));
        B.add('white', new THREE.CylinderGeometry(2.6, 2.8, h - 1, 12), place(x, 2.2 + (h - 1) / 2, r));
        B.add('red', new THREE.CylinderGeometry(2.7, 2.7, 0.9, 12), place(x, h * 0.62, r));
        B.add(mat, new THREE.CylinderGeometry(3, 2.7, 1.7, 12), place(x, h + 2, r));
        B.add(mat, new THREE.ConeGeometry(3.3, 3.4, 12), place(x, h + 4.5, r));
      }
    };
    waterGate(a1 - 7.4, 'brass', 11);
    waterGate(b1 - 5.4, 'tin', 12);
    waterGate(c1 - 5, 'orichalcum', 13);
    for (const [r, y] of [[a0 + 7, 7.4], [b0 + 5, 8.2]] as const) {
      B.add('white', gateArch(CANAL_W + 4, y + 1.6, CANAL_W, y, 2.4), place(0, 0, r));
      B.box('red', CANAL_W + 4.4, 0.4, 2.8, 0, y + 1.6, r);
    }
    // The racecourse rides over on an arch high enough for a mast.
    B.add('white', gateArch(CANAL_W + 3, top2 + 1.6, CANAL_W, top2 + 0.9, 8), place(0, 0, mid2));
    B.box('sand', CANAL_W + 3, 0.12, 7, 0, top2 + 1.6, mid2);
  }

  // 5. THE HARBOUR: a great sea gate where the canal enters, moles, piers,
  //    ship sheds, warehouses, and beacon towers.
  {
    const beacon = (x: number, z: number, y: number, s: number) => {
      B.add('black', new THREE.CylinderGeometry(2.1 * s, 2.4 * s, 2 * s, 8), place(x, y + s, z));
      B.add('white', new THREE.CylinderGeometry(1.7 * s, 2 * s, 5 * s, 8), place(x, y + 4.5 * s, z));
      B.add('red', new THREE.CylinderGeometry(1.35 * s, 1.55 * s, 3 * s, 8), place(x, y + 8.5 * s, z));
      B.add('white', new THREE.CylinderGeometry(1.8 * s, 1.5 * s, 0.6 * s, 8), place(x, y + 10.3 * s, z));
      B.add('gold', new THREE.ConeGeometry(1 * s, 2.2 * s, 8), place(x, y + 11.7 * s, z));
    };
    B.add('white', gateArch(CANAL_W + 7, 10.5, CANAL_W + 0.6, 8.6, 3), place(0, 0, cityR + 3));
    B.box('orichalcum', CANAL_W + 7.6, 0.8, 3.6, 0, 10.5, cityR + 3);
    B.add('gold', gable(CANAL_W + 7.4, 3.4, 1.6), place(0, 11.3, cityR + 3));
    for (const s of [-1, 1]) {
      beacon(s * (CANAL_W / 2 + 5.4), cityR + 3, 0.6, 1);
      // Moles curving into the harbour from either side of the gate.
      const reach = 0.13;
      const from = CANAL_A + s * 0.19, [m0, m1] = s > 0 ? [from - reach, from] : [from, from + reach];
      const r = cityR - 17;
      for (const [face, rr] of [[1, r + 1.4], [-1, r - 1.4]] as const) {
        B.add('black', sweep(rr, D, rr, 0.6, 24, face, m0, m1 - m0));
        B.add('red', sweep(rr, 0.6, rr, 1.1, 24, face, m0, m1 - m0));
      }
      B.add('white', annulus(r - 1.4, r + 1.4, 1.1, 24, m0, m1 - m0));
      B.add('white', new THREE.BoxGeometry(18, 1.9, 2.8), radial(from, cityR - 9, 0.15));
      const [bx, bz] = at(CANAL_A + s * 0.058, r);
      B.add('red', new THREE.CylinderGeometry(2.6, 2.9, 2.2, 12), place(bx, 0.3, bz));
      beacon(bx, bz, 1.2, 0.72);
    }
  }
  /** A stone pier on piles, running `len` from r toward the water. */
  const pier = (a: number, r: number, dir: 1 | -1, len: number, y: number, w = 1.7) => {
    const mid = r + (dir * len) / 2;
    B.add('paving', new THREE.BoxGeometry(len, 0.35, w), radial(a, mid, y));
    B.add('red', new THREE.BoxGeometry(len, 0.2, w + 0.3), radial(a, mid, y - 0.27));
    const n = lite ? 2 : Math.round(len / 3);
    for (let i = 1; i <= n; i++) {
      B.add('black', new THREE.BoxGeometry(0.6, y + 0.6, w - 0.1), radial(a, r + (dir * len * (i - 0.15)) / n, (y - 0.6) / 2));
    }
    // A head platform with a mooring post.
    B.add('white', new THREE.CylinderGeometry(w * 0.95, w * 1.05, y + 0.9, 10), radial(a, r + dir * len, (y - 0.5) / 2));
    B.add('orichalcum', new THREE.CylinderGeometry(0.22, 0.3, 1.4, 6), radial(a, r + dir * len, y + 0.9));
  };
  /** A trireme, prow along local +X: a real hull, oar banks, mast and sail. */
  const hull = (() => {
    const at5 = [[-2.9, 0.12, 1.35], [-2.2, 0.42, 0.75], [0, 0.55, 0.6], [1.9, 0.38, 0.7], [2.9, 0.06, 1.25]];
    const pos: number[] = [], idx: number[] = [];
    for (const [x, w, y] of at5) pos.push(x, y, -w, x, -0.15, 0, x, y, w);
    for (let i = 0; i + 1 < at5.length; i++) {
      const p = i * 3, q = p + 3;
      idx.push(p, p + 1, q, q, p + 1, q + 1, p + 1, p + 2, q + 1, q + 1, p + 2, q + 2, p, q, p + 2, p + 2, q, q + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    const n = g.toNonIndexed();
    n.computeVertexNormals();
    return n;
  })();
  const trireme = (a: number, r: number, heading: number, sail: boolean, s = 1.15) => {
    const [x, z] = at(a, r);
    const m = place(x, 0, z, heading).multiply(new THREE.Matrix4().makeScale(s, s, s));
    const part = (key: MatKey, g: THREE.BufferGeometry, lx: number, ly: number, lz: number) =>
      B.add(key, g, m.clone().multiply(new THREE.Matrix4().makeTranslation(lx, ly, lz)));
    B.add('wood', hull.clone(), m);
    part('red', new THREE.BoxGeometry(3.6, 0.12, 1.16), -0.1, 0.62, 0);
    if (!lite) for (const o of [-1, 1]) part('paving', new THREE.BoxGeometry(3, 0.05, 0.7), -0.1, 0.24, o * 0.85);
    if (sail) {
      part('wood', new THREE.CylinderGeometry(0.06, 0.08, 3.4, 5), 0.2, 2.2, 0);
      part('sail', new THREE.BoxGeometry(0.08, 1.7, 2.2), 0.28, 2.6, 0);
      part('red', new THREE.BoxGeometry(0.1, 0.35, 2.22), 0.29, 2.6, 0);
    }
  };
  const alongRing = (a: number) => -a + Math.PI / 2;
  // Piers from the plain's shore and from both faces of the outer ring.
  for (const [n, r, dir, len, y] of [
    [lite ? 20 : 44, cityR, -1, 12, 1], [lite ? 16 : 36, a1, 1, 9, 1.35], [lite ? 12 : 28, a0, -1, 8, 1.35], [lite ? 0 : 16, b1, 1, 7, 1.35],
  ] as const) {
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * TAU;
      const clearOf = r === cityR ? Math.abs(Math.sin((a - CANAL_A) / 2)) * 2 * r : Infinity;
      if (offAxis(a, r) < 9 || clearOf < 60) continue;
      pier(a, r, dir, len, y);
      if (r === cityR) {
        // A warehouse on the quay behind.
        B.add(i % 2 ? 'white' : 'red', new THREE.BoxGeometry(5, 2.4, 9), radial(a, r + 11, 1.6));
        B.add('roof', gable(9.6, 5.8, 1.6), radial(a, r + 11, 2.8).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)));
      }
      if (lite ? i % 3 === 0 : rand() < 0.8) trireme(a + 2.6 / r, r + dir * len * 0.55, -a + (rand() < 0.5 ? 0 : Math.PI), rand() < 0.35);
      if (!lite && rand() < 0.5) trireme(a - 2.6 / r, r + dir * len * 0.55, -a, false);
    }
  }
  // Ship sheds: long roofed slips behind the quays (117d).
  for (const [r, dir, n] of [[a1 - 2.6, 1, lite ? 36 : 112], [a0 + 2.6, -1, lite ? 28 : 84]] as const) {
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * TAU;
      if (offAxis(a, r) < 9 || i % 7 === 6) continue;
      B.add(i % 3 ? 'white' : 'red', new THREE.BoxGeometry(4.4, 1.3, 3.6), radial(a, r, L.quay + 0.65));
      B.add('roof', gable(4.8, 4.2, 1), radial(a, r, L.quay + 1.3));
      B.add('portal', archFace(2, 1.2, 5), radial(a, r + dir * 2.24, L.quay).multiply(new THREE.Matrix4().makeRotationY((dir * Math.PI) / 2)));
    }
  }
  // Ships under way: in the rings, down the canal and out on the lagoon.
  for (let i = 0, n = lite ? 10 : 34; i < n; i++) {
    const a = ((i + rand() * 0.6) / n) * TAU;
    if (offAxis(a, a1 + 20) < 10) continue;
    trireme(a, a1 + 14 + rand() * 12, alongRing(a) + (rand() < 0.5 ? 0 : Math.PI), rand() < 0.75, 1.35);
  }
  for (let i = 0, n = lite ? 8 : 30; i < n; i++) {
    const a = ((i + rand() * 0.6) / n) * TAU;
    if (offAxis(a, 120) < 9) continue;
    trireme(a, (R.water2[0] + R.water2[1]) / 2 + (rand() - 0.5) * 40, alongRing(a), rand() < 0.5);
  }
  for (let r = cityR + 20; r < PLAIN_R - 60; r += (lite ? 30 : 13) + rand() * 9) {
    const h = canalHalf(r);
    const a = canalAngle(r) + ((rand() - 0.5) * Math.max(0, h * 1.3 - 4)) / r;
    const ahead = canalAngle(r + 6);
    const heading = Math.atan2(-(Math.sin(ahead) * (r + 6) - Math.sin(canalAngle(r)) * r), Math.cos(ahead) * (r + 6) - Math.cos(canalAngle(r)) * r);
    trireme(a, r, heading + (rand() < 0.5 ? 0 : Math.PI), true, 1.35);
  }

  // …and in line through the rings to the citadel, one lane each way.
  for (let z = DOCK[0] + 8, i = 0; z < cityR + 10; z += lite ? 22 : 12, i++) {
    const s = i % 2 ? 1 : -1;
    trireme(Math.atan2(z, s * 3.4), Math.hypot(z, 3.4), (s * Math.PI) / 2, i % 3 !== 0, 1.35);
  }
  for (const s of [-1, 1]) trireme(Math.atan2(41, s * 11), Math.hypot(41, 11), Math.PI / 2, false, 1.2);

  // 6. THE CANAL: built in banded stone by the city, natural banks beyond.
  {
    const end = cityR + 62;
    const n = lite ? 12 : 30;
    for (const s of [-1, 1]) {
      for (let i = 0; i < n; i++) {
        const r0 = cityR + 1 + ((end - cityR - 1) * i) / n, r1 = cityR + 1 + ((end - cityR - 1) * (i + 1)) / n;
        const p = (r: number) => at(canalAngle(r) + (s * (canalHalf(r) + 1)) / r, r);
        const [x0, z0] = p(r0), [x1, z1] = p(r1);
        const len = Math.hypot(x1 - x0, z1 - z0) + 0.15;
        const rot = Math.atan2(-(z1 - z0), x1 - x0);
        // Steps down to the ground as it runs out, so it never just stops.
        const h = 1.7 - 1.1 * smooth(0.55, 1, i / n);
        const q = (mat: MatKey, t: number, y: number, w: number) =>
          B.add(mat, new THREE.BoxGeometry(len, t, w), place((x0 + x1) / 2, y, (z0 + z1) / 2, rot));
        q('black', 0.8, 0, 2);
        q('red', h * 0.42, 0.4 + h * 0.21, 1.9);
        q('white', h * 0.35, 0.4 + h * 0.59, 2.1);
        if (i % 6 === 3 && i < n - 4) {
          const a = canalAngle((r0 + r1) / 2) + (s * (canalHalf(r0) + 2.6)) / r0;
          const [x, z] = at(a, (r0 + r1) / 2);
          B.add('white', new THREE.CylinderGeometry(0.9, 1.1, 3, 8), place(x, 1.8, z));
          B.add('orichalcum', new THREE.ConeGeometry(1.1, 1.3, 8), place(x, 3.9, z));
        }
      }
    }
  }

  // 7. THE CENTRAL HILL (113c, 116c–117b). Stepped podium, then Poseidon's
  //    temple: a stadium long, half as wide.
  const top = L.island.summit;
  const TL = st(1), TW = st(0.5), TZ = -1.6;
  for (let k = 0; k < 3; k++) B.box(k === 1 ? 'red' : 'white', TW + 3 - k * 0.9, 0.5, TL + 3 - k * 0.9, 0, top + k * 0.5, TZ);
  const base = top + 1.5;
  const colH = 5.4;
  B.box('silver', TW - 3, colH, TL - 3.2, 0, base, TZ); // the silver-clad cella
  B.add('gold', archFace(2, 3.8), place(0, base, TZ + (TL - 3.2) / 2 + 0.06));
  const cols: Array<[number, number]> = [];
  const nx = lite ? 4 : 6, nz = lite ? 8 : 13;
  for (let i = 0; i < nx; i++) {
    const x = -TW / 2 + 0.5 + (i * (TW - 1)) / (nx - 1);
    cols.push([x, -TL / 2 + 0.5], [x, TL / 2 - 0.5]);
  }
  for (let j = 1; j < nz - 1; j++) {
    const z = -TL / 2 + 0.5 + (j * (TL - 1)) / (nz - 1);
    cols.push([-TW / 2 + 0.5, z], [TW / 2 - 0.5, z]);
  }
  for (const [x, z] of cols) {
    B.add('white', new THREE.CylinderGeometry(0.34, 0.42, colH, lite ? 6 : 10), place(x, base + colH / 2, z + TZ));
    if (!lite) B.add('gold', new THREE.BoxGeometry(0.95, 0.25, 0.95), place(x, base + colH - 0.1, z + TZ));
  }
  B.box('white', TW + 0.4, 0.7, TL + 0.4, 0, base + colH, TZ);
  B.box('gold', TW + 0.6, 0.35, TL + 0.6, 0, base + colH + 0.7, TZ);
  const roofY = base + colH + 1.05;
  B.add('silver', gable(TL + 0.8, TW + 1, 2.9), place(0, roofY, TZ, Math.PI / 2));
  for (const z of [-TL / 2, 0, TL / 2]) B.add('gold', new THREE.ConeGeometry(0.55, 2.1, 8), place(0, roofY + 3.8, z + TZ));
  for (const x of [-1, 1]) for (const z of [-1, 1]) B.add('gold', new THREE.ConeGeometry(0.45, 1.6, 8), place((x * TW) / 2, roofY + 0.7, (z * TL) / 2 + TZ));
  // Poseidon in his chariot of six winged horses, before the temple front
  // (Plato puts it inside; out here it can be seen), on an orichalcum plinth.
  {
    const zc = TL / 2 + 5;
    B.box('orichalcum', 4.4, 1.1, 5.6, 0, top, zc);
    B.box('white', 4.9, 0.25, 6.1, 0, top + 1.1, zc);
    const sy = top + 1.35;
    B.box('gold', 2.2, 1.0, 1.6, 0, sy, zc - 1.5); // chariot
    for (const x of [-1.2, 1.2]) B.add('gold', new THREE.CylinderGeometry(0.75, 0.75, 0.15, 16), place(x, sy + 0.75, zc - 1.5).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2)));
    B.add('gold', new THREE.CylinderGeometry(0.35, 0.5, 2.8, 10), place(0, sy + 2.4, zc - 1.7)); // the god
    B.add('gold', new THREE.SphereGeometry(0.45, 12, 8), place(0, sy + 4.1, zc - 1.7));
    B.box('gold', 0.14, 4, 0.14, 0.8, sy + 1.4, zc - 1.5); // trident
    B.box('gold', 0.95, 0.14, 0.14, 0.8, sy + 5.3, zc - 1.5);
    for (const tx of [0.38, 0.8, 1.22]) B.box('gold', 0.12, 0.7, 0.12, tx, sy + 5.4, zc - 1.5);
    for (let i = 0; i < 6; i++) {
      const hx = ((i % 3) - 1) * 0.95;
      const hz = zc + 0.2 + Math.floor(i / 3) * 1.5;
      B.box('gold', 0.5, 0.7, 1.3, hx, sy + 0.55, hz); // body
      B.box('gold', 0.3, 0.8, 0.35, hx, sy + 1.1, hz + 0.6); // neck & head
      if (lite) continue;
      for (const s of [-1, 1]) B.add('gold', new THREE.BoxGeometry(0.9, 0.06, 0.7), place(hx + s * 0.6, sy + 1.25, hz).multiply(new THREE.Matrix4().makeRotationZ(s * 0.5))); // wings
      for (const lx of [-0.18, 0.18]) for (const lz of [-0.45, 0.45]) B.box('gold', 0.1, 0.55, 0.1, hx + lx, sy, hz + lz);
    }
  }
  // Cleito's shrine within its golden wall, behind the temple (116c).
  {
    const zc = -16;
    for (const [face, r] of [[1, 2.9], [-1, 2.6]] as const) B.add('gold', sweep(r, top, r, top + 1.1, 24, face), place(0, 0, zc));
    B.add('gold', annulus(2.6, 2.9, top + 1.1, 24), place(0, 0, zc));
    B.box('white', 2.2, 2, 2.6, 0, top, zc);
    B.add('gold', gable(2.8, 2.6, 1.1), place(0, top + 2, zc, Math.PI / 2));
  }
  // The royal palace — courts and halls in banded stone, on the middle terrace.
  {
    const px = 29.6, y = L.island.middle;
    B.box('paving', 13, 0.15, 17, px, y, 0);
    // The bridge road runs through its gate, so the halls stand either side.
    const halls: Array<[number, number, number, number, number]> = [
      [px, -6.2, 12, 4.2, 3], [px, 6.2, 12, 4.2, 3], [px - 4.4, -3.4, 3, 3, 2.4], [px - 4.4, 3.4, 3, 3, 2.4],
      [px + 4, -6.2, 3.6, 3.6, 5.6], [px + 4, 6.2, 3.6, 3.6, 5.6],
    ];
    halls.forEach(([x, z, w, d, h], i) => {
      B.box('red', w, h * 0.3, d, x, y + 0.15, z);
      B.box('white', w, h * 0.45, d, x, y + 0.15 + h * 0.3, z);
      B.box('black', w, h * 0.25, d, x, y + 0.15 + h * 0.75, z);
      if (i > 3) B.add('orichalcum', new THREE.ConeGeometry(w * 0.78, 2.4, 4), place(x, y + 1.35 + h, z, Math.PI / 4));
      else B.add('roof', gable(w + 0.6, d + 0.6, 1.4), place(x, y + 0.15 + h, z, w >= d ? 0 : Math.PI / 2));
    });
  }
  // The two springs, hot and cold, with their baths (117a–b), across the hill.
  for (const [z, mat] of [[-8, 'hot'], [8, 'cold']] as const) {
    const sx = -28.6, y = L.island.middle;
    for (const [face, r] of [[1, 4.6], [-1, 3.9]] as const) B.add('white', sweep(r, y, r, y + 0.7, 28, face), place(sx, 0, z));
    B.add('red', annulus(3.9, 4.6, y + 0.7, 28), place(sx, 0, z));
    B.add(mat, annulus(0, 3.95, y + 0.45, 28), place(sx, 0, z));
    B.add('white', new THREE.CylinderGeometry(0.4, 0.7, 2.4, 10), place(sx, y + 1.2, z));
    B.add('gold', new THREE.SphereGeometry(0.5, 8, 6), place(sx, y + 2.7, z));
  }

  // 8. TEMPLES, GYMNASIA AND GARDENS on the rings (117b–c).
  const smallTemple = (a: number, r: number, y: number, s: number, roof: MatKey) => {
    const m = (dy: number) => radial(a, r, y + dy * s);
    B.add('red', new THREE.BoxGeometry(8 * s, 0.4 * s, 5 * s), m(0.2));
    B.add('white', new THREE.BoxGeometry(7.4 * s, 0.4 * s, 4.4 * s), m(0.6));
    B.add('white', new THREE.BoxGeometry(5 * s, 2.6 * s, 2.7 * s), m(2.1));
    for (const x of lite ? [-3.2, 3.2] : [-3.2, -1.6, 0, 1.6, 3.2]) {
      for (const z of [-1.8, 1.8]) {
        B.add('white', new THREE.CylinderGeometry(0.22 * s, 0.26 * s, 2.6 * s, 6), m(2.1).multiply(new THREE.Matrix4().makeTranslation(x * s, 0, z * s)));
      }
    }
    B.add('black', new THREE.BoxGeometry(7.4 * s, 0.35 * s, 4.4 * s), m(3.55));
    B.add(roof, gable(7.9 * s, 4.9 * s, 1.4 * s), m(3.72));
  };
  const plateau1 = (b0 + b1) / 2;
  for (let i = 0, n = lite ? 8 : 16; i < n; i++) {
    const a = ((i + 0.5) / n) * TAU;
    smallTemple(a, plateau1, L.land1.top, i % 4 === 1 ? 1.5 : 1.1, i % 4 === 1 ? 'gold' : 'roof');
  }
  for (let i = 0, n = lite ? 8 : 20; i < n; i++) {
    // Gymnasia: long colonnaded halls on the outer ring's terraces.
    const a = ((i + 0.5) / n) * TAU;
    for (const r of [a1 - 11.4, a0 + 10.6]) {
      B.add('white', new THREE.BoxGeometry(2.6, 1.9, 13), radial(a, r, L.land2.terrace + 0.95));
      B.add('roof', gable(13.6, 3.3, 1.1), radial(a, r, L.land2.terrace + 1.9).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)));
    }
  }

  // 9. GROVES, and the town on the plain — thick by the harbour, thinning
  //    outward and along the canal (117e).
  const tree = (x: number, z: number, y: number, s = 1) => {
    if (rand() < 0.45) B.add('tree', new THREE.ConeGeometry(0.75 * s, (3.4 + rand() * 1.4) * s, 5), place(x, y + 1.9 * s, z));
    else B.add(rand() < 0.5 ? 'olive' : 'tree', new THREE.IcosahedronGeometry((1.1 + rand() * 0.6) * s, 0), place(x, y + 1 * s, z));
  };
  const ringGrove = (n: number, r0: number, r1: number, y: number, clear = 5) => {
    for (let i = 0; i < (lite ? n * 0.25 : n); i++) {
      const a = rand() * TAU, r = r0 + rand() * (r1 - r0);
      if (offAxis(a, r) > clear) tree(...at(a, r), y, 0.8);
    }
  };
  ringGrove(110, a1 - 13, a1 - 9.6, L.land2.terrace);
  ringGrove(90, a0 + 8, a0 + 13, L.land2.terrace);
  ringGrove(130, a1 - 17, a1 - 15, top2);
  ringGrove(110, a0 + 15, a0 + 17, top2);
  ringGrove(90, b1 - 9, b1 - 7, L.land1.terrace);
  ringGrove(70, b0 + 5, b0 + 9, L.land1.terrace);
  ringGrove(90, b1 - 13, b1 - 11, L.land1.top);
  ringGrove(70, b0 + 11, b0 + 13, L.land1.top);
  ringGrove(110, 24, c1 - 10, L.island.middle, 10.5);

  const house = (a: number, r: number, s: number, floorY?: number) => {
    const w = (2.6 + rand() * 1.8) * s, d = (3.2 + rand() * 2.4) * s, h = (1.3 + rand() * 1.8) * s;
    const turn = rand() < 0.8 ? 0 : Math.PI / 2;
    const y = (floorY ?? groundY(r, a)) - 0.25;
    const m = radial(a, r, y + h / 2).multiply(new THREE.Matrix4().makeRotationY(turn));
    const k = rand();
    B.add(k < 0.62 ? 'white' : k < 0.82 ? 'red' : 'earth', new THREE.BoxGeometry(w, h, d), m);
    const up = new THREE.Matrix4().makeTranslation(0, h / 2, 0);
    if (rand() < 0.84) B.add(rand() < 0.8 ? 'roof' : 'roofDark', gable(w + 0.4, d + 0.4, 0.9 * s), m.clone().multiply(up));
  };
  // Streets of town houses on the wide inner rings and round the citadel's foot.
  for (const [r, y, gap] of [
    [b0 + 13.5, L.land1.top, 6], [b1 - 14.5, L.land1.top, 6], [40, L.island.middle, 7], [48, L.island.middle, 7],
    [a0 + 18, top2, 7], [a1 - 18, top2, 7],
  ] as const) {
    const n = Math.round((TAU * r) / (lite ? gap * 3 : gap));
    for (let k = 0; k < n; k++) {
      const a = ((k + rand() * 0.3) / n) * TAU;
      if (offAxis(a, r) > 9 && rand() < 0.8) house(a, r, lite ? 1.2 : 0.9, y);
    }
  }
  const ringsOfTown = lite ? 6 : 13;
  for (let ring = 0; ring < ringsOfTown; ring++) {
    const r = cityR + 20 + ring * (lite ? 11 : 6);
    const n = Math.round((TAU * r) / (lite ? 22 : 7));
    for (let k = 0; k < n; k++) {
      const a = ((k + rand() * 0.5) / n) * TAU + ring * 0.37;
      const [x, z] = at(a, r);
      // Quarters and gardens rather than perfect rows: soft noise sets density.
      const density = 0.95 - smooth(cityR + 22, cityR + 105, r + noise(x, z, 46) * 34);
      if (rand() > density || offAxis(a, r) < 4.5 || fromWater(r, a) < 7 || realY(r, a) > 1.6) continue;
      house(a, r + (rand() - 0.5) * 3, lite ? 1.6 : 1.1);
    }
  }
  // Villages, palms and reeds along the canal and the northern river.
  for (let i = 0, n = lite ? 60 : 420; i < n; i++) {
    const r = cityR + 12 + Math.pow(rand(), 0.9) * 110;
    const s = rand() < 0.5 ? -1 : 1;
    const off = 4 + Math.pow(rand(), 2) * 26;
    const a = i % 3 ? canalAngle(r) + (s * (canalHalf(r) + off)) / r : northAngle(r) + (s * (northHalf + off)) / r;
    if (rand() < 0.2 && off > 8 && r < cityR + 90) house(a, r, 1.2);
    else tree(...at(a, r), groundY(r, a) - 0.2, 1.15);
  }
  // Groves out on the farmland, in clumps, until the desert wins.
  for (let i = 0, n = lite ? 14 : 80; i < n; i++) {
    const a = rand() * TAU, r = cityR + 45 + Math.pow(rand(), 1.5) * 60;
    if (realY(r, a) > 1.4) continue;
    for (let k = 0; k < (lite ? 3 : 6); k++) {
      const ra = a + ((rand() - 0.5) * 26) / r, rr = r + (rand() - 0.5) * 22;
      if (fromWater(rr, ra) > 6) tree(...at(ra, rr), groundY(rr, ra) - 0.2, 1.3);
    }
  }
  // Country roads from the three landward bridges: they wander, and give out.
  for (const a of AXES) {
    if (a === CANAL_A) continue;
    const pos: number[] = [], nor: number[] = [], idx: number[] = [];
    const n = 20;
    for (let i = 0; i <= n; i++) {
      const t = i / n, r = cityR + 24 + t * 95;
      const ra = a + Math.sin(t * 5 + a) * 0.07 * t;
      const w = 1.7 * (1 - smooth(0.55, 1, t)) + 0.05;
      for (const s of [-1, 1]) {
        const q = ra + (s * w) / r;
        pos.push(Math.cos(q) * r, groundY(r, q) + 0.16, Math.sin(q) * r);
        nor.push(0, 1, 0);
      }
      if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    B.add('sand', soup(pos, nor, idx));
  }

  // Workshop viewer: the rising flood (not exported to the globe).
  if (opts.floodY !== undefined && opts.floodY > 0.2) {
    const m = new THREE.MeshStandardMaterial({ color: '#2d6f96', roughness: 0.2, transparent: true, opacity: 0.85 });
    const flood = new THREE.Mesh(annulus(0, PLAIN_R + 40, opts.floodY, 96), m);
    flood.userData.noShadow = true;
    flood.renderOrder = 2;
    group.add(flood);
  }

  B.flush(group);
  return '#cdbb8c';
}

/** A free-standing arch: w wide and h high, with an opening ow × oh through it,
 * `depth` deep. The opening faces local ±Z. */
function gateArch(w: number, h: number, ow: number, oh: number, depth: number): THREE.BufferGeometry {
  const rise = Math.min(ow / 2, oh * 0.6);
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(-ow / 2, 0);
  s.lineTo(-ow / 2, oh - rise);
  s.absellipse(0, oh - rise, ow / 2, rise, Math.PI, 0, true, 0);
  s.lineTo(ow / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, h);
  s.lineTo(-w / 2, h);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 10 });
  g.translate(0, 0, -depth / 2);
  return g;
}
