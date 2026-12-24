import * as THREE from 'three';
import { Kit, rnd } from './wonderKit';
import { frustum } from './stoneParts';
import { AQUEDUCT, PONT } from '../lib/remodelDims';
import { ICON_U } from '../lib/iconDims';

/**
 * pontDuGard — the Pont du Gard on its own (three tiers), and the generic
 * two-tier aqueduct that every other aqueduct pin still uses. Both are laid
 * stone by stone in courses, with a ring of voussoirs round every arch, so
 * daylight passes through each opening.
 *
 * True metres (lib/remodelDims.ts), drawn at ICON_U units a metre. Local +X
 * runs along the bridge and +Z is its upstream face.
 *
 * The outer piers of the upper rows stand on the sides of the gorge. The model
 * cannot know the globe's ground there, so those piers run all the way down: on
 * the globe the hillside hides them, and nothing can hang in the air.
 */

const GOLD_STONE = ['#d2b98a', '#c8ad7b', '#dac59b', '#bfa574', '#cdb48a', '#b99f72'];
const GRANITE = ['#a9a196', '#b5ada0', '#9d958a', '#bab2a4', '#a39a8c', '#938c81'];
const PITOT = ['#d9cba6', '#cfc09a', '#e0d3b1', '#c9ba95'];

interface Arch { cx: number; span: number; spring: number }
interface Tier {
  x0: number; x1: number; y0: number; y1: number; depth: number; z?: number;
  arches: Arch[]; course: number; stone: number; ring: number; colours: string[]; seed: number;
  /** Share of stones left standing out for the builders' scaffolding. */
  bosses?: number;
}

/** One arcade, course by course. Each course stops short of the arches; the
 * voussoir ring, deeper than a course is high, closes the stepped edge. */
function arcade(kit: Kit, t: Tier): void {
  const rows = Math.max(1, Math.round((t.y1 - t.y0) / t.course)), ch = (t.y1 - t.y0) / rows, z = t.z ?? 0;
  const tone = (i: number, k: number) => t.colours[Math.floor(rnd(i, k) * t.colours.length)];
  for (let r = 0; r < rows; r++) {
    const y = t.y0 + r * ch;
    // What the arches leave of this course.
    const cuts: Array<[number, number]> = [];
    for (const a of t.arches) {
      const R = a.span / 2, up = y - a.spring;
      const half = up <= 0 ? R : up < R ? Math.sqrt(R * R - up * up) : up < R + ch * 0.4 ? 0 : -1;
      if (half > 0) cuts.push([a.cx - half, a.cx + half]);
    }
    let x = t.x0;
    const runs: Array<[number, number]> = [];
    for (const [c0, c1] of cuts) { if (c0 > x + 0.05) runs.push([x, c0]); x = Math.max(x, c1); }
    if (t.x1 > x + 0.05) runs.push([x, t.x1]);
    for (const [a, b] of runs) {
      const n = Math.max(1, Math.round((b - a) / t.stone)), w = (b - a) / n;
      for (let k = 0; k < n; k++) {
        const id = r * 977 + Math.round((a + k * w) * 13) + t.seed * 7919;
        const proud = (rnd(id, 2) - 0.5) * 0.14; // the faces are not dressed flush
        // Break the joints between courses, except at the ends of a run.
        const shift = (r % 2 ? 0.25 : -0.25) * w;
        const l = k === 0 ? a : a + k * w + shift, rr = k === n - 1 ? b : a + (k + 1) * w + shift;
        kit.box(rr - l, ch, t.depth + proud, (l + rr) / 2, y + ch / 2, z, tone(id, 1));
        if (t.bosses && k > 0 && k < n - 1 && rnd(id, 5) < t.bosses) {
          for (const s of [-1, 1]) kit.box(0.5, 0.45, 0.6, (l + rr) / 2, y + ch * 0.6, z + s * (t.depth / 2 + 0.2), tone(id, 6));
        }
      }
    }
  }
  t.arches.forEach((a, i) => voussoirs(kit, a, t, i));
}

/** The ring of wedge stones, a little proud of both faces. */
function voussoirs(kit: Kit, a: Arch, t: Tier, i: number): void {
  const R = a.span / 2, n = Math.max(9, 2 * Math.round((Math.PI * R) / 2.9) + 1), d = t.depth / 2 + 0.16, z = t.z ?? 0;
  for (let k = 0; k < n; k++) {
    const a0 = (k / n) * Math.PI, a1 = ((k + 1) / n) * Math.PI;
    const s = new THREE.Shape([[R, a0], [R + t.ring, a0], [R + t.ring, a1], [R, a1]].map(([r, q]) => new THREE.Vector2(Math.cos(q) * r, Math.sin(q) * r)));
    const g = new THREE.ExtrudeGeometry(s, { depth: d * 2, bevelEnabled: false });
    g.translate(a.cx, a.spring, z - d);
    kit.add(g, t.colours[Math.floor(rnd(k + i * 53, t.seed + 9) * t.colours.length)], 'matte', undefined, () => (k % 2 ? 1.05 : 0.93));
  }
}

