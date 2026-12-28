import * as THREE from 'three';
import { ANGKOR as A, ICON_U } from '../lib/iconDims';
import { courseBox, face, lathe, on, prism, slab, type Pt } from './iconParts';
import { Kit, rnd } from './wonderKit';

/**
 * Angkor Wat, the temple proper: three galleries, each inside and above the
 * last, and the five lotus-bud towers. In true metres.
 *
 * MEASURED (lib/iconDims.ts has the sources): the galleries' plan sizes (215 ×
 * 187, 115 × 100 and 60 m square) and how far the inner ones are set back to
 * the east; the cloister's and the two libraries' places and sizes; the
 * central tower's 65 m, 43 m of it above the inner gallery's floor; the west
 * front. JUDGED: the floor levels between, the galleries' heights, the corner
 * towers' height and all carving. The second gallery's corner towers have lost
 * their tops, and are drawn so. The moat, the outer wall and its gate, and the
 * causeway are left to the satellite photo.
 *
 * FRAME. Metres: +Z WEST (the front), +X south. Scaled by ICON_U.
 *
 * THROUGH TIME: < 0.8 -b40 c. 1113, going up; '' c. 1150, complete. No ruin:
 * it was never given up to the forest.
 */
const STONE = '#8f8778';
const STONE_LT = '#a59b88';
const STONE_DK = '#6f695e';
const ROOF = '#67635a';
const SHADE = '#35322d';
const LATERITE = '#7d6350';
const GRASS = '#66743f';
const PAVE = '#75695a';

const L1 = 2.6; // the outer gallery's floor
const L2 = 9; // the second gallery's floor
const L3 = A.bakanFloorM;
const Z2 = -A.secondSetBack, Z3 = -A.bakanSetBack;
const SIDES = [0, 1, 2, 3].map((i) => (i * Math.PI) / 2);

/** Old sandstone: block-by-block tone, darker with lichen higher and flatter. */
const lichen = (seed: number, amount = 0.13) => (t: number, c: THREE.Vector3): number =>
  0.97 + (rnd(Math.floor(c.y * 1.4) * 17 + (t >> 1), seed) - 0.5) * 2 * amount;

/** A square plan with its corners stepped back three times (redented). */
function redent(r: number): Pt[] {
  const q: Pt[] = [[1, 0.36], [0.9, 0.36], [0.9, 0.58], [0.76, 0.58], [0.76, 0.76], [0.58, 0.76], [0.58, 0.9], [0.36, 0.9], [0.36, 1]];
  const out: Pt[] = [];
  for (let k = 0; k < 4; k++) for (const [x, z] of q) {
    const [c, s] = [[1, 0], [0, 1], [-1, 0], [0, -1]][k];
    out.push([(x * c - z * s) * r, (x * s + z * c) * r]);
  }
  return out;
}

/** A gable end: the flame-shaped Khmer pediment, `w` wide, standing on y0. */
function fronton(kit: Kit, m: THREE.Matrix4, w: number, h: number, y0: number): void {
  const leaf: Pt[] = [];
  const n = w < 4 ? 8 : 12; // the towers' little gables need fewer points
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * 2 - 1, s = Math.abs(t);
    leaf.push([(t * w) / 2, y0 + h * Math.pow(1 - s, 0.72) + (i % 2 ? 0.16 * h * (1 - s) * 0.5 : 0)]);
  }
  kit.add(slab(leaf, 0.5), STONE_LT, 'matte', m);
  if (w >= 4) kit.add(slab(leaf.map(([x, y]) => [x * 0.72, y0 + (y - y0) * 0.7 + 0.1] as Pt), 0.2), STONE_DK, 'matte', on(m, 0, 0, 0.1));
}

/** A corbelled vault's roof along x, `len` long and `w` across, on y0. */
function vault(kit: Kit, m: THREE.Matrix4, len: number, w: number, h: number, y0: number, half = false): void {
  const p: Pt[] = [];
  const f = (t: number) => h * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2)), 0.72); // a rounded, steep-sided shell
  if (half) { p.push([-w / 2, y0]); for (let i = 0; i <= 6; i++) p.push([-w / 2 + (i / 6) * w, y0 + 0.12 + f(1 - i / 6) * 0.94]); p.push([w / 2, y0]); }
  else for (let i = 0; i <= 10; i++) p.push([((i / 10) * 2 - 1) * (w / 2), y0 + f((i / 10) * 2 - 1)]);
  const n = Math.max(1, Math.round(len / 3.2)), step = len / n;
  for (let i = 0; i < n; i++) // laid in lengths, so the ribs of the roof read
    kit.add(slab(p, step * 0.985), ROOF, 'matte', on(m, -len / 2 + (i + 1) * step, 0, 0, Math.PI / 2), () => 0.86 + rnd(i + Math.round(y0 * 7), Math.round(len)) * 0.24);
  if (!half) kit.add(new THREE.BoxGeometry(len, 0.35, 0.3), STONE_DK, 'matte', on(m, 0, y0 + h + 0.1, 0));
}

