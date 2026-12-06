import * as THREE from 'three';
import { Kit, apron, rnd, rubble } from './wonderKit';

/**
 * The Lighthouse of Alexandria (the Pharos) — a REPRESENTATION, rebuilt from
 * scratch (Dec 2026), through its 1,600 years on Pharos island.
 *
 * SOURCES (links in the PR; every figure rounded, every date hedged).
 *  - Strabo, Geography 17.1.6, and Pliny, Natural History 36.83: a tower of
 *    many storeys of light stone on the tip of the island, by Sostratus of
 *    Cnidus, its fire lit at night.
 *  - al-Balawi (Ibn al-Shaykh), who measured it in 1165-66, as given by
 *    Wikipedia ('Lighthouse of Alexandria') and by the tier figures repeated
 *    in Egyptian Streets / World History Encyclopedia: a square stage about
 *    56 m high on a base about 30 m square; an octagon about 27.4 m high and
 *    16.4 m wide; a round top about 7.3 m high and 8.7 m across, on eight
 *    columns; in all about 103-118 m (Britannica: more than 110 m). A ramp
 *    about 300 m long and 10 m wide ran up to it; in his day a small domed
 *    oratory (4.3 m across) stood on top.
 *  - Hermann Thiersch, Pharos (1909): the standard drawing from those figures.
 *  - Alexandrian coins: a Triton at each corner of the square stage and a
 *    statue (Zeus or Poseidon) on the top.
 *  - The PHAROS project (CNRS, 2025: Archaeology magazine, HeritageDaily)
 *    raised the entrance's door lintels, jambs and thresholds, 70-80 tonnes
 *    each, and "a pylon with an Egyptian-style door". So the door is drawn as
 *    an Egyptian pylon doorway. The 1994 survey (CEAlex) catalogued granite
 *    blocks on the sea bed; the body is light limestone (Wikipedia).
 *  - Ibn Battuta saw it in 1326 (one face in ruins, the door still reachable)
 *    and in 1349 (too ruined to enter): "only noticeable by the rectangle
 *    tower and entrance ramp". Qaitbay built his fort on the site from 1477,
 *    and its last stones went into it by 1480.
 *
 * DATES (all "about"). Building from c. 297 BCE (hedged: begun under Ptolemy
 * I), finished under Ptolemy II c. 280 BCE (Britannica). Cracked by
 * earthquakes in 796 and 951; in 956 the top 20 m and the statue fell, and a
 * small domed oratory was put up on the round stage. The earthquake of 1303
 * (from Crete) left the square stage a broken shell with its ramp, until
 * Qaitbay's fort took its place (1477-80).
 *
 * NOT IN ANY SOURCE, so shown plainly and called a guess: the court wall and
 * its towers; the height of the door (16 m); the windows; the lantern's dome;
 * the statue's look; how the ramp met the door; which face fell; the oratory's
 * form. Only the upper 22 m of al-Balawi's 300 m ramp is drawn, inside the
 * court (the court carries the model's scale).
 *
 * FRAME. Metres from the pin (the tower's middle): x = east, z = south
 * (north = −Z), y = up. The door and its ramp face +Z. Scaled by U.
 *
 * THROUGH TIME (buildFrac, the phase bar and the globe's dated stages):
 *  < 0.45  -b30  c. 297 BCE  building: the square stage half built in
 *                            scaffolding, blocks waiting in the court
 *  < 0.80  -b60  956 CE      damaged: the lantern and statue gone, a small
 *                            domed oratory on the round stage
 *  ≥ 0.80  ''    c. 280 BCE  complete, the fire lit in the lantern
 *  ruined  -ruin 1303 CE     the shell: the square stage broken, the north
 *                            face fallen, the ramp still there, until 1480
 */
export type PharosStage = 'building' | 'complete' | 'damaged' | 'remains';

export function pharosStage(buildFrac: number | undefined, ruined: boolean): PharosStage {
  if (ruined) return 'remains';
  const f = buildFrac ?? 1;
  return f < 0.45 ? 'building' : f < 0.8 ? 'damaged' : 'complete';
}

