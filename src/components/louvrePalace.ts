import * as THREE from 'three';
import { Kit, rnd } from './wonderKit';
import { arch, rect, slab, type Pt } from './iconParts';
import { bar, boxOn, frustum, paneOn } from './stoneParts';
import { LOUVRE } from '../lib/remodelDims';
import { ICON_U } from '../lib/iconDims';

/**
 * louvrePalace — the whole Louvre Palace on its real plan: the square Cour
 * Carrée, the Denon and Richelieu wings with their inner courts, the long
 * galleries west to the Pavillons de Flore and de Marsan, and I. M. Pei's glass
 * pyramid in the court between them.
 *
 * PLAN. Read off OpenStreetMap's outline (relation 3262297 and its parts, ODbL)
 * in the palace's own axes: u runs along the palace (away from the Tuileries),
 * v across it (away from the Seine), 20.9° clockwise of east and north. Each
 * wing is one straight RANGE and each corner or centrepiece a PAVILION, so
 * walls run true and the roofs meet over them.
 *
 * JUDGED: every height but the pyramid's, the number of window bays, the
 * columns, the chimneys and the size of the pools.
 */

const STONE = '#d3c6a5', STONE_LO = '#c2b592', TRIM = '#e2d8bd', SHADE = '#a59977';
const SLATE = '#5f6872', SLATE_LT = '#737d87', LEAD = '#8d979d', GLASS = '#343a40', DEEP = '#26272a', GILT = '#c9a64b';

type Side = 1 | -1;
interface Range {
  /** Centre line in the palace's axes, and the width across it. */
  a: Pt; b: Pt; w: number; h: number;
  roof: 'mansard' | 'flat';
  /** Which long sides carry windows: 1 = left of a→b, −1 = right. */
  sides?: Side[];
  bay?: number;
}

/** The wings. [u, v] in metres. */
export const LOUVRE_RANGES: Range[] = [
  // The Cour Carrée (Sully): four ranges round the square court.
  { a: [1.2, 57], b: [2.4, 8], w: 21, h: 22, roof: 'mansard' },
  { a: [3.2, -12], b: [5.6, -63], w: 20, h: 22, roof: 'mansard' },
  { a: [10, 68], b: [60, 70], w: 15, h: 23, roof: 'flat' },
  { a: [82, 70.6], b: [135, 71.4], w: 14.6, h: 23, roof: 'flat' },
  { a: [15, -75], b: [67, -73], w: 24.5, h: 23, roof: 'flat' },
  { a: [87, -72.4], b: [139, -70.6], w: 24.5, h: 23, roof: 'flat' },
  // The Richelieu wing: the court front, four cross ranges, the Rue de Rivoli.
  { a: [-204, 70.3], b: [-148, 70.3], w: 19.6, h: 22, roof: 'mansard' },
  { a: [-124, 70.3], b: [-70, 70.3], w: 19.6, h: 22, roof: 'mansard' },
  { a: [-51, 70], b: [-34, 70], w: 19.6, h: 22, roof: 'mansard' },
  { a: [-22, 66.6], b: [-11, 67], w: 12, h: 19, roof: 'mansard' },
  { a: [-213, 81], b: [-213, 126], w: 18.6, h: 22, roof: 'mansard' },
  { a: [-136, 81], b: [-136, 119], w: 22.4, h: 22, roof: 'mansard' },
  { a: [-62, 81], b: [-62, 111], w: 13.8, h: 22, roof: 'mansard' },
  { a: [-28, 81], b: [-29, 109], w: 13.6, h: 22, roof: 'mansard' },
  { a: [-21.5, 117.6], b: [-222, 134], w: 19.6, h: 23, roof: 'mansard' },
  { a: [-222, 134], b: [-236, 135.2], w: 20.4, h: 23, roof: 'mansard' },
  { a: [-251, 136.4], b: [-363, 147], w: 20.6, h: 23, roof: 'mansard' },
  { a: [-363, 143], b: [-465, 152], w: 29, h: 23, roof: 'mansard' },
  // The Denon wing: the mirror of it, and the old palace beside the Seine.
  { a: [-204, -78], b: [-148, -78], w: 20, h: 22, roof: 'mansard' },
  { a: [-123, -78], b: [-69, -78], w: 20, h: 22, roof: 'mansard' },
  { a: [-50, -78], b: [-18, -78], w: 21, h: 22, roof: 'mansard' },
  { a: [-19, -72.6], b: [-5, -72.4], w: 13, h: 19, roof: 'mansard' },
  { a: [-213, -88], b: [-213, -131], w: 19.6, h: 22, roof: 'mansard' },
  { a: [-135, -88], b: [-135, -129], w: 25.6, h: 22, roof: 'mansard' },
  { a: [-59.5, -88], b: [-59.5, -128], w: 16.4, h: 20, roof: 'mansard' },
  { a: [-28, -88], b: [-26, -128], w: 19.6, h: 20, roof: 'mansard' },
  { a: [-43.5, -88], b: [-43.5, -128], w: 16, h: 14, roof: 'flat', sides: [] },
  // The Grande Galerie along the river, and the Flore wing.
  { a: [-17, -130.6], b: [-68, -131], w: 19.4, h: 18, roof: 'mansard' },
  { a: [-68, -134.4], b: [-223, -137], w: 13.4, h: 18, roof: 'mansard' },
  { a: [-223, -137.6], b: [-244, -138], w: 13, h: 18, roof: 'mansard' },
  { a: [-302, -139.4], b: [-389, -140.4], w: 13.6, h: 18, roof: 'mansard' },
  { a: [-322, -123.6], b: [-388, -124.6], w: 19.4, h: 19, roof: 'mansard', sides: [-1] },
  { a: [-389, -138], b: [-485, -139.8], w: 19.6, h: 22, roof: 'mansard' },
];