/** One straight run of gallery: base, back wall, a row of pillars and its two
 * roofs. `m`: x along the run, +Z outward. `out` is the half-gallery's width. */
function run(kit: Kit, m: THREE.Matrix4, len: number, y0: number, w: number, h: number, out: number, seed: number, stage = 1): void {
  const body = w + out, mid = out / 2;
  kit.add(new THREE.BoxGeometry(len, 0.9, body + 1.2, Math.ceil(len / 5), 1, 1), STONE_DK, 'matte', on(m, 0, y0 - 0.38, mid), lichen(seed));
  const wall = h * stage;
  kit.add(new THREE.BoxGeometry(len, wall, 0.8, Math.ceil(len / 2.4), 3, 1), STONE, 'matte', on(m, 0, y0 + wall / 2, -w / 2 + 0.4), lichen(seed + 1));
  if (stage < 1) return;
  // The dark walk behind the pillars.
  kit.add(new THREE.BoxGeometry(len, h * 0.94, 0.1), SHADE, 'matte', on(m, 0, y0 + h * 0.47, -w / 2 + 0.86), () => 1.15);
  const n = Math.max(2, Math.round(len / 2.6));
  for (let i = 0; i <= n; i++) {
    const x = -len / 2 + (i / n) * len;
    kit.add(new THREE.BoxGeometry(0.55, h, 0.55), STONE_LT, 'matte', on(m, x, y0 + h / 2, w / 2 - 0.3), lichen(seed + 2, 0.08));
    if (out > 0) kit.add(new THREE.BoxGeometry(0.42, h * 0.62, 0.42), STONE_LT, 'matte', on(m, x, y0 + h * 0.31, w / 2 + out - 0.3), lichen(seed + 3, 0.08));
  }
  kit.add(new THREE.BoxGeometry(len, 0.55, w + 0.7), STONE, 'matte', on(m, 0, y0 + h + 0.27, 0));
  vault(kit, m, len, w + 0.5, w * 0.62, y0 + h + 0.5);
  if (out > 0) {
    kit.add(new THREE.BoxGeometry(len, 0.4, 0.8), STONE, 'matte', on(m, 0, y0 + h * 0.62 + 0.2, w / 2 + out - 0.3));
    vault(kit, on(m, 0, 0, w / 2 + out / 2, Math.PI), len, out + 0.5, h * 0.36, y0 + h * 0.64 + 0.3, true);
  }
}

/** A tower: redented storeys drawing in on a lotus-bud curve, under a bud.
 * `cut` < 1 leaves off the top, as on the second gallery. */
