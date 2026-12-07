import * as THREE from 'three';
import { Kit, apron, rnd, rubble } from './wonderKit';
import { PLANT, bronzeScrew, cypress, dried, fig, palm, pergola, pine, pomegranate, shrub, slopeBank } from './gardenPlants';

/**
 * Sennacherib's palace garden at Nineveh — a REPRESENTATION (06 Dec 2026).
 * The second variant of the Hanging Gardens (the first is hangingGardens.ts,
 * Babylon). Many scholars, following Stephanie Dalley (2013), now think THIS
 * is the garden behind the Hanging Gardens of the Seven Wonders. That is the
 * leading theory, not a proof, and it is not a second Wonder of the list.
 *
 * WHAT THE SOURCES SAY.
 *  - Sennacherib (r. 704-681 BCE) made Nineveh his capital c. 700 BCE and built
 *    the Southwest Palace on the Kuyunjik mound. His own inscriptions (clay
 *    prisms), as read by Dalley and in Archaeology magazine (Nov/Dec 2025),
 *    describe a palace garden built to look like a mountain landscape, with
 *    fruit trees and sweet-smelling plants, a "wonder for all peoples", watered
 *    by canals and by BRONZE devices lifting water. (Archaeology magazine.)
 *  - Nineteenth-century diggers found two broken reliefs of a tiered, tree-
 *    covered garden. One was in Sennacherib's palace: that slab is lost, and
 *    only the excavators' drawing (Layard's) survives. It shows a pillared
 *    walkway with trees planted on its layered roof, which Dalley calls "an
 *    astonishing coincidence" with the Greek writers. The other, in Ashurbanipal's
 *    North Palace (Sennacherib's grandson, r. 668-627 BCE), is British Museum
 *    BM 124939 (1856,0909.36): it shows a garden watered by an AQUEDUCT, with a
 *    bit-hilani pavilion, a royal stela, a path and pine, palm and vine. It is a
 *    LATER garden, a century on: we use it for the look of the parts, not as a
 *    picture of Sennacherib's own garden.
 *  - Sennacherib's inscription on the Jerwan aqueduct (still standing) is part
 *    of the canal system that fed Nineveh; Dalley puts it in an 80 km chain of
 *    canals, dams and aqueducts, with screws lifting water for the last part
 *    (Wikipedia 'Hanging Gardens of Babylon'; Land of Nineveh survey).
 *
 * WHAT IS NOT KNOWN, so every size here is a labelled ESTIMATE, not Diodorus'
 * 120 m copied across: no garden has been dug at Nineveh. The terrace size
 * (about 80 m wide, 60 m deep, 15 m high), the number of terraces (six), the
 * palace wing's size, where the aqueduct meets the hill, the screws' form and
 * place, the trees' kinds and places, and the whole layout. The model sits on
 * the Kuyunjik mound at 36.3594, 43.1528 (Esri imagery read 06 Dec 2026): the
 * ground falls toward the river Khosr on the EAST, so the model's front faces
 * east (bearing 90 degrees) and the terraces rise to the west. The garden's
 * true place on the mound is not known; this is the conservative choice.
 *
 * FRAME. Metres from the pin, authored with the front at +Z (east once turned
 * by facingDeg 90): x = north once turned, z = toward the river, y = up. The
 * hillside rises from +Z (low) to -Z (high). Scaled by U.
 *
 * THROUGH TIME (buildFrac, the phase bar and the globe's dated stages):
 *  < 0.45  -b30  c. 705 BCE  building: terraces and aqueduct rising
 *  < 0.85  -b70  c. 645 BCE  the garden grown full in Ashurbanipal's time
 *  ≥ 0.85  ''    c. 700 BCE  the garden new, its trees young
 *  ruined  -ruin 612 BCE     Nineveh falls; a worn mud-brick mound
 */
export type NinevehStage = 'building' | 'complete' | 'mature' | 'remains';