interface Pavilion {
  u: number; v: number; w: number; d: number; h: number;
  /** Turn from the palace's axes, degrees anticlockwise. */
  turn?: number;
  roof: 'dome' | 'mansard' | 'flat';
  roofH?: number;
  /** Faces with columns and a gable: n(+v) s(−v) e(+u) w(−u). */
  fronts: string;
  /** A passage right through, wide × high, along v ('v') or u ('u'). */
  pass?: { axis: 'u' | 'v'; w: number; h: number; n?: number };
}

/** The pavilions, west front first. w runs along u, d along v. */
export const LOUVRE_PAVILIONS: Record<string, Pavilion> = {
  'Pavillon de l’Horloge (Sully)': { u: 2.6, v: -2, w: 25.6, d: 20.4, h: 30, roof: 'dome', roofH: 15, fronts: 'ew', pass: { axis: 'u', w: 5, h: 9.5 } },
  'Pavillon de Beauvais': { u: -1, v: 67, w: 23, d: 20, h: 24, roof: 'mansard', roofH: 9, fronts: 'nw' },
  'Pavillon du Roi': { u: 5, v: -75.6, w: 20.4, d: 25.8, h: 24, roof: 'mansard', roofH: 9, fronts: 's' },
  'Pavillon Marengo': { u: 71, v: 71.8, w: 23.4, d: 26, h: 25, roof: 'flat', fronts: 'ns', pass: { axis: 'v', w: 5, h: 9.5 } },
  'Pavillon des Arts': { u: 77, v: -72.8, w: 20.6, d: 30.4, h: 25, roof: 'flat', fronts: 'ns', pass: { axis: 'v', w: 5, h: 9.5 } },
  'Pavillon Richelieu': { u: -136, v: 69.6, w: 24.4, d: 24, h: 27, roof: 'dome', roofH: 13, fronts: 's', pass: { axis: 'v', w: 5.4, h: 9.5 } },
  'Pavillon Turgot': { u: -213.4, v: 71, w: 20, d: 22, h: 25, roof: 'mansard', roofH: 10, fronts: 'sw' },
  'Pavillon Colbert': { u: -60.4, v: 69.6, w: 19.6, d: 23.4, h: 25, roof: 'mansard', roofH: 10, fronts: 's' },
  'Pavillon Denon': { u: -135.6, v: -77.4, w: 25, d: 24.6, h: 27, roof: 'dome', roofH: 13, fronts: 'n' },
  'Pavillon Mollien': { u: -213.6, v: -78, w: 20, d: 22.4, h: 25, roof: 'mansard', roofH: 10, fronts: 'nw' },
  'Pavillon Daru': { u: -59.6, v: -77.4, w: 19.6, d: 23.4, h: 25, roof: 'mansard', roofH: 10, fronts: 'n' },
  'Pavillon de Rohan': { u: -243.6, v: 135.6, w: 15.4, d: 24.6, h: 26, turn: -5.2, roof: 'mansard', roofH: 12, fronts: 'ns', pass: { axis: 'v', w: 3.4, h: 8, n: 3 } },
  'Pavillon de Marsan': { u: -476, v: 152.8, w: 21.6, d: 30.6, h: 28, turn: -5.2, roof: 'mansard', roofH: 15, fronts: 'nsw' },
  'Pavillon de Lesdiguières': { u: -249.6, v: -138.2, w: 13.2, d: 19.8, h: 23, roof: 'mansard', roofH: 9, fronts: 'ns' },
  'Pavillon de La Trémoille': { u: -296.4, v: -139.2, w: 13.2, d: 19.8, h: 23, roof: 'mansard', roofH: 9, fronts: 'ns' },
  'Pavillon de Flore': { u: -497.6, v: -142.6, w: 25, d: 28.4, h: 28, turn: -6, roof: 'mansard', roofH: 15, fronts: 'nsw' },
};

/** The Colonnade's range (Cour Carrée, east): set apart because its outer face
 * is the great open row of paired columns. */
const COLONNADE = { a: [144.8, 64] as Pt, b: [148.6, -58] as Pt, w: 21.4, h: 25 };
/** The Grands Guichets: the three carriage arches to the Seine. */
const GUICHETS = { u: -273, v: -138.6, w: 33.6, d: 15.2, h: 18 };

/** A frame whose +X runs a→b, +Z out of its RIGHT-hand side; y = 0 the ground. */
function along(a: Pt, b: Pt): { m: THREE.Matrix4; len: number } {
  const du = b[0] - a[0], dv = b[1] - a[1];
  return { m: new THREE.Matrix4().makeRotationY(Math.atan2(dv, du)).setPosition((a[0] + b[0]) / 2, 0, -(a[1] + b[1]) / 2), len: Math.hypot(du, dv) };
}
const turned = (m: THREE.Matrix4, ry: number, x = 0, y = 0, z = 0) =>
  m.clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z));

