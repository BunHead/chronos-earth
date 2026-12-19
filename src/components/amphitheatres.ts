import * as THREE from 'three';
import { Kit, rnd } from './wonderKit';
import { archPanelGeo, ellipseBank, ellipseWall } from './archetypeKit';
import { AMPH_EARTH, AMPH_ELJEM, AMPH_NIMES, ARCH_U } from '../lib/archetypeDims';

/**
 * Roman amphitheatres in TRUE METRES (Dec 2026) — the Monument Model Audit's
 * third redo. The old 'amphitheatre' archetype drew a four-storey Colosseum
 * clone (the owner: "taller than it should be") for all 128 amphitheatres the
 * keyword sent it, earth-banked provincial ones among them. Now there are
 * three forms, each one piece:
 *
 *  amphitheatre          THE GENERIC FORM, and the commonest one: an earth
 *                        bank revetted in stone, timber seating on it, a stone
 *                        arena wall, two axial entrances and two boxes on the
 *                        short axis (Caerleon, Silchester, Cirencester and most
 *                        of the frontier ones). About 82 × 70 m, the bank 7 m:
 *                        typical of the class, judged, not one site's survey.
 *  amphitheatre-masonry  a two-storey stone amphitheatre: the Arena of Nîmes,
 *                        133 × 101 m, arena 68 × 38 m, a 21 m facade of two
 *                        storeys of 60 arches with an attic (Wikipedia, from
 *                        the city of Nîmes' figures). Arles is its twin.
 *  amphitheatre-great    a three-storey one: El Jem (Thysdrus), 148 × 122 m
 *                        (Wikipedia), three arcaded storeys about 36 m high.
 *
 * Every form has real see-through arches where it has arches (the craft
 * book's technique), the true ellipse tangent for every bay, and the seating
 * as banded tiers. The arena's size and the number of bays at El Jem are
 * judged; the info panel says so (lib/archetypeNote.ts). The amphitheatres
 * are drawn AS BUILT: the globe shows a generic archetype from its build date.
 *
 * FRAME. Metres about the arena's centre, the long axis east-west (x), scaled
 * by ARCH_U. Facing 0 lays the long axis east-west on the globe.
 */
export type AmphitheatreModel = 'amphitheatre' | 'amphitheatre-masonry' | 'amphitheatre-great';
export const AMPHITHEATRE_MODELS: readonly AmphitheatreModel[] = ['amphitheatre', 'amphitheatre-masonry', 'amphitheatre-great'];
export const isAmphitheatreModel = (m: string): m is AmphitheatreModel => (AMPHITHEATRE_MODELS as readonly string[]).includes(m);

const SAND = '#d9c08a';
const STONE = '#b7a88a';
const STONE_DK = '#9a8b70';
const TURF = '#6f7b46';
const TIMBER = '#7d6446';
const LIMESTONE = '#d6c7a4';
const LIMESTONE_DK = '#bfae88';

/** Ramanujan's perimeter of an ellipse. */
export const ellipsePerimeter = (a: number, b: number) => Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));

/** An angle within `half` (radians) of any of `axes`. */
const near = (t: number, axes: number[], half: number) =>
  axes.some((a) => Math.abs(Math.atan2(Math.sin(t - a), Math.cos(t - a))) < half);