function tower(kit: Kit, x: number, z: number, y0: number, r: number, bodyH: number, top: number, cut = 1, seed = 0): void {
  const m = new THREE.Matrix4().setPosition(x, 0, z);
  const plan = (k: number) => redent(r * k);
  kit.add(prism(plan(1.08), y0, y0 + bodyH * 0.14), STONE_DK, 'matte', m, lichen(seed));
  kit.add(prism(plan(0.96), y0, y0 + bodyH), STONE, 'matte', m, lichen(seed + 1));
  kit.add(prism(plan(1.1), y0 + bodyH * 0.9, y0 + bodyH), STONE_LT, 'matte', m, lichen(seed + 2));
  // Door porches on the four faces, each with its double pediment.
  for (const ry of SIDES) {
    const f = face(ry, x + Math.sin(ry) * r * 0.98, 0, z + Math.cos(ry) * r * 0.98);
    kit.add(new THREE.BoxGeometry(r * 0.72, bodyH * 0.72, r * 0.5), STONE, 'matte', on(f, 0, y0 + bodyH * 0.36, r * 0.1), lichen(seed + 3));
    kit.add(new THREE.BoxGeometry(r * 0.32, bodyH * 0.5, 0.2), SHADE, 'matte', on(f, 0, y0 + bodyH * 0.27, r * 0.36));
    fronton(kit, on(f, 0, 0, r * 0.42), r * 0.95, bodyH * 0.44, y0 + bodyH * 0.68);
    fronton(kit, on(f, 0, 0, r * 0.2), r * 1.2, bodyH * 0.56, y0 + bodyH * 0.8);
  }
  const N = 9, budH = (top - y0 - bodyH) * 0.17, H = top - y0 - bodyH - budH;
  // Storey heights shrink as they climb; the outline swells, then closes.
  const hs = Array.from({ length: N }, (_, i) => Math.pow(0.9, i)), sum = hs.reduce((a, b) => a + b, 0);
  let y = y0 + bodyH;
  for (let i = 0; i < N * cut; i++) {
    const h = (hs[i] / sum) * H, t = (y - y0 - bodyH) / H, k = 0.97 * Math.pow(1 - Math.pow(t, 1.9), 0.62) + 0.1 * t;
    const shade = lichen(seed + 5 + i, 0.12);
    kit.add(prism(plan(k * 0.9), y, y + h * 0.7), i % 2 ? STONE : STONE_DK, 'matte', m, shade);
    kit.add(prism(plan(k), y + h * 0.62, y + h), STONE_LT, 'matte', m, shade);
    // Antefixes: a ring of little leaf-shaped stones on each cornice.
    for (const [px, pz] of redent(r * k * 0.97)) {
      if (Math.max(Math.abs(px), Math.abs(pz)) < r * k * 0.7) continue;
      kit.put(new THREE.ConeGeometry(r * k * 0.095, h * 0.8, 4, 1, true), STONE, 'matte', x + px, y + h * 1.38, z + pz, 0, Math.PI / 4);
    }
    for (const ry of SIDES) fronton(kit, face(ry, x + Math.sin(ry) * r * k * 1.02, 0, z + Math.cos(ry) * r * k * 1.02), r * k * 0.66, h * 0.95, y + h * 0.1);
    y += h;
  }
  if (cut < 1) { // broken off: a rough heap of the courses that are left
    for (let i = 0; i < 7; i++) kit.box(r * 0.5, 0.9, r * 0.45, x + (rnd(i, seed) - 0.5) * r * 0.7, y + 0.3 + rnd(i, seed + 1) * 0.5, z + (rnd(i, seed + 2) - 0.5) * r * 0.7, STONE_DK, 'matte', rnd(i, seed + 3) * 3);
    return;
  }
  const b = r * 0.36;
  kit.add(lathe([[b, 0], [b * 1.28, budH * 0.16], [b * 1.2, budH * 0.34], [b * 0.8, budH * 0.44], [b * 0.92, budH * 0.54], [b * 0.6, budH * 0.7], [b * 0.22, budH * 0.86], [0, budH]], 16),
    STONE, 'matte', new THREE.Matrix4().setPosition(x, y, z), lichen(seed + 30, 0.1));
}

/** A cross-shaped gate pavilion in the middle of a side. */
function gopura(kit: Kit, m: THREE.Matrix4, y0: number, h: number, w: number, reach: number): void {
  const wing = (mm: THREE.Matrix4, len: number, hh: number) => {
    kit.add(new THREE.BoxGeometry(len, hh, w), STONE, 'matte', on(mm, 0, y0 + hh / 2, 0), lichen(7));
    vault(kit, mm, len + 0.6, w + 0.8, w * 0.62, y0 + hh);
  };
  wing(on(m, 0, 0, 0, Math.PI / 2), reach * 2, h);
  wing(on(m, 0, 0, 0, Math.PI / 2), reach * 1.4, h + 1.6);
  wing(m, w * 3.2, h);
  wing(m, w * 2, h + 1.6);
  for (const s of [-1, 1]) {
    const f = on(m, 0, 0, s * reach, s < 0 ? Math.PI : 0);
    fronton(kit, on(f, 0, 0, 0.35), w * 1.25, h * 0.75, y0 + h * 0.86);
    kit.add(new THREE.BoxGeometry(w * 0.45, h * 0.72, 0.2), SHADE, 'matte', on(f, 0, y0 + h * 0.36, 0.1));
    for (const c of [-1, 1]) kit.add(new THREE.CylinderGeometry(0.3, 0.32, h * 0.84, 8), STONE_LT, 'matte', on(f, c * w * 0.38, y0 + h * 0.42, 0.35));
  }
}