/** A tall window in a moulded surround, with a hood over it. */
function windowOn(kit: Kit, m: THREE.Matrix4, x: number, y: number, z: number, w: number, h: number, hood: 0 | 1 | 2): void {
  boxOn(kit, m, w + 0.7, h + 0.5, 0.24, x, y + h / 2 + 0.05, z + 0.06, TRIM);
  paneOn(kit, m, w, h, x, y + h / 2, z + 0.2, GLASS);
  boxOn(kit, m, 0.12, h, 0.06, x, y + h / 2, z + 0.2, TRIM);
  if (hood) boxOn(kit, m, w + 1.2, 0.35, 0.65, x, y + h + 0.5, z + 0.2, TRIM);
  if (hood === 2) kit.add(slab([[-w / 2 - 0.6, 0], [w / 2 + 0.6, 0], [0, 0.85]], 0.5), TRIM, 'matte', turned(m, 0, x, y + h + 0.68, z + 0.5));
}

/** One windowed front, `len` wide and `h` high, on the frame's +Z side at z. */
function front(kit: Kit, m: THREE.Matrix4, len: number, h: number, z: number, bayM = 5.4, floor2 = h > 19): void {
  const n = Math.max(1, Math.round(len / bayM)), bay = len / n, first = h * 0.36;
  // The ground floor stands a little forward, like the real rusticated base.
  boxOn(kit, m, len, 1.3, 0.5, 0, 0.65, z + 0.1, STONE_LO);
  boxOn(kit, m, len, 0.55, 0.7, 0, first, z + 0.15, TRIM);
  if (floor2) boxOn(kit, m, len, 0.4, 0.5, 0, h * 0.735, z + 0.1, TRIM);
  for (let i = 0; i < n; i++) {
    const x = -len / 2 + (i + 0.5) * bay, w = Math.min(2, bay * 0.4);
    // Ground floor: a round-headed arch.
    kit.add(slab(arch(0, 0, w + 0.9, first * 0.52, (w + 0.9) / 2, 'round', 8), 0.3), TRIM, 'matte', turned(m, 0, x, 1.3, z + 0.16));
    kit.add(new THREE.ShapeGeometry(new THREE.Shape(arch(0, 0, w, first * 0.52, w / 2, 'round', 8).map(([p, q]) => new THREE.Vector2(p, q)))), GLASS, 'matte', turned(m, 0, x, 1.3, z + 0.2));
    windowOn(kit, m, x, first + 1.2, z, w, h * (floor2 ? 0.27 : 0.4), i % 2 ? 2 : 1);
    if (floor2) windowOn(kit, m, x, h * 0.775, z, w * 0.85, h * 0.12, 0);
  }
  // Pilasters between the bays, from the first floor to the eaves.
  for (let i = 0; i <= n; i++) {
    const x = Math.max(-len / 2 + 0.45, Math.min(len / 2 - 0.45, -len / 2 + i * bay));
    boxOn(kit, m, 0.8, first - 1.3, 0.35, x, 1.3 + (first - 1.3) / 2, z + 0.08, STONE_LO);
    boxOn(kit, m, 0.7, h - first - 1.4, 0.36, x, first + (h - first - 1.4) / 2 + 0.25, z + 0.1, TRIM);
    boxOn(kit, m, 1.05, 0.75, 0.6, x, h - 1.4, z + 0.12, TRIM);
  }
}

/** The eaves: a deep cornice and, over it, a balustrade. */
function eaves(kit: Kit, m: THREE.Matrix4, len: number, h: number, z: number, balustrade: boolean): void {
  boxOn(kit, m, len, 0.5, 1.0, 0, h - 0.65, z + 0.2, STONE);
  boxOn(kit, m, len, 0.45, 1.7, 0, h - 0.2, z + 0.3, TRIM);
  if (!balustrade) return;
  boxOn(kit, m, len, 0.25, 0.5, 0, h + 0.15, z, TRIM);
  boxOn(kit, m, len, 0.22, 0.55, 0, h + 1.35, z, TRIM);
  const n = Math.round(len / 1.1);
  for (let i = 0; i <= n; i++) boxOn(kit, m, i % 5 ? 0.3 : 0.8, 1, i % 5 ? 0.25 : 0.5, -len / 2 + (i * len) / n, h + 0.75, z, i % 5 ? STONE : TRIM);
}

