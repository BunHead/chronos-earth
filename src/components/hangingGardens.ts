import * as THREE from 'three';
import { Kit, apron, rnd, rubble } from './wonderKit';
import { PLANT, bronzeScrew, cypress, dried, fig, palm, pergola, pine, pomegranate, shrub, slopeBank, broadTree } from './gardenPlants';

/**
 * The Hanging Gardens of Babylon — a REPRESENTATION, and the most uncertain
 * of the Wonders (Dec 2026; second pass 06 Dec 2026). No Babylonian text
 * mentions them and no trace has been found at Babylon; many scholars now
 * think they were Sennacherib's palace garden at Nineveh (see
 * ninevehGarden.ts, the second variant), others that they were never real.
 * This model draws what the Greek and Roman writers describe, on the
 * traditional site. Koldewey's vaulted building at Babylon, once thought to be
 * the gardens, is now generally read as storerooms.
 *
 * SECOND PASS (what changed). The five equal steps are softened: each riser is
 * now a planted bank sloping down to a low arcade, so the whole reads as a
 * green theatre-like hillside, not a stepped pyramid (the size, the 25 m top
 * and the south-to-north rise are unchanged). Added: a roofed colonnade with
 * trees on its roof on the top terrace (Dalley matches this to the lost
 * Layard drawing of a Nineveh relief, and to the Greek writers), Strabo's
 * stairway beside the screws, bronze screws (Sennacherib's text says bronze),
 * and a richer planting: date palms, vines, pines and fruit trees.
 *
 * SOURCES (links in the PR).
 *  - Diodorus Siculus 2.10 (1st century BCE, after Cleitarchus and Ctesias),
 *    as given by Wikipedia ('Hanging Gardens of Babylon') and Archaeology
 *    magazine (Nov/Dec 2025): square, each side about 4 plethra (about 120 m);
 *    the terraces rising one above another so that it "recalled the shape of
 *    a theater"; the uppermost gallery 50 cubits (about 25 m) high; brick
 *    walls 22 ft (6.7 m) thick; soil deep enough for the largest trees,
 *    watered from the Euphrates. Diodorus also lists the roof under the soil
 *    in layers (reeds in bitumen, baked brick, lead); that detail is drawn as
 *    bands on the terrace edges.
 *  - Strabo 16.1.5 (via Wikipedia): water raised from the Euphrates by screws,
 *    and a stairway beside them (the stair is drawn on the west side, a guess).
 *  - Josephus quoting Berossus (c. 290 BCE): Nebuchadnezzar II (r. 605-562 BCE)
 *    built it for his Median queen; "very high walls, supported by stone
 *    pillars". Archaeology magazine: Josephus is the only source naming him.
 *  - Stephanie Dalley (Oxford), in Archaeology magazine and Wikipedia: the
 *    Nineveh reliefs show "a pillared walkway" and layered roofing under the
 *    trees, "an astonishing coincidence with what Greek writers say".
 *
 * DATES (all hedged; none is a record of the gardens themselves). Building
 * shown from 605 BCE (Nebuchadnezzar's accession) and the gardens from c. 600
 * BCE (the pin's date). Neglected from 275 BCE, when a tablet records the
 * people of Babylon moved to the new city of Seleucia (Britannica; University
 * of Münster). A ruined mound from c. 100 CE (Wikipedia: one view is that
 * they were destroyed about the 1st century CE). Not shown after 1899, when
 * Robert Koldewey began digging Babylon (1899-1917) and found no certain trace.
 *
 * NOT IN ANY SOURCE, so a guess: the number of terraces (five), which side is
 * the low "stage" of the theatre (south), the galleries' piers, the slope of
 * the planted banks, the colonnade's place and height, the trees' kinds and
 * places, the screws' form and side (west, toward the river), the stair's
 * place, and every stage but the finished one.
 *
 * FRAME. Metres from the pin: x = east, z = south (north = −Z), y = up. The
 * terraces rise from the south (+Z) to the north. Scaled by U.
 *
 * THROUGH TIME (buildFrac, the phase bar and the globe's dated stages):
 *  < 0.45  -b30  605 BCE    building: the vaults and galleries going up, no
 *                           soil yet, brick stacks, scaffolding
 *  < 0.80  -b60  275 BCE    neglected: the trees thinned and brown, the
 *                           screws broken, some galleries fallen in
 *  ≥ 0.80  ''    c. 600 BCE the gardens
 *  ruined  -ruin c. 100 CE  a weathered mud-brick mound, until 1899
 */