/** A flight of stairs climbing back into the frame `m` from its foot at +Z. */
function stair(kit: Kit, m: THREE.Matrix4, w: number, y0: number, y1: number, going: number): void {
  const n = Math.max(3, Math.min(14, Math.round((y1 - y0) / 0.85)));
  const pts: Pt[] = [[0, y0]];
  for (let i = 0; i < n; i++) {
    const y = y0 + ((i + 1) / n) * (y1 - y0);
    pts.push([-(i / n) * going, y], [-((i + 1) / n) * going, y]);
  }
  pts.push([-going, y0]);
  // Drawn in profile, then turned so it climbs away from the visitor.
  kit.add(slab(pts, w), STONE_LT, 'matte', on(m, -w / 2, 0, 0, -Math.PI / 2), lichen(12, 0.1));
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) // stepped cheek blocks
    kit.add(new THREE.BoxGeometry(0.9, ((y1 - y0) * (i + 1)) / 3, going / 3), STONE, 'matte', on(m, s * (w / 2 + 0.45), y0 + ((y1 - y0) * (i + 1)) / 6, -going * ((i + 0.5) / 3)), lichen(13));
}

/** A moulded terrace: bands stepping in, deeper in tone between. */
function terrace(kit: Kit, w: number, d: number, z: number, y0: number, y1: number, batter: number, tiers: number, seed: number): void {
  const h = (y1 - y0) / tiers;
  for (let i = 0; i < tiers; i++) {
    const o = batter * 2 * (1 - i / tiers), y = y0 + i * h;
    const band = (ex: number, a: number, b: number, col: string, k: number) =>
      kit.add(courseBox(w + o + ex, h * (b - a), d + o + ex, 22, 22), col, 'matte', new THREE.Matrix4().setPosition(0, y + h * (a + b) / 2, z), lichen(seed + i * 5 + k));
    band(0.9, 0, 0.2, STONE, 0);
    band(0, 0.2, 0.8, STONE_DK, 1);
    band(0.7, 0.42, 0.56, STONE, 2);
    band(1, 0.8, 1, STONE_LT, 3);
  }
}

/** The four runs of a gallery ring, centred on z = cz. */
function ring(kit: Kit, ns: number, ew: number, cz: number, y0: number, w: number, h: number, out: number, seed: number, stage: (i: number) => number): void {
  SIDES.forEach((ry, i) => {
    const alongX = i % 2 === 0, len = alongX ? ns : ew, d = (alongX ? ew : ns) / 2 - w / 2 - out;
    run(kit, face(ry, Math.sin(ry) * d, 0, cz + Math.cos(ry) * d), len - (alongX ? out * 2 : (w + out) * 2) , y0, w, h, out, seed + i * 11, stage(i));
  });
}

/** Libraries: a long hall with a porch at each end, on its own plinth. */
function library(kit: Kit, x: number, z: number): void {
  const m = new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(x, 0, z);
  kit.box(9, 1.9, 24, x, 0.95, z, STONE_DK);
  kit.box(16, 1.6, 6, x, 0.8, z, STONE_DK);
  kit.add(new THREE.BoxGeometry(17, 4.2, 5), STONE, 'matte', on(m, 0, 4, 0), lichen(20));
  vault(kit, m, 17.6, 6, 3, 6.1);
  for (const s of [-1, 1]) {
    kit.add(new THREE.BoxGeometry(4, 3.2, 3.6), STONE, 'matte', on(m, s * 10, 3.5, 0), lichen(21));
    vault(kit, on(m, s * 10, 0, 0), 4.4, 4.4, 2.1, 5.1);
    fronton(kit, on(m, s * 12.3, 0, 0, (s * Math.PI) / 2), 4.8, 3, 4.7);
    fronton(kit, on(m, s * 8.9, 0, 0, (s * Math.PI) / 2), 6.2, 3.6, 5.8);
    kit.add(new THREE.BoxGeometry(1.5, 2.4, 0.2), SHADE, 'matte', on(m, s * 12.1, 3.1, 0, (s * Math.PI) / 2));
  }
}