/** A slate mansard over a w × d block at height y: steep skirt, low cap, dormers. */
function mansard(kit: Kit, m: THREE.Matrix4, len: number, w: number, y: number, bayM: number, sides: Side[]): void {
  const inset = Math.min(3, w * 0.2), steep = 5.2, W = w + 0.5, L = len + 0.04;
  const slope = new THREE.BufferGeometry();
  const prof: Pt[] = [[-W / 2, 0], [-W / 2 + inset, steep], [0, steep + W * 0.13], [W / 2 - inset, steep], [W / 2, 0]];
  const pos: number[] = [];
  for (let i = 0; i < 4; i++) {
    const [z0, y0] = prof[i], [z1, y1] = prof[i + 1];
    pos.push(-L / 2, y0, z0, L / 2, y1, z1, -L / 2, y1, z1, -L / 2, y0, z0, L / 2, y0, z0, L / 2, y1, z1);
  }
  slope.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  slope.computeVertexNormals();
  // Wind it outward: the first slope must look to −Z and up.
  if (slope.attributes.normal.getY(0) < 0) {
    for (let i = 0; i < pos.length; i += 9) for (let k = 0; k < 3; k++) [pos[i + 3 + k], pos[i + 6 + k]] = [pos[i + 6 + k], pos[i + 3 + k]];
    slope.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    slope.computeVertexNormals();
  }
  kit.add(slope, SLATE, 'matte', turned(m, 0, 0, y, 0), (t) => (t < 2 || t > 5 ? 1 : 1.16));
  for (const s of [-1, 1]) { // the gable ends
    kit.add(slab(prof, 0.3), STONE_LO, 'matte', turned(m, (s * Math.PI) / 2, (s * L) / 2, y, 0));
  }
  for (const s of [-1, 1]) boxOn(kit, m, L, 0.3, 0.35, 0, y + steep, s * (W / 2 - inset), LEAD);
  boxOn(kit, m, L, 0.35, 0.4, 0, y + steep + W * 0.13, 0, LEAD);
  const n = Math.max(1, Math.round(len / bayM)), bay = len / n;
  for (const s of sides) for (let i = 0; i < n; i++) {
    const f = turned(m, s > 0 ? Math.PI : 0, -len / 2 + (i + 0.5) * bay, y, 0);
    const z = W / 2 - 0.75;
    boxOn(kit, f, 1.9, 2.5, 1.9, 0, 1.75, z - 0.8, TRIM);
    paneOn(kit, f, 1.1, 1.7, 0, 1.75, z + 0.17, GLASS);
    kit.add(slab([[-1.2, 0], [1.2, 0], [0, 0.95]], 2.2), i % 2 ? TRIM : LEAD, 'matte', turned(f, 0, 0, 3, z + 0.25));
  }
  for (let i = 1; i < n; i += 4) { // the tall chimney stacks
    const x = -len / 2 + i * bay, s = i % 8 === 1 ? 1 : -1;
    boxOn(kit, m, 2.6, 6.2, 1.1, x, y + steep + 1.6, s * (W / 2 - inset - 1.1), STONE_LO);
    boxOn(kit, m, 2.9, 0.35, 1.4, x, y + steep + 4.7, s * (W / 2 - inset - 1.1), TRIM);
    for (const k of [-0.8, 0, 0.8]) boxOn(kit, m, 0.36, 0.7, 0.36, x + k, y + steep + 5.2, s * (W / 2 - inset - 1.1), '#a9684a');
  }
}

function range(kit: Kit, r: Range, seed: number): void {
  const { m, len } = along(r.a, r.b), sides = r.sides ?? [1, -1];
  kit.add(new THREE.BoxGeometry(len, r.h, r.w, 1, 12, 1), STONE, 'matte', turned(m, 0, 0, r.h / 2, 0), (_t, c) => 1 + (rnd(Math.floor(c.y * 0.6) + seed, 3) - 0.5) * 0.06);
  for (const s of [1, -1] as Side[]) {
    const f = turned(m, s > 0 ? Math.PI : 0);
    if (sides.includes(s)) front(kit, f, len, r.h, r.w / 2, r.bay);
    eaves(kit, f, len, r.h, r.w / 2, r.roof === 'flat');
  }
  if (r.roof === 'mansard') mansard(kit, m, len, r.w, r.h, r.bay ?? 5.4, sides);
  else flatRoof(kit, m, len, r.w, r.h);
}

/** A low leaded roof behind a balustrade, with skylights along it. */
function flatRoof(kit: Kit, m: THREE.Matrix4, len: number, w: number, y: number): void {
  kit.add(frustum(len, w - 2.4, len, 1.2, 2.1), LEAD, 'matte', turned(m, 0, 0, y, 0));
  const n = Math.max(1, Math.floor(len / 13));
  for (let i = 0; i < n; i++) boxOn(kit, m, 7, 1.1, 2.8, -len / 2 + (i + 0.5) * (len / n), y + 2.1, 0, '#9fb2bb', 'marble');
}

/** A round column with a base and a flared capital, in a frame. */
function columnOn(kit: Kit, m: THREE.Matrix4, x: number, y: number, z: number, h: number, r: number): void {
  kit.add(new THREE.CylinderGeometry(r * 0.85, r, h * 0.84, 10, 1, true), TRIM, 'matte', turned(m, 0, x, y + h * 0.46, z), (t) => (t % 4 < 2 ? 1 : 0.93));
  kit.add(new THREE.CylinderGeometry(r * 1.35, r * 0.9, h * 0.1, 8, 1, true), TRIM, 'matte', turned(m, 0, x, y + h * 0.92, z));
  boxOn(kit, m, r * 2.8, h * 0.035, r * 2.8, x, y + h * 0.98, z, TRIM);
  boxOn(kit, m, r * 2.6, h * 0.045, r * 2.6, x, y + h * 0.022, z, TRIM);
}

/** A pavilion's show front: three bays, paired columns on each storey, a gable. */
function showFront(kit: Kit, m: THREE.Matrix4, w: number, h: number, z: number, open: { w: number; h: number; n: number } | null): void {
  const first = h * 0.38, second = h * 0.7, proj = 1.3, cx = w * 0.17;
  if (!open || open.n === 1) for (const x of open ? [-w * 0.34, w * 0.34] : [-w * 0.33, 0, w * 0.33]) {
    windowOn(kit, m, x, 1.6, z, 2, first * 0.6, 1);
  }
  for (const x of [-w * 0.33, 0, w * 0.33]) {
    windowOn(kit, m, x, first + 1.3, z, x ? 2 : 2.8, h * 0.22, 2);
    windowOn(kit, m, x, second + 1, z, x ? 1.8 : 2.4, h * 0.15, 0);
  }
  for (const [y0, y1] of [[1.2, first], [first + 0.7, second], [second + 0.6, h - 0.9]] as const) {
    for (const s of [-1, 1]) for (const k of [0, 1.35]) {
      if (open && open.n > 1 && y0 < 2) continue; // the triple passage fills the ground floor
      columnOn(kit, m, s * (cx + k), y0, z + 0.75, y1 - y0, 0.46);
    }
    for (const s of [-1, 1]) boxOn(kit, m, 1.1, y1 - y0, 0.5, s * (w / 2 - 0.55), (y0 + y1) / 2, z + 0.12, TRIM); // the corner piers
    boxOn(kit, m, w + 0.8, 0.7, proj + 0.5, 0, y1 + 0.3, z + proj / 2 - 0.1, TRIM);
  }
  if (!open || open.n === 1) for (const s of [-1, 1]) boxOn(kit, m, 3, 1.2, proj + 0.3, s * (cx + 0.68), 0.6, z + proj / 2, STONE_LO);
  // The crowning gable, with its carved figures blocked out in relief.
  const gw = w * 0.34;
  kit.add(slab([[-gw, 0], [gw, 0], [0, 3.6]], 1.5), TRIM, 'matte', turned(m, 0, 0, h + 0.1, z + 1.2));
  kit.add(slab([[-gw + 1.3, 0.35], [gw - 1.3, 0.35], [0, 2.9]], 0.12), SHADE, 'matte', turned(m, 0, 0, h + 0.1, z + 1.26));
  for (let i = -2; i <= 2; i++) boxOn(kit, m, 0.6, 1.9 - Math.abs(i) * 0.5, 0.4, i * gw * 0.2, h + 1.4 - Math.abs(i) * 0.25, z + 1.3, TRIM);
}