export type GardensStage = 'building' | 'complete' | 'neglected' | 'remains';

export function gardensStage(buildFrac: number | undefined, ruined: boolean): GardensStage {
  if (ruined) return 'remains';
  const f = buildFrac ?? 1;
  return f < 0.45 ? 'building' : f < 0.8 ? 'neglected' : 'complete';
}

/** The measurements the tests (and the notes) rely on, in metres. */
export const GARDENS = {
  /** Diodorus: each side about 4 plethra (a plethron about 30 m). */
  sideM: 120,
  /** The ground slab under it all, the same in every stage (it carries the scale). */
  apronM: 128,
  apronH: 0.8,
  /** Diodorus: the uppermost gallery 50 cubits (a cubit about 0.5 m). */
  topM: 25,
  /** Diodorus: brick walls 22 ft thick. */
  wallM: 6.7,
  terraces: 5,
  /** Metres to model units. */
  U: 0.06,
};

const BRICK = '#b48a5e';
const BANK = '#5c8a38';
const STONE_PALE = '#d3c7a6';
const BRICK_DK = '#94704b';
const BITUMEN = '#2e2a26';
const LEAD = '#8d9196';
const SOIL = '#6b5236';
const GALLERY = '#2a231c';
const WATER = '#4d7b84';
const TIMBER = '#7a5a38';
const GROUND = '#c2ab84';

