import * as THREE from 'three';
import PLAN from '../data/tower-of-london-plan.json';
import { Kit, rnd } from './wonderKit';
import { arch, prism, rect, slab, type Pt } from './iconParts';
import { battlements, boxOn, clipRing, edgeFrame, frustum, outward, paneOn, wallRing } from './stoneParts';
import { obb, type OsmPart, type P2 } from './osmSite';
import { ICON_U } from '../lib/iconDims';

/**
 * towerOfLondon — the 'tower-of-london' model rebuilt on the real plan: both
 * curtain walls with their true bends, every tower on its own footprint, and
 * the gatehouses (Middle, Byward, Bloody Tower, and St Thomas's Tower over
 * Traitors' Gate) with passages cut right through them.
 *
 * The globe's own pin uses towerOfLondonSite.ts (nine dated stages, same plan).
 * This one is what the Workshop opens as 'Tower of London (White Tower)'.
 *
 * PLAN. OpenStreetMap outlines, heights and build years already in the repo
 * (src/data/tower-of-london-plan.json, ODbL). JUDGED: the passages' width and
 * height, windows, arrow loops, battlements, the timber fort of the 1070s, the
 * causeway, and any height OpenStreetMap leaves out (14 m for a tower).
 *
 * Frame: metres round the pin (51.5081 N, 0.0759 W), +X east, −Z north.
 */

const RAG = '#bdb39d', RAG_DK = '#a79d88', DRESS = '#d6ccb6', KEEP = '#d2cab7', KEEP_TRIM = '#e6dfce';
const LEAD = '#87919a', SLATE = '#5d646b', TILE = '#93604a', BRICK = '#a9775a', PLASTER = '#d9cfb8';
const GLASS = '#2c3036', LOOP = '#25262a', OAK = '#5b4531', EARTH = '#75654a', GOLD = '#c9a64b', WATER = '#4d6a73';
const PARTS = PLAN.parts as OsmPart[];

/** A plan ring in the model's (x, z): z runs south. */
const xz = (r: number[][]): Pt[] => r.map(([x, y]) => [x, -y]);

/** The five stages of the old model, by build fraction, as the year each shows. */
export function towerOfLondonStageYear(buildFrac: number | undefined): number {
  const f = buildFrac ?? 1;
  return f < 0.18 ? 1070 : f < 0.42 ? 1100 : f < 0.66 ? 1240 : f < 0.88 ? 1285 : 2026;
}

interface Gate {
  ids: number[];
  /** A point on the passage's axis and the way it runs, in plan metres. */
  p: P2; dir: P2; half: number; h: number;
  /** Where its two mouths stand along the axis, and how the arch rises. */
  mouths: number[]; rise: number;
  portcullis?: boolean;
}
const AXIS: P2 = [0.925, -0.38];
export const GATES: Record<string, Gate> = {
  'Middle Tower': { ids: [933458087, 933458088, 933458089], p: [-180.2, -12.6], dir: AXIS, half: 1.9, h: 4.6, mouths: [1.2, 8.4], rise: 1.7, portcullis: true },
  'Byward Tower': { ids: [933458085, 933458083, 933458081, 933458082], p: [-143, -31], dir: AXIS, half: 1.9, h: 5, mouths: [1.4, 11], rise: 1.7, portcullis: true },
  'Bloody Tower': { ids: [933937202], p: [-62.6, -44.1], dir: [-0.385, -0.923], half: 1.8, h: 5, mouths: [0.3, 11.4], rise: 1.6, portcullis: true },
  // The water gate: one broad flat arch to the river, under the king's hall.
  "Traitors' Gate": { ids: [933458078], p: [-74.4, -73.2], dir: [-0.37, -0.929], half: 6, h: 4.4, mouths: [5.2], rise: 1.6 },
};

