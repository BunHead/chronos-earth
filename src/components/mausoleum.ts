import * as THREE from 'three';
import { Kit, apron, rnd, rubble } from './wonderKit';

/**
 * The Mausoleum at Halicarnassus — a REPRESENTATION, rebuilt from scratch
 * (Dec 2026), through its life at Bodrum: building, finished, broken by
 * earthquakes, and the stump the Knights of St John quarried away.
 *
 * SOURCES (links in the PR; figures rounded, dates hedged).
 *  - Pliny the Elder, Natural History 36.30-31: 36 columns round it; a
 *    pyramid of 24 steps above them; a marble four-horse chariot on top;
 *    140 ft (about 43 m) high in all; the north and south sides the longer;
 *    the sculptors Scopas, Bryaxis, Timotheus and Leochares, one to a side.
 *  - Wikipedia, 'Mausoleum at Halicarnassus': about 43-45 m high; 36 columns;
 *    a 24-step pyramid; the quadriga; it sat on a stone platform in an
 *    enclosed courtyard, with a stair flanked by stone lions; statues along
 *    the platform and horsemen at the corners; built 353-351 BCE; wrecked by
 *    earthquakes from the 12th century; in ruins when the Knights of St John
 *    arrived in 1402; broken up for their castle at Bodrum in 1494-1522.
 *  - The Danish excavation (Kristian Jeppesen, 1966-77; University of
 *    Southern Denmark, Halikarnassos project): a rectangular cutting in the
 *    bedrock about 32.5 × 38.5 m; a tall podium carrying 11 × 9 Ionic
 *    columns about 10 m high (that is Pliny's 36); the columns on a base of
 *    about 84 × 104 ft (25.6 × 31.7 m).
 *  - The British Museum (Room 21): the Amazon frieze, the colossal standing
 *    figures, part of a horse from the chariot group, and the lions, many
 *    found built into the Knights' castle.
 *
 * DATES (all "about"). Building shown from c. 355 BCE (hedged: it may have
 * been begun by Mausolus himself, who died in 353; Artemisia carried it on
 * until her death in 351; the craftsmen finished it). Finished c. 350 BCE
 * (the pin's own date). Earthquakes from the 12th century: the damaged stage
 * is shown from c. 1200, a nominal date. The ruin from 1402, when the Knights
 * found it fallen, until 1522, when they had carried the last of it away.
 *
 * NOT IN ANY SOURCE, so shown plainly and called a guess: the heights of the
 * podium (15 m: Wikipedia's 'one-third' of 45 m) and pyramid (10 m: Pliny's
 * 'equal in height to the colonnade', read one way) that make up the total; how many
 * statues stood on the podium's ledges and where; the stair's side (east);
 * the paved court (it carries the model's scale); how it fell.
 *
 * FRAME. Metres from the pin: x = east, z = south (north = −Z), y = up. The
 * long axis runs east-west (Pliny's longer north and south sides). Scaled by U.
 *
 * THROUGH TIME (buildFrac, the phase bar and the globe's dated stages):
 *  < 0.45  -b30  c. 355 BCE  building: the podium up, the first columns
 *                            standing, scaffolding and blocks
 *  < 0.80  -b60  c. 1200 CE  damaged: the chariot fallen, the pyramid broken,
 *                            columns down on two sides
 *  ≥ 0.80  ''    c. 350 BCE  finished
 *  ruined  -ruin 1402 CE     in ruins: the podium's stump, fallen drums and
 *                            blocks, until the Knights finished it in 1522
 */
export type MausoleumStage = 'building' | 'complete' | 'damaged' | 'remains';

export function mausoleumStage(buildFrac: number | undefined, ruined: boolean): MausoleumStage {
  if (ruined) return 'remains';
  const f = buildFrac ?? 1;
  return f < 0.45 ? 'building' : f < 0.8 ? 'damaged' : 'complete';
}