function pavilion(kit: Kit, p: Pavilion, seed: number): void {
  const m = new THREE.Matrix4().makeRotationY(((p.turn ?? 0) * Math.PI) / 180).setPosition(p.u, 0, -p.v);
  const shade = (_t: number, c: THREE.Vector3) => 1 + (rnd(Math.floor(c.y * 0.6) + seed, 3) - 0.5) * 0.06;
  if (p.pass) {
    // The passage is a real opening, cut right through the block.
    const across = p.pass.axis === 'v' ? p.w : p.d, deep = p.pass.axis === 'v' ? p.d : p.w, n = p.pass.n ?? 1;
    const holes = Array.from({ length: n }, (_, i) => arch((i - (n - 1) / 2) * (p.pass!.w + 1.3), 0.06, p.pass!.w, p.pass!.h - p.pass!.w / 2, p.pass!.w / 2, 'round', 14));
    const f = turned(m, p.pass.axis === 'v' ? 0 : Math.PI / 2);
    kit.add(slab(rect(0, 0, across, p.h), deep, holes), STONE, 'matte', turned(f, 0, 0, 0, deep / 2));
    for (const s of [0, Math.PI]) for (let i = 0; i < n; i++) { // a moulded archivolt at each mouth
      const x = (i - (n - 1) / 2) * (p.pass.w + 1.3), o = n > 1 ? 0.45 : 0.9;
      kit.add(slab(arch(0, 0.04, p.pass.w + o * 2, p.pass.h - p.pass.w / 2, p.pass.w / 2 + o, 'round', 14), 0.4,
        [arch(0, 0.08, p.pass.w, p.pass.h - p.pass.w / 2, p.pass.w / 2, 'round', 14)]), TRIM, 'matte', turned(turned(f, s), 0, x, 0, deep / 2 + 0.3));
    }
  } else kit.add(new THREE.BoxGeometry(p.w, p.h, p.d, 1, 12, 1), STONE, 'matte', turned(m, 0, 0, p.h / 2, 0), shade);
  for (const [k, ry, len, z] of [['s', 0, p.w, p.d / 2], ['n', Math.PI, p.w, p.d / 2], ['e', Math.PI / 2, p.d, p.w / 2], ['w', -Math.PI / 2, p.d, p.w / 2]] as const) {
    const f = turned(m, ry), through = p.pass && (p.pass.axis === 'v') === (k === 'n' || k === 's');
    if (p.fronts.includes(k)) showFront(kit, f, len, p.h, z, through ? { w: p.pass!.w, h: p.pass!.h, n: p.pass!.n ?? 1 } : null);
    eaves(kit, f, len, p.h, z, p.roof === 'flat');
  }
  if (p.roof === 'flat') { kit.add(frustum(p.w - 2, p.d - 2, p.w * 0.3, 1.2, 2.6), LEAD, 'matte', turned(m, 0, 0, p.h, 0)); return; }
  const H = p.roofH ?? 10, crest = (w: number, d: number, y: number) => {
    boxOn(kit, m, w + 0.8, 0.5, d + 0.8, 0, y + 0.2, 0, LEAD);
    for (const s of [-1, 1]) { // the iron cresting round the platform
      const nx = Math.round(w / 0.9), nz = Math.round(d / 0.9);
      for (let i = 0; i <= nx; i++) boxOn(kit, m, 0.14, i % 2 ? 0.9 : 1.4, 0.14, -w / 2 + (i * w) / nx, y + 0.9, (s * d) / 2, SLATE_LT);
      for (let i = 0; i <= nz; i++) boxOn(kit, m, 0.14, i % 2 ? 0.9 : 1.4, 0.14, (s * w) / 2, y + 0.9, -d / 2 + (i * d) / nz, SLATE_LT);
      boxOn(kit, m, w, 0.14, 0.14, 0, y + 1, (s * d) / 2, SLATE_LT); boxOn(kit, m, 0.14, 0.14, d, (s * w) / 2, y + 1, 0, SLATE_LT);
    }
  };
  if (p.roof === 'dome') {
    // The four-sided dome: a swelling curve stepped into slate courses.
    const n = 9, wid = (t: number) => 1 - 0.62 * Math.pow(t, 2.1);
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n;
      kit.add(frustum(p.w * wid(t0) + 0.4, p.d * wid(t0) + 0.4, p.w * wid(t1) + 0.4, p.d * wid(t1) + 0.4, H / n), i % 2 ? SLATE : SLATE_LT, 'matte', turned(m, 0, 0, p.h + (i * H) / n, 0));
    }
    crest(p.w * wid(1), p.d * wid(1), p.h + H);
    // An oval window under a curved hood on every face.
    for (const [ry, z] of [[0, p.d / 2], [Math.PI, p.d / 2], [Math.PI / 2, p.w / 2], [-Math.PI / 2, p.w / 2]] as const) {
      const f = turned(m, ry, 0, p.h + 4.6, 0);
      kit.add(new THREE.CylinderGeometry(1.9, 1.9, 2.2, 16).rotateX(Math.PI / 2), TRIM, 'matte', turned(f, 0, 0, 0.6, z - 0.9));
      kit.add(new THREE.CircleGeometry(1.25, 16), GLASS, 'matte', turned(f, 0, 0, 0.6, z + 0.24));
    }
    boxOn(kit, m, 0.3, 4.2, 0.3, 0, p.h + H + 2.2, 0, GILT);
  } else {
    kit.add(frustum(p.w + 0.6, p.d + 0.6, p.w * 0.52, p.d * 0.52, H), SLATE, 'matte', turned(m, 0, 0, p.h, 0));
    crest(p.w * 0.52, p.d * 0.52, p.h + H);
    for (const [ry, z, len] of [[0, p.d / 2, p.w], [Math.PI, p.d / 2, p.w], [Math.PI / 2, p.w / 2, p.d], [-Math.PI / 2, p.w / 2, p.d]] as const) {
      const f = turned(m, ry, 0, p.h, 0);
      for (const x of len > 19 ? [-len * 0.24, 0, len * 0.24] : [0]) {
        boxOn(kit, f, 2.4, 3.2, 3, x, 2, z - 1.6, TRIM);
        paneOn(kit, f, 1.4, 2.2, x, 2, z - 0.08, GLASS);
        kit.add(slab([[-1.6, 0], [1.6, 0], [0, 1.2]], 3.2), TRIM, 'matte', turned(f, 0, x, 3.6, z + 0.05));
      }
    }
    for (const s of [-1, 1]) { // the great end chimneys
      boxOn(kit, m, 1.5, H * 0.95, p.d * 0.3, s * p.w * 0.36, p.h + H * 0.55, 0, STONE_LO);
      boxOn(kit, m, 1.9, 0.5, p.d * 0.3 + 0.4, s * p.w * 0.36, p.h + H * 1.02, 0, TRIM);
    }
  }
}

