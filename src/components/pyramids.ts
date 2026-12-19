import * as THREE from 'three';
import { Kit, rnd } from './wonderKit';
import { FACE_SHADE, frustum, gable } from './archetypeKit';
import { ARCH_U, BENT, CESTIUS, DJOSER, MEROE, PYRAMID_GENERIC, RED } from '../lib/archetypeDims';

/**
 * Pyramids beyond Giza, in TRUE METRES (Dec 2026) — the Monument Model Audit's
 * first redo. The old 'pyramid' archetype drew three identical smooth cones
 * for every pyramid it was sent, the Step Pyramid and the Bent Pyramid among
 * them. Now each pyramid with a published form has its own model, and the
 * rest share an honest Fifth Dynasty pyramid complex:
 *
 *  pyramid          the generic Egyptian pyramid complex: a cased true
 *                   pyramid of Sahure's size and slope (78.75 m, 47 m, ~50°;
 *                   Lehner 2008) in its enclosure, the mortuary temple on the
 *                   east face and a small cult pyramid in the south-east.
 *                   Named sites use it at their own size (lib/monumentFit.ts).
 *  pyramid-djoser   six steps, 121 m E-W by 109 m N-S, 62.5 m (Verner 2001).
 *  pyramid-bent     189.43 m base, 54°27′ up to the bend at 47.04 m, then
 *                   43°22′ to 104.71 m (Verner 2001; Lehner 2008).
 *  pyramid-red      220 m base, 43°22′, 105 m (Lehner 2008).
 *  pyramid-cestius  Rome: 29.6 m square and 37 m high (100 and 125 Roman
 *                   feet) on a travertine footing, faced in white marble.
 *  pyramid-meroe    Nubia: a REPRESENTATIVE ROW of the steep royal pyramids
 *                   (about 70°), each with a pylon-fronted chapel on its east.
 *
 * WHAT IS JUDGED, NOT MEASURED (the info panel says so: lib/archetypeNote.ts):
 * the step heights and ledges of the Step Pyramid (only the totals are
 * published); the generic complex's temple and wall sizes; the Meroë row's
 * number, spacing and sizes. Each pyramid is shown AS BUILT, with its fine
 * white limestone casing: the globe shows a generic archetype from its build
 * date on, and the casings' removal is not dated.
 *
 * FRAME. Metres about the pyramid's centre (x = east, z = south, y = up),
 * scaled by ARCH_U. Egyptian pyramids are set square to the compass, so the
 * fit's facing is 0. One piece (vertex colours) per model.
 */
const TURA = '#e8dfc8'; // fine white Tura limestone casing
const MUD = '#8f7a5e'; // mud brick
const PAVE = '#cdbb98';
const GRANITE = '#7a5f58';
const MARBLE = '#efede6';
const TRAVERTINE = '#d8ceb4';
const SANDSTONE = '#a9714c'; // Nubian red-brown sandstone

/** Height of a pyramid of base `b` at `deg` degrees. */
export const pyramidHeight = (b: number, deg: number) => (b / 2) * Math.tan((deg * Math.PI) / 180);

/** The thin darker arrises from each base corner to the apex (as Giza's). */
function arrises(kit: Kit, h: number, b: number, y0 = 0): void {
  const hw = b / 2;
  const w = Math.max(0.35, hw * 0.008);
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, -1], [-1, 1]] as const) {
    const g = new THREE.BufferGeometry();
    const k0 = 1 - 0.6 / (h - y0);
    const cx = sx * hw * k0 * 1.004, cz = sz * hw * k0 * 1.004;
    const pos = [cx, y0 + 0.6, cz, cx, y0 + 0.6, cz - sz * w, 0, h + 0.02, 0, cx, y0 + 0.6, cz, cx - sx * w, y0 + 0.6, cz, 0, h + 0.02, 0];
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    kit.add(g, '#b8ad92');
  }
}