function buildEarth(kit: Kit): void {
  const { outerA, outerB, arenaA, arenaB, bankH } = AMPH_EARTH;
  const segs = 96;
  // An angular gap (on the bank's mid-line) of about w metres at angle a.
  const gapAt = (w: number, a: number) => w / (2 * Math.hypot(((outerA + arenaA) / 2) * Math.sin(a), ((outerB + arenaB) / 2) * Math.cos(a)));
  const mainGap = gapAt(7, 0);
  const sideGap = gapAt(4.5, Math.PI / 2);
  const isEntrance = (t: number) => near(t, [0, Math.PI], mainGap);
  const isBox = (t: number) => near(t, [Math.PI / 2, -Math.PI / 2], sideGap);
  // The arena floor of sand, a whisker above the ground.
  kit.add(new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2), SAND, 'matte',
    new THREE.Matrix4().makeScale(arenaA, 1, arenaB).setPosition(0, 0.15, 0));
  // The arena wall: stone, 3.2 m, broken only by the two axial gates.
  ellipseWall(kit, arenaA + 0.6, arenaB + 0.6, 1.2, 0, 3.2, segs, STONE, (t) => !isEntrance(t), 0.6);
  // The bank, in bands: timber seating on turf, from the arena wall's top up
  // to the walk behind the top row. Gaps where the entrances pass through.
  const rows = 7;
  for (let k = 0; k < rows; k++) {
    const f0 = k / rows, f1 = (k + 1) / rows;
    const lerp = (a: number, b: number, f: number) => a + (b - a) * f;
    const ai = lerp(arenaA + 1.2, outerA - 3, f0), bi = lerp(arenaB + 1.2, outerB - 3, f0);
    const ao = lerp(arenaA + 1.2, outerA - 3, f1), bo = lerp(arenaB + 1.2, outerB - 3, f1);
    ellipseBank(kit, ai, bi, lerp(3.2, bankH, f0), ao, bo, lerp(3.2, bankH, f1), segs, k % 2 ? TIMBER : '#8a7150',
      (i) => 1 + (rnd(i, k) - 0.5) * 0.08, (t) => !isEntrance(t) && !(isBox(t) && k < 2));
  }
  // The top walk and the outer slope of the bank, turfed.
  ellipseBank(kit, outerA - 3, outerB - 3, bankH, outerA - 1.6, outerB - 1.6, bankH, segs, TURF, undefined, (t) => !isEntrance(t));
  // The stone revetment round the outside, with a parapet and buttresses.
  ellipseWall(kit, outerA - 0.8, outerB - 0.8, 1.6, 0, bankH + 1, segs, STONE_DK, (t) => !isEntrance(t), 0.7);
  const bays = 32;
  for (let i = 0; i < bays; i++) {
    const t = (i / bays) * Math.PI * 2 + Math.PI / bays;
    if (near(t, [0, Math.PI], mainGap * 1.6)) continue;
    const x = Math.cos(t) * (outerA + 0.2), z = Math.sin(t) * (outerB + 0.2);
    kit.box(1.4, bankH * 0.9, 1.6, x, bankH * 0.45, z, STONE_DK, 'matte', Math.atan2(-outerB * Math.cos(t), -outerA * Math.sin(t)));
  }
  // The two main entrances: passages walled on both sides through the bank.
  for (const s of [-1, 1]) {
    for (const side of [-1, 1]) {
      const len = outerA - arenaA;
      kit.masonry(len, 1, s * (arenaA + len / 2), side * 3.9, 0, bankH * 0.8, STONE, 0.6, 'matte', 7 + side);
    }
  }
  // The boxes (tribunalia) on the short axis, over small chambers.
  for (const s of [-1, 1]) {
    kit.masonry(6, 3.4, 0, s * (arenaB + 2.3), 0, 4.2, STONE, 0.6, 'matte', 11 + s);
    kit.box(6.4, 0.3, 3.8, 0, 4.35, s * (arenaB + 2.3), STONE_DK);
  }
}