/** A moulded band along the top of a tier. */
function cornice(kit: Kit, x0: number, x1: number, y: number, depth: number, h: number, colour: string, z = 0): void {
  kit.box(x1 - x0, h * 0.55, depth + 0.5, (x0 + x1) / 2, y + h * 0.275, z, colour);
  kit.box(x1 - x0, h * 0.45, depth + 0.9, (x0 + x1) / 2, y + h * 0.775, z, colour);
}

/** Impost mouldings: the ledge each arch springs from. */
function imposts(kit: Kit, arches: Arch[], x0: number, x1: number, depth: number, colour: string, z = 0): void {
  const edges = arches.map((a) => [a.cx - a.span / 2, a.cx + a.span / 2, a.spring] as const);
  for (let i = 0; i <= edges.length; i++) {
    const l = i === 0 ? x0 : edges[i - 1][1], r = i === edges.length ? x1 : edges[i][0];
    // Neighbouring arches of different span spring at different heights.
    for (const [x, y] of [[l, edges[i - 1]?.[2]], [r, edges[i]?.[2]]] as const) {
      if (y == null) continue;
      const w = Math.min(1.3, (r - l) / 2), s = x === l ? 1 : -1;
      kit.box(w + 0.35, 0.55, depth + 0.6, x + s * (w / 2 - 0.175), y - 0.27, z, colour);
    }
  }
}

/** The covered water channel (specus): two walls and a lid of slabs. */
function channel(kit: Kit, x0: number, x1: number, y: number, depth: number, colours: string[], broken: number, seed: number): number {
  const wallH = 1.75, inner = 1.2, wall = (depth - inner) / 2 - 0.15, n = Math.round((x1 - x0) / 2.6), w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * w, c = colours[Math.floor(rnd(i, seed) * colours.length)];
    for (const s of [-1, 1]) kit.box(w, wallH, wall + (rnd(i, seed + s) - 0.5) * 0.08, x, y + wallH / 2, s * (inner / 2 + wall / 2), c);
    if (rnd(Math.floor(i / 3), seed + 4) >= broken) kit.box(w - 0.05, 0.36, depth + 0.3, x, y + wallH + 0.18, 0, c);
  }
  kit.box(x1 - x0, 0.12, inner, (x0 + x1) / 2, y + 0.06, 0, '#8d8068'); // the lime-crusted floor
  return y + wallH + 0.36;
}

/** The six lower arches, and where each stands. */
export function pontLowerArches(): Arch[] {
  const pier = (PONT.lowM - PONT.spans.reduce((s, x) => s + x, 0)) / (PONT.lowArches - 1);
  let x = -PONT.lowM / 2;
  return PONT.spans.map((span) => { const cx = x + span / 2; x += span + pier; return { cx, span, spring: PONT.lowH - 1.9 - span / 2 }; });
}

/** The eleven middle arches: one over each lower arch, and the rest on the banks. */
export function pontMiddleArches(): Arch[] {
  const y = PONT.lowH, over = pontLowerArches().map((a) => ({ ...a, spring: y + PONT.midH - 1.9 - a.span / 2 }));
  const bank = (PONT.midM - PONT.lowM) / (PONT.midArches - PONT.lowArches), span = bank - 4.4;
  const at = (cx: number): Arch => ({ cx, span, spring: y + PONT.midH - 1.9 - span / 2 });
  const nw = Array.from({ length: PONT.midExtraNW }, (_, i) => at(-PONT.lowM / 2 - (PONT.midExtraNW - i - 0.5) * bank));
  const se = Array.from({ length: PONT.midExtraSE }, (_, i) => at(PONT.lowM / 2 + (i + 0.5) * bank));
  return [...nw, ...over, ...se];
}

/** The thirty-five small upper arches. */
export function pontUpperArches(): Arch[] {
  const bay = PONT.topM / PONT.topArches, y = PONT.lowH + PONT.midH;
  return Array.from({ length: PONT.topArches }, (_, i) => ({ cx: -PONT.topM / 2 + (i + 0.5) * bay, span: 4.8, spring: y + 1.6 }));
}