/** Arrow loops at an even pitch round a ring, on the edges long enough to carry one. */
function loops(kit: Kit, ring: Pt[], y: number, pitch: number, h = 2): void {
  const r = outward(ring);
  let next = pitch / 2, done = 0;
  r.forEach((a, i) => {
    const b = r[(i + 1) % r.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (; next < done + len; next += pitch) {
      if (len < 0.7) continue;
      const m = edgeFrame(a, b, y), x = len < pitch ? 0 : len / 2 - (next - done);
      boxOn(kit, m, 0.8, h + 0.5, 0.12, x, 0, 0.03, DRESS);
      paneOn(kit, m, 0.24, h, x, 0, 0.11, LOOP);
      paneOn(kit, m, 0.72, 0.24, x, h * 0.12, 0.112, LOOP);
    }
    done += len;
  });
}

/** Round-headed windows in rows along every edge longer than `min`. */
function windows(kit: Kit, ring: Pt[], ys: number[], pitch: number, w: number, h: number, min = 4, trim = DRESS): void {
  const r = outward(ring);
  r.forEach((a, i) => {
    const b = r[(i + 1) % r.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < min) return;
    const m = edgeFrame(a, b), n = Math.max(1, Math.floor(len / pitch));
    for (let k = 0; k < n; k++) for (const y of ys) {
      const x = -len / 2 + ((k + 0.5) * len) / n;
      boxOn(kit, m, w + 0.5, h + 0.4, 0.14, x, y + h / 2, 0.04, trim);
      paneOn(kit, m, w, h, x, y + h / 2, 0.13, GLASS);
      boxOn(kit, m, w, 0.1, 0.05, x, y + h * 0.55, 0.13, trim);
      boxOn(kit, m, 0.1, h, 0.05, x, y + h / 2, 0.13, trim);
    }
  });
}

/** A pitched roof over a ring's oriented box. */
function pitched(kit: Kit, r: number[][], y: number, h: number, hip: boolean, color: string, wall: string): void {
  const o = obb(r as P2[]), m = new THREE.Matrix4().makeRotationY(o.ang).setPosition(o.c[0], y, -o.c[1]);
  const L = o.hl * 2 + 0.5, W = o.hw * 2 + 0.7;
  if (hip) { kit.add(frustum(L, W, Math.max(0.1, L - W), 0.12, h), color, 'matte', m); return; }
  kit.add(slab([[-W / 2, 0], [W / 2, 0], [0, h]], L), color, 'matte', m.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(L / 2, 0, 0)));
  for (const s of [-1, 1]) kit.add(slab([[-W / 2 + 0.4, 0], [W / 2 - 0.4, 0], [0, h - 0.3]], 0.1), wall, 'matte',
    m.clone().multiply(new THREE.Matrix4().makeRotationY((s * Math.PI) / 2).setPosition(s * (L / 2 + 0.05), 0, 0)));
}

/** Raise a ring with a gate passage cut through its foot. */
function gatedRing(kit: Kit, ring: Pt[], y1: number, g: Gate, seed: number): void {
  const n: Pt = [g.dir[1], g.dir[0]]; // across the passage, in (x, z)
  const c = g.p[0] * n[0] - g.p[1] * n[1];
  for (const s of [1, -1] as const) {
    const part = clipRing(ring, [n[0] * s, n[1] * s], c * s + g.half);
    if (part.length > 2) wallRing(kit, part, 0, g.h, RAG, 1.3, seed + s, 0.5, null);
  }
  wallRing(kit, ring, g.h, y1, RAG, 1.3, seed);
  // The soffit over the passage.
  const soffit = prism(ring.map(([x, z]) => [x, z] as Pt), g.h - 0.02, g.h);
  kit.add(soffit, RAG_DK);
}