/** Perrault's Colonnade: a plain base, then paired columns before a deep loggia. */
function colonnade(kit: Kit): void {
  const { a, b, w, h } = COLONNADE, { m, len } = along(a, b), base = 8.6, z = w / 2, deep = 4.2;
  // The frame runs north→south, so its right-hand side (+Z) looks WEST, into the court.
  const east = turned(m, Math.PI), court = m;
  boxOn(kit, m, len, base, w, 0, base / 2, 0, STONE);
  boxOn(kit, m, len, h - base, w - deep, 0, (h + base) / 2, deep / 2, STONE_LO);
  front(kit, court, len, h, z);
  eaves(kit, court, len, h, z, true);
  eaves(kit, east, len, h, z, true);
  boxOn(kit, east, len, 2.8, deep + 0.4, 0, h - 1.9, z - deep / 2 + 0.2, STONE);
  boxOn(kit, east, len, 0.7, 0.9, 0, base, z + 0.2, TRIM);
  const mid = 13.6, corner = 11.5, run = len / 2 - corner - mid / 2, n = 7;
  for (const s of [-1, 1]) {
    for (let i = 0; i <= n; i++) {
      const x = s * (mid / 2 + 1.5 + (i * (run - 3)) / n);
      for (const k of [-0.95, 0.95]) columnOn(kit, east, x + k, base + 0.3, z - 0.9, h - base - 3.6, 0.6);
    }
    for (let i = 0; i < n; i++) {
      const x = s * (mid / 2 + 1.5 + ((i + 0.5) * (run - 3)) / n);
      windowOn(kit, east, x, base + 1.4, z - deep, 2.2, 6.8, 1);
      windowOn(kit, east, x, 1.8, z, 1.9, 4.4, 1);
    }
    // The corner blocks stand forward and carry pilasters.
    const x = s * (len / 2 - corner / 2);
    boxOn(kit, east, corner, h - 0.4, deep + 1.4, x, (h - 0.4) / 2, z - deep / 2 + 0.7, STONE);
    for (const k of [-4.6, -3, 3, 4.6]) boxOn(kit, east, 1.1, h - base - 3.4, 0.4, x + k, (h + base) / 2 - 1.5, z + 1.5, TRIM);
    windowOn(kit, east, x, base + 1.6, z + 1.4, 3, 8, 2);
    windowOn(kit, east, x, 1.8, z + 1.4, 2.2, 4.4, 1);
    boxOn(kit, east, corner + 0.8, 1, 1.6, x, h - 0.9, z + 1.7, TRIM);
  }
  // The centrepiece: a gable over eight columns and the arched doorway.
  boxOn(kit, east, mid, h - 0.4, deep + 1, 0, (h - 0.4) / 2, z - deep / 2 + 0.5, STONE);
  for (const x of [-5.6, -3.9, 3.9, 5.6]) columnOn(kit, east, x, base + 0.3, z + 1.7, h - base - 3.6, 0.6);
  boxOn(kit, east, mid + 1, 3, 3, 0, h - 1.9, z + 1.3, STONE);
  kit.add(slab([[-mid / 2 - 0.9, 0], [mid / 2 + 0.9, 0], [0, 4]], 3), TRIM, 'matte', turned(east, 0, 0, h - 0.4, z + 2.9));
  kit.add(slab([[-mid / 2 + 0.9, 0.5], [mid / 2 - 0.9, 0.5], [0, 3.3]], 0.15), SHADE, 'matte', turned(east, 0, 0, h - 0.4, z + 2.96));
  boxOn(kit, east, mid, base, 2.6, 0, base / 2, z + 1.2, STONE_LO);
  kit.add(slab(arch(0, 0, 6.4, 4.6, 3.2, 'round'), 0.3), TRIM, 'matte', turned(east, 0, 0, 0, z + 2.65));
  kit.add(slab(arch(0, 0, 4.8, 4.6, 2.4, 'round'), 0.3), DEEP, 'matte', turned(east, 0, 0, 0, z + 2.72));
  windowOn(kit, east, 0, base + 1.6, z + 1, 3.2, 8, 2);
  flatRoof(kit, m, len, w - 1, h);
  for (const s of [-1, 1]) { // the two short ends
    const f = turned(m, (s * Math.PI) / 2);
    front(kit, f, w - 0.4, h, len / 2 + 0.05);
    eaves(kit, f, w, h, len / 2, true);
  }
  // The court side has its own centrepiece.
  showFront(kit, turned(court, 0), 22, h, z + 0.6, null);
  boxOn(kit, court, 22, h, 1.2, 0, h / 2, z, STONE);
}