/** `roman`: as built, before the road bridge of 1743-47 was set against it. */
export function buildPontDuGard(group: THREE.Group, roman: boolean): string {
  const kit = new Kit();
  const low = pontLowerArches(), mid = pontMiddleArches(), top = pontUpperArches();
  const L = PONT.lowM / 2, foot = 4.5, y1 = PONT.lowH, y2 = y1 + PONT.midH;
  const m0 = -L - (PONT.midExtraNW * (PONT.midM - PONT.lowM)) / 5, m1 = m0 + PONT.midM;
  const band = '#b79c6c';

  arcade(kit, { x0: -L - foot, x1: L + foot, y0: 0, y1: y1 - 0.8, depth: PONT.lowD, arches: low, course: 1.15, stone: 2.7, ring: 1.6, colours: GOLD_STONE, seed: 1, bosses: 0.05 });
  imposts(kit, low, -L - foot, L + foot, PONT.lowD, band);
  cornice(kit, -L - foot, L + foot, y1 - 0.8, PONT.lowD, 0.8, band);
  arcade(kit, { x0: m0, x1: m1, y0: y1, y1: y2 - 0.7, depth: PONT.midD, arches: mid, course: 1.1, stone: 2.5, ring: 1.55, colours: GOLD_STONE, seed: 2, bosses: 0.06 });
  imposts(kit, mid, m0, m1, PONT.midD, band);
  cornice(kit, m0, m1, y2 - 0.7, PONT.midD, 0.7, band);
  const topY = PONT.heightM - 2.11;
  arcade(kit, { x0: -PONT.topM / 2, x1: PONT.topM / 2, y0: y2, y1: topY - 0.35, depth: PONT.topD, arches: top, course: 0.85, stone: 2, ring: 0.75, colours: GOLD_STONE, seed: 3 });
  kit.box(PONT.topM, 0.35, PONT.topD + 0.45, 0, topY - 0.175, 0, band);
  channel(kit, -PONT.topM / 2, PONT.topM / 2, topY, PONT.topD, GOLD_STONE, roman ? 0 : 0.16, 21);

  // The piers on the banks, down to the rock wherever the hillside lies.
  const edge = (a: Arch, s: number) => a.cx + (s * a.span) / 2;
  const piers: Array<[number, number]> = [[-PONT.topM / 2, edge(mid[0], -1)]];
  for (let i = 1; i < PONT.midExtraNW; i++) piers.push([edge(mid[i - 1], 1), edge(mid[i], -1)]);
  for (let i = mid.length - PONT.midExtraSE + 1; i < mid.length; i++) piers.push([edge(mid[i - 1], 1), edge(mid[i], -1)]);
  piers.push([edge(mid[mid.length - 1], 1), PONT.topM / 2]);
  piers.forEach(([a, b], i) => kit.masonry(b - a, PONT.midD + 0.3, (a + b) / 2, 0, 0, i === 0 || i === piers.length - 1 ? y2 : y1, '#c0a676', 1.15, 'matte', 60 + i));

  // Cutwaters on the river piers, pointing upstream (and down, once Pitot's road is there).
  for (let i = 1; i < low.length; i++) {
    const x0 = edge(low[i - 1], 1), x1 = edge(low[i], -1), w = x1 - x0, h = Math.min(low[i - 1].spring, low[i].spring) - 0.8;
    for (const s of roman ? [1] : [1, -1]) {
      const z = s > 0 ? PONT.lowD / 2 : -PONT.lowD / 2 - PONT.roadD, tip = s * 3.4;
      const nose = (lift: number, len: number, g = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [0, len]].map(([p, q]) => new THREE.Vector2(p, q)))) =>
        new THREE.ExtrudeGeometry(g, { depth: lift, bevelEnabled: false }).rotateX(-Math.PI / 2); // points to −Z
      const rows = Math.round(h / 1.15);
      for (let r = 0; r < rows; r++) {
        const g = nose(h / rows, Math.abs(tip));
        if (s > 0) g.rotateY(Math.PI);
        kit.add(g, (s > 0 ? GOLD_STONE : PITOT)[Math.floor(rnd(r + i * 9, 31 + s) * 4)], 'matte', new THREE.Matrix4().makeTranslation((x0 + x1) / 2, (r * h) / rows, z));
      }
      const cap = new THREE.BufferGeometry(); // the sloping hood that sheds the flood
      const A = [-w / 2, 0, 0], B = [w / 2, 0, 0], T = [0, 0, tip], P = [0, 2.6, 0];
      cap.setAttribute('position', new THREE.Float32BufferAttribute((s > 0 ? [...A, ...T, ...P, ...T, ...B, ...P] : [...A, ...P, ...T, ...T, ...P, ...B]), 3));
      cap.computeVertexNormals();
      kit.add(cap, band, 'matte', new THREE.Matrix4().makeTranslation((x0 + x1) / 2, h, z));
    }
  }

  if (!roman) {
    // Henri Pitot's road bridge, its arches set against the Roman ones.
    const z = -PONT.lowD / 2 - PONT.roadD / 2;
    arcade(kit, { x0: -L - foot, x1: L + foot, y0: 0, y1: y1 - 0.9, depth: PONT.roadD, z, arches: low, course: 1.15, stone: 2.7, ring: 1.3, colours: PITOT, seed: 5 });
    kit.box(PONT.lowM + foot * 2, 0.5, PONT.roadD + 0.5, 0, y1 - 0.65, z - 0.25, '#c4b48d');
    kit.box(PONT.lowM + foot * 2, 0.4, PONT.roadD, 0, y1 - 0.2, z, '#b9ad93'); // the roadway
    kit.box(PONT.lowM + foot * 2, 1.15, 0.5, 0, y1 + 0.5, z - PONT.roadD / 2 + 0.1, '#d3c5a0'); // the parapet
  }

  const root = new THREE.Group();
  root.scale.setScalar(ICON_U);
  kit.flush(root);
  gorge(root, m0, m1);
  group.add(root);
  return '#77775a';
}