/** The arched mouths of a passage, with a portcullis hung in the outer one. */
function gateMouths(kit: Kit, g: Gate): void {
  g.mouths.forEach((t, i) => {
    const out = i === 0 && g.mouths.length > 1 ? -1 : 1; // which way this mouth looks
    const x = g.p[0] + g.dir[0] * t, y = g.p[1] + g.dir[1] * t;
    const m = new THREE.Matrix4().makeRotationY(Math.atan2(out * g.dir[0], -out * g.dir[1])).setPosition(x, 0, -y);
    const w = g.half * 2, spring = g.h - g.rise - 0.35, kind = g.half > 3 ? 'round' as const : 'pointed' as const;
    kit.add(slab(rect(0, 0, w + 0.3, g.h), 0.8, [arch(0, 0.05, w - 0.1, spring, g.rise, kind, 14)]), RAG_DK, 'matte', m);
    kit.add(slab(arch(0, 0.03, w + 0.8, spring, g.rise + 0.45, kind, 14), 0.35, [arch(0, 0.07, w - 0.1, spring, g.rise, kind, 14)]), DRESS, 'matte', m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.3)));
    const bars = g.portcullis && i === 0;
    if (bars || g.half > 3) { // a portcullis half raised, or the water gate's timber leaves
      const lo = bars ? spring * 0.62 : 0.2, n = Math.round(w / (bars ? 0.55 : 0.8));
      for (let k = 1; k < n; k++) boxOn(kit, m, 0.13, g.h - 0.5 - lo, 0.13, -w / 2 + (k * w) / n, (g.h - 0.5 + lo) / 2, -1, OAK);
      for (let k = 0; k < 4; k++) boxOn(kit, m, w, 0.13, 0.16, 0, lo + 0.4 + k * ((g.h - lo - 0.9) / 4), -1, OAK);
    }
  });
}

/** Everything castle-built: a battered wall, loops, a string course, battlements. */
function castlePart(kit: Kit, p: OsmPart, ring: Pt[], seed: number): void {
  const y0 = p.mh ?? 0, tower = p.k === 'tower', top = p.h, gate = Object.values(GATES).find((g) => g.ids.includes(p.id));
  const size = obb(p.r as P2[]), small = size.hl < 2.2;
  if (gate && y0 < gate.h) gatedRing(kit, ring, top, gate, seed);
  else wallRing(kit, ring, y0, top, tower ? RAG : '#b4aa94', 1.3, seed, tower && y0 === 0 && !small ? 1 : y0 === 0 && !small ? 0.45 : 0);
  if (p.k === 'ruin') return;
  if (p.roof === 'gabled' || p.roof === 'hipped') { pitched(kit, p.r, top, Math.max(1.4, p.rh ?? 2), p.roof === 'hipped', TILE, PLASTER); return; }
  if (size.hw > 0.9) battlements(kit, ring, top, tower ? RAG : '#b4aa94', DRESS, tower ? { merlon: 1.35, gap: 0.95 } : { merlon: 1.7, gap: 1.1 });
  if (tower && !small) {
    const band = outward(ring).map(([x, z]) => { const dx = x - size.c[0], dz = z + size.c[1], d = Math.hypot(dx, dz) || 1; return [x + (dx / d) * 0.22, z + (dz / d) * 0.22] as Pt; });
    wallRing(kit, band, top - 0.5, top - 0.1, DRESS, 0.4, seed);
    if (top - y0 > 7) { loops(kit, ring, y0 + (gate ? gate.h + 1.6 : 3.4), 4.6); loops(kit, ring, top - 3, 5.4, 1.7); }
    // A lead roof just inside the wall-walk.
    if (size.hl > 3) kit.shaft(Math.min(size.hw, size.hl) * 0.72, 0.4, top, top + 0.9, 10, size.c[0], -size.c[1], '#6d6b66');
  } else if (!tower && size.hl > 5) loops(kit, ring, y0 + (top - y0) * 0.55, 7.5, 1.6);
}

