import * as THREE from 'three';
import { Kit, at, rnd, rubble } from './wonderKit';
import { entasis, figure, fitTo, flutedShaft, palmette, steps, templeRoof } from './classicalParts';

/**
 * doricTemple.ts: the 'greek-temple' archetype, the Parthenon on the globe.
 *
 * TRUE METRES, then scaled to the archetype's old 11.4-unit footprint. The long
 * axis is local x and the main entrance faces +x (east on the Acropolis).
 *
 * PUBLISHED FIGURES (the Parthenon): stylobate 69.5 x 30.9 m on three steps,
 * 8 x 17 columns 10.43 m high and 1.9 m across at the foot, spaced 4.295 m on
 * centre with the corner bays drawn in to about 3.7 m, a six-column porch at
 * each end. JUDGED BY EYE: the step size, the entablature's divisions, wall
 * positions, doors, the pediment figures and the muted colours.
 *
 * The ruin is the building as it stands today, simplified: both ends standing,
 * the flanks broken, no roof, the inner building down to parts of its walls.
 * Which columns are short is judged, not surveyed.
 */
export const DORIC = {
  stylobate: [69.5, 30.9] as const,
  front: 8, flank: 17,
  colH: 10.43, r0: 0.95, r1: 0.74,
  bay: 4.295,
};
const EDGE = 1.0; // corner column axis to the stylobate edge
const STEP = 0.55;

/** Column axes along one side: even bays, with the two corner bays drawn in. */
export function doricAxes(count: number, length: number): number[] {
  const half = length / 2 - EDGE;
  const inner = ((count - 3) / 2) * DORIC.bay;
  return Array.from({ length: count }, (_, i) =>
    i === 0 ? -half : i === count - 1 ? half : -inner + (i - 1) * DORIC.bay);
}

