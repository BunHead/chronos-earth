import * as THREE from 'three';
import { Kit, at, rnd, rubble } from './wonderKit';
import { entasis, figure, fitTo, flutedShaft, ionicCapital, ionicCapitalH, palmette, steps, templeRoof } from './classicalParts';

/**
 * artemisTemple.ts: the Temple of Artemis at Ephesus, a REPRESENTATION.
 *
 * TRUE METRES, then scaled to the archetype's old 16-unit footprint, which the
 * fit table sets at 115 m. The long axis is local x; the main front faces west
 * (local -x), as at Ephesus.
 *
 * PUBLISHED FIGURES: the marble temple begun about 550 BCE was 115 m long and
 * 46 m wide, with columns about 13 m high in double rows, and Pliny counts 36
 * columns with carved reliefs. JUDGED: the exact plan. It has never been fully
 * recovered. Drawn here: 8 columns on the west front, widest in the middle, 9
 * across the back, 21 down each side, a second ring inside, and columns in the
 * porches. The entablature, pediment openings and roof are judged too.
 */
export const ARTEMIS = { length: 115, width: 46, colH: 13, r0: 0.82, r1: 0.68, front: 8, rear: 9, flank: 21 };

const STEP = 0.42, STEPS = 3, RUN = 0.55;
const HX = ARTEMIS.length / 2 - RUN * (STEPS - 1) - 1.75;
const HZ = ARTEMIS.width / 2 - RUN * (STEPS - 1) - 1.75;
/** The west front's column axes: 8.0 m in the middle, narrowing to the corners. */
export const FRONT_Z = [4.0, 4.0 + 6.4, 4.0 + 6.4 + (HZ - 10.4) / 2, HZ];

export interface ArtemisColumn { x: number; z: number; face: 'x' | 'z'; carved: boolean }

/** Every column on the plan. */
export function artemisColumns(): ArtemisColumn[] {
  const out: ArtemisColumn[] = [];
  const dx = (HX * 2) / (ARTEMIS.flank - 1);
  const X = (i: number) => -HX + i * dx;
  const inner = FRONT_Z[2];
  for (const [ring, z] of [[0, HZ], [1, inner]] as const) {
    for (let i = ring; i < ARTEMIS.flank - ring; i++) {
      const end = i === ring || i === ARTEMIS.flank - 1 - ring;
      for (const s of [-1, 1]) out.push({ x: X(i), z: s * z, face: end ? 'x' : 'z', carved: i <= 1 });
    }
    // the west front's rows, and the back's (one column more)
    const front = FRONT_Z.filter((v) => v < z - 0.1);
    for (const v of front) for (const s of [-1, 1]) out.push({ x: X(ring), z: s * v, face: 'x', carved: true });
    const n = ARTEMIS.rear - ring * 2;
    for (let j = 1; j < n - 1; j++) out.push({ x: X(ARTEMIS.flank - 1 - ring), z: -z + (j * 2 * z) / (n - 1), face: 'x', carved: false });
  }
  // a third row across the west front, then two lines leading in through the deep porch
  for (const v of [FRONT_Z[0], FRONT_Z[1]]) for (const s of [-1, 1]) out.push({ x: X(2), z: s * v, face: 'x', carved: true });
  for (let i = 3; i <= 6; i++) for (const s of [-1, 1]) out.push({ x: X(i), z: s * FRONT_Z[0], face: 'x', carved: i <= 5 });
  // the back porch
  for (const i of [17, 18]) for (const s of [-1, 1]) out.push({ x: X(i), z: s * FRONT_Z[0], face: 'x', carved: false });
  return out;
}