/** A house, chapel or barrack: windows by storey under a tiled or leaded roof. */
function house(kit: Kit, p: OsmPart, ring: Pt[], seed: number): void {
  const y0 = p.mh ?? 0, rh = p.roof ? Math.max(1.6, p.rh ?? 2.5) : 0, eaves = p.roof ? p.h - Math.min(p.rh ?? 0, p.h - y0 - 2) : p.h;
  const barrack = p.in === 'Waterloo Block', chapel = p.k === 'chapel', o = obb(p.r as P2[]);
  const wall = barrack || chapel ? DRESS : p.f < 1650 ? PLASTER : BRICK;
  wallRing(kit, ring, y0, eaves, wall, 1.6, seed, 0, p.roof ? SLATE : LEAD, 'matte', 0.03);
  const n = Math.max(1, Math.floor((eaves - y0) / 3.6));
  if (eaves - y0 > 3) windows(kit, ring, Array.from({ length: n }, (_, i) => y0 + 1.1 + i * 3.6), chapel ? 4 : 3.3, chapel ? 1.7 : 1.1, chapel ? 3.4 : 1.9, 3);
  if (p.roof && p.roof !== 'pyramidal') pitched(kit, p.r, eaves, Math.max(rh, o.hw * 0.7), p.roof !== 'gabled', barrack || chapel ? SLATE : TILE, wall);
  else if (barrack && o.hw > 1.5) battlements(kit, ring, eaves, wall, DRESS, { merlon: 1.2, gap: 0.9, h: 0.7 });
  if (!barrack && !chapel && o.hl > 3 && p.roof) { // chimney stacks
    for (const s of o.hl > 8 ? [-1, 0, 1] : [1]) {
      const x = o.c[0] + Math.cos(o.ang) * s * o.hl * 0.7, y = o.c[1] + Math.sin(o.ang) * s * o.hl * 0.7;
      kit.box(1.3, 3.2, 0.9, x, eaves + o.hw * 0.7 + 0.4, -y, BRICK, 'matte', o.ang);
    }
  }
}

/** The White Tower: pilaster buttresses, paired windows, four capped turrets. */
function whiteTower(kit: Kit, year: number): void {
  const get = (id: number) => PARTS.find((p) => p.id === id)!;
  const body = get(932808903), ring = outward(xz(body.r)), top = body.h, capped = year >= 1532;
  const face = year < 1240 ? '#cbc2ae' : KEEP;
  wallRing(kit, ring, 0, top, face, 1.05, 77, 0, LEAD, 'matte', 0.05);
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 6) return;
    const m = edgeFrame(a, b), n = Math.max(1, Math.round(len / 6.2)), bay = len / n;
    boxOn(kit, m, len, 2.4, 1, 0, 1.2, 0.3, face);
    for (const y of [7.4, 13.6]) boxOn(kit, m, len, 0.3, 0.3, 0, y, 0.1, KEEP_TRIM);
    for (let k = 0; k <= n; k++) { // shallow buttresses the full height
      const x = Math.max(-len / 2 + 0.6, Math.min(len / 2 - 0.6, -len / 2 + k * bay));
      boxOn(kit, m, 1.25, top - 1.2, 0.75, x, (top - 1.2) / 2, 0.3, KEEP_TRIM);
    }
    for (let k = 0; k < n; k++) {
      const x = -len / 2 + (k + 0.5) * bay;
      for (const [y, w, h] of [[4.2, 1, 1.7], [9.1, 1.7, 3], [15.2, 1.7, 3.2]] as const) {
        const hole = arch(0, 0, w, h - w / 2, w / 2, 'round', 8), at = m.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, 0));
        kit.add(slab(arch(0, -0.25, w + 0.7, h - w / 2 + 0.25, w / 2 + 0.35, 'round', 8), 0.3), KEEP_TRIM, 'matte', at.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.17)));
        kit.add(new THREE.ShapeGeometry(new THREE.Shape(hole.map(([p, q]) => new THREE.Vector2(p, q)))), GLASS, 'matte', at.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.2)));
        if (y > 5) boxOn(kit, at, 0.14, h, 0.1, 0, h / 2, 0.2, KEEP_TRIM);
      }
    }
  });
  battlements(kit, ring, top, face, KEEP_TRIM, { merlon: 1.7, gap: 1.2, h: 1.1, sill: 0.8, thick: 0.8 });
  for (const id of [932980671, 932980672]) { const p = get(id); pitched(kit, p.r, top + 0.1, 1.6, false, LEAD, LEAD); }
  // The four turrets on their own footprints (the north-east one is round).
  for (const id of [717251841, 717251842, 717251843, 717251844]) {
    const p = get(id), r = xz(p.r), o = obb(p.r as P2[]), y1 = 29.6, round = p.r.length > 10, R = Math.max(o.hl, o.hw);
    wallRing(kit, r, 0, y1, face, 1.05, id % 90, 0, LEAD, 'matte', 0.05);
    windows(kit, r, [24.4], round ? 3 : 4, 0.9, 2.4, round ? 1 : 3, KEEP_TRIM);
    if (round) for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; kit.box(0.6, 2.4, 0.2, o.c[0] + Math.cos(a) * (R + 0.02), 25.4, -o.c[1] + Math.sin(a) * (R + 0.02), GLASS, 'matte', Math.PI / 2 - a); }
    battlements(kit, r, y1, face, KEEP_TRIM, { merlon: 0.95, gap: 0.7, h: 0.7, sill: 0.45, thick: 0.4 });
    if (capped) { // Henry VIII's onion-shaped lead caps, with gilt weathervanes
      const cap = [[1.02, 0], [1.05, 0.3], [0.98, 0.75], [0.78, 1.25], [0.5, 1.7], [0.24, 2.15], [0.1, 2.7], [0, 3.1]].map(([x, y]) => new THREE.Vector2(x * R * 0.86, y * 1.35));
      kit.add(new THREE.LatheGeometry(cap, 18), LEAD, 'metal', new THREE.Matrix4().makeTranslation(o.c[0], y1 + 0.3, -o.c[1]));
      kit.put(new THREE.SphereGeometry(0.32, 10, 8), GOLD, 'gold', o.c[0], y1 + 4.7, -o.c[1]);
      kit.box(0.09, 2.6, 0.09, o.c[0], y1 + 6, -o.c[1], GOLD, 'gold');
      kit.box(1.3, 0.75, 0.07, o.c[0] + 0.6, y1 + 6.6, -o.c[1], GOLD, 'gold', 0.5);
    } else kit.add(new THREE.ConeGeometry(R * 0.95, 2.2, round ? 16 : 4), SLATE, 'matte', new THREE.Matrix4().makeRotationY(-o.ang + Math.PI / 4).setPosition(o.c[0], y1 + 1.4, -o.c[1]));
  }
  // The timber stair to the first-floor door on the south side.
  for (const id of [932980673, 932980674, 932980675, 932980676, 932980677, 932980678]) { const p = get(id); wallRing(kit, xz(p.r), 0, p.h, OAK, 0.4, id % 50); }
}