/** The generic complex: pyramid, enclosure, mortuary temple, cult pyramid. */
function buildGeneric(kit: Kit): void {
  const { baseM: b, heightM: h, encl } = PYRAMID_GENERIC;
  const E = (b * encl) / 2;
  // The court, paved, and the enclosure wall round it (a whisker of pavement
  // outside the wall carries the footprint: extentM = base × encl).
  kit.box(2 * E, 0.3, 2 * E, 0, 0.15, 0, PAVE);
  for (const s of [-1, 1]) {
    kit.masonry(2 * E, 1.6, 0, s * (E - 0.8), 0.3, 5.5, MUD, 0.9, 'matte', 3 + s);
    kit.masonry(1.6, 2 * E - 3.2, s * (E - 0.8), 0, 0.3, 5.5, MUD, 0.9, 'matte', 5 + s);
  }
  // The pyramid, cased, with a course or two of dark granite at the foot.
  frustum(kit, b / 2, b / 2, b / 2 - 1.2 / Math.tan(0.876), b / 2 - 1.2 / Math.tan(0.876), 0.3, 1.5, GRANITE);
  const k = 1 - 1.2 / h;
  frustum(kit, (b / 2) * k, (b / 2) * k, 0, 0, 1.5, h, TURA);
  arrises(kit, h, b * k, 1.5);
  // The mortuary temple against the east face: a court of pillars inside a
  // walled block (Sahure's had granite palm columns), its causeway going east.
  const tx = b / 2 + 9;
  kit.masonry(16, 26, tx, 0, 0.3, 7, '#d9ccad', 1, 'matte', 9);
  kit.box(10, 0.4, 14, tx + 1, 7.2, 0, '#cbbd9d'); // roof slab, proud
  kit.box(5, 2.2, 3.2, E - 2.6, 1.4, 0, '#cbbd9d'); // the gate where the causeway entered
  // The cult pyramid in the south-east corner of the court.
  const cb = b * 0.2, ch = pyramidHeight(cb, 50.2);
  frustum(kit, cb / 2, cb / 2, 0, 0, 0.3, 0.3 + ch, TURA, E - cb / 2 - 3, E - cb / 2 - 3);
}

/** The Step Pyramid: six stepped stages of dressed limestone. */
function buildDjoser(kit: Kit): void {
  const { baseEW, baseNS, heightM, steps } = DJOSER;
  const stepH = heightM / steps;
  // Each step's face leans in at about 72° (the accretion layers), and its
  // ledge is set so the top platform stays proportionate (judged): equal
  // insets on every side, so the plan keeps its 12 m difference E-W.
  const batter = stepH / Math.tan((72 * Math.PI) / 180);
  const inset = (Math.min(baseEW, baseNS) / 2 - 11) / steps;
  let ax = baseEW / 2, az = baseNS / 2;
  for (let i = 0; i < steps; i++) {
    const y0 = i * stepH, y1 = (i + 1) * stepH;
    const bx = ax - batter, bz = az - batter;
    // A shade per step too, so the six read apart from far off.
    const shade = FACE_SHADE.map((s) => s * (1 - 0.03 * (i % 2)));
    frustum(kit, ax, az, bx, bz, y0, y1, i % 2 ? '#e2d7bd' : TURA, 0, 0, 0, shade);
    ax -= inset;
    az -= inset;
  }
}

/** The Bent Pyramid: the steep lower part, the gentler upper part. */
function buildBent(kit: Kit): void {
  const { baseM, bendY, bendBaseM, heightM } = BENT;
  frustum(kit, baseM / 2, baseM / 2, bendBaseM / 2, bendBaseM / 2, 0, bendY, TURA);
  // A hair of overlap at the bend so its two slopes never open a seam.
  frustum(kit, bendBaseM / 2, bendBaseM / 2, 0, 0, bendY - 0.05, heightM, '#e4dbc3');
  arrises(kit, heightM, bendBaseM * 1.002, bendY);
  // The lower arrises, up to the bend.
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, -1], [-1, 1]] as const) {
    const g = new THREE.BufferGeometry();
    const w = 0.9, a = baseM / 2 * 0.999, c = bendBaseM / 2 * 1.002;
    const pos = [sx * a, 0.6, sz * a, sx * a, 0.6, sz * (a - w), sx * c, bendY, sz * c,
      sx * a, 0.6, sz * a, sx * (a - w), 0.6, sz * a, sx * c, bendY, sz * c];
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    kit.add(g, '#b8ad92');
  }
}