/** The gorge's sides and the Gardon, for the viewer only: the globe has its own. */
function gorge(root: THREE.Object3D, m0: number, m1: number): void {
  const kit = new Kit(), half = PONT.topM / 2, d = 74;
  for (const [end, foot, s] of [[-half, m0 + 52, -1], [half, m1 - 32, 1]] as const) {
    // Four benches of rock, each a little further back than the one below.
    for (let k = 0; k < 4; k++) {
      const y = k * 10.5, inner = foot + s * k * 9, w = Math.abs(end - inner);
      if (w < 1) continue;
      const g = frustum(w, d, Math.max(1, w - 6), d - 3, 11);
      g.translate((s < 0 ? end + w / 2 - 0 : end - w / 2), 0, 0);
      kit.add(g, k % 2 ? '#7d7f5a' : '#8b8767', 'matte', new THREE.Matrix4().makeTranslation(0, y, 0));
    }
  }
  const x0 = -PONT.lowM / 2 - 2, x1 = PONT.lowM / 2 + 2;
  kit.box((x1 - x0) * 0.62, 0.12, d, (x0 + x1) / 2 + 12, 0.06, 0, '#4b7a7c');
  for (const m of kit.flush(root)) { m.userData.viewerOnly = true; m.name = 'viewer-gorge'; }
}

/** The generic aqueduct: two tiers of tall, narrow arches in grey granite. */
export function buildAqueduct(group: THREE.Group): string {
  const kit = new Kit(), A = AQUEDUCT, bay = A.extentM / A.bays, half = A.extentM / 2;
  const arches = (span: number, y1: number): Arch[] => Array.from({ length: A.bays }, (_, i) => ({ cx: -half + (i + 0.5) * bay, span, spring: y1 - span / 2 }));
  const low = arches(5.2, A.lowH - 1.2), y1 = A.lowH, y2 = y1 + A.topH - 2.6;
  const top = arches(5.5, y2 - 1.0), band = '#8f887b';
  arcade(kit, { x0: -half, x1: half, y0: 0, y1: y1 - 0.55, depth: A.depth, arches: low, course: 1.05, stone: 1.5, ring: 1.15, colours: GRANITE, seed: 11 });
  // Each pier steps in twice as it rises, on a moulded band.
  for (let i = 0; i <= A.bays; i++) {
    const x = Math.min(half - 0.7, Math.max(-half + 0.7, -half + i * bay)), w = i === 0 || i === A.bays ? 1.4 : 2.8;
    for (const [h, grow] of [[4.2, 0.7], [8.6, 0.35]] as const) {
      const wide = i === 0 || i === A.bays ? w : w + grow;
      kit.masonry(wide, A.depth + grow * 2, x, 0, 0, h, '#a59d91', 1.05, 'matte', i * 3 + h);
      kit.box(wide + (i === 0 || i === A.bays ? 0 : 0.3), 0.4, A.depth + grow * 2 + 0.4, x, h + 0.2, 0, band);
    }
  }
  imposts(kit, low, -half, half, A.depth, band);
  cornice(kit, -half, half, y1 - 0.55, A.depth, 0.55, band);
  arcade(kit, { x0: -half, x1: half, y0: y1, y1: y2 - 0.4, depth: A.depth - 0.7, arches: top, course: 0.95, stone: 1.4, ring: 0.8, colours: GRANITE, seed: 12 });
  imposts(kit, top, -half, half, A.depth - 0.7, band);
  kit.box(A.extentM, 0.4, A.depth - 0.2, 0, y2 - 0.2, 0, band);
  channel(kit, -half, half, y2, A.depth - 0.7, GRANITE, 0.12, 41);
  const root = new THREE.Group();
  root.scale.setScalar(ICON_U);
  kit.flush(root);
  group.add(root);
  return '#7a7a55';
}