/** 1070s: ditch, bank and palisade in the corner of the Roman city wall. */
function timberFort(kit: Kit): void {
  const cx = -12, cz = 4, R = 38, n = 150;
  for (let i = 0; i < n; i++) { // a palisade from the city wall round to the river
    const a = ((70 + (i / n) * 230) * Math.PI) / 180, x = cx - Math.cos(a) * -R, z = cz - Math.sin(a) * R;
    kit.put(new THREE.CylinderGeometry(0.42, 0.42, 3.6 + rnd(i, 3) * 0.5, 6), i % 3 ? OAK : '#6b523a', 'matte', x, 3.2, z);
    kit.put(new THREE.ConeGeometry(0.42, 0.7, 6), '#7a6045', 'matte', x, 5.4 + rnd(i, 3) * 0.25, z);
    if (i % 3 === 0) kit.add(frustum(6.6, 2.7, 3, 2.7, 1.8), i % 2 ? EARTH : '#6d6a45', 'matte', new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, z));
  }
  const hall = (x: number, z: number, w: number, d: number, h: number, ry: number) => {
    const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z);
    boxOn(kit, m, w, h, d, 0, h / 2, 0, PLASTER);
    for (let k = 0; k <= Math.round(w / 2.6); k++) for (const s of [-1, 1]) boxOn(kit, m, 0.35, h, 0.2, -w / 2 + (k * w) / Math.round(w / 2.6), h / 2, (s * d) / 2, OAK);
    kit.add(slab([[-d / 2 - 0.8, 0], [d / 2 + 0.8, 0], [0, d * 0.62]], w + 1.4), '#8a7448', 'matte', m.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(w / 2 + 0.7, h, 0)));
  };
  hall(cx + 4, cz - 4, 22, 9, 4.4, 0.25); hall(cx - 16, cz + 12, 11, 6, 3.2, 1.2); hall(cx + 16, cz + 14, 10, 6, 3.2, -0.2);
  // A timber gate tower on the west side.
  const g = new THREE.Matrix4().makeRotationY(0.35).setPosition(cx - R + 0.5, 0, cz - 6);
  for (const x of [-2.6, 2.6]) for (const z of [-2.6, 2.6]) boxOn(kit, g, 0.7, 9, 0.7, x, 4.5, z, OAK);
  boxOn(kit, g, 6.4, 3.4, 6.4, 0, 7.3, 0, '#6b523a');
  kit.add(frustum(7.4, 7.4, 0.1, 0.1, 3.4), '#8a7448', 'matte', g.clone().multiply(new THREE.Matrix4().makeTranslation(0, 9, 0)));
  // The Roman city wall it was set against: banded with courses of red tile.
  kit.masonry(2.7, 128, cx + R + 4, cz - 8, 0, 6.2, '#b9ad94', 0.8, 'matte', 88);
  for (const y of [1.6, 3.4, 5.2]) kit.box(2.8, 0.3, 128.1, cx + R + 4, y, cz - 8, '#a4694d');
  for (const z of [-52, -18, 26]) kit.shaft(3.6, 3.4, 0, 8, 14, cx + R + 6.4, cz + z, '#b3a78f', 0.8, 'matte', z);
}