export function buildArtemisTemple(group: THREE.Group, footprint: number, ruined: boolean): void {
  const kit = new Kit();
  const M = '#e6dfcf', MD = '#d3cab6', SH = '#c4b9a2';
  const { length: L, width: W, colH, r0, r1 } = ARTEMIS;
  const cols = artemisColumns();
  const baseH = 0.95;
  const capH = ionicCapitalH(r1);
  const shaftH = colH - baseH - capH;

  const base = (x: number, z: number, y: number, c = M) => {
    kit.box(2.5, 0.25, 2.5, x, y + 0.125, z, MD, 'marble'); // plinth
    kit.put(new THREE.CylinderGeometry(1.08, 1.08, 0.12, 14), c, 'marble', x, y + 0.31, z);
    kit.put(new THREE.CylinderGeometry(0.95, 0.95, 0.12, 14), SH, 'marble', x, y + 0.43, z); // the scotias' shadow
    kit.put(new THREE.CylinderGeometry(1.06, 1.06, 0.13, 14), c, 'marble', x, y + 0.555, z);
    kit.put(new THREE.CylinderGeometry(0.9, 1.1, 0.33, 14), c, 'marble', x, y + 0.785, z); // torus
  };

  if (ruined) {
    // The site today: a wet hollow, scattered foundations, and one column put
    // back up from mixed drums (1970s). Nothing else stands.
    group.userData.selfRuined = true;
    // The four corner footings hold the whole temple's footprint, so the scale never moves.
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.masonry(3, 2.4, sx * (L / 2 - 1.5), sz * (W / 2 - 1.2), 0, 0.6, '#b0a58c', 0.3, 'matte', 2 + sx + sz);
    kit.put(new THREE.CylinderGeometry(1, 1, 0.06, 28), '#5b6f63', 'matte', 12, 0.03, 3, 0, 0, 0, 30, 1, 12); // the pool
    for (let i = 0; i < 46; i++) {
      const s = i % 2 ? 1 : -1;
      const x = -52 + rnd(i, 1) * 104;
      const z = i % 3 ? s * (19 + rnd(i, 2) * 2) : s * (8 + rnd(i, 2) * 3);
      if (Math.abs(x + 18) < 5 && z < 0) continue;
      kit.masonry(2 + rnd(i, 3) * 4, 1.2 + rnd(i, 4), x, z, 0.05, 0.5 + rnd(i, 5) * 0.8, i % 4 ? '#b9ae95' : '#a59b82', 0.45, 'matte', i, (rnd(i, 6) - 0.5) * 0.15);
    }
    rubble(kit, 60, 0, 0, 21, 1.1, '#b5aa91', 4, 0.1);
    const x = -18, z = -15;
    kit.masonry(3.6, 3.6, x, z, 0, 0.7, '#b3a88f', 0.35, 'matte', 3);
    base(x, z, 0.7, '#cfc4ab');
    let y = 0.7 + baseH;
    for (let d = 0; d < 11; d++) { // mismatched drums, each a little off the last
      const h = 0.75 + rnd(d, 7) * 0.4, r = 0.82 - d * 0.009 + (rnd(d, 8) - 0.5) * 0.09;
      kit.add(flutedShaft([[r, 0], [r * 0.985, h - 0.04]], 20, 0.92), d % 3 ? '#cbbfa5' : '#b5a98e', 'marble',
        at(x + (rnd(d, 9) - 0.5) * 0.16, y, z + (rnd(d, 10) - 0.5) * 0.16, rnd(d, 11)));
      y += h;
    }
    for (let i = 0; i < 9; i++) { // drums on the grass
      kit.put(flutedShaft([[0.8, -0.5], [0.78, 0.5]], 16, 0.92), '#c2b79d', 'marble',
        -30 + rnd(i, 1) * 26, 0.75, -4 + rnd(i, 2) * 14, Math.PI / 2, rnd(i, 3) * 3, 0);
    }
    fitTo(group, kit, footprint);
    return;
  }

  const y0 = steps(kit, L - RUN * 2 * (STEPS - 1), W - RUN * 2 * (STEPS - 1), STEPS, STEP, RUN, M);
  cols.forEach((c, n) => {
    base(c.x, c.z, y0);
    let y = y0 + baseH;
    let left = shaftH;
    if (c.carved) { // the carved drum: figures in relief round the foot of the shaft
      kit.put(new THREE.CylinderGeometry(0.87, 0.87, 1.9, 16), MD, 'marble', c.x, y + 0.95, c.z);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + n;
        const px = c.x + Math.cos(a) * 0.88, pz = c.z + Math.sin(a) * 0.88;
        kit.put(new THREE.CylinderGeometry(0.13, 0.22, 1.25, 5), M, 'marble', px, y + 0.7, pz);
        kit.put(new THREE.OctahedronGeometry(0.14), M, 'marble', px, y + 1.5, pz);
      }
      kit.put(new THREE.CylinderGeometry(0.93, 0.9, 0.16, 16), M, 'marble', c.x, y + 1.93, c.z);
      y += 2; left -= 2;
    }
    kit.add(flutedShaft(entasis(r0, r1, left, 1, 2), 18, 0.9), M, 'marble', at(c.x, y, c.z, 0));
    ionicCapital(kit, c.x, y + left, c.z, r1, M, SH, c.face === 'x' ? Math.PI / 2 : 0);
  });

  // ---- the architrave in three fasciae, a row of dentils, the cornice
  const eY = y0 + colH;
  const ring = (hx: number, hz: number, t: number, a: number, b: number, c: string) => {
    for (const s of [-1, 1]) {
      kit.box(hx * 2 + t, b - a, t, 0, eY + (a + b) / 2, s * hz, c, 'marble');
      kit.box(t, b - a, hz * 2 - t, s * hx, eY + (a + b) / 2, 0, c, 'marble');
    }
  };
  ring(HX, HZ, 1.5, 0, 0.48, M);
  ring(HX, HZ, 1.64, 0.48, 0.98, MD);
  ring(HX, HZ, 1.78, 0.98, 1.5, M);
  ring(HX, HZ, 1.9, 1.5, 2.15, SH); // the dentils' shadow
  for (const s of [-1, 1]) {
    for (let x = -HX - 0.9; x <= HX + 0.9; x += 0.9) kit.box(0.45, 0.42, 0.4, x, eY + 1.86, s * (HZ + 1.1), M, 'marble');
    for (let z = -HZ - 0.9; z <= HZ + 0.9; z += 0.9) kit.box(0.4, 0.42, 0.45, s * (HX + 1.1), eY + 1.86, z, M, 'marble');
  }
  ring(HX, HZ, 3.2, 2.15, 2.6, M);
  ring(HX - (HX * 2) / 20, FRONT_Z[2], 1.5, 0, 1.4, MD); // the inner ring's beam
  kit.box(HX * 2 + 1.6, 0.35, HZ * 2 + 1.6, 0, eY + 2.35, 0, MD, 'marble'); // ceiling

  // ---- the roof, with the three openings shown in the pediment on Ephesian coins
  const ry = eY + 2.6, hx = HX + 1.7, hz = HZ + 1.7, rise = 6.2;
  templeRoof(kit, { hx, hz, y: ry, rise, roof: '#b5a08a', tile: '#c6b49d', trim: M, field: '#cdc3ae', recess: 1.4, tileM: 2.1 });
  for (const e of [-1, 1]) {
    const fx = e * (hx - 1.1);
    for (const [z, w, h] of [[0, 2.0, 3.4], [-6, 1.4, 2.1], [6, 1.4, 2.1]] as const) {
      kit.box(0.3, h + 0.5, w + 0.6, fx - e * 0.02, ry + 0.25 + h / 2, z, M, 'marble');
      kit.box(0.34, h, w, fx + e * 0.03, ry + 0.2 + h / 2, z, '#4b443b', 'matte');
    }
    for (const z of [-9.6, -3, 3, 9.6]) figure(kit, fx + e * 0.25, ry + 0.1, z, Math.abs(z) > 5 ? 2.1 : 3, '#efe8d9');
    palmette(kit, e * (hx - 0.6), ry + rise + 0.6, 0, 3.2, M);
    for (const s of [-1, 1]) palmette(kit, e * (hx - 0.6), ry + 0.8, s * (hz - 0.6), 1.9, M);
  }

  // ---- the inner building: deep porch between long walls, and a tall door
  const wz = FRONT_Z[1], wt = 1.6;
  const dx = (HX * 2) / 20;
  const x0 = -HX + 3 * dx, x1 = -HX + 18 * dx; // antae
  const doorX = -HX + 7 * dx, backX = -HX + 16 * dx;
  for (const s of [-1, 1]) {
    kit.masonry(x1 - x0, wt, (x0 + x1) / 2, s * wz, y0, eY + 1.4, MD, 0.8, 'marble', 4 + s, 0, 0.05);
    for (const x of [x0, x1]) kit.box(1.9, 0.7, 2.0, x, eY - 0.4, s * wz, M, 'marble'); // anta capitals
    kit.masonry(wt, wz - 2.9, doorX, s * (2.9 + (wz - 2.9) / 2), y0, eY + 1.4, MD, 0.8, 'marble', 8 + s, 0, 0.05);
    kit.box(0.5, 10.4, 0.7, doorX - 0.75, y0 + 5.2, s * 3.1, M, 'marble');
    kit.box(0.2, 10, 2.6, doorX + 0.3, y0 + 5, s * 1.42, '#5a452c', 'matte');
    for (const y of [1.4, 3.8, 6.2, 8.6]) kit.box(0.14, 1.8, 1.8, doorX + 0.2, y0 + y, s * 1.42, '#8a6d3f', 'metal');
  }
  kit.box(wt, colH + 1.4 - 10, 5.9, doorX, y0 + 10 + (colH + 1.4 - 10) / 2, 0, MD, 'marble');
  kit.box(0.7, 0.8, 7.6, doorX - 0.85, y0 + 10.6, 0, M, 'marble');
  kit.masonry(wt, wz * 2 - wt, backX, 0, y0, eY + 1.4, MD, 0.8, 'marble', 12, 0, 0.05);
  fitTo(group, kit, footprint);
}