export function buildHangingGardens(group: THREE.Group, buildFrac: number | undefined, ruined = false): void {
  const stage = gardensStage(buildFrac, ruined);
  const H = GARDENS;
  const root = new THREE.Group();
  root.name = 'hanging-gardens';
  root.scale.setScalar(H.U);
  group.add(root);
  if (stage === 'remains') group.userData.selfRuined = true;
  const kit = new Kit();
  const half = H.sideM / 2;

  apron(kit, H.apronM, H.apronM, H.apronH, GROUND);
  const G = H.apronH;

  if (stage === 'remains') {
    // A low mound of slumped mud brick, highest at the north where the top
    // terrace stood, gullied by rain, with a few stubs of wall standing.
    const n = 40;
    const mound = new THREE.PlaneGeometry(H.sideM + 4, H.sideM + 4, n, n);
    mound.rotateX(-Math.PI / 2);
    const pos = mound.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const x = pos.getX(v), z = pos.getZ(v);
      const e = Math.max(Math.abs(x), Math.abs(z)) / (half + 2); // 0 middle, 1 edge
      const north = (half - z) / H.sideM;
      const fall = Math.max(0, 1 - Math.pow(e, 3)); // rounded shoulders
      const gully = Math.sin(x * 0.19 + z * 0.05) * 0.9 + Math.cos(z * 0.23 - x * 0.07) * 0.7;
      pos.setY(v, G + Math.max(0, (3 + 12 * north + gully * 1.8) * fall));
    }
    mound.computeVertexNormals();
    kit.add(mound, '#9c8262', 'matte', undefined, (_t, c) => 0.85 + 0.2 * Math.min(1, (c.y - G) / 14));
    for (let k = 0; k < 9; k++) { // stubs of the thick walls
      const a = rnd(k, 1) * Math.PI * 2;
      const x = Math.cos(a) * (half - 6), z = Math.sin(a) * (half - 6);
      kit.masonry(6 + rnd(k, 2) * 8, 4, x, z, G, G + 3 + rnd(k, 3) * 4, BRICK_DK, 0.6, 'matte', 20 + k, a);
    }
    rubble(kit, 60, 0, 0, H.apronM / 2 - 3, 1.2, BRICK_DK, 31, G, (x, z) => Math.max(Math.abs(x), Math.abs(z)) < half - 2 || Math.max(Math.abs(x), Math.abs(z)) > H.apronM / 2 - 2);
    for (let k = 0; k < 16; k++) { // scrub on the mound
      const x = (rnd(k, 4) - 0.5) * H.sideM * 0.8, z = (rnd(k, 5) - 0.5) * H.sideM * 0.8;
      kit.add(new THREE.SphereGeometry(1.3 + rnd(k, 6), 6, 4), '#7d7a4a', 'matte',
        new THREE.Matrix4().compose(new THREE.Vector3(x, G + 4 + (0.5 - z / H.sideM) * 6, z), new THREE.Quaternion(), new THREE.Vector3(1, 0.5, 1)));
    }
    kit.flush(root, { matte: { roughness: 1 } });
    return;
  }

  // ===================================================================
  // THE TERRACES — rising from south to north "like a theatre". Second pass:
  // each riser is a planted BANK sloping down to a low arcade of piers (Berossus:
  // walls supported by stone pillars), so the whole reads as a green
  // hillside and not a stepped pyramid. Under each terrace the layered roof
  // (reeds and bitumen, brick, lead) and then the soil and trees (Diodorus).
  // ===================================================================
  const depth = H.sideM / H.terraces; // 24 m
  const rise = H.topM / H.terraces; // 5 m
  const built = stage === 'building' ? 3 : H.terraces; // terraces whose vaults are up
  const neglected = stage === 'neglected';
  const dry = neglected ? 0.6 : 0;
  const inner = H.sideM - 2 * H.wallM;
  const bankRun = (k: number) => (k === 0 ? 2.4 : 12.5); // a guess; the lowest stops inside the ground slab
  const bankDrop = (k: number) => (k === 0 ? 2.0 : 3.4);
  const toeOf = (k: number) => rise - 0.3 - bankDrop(k); // the low arcade under each bank

  // The thick outer walls on the east, west and north (Diodorus: 22 ft).
  if (stage === 'building') {
    for (let k = 0; k < H.terraces; k++) {
      const z = half - (k + 0.5) * depth;
      if (k >= built) continue;
      const h = (k + 1) * rise + (k === built - 1 ? -1.5 : 1.2);
      for (const s of [-1, 1]) kit.masonry(H.wallM, depth + 0.05, s * (half - H.wallM / 2), z, G, G + h, BRICK_DK, 0.9, 'matte', 5 + k);
    }
  } else {
    // Finished: each side wall follows the hillside's own line (flat shelves
    // joined by the planted slopes), one parapet's height above it, so the
    // side reads as a slope and not as five blocks.
    const pts: Array<[number, number]> = [];
    // Build the line south -> north, each shelf flat until the next bank's foot.
    pts.push([half, G + 0.9], [half - 0.3 + bankRun(0) - 0.0, G + 0.9]);
    for (let k = 0; k < H.terraces; k++) {
      const zf = half - k * depth, y = G + (k + 1) * rise;
      const zFoot = zf - 0.3 + bankRun(k);
      if (k > 0) pts.push([zFoot, G + k * rise + 0.9], [zFoot, y - 0.3 - bankDrop(k) + 0.9]);
      else pts.push([zFoot, y - 0.3 - bankDrop(0) + 0.9]);
      pts.push([zf - 0.3, y - 0.3 + 0.9], [zf - 0.3 - 0.4, y + 0.9]);
    }
    pts.push([-half, G + H.topM + 1.2]);
    for (const s of [-1, 1]) {
      const shape = new THREE.Shape();
      shape.moveTo(half, G);
      for (const [zz, yy] of pts) shape.lineTo(zz, yy);
      shape.lineTo(-half, G);
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, { depth: H.wallM, bevelEnabled: false });
      geo.rotateY(-Math.PI / 2);
      geo.translate(s * (half - H.wallM / 2) + H.wallM / 2, 0, 0);
      kit.add(geo, BRICK_DK, 'matte', undefined, (_t, c) => 1 + (rnd(Math.floor((c.y - G) / 0.9) + (s > 0 ? 31 : 7), 3) - 0.5) * 0.18);
    }
  }
  if (built === H.terraces) kit.masonry(H.sideM, H.wallM, 0, -half + H.wallM / 2, G, G + H.topM + 1.2, BRICK_DK, 0.9, 'matte', 9);

  for (let k = 0; k < built; k++) {
    // Terrace k: its front (south) edge at zf, its top at y.
    const zf = half - k * depth;
    const zb = -half + H.wallM;
    const y = G + (k + 1) * rise;
    const zc = (zf + zb) / 2, d = zf - zb;
    // The solid core under this terrace (brick), set back from the front.
    kit.masonry(inner, d - 4, 0, zc - 2, y - rise, y - 1.4, BRICK, 0.9, 'matte', 40 + k, 0, 0.05);
    if (stage === 'building') {
      // Unfinished: the bare piers of the gallery stand in the open, no banks yet.
      const bays = 14;
      for (let b = 0; b <= bays; b++) kit.masonry(2, 4, -inner / 2 + (b * inner) / bays, zf - 2, y - rise, y - 1.4, BRICK, 0.9, 'matte', 50 + k, 0, 0.04);
      kit.box(inner, rise - 1.4, 0.4, 0, y - rise + (rise - 1.4) / 2, zf - 3.9, GALLERY);
    } else {
      // The planted bank, from the terrace lip down toward the south, ending in a low arcade.
      const run = bankRun(k), drop = bankDrop(k), toe = toeOf(k);
      const yb = y - rise - 0.03; // its foot, a whisker into the roof below
      slopeBank(kit, inner, run, drop, 0, zf - 0.3, y - 0.3, dried(BANK, dry), (_t, c) => 0.82 + 0.3 * Math.min(1, (c.y - yb) / (rise - 0.3)), toe + 0.03);
      const zT = zf - 0.3 + run; // the bank's toe face
      const bays = 14;
      kit.box(inner, toe, 0.3, 0, yb + 0.03 + toe / 2, zT + 0.15, GALLERY); // the arcade's dark depth, proud of the bank's face
      for (let b = 0; b <= bays; b++) {
        if (neglected && k === 1 && b > 5 && b < 9) continue; // a collapsed stretch
        kit.masonry(1.3, 1.5, -inner / 2 + (b * inner) / bays, zT + 0.7, yb + 0.03, yb + 0.03 + toe, BRICK, 0.9, 'matte', 50 + k, 0, 0.04);
      }
      kit.box(inner + 0.6, 0.28, 2.0, 0, yb + 0.03 + toe + 0.1, zT + 0.7, BRICK_DK); // the arcade's cornice
      // Vines trailing over the cornice (fewer when neglected).
      for (let v = 0; v < 18; v++) {
        if (neglected && v % 3) continue;
        const x = -inner / 2 + 3 + v * ((inner - 6) / 17);
        const len = 0.5 + rnd(v + k * 20, 7) * 0.9;
        kit.box(1.2, len, 0.3, x, yb + 0.03 + toe - len / 2, zT + 1.55, dried(PLANT.leaf[(v + k) % PLANT.leaf.length], dry));
        if (!neglected && v % 2 === 0) kit.put(new THREE.SphereGeometry(0.2, 5, 4), PLANT.grape, 'matte', x + 0.3, yb + 0.03 + toe - len - 0.1, zT + 1.6, 0, 0, 0, 1, 1.6, 1);
      }
    }
    // The roof slab in its layers, shown as bands on the edge (Diodorus).
    if (stage !== 'building' || k < built - 1) {
      const lay = (y0: number, h: number, c: string) => kit.box(inner, h, d, 0, y0 + h / 2, zc, c);
      if (stage === 'building') {
        // The vaults' brick tops, with the first strips of reed and bitumen
        // being laid on the lowest terrace (Diodorus' layers, a guess at the order).
        lay(y - 1.4, 0.35, BRICK);
        if (k === 0) kit.box(inner * 0.18, 0.1, d * 0.6, -inner * 0.38, y - 1.0, zc + d * 0.2, BITUMEN);
      } else lay(y - 1.4, 0.35, BITUMEN);
      if (stage !== 'building') lay(y - 1.05, 0.45, BRICK_DK);
      if (stage !== 'building') lay(y - 0.6, 0.15, LEAD);
      if (stage !== 'building') lay(y - 0.45, 0.45, neglected ? '#7a6346' : SOIL);
    }
  }

  if (stage === 'building') {
    // Brick stacks and scaffolding on the third terrace's piers; the upper two
    // still only footings.
    for (let k = built; k < H.terraces; k++) {
      const zf = half - k * depth;
      kit.masonry(inner, 3, 0, zf - 1.5, G, G + 1.5, BRICK, 0.75, 'matte', 70 + k);
    }
    kit.masonry(H.sideM, H.wallM, 0, -half + H.wallM / 2, G, G + 6, BRICK_DK, 0.9, 'matte', 9);
    for (const s of [-1, 1]) kit.masonry(H.wallM, H.sideM - built * depth, s * (half - H.wallM / 2), -half + (H.sideM - built * depth) / 2, G, G + 4, BRICK_DK, 0.9, 'matte', 8);
    const zf = half - (built - 1) * depth;
    for (let b = 0; b < 12; b++) {
      const x = -inner / 2 + 4 + b * ((inner - 8) / 11);
      kit.box(0.35, built * rise + 4, 0.35, x, G + (built * rise + 4) / 2, zf + 0.8, TIMBER);
    }
    for (let yy = 3; yy < built * rise + 3; yy += 3.5) kit.box(inner, 0.3, 0.3, 0, G + yy, zf + 0.8, TIMBER);
    for (let i = 0; i < 20; i++) {
      const x = -50 + (i % 10) * 11, z = i < 10 ? half + 2.5 : -half - 2;
      if (z < 0) continue;
      kit.masonry(4, 2.5, x, z, G, G + 1.2 + (i % 3) * 0.6, BRICK, 0.3, 'matte', 90 + i);
    }
    kit.flush(root);
    return;
  }

  // ===================================================================
  // THE COLONNADE — a roofed, pillared walkway on the top terrace, with soil
  // and trees planted on its roof. Dalley matches this to the (now lost) Layard
  // drawing of a Nineveh relief, and to the Greek writers. Its place and
  // height are a guess; it is kept low so the top stays near Diodorus' 25 m.
  // ===================================================================
  const yTop = G + H.topM;
  const colX0 = -18, colX1 = 38, colZ = -46.5, colW = 6;
  {
    const len = colX1 - colX0, cx = (colX0 + colX1) / 2, ch = 3;
    kit.box(len + 0.6, 0.3, colW + 0.6, cx, yTop + 0.15, colZ, STONE_PALE); // the paved floor
    const cols = 17;
    for (let i = 0; i < cols; i++) {
      const x = colX0 + 0.8 + (i / (cols - 1)) * (len - 1.6);
      for (const s of [-1, 1]) {
        if (neglected && i > 11 && s > 0) continue; // a corner fallen in
        kit.put(new THREE.CylinderGeometry(0.36, 0.42, ch, 8), STONE_PALE, 'matte', x, yTop + 0.3 + ch / 2, colZ + s * (colW / 2 - 0.5));
        kit.box(0.95, 0.22, 0.95, x, yTop + 0.3 + ch + 0.05, colZ + s * (colW / 2 - 0.5), STONE_PALE);
      }
    }
    const roofY = yTop + 0.3 + ch + 0.16;
    kit.box(len + 0.4, 0.45, colW + 0.4, cx, roofY + 0.225, colZ, BRICK_DK); // the roof
    kit.box(len + 0.4, 0.14, colW + 0.4, cx, roofY + 0.52, colZ, BITUMEN);
    kit.box(len + 0.2, 0.4, colW + 0.2, cx, roofY + 0.74, colZ, neglected ? '#7a6346' : SOIL); // soil on the roof
    // Trees on the roof (Dalley: the roofing the trees stand on is layered).
    const ry = roofY + 0.94;
    for (let i = 0; i < 8; i++) {
      if (neglected && i % 2) continue;
      const x = colX0 + 3 + i * ((len - 6) / 7), z = colZ + (rnd(i, 61) - 0.5) * 2;
      if (i % 3 === 0) cypress(kit, x, ry, z, 300 + i, 6, dry);
      else if (i % 3 === 1) fig(kit, x, ry, z, 300 + i, 1.3, dry);
      else pine(kit, x, ry, z, 300 + i, 4.6, dry);
    }
    for (let i = 0; i < 6; i++) shrub(kit, colX0 + 6 + i * 9, ry, colZ + (i % 2 ? 1.6 : -1.6), 330 + i, 0.8, dry);
  }

  // ===================================================================
  // THE PLANTING — trees deep-rooted on every terrace (Diodorus): date palms,
  // pines and cypress, fig and pomegranate, grape pergolas, vines on the
  // banks. The kinds are a guess (see gardenPlants.ts).
  // ===================================================================
  let t = 0;
  const inColonnade = (x: number, z: number) => x > colX0 - 2 && x < colX1 + 2 && z < colZ + colW / 2 + 2 && z > colZ - colW / 2 - 2;
  for (let k = 0; k < H.terraces; k++) {
    const zf = half - k * depth;
    const y = G + (k + 1) * rise;
    const zNear = zf - 1.5; // just behind the lip
    const zFar = k === H.terraces - 1 ? colZ + colW / 2 + 1.5 : zf - depth + bankRun(k + 1) - 1.5; // short of the next bank's foot
    if (k === 1 && !neglected) pergola(kit, -34, 6, y, zf - 8, 4.2, 400 + k, dry); // a grape pergola
    const n = 22;
    for (let i = 0; i < n; i++, t++) {
      if (neglected && rnd(t, 11) < 0.55) continue;
      const x = -inner / 2 + 3 + rnd(t, 1) * (inner - 6);
      const z = zNear - rnd(t, 2) * Math.max(3, zNear - zFar);
      if (inColonnade(x, z)) continue;
      if (k === 1 && x > -36 && x < 8 && Math.abs(z - (zf - 8)) < 3.6) continue; // the pergola
      if (Math.abs(z - (zf - 4.5)) < 1.2) continue; // the water channel
      const pick = rnd(t, 14);
      const high = k >= 2;
      if (pick < (high ? 0.3 : 0.14)) palm(kit, x, y, z, t, 9 + rnd(t, 3) * 4, dry);
      else if (pick < (high ? 0.5 : 0.28)) pine(kit, x, y, z, t, 6 + rnd(t, 3) * 3.5, dry);
      else if (pick < 0.62) cypress(kit, x, y, z, t, 7 + rnd(t, 3) * 3, dry);
      else if (pick < 0.78) fig(kit, x, y, z, t, 1.9 + rnd(t, 4) * 1.1, dry);
      else if (pick < 0.9) pomegranate(kit, x, y, z, t, 1.1 + rnd(t, 4) * 0.5, dry);
      else broadTree(kit, x, y, z, t, 2.2 + rnd(t, 4) * 1.6, dry, k === H.terraces - 1 && rnd(t, 15) < 0.4);
    }
    // Shrubs and beds between the trees, and on the banks.
    for (let i = 0; i < (neglected ? 6 : 26); i++, t++) {
      const x = -inner / 2 + 2 + rnd(t, 21) * (inner - 4);
      const z = zNear - rnd(t, 22) * Math.max(3, zNear - zFar);
      if (inColonnade(x, z) || Math.abs(z - (zf - 4.5)) < 1.2) continue;
      shrub(kit, x, y, z, t, 0.9 + rnd(t, 23) * 0.6, dry);
    }
    if (k >= 1) {
      // Trees and shrubs growing on this terrace's own bank (the hillside).
      for (let i = 0; i < (neglected ? 6 : 22); i++, t++) {
        const x = -inner / 2 + 3 + rnd(t, 31) * (inner - 6);
        const u = 0.08 + rnd(t, 32) * 0.82; // 0 at the lip, 1 at the foot
        const zz = zf - 0.3 + u * bankRun(k);
        const yy = y - 0.3 - u * bankDrop(k);
        const pick = rnd(t, 34);
        if (neglected && pick < 0.5) continue;
        if (pick < 0.2) palm(kit, x, yy, zz, t, 7 + rnd(t, 3) * 3, dry);
        else if (pick < 0.4) pine(kit, x, yy, zz, t, 5 + rnd(t, 3) * 2.5, dry);
        else if (pick < 0.6) fig(kit, x, yy, zz, t, 1.5 + rnd(t, 4) * 0.8, dry);
        else shrub(kit, x, yy, zz, t, 0.7 + rnd(t, 33) * 0.6, dry);
      }
    }
  }

  // ===================================================================
  // THE WATER — BRONZE screws lifting it from the river side (Strabo; and
  // Sennacherib's text says bronze), up the west wall in stages to a cistern on
  // the top terrace, and channels across each terrace. A STAIRWAY climbs beside
  // them (Strabo). Their form, side and place are a guess.
  // ===================================================================
  const xw = -half - 1.0;
  for (let k = 0; k < H.terraces; k++) {
    const za = half - k * depth - 1, zb2 = half - (k + 1) * depth + 1;
    const y0 = G + k * rise + 0.4, y1 = G + (k + 1) * rise + 1.2;
    const broken = neglected && k >= 2;
    if (!broken || k === 2) bronzeScrew(kit, new THREE.Vector3(xw, y0, za), new THREE.Vector3(xw, y1, zb2), 0.8, broken);
    if (!broken) kit.masonry(2.6, 2.6, xw + 0.9, zb2 - 0.4, y1 - 0.9, y1 + 0.3, BRICK_DK, 0.6, 'matte', 120 + k); // a small cistern at each lift
    if (!neglected) kit.box(inner - 4, 0.12, 0.7, 0, G + (k + 1) * rise + 0.02, half - k * depth - 4.5, WATER, 'marble'); // a narrow channel
  }
  // Strabo's stairway, climbing beside the screws, outside the west wall.
  {
    const n = 60, z0 = half - 6, z1 = -half + H.wallM - 2;
    for (let i = 0; i < n; i++) {
      if (neglected && i > 30 && i % 4 === 1) continue; // steps fallen away high up
      const z = z0 + (i + 0.5) * ((z1 - z0) / n), h = ((i + 1) * (H.topM + 0.6)) / n;
      const dz = Math.abs((z1 - z0) / n) + 0.1;
      kit.box(1.8, 0.4, dz, -half - 3.0, G + h - 0.2, z, STONE_PALE); // a tread
      if (i % 5 === 0) kit.masonry(0.8, 0.8, -half - 3.0, z, G, G + h - 0.4, STONE_PALE, 0.9, 'matte', 130 + (i % 7), 0, 0.04); // a pier under it
    }
  }
  if (!neglected) {
    kit.masonry(10, 8, -inner / 2 + 6, -half + H.wallM + 5, G + H.topM, G + H.topM + 1.5, BRICK_DK, 0.75, 'matte', 99);
    kit.box(9, 0.2, 7, -inner / 2 + 6, G + H.topM + 1.4, -half + H.wallM + 5, WATER, 'marble');
  }
  kit.flush(root);
}