/** The Grands Guichets: three carriage arches between two pavilions. */
function guichets(kit: Kit): void {
  const g = GUICHETS, m = new THREE.Matrix4().setPosition(g.u, 0, -g.v), W = 8, holes = [-1, 0, 1].map((i) => arch(i * 10.4, 0.06, W, 6.6, W / 2, 'round', 16));
  kit.add(slab(rect(0, 0, g.w, g.h), g.d, holes), STONE, 'matte', turned(m, 0, 0, 0, g.d / 2));
  for (const s of [0, Math.PI]) {
    const f = turned(m, s);
    for (const i of [-1, 0, 1]) {
      kit.add(slab(arch(0, 0.04, W + 1.4, 6.6, W / 2 + 0.7, 'round', 16), 0.5, [arch(0, 0.08, W, 6.6, W / 2, 'round', 16)]), TRIM, 'matte', turned(f, 0, i * 10.4, 0, g.d / 2 + 0.35));
      for (const k of [-2.6, 0, 2.6]) windowOn(kit, f, i * 10.4 + k, 12.4, g.d / 2, 1.4, 3.4, k ? 0 : 1);
    }
    for (const x of [-15.6, -5.2, 5.2, 15.6]) for (const k of [-0.6, 0.6]) columnOn(kit, f, x + k, 1.2, g.d / 2 + 0.7, 9.9, 0.42);
    boxOn(kit, f, g.w, 0.8, 1.9, 0, 11.5, g.d / 2 + 0.6, TRIM);
    eaves(kit, f, g.w, g.h, g.d / 2, true);
  }
  // A sculpture group rides over the middle arch (blocked out).
  boxOn(kit, m, 9, 3, 1.6, 0, g.h + 1.5, g.d / 2 - 0.6, TRIM);
  kit.add(new THREE.CylinderGeometry(0.9, 1.8, 3.4, 8), '#7f8a78', 'matte', turned(m, 0, 0, g.h + 4.6, g.d / 2 - 0.6));
  mansard(kit, m, g.w, g.d - 3, g.h, 6.7, []);
}

const PYRAMID_FACES = [0, Math.PI / 2, Math.PI, -Math.PI / 2];

/** The points of one face's diamond grid: row r of n, step i along it. */
export function pyramidGrid(side: number, h: number, n: number): (i: number, r: number) => THREE.Vector3 {
  // The face looks to +Z: its base runs along x, its apex is over the centre.
  return (i, r) => {
    const t = r / n, half = (side / 2) * (1 - t), w = n - r;
    return new THREE.Vector3(w ? -half + (2 * half * i) / w : 0, h * t, half);
  };
}

/** A glass pyramid: rhombus panes between bars that run parallel to its edges.
 * Counts its panes, so the test can hold it to the published 603 and 70. */