/** The measurements the tests (and the notes) rely on, in metres. */
export const PHAROS = {
  /** The walled court: the same square in every stage (it carries the scale). */
  courtM: 64,
  courtH: 1,
  /** The podium the tower stands on (a guess). */
  podiumW: 36,
  podiumH: 3,
  /** The square stage: its foot, its top and its height. */
  squareW0: 30,
  squareW1: 26.5,
  squareH: 56,
  /** The octagon (across the flats) and its height. */
  octW: 16.4,
  octH: 27.4,
  /** The round top on eight columns. */
  roundD: 8.7,
  roundH: 7.3,
  /** The ramp's width (al-Balawi: 20 dhira, about 10 m) and the door's sill. */
  rampW: 10,
  doorY: 16,
  /** Metres to model units. */
  U: 0.1,
};

// Light-coloured limestone; granite at the door (see SOURCES).
const STONE = '#d6c9ab';
const STONE_DK = '#bba98a';
const CORNICE = '#e0d5bb';
const GRANITE = '#8a766d';
const OPENING = '#2f2922';
const TIMBER = '#7a5a38';
const GROUND = '#b9a888';
const BRONZE = '#9c6a34';

export function buildPharos(group: THREE.Group, buildFrac: number | undefined, ruined = false): void {
  const stage = pharosStage(buildFrac, ruined);
  const { U, courtM, courtH, podiumW, podiumH, squareW0, squareW1, squareH, octW, octH, roundD, roundH, rampW, doorY } = PHAROS;
  const root = new THREE.Group();
  root.name = 'pharos';
  root.scale.setScalar(U);
  group.add(root);
  if (stage === 'remains') group.userData.selfRuined = true;
  const kit = new Kit();
  const aged = stage === 'remains';
  const tone = (c: string, k = 0.66) => (aged ? new THREE.Color(c).multiplyScalar(k).getHex() : c);

  // ===================================================================
  // THE COURT — paved, with a low wall and corner towers (a guess at the
  // enclosure Thiersch draws), the same in every stage.
  // ===================================================================
  apron(kit, courtM, courtM, courtH, tone(GROUND, 0.9));
  const G = courtH;
  const half = courtM / 2 - 1.2;
  const wallTop = aged ? 2 : 4.5;
  for (const s of [-1, 1]) {
    if (s < 0) kit.masonry(courtM - 2.4, 2.4, 0, s * half, G, G + wallTop, tone(STONE_DK), 0.9, 'matte', 11 + s);
    else for (const x of [-1, 1]) { // the south wall, either side of the gate
      const gw = rampW + 2, run = (courtM - 2.4 - gw) / 2;
      kit.masonry(run, 2.4, x * (gw + run) / 2, half, G, G + wallTop, tone(STONE_DK), 0.9, 'matte', 12);
    }
    kit.masonry(2.4, courtM - 2.4, s * half, 0, G, G + wallTop, tone(STONE_DK), 0.9, 'matte', 13 + s);
    kit.masonry(courtM - 1.6, 1, 0, s * half, G + wallTop, G + wallTop + 0.5, tone(CORNICE), 0.5, 'matte', 15 + s);
    kit.masonry(1, courtM - 1.6, s * half, 0, G + wallTop, G + wallTop + 0.5, tone(CORNICE), 0.5, 'matte', 16 + s);
    const ct = courtM / 2 - 2.75; // corner towers inside the court's square
    for (const t of [-1, 1]) kit.masonry(5.5, 5.5, s * ct, t * ct, G, G + wallTop + (aged ? 0.8 : 3), tone(STONE_DK), 0.9, 'matte', 17 + s + t);
  }
  if (!aged) { // the gate: its leaves set back in the opening, a lintel over it
    kit.box(rampW + 2, wallTop * 0.85, 0.6, 0, G + wallTop * 0.425, half - 0.4, '#5a4632');
    kit.box(rampW + 2.2, wallTop * 0.15, 2.3, 0, G + wallTop * 0.925, half, tone(STONE_DK));
  }

  // ===================================================================
  // THE PODIUM — two steps under the tower.
  // ===================================================================
  kit.masonry(podiumW, podiumW, 0, 0, G, G + podiumH - 1, tone(STONE_DK), 1, 'matte', 21);
  kit.masonry(podiumW - 2.4, podiumW - 2.4, 0, 0, G + podiumH - 1, G + podiumH, tone(CORNICE), 1, 'matte', 22);
  const P = G + podiumH;
  const rSq = (w: number) => (w / 2) * Math.SQRT2;
  const widthAt = (y: number) => squareW0 + (squareW1 - squareW0) * (y / squareH);

  // The ramp (the upper end of al-Balawi's ramp), on arches, from the court's
  // gate up to the door. In every stage but the building one.
  const ramp = (broken = false) => {
    const face = widthAt(doorY) / 2;
    const z1 = half - 1.5, len = z1 - face;
    const n = 4;
    for (let i = broken ? 2 : 0; i < n; i++) {
      const z = face + (i + 0.5) * (len / n);
      const h = doorY * (1 - (i + 0.5) / n) - 0.6;
      if (h < 1) continue;
      for (const sx of [-1, 1]) kit.masonry(2.2, len / n - 3, sx * (rampW / 2 - 1.1), z, P, P + h, tone(STONE_DK), 1, 'matte', 40 + i);
      kit.masonry(rampW - 4.4, len / n - 3, 0, z, P + h - 1.8, P + h, tone(STONE_DK), 1, 'matte', 45 + i); // the arch's spandrel
    }
    // The deck: when broken (1349: the door could not be reached), only its
    // lower half survives, the parapets gone.
    const keep = broken ? 0.5 : 1;
    const L = Math.hypot(len, doorY) * keep, ang = Math.atan2(doorY, len);
    const zc = half - 1.5 - (len * keep) / 2, yc = P + (doorY * keep) / 2;
    kit.put(new THREE.BoxGeometry(rampW, 1.2, L + 0.6), tone('#c4b391'), 'matte', 0, yc, zc, ang);
    if (!broken) for (const sx of [-1, 1]) { // parapets
      kit.put(new THREE.BoxGeometry(0.6, 1.2, L), tone(STONE_DK), 'matte', sx * (rampW / 2 - 0.3), yc + 1.1, zc, ang);
    }
  };

  // The door: an Egyptian-style pylon doorway in granite (PHAROS, 2025),
  // battered jambs, a lintel and a cavetto cornice.
  const door = () => {
    const z = widthAt(doorY) / 2 + 0.35;
    const y0 = P + doorY;
    kit.box(1.6, 6.4, 0.8, -2.6, y0 + 3.2, z, GRANITE);
    kit.box(1.6, 6.4, 0.8, 2.6, y0 + 3.2, z, GRANITE);
    kit.box(7, 1.4, 0.9, 0, y0 + 7.1, z, GRANITE);
    kit.box(7.8, 0.6, 1.4, 0, y0 + 8.1, z + 0.2, GRANITE);
    kit.box(3.6, 6.4, 0.5, 0, y0 + 3.2, z + 0.05, OPENING);
  };

  // Windows: narrow slits a whisker proud of each face (a guess).
  const windows = (y0: number, y1: number) => {
    for (let y = y0 + 8; y < y1 - 5; y += 9) {
      const w = widthAt(y - P) / 2 + 0.12;
      for (const k of [-1, 1]) {
        kit.box(0.9, 2.4, 0.3, k * 7.5, y, w, OPENING);
        kit.box(0.9, 2.4, 0.3, k * 7.5, y, -w, OPENING);
        kit.box(0.3, 2.4, 0.9, w, y, k * 7.5, OPENING);
        kit.box(0.3, 2.4, 0.9, -w, y, k * 7.5, OPENING);
      }
    }
  };

  if (stage === 'building') {
    // The square stage about 30 m up, its top course being laid, timber
    // scaffolding on two faces, stone waiting in the court.
    const top = 30;
    kit.shaft(rSq(squareW0), rSq(widthAt(top - 1.4)), P, P + top - 1.4, 4, 0, 0, STONE, 1.4, 'matte', 31);
    for (let i = 0; i < 16; i++) { // the course being laid: some blocks set
      if (rnd(i, 4) < 0.4) continue;
      const w = widthAt(top) / 2 - 1.6;
      const along = -w + (i % 8) * (2 * w / 7);
      const [x, z] = i < 8 ? [along, -w] : [-w, along];
      kit.box(3.4, 1.4, 3, x, P + top - 0.7, z, CORNICE);
    }
    windows(P, P + top - 4);
    door();
    const sw = squareW0 / 2 + 2;
    for (const s of [-1, 1]) { // poles and ledgers on the north and east faces
      for (let k = -3; k <= 3; k++) {
        kit.box(0.45, top + 4, 0.45, k * 4.6, P + (top + 4) / 2, -sw, TIMBER);
        kit.box(0.45, top + 4, 0.45, sw * (s > 0 ? 1 : 1), P + (top + 4) / 2, k * 4.6, TIMBER);
      }
      void s;
    }
    for (let y = 4; y <= top + 2; y += 4.5) {
      kit.box(sw * 2 + 0.5, 0.4, 2, 0, P + y, -sw - 0.6, TIMBER);
      kit.box(2, 0.4, sw * 2 + 0.5, sw + 0.6, P + y, 0, TIMBER);
    }
    // An earth ramp up the south side for the blocks (a guess at the method).
    const rl = half - squareW0 / 2 - 1.5;
    for (let k = 0; k < 7; k++) { // a stepped bank of earth and rubble
      const z = squareW0 / 2 + (k + 0.5) * (rl / 7);
      kit.masonry(rampW + 3 - k * 0.3, rl / 7 + 0.05, 0, z, P - 0.5, P + 13 * (1 - k / 7), '#a68f69', 1.8, 'matte', 150 + k, 0, 0.05);
    }
    for (let i = 0; i < 14; i++) { // blocks waiting in the court
      const x = -24 + (i % 7) * 8, z = i < 7 ? -27 : 24;
      if (Math.abs(x) < rampW / 2 + 2 && z > 0) continue;
      kit.masonry(4.2, 2.8, x, z, G, G + 1.3 + (i % 3) * 1.3, CORNICE, 1.3, 'matte', 60 + i);
    }
    return finish(kit, root, stage);
  }

  if (stage === 'remains') {
    // THE SHELL (Ibn Battuta: "the rectangle tower and entrance ramp"). The
    // square stage stands as a broken shell; its north (seaward) face has
    // fallen; its blocks lie round the foot. The rest went into the sea and,
    // from 1477, into Qaitbay's fort.
    // Each face is a run of narrow piers broken off at different heights, so
    // the crown is ragged rather than stepped like battlements.
    const segs = 14, thick = 5;
    for (let side = 0; side < 4; side++) {
      for (let i = 0; i < segs; i++) {
        const t = (i + 0.5) / segs - 0.5;
        const fallen = side === 2; // north
        const wave = Math.sin(i * 0.9 + side * 2) * 5;
        const h = fallen
          ? 4 + rnd(i, side + 70) * 6
          : 34 + wave + rnd(i, side + 70) * 9 - Math.abs(t) * 22 - (side === 1 && t > 0.1 ? 12 : 0);
        const w = widthAt(h / 2);
        const along = t * (w - thick);
        const out = w / 2 - thick / 2;
        const [x, z] = side === 0 ? [along, out] : side === 1 ? [out, along] : side === 2 ? [along, -out] : [-out, along];
        const [bw, bd] = side % 2 === 0 ? [w / segs + 0.05, thick] : [thick, w / segs + 0.05];
        kit.masonry(bw, bd, x, z, P, P + h, tone(STONE), 1.4, 'matte', 80 + side * 20 + i, 0, 0.13);
        // a loose block or two on the broken top
        if (rnd(i, side + 90) < 0.4) kit.box(bw * 0.8, 1.2, bd * 0.7, x, P + h + 0.5, z, tone(STONE_DK, 0.75), 'matte', rnd(i, 5) * 0.5);
      }
    }
    kit.masonry(squareW0 - 2 * thick, squareW0 - 2 * thick, 0, 0, P, P + 4, tone(STONE_DK, 0.58), 1.4, 'matte', 99);
    // Salt and damp: a darker band round the foot of the shell, a whisker proud.
    kit.shaft(rSq(squareW0 + 0.3), rSq(widthAt(3) + 0.3), P, P + 3, 4, 0, 0, tone(STONE_DK, 0.55), 1, 'matte', 98);
    ramp(true);
    door();
    rubble(kit, 18, 0, widthAt(doorY) / 2 + 6, 4, 1.8, tone(STONE_DK, 0.7), 131, P); // the ramp's fallen head
    rubble(kit, 80, 0, -23, 8, 2.4, tone(STONE, 0.78), 101, G, (x, z) => (z > -podiumW / 2 + 1 && Math.abs(x) < podiumW / 2) || z < -half + 3.5);
    rubble(kit, 40, 0, 0, 27, 1.8, tone(STONE, 0.75), 113, G,
      (x, z) => (Math.abs(x) < podiumW / 2 + 1 && Math.abs(z) < podiumW / 2 + 1) || (Math.abs(x) < rampW && z > 0)
        || Math.max(Math.abs(x), Math.abs(z)) > half - 3);
    return finish(kit, root, stage);
  }

  // ===================================================================
  // THE TOWER (complete; damaged after 956).
  // ===================================================================
  const S1 = P + squareH;
  kit.shaft(rSq(squareW0), rSq(squareW1), P, S1, 4, 0, 0, STONE, 1.4, 'matte', 31);
  windows(P, S1);
  ramp();
  door();
  // The cornice: a broad moulding and a parapet round the top of the square
  // stage, with the four Tritons at the corners (coins) until 956.
  kit.masonry(squareW1 + 2.6, squareW1 + 2.6, 0, 0, S1, S1 + 1.6, CORNICE, 0.8, 'matte', 33);
  const C = S1 + 1.6;
  for (const s of [-1, 1]) {
    kit.masonry(squareW1 + 2.4, 0.8, 0, s * (squareW1 / 2 + 0.8), C, C + 1.4, STONE_DK, 1.4, 'matte', 34);
    kit.masonry(0.8, squareW1 + 2.4, s * (squareW1 / 2 + 0.8), 0, C, C + 1.4, STONE_DK, 1.4, 'matte', 35);
  }
  kit.masonry(squareW1, squareW1, 0, 0, C - 0.2, C + 0.1, STONE_DK, 1, 'matte', 36); // the terrace floor
  if (stage === 'complete') {
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const x = sx * (squareW1 / 2 + 0.6), z = sz * (squareW1 / 2 + 0.6), y = C + 1.4;
      // A Triton about 4 m tall: a fish-tailed body coiled on its base, the
      // torso upright, both arms lifting the conch to its mouth (a guess).
      kit.box(2, 0.8, 2, x, y + 0.4, z, STONE_DK);
      kit.add(new THREE.TorusGeometry(0.75, 0.32, 6, 10), BRONZE, 'metal',
        new THREE.Matrix4().compose(new THREE.Vector3(x, y + 1.1, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), new THREE.Vector3(1, 1, 1)));
      kit.add(new THREE.CylinderGeometry(0.42, 0.55, 2.2, 8), BRONZE, 'metal', new THREE.Matrix4().makeTranslation(x, y + 2.4, z));
      kit.add(new THREE.SphereGeometry(0.38, 8, 6), BRONZE, 'metal', new THREE.Matrix4().makeTranslation(x, y + 3.85, z));
      const ox = sx * 0.45, oz = sz * 0.45;
      kit.put(new THREE.CylinderGeometry(0.14, 0.14, 1.3, 6), BRONZE, 'metal', x + ox * 0.6, y + 3.2, z + oz * 0.6, sz * 0.7, 0, -sx * 0.7);
      kit.put(new THREE.ConeGeometry(0.28, 1.4, 6), BRONZE, 'metal', x + ox * 1.6, y + 4.2, z + oz * 1.6, sz * 1.0, 0, -sx * 1.0); // the conch
    }
  }

  // The octagon, a little tapered, with its own cornice.
  const O0 = C + 0.1, O1 = O0 + octH;
  const oct = (w: number) => w / 2 / Math.cos(Math.PI / 8);
  kit.shaft(oct(octW), oct(octW - 1.2), O0, O1, 8, 0, 0, STONE, 1.4, 'matte', 37, Math.PI / 8);
  for (let y = O0 + 6; y < O1 - 3; y += 8) {
    for (let k = 0; k < 8; k += 2) {
      const a = (k / 8) * Math.PI * 2 + Math.PI / 8 * 0;
      const r = (octW / 2 - 0.6 * ((y - O0) / octH)) + 0.1;
      kit.box(0.9, 2.2, 0.3, Math.sin(a) * r, y, Math.cos(a) * r, OPENING, 'matte', a);
    }
  }
  kit.shaft(oct(octW + 0.8), oct(octW + 0.8), O1, O1 + 1.2, 8, 0, 0, CORNICE, 0, 'matte', 38, Math.PI / 8);
  const R0 = O1 + 1.2;

  if (stage === 'damaged') {
    // After 956: the top 20 m and the statue gone. The round stage as al-
    // Balawi saw it in 1166, walled in, with a small domed oratory (4.3 m
    // across) on top. Their forms are a guess.
    kit.shaft(roundD / 2, roundD / 2 - 0.3, R0, R0 + roundH, 16, 0, 0, STONE, 1.4, 'matte', 39);
    kit.shaft(roundD / 2 + 0.5, roundD / 2 + 0.5, R0 + roundH, R0 + roundH + 0.6, 16, 0, 0, CORNICE, 0, 'matte', 0);
    const T = R0 + roundH + 0.6;
    kit.shaft(2.15, 2.15, T, T + 2.6, 12, 0, 0, '#e6dcc4', 0, 'matte', 0);
    kit.add(new THREE.SphereGeometry(2.3, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#e8e0cc', 'marble', new THREE.Matrix4().makeTranslation(0, T + 2.6, 0));
    kit.box(0.9, 1.8, 0.3, 0, T + 1, 2.2, OPENING);
    return finish(kit, root, stage);
  }

  // The round top: eight columns round the fire, a dome, the statue.
  kit.shaft(roundD / 2 + 0.3, roundD / 2 + 0.3, R0, R0 + 0.8, 16, 0, 0, CORNICE, 0, 'matte', 0);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    kit.column(Math.cos(a) * (roundD / 2 - 0.6), Math.sin(a) * (roundD / 2 - 0.6), R0 + 0.8, roundH - 1.4, 0.42, '#efe7d4', 'marble', '#e2d8c0', 10);
  }
  const L1 = R0 + roundH - 0.6;
  kit.add(new THREE.CylinderGeometry(1.8, 1.4, 1.2, 10), '#3a2c1f', 'matte', new THREE.Matrix4().makeTranslation(0, R0 + 1.4, 0)); // the fire-pan
  kit.add(new THREE.SphereGeometry(1.7, 12, 8), '#ffbd52', 'glow',
    new THREE.Matrix4().compose(new THREE.Vector3(0, R0 + 3.2, 0), new THREE.Quaternion(), new THREE.Vector3(1, 1.4, 1)));
  kit.shaft(roundD / 2 + 0.4, roundD / 2 + 0.4, L1, L1 + 0.8, 16, 0, 0, CORNICE, 0, 'marble', 0);
  kit.add(new THREE.SphereGeometry(roundD / 2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#e4dac3', 'marble',
    new THREE.Matrix4().compose(new THREE.Vector3(0, L1 + 0.8, 0), new THREE.Quaternion(), new THREE.Vector3(1, 0.55, 1)));
  // The statue (Zeus or Poseidon, from coins: its look is a guess), bronze,
  // about 6 m, holding a sceptre, facing the harbour mouth (+Z).
  const T = L1 + 0.8 + roundD / 2 * 0.55 - 0.3;
  kit.box(1.6, 0.6, 1.6, 0, T + 0.3, 0, BRONZE, 'metal');
  kit.add(new THREE.CylinderGeometry(0.5, 0.85, 3.4, 10), BRONZE, 'metal', new THREE.Matrix4().makeTranslation(0, T + 2.3, 0));
  kit.add(new THREE.CylinderGeometry(0.75, 0.55, 1.4, 10), BRONZE, 'metal', new THREE.Matrix4().makeTranslation(0, T + 4.7, 0));
  kit.add(new THREE.SphereGeometry(0.45, 10, 8), BRONZE, 'metal', new THREE.Matrix4().makeTranslation(0, T + 5.85, 0));
  kit.put(new THREE.CylinderGeometry(0.2, 0.2, 2.2, 6), BRONZE, 'metal', 1.0, T + 5, 0, 0, 0, -0.5); // the raised arm
  kit.add(new THREE.CylinderGeometry(0.08, 0.08, 6.5, 6), BRONZE, 'metal', new THREE.Matrix4().makeTranslation(1.5, T + 3.6, 0)); // the sceptre
  return finish(kit, root, stage);
}

function finish(kit: Kit, root: THREE.Group, stage: PharosStage): void {
  kit.flush(root, stage === 'remains' ? { matte: { roughness: 1 } } : {});
}
