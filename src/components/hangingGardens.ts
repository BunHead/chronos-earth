import * as THREE from 'three';
import { Kit, apron, rnd, rubble } from './wonderKit';

/**
 * The Hanging Gardens of Babylon — a REPRESENTATION, and the most uncertain
 * of the Wonders (Dec 2026). No Babylonian text mentions them and no trace
 * has been found at Babylon; some scholars think they were Sennacherib's
 * gardens at Nineveh, others that they were never real. This model draws
 * what the Greek and Roman writers describe, on the traditional site.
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
 *  - Strabo 16.1.5 (via Wikipedia): water raised from the Euphrates by screws.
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
 * the low "stage" of the theatre (south), the galleries' piers, the trees'
 * kinds and places, the screws' form and side (west, toward the river), and
 * every stage but the finished one.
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
const BRICK_DK = '#94704b';
const BITUMEN = '#2e2a26';
const LEAD = '#8d9196';
const SOIL = '#6b5236';
const GALLERY = '#2a231c';
const LEAF = ['#3a612b', '#45702f', '#4f7b33', '#2f5626', '#5b7f36'];
const PALM = '#4f7a32';
const TRUNK = '#6a4b2f';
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
  // THE TERRACES — rising from south to north "like a theatre", each riser a
  // gallery of piers (Berossus: walls supported by stone pillars; Dalley: a
  // pillared walkway) under the layered roof (reeds and bitumen, brick,
  // lead), the soil and trees on top.
  // ===================================================================
  const depth = H.sideM / H.terraces; // 24 m
  const rise = H.topM / H.terraces; // 5 m
  const built = stage === 'building' ? 3 : H.terraces; // terraces whose vaults are up
  const neglected = stage === 'neglected';

  // The thick outer walls on the east, west and north (Diodorus: 22 ft).
  for (let k = 0; k < H.terraces; k++) {
    const z = half - (k + 0.5) * depth;
    if (k >= built) continue;
    const h = (k + 1) * rise + (stage === 'building' && k === built - 1 ? -1.5 : 1.2);
    for (const s of [-1, 1]) kit.masonry(H.wallM, depth + 0.05, s * (half - H.wallM / 2), z, G, G + h, BRICK_DK, 0.9, 'matte', 5 + k);
  }
  if (built === H.terraces) kit.masonry(H.sideM, H.wallM, 0, -half + H.wallM / 2, G, G + H.topM + 1.2, BRICK_DK, 0.9, 'matte', 9);

  const inner = H.sideM - 2 * H.wallM;
  for (let k = 0; k < built; k++) {
    // Terrace k: its front (south) edge at zf, its top at y.
    const zf = half - k * depth;
    const zb = -half + H.wallM;
    const y = G + (k + 1) * rise;
    const zc = (zf + zb) / 2, d = zf - zb;
    // The solid core under this terrace (brick), set back from the gallery.
    kit.masonry(inner, d - 4, 0, zc - 2, y - rise, y - 1.4, BRICK, 0.9, 'matte', 40 + k, 0, 0.05);
    // The gallery along its front: piers with dark bays between.
    const bays = 14;
    for (let b = 0; b <= bays; b++) {
      const x = -inner / 2 + (b * inner) / bays;
      if (neglected && k === 1 && b > 5 && b < 9) continue; // a collapsed stretch
      kit.masonry(2, 4, x, zf - 2, y - rise, y - 1.4, BRICK, 0.9, 'matte', 50 + k, 0, 0.04);
    }
    kit.box(inner, rise - 1.4, 0.4, 0, y - rise + (rise - 1.4) / 2, zf - 3.9, GALLERY); // the gallery's dark depth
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
  // THE PLANTING — trees deep-rooted on every terrace (Diodorus), palms on
  // the upper terraces, vines trailing over the gallery fronts.
  // ===================================================================
  let t = 0;
  for (let k = 0; k < H.terraces; k++) {
    const zf = half - k * depth;
    const y = G + (k + 1) * rise;
    const zBack = k === H.terraces - 1 ? -half + H.wallM + 2 : zf - depth - 1;
    const n = 26;
    for (let i = 0; i < n; i++, t++) {
      if (neglected && rnd(t, 11) < 0.55) continue;
      const x = -inner / 2 + 3 + rnd(t, 1) * (inner - 6);
      const z = zf - 6 - rnd(t, 2) * Math.max(4, zf - 6 - zBack);
      const leaf = new THREE.Color(LEAF[t % LEAF.length]).lerp(new THREE.Color('#8a7a45'), neglected ? 0.6 : 0).getHex();
      const dry = neglected ? 0.6 + rnd(t, 13) * 0.25 : 1;
      if (rnd(t, 14) < (k >= 2 ? 0.3 : 0.12)) {
        // A date palm: a tall, slightly leaning trunk and a crown of fronds.
        const h = 9 + rnd(t, 3) * 4;
        kit.put(new THREE.CylinderGeometry(0.28, 0.4, h, 6), TRUNK, 'matte', x, y + h / 2, z, (rnd(t, 8) - 0.5) * 0.12, 0, (rnd(t, 9) - 0.5) * 0.12);
        for (let f = 0; f < 8; f++) {
          const a = (f / 8) * Math.PI * 2 + rnd(t, 10);
          kit.put(new THREE.BoxGeometry(3.8 * dry, 0.15, 0.8), new THREE.Color(PALM).lerp(new THREE.Color('#8a7a45'), neglected ? 0.6 : 0).getHex(), 'matte',
            x + Math.cos(a) * 1.6, y + h - 0.4, z + Math.sin(a) * 1.6, 0, -a, -0.4);
        }
      } else {
        // A broad-leaved tree (fruit trees, cypress-like on the top).
        const r0 = (2.4 + rnd(t, 4) * 2.2) * dry;
        const tall = k === H.terraces - 1 && rnd(t, 15) < 0.4;
        kit.add(new THREE.CylinderGeometry(0.25, 0.4, 3, 5), TRUNK, 'matte', new THREE.Matrix4().makeTranslation(x, y + 1.5, z));
        kit.add(new THREE.IcosahedronGeometry(r0, 1), leaf, 'matte',
          new THREE.Matrix4().compose(new THREE.Vector3(x, y + 2.6 + r0 * (tall ? 1.4 : 0.75), z),
            new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(t, 5), rnd(t, 6), 0)), new THREE.Vector3(1, tall ? 2 : 0.85, 1)));
      }
    }
    // Shrubs and beds between the trees.
    for (let i = 0; i < (neglected ? 6 : 30); i++, t++) {
      const x = -inner / 2 + 2 + rnd(t, 21) * (inner - 4);
      const z = zf - 3 - rnd(t, 22) * Math.max(3, zf - 4 - zBack);
      kit.add(new THREE.IcosahedronGeometry(0.9 + rnd(t, 23), 0), neglected ? '#857845' : LEAF[(t + 1) % LEAF.length], 'matte',
        new THREE.Matrix4().compose(new THREE.Vector3(x, y + 0.8, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rnd(t, 24) * 3, 0)), new THREE.Vector3(1.2, 0.9, 1.2)));
    }
    // Vines trailing down the gallery front (fewer when neglected).
    for (let v = 0; v < 18; v++) {
      if (neglected && v % 3) continue;
      const x = -inner / 2 + 3 + v * ((inner - 6) / 17);
      const len = 1.5 + rnd(v + k * 20, 7) * 2;
      kit.box(1.4, len, 0.4, x, y - 0.3 - len / 2, zf + 0.25, neglected ? '#76703f' : LEAF[(v + k) % LEAF.length]);
    }
  }

  // ===================================================================
  // THE WATER — screws lifting it from the river side (Strabo), up the
  // west wall in stages to a cistern on the top terrace, and channels across
  // each terrace. Their form and side are a guess.
  // ===================================================================
  const xw = -half - 1.2;
  for (let k = 0; k < H.terraces; k++) {
    const zf = half - k * depth - depth / 2;
    const y0 = G + k * rise, y1 = G + (k + 1) * rise + 1;
    const broken = neglected && k >= 2;
    if (!broken) {
      kit.put(new THREE.CylinderGeometry(0.9, 0.9, Math.hypot(depth * 0.8, y1 - y0), 10), TIMBER, 'matte',
        xw, (y0 + y1) / 2, zf, Math.atan2(depth * 0.8, y1 - y0), 0, 0);
    }
    if (!neglected) kit.box(inner - 4, 0.12, 0.7, 0, G + (k + 1) * rise + 0.02, half - k * depth - 4.5, WATER, 'marble'); // a narrow channel
  }
  if (!neglected) {
    kit.masonry(10, 8, -inner / 2 + 6, -half + H.wallM + 5, G + H.topM, G + H.topM + 1.5, BRICK_DK, 0.75, 'matte', 99);
    kit.box(9, 0.2, 7, -inner / 2 + 6, G + H.topM + 1.4, -half + H.wallM + 5, WATER, 'marble');
  }
  kit.flush(root);
}