export function buildAngkorWat(group: THREE.Group, buildFrac?: number): string {
  const root = new THREE.Group();
  root.name = 'angkor-wat';
  root.scale.setScalar(ICON_U);
  group.add(root);
  const kit = new Kit();
  const rising = (buildFrac ?? 1) < 0.8;
  const { outerNS, outerEW, secondNS, secondEW, bakanM } = A;

  // The court inside the outer gallery, at the level of the ground outside.
  kit.add(new THREE.BoxGeometry(outerNS - 12, 0.35, outerEW - 12, 14, 1, 16), GRASS, 'matte', new THREE.Matrix4().setPosition(0, 0.18, 0), (t) => 0.93 + rnd(t >> 1, 2) * 0.14);

  // --- Third gallery: the bas-relief walls, on a moulded base.
  for (const [w, d, x, z] of [[outerNS + 3, 11, 0, outerEW / 2 - 4], [outerNS + 3, 11, 0, -outerEW / 2 + 4], [11, outerEW - 19, outerNS / 2 - 4, 0], [11, outerEW - 19, -outerNS / 2 + 4, 0]]) {
    kit.add(courseBox(w, L1 * 0.4, d, w > d ? 40 : 3, w > d ? 3 : 40), STONE_DK, 'matte', new THREE.Matrix4().setPosition(x, L1 * 0.2, z), lichen(3));
    kit.add(courseBox(w - 1.4, L1 * 0.95, d - 1.4, w > d ? 40 : 3, w > d ? 3 : 40), STONE, 'matte', new THREE.Matrix4().setPosition(x, L1 * 0.475, z), lichen(4));
  }
  ring(kit, outerNS, outerEW, 0, L1, 4.2, 4.3, 2.8, 40, (i) => (rising ? [0.85, 0.5, 0.3, 0.6][i] : 1));
  if (!rising) {
    SIDES.forEach((ry, i) => {
      const d = (i % 2 ? outerNS : outerEW) / 2 - 3.6;
      const m = face(ry, Math.sin(ry) * d, 0, Math.cos(ry) * d);
      gopura(kit, m, L1, 5.4, 5.4, 9);
      stair(kit, on(m, 0, 0, 12.4), 5, 0, L1, 3.2);
      if (i === 0) for (const s of [-1, 1]) { // the west front is a triple gate
        gopura(kit, on(m, s * 24, 0, 0), L1, 4.8, 4.8, 7.6);
        stair(kit, on(m, s * 24, 0, 10.8), 4, 0, L1, 3);
      }
    });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) gopura(kit, new THREE.Matrix4().setPosition(sx * (outerNS / 2 - 3.9), 0, sz * (outerEW / 2 - 3.9)), L1, 5, 5, 6.6);
  }

  // --- Preah Poan, the cross-shaped cloister that climbs to the second level.
  const pz = 79;
  kit.add(new THREE.BoxGeometry(52, L1, 32), LATERITE, 'matte', new THREE.Matrix4().setPosition(0, L1 / 2, pz), lichen(5));
  if (!rising) {
    for (const x of [-20.5, 0, 20.5]) run(kit, face(Math.PI / 2, x, 0, pz), 34, L1, 3.4, 4.2, x ? 0 : 2, 60 + x);
    for (const z of [-14, 0, 14]) run(kit, face(0, 0, 0, pz + z), 44, L1, 3.4, 4.2, z ? 0 : 2, 80 + z);
    for (const sx of [-1, 1]) library(kit, sx * 67.4, 78.6);
    // The cross-shaped terrace of honour before the west gate.
    kit.add(new THREE.BoxGeometry(12, 1.95, 36, 6, 1, 14), PAVE, 'matte', new THREE.Matrix4().setPosition(0, 0.975, 139), lichen(6));
    kit.add(new THREE.BoxGeometry(30, 2.1, 12, 14, 1, 6), PAVE, 'matte', new THREE.Matrix4().setPosition(0, 1.05, 142.04), lichen(6));
    kit.box(13, 0.4, 37, 0, 2, 139, STONE_LT);
    stair(kit, face(0, 0, 0, 161.8), 7, 0, 2, 4.6);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) kit.box(0.5, 0.9, 0.5, s * 6, 2.5, 124 + i * 6, STONE);
    for (const s of [-1, 1]) kit.box(0.45, 0.45, 33, s * 6, 3.1, 139.5, STONE_LT); // the naga rail
  }

  // --- Second gallery: high blank walls on a tall moulded base.
  terrace(kit, secondNS, secondEW, Z2, 0.2, L2, 1.6, 2, 20);
  ring(kit, secondNS, secondEW, Z2, L2, 4, 4, 0, 90, (i) => (rising ? [0.5, 0.35, 0.9, 0.4][i] : 1));
  if (!rising) {
    SIDES.forEach((ry, i) => {
      const d = (i % 2 ? secondNS : secondEW) / 2 - 2;
      const m = face(ry, Math.sin(ry) * d, 0, Z2 + Math.cos(ry) * d);
      gopura(kit, m, L2, 4.6, 4.4, 5.4);
      stair(kit, on(m, 0, 0, 9.4), 3.6, 0.2, L2, 5.4);
    });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) tower(kit, sx * (secondNS / 2 - 3), Z2 + sz * (secondEW / 2 - 3), L2, 4.9, 6, L2 + 21, 0.5, 100 + sx * 3 + sz);
  }

  // --- The Bakan: the steep pyramid, its twelve stairs, and the five towers.
  terrace(kit, bakanM, bakanM, Z3, L2 - 0.4, L3, 4.4, 3, 30);
  SIDES.forEach((ry, i) => {
    const d = bakanM / 2 + (i === 0 ? 8.4 : 7);
    const m = face(ry, Math.sin(ry) * d, 0, Z3 + Math.cos(ry) * d);
    for (const x of [-25, 0, 25]) stair(kit, on(m, x, 0, 0), x ? 3.4 : 4.6, L2 - 0.2, L3, i === 0 ? 8.6 : 7.2); // the west stairs are shallower
  });
  if (rising) {
    for (const [x, z, r] of [[0, 0, 7], [1, 1, 5], [1, -1, 5], [-1, 1, 5], [-1, -1, 5]]) {
      kit.add(prism(redent(r), L3, L3 + 4 + rnd(x * 3 + z, 4) * 3), STONE, 'matte', new THREE.Matrix4().setPosition(x * 25.6, 0, Z3 + z * 25.6), lichen(33));
    }
    // An earth ramp up the back, timber staging, and blocks brought by raft.
    kit.add(slab([[0, 0], [58, 0], [0, L3]], 12), '#8a6a48', 'matte', face(Math.PI / 2, 6, 0, Z3 - bakanM / 2 - 3), () => 0.95);
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) kit.box(0.3, 13, 0.3, -9 + i * 2.2, L3 + 6.5, Z3 + s * 8.4, '#77593a');
    for (const y of [3, 7, 11]) for (const s of [-1, 1]) kit.box(19, 0.2, 1.8, 0, L3 + y, Z3 + s * 8.4, '#8d6d48');
    for (let i = 0; i < 70; i++) {
      const s = 0.8 + rnd(i, 3) * 0.9;
      kit.box(s * 2, s, s * 1.3, (rnd(i, 1) - 0.5) * 150, 0.3 + s / 2, 62 + rnd(i, 2) * 34, i % 3 ? STONE_LT : STONE, 'matte', rnd(i, 4) * 3);
    }
  } else {
    ring(kit, bakanM, bakanM, Z3, L3, 4, 3.8, 0, 130, () => 1);
    for (const ry of SIDES) { // the cross galleries to the central shrine
      run(kit, face(ry + Math.PI / 2, Math.sin(ry) * 17.5, 0, Z3 + Math.cos(ry) * 17.5), 19, L3, 3.8, 3.8, 0, 150);
      gopura(kit, face(ry, Math.sin(ry) * 28, 0, Z3 + Math.cos(ry) * 28), L3, 4.4, 4.2, 3.6);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) tower(kit, sx * 25.6, Z3 + sz * 25.6, L3, 5.3, 6.6, 49, 1, 170 + sx * 3 + sz);
    kit.add(prism(redent(9.6), L3, L3 + 3), STONE_DK, 'matte', new THREE.Matrix4().setPosition(0, 0, Z3), lichen(34));
    tower(kit, 0, Z3, L3 + 3, 7.4, 9.6, A.topM, 1, 190);
  }
  // Every stage carries the plan's full length (its scale comes from it): the
  // west steps' foot and the east stair's foot, as flat paving stones.
  kit.box(8, 0.3, 2, 0, 0.15, 162.6, PAVE);
  kit.box(6, 0.3, 2, 0, 0.15, -116.9, PAVE);
  kit.flush(root, { matte: { side: THREE.DoubleSide } });
  group.userData.selfRuined = true;
  return '#5d6b3f';
}