export function buildDoricTemple(group: THREE.Group, footprint: number, ruined: boolean): void {
  const kit = new Kit();
  const M = ruined ? '#d3c8b0' : '#e4dccb';
  const MD = ruined ? '#bdb29a' : '#d2c8b4';
  const TRI = ruined ? '#b3a991' : '#8494a3'; // triglyphs kept a blue wash
  const [L, W] = DORIC.stylobate;
  const y0 = steps(kit, L, W, 3, STEP, 0.72, M);
  const xs = doricAxes(DORIC.flank, L);
  const zs = doricAxes(DORIC.front, W);
  const capH = 0.86;
  const shaftH = DORIC.colH - capH;

  const column = (x: number, z: number, frac: number, r0 = DORIC.r0, h = shaftH, base = y0, seed = 0) => {
    if (frac <= 0) return;
    const whole = frac >= 1;
    const g = flutedShaft(entasis(r0, r0 * (DORIC.r1 / DORIC.r0), h, frac, ruined ? 5 : 3), 20, 0.93);
    const tone = ruined ? 0.92 + rnd(seed, 2) * 0.12 : 1;
    // Drum joints: each height band a touch lighter or darker.
    kit.add(g, M, 'marble', at(x, base, z), (_t, c) => tone * (1 + (rnd(Math.floor((c.y - base) / 1.7) + seed * 7, 4) - 0.5) * 0.07));
    if (!whole) return;
    const k = r0 / DORIC.r0;
    kit.put(new THREE.CylinderGeometry(1.0 * k, 0.75 * k, 0.48, 20), M, 'marble', x, base + h + 0.24, z);
    kit.box(2.0 * k, 0.38, 2.0 * k, x, base + h + 0.67, z, MD, 'marble');
  };

  // ---- the outer colonnade
  // Ruin: how much of each flank column stands (ends always whole).
  const flankFrac = (i: number, side: number): number => {
    if (!ruined || i <= 4 || i >= 13) return 1;
    if (side < 0) return 1; // the north flank, put back up in the 1920s
    return [0.42, 0.18, 0, 0.3, 0, 0.24, 0.55, 0.7][i - 5];
  };
  xs.forEach((x, i) => {
    for (const s of [-1, 1]) column(x, s * zs[7], flankFrac(i, s), undefined, undefined, undefined, i + (s > 0 ? 40 : 0));
  });
  for (const e of [-1, 1]) for (let j = 1; j < 7; j++) column(e * xs[16], zs[j], 1, undefined, undefined, undefined, 80 + j * e);

  // ---- the entablature: architrave, triglyph frieze, cornice
  const eY = y0 + DORIC.colH;
  const ARCH = 1.35, FRZ = 1.35, COR = 0.6;
  const T = 1.77; // its thickness
  /** One run between two axes. `out` is the outward direction across it. */
  const run = (along: 'x' | 'z', a: number, b: number, fixed: number, out: number, cornice = true) => {
    const mid = (a + b) / 2, len = b - a;
    const bx = (l: number, h: number, d: number, u: number, y: number, v: number, c: string) =>
      along === 'x' ? kit.box(l, h, d, u, y, fixed + v, c, 'marble') : kit.box(d, h, l, fixed + v, y, u, c, 'marble');
    bx(len, ARCH, T, mid, eY + ARCH / 2, 0, M);
    bx(len, 0.12, T + 0.14, mid, eY + ARCH + 0.02, 0, MD); // taenia
    bx(len, FRZ, T - 0.16, mid, eY + ARCH + FRZ / 2, 0, MD);
    if (cornice) {
      // The end runs carry the corners, a whisker lower so no two faces share a plane.
      const c = along === 'z' ? T * 2 + 1.5 : 0, d = c ? 0.01 : 0;
      bx(len + (c ? c - 0.6 : 0), 0.2, T + 0.9, mid, eY + ARCH + FRZ + 0.1 - d, 0, MD);
      bx(len + c, COR - 0.2, T + 1.5, mid, eY + ARCH + FRZ + 0.2 + (COR - 0.2) / 2 - d, 0, M);
    }
    // Triglyphs over each column and each bay: three upright bars.
    const n = Math.max(1, Math.round(len / (DORIC.bay / 2)));
    for (let i = 0; i <= n; i++) {
      const u = a + (len * i) / n;
      for (const k of [-0.29, 0, 0.29]) bx(0.2, FRZ - 0.1, 0.2, Math.max(a - 0.6, Math.min(b + 0.6, u + k)), eY + ARCH + FRZ / 2, out * (T / 2 - 0.02), TRI);
      if (i < n && !ruined) { // the metope's carved pair, in low relief
        const c = u + len / n / 2;
        bx(0.26, 0.85, 0.14, c - 0.26, eY + ARCH + 0.62, out * (T / 2 - 0.05), M);
        bx(0.3, 0.7, 0.14, c + 0.28, eY + ARCH + 0.55, out * (T / 2 - 0.05), M);
      }
    }
  };
  const X = xs[16], Z = zs[7];
  const over = T / 2;
  if (!ruined) {
    for (const s of [-1, 1]) run('x', -X - over, X + over, s * Z, s);
    for (const e of [-1, 1]) run('z', -Z + over, Z - over, e * X, e);
    kit.box(X * 2 + T, 0.3, Z * 2 + T, 0, eY + ARCH + FRZ + COR - 0.05, 0, MD, 'marble'); // ceiling deck
  } else {
    run('x', -X - over, X + over, -Z, -1, false);
    run('x', -X - over, xs[4], Z, 1, false);
    run('x', xs[13], X + over, Z, 1, false);
    for (const e of [-1, 1]) {
      run('z', -Z + over, Z - over, e * X, e);
      // The pediments' surviving corners.
      for (const s of [-1, 1]) {
        const w = s * (e < 0 ? 1 : 0.8);
        const g = new THREE.ExtrudeGeometry(new THREE.Shape([
          new THREE.Vector2(0, 0), new THREE.Vector2(7.5 * w, 0), new THREE.Vector2(7.1 * w, 1.05), new THREE.Vector2(5.6 * w, 1.25),
        ]), { depth: 1.0, bevelEnabled: false });
        g.translate(0, 0, -0.5);
        g.rotateY(-Math.PI / 2);
        g.translate(e * X, eY + ARCH + FRZ + COR, -s * (Z + 1.4));
        kit.add(g, M, 'marble');
      }
    }
  }

  // ---- the roof and its pediments
  if (!ruined) {
    const ry = eY + ARCH + FRZ + COR;
    const hx = X + 1.75, hz = Z + 1.75, rise = 4.1;
    templeRoof(kit, { hx, hz, y: ry, rise, roof: '#d9cfba', tile: '#e6decd', trim: '#ece4d3', field: '#9c8d86', recess: 1.5, tileM: 1.7 });
    for (const e of [-1, 1]) {
      for (let j = -5; j <= 5; j++) { // the sculptured birth and contest, as standing and reclining figures
        const z = j * 2.05;
        const room = rise * (1 - Math.abs(z) / hz) - 0.55;
        const lean = Math.abs(j) >= 4 ? -Math.sign(j) * 1.15 : Math.abs(j) === 3 ? -Math.sign(j) * 0.35 : 0;
        figure(kit, e * (hx - 0.85), ry + 0.12, z, lean ? Math.min(2.2, room * 1.7) : room, '#efe8d8', lean);
      }
      palmette(kit, e * (hx - 0.6), ry + rise + 0.6, 0, 2.6, '#efe8d8');
      for (const s of [-1, 1]) palmette(kit, e * (hx - 0.6), ry + 0.75, s * (hz - 0.5), 1.5, '#efe8d8');
    }
  }

  // ---- the inner building: walls, six-column porches, doors set deep behind them
  const fY = y0 + 0.7;
  const nx = 29.5, nz = 10.85, wt = 1.17;
  const wallH = 10.6;
  kit.masonry(59 + 1.4, nz * 2 + 1.2, 0, 0, y0 - 0.1, fY, MD, 0.35, 'marble', 5, 0, 0.03);
  const porchX = nx - 0.9;
  const wallX = 21.6; // the cross walls that hold the doors, about 7 m back from the porch
  const wall = (w: number, d: number, x: number, z: number, h: number, seed: number) =>
    kit.masonry(w, d, x, z, fY, fY + h, MD, 0.62, 'marble', seed, 0, 0.05);
  if (!ruined) {
    for (const s of [-1, 1]) wall(52, wt, 0, s * (nz - wt / 2), wallH, 3 + s);
    for (const e of [-1, 1]) {
      wall(1.3, 8.3 - 2.45 + 0.9, e * wallX, 2.45 + (8.3 - 2.45 + 0.9) / 2, wallH, 11);
      wall(1.3, 8.3 - 2.45 + 0.9, e * wallX, -(2.45 + (8.3 - 2.45 + 0.9) / 2), wallH, 12);
      kit.box(1.3, wallH - 9.6, 4.9, e * wallX, fY + 9.6 + (wallH - 9.6) / 2, 0, MD, 'marble');
      for (const s of [-1, 1]) {
        kit.box(0.35, 9.6, 0.5, e * (wallX + 0.72), fY + 4.8, s * 2.55, M, 'marble'); // jambs
        kit.box(0.18, 9.4, 2.15, e * (wallX - 0.35), fY + 4.7, s * 1.14, '#5f4a30', 'matte'); // door leaves, set back
        for (const y of [1.3, 3.6, 5.9, 8.2]) kit.box(0.1, 1.7, 1.5, e * (wallX - 0.22), fY + y, s * 1.14, '#7d6440', 'matte');
      }
      kit.box(0.4, 0.55, 6.2, e * (wallX + 0.75), fY + 9.85, 0, M, 'marble');
    }
    kit.box(58.6, 1.5, nz * 2 + 0.3, 0, fY + wallH + 0.6, 0, MD, 'marble'); // the carved frieze's band
  } else {
    // What is left: the west porch and lengths of the side walls, broken in steps.
    const piece = (x0: number, x1: number, s: number, h: number, k: number) => wall(x1 - x0, wt, (x0 + x1) / 2, s * (nz - wt / 2), h, k);
    piece(-26, -17, 1, 9.4, 1); piece(-17, -11, 1, 6.2, 2); piece(-11, -3, 1, 2.6, 3); piece(8, 17, 1, 3.4, 4); piece(17, 24, 1, 5.6, 5);
    piece(-26, -19, -1, 9.4, 6); piece(-19, -13, -1, 4.8, 7); piece(-13, 2, -1, 1.9, 8); piece(10, 23, -1, 2.8, 9);
    wall(1.3, 6.7, -wallX, 5.8, 9.4, 10); wall(1.3, 6.7, -wallX, -5.8, 9.4, 11);
    kit.box(1.3, 1.2, 18.3, -wallX, fY + 9.95, 0, MD, 'marble');
    kit.box(1.6, 1.5, nz * 2, -porchX, fY + 10.05 + 0.7, 0, MD, 'marble');
  }
  for (const e of [-1, 1]) {
    for (let j = 0; j < 6; j++) {
      const z = -nz + 1.0 + (j * (nz * 2 - 2)) / 5;
      const frac = !ruined || e < 0 ? 1 : [0.85, 0.35, 0.2, 0, 0.3, 1][j];
      column(e * porchX, z, frac, 0.82, 9.2, fY, 120 + j * e);
    }
  }

  if (ruined) {
    // Fallen drums and blocks lie close by, on the floor and beside the steps.
    for (let i = 0; i < 16; i++) {
      const x = -18 + rnd(i, 1) * 40, side = rnd(i, 2) > 0.35;
      const z = side ? 18.5 + rnd(i, 3) * 4 : -6 + rnd(i, 3) * 13;
      kit.put(flutedShaft([[0.9, -0.7], [0.87, 0.7]], 20, 0.93), i % 3 ? M : MD, 'marble', x, (side ? 0 : fY) + 0.8, z, Math.PI / 2, rnd(i, 5) * 3, 0);
    }
    rubble(kit, 34, 4, 19.5, 11, 1.1, MD, 5, 0, (x, z) => z < 17.6 || Math.abs(x) > 34);
    rubble(kit, 16, 2, 0, 8, 1.0, MD, 9, fY);
  }
  fitTo(group, kit, footprint);
}