export function ninevehStage(buildFrac: number | undefined, ruined: boolean): NinevehStage {
  if (ruined) return 'remains';
  const f = buildFrac ?? 1;
  return f < 0.45 ? 'building' : f < 0.85 ? 'mature' : 'complete';
}

/** The measurements the tests (and the notes) rely on, in metres. ALL estimates. */
export const NINEVEH = {
  /** The ground slab under it all: the same in every stage (it carries the scale). */
  apronM: 140,
  apronH: 0.8,
  /** The planted hillside, an ESTIMATE: width, and six shelves each 10 m deep. */
  hillW: 80,
  shelves: 6,
  shelfD: 10,
  /** Each shelf rises 2.5 m, so the crest is 15 m above the ground. */
  rise: 2.5,
  crestM: 15,
  /** The front of the lowest shelf, east of the pin's middle. */
  zFront: 22,
  /** The palace wing's height, an ESTIMATE. */
  wingH: 12,
  /** Metres to model units. */
  U: 0.06,
};

const BUFF = '#c4a679';
const BUFF_DK = '#a98a5e';
const LIMESTONE = '#d6cba8';
const LIMESTONE_DK = '#b9ad88';
const SOIL = '#6b5236';
const BANK = '#5f8f3c';
const GALLERY = '#2a231c';
const WATER = '#4d7b84';
const GROUND = '#c8b58d';
const TIMBER = '#7a5a38';