export function buildTowerOfLondon(group: THREE.Group, year: number): string {
  const kit = new Kit(), root = new THREE.Group();
  if (year < 1078) timberFort(kit);
  else {
    whiteTower(kit, year);
    if (year < 1200) palisade(kit);
    PARTS.forEach((p, i) => {
      if (p.k === 'keep' || p.f > year || (p.u != null && year >= p.u)) return;
      const ring = xz(p.r);
      if (p.k === 'castle' || p.k === 'tower' || p.k === 'ruin') castlePart(kit, p, ring, i * 7);
      else if (p.k !== 'roof') house(kit, p, ring, i * 7);
      else wallRing(kit, ring, Math.max(0, p.h - 0.6), p.h, SLATE, 0.6, i);
    });
    if (year >= 1280) {
      Object.values(GATES).forEach((g) => gateMouths(kit, g));
      causeway(kit);
    } else if (year >= 1240) gateMouths(kit, GATES['Bloody Tower']);
    // Edward I's moat held water until 1843.
    if (year >= 1285 && year < 1843) kit.add(prism(xz(PLAN.ditch), 0.05, 0.3), WATER, 'marble');
  }
  root.scale.setScalar(ICON_U);
  kit.flush(root, { matte: { side: THREE.DoubleSide } });
  group.add(root);
  return '#5d6b45';
}

/** c. 1100: the new keep inside the fort's timber ring. */
function palisade(kit: Kit): void {
  for (let i = 0; i < 190; i++) {
    const a = (i / 190) * Math.PI * 2, x = -12 + Math.cos(a) * 40, z = 3 + Math.sin(a) * 40;
    if (Math.abs(a - Math.PI) < 0.07) continue; // the gate
    kit.put(new THREE.CylinderGeometry(0.45, 0.45, 3.4 + rnd(i, 2) * 0.5, 6), i % 3 ? OAK : '#6b523a', 'matte', x, 1.7, z);
  }
}

/** The stone causeway over the moat, from the Middle Tower to the Byward. */
function causeway(kit: Kit): void {
  const a: P2 = [-172.6, -15.7], b: P2 = [-144.6, -30.3], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const m = new THREE.Matrix4().makeRotationY(Math.atan2(b[1] - a[1], b[0] - a[0])).setPosition((a[0] + b[0]) / 2, 0, -(a[1] + b[1]) / 2);
  boxOn(kit, m, len, 0.5, 6.4, 0, 0.25, 0, DRESS);
  for (const s of [-1, 1]) { boxOn(kit, m, len, 1.5, 0.5, 0, 0.75, s * 3.1, RAG); boxOn(kit, m, len, 0.16, 0.7, 0, 1.56, s * 3.1, DRESS); }
}