/** The measurements the tests (and the notes) rely on, in metres. */
export const MAUSOLEUM = {
  /** The paved court: the same in every stage (it carries the scale). */
  courtM: 60,
  courtH: 0.6,
  /** The podium's foot (inside the 32.5 × 38.5 m bedrock cutting) and top. */
  podiumX0: 38,
  podiumZ0: 32,
  podiumX1: 34,
  podiumZ1: 28,
  podiumH: 15,
  /** The colonnade: 11 × 9 Ionic columns on a 31.7 × 25.6 m base, 10 m high. */
  colsX: 11,
  colsZ: 9,
  stylX: 31.7,
  stylZ: 25.6,
  colH: 10,
  /** The pyramid: 24 steps, and the quadriga's plinth on top. */
  steps: 24,
  pyramidH: 10,
  /** Pliny's 140 ft. */
  totalM: 43,
  /** Metres to model units. */
  U: 0.15,
};

const MARBLE = '#e9e0cc';
const MARBLE_DK = '#cfc4ab';
const LOCAL = '#b7a98d'; // the podium's lower courses (local stone; a guess)
const FRIEZE = '#b7a98c';
const SHADOW = '#4a4238';
const TIMBER = '#7a5a38';
const GROUND = '#b4a587';

export function buildMausoleum(group: THREE.Group, buildFrac: number | undefined, ruined = false): void {
  const stage = mausoleumStage(buildFrac, ruined);
  const M = MAUSOLEUM;
  const root = new THREE.Group();
  root.name = 'mausoleum';
  root.scale.setScalar(M.U);
  group.add(root);
  if (stage === 'remains') group.userData.selfRuined = true;
  const kit = new Kit();
  const aged = stage === 'remains' || stage === 'damaged';
  const tone = (c: string, k: number) => (aged ? new THREE.Color(c).multiplyScalar(k).getHex() : c);
  const marble = tone(MARBLE, stage === 'remains' ? 0.8 : 0.9);
  const marbleDk = tone(MARBLE_DK, stage === 'remains' ? 0.78 : 0.9);

  // ===================================================================
  // THE COURT — paved, the same in every stage (a guess at its size).
  // ===================================================================
  apron(kit, M.courtM, M.courtM, M.courtH, tone(GROUND, 0.9));
  const G = M.courtH;

  // The podium: a stepped socle, then the tall tapering block with two
  // ledges for statues (Wikipedia: statues along the platform), its top
  // course carved with the Amazon frieze (British Museum).
  const podium = (top: number) => {
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
    const tiers: Array<[number, number, string]> = [[0, 2.2, LOCAL], [2.2, 7, MARBLE_DK], [7, 12, MARBLE], [12, M.podiumH, MARBLE]];
    tiers.forEach(([y0, y1, c], i) => {
      if (y0 >= top) return;
      const t = y0 / M.podiumH;
      const w = lerp(M.podiumX0, M.podiumX1, t), d = lerp(M.podiumZ0, M.podiumZ1, t);
      kit.masonry(w, d, 0, 0, G + y0, G + Math.min(y1, top), tone(c, 0.82), 0.9, 'matte', 20 + i, 0, 0.05);
      if (y1 <= top && i > 0) kit.masonry(w + 0.8, d + 0.8, 0, 0, G + y1 - 0.45, G + y1, tone(MARBLE_DK, 0.82), 0.45, 'marble', 26 + i, 0, 0);
    });
    if (top >= M.podiumH) {
      // The Amazon frieze: a slightly darker band, a whisker proud, with
      // figures hinted by alternating shade along it.
      const y = G + M.podiumH - 2.1;
      const w = M.podiumX1 + 0.2, d = M.podiumZ1 + 0.2;
      kit.add(new THREE.BoxGeometry(w, 1.2, d, 60, 1, 50), tone(FRIEZE, 0.82), 'marble',
        new THREE.Matrix4().makeTranslation(0, y, 0), (_t, c) => 0.86 + 0.22 * rnd(Math.floor((c.x + c.z) * 1.3), 9));
    }
  };

  // Statues on the podium's ledges (a guess at their number and places).
  const statues = (y: number, w: number, d: number, every: number, h: number, skip: (i: number) => boolean) => {
    let i = 0;
    for (const [sx, sz, len, alongX] of [[0, -1, w, true], [0, 1, d, false], [0, 1, w, true], [0, -1, d, false]] as const) {
      void sx;
      const n = Math.floor(len / every);
      for (let k = 0; k < n; k++, i++) {
        if (skip(i)) continue;
        const a = -len / 2 + (k + 0.5) * (len / n);
        const off = (alongX ? d : w) / 2 + 0.5;
        const [x, z] = alongX ? [a, sz * off] : [(i % 2 ? 1 : -1) * off, a];
        const pose = 0.85 + rnd(i, 3) * 0.3;
        kit.add(new THREE.CylinderGeometry(0.32, 0.45, h * 0.78 * pose, 7), marble, 'marble', new THREE.Matrix4().makeTranslation(x, y + h * 0.39 * pose, z));
        kit.add(new THREE.SphereGeometry(0.24, 7, 5), marble, 'marble', new THREE.Matrix4().makeTranslation(x, y + h * 0.78 * pose + 0.22, z));
      }
    }
  };

  // A column (Ionic: a base, a fluted shaft, a scroll capital).
  const column = (x: number, z: number, y0: number, h: number) => {
    kit.box(1.7, 0.4, 1.7, x, y0 + 0.2, z, marbleDk, 'marble');
    kit.add(new THREE.CylinderGeometry(0.52, 0.62, h - 1.1, 16), marble, 'marble', new THREE.Matrix4().makeTranslation(x, y0 + 0.4 + (h - 1.1) / 2, z),
      (t) => (t % 2 ? 1 : 0.9));
    kit.box(1.9, 0.5, 1.2, x, y0 + h - 0.45, z, marbleDk, 'marble');
    for (const s of [-1, 1]) kit.put(new THREE.CylinderGeometry(0.26, 0.26, 1.25, 10), marbleDk, 'marble', x + s * 0.85, y0 + h - 0.5, z, Math.PI / 2);
    kit.box(1.5, 0.2, 1.5, x, y0 + h - 0.1, z, marble, 'marble');
  };
  const colPositions = (): Array<[number, number, number]> => {
    const out: Array<[number, number, number]> = [];
    let i = 0;
    const sx = M.stylX / 2 - 1.2, sz = M.stylZ / 2 - 1.2;
    for (let k = 0; k < M.colsX; k++) {
      const x = -sx + (k * 2 * sx) / (M.colsX - 1);
      out.push([x, -sz, i++], [x, sz, i++]);
    }
    for (let k = 1; k < M.colsZ - 1; k++) {
      const z = -sz + (k * 2 * sz) / (M.colsZ - 1);
      out.push([-sx, z, i++], [sx, z, i++]);
    }
    return out; // 2 × 11 + 2 × 7 = 36
  };

  const P = G + M.podiumH;
  const S = P + 0.9; // the stylobate's top
  const E = S + M.colH; // the entablature's foot
  const T = E + 2.2; // the pyramid's foot

  // The stair flanked by lions, up the east side to the podium's foot ledge
  // (Wikipedia: a stairway flanked by stone lions; its side is a guess).
  const stair = (broken = false) => {
    const x0 = M.podiumX0 / 2, run = 6.5, h = 2.4;
    for (let k = 0; k < 8; k++) {
      if (broken && k > 4) continue;
      kit.box(run / 8 + 0.02, h * (8 - k) / 8, 9, x0 + run - (k + 0.5) * (run / 8), G + h * (8 - k) / 16, 0, tone(MARBLE_DK, 0.82), 'matte');
    }
    for (const s of [-1, 1]) {
      kit.box(run, 1, 1, x0 + run / 2, G + 0.5, s * 5, tone(MARBLE_DK, 0.82));
      if (broken && s > 0) continue;
      lion(x0 + run - 0.6, G + 1, s * 5, 0);
    }
  };
  const lion = (x: number, y: number, z: number, ry: number) => {
    // A crouching lion about 1.6 m long (British Museum), facing out (+X).
    const c = tone('#e2d9c3', 0.85);
    kit.put(new THREE.BoxGeometry(1.5, 0.55, 0.55), c, 'marble', x - 0.2, y + 0.45, z, 0, ry, 0);
    kit.put(new THREE.SphereGeometry(0.36, 8, 6), c, 'marble', x + 0.55, y + 0.75, z, 0, ry, 0);
    kit.put(new THREE.BoxGeometry(0.3, 0.45, 0.6), c, 'marble', x - 0.75, y + 0.22, z, 0, ry, 0);
  };

  // ===================================================================
  if (stage === 'building') {
    // The podium up, the stylobate laid, the first columns standing on the
    // west and north, scaffolding round them, blocks and drums in the court.
    podium(M.podiumH);
    kit.masonry(M.stylX + 1.2, M.stylZ + 1.2, 0, 0, P, S, MARBLE_DK, 0.45, 'marble', 31);
    for (const [x, z, i] of colPositions()) {
      if (x > 4 && z > -M.stylZ / 2 + 2) continue; // the east and south still to come
      const h = i % 5 === 3 ? M.colH * 0.45 : M.colH; // some only part built
      column(x, z, S, h);
    }
    kit.masonry(M.stylX - 7, M.stylZ - 7, 0, 0, S, S + 5, LOCAL, 0.9, 'matte', 33); // the cella's walls rising
    for (const s of [-1, 1]) { // scaffolding on the south and east
      for (let k = -4; k <= 4; k++) kit.box(0.35, M.colH + 3, 0.35, k * 4, S + (M.colH + 3) / 2, M.stylZ / 2 + 1.6, TIMBER);
      for (let k = -3; k <= 3; k++) kit.box(0.35, M.colH + 3, 0.35, M.stylX / 2 + 1.6, S + (M.colH + 3) / 2, k * 4, TIMBER);
      for (let y = 3; y <= M.colH + 2; y += 3) {
        kit.box(M.stylX + 3.6, 0.3, 0.3, 0, S + y, M.stylZ / 2 + 1.6, TIMBER);
        kit.box(0.3, 0.3, M.stylZ + 3.6, M.stylX / 2 + 1.6, S + y, 0, TIMBER);
      }
      void s;
    }
    // A ramp of earth up the south side of the podium for the blocks.
    for (let k = 0; k < 6; k++) {
      const z = M.podiumZ0 / 2 + (k + 0.5) * 1.8;
      kit.masonry(10, 1.85, -8, z, G, G + M.podiumH * (1 - k / 6) * 0.95, '#a68f69', 1.9, 'matte', 40 + k, 0, 0.05);
    }
    for (let i = 0; i < 18; i++) { // drums and blocks waiting
      const x = -25 + (i % 9) * 6.2, z = i < 9 ? -23 : 25;
      if (z > 0 && x < -2 && x > -14) continue;
      if (i % 3 === 0) kit.put(new THREE.CylinderGeometry(0.6, 0.6, 1.4, 12), MARBLE, 'marble', x, G + 0.6, z, 0, 0, Math.PI / 2);
      else kit.masonry(3, 1.6, x, z, G, G + 1 + (i % 2), MARBLE_DK, 1, 'matte', 50 + i);
    }
    return finish(kit, root);
  }

  if (stage === 'remains') {
    // IN RUINS (1402): the colonnade and pyramid down, the podium's upper
    // courses fallen or carried off, the lower podium standing ragged,
    // drums and blocks lying close round it. The Knights took it for their
    // castle from 1494; by 1522 little stood (Wikipedia).
    // The podium's lower courses as one ragged mass: its faces broken back
    // in steps, highest at the west, the core of rubble showing on top.
    const segsX = 12, segsZ = 10;
    const hAt = (x: number, z: number) => 5.2 + 2.2 * Math.sin(x * 0.13 + 1) + 1.2 * Math.cos(z * 0.21) - x * 0.07;
    for (let i = 0; i < segsX; i++) {
      for (let j = 0; j < segsZ; j++) {
        const edge = i === 0 || j === 0 || i === segsX - 1 || j === segsZ - 1;
        const x = -M.podiumX0 / 2 + (i + 0.5) * (M.podiumX0 / segsX);
        const z = -M.podiumZ0 / 2 + (j + 0.5) * (M.podiumZ0 / segsZ);
        // Whole courses (0.9 m) only, so the coursing runs on across cells.
        const h = Math.max(1.8, Math.round((hAt(x, z) - (edge ? rnd(i * 31 + j, 8) * 2.7 : 0)) / 0.9) * 0.9);
        kit.masonry(M.podiumX0 / segsX + 0.04, M.podiumZ0 / segsZ + 0.04, x, z, G, G + h,
          tone(edge ? MARBLE_DK : LOCAL, edge ? 0.8 : 0.7), 0.9, 'matte', 60, 0, 0.06);
      }
    }
    kit.box(4.6, 2.2, 4, -6, G + 5.2, 0, SHADOW); // the robbed tomb chamber, open to the sky
    stair(true);
    // Fallen drums (in rows where columns toppled) and blocks round the foot.
    for (let i = 0; i < 22; i++) {
      const side = i % 4;
      const a = (rnd(i, 1) - 0.5) * (side % 2 ? M.podiumZ0 : M.podiumX0) * 0.9;
      const o = (side % 2 ? M.podiumX0 : M.podiumZ0) / 2 + 2 + rnd(i, 2) * 4;
      const [x, z] = side === 0 ? [a, o] : side === 1 ? [o, a] : side === 2 ? [a, -o] : [-o, a];
      if (side === 1 && Math.abs(z) < 6) continue;
      kit.put(new THREE.CylinderGeometry(0.6, 0.6, 1.1 + rnd(i, 3), 12), tone(MARBLE, 0.78), 'marble', x, G + 0.45, z, 0, rnd(i, 4) * 3, Math.PI / 2);
    }
    rubble(kit, 90, 0, 0, 27, 1.6, tone(MARBLE_DK, 0.75), 201, G,
      (x, z) => (Math.abs(x) < M.podiumX0 / 2 + 0.5 && Math.abs(z) < M.podiumZ0 / 2 + 0.5) || Math.max(Math.abs(x), Math.abs(z)) > M.courtM / 2 - 2 || (x > M.podiumX0 / 2 && Math.abs(z) < 6));
    rubble(kit, 24, 0, 0, 12, 1.2, tone(MARBLE, 0.75), 211, G + 5.5);
    return finish(kit, root);
  }

  // ===================================================================
  // FINISHED (and damaged after the 12th-century earthquakes).
  // ===================================================================
  const damaged = stage === 'damaged';
  podium(M.podiumH);
  stair(false);
  // Statues on the ledges, horsemen at the corners (Wikipedia).
  const lowLedge = 7, hiLedge = 12;
  const lw = (y: number) => [M.podiumX0 + (M.podiumX1 - M.podiumX0) * (y / M.podiumH), M.podiumZ0 + (M.podiumZ1 - M.podiumZ0) * (y / M.podiumH)];
  const [w9, d9] = lw(lowLedge), [w15, d15] = lw(hiLedge);
  statues(G + lowLedge, w9 - 1.2, d9 - 1.2, 3.2, 2.6, (i) => damaged && rnd(i, 21) < 0.6);
  statues(G + hiLedge, w15 - 1.2, d15 - 1.2, 3.6, 2.2, (i) => damaged && rnd(i, 22) < 0.7);
  if (!damaged) {
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { // a horseman at each corner of the podium's top
      const x = sx * (M.podiumX1 / 2 - 1), z = sz * (M.podiumZ1 / 2 - 1);
      kit.box(2.6, 1, 1, x, P + 1.3, z, marble, 'marble', sx * sz > 0 ? Math.PI / 4 : -Math.PI / 4);
      kit.box(0.5, 1.6, 0.5, x, P + 2.4, z, marble, 'marble');
    }
  }
  // The stylobate, the cella inside the colonnade, the 36 columns.
  kit.masonry(M.stylX + 1.2, M.stylZ + 1.2, 0, 0, P, S, marbleDk, 0.45, 'marble', 31);
  kit.masonry(M.stylX - 7, M.stylZ - 7, 0, 0, S, E, tone(MARBLE_DK, 0.9), 0.9, 'matte', 32);
  for (const [x, z, i] of colPositions()) {
    // After the earthquakes (a guess at the pattern): the north and east
    // columns mostly down.
    if (damaged && ((z < 0 && rnd(i, 31) < 0.75) || (x > 10 && rnd(i, 32) < 0.6))) continue;
    column(x, z, S, M.colH);
  }
  if (damaged) {
    // The entablature and pyramid survive only over the south-west half,
    // broken; the chariot and its plinth lie in pieces on the podium.
    kit.masonry(M.stylX * 0.55, M.stylZ * 0.5, -M.stylX * 0.2, M.stylZ * 0.24, E, E + 2.2, marbleDk, 1.1, 'marble', 34);
    for (let k = 0; k < 10; k++) {
      const w = M.stylX * 0.55 - k * 1.1, d = M.stylZ * 0.5 - k * 0.9;
      if (w < 4 || d < 3) break;
      kit.box(w, M.pyramidH / M.steps * 1.05, d, -M.stylX * 0.2 - k * 0.15, T + (k + 0.5) * (M.pyramidH / M.steps), M.stylZ * 0.24 + k * 0.2, marble, 'matte');
    }
    rubble(kit, 46, 4, -4, 12, 1.4, marbleDk, 301, P + 0.9, (x, z) => Math.abs(x) > M.podiumX1 / 2 - 1 || Math.abs(z) > M.podiumZ1 / 2 - 1);
    for (let i = 0; i < 12; i++) { // fallen drums on the podium top
      const x = 2 + rnd(i, 5) * 12, z = -11 + rnd(i, 6) * 6;
      kit.put(new THREE.CylinderGeometry(0.6, 0.6, 1.3, 12), marble, 'marble', x, P + 1.5, z, 0, rnd(i, 7) * 3, Math.PI / 2);
    }
    rubble(kit, 40, 0, 0, 27, 1.6, marbleDk, 311, G,
      (x, z) => (Math.abs(x) < M.podiumX0 / 2 + 0.5 && Math.abs(z) < M.podiumZ0 / 2 + 0.5) || Math.max(Math.abs(x), Math.abs(z)) > M.courtM / 2 - 2 || (x > M.podiumX0 / 2 && Math.abs(z) < 6));
    return finish(kit, root);
  }
  // The entablature: architrave, the frieze, the cornice.
  kit.masonry(M.stylX + 0.6, M.stylZ + 0.6, 0, 0, E, E + 1, marbleDk, 1, 'marble', 35);
  kit.masonry(M.stylX + 0.4, M.stylZ + 0.4, 0, 0, E + 1, E + 1.7, FRIEZE, 0.7, 'marble', 36);
  kit.masonry(M.stylX + 1.4, M.stylZ + 1.4, 0, 0, E + 1.7, T, marble, 0.5, 'marble', 37);
  // The pyramid: 24 steps (Pliny), up to the chariot's plinth.
  const step = M.pyramidH / M.steps;
  const topW = 9, topD = 7;
  for (let k = 0; k < M.steps; k++) {
    const t = k / (M.steps - 1);
    const w = M.stylX + 1.2 - (M.stylX + 1.2 - topW) * t, d = M.stylZ + 1.2 - (M.stylZ + 1.2 - topD) * t;
    kit.box(w, step + 0.01, d, 0, T + (k + 0.5) * step, 0, k % 2 ? MARBLE : '#e4ddcc', 'matte');
  }
  const Q = T + M.pyramidH;
  // The quadriga on its plinth: four horses and the chariot with its two
  // figures (Wikipedia; the BM keeps part of a horse). Facing east.
  kit.masonry(8, 6, 0, 0, Q, Q + 1.6, MARBLE_DK, 0.8, 'marble', 38);
  const q = Q + 1.6;
  // Four horses abreast, about 3 m long, heads up, facing east (+X).
  for (let h = 0; h < 4; h++) {
    const z = -1.95 + h * 1.3;
    kit.put(new THREE.SphereGeometry(1, 12, 8), MARBLE, 'marble', 1.3, q + 2.05, z, 0, 0, 0, 1.35, 0.62, 0.5); // barrel
    kit.put(new THREE.SphereGeometry(1, 10, 6), MARBLE, 'marble', 2.35, q + 2.35, z, 0, 0, 0.5, 0.6, 0.5, 0.42); // chest
    kit.put(new THREE.CylinderGeometry(0.26, 0.4, 1.5, 8), MARBLE, 'marble', 2.75, q + 3.05, z, 0, 0, -0.45); // neck, arched up
    kit.put(new THREE.BoxGeometry(0.95, 0.36, 0.34), MARBLE, 'marble', 3.25, q + 3.55, z, 0, 0, -0.75); // head, nose down
    kit.put(new THREE.BoxGeometry(0.5, 0.12, 0.12), MARBLE_DK, 'marble', 2.75, q + 3.35, z, 0, 0, -0.45); // mane
    for (const [lx, lz] of [[0.35, -0.22], [0.35, 0.22], [2.2, -0.22], [2.2, 0.22]]) {
      kit.box(0.2, 1.65, 0.2, lx, q + 0.85, z + lz, MARBLE, 'marble');
    }
    kit.put(new THREE.CylinderGeometry(0.08, 0.04, 1, 5), MARBLE, 'marble', 0.05, q + 1.9, z, 0, 0, 0.9); // tail
  }
  kit.box(0.25, 0.25, 5.4, -0.4, q + 1.9, 0, MARBLE_DK, 'marble'); // the yoke-pole's crossbar
  kit.box(1.6, 1.3, 2.8, -1.4, q + 1.15, 0, MARBLE_DK, 'marble'); // the chariot box
  kit.put(new THREE.CylinderGeometry(0.75, 0.75, 0.2, 14), MARBLE_DK, 'marble', -1.6, q + 0.75, 1.5, Math.PI / 2); // wheels
  kit.put(new THREE.CylinderGeometry(0.75, 0.75, 0.2, 14), MARBLE_DK, 'marble', -1.6, q + 0.75, -1.5, Math.PI / 2);
  // Two draped standing figures in the chariot (Mausolus and Artemisia, so
  // Wikipedia; their look is a guess).
  for (const zz of [-0.55, 0.55]) {
    kit.add(new THREE.CylinderGeometry(0.3, 0.5, 2.1, 10), MARBLE, 'marble', new THREE.Matrix4().makeTranslation(-1.5, q + 2.85, zz));
    kit.add(new THREE.CylinderGeometry(0.34, 0.3, 0.55, 10), MARBLE, 'marble', new THREE.Matrix4().makeTranslation(-1.5, q + 4.15, zz));
    kit.add(new THREE.SphereGeometry(0.24, 10, 8), MARBLE, 'marble', new THREE.Matrix4().makeTranslation(-1.5, q + 4.65, zz));
  }
  return finish(kit, root);
}

function finish(kit: Kit, root: THREE.Group): void {
  kit.flush(root);
}