/** A masonry amphitheatre with `storeys` arcaded storeys (+ attic for two). */
function buildMasonry(kit: Kit, spec: typeof AMPH_NIMES | typeof AMPH_ELJEM, attic: boolean): void {
  const { arenaA, arenaB, heightM, bays, storeys } = spec;
  // The facade's centre line: the cornices, pilasters and consoles stand up
  // to 1.25 m proud of it, so the outermost face is the published size.
  const A = spec.outerA - 1.25, B = spec.outerB - 1.25;
  const atticH = attic ? heightM * 0.14 : 0;
  const storeyH = (heightM - atticH) / storeys;
  const per = ellipsePerimeter(A, B);
  const bayW = (per / bays) * 1.025; // overlap a whisker so piers never go coplanar
  const panel = archPanelGeo(bayW, storeyH, 1.6, bayW * 0.56, storeyH * 0.52);
  const inner = archPanelGeo(bayW * 0.86, storeyH * 0.9, 1.2, bayW * 0.5, storeyH * 0.48);
  const ryAt = (t: number, a: number, b: number) => Math.atan2(-b * Math.cos(t), -a * Math.sin(t));
  // The arena and its podium wall.
  kit.add(new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2), SAND, 'matte',
    new THREE.Matrix4().makeScale(arenaA, 1, arenaB).setPosition(0, 0.15, 0));
  ellipseWall(kit, arenaA + 0.7, arenaB + 0.7, 1.4, 0, 3.6, 96, LIMESTONE_DK, (t) => !near(t, [0, Math.PI], 0.09), 0.6);
  for (let i = 0; i < bays; i++) {
    const t = ((i + 0.5) / bays) * Math.PI * 2;
    const ry = ryAt(t, A, B);
    for (let k = 0; k < storeys; k++) {
      const m = new THREE.Matrix4().makeRotationY(ry).setPosition(Math.cos(t) * A, k * storeyH, Math.sin(t) * B);
      // Storeys graded a little lighter upward, each bay a touch apart.
      kit.add(panel, k % 2 ? LIMESTONE_DK : LIMESTONE, 'matte', m, () => 0.96 + rnd(i, k) * 0.08);
      // The cornice that bands the storey's top, proud of the face.
      kit.box(bayW, 0.45, 2.2, Math.cos(t) * A, (k + 1) * storeyH - 0.2, Math.sin(t) * B, LIMESTONE_DK, 'matte', ry);
    }
    // The inner ring (the second ambulatory), one storey lower.
    const ia = A - 6.5, ib = B - 6.5;
    for (let k = 0; k < storeys - 1; k++) {
      if (i % 2) continue; // half as many, wider bays (the inner ring is shorter)
      const ti = ((i + 1) / bays) * Math.PI * 2;
      const m = new THREE.Matrix4().makeRotationY(ryAt(ti, ia, ib)).setPosition(Math.cos(ti) * ia, k * storeyH * 0.9, Math.sin(ti) * ib);
      const g = inner.clone().applyMatrix4(new THREE.Matrix4().makeScale(2 * (ellipsePerimeter(ia, ib) / per), 1, 1));
      kit.add(g, LIMESTONE_DK, 'matte', m);
    }
    if (attic) {
      // The attic: a solid band, with a console for a velarium mast every bay.
      kit.masonry(bayW, 1.4, Math.cos(t) * A, Math.sin(t) * B, storeys * storeyH, heightM - 0.4, LIMESTONE, 0.7, 'matte', i, ry);
      kit.box(0.5, 0.5, 0.9, Math.cos(t) * (A + 0.8), heightM - 1.8, Math.sin(t) * (B + 0.8), LIMESTONE_DK, 'matte', ry);
    }
    kit.box(bayW, 0.5, 2.4, Math.cos(t) * A, heightM - 0.15, Math.sin(t) * B, LIMESTONE_DK, 'matte', ry); // crowning cornice
  }
  // Pilasters between the arches, a whisker proud of the face.
  for (let i = 0; i < bays; i++) {
    const t = (i / bays) * Math.PI * 2;
    const ry = ryAt(t, A, B);
    for (let k = 0; k < storeys; k++) {
      kit.box(0.9, storeyH * 0.86, 0.5, Math.cos(t) * (A + 0.95), k * storeyH + storeyH * 0.45, Math.sin(t) * (B + 0.95), LIMESTONE, 'matte', ry);
    }
  }
  // The seating, in banded tiers (maeniana) from the podium to the top
  // gallery, with a walk (praecinctio) between the bands.
  const tiers = storeys === 3 ? 4 : 3;
  for (let k = 0; k < tiers; k++) {
    const f0 = k / tiers, f1 = (k + 1) / tiers;
    const lerp = (a: number, b: number, f: number) => a + (b - a) * f;
    const yTop = heightM - atticH - 1.5;
    ellipseBank(kit, lerp(arenaA + 1.4, A - 2, f0), lerp(arenaB + 1.4, B - 2, f0), lerp(3.6, yTop, f0),
      lerp(arenaA + 1.4, A - 2, f1) - 1, lerp(arenaB + 1.4, B - 2, f1) - 1, lerp(3.6, yTop, f1), 96,
      k % 2 ? '#c9b791' : '#d3c29c', (i) => (i % 2 ? 0.92 : 1)); // the entrances run UNDER the seats
    // The walk at the top of the band: a level ring.
    ellipseBank(kit, lerp(arenaA + 1.4, A - 2, f1) - 1, lerp(arenaB + 1.4, B - 2, f1) - 1, lerp(3.6, yTop, f1),
      lerp(arenaA + 1.4, A - 2, f1), lerp(arenaB + 1.4, B - 2, f1), lerp(3.6, yTop, f1), 96, '#b9a983');
  }
}

/** Build one amphitheatre model into `group` (one merged piece). Returns its ground colour. */
export function buildAmphitheatre(group: THREE.Group, model: AmphitheatreModel): string {
  const root = new THREE.Group();
  root.name = model;
  root.scale.setScalar(ARCH_U);
  group.add(root);
  const kit = new Kit();
  if (model === 'amphitheatre-masonry') buildMasonry(kit, AMPH_NIMES, true);
  else if (model === 'amphitheatre-great') buildMasonry(kit, AMPH_ELJEM, false);
  else buildEarth(kit);
  kit.flush(root, { matte: { side: THREE.DoubleSide } });
  group.userData.selfRuined = true; // drawn as built; ruinify() would only invent a ruin
  return model === 'amphitheatre' ? '#6f7b46' : '#a89470';
}