/** The Red Pyramid: one even 43°22′ slope, the first true pyramid finished. */
function buildRed(kit: Kit): void {
  const { baseM, heightM } = RED;
  frustum(kit, baseM / 2, baseM / 2, 0, 0, 0, heightM, TURA);
  arrises(kit, heightM, baseM);
}

/** The Pyramid of Cestius: white marble over a concrete core, on travertine. */
function buildCestius(kit: Kit): void {
  const { baseM, heightM, footM, footH } = CESTIUS;
  const fw = baseM + 2 * footM;
  kit.masonry(fw, fw, 0, 0, 0, footH, TRAVERTINE, 0.4, 'matte', 2);
  frustum(kit, baseM / 2, baseM / 2, 0, 0, footH, heightM, MARBLE, 0, 0, 0, [0.84, 0.7, 0.78, 0.97, 0.9]);
  arrises(kit, heightM, baseM, footH);
}

/** A row of steep Nubian pyramids, each with its chapel on the east side. */
function buildMeroe(kit: Kit): void {
  const t = Math.tan((MEROE.slopeDeg * Math.PI) / 180);
  // Bases (m) along the row, south to north. A REPRESENTATIVE row (judged),
  // not a plan of the North Cemetery: small and steep, a few large ones.
  const bases = [9, 13, 18, 11, 7, 15, 10, 8.5, 12];
  const span = MEROE.extentM;
  const zs = bases.map((_, i) => -span / 2 + 8 + (i / (bases.length - 1)) * (span - 16));
  // The ground the row stands on: a band of sand, so the footprint is the row's.
  kit.box(36, 0.12, span, 0, 0.06, 0, '#c9a46f');
  bases.forEach((b, i) => {
    const z = zs[i] + (rnd(i, 2) - 0.5) * 3;
    const x = (rnd(i, 3) - 0.5) * 8;
    const h = (b / 2) * t;
    // A plinth course, then the stepped-and-smoothed body (drawn smooth).
    kit.masonry(b + 0.8, b + 0.8, x, z, 0.12, 0.7, '#8e5e40', 0.3, 'matte', i);
    frustum(kit, b / 2, b / 2, 0.25, 0.25, 0.7, 0.7 + h, SANDSTONE, x, z);
    // The offering chapel on the east, fronted by a small pylon.
    const cx = x + b / 2 + 2.4;
    kit.masonry(4, 3.2, cx, z, 0.12, 2.8, '#9b6a4a', 0.5, 'matte', i + 20);
    gable(kit, 4, 3.2, cx, z, 2.8, 0.35, '#8a5c40');
    frustum(kit, 0.8, 2.6, 0.7, 2.1, 0.12, 4.2, '#a4724f', cx + 2.4, z);
  });
}

export type PyramidModel = 'pyramid' | 'pyramid-djoser' | 'pyramid-bent' | 'pyramid-red' | 'pyramid-cestius' | 'pyramid-meroe';
export const PYRAMID_MODELS: readonly PyramidModel[] = ['pyramid', 'pyramid-djoser', 'pyramid-bent', 'pyramid-red', 'pyramid-cestius', 'pyramid-meroe'];
export const isPyramidModel = (m: string): m is PyramidModel => (PYRAMID_MODELS as readonly string[]).includes(m);

/** Build one pyramid model into `group` (one merged piece). Returns its ground colour. */
export function buildPyramid(group: THREE.Group, model: PyramidModel): string {
  const root = new THREE.Group();
  root.name = model;
  root.scale.setScalar(ARCH_U);
  group.add(root);
  const kit = new Kit();
  if (model === 'pyramid-djoser') buildDjoser(kit);
  else if (model === 'pyramid-bent') buildBent(kit);
  else if (model === 'pyramid-red') buildRed(kit);
  else if (model === 'pyramid-cestius') buildCestius(kit);
  else if (model === 'pyramid-meroe') buildMeroe(kit);
  else buildGeneric(kit);
  kit.flush(root, { matte: { side: THREE.DoubleSide } });
  group.userData.selfRuined = true; // shown as built; never broken by ruinify()
  return model === 'pyramid-cestius' ? '#6f7a52' : model === 'pyramid-meroe' ? '#c9a46f' : '#d8c48a';
}