export function glassPyramid(kit: Kit, panes: number[], tints: number[], m: THREE.Matrix4, side: number, h: number, n: number,
  bars: { edge: number; grid: number }, door: boolean): { rhombi: number; triangles: number } {
  let rhombi = 0, triangles = 0;
  const P = pyramidGrid(side, h, n);
  PYRAMID_FACES.forEach((ry, f) => {
    const M = turned(m, ry), at = (i: number, r: number) => P(i, r).applyMatrix4(M);
    // The doorway takes nine rhombi and two triangles out of the west face.
    const isDoor = (i: number, r: number, tri: boolean) => door && f === 3 && (tri ? r === 0 && (i === 8 || i === 9) : r + 1 <= 5 && [[7, 8, 9], [7, 8], [7, 8], [7], [7]][r].includes(i));
    const tint = (k: number) => 0.86 + rnd(k + f * 400, 6) * 0.28;
    for (let r = 0; r < n; r++) for (let i = 0; i < n - r; i++) {
      if (r === 0 && !isDoor(i, 0, true)) { // the half panes along the foot
        triangles++;
        for (const q of [at(i, 0), at(i + 1, 0), at(i, 1)]) panes.push(q.x, q.y, q.z);
        tints.push(tint(i));
      }
      if (i < n - r - 1 && !isDoor(i, r, false)) { // the full panes
        rhombi++;
        const a = at(i + 1, r), b = at(i + 1, r + 1), c = at(i, r + 1), d = r + 2 <= n ? at(i, r + 2) : null;
        for (const q of d ? [a, b, c, c, b, d] : [a, b, c]) panes.push(q.x, q.y, q.z);
        for (let k = 0; k < (d ? 2 : 1); k++) tints.push(tint(r * 31 + i + 60));
      }
    }
    // Two families of bars, each parallel to one sloping edge.
    for (let i = 1; i < n; i++) {
      bar(kit, at(i, 0), at(0, i), bars.grid, bars.grid, '#c3ccd2', 'metal');
      bar(kit, at(n - i, 0), at(n - i, i), bars.grid, bars.grid, '#c3ccd2', 'metal');
    }
    bar(kit, at(0, 0), at(0, n), bars.edge, bars.edge, '#e4eaee', 'metal');
    bar(kit, at(0, 0), at(n, 0), bars.edge, bars.edge, '#e4eaee', 'metal');
  });
  return { rhombi, triangles };
}

/** Pei's court: the pyramid, its three small ones and the triangular pools. */
function court(kit: Kit, root: THREE.Object3D): { rhombi: number; triangles: number } {
  const p = LOUVRE.pyramid, panes: number[] = [], tints: number[] = [];
  const M = (u: number, v: number, y: number, ry = 0) => new THREE.Matrix4().makeRotationY(ry).setPosition(u, y, -v);
  const rim = 0.5;
  boxOn(kit, M(p.u, p.v, 0), p.side + 1.6, rim, p.side + 1.6, 0, rim / 2, 0, '#8f8b84');
  const count = glassPyramid(kit, panes, tints, M(p.u, p.v, rim), p.side, p.h, p.divisions, { edge: 0.34, grid: 0.15 }, true);
  // The entrance: a dark opening in a steel frame, under a flat canopy.
  const w = M(p.u, p.v, rim, -Math.PI / 2);
  boxOn(kit, w, 4.6, 3.3, 3.6, 0, 1.65, p.side / 2 - 1.7, DEEP);
  boxOn(kit, w, 5.2, 0.25, 4.6, 0, 3.4, p.side / 2 - 1.3, '#dfe5e9', 'metal');
  for (const s of [-1, 1]) boxOn(kit, w, 0.2, 3.3, 0.2, s * 2.5, 1.65, p.side / 2 + 0.8, '#dfe5e9', 'metal');
  for (const [u, v] of [[-135.8, 42.8], [-90.2, -2.6], [-135.6, -48]] as const) { // OSM ways 53815261, 53815260, 53815259
    boxOn(kit, M(u, v, 0, Math.PI / 4), 8.6, 0.35, 8.6, 0, 0.17, 0, '#8f8b84');
    glassPyramid(kit, panes, tints, M(u, v, 0.35, Math.PI / 4), 7.8, LOUVRE.smallH, 4, { edge: 0.2, grid: 0.12 }, false);
  }
  // Triangular pools on the three sides away from the door, each with its point
  // toward a small pyramid and a walk down its middle.
  const pool = (pts: Pt[]) => {
    const cu = pts.reduce((s, q) => s + q[0], 0) / 3, cv = pts.reduce((s, q) => s + q[1], 0) / 3;
    const tri = (k: number, h: number) => new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([u, v]) => new THREE.Vector2(cu + (u - cu) * k, cv + (v - cv) * k))), { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2);
    kit.add(tri(1, 0.4), '#8f8b84'); kit.add(tri(0.93, 0.46), '#5f8391', 'marble');
  };
  const near = p.side / 2 + 3.4, halfW = 15.5, reach = 14, walk = 1.3;
  for (const [cu, cv] of [[0, 1], [1, 0], [0, -1]] as const) for (const k of [1, -1]) {
    // In the side's own terms: `out` from the pyramid, `x` along its foot.
    const q = (out: number, x: number): Pt => [p.u + cu * out + cv * x, p.v + cv * out - cu * x];
    pool([q(near, k * walk), q(near, k * halfW), q(near + reach, k * walk)]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(panes, 3));
  g.computeVertexNormals();
  const col = new THREE.Color('#a9c4d2');
  g.setAttribute('color', new THREE.Float32BufferAttribute(tints.flatMap((t) => [t, t, t]).flatMap((t) => [Math.min(1, col.r * t), Math.min(1, col.g * t), Math.min(1, col.b * t)]), 3));
  const glass = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, metalness: 0.35, roughness: 0.12, transparent: true, opacity: 0.6, side: THREE.DoubleSide }));
  glass.name = 'louvre-glass';
  root.add(glass);
  return count;
}

export function buildLouvre(group: THREE.Group): string {
  const kit = new Kit(), root = new THREE.Group();
  LOUVRE_RANGES.forEach((r, i) => range(kit, r, i * 40));
  Object.values(LOUVRE_PAVILIONS).forEach((p, i) => pavilion(kit, p, 2000 + i * 40));
  colonnade(kit);
  guichets(kit);
  const panes = court(kit, root);
  kit.flush(root, { matte: { side: THREE.DoubleSide } });
  root.rotation.y = (-LOUVRE.turnDeg * Math.PI) / 180;
  root.scale.setScalar(ICON_U);
  group.userData.pyramidPanes = panes;
  group.add(root);
  return '#a39a86';
}