export function buildNinevehGarden(group: THREE.Group, buildFrac: number | undefined, ruined = false): void {
  const stage = ninevehStage(buildFrac, ruined);
  const N = NINEVEH;
  const root = new THREE.Group();
  root.name = 'nineveh-garden';
  root.scale.setScalar(N.U);
  group.add(root);
  if (stage === 'remains') group.userData.selfRuined = true;
  const kit = new Kit();
  const hw = N.hillW / 2;

  apron(kit, N.apronM, N.apronM, N.apronH, GROUND);
  const G = N.apronH;
  const zf = (k: number) => N.zFront - k * N.shelfD; // the front edge of shelf k
  const yS = (k: number) => G + (k + 1) * N.rise; // the soil surface of shelf k
  const zBack = zf(N.shelves - 1) - N.shelfD; // the crest's back edge
  const aqZ = zf(2) - 5; // the aqueduct arrives across the third shelf
  const wingX1 = -(hw + 4), wingX0 = wingX1 - 24, wingZ0 = -30, wingZ1 = 30; // the wing lies south of the garden (local -x)

  // ---------- THE RUIN: a worn mound, aged and not blown up ----------
  if (stage === 'remains') {
    const nx = 56, nz = 44;
    const mound = new THREE.PlaneGeometry(N.hillW + 14, N.zFront - zBack + 18, nx, nz);
    mound.rotateX(-Math.PI / 2);
    const pos = mound.attributes.position;
    const cz = (N.zFront + zBack) / 2 - 1;
    for (let v = 0; v < pos.count; v++) {
      const x = pos.getX(v), z = pos.getZ(v) + cz;
      pos.setZ(v, z);
      const ex = Math.abs(x) / (hw + 7);
      const ez = Math.max(0, Math.min(1, (z - zBack + 9) / (N.zFront - zBack + 18))); // 0 at the back, 1 at the front
      const fall = Math.max(0, 1 - Math.pow(ex, 3)) * Math.max(0, Math.min(1, 1 - Math.pow(ez, 2.4)));
      const gully = Math.sin(x * 0.21 + z * 0.06) * 0.7 + Math.cos(z * 0.25 - x * 0.08) * 0.5;
      pos.setY(v, G + Math.max(0, (2.5 + 10 * (1 - ez) + gully * 1.4) * fall));
    }
    mound.computeVertexNormals();
    kit.add(mound, '#a58c68', 'matte', undefined, (_t, c) => 0.85 + 0.25 * Math.min(1, (c.y - G) / 12));
    // The palace wing: only a low, broken ridge of mud brick and a few limestone slabs.
    for (let k = 0; k < 7; k++) {
      const z = wingZ0 + 4 + k * 8.5 + rnd(k, 3) * 2;
      kit.masonry(4 + rnd(k, 4) * 3, 14, (wingX0 + wingX1) / 2 + (rnd(k, 5) - 0.5) * 5, z, G, G + 1.2 + rnd(k, 6) * 2.4, BUFF_DK, 0.6, 'matte', 20 + k);
    }
    // The aqueduct: four worn pier stumps standing on the plain, and fallen blocks.
    for (let b = 0; b < 4; b++) kit.masonry(1.6, 4, hw + 6 + b * 6.2, aqZ, G, G + 1.4 + rnd(b, 7) * 2.6, LIMESTONE_DK, 0.7, 'matte', 40 + b);
    rubble(kit, 50, 0, 0, N.apronM / 2 - 4, 1.1, LIMESTONE_DK, 31, G, (x, z) => Math.abs(x) < hw + 6 && z > zBack - 6 && z < N.zFront + 6);
    for (let k = 0; k < 14; k++) { // scrub on the mound
      const x = (rnd(k, 14) - 0.5) * N.hillW * 0.8, z = zBack + 6 + rnd(k, 15) * (N.zFront - zBack - 10);
      kit.put(new THREE.SphereGeometry(1.1 + rnd(k, 16), 6, 4), '#7d7a4a', 'matte', x, G + 3 + (1 - (z - zBack) / (N.zFront - zBack)) * 7, z, 0, 0, 0, 1, 0.5, 1);
    }
    kit.flush(root, { matte: { roughness: 1 } });
    return;
  }

  const building = stage === 'building';
  const built = building ? 4 : N.shelves; // shelves raised so far
  const youth = stage === 'mature' ? 1.25 : stage === 'complete' ? 0.85 : 0.35; // trees' growth

  // ---------- THE PALACE WING ----------
  // A long wing beside the garden (the garden lies "beside" the palace; the
  // wing's true outline is not known: a block on a stone base, with doorways,
  // crenellations and a pale band at the foot).
  {
    const wl = wingZ1 - wingZ0, cx = (wingX0 + wingX1) / 2, cz = (wingZ0 + wingZ1) / 2;
    kit.masonry(wingX1 - wingX0 + 2, wl + 2, cx, cz, G, G + 2.4, LIMESTONE, 0.8, 'matte', 60); // the stone platform
    const top = G + (building ? N.wingH * 0.6 : N.wingH);
    kit.masonry(wingX1 - wingX0, wl, cx, cz, G + 2.4, top, BUFF, 1.0, 'matte', 61, 0, 0.05);
    if (!building) {
      for (let i = 0; i < 6; i++) { // dark doorways in the face toward the garden
        const z = wingZ0 + 6 + i * ((wl - 12) / 5);
        kit.box(0.4, 4.8, 3.2, wingX1 + 0.1, G + 2.4 + 2.4, z, GALLERY);
      }
      for (let i = 0; i < 24; i++) kit.box(1.0, 1.0, 1.0, wingX1 - 0.6, top + 0.5, wingZ0 + 1.5 + i * 2.4, BUFF_DK); // merlons
    } else {
      kit.box(wingX1 - wingX0 - 2, 0.4, wl - 2, cx, top + 0.2, cz, BUFF_DK);
    }
  }

  // ---------- THE HILLSIDE ----------
  for (let k = 0; k < built; k++) {
    const z1 = zf(k), z0 = z1 - N.shelfD, y = yS(k);
    kit.masonry(N.hillW, N.shelfD, 0, (z0 + z1) / 2, G, y - 0.4, BUFF_DK, 0.9, 'matte', 80 + k, 0, 0.05); // earth and brick core
    kit.box(N.hillW, 0.4, N.shelfD, 0, y - 0.2, (z0 + z1) / 2, SOIL);
    if (!building) {
      // The planted bank in front of each shelf, ending in a low stone retaining wall.
      const run = 5, drop = 1.8, toe = N.rise - 0.2 - drop;
      const yb = y - N.rise - 0.03;
      slopeBank(kit, N.hillW, run, drop, 0, z1 - 0.3, y - 0.2, BANK, (_t, c) => 0.82 + 0.3 * Math.min(1, (c.y - yb) / N.rise), toe + 0.03);
      kit.box(N.hillW, toe, 0.5, 0, yb + 0.03 + toe / 2, z1 - 0.3 + run + 0.1, LIMESTONE);
    } else {
      // Raw terraces: stone facing going up the front of each, bare soil on top.
      kit.masonry(N.hillW, 1.2, 0, z1 + 0.5, G, y - 0.2, LIMESTONE_DK, 0.7, 'matte', 90 + k);
    }
  }
  // The flanks: a stone retaining wall each side that follows the hillside's line.
  for (const s of [-1, 1]) {
    const shape = new THREE.Shape();
    shape.moveTo(N.zFront + 6, G);
    for (let k = 0; k < built; k++) {
      const z1 = zf(k), y = yS(k);
      if (!building) {
        shape.lineTo(z1 - 0.3 + 5, y - N.rise + 0.9);
        shape.lineTo(z1 - 0.3 + 5, y - N.rise + 0.9 + (N.rise - 0.2 - 1.8));
        shape.lineTo(z1 - 0.3, y + 0.5);
      } else {
        shape.lineTo(z1 + 1, y - N.rise + 0.9);
        shape.lineTo(z1 + 1, y + 0.4);
      }
    }
    shape.lineTo(zBack, yS(built - 1) + 0.4);
    shape.lineTo(zBack, G);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 1.6, bevelEnabled: false });
    geo.rotateY(-Math.PI / 2);
    geo.translate(s > 0 ? hw + 1.6 : -hw, 0, 0);
    kit.add(geo, LIMESTONE_DK, 'matte', undefined, (_t, c) => 1 + (rnd(Math.floor((c.y - G) / 0.7) + (s > 0 ? 17 : 3), 3) - 0.5) * 0.16);
  }

  // ---------- THE AQUEDUCT ----------
  // Water arrives along a stone arcade from the south-west and reaches the hill at
  // the third shelf (a guess); canals run on from there. Round arches, simplified.
  const aqY = yS(2); // the water's level, level with shelf 2's soil
  const bay = 5, pier = 1.2, bays = 4, ph = aqY - G - 1.4; // arch panel height
  const aqW = 5;
  const archShape = (): THREE.ExtrudeGeometry => {
    const w = bay + pier, sh = new THREE.Shape();
    sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, ph); sh.lineTo(-w / 2, ph); sh.closePath();
    const hole = new THREE.Path();
    const sp = ph - bay / 2 - 0.9;
    hole.moveTo(-bay / 2, 0.05); hole.lineTo(-bay / 2, sp);
    hole.absarc(0, sp, bay / 2, Math.PI, 0, true);
    hole.lineTo(bay / 2, 0.05); hole.closePath();
    sh.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(sh, { depth: aqW, bevelEnabled: false });
    g.translate(0, 0, -aqW / 2);
    return g;
  };
  const xHill = hw + 1;
  const arch = archShape();
  for (let b = 0; b < bays; b++) {
    const x = xHill + bay / 2 + b * (bay + pier) + pier / 2;
    if (building && b >= 2) { // only the piers so far
      kit.masonry(pier, aqW, x + (bay + pier) / 2, aqZ, G, G + ph * 0.7, LIMESTONE, 0.7, 'matte', 100 + b);
      continue;
    }
    kit.add(arch.clone(), LIMESTONE, 'matte', new THREE.Matrix4().makeTranslation(x, G, aqZ), (_t, c) => 0.9 + rnd(Math.floor(c.y / 0.6) + b * 9, 4) * 0.2);
  }
  if (!building) {
    kit.masonry(pier, aqW, xHill + bays * (bay + pier) + pier / 2, aqZ, G, G + ph, LIMESTONE, 0.7, 'matte', 110);
    const len = bays * (bay + pier) + pier;
    kit.masonry(len, aqW, xHill + len / 2, aqZ, G + ph, aqY - 0.2, LIMESTONE, 0.7, 'matte', 111); // the trough's base
    kit.box(len, 0.12, 2.6, xHill + len / 2, aqY - 0.12, aqZ, WATER, 'marble'); // the water, far end at the plain
  }

  if (building) {
    // Timber ramps and brick stacks on the hill, scaffold at the aqueduct's end.
    for (let i = 0; i < 3; i++) kit.masonry(3.5, 2.5, -30 + i * 9, N.zFront + 7 + (i % 2), G, G + 1.2 + (i % 3) * 0.5, BUFF, 0.4, 'matte', 120 + i);
    for (let b = 0; b < 8; b++) kit.box(0.3, 8, 0.3, wingX1 + 1.2, G + 4, wingZ0 + 5 + b * 7.5, TIMBER); // scaffold poles on the wing
    for (let yy = 3; yy < 8; yy += 2.5) kit.box(0.3, 0.3, wingZ1 - wingZ0 - 4, wingX1 + 1.2, G + yy, 0, TIMBER);
    // A haul ramp of earth up the front of the hill, and a few young trees on the first shelf.
    kit.masonry(6, 22, -18, N.zFront + 8, G, G + 2.2, BUFF_DK, 1.1, 'matte', 130);
    for (let i = 0; i < 6; i++) pine(kit, -36 + i * 13, yS(0), zf(0) - 3 - (i % 2) * 2, 140 + i, 3.5, 0);
    kit.flush(root);
    return;
  }

  // ---------- THE WATER: canals across the slope, cascades, screws ----------
  for (let k = 0; k < N.shelves; k++) {
    const y = yS(k);
    kit.box(N.hillW - 4, 0.14, 0.9, 0, y + 0.02, zf(k) - 2.5, WATER, 'marble'); // a canal across each shelf
    if (k >= 1) { // a cascade down the bank in front of the shelf, alternating ends
      const x = k % 2 ? -(hw - 6) : hw - 6, run = 5, drop = 1.8;
      kit.put(new THREE.BoxGeometry(1.0, 0.1, Math.hypot(run, drop)), WATER, 'marble', x, y - 0.2 - drop / 2 + 0.05, zf(k) - 0.3 + run / 2, Math.atan2(drop, run), 0, 0);
    }
  }
  kit.box(N.hillW - 4, 0.14, 0.9, 0, aqY + 0.12, aqZ, WATER, 'marble'); // the head canal from the aqueduct
  // The second lift: two bronze screws up the south flank, from the arrival
  // level toward the crest (Sennacherib's text: bronze; the form is a guess).
  const sx = hw + 3.2;
  bronzeScrew(kit, new THREE.Vector3(sx, aqY + 0.3, aqZ - 6), new THREE.Vector3(sx, yS(3) + 1.3, zf(3) - 5), 0.8);
  bronzeScrew(kit, new THREE.Vector3(sx, yS(3) + 0.9, zf(3) - 5), new THREE.Vector3(sx, yS(5) + 1.3, zf(5) - 4), 0.8);
  kit.masonry(2.8, 2.8, sx, aqZ - 5, G, aqY, LIMESTONE_DK, 0.7, 'matte', 150); // the tank the first screw stands in
  kit.masonry(2.8, 2.8, sx, zf(3) - 5, G, yS(3) + 0.3, LIMESTONE_DK, 0.7, 'matte', 151);

  // ---------- THE PATH, THE STELA, THE PAVILION ----------
  const pathC = '#e0d6b4';
  for (let k = 0; k < N.shelves; k++) {
    const x = k % 2 ? -30 : 30, y = yS(k);
    kit.box(1.8, 0.06, 4.8, x, y + 0.04, zf(k) - 2.4 - 0.2, pathC); // across the shelf
    if (k + 1 < N.shelves) { // up the next bank, slanted to its slope
      const run = 5, drop = 1.8, zT = zf(k + 1) - 0.3;
      kit.put(new THREE.BoxGeometry(1.8, 0.06, Math.hypot(run, drop)), pathC, 'matte', x, yS(k + 1) - 0.2 - drop / 2 + 0.06, zT + run / 2, Math.atan2(drop, run), 0, 0);
    }
  }
  // A royal stela on the fifth shelf: a tall slab with a rounded top on a low base.
  {
    const x = 18, z = zf(4) - 3, y = yS(4);
    kit.box(1.7, 0.4, 1.3, x, y + 0.2, z, LIMESTONE);
    kit.box(1.1, 2.4, 0.45, x, y + 0.4 + 1.2, z, LIMESTONE);
    kit.put(new THREE.CylinderGeometry(0.55, 0.55, 0.45, 10, 1, false, 0, Math.PI), LIMESTONE, 'matte', x, y + 0.4 + 2.4, z, Math.PI / 2, 0, Math.PI / 2);
  }
  // A small bit-hilani pavilion on the top shelf: a porch with two columns.
  {
    const px = 30, pz = zBack + 4.5, py = yS(5), pw = 10, pd = 7;
    kit.masonry(pw, pd, px, pz, py, py + 4.2, BUFF, 1.0, 'matte', 160);
    kit.box(pw + 0.5, 0.35, pd + 0.5, px, py + 4.2 + 0.17, pz, BUFF_DK);
    kit.box(2.4, 3, 0.3, px, py + 1.5, pz + pd / 2 + 0.1, GALLERY); // the doorway behind the porch
    for (const s of [-1, 1]) {
      kit.put(new THREE.CylinderGeometry(0.4, 0.4, 3.6, 8), LIMESTONE, 'matte', px + s * 2.6, py + 2.1, pz + pd / 2 + 1.4);
      kit.box(1.1, 0.5, 1.1, px + s * 2.6, py + 0.25, pz + pd / 2 + 1.4, LIMESTONE_DK); // a base
    }
    kit.box(pw - 1, 0.5, 2.0, px, py + 3.9, pz + pd / 2 + 1.4, BUFF_DK); // the porch roof
  }

  // ---------- THE ROOFED COLONNADE with trees on its roof ----------
  // From the lost Layard drawing of Sennacherib's relief (Dalley): a pillared
  // walkway whose layered roof carries trees. Its place and size are a guess.
  {
    const cx0 = -34, cx1 = 18, cz = zBack + 4.2, cw = 5.4, ch = 3.2, cy = yS(5);
    const len = cx1 - cx0, mid = (cx0 + cx1) / 2;
    kit.box(len + 0.6, 0.3, cw + 0.6, mid, cy + 0.15, cz, LIMESTONE);
    const cols = 15;
    for (let i = 0; i < cols; i++) {
      const x = cx0 + 0.8 + (i / (cols - 1)) * (len - 1.6);
      for (const s of [-1, 1]) {
        kit.put(new THREE.CylinderGeometry(0.34, 0.4, ch, 8), LIMESTONE, 'matte', x, cy + 0.3 + ch / 2, cz + s * (cw / 2 - 0.5));
        kit.box(0.9, 0.2, 0.9, x, cy + 0.3 + ch + 0.05, cz + s * (cw / 2 - 0.5), LIMESTONE_DK);
      }
    }
    const ry = cy + 0.3 + ch + 0.15;
    kit.box(len + 0.4, 0.4, cw + 0.4, mid, ry + 0.2, cz, BUFF_DK); // the roof, in layers
    kit.box(len + 0.4, 0.12, cw + 0.4, mid, ry + 0.46, cz, '#2e2a26');
    kit.box(len + 0.2, 0.4, cw + 0.2, mid, ry + 0.68, cz, SOIL);
    const top = ry + 0.88;
    for (let i = 0; i < 9; i++) {
      const x = cx0 + 3 + i * ((len - 6) / 8), z = cz + (rnd(i, 61) - 0.5) * 1.6;
      if (i % 3 === 0) cypress(kit, x, top, z, 500 + i, 5.5 * (youth > 1 ? 1.2 : 0.95));
      else if (i % 3 === 1) fig(kit, x, top, z, 500 + i, 1.2 * (youth > 1 ? 1.25 : 1));
      else pine(kit, x, top, z, 500 + i, 4.4 * (youth > 1 ? 1.25 : 0.95));
    }
  }

  // ---------- THE PLANTING ----------
  // Mixed trees on the shelves and on the banks: pine, cypress, date palm, fig,
  // pomegranate, a grape pergola, vines. Young in the first stage, full in the
  // second. A guess; see gardenPlants.ts.
  const blocked = (x: number, z: number): boolean => {
    for (let k = 0; k < N.shelves; k++) {
      const pxk = k % 2 ? -30 : 30;
      if (Math.abs(x - pxk) < 1.8 && z < zf(k) && z > zf(k) - 5.2) return true; // the path
      if (Math.abs(z - (zf(k) - 2.5)) < 0.9) return true; // a canal
    }
    if (z < zBack + 9 && x > -37 && x < 21 && z > zBack - 0.5) return true; // the colonnade
    if (z < zBack + 9 && x > 24 && x < 36) return true; // the pavilion
    if (Math.abs(x - 18) < 2.5 && Math.abs(z - (zf(4) - 3)) < 2) return true; // the stela
    if (x < -hw + 1 || x > hw - 1) return true;
    return false;
  };
  let t = 0;
  const grow = youth;
  for (let k = 0; k < N.shelves; k++) {
    const y = yS(k), z1 = zf(k);
    if (k === 1) pergola(kit, -32, -6, y, z1 - 7.2, 3.2, 600, 0); // a grape pergola
    for (let i = 0; i < 30; i++, t++) {
      const x = -hw + 3 + rnd(t, 1) * (N.hillW - 6);
      const onBank = rnd(t, 2) < 0.55 && k >= 1;
      const u = rnd(t, 3);
      const z = onBank ? z1 - 0.3 + 0.1 + u * 4.5 : z1 - 0.8 - u * 4.2;
      const yy = onBank ? y - 0.2 - u * 1.8 * (4.5 / 5) : y;
      if (blocked(x, z) || (k === 1 && !onBank && x > -34 && x < -4 && Math.abs(z - (z1 - 7.2)) < 2.4)) continue;
      const pick = rnd(t, 14);
      const g = grow * (0.85 + rnd(t, 4) * 0.4);
      if (pick < 0.2) palm(kit, x, yy, z, t, (7 + rnd(t, 3) * 3) * g);
      else if (pick < 0.42) pine(kit, x, yy, z, t, (5.5 + rnd(t, 3) * 3) * g);
      else if (pick < 0.54) cypress(kit, x, yy, z, t, (6.5 + rnd(t, 3) * 3) * g);
      else if (pick < 0.72) fig(kit, x, yy, z, t, (1.6 + rnd(t, 4)) * g);
      else if (pick < 0.84) pomegranate(kit, x, yy, z, t, (1.0 + rnd(t, 4) * 0.5) * g);
      else shrub(kit, x, yy, z, t, (0.8 + rnd(t, 4) * 0.5) * g);
    }
    // Vines trailing over the retaining walls.
    if (k >= 1) {
      for (let v = 0; v < 12; v++) {
        const x = -hw + 4 + v * ((N.hillW - 8) / 11);
        const len = 0.5 + rnd(v + k * 17, 7) * 0.7;
        kit.box(1.1, len, 0.3, x, y - N.rise + (N.rise - 0.2 - 1.8) - len / 2, z1 - 0.3 + 5 + 0.5, dried(PLANT.vine, 0)); // hanging from the retaining wall's top
      }
    }
  }
  kit.flush(root);
}
