import * as THREE from 'three';
import { ICON_U, PARTHENON as P } from '../lib/iconDims';
import { face, figure, on, slab, type Pt } from './iconParts';
import { Kit, rnd } from './wonderKit';

/**
 * The Parthenon, Athens: Doric, eight columns by seventeen, in true metres.
 *
 * MEASURED (lib/iconDims.ts has the sources): the 69.5 × 30.9 m stylobate, the
 * 13.72 m from it to the top of the entablature, the pediments' 3.45 m, the
 * 92 metopes, the column's 10.4 m, and the long axis on bearing 77.1°.
 * JUDGED: the split of the entablature, the cella's details, the roof tiles,
 * the figures (schematic, not copies of the sculptures) and the paint. That the
 * stonework was painted is recorded; which red and which blue is a guess.
 * The real building's gentle curves (a 10 cm rise in 70 m) are not drawn.
 *
 * FRAME. Metres: +X east (the front), +Z the south flank. Scaled by ICON_U.
 *
 * THROUGH TIME: < 0.8 -b40 447 BCE, going up; '' 438 BCE, complete; ruined
 * -ruin 1687, as it stands TODAY, after the explosion and the restorations:
 * roofless, the south flank breached, the west front nearly whole. The pattern
 * of standing columns is read off photographs and is approximate.
 */
const MARBLE = '#d8c9a9';
const MARBLE_SH = '#bfae8c';
const BLUE = '#44607f';
const REDP = '#9a4a38';
const TILE = '#c9bca2';
const DARK = '#4b443b';
const GILT = '#c39a45';
const AGED = '#c2ab83';
const AGED_DK = '#b39d79';
const NEW = '#ddd3bf'; // the restorers' fresh Pentelic marble

const STY = P.steps * P.stepH; // the stylobate's top
const ARCH_Y = STY + P.colH;
const FRIEZE_Y = ARCH_Y + 1.35, GEISON_Y = FRIEZE_Y + 1.35, TOP = STY + P.orderH;
const HX = P.stylX / 2 - 1, HZ = P.stylZ / 2 - 1.02;

/** Column axes along a side: the end bays are contracted. */
export function axes(n: number): number[] {
  const inner = ((n - 3) * P.axial) / 2;
  return Array.from({ length: n }, (_, i) => (i === 0 ? -inner - P.corner : i === n - 1 ? inner + P.corner : -inner + (i - 1) * P.axial));
}

/** A fluted Doric shaft: twenty flutes, a slight swelling, `h` of its full
 * height standing (a broken one ends rough). */
function shaft(full: number, h: number, r: number, seed: number): THREE.BufferGeometry {
  const N = 40, rows = Math.max(1, Math.ceil((h / full) * 4));
  const rad = (y: number) => r * (1 - 0.22 * (y / full) + 0.045 * Math.sin((Math.PI * y) / full));
  const pos: number[] = [], idx: number[] = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const y0 = (h * j) / rows;
    const y = j === rows && h < full ? y0 + (rnd(i >> 2, seed) - 0.5) * 0.9 : y0;
    const q = rad(y0) * (i % 2 ? 0.93 : 1);
    pos.push(Math.cos(a) * q, y, Math.sin(a) * q);
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < N; i++) {
    const a = j * N + i, b = j * N + ((i + 1) % N);
    idx.push(a, a + N, b, b, a + N, b + N);
  }
  const c = pos.length / 3;
  pos.push(0, h, 0);
  for (let i = 0; i < N; i++) idx.push(c, rows * N + ((i + 1) % N), rows * N + i);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

class Order {
  constructor(readonly kit: Kit, readonly ruined: boolean) {}

  tone(seed: number): string {
    if (!this.ruined) return MARBLE;
    const v = rnd(seed, 61);
    return v < 0.14 ? NEW : v < 0.7 ? AGED : '#c8b48f';
  }

  /** A column on y0; `part` < 1 is a broken one. */
  column(x: number, z: number, y0: number, h: number, r: number, part = 1, seed = 0): void {
    const capH = r * 0.9, full = h - capH, stands = full * Math.min(1, part);
    const drum = full / 11, base = this.tone(seed);
    // Drum joints and flutes, in tone; a ruin's drums differ one from the next.
    this.kit.add(shaft(full, stands, r, seed), base, 'marble', new THREE.Matrix4().makeRotationY(this.ruined ? rnd(seed, 2) : 0).setPosition(x, y0, z),
      (t, c) => (t % 4 < 2 ? 1 : 0.86) * (this.ruined ? 0.88 + rnd(Math.floor((c.y - y0) / drum), seed + 3) * 0.2 : 0.985 + rnd(Math.floor((c.y - y0) / drum), seed + 3) * 0.03));
    if (part < 1) return;
    this.kit.shaft(r * 0.8, r * 1.16, y0 + full, y0 + full + capH * 0.5, 20, x, z, base, 0, 'marble', 0, 0);
    this.kit.box(r * 2.4, capH * 0.5, r * 2.4, x, y0 + h - capH * 0.25, z, base, 'marble');
  }

  /** A run of entablature on a side, from a to b along it, its outer face on
   * the frame `m`. Triglyphs stand over every column and between each pair. */
  entablature(m: THREE.Matrix4, axs: number[], a: number, b: number, seed: number, frieze = true, cornice = true): void {
    const { kit, ruined } = this;
    const w = b - a, cx = (a + b) / 2, white = ruined ? AGED : MARBLE;
    const piece = (h: number, d: number, y: number, z: number, col: string, k: number) =>
      kit.add(new THREE.BoxGeometry(w, h, d, Math.max(1, Math.round(w / 4.3)), 1, 1), col, 'marble', on(m, cx, y, z), (t) => 1 + (rnd(t >> 1, seed + k) - 0.5) * (ruined ? 0.2 : 0.04));
    piece(1.35, 1.8, ARCH_Y + 0.675, -0.9, white, 1);
    piece(0.14, 0.2, FRIEZE_Y - 0.07, 0.02, ruined ? AGED_DK : REDP, 2); // the taenia
    if (!frieze) return;
    piece(1.35, 1.7, FRIEZE_Y + 0.675, -0.96, ruined ? AGED_DK : REDP, 3);
    const n = axs.length;
    for (let i = 0; i < n * 2 - 1; i++) {
      // The corner triglyph moves to the very corner, as Doric architects had to.
      let x = i % 2 ? (axs[i >> 1] + axs[(i >> 1) + 1]) / 2 : axs[i >> 1];
      if (i === 0) x = axs[0] - 0.55;
      if (i === n * 2 - 2) x = axs[n - 1] + 0.55;
      if (x < a - 0.2 || x > b + 0.2) continue;
      for (const s of [-1, 0, 1]) kit.add(new THREE.BoxGeometry(0.23, 1.32, 0.16), ruined ? AGED : BLUE, 'marble', on(m, x + s * 0.285, FRIEZE_Y + 0.67, -0.04));
      kit.add(new THREE.BoxGeometry(0.86, 0.12, 0.2), ruined ? AGED : BLUE, 'marble', on(m, x, GEISON_Y - 0.06, -0.02));
      if (i < n * 2 - 2 && (!ruined || rnd(i, seed + 5) < 0.45)) { // the metope's pair of fighters
        const x2 = i % 2 ? axs[(i >> 1) + 1] : (axs[i >> 1] + axs[(i >> 1) + 1]) / 2;
        const mid = (x + x2) / 2;
        for (const s of [-1, 1]) figure(kit, on(m, mid + s * 0.27, FRIEZE_Y + 0.04, -0.06), ruined ? 0.95 : 1.18, white, 'marble', i * 2 + s + seed);
      }
    }
    if (cornice) piece(TOP - GEISON_Y, 2.6, (TOP + GEISON_Y) / 2, -0.55, ruined ? AGED : MARBLE_SH, 4);
  }
}

function krepis(kit: Kit, ruined: boolean): void {
  for (let i = 0; i < P.steps; i++) {
    const o = P.tread * 2 * (P.steps - 1 - i) + (i === 0 ? 1.4 : 0);
    const w = P.stylX + o, d = P.stylZ + o;
    kit.add(new THREE.BoxGeometry(w, P.stepH, d, 24, 1, 12), ruined ? '#c9b896' : MARBLE_SH, 'marble', new THREE.Matrix4().setPosition(0, P.stepH * (i + 0.5), 0),
      (t) => 1 + (rnd(t >> 1, 40 + i) - 0.5) * (ruined ? 0.2 : 0.05));
  }
}

/** The four sides as frames whose +Z looks outward, x running along. */
const FLANKS = () => {
  const oz = HZ + 0.9, ox = HX + 0.9;
  return { south: face(0, 0, 0, oz), east: face(Math.PI / 2, ox, 0, 0), north: face(Math.PI, 0, 0, -oz), west: face(-Math.PI / 2, -ox, 0, 0) };
};

const CELLA = { hx: 23.6, hz: 10.85, wall: 1.2, top: STY + 0.7 + 11.9 };

function pediment(kit: Kit, m: THREE.Matrix4, ruined: boolean): void {
  const half = HZ + 1.6, y = TOP, rise = P.pedimentH + 0.75;
  const tri: Pt[] = [[-half, y], [half, y], [0, y + rise]];
  kit.add(slab(tri, 0.7), ruined ? AGED : '#c9b28e', 'marble', on(m, 0, 0, -0.6));
  const slope = Math.atan2(rise, half), len = Math.hypot(half, rise);
  for (const s of [-1, 1]) {
    // The raking cornice, over the tympanum's edge.
    const r = new THREE.Matrix4().makeRotationZ(-s * slope).setPosition((s * half) / 2, y + rise / 2 + 0.18, -0.35);
    kit.add(new THREE.BoxGeometry(len + 0.3, 0.45, 1.9), ruined ? AGED : MARBLE, 'marble', m.clone().multiply(r));
    if (!ruined) {
      kit.add(new THREE.BoxGeometry(len, 0.12, 0.1), BLUE, 'marble', m.clone().multiply(new THREE.Matrix4().makeRotationZ(-s * slope).setPosition((s * half) / 2, y + rise / 2 + 0.1, 0.62)));
    }
  }
  if (ruined) return;
  // The gods, fitted to the triangle: tall in the middle, reclining at the ends.
  for (let i = -8; i <= 8; i++) {
    const x = i * 1.55, h = Math.max(0.75, (rise - 0.7) * (1 - Math.abs(x) / half) * 0.98);
    figure(kit, on(m, x, y + 0.02, 0.05), h, i % 3 ? MARBLE : '#dccbb0', 'marble', i + 20);
  }
  // Acroteria: a palmette on the peak and at each end.
  const palm = (x: number, py: number, s: number) => {
    for (let k = -2; k <= 2; k++) kit.add(new THREE.ConeGeometry(0.2 * s, 1.7 * s, 5), k ? MARBLE : GILT, 'marble',
      m.clone().multiply(new THREE.Matrix4().makeRotationZ(-k * 0.42).setPosition(x + k * 0.34 * s, py + 0.75 * s - Math.abs(k) * 0.16 * s, -0.3)));
  };
  palm(0, y + rise + 0.3, 1.5);
  for (const s of [-1, 1]) palm(s * (half - 0.3), y + 0.4, 0.85);
}

function roof(kit: Kit): void {
  const hx = HX + 1.4, half = HZ + 1.6, rise = P.pedimentH + 0.75;
  const slope = Math.atan2(rise, half), len = Math.hypot(half, rise) + 0.3;
  for (const s of [-1, 1]) {
    const m = new THREE.Matrix4().makeRotationX(s * slope).setPosition(0, TOP + rise / 2 + 0.2, (s * half) / 2);
    kit.add(new THREE.BoxGeometry(hx * 2, 0.3, len, 1, 1, 14), TILE, 'marble', m, (_t, c) => 0.94 + rnd(Math.floor(Math.abs(c.z) * 1.05), 3) * 0.08);
    // The cover tiles' ridges, each ending in an antefix at the eave.
    for (let i = 0; i <= 66; i++) {
      const x = -hx + 0.7 + (i * (hx * 2 - 1.4)) / 66;
      kit.add(new THREE.BoxGeometry(0.2, 0.16, len), '#b3a68b', 'marble', m.clone().multiply(new THREE.Matrix4().setPosition(x, 0.21, 0)));
      if (i % 2 === 0) kit.put(new THREE.ConeGeometry(0.22, 0.6, 4), MARBLE, 'marble', x, TOP + 0.45, s * (half + 0.05));
    }
  }
  kit.box(hx * 2, 0.35, 0.6, 0, TOP + rise + 0.42, 0, '#b3a68b', 'marble');
}

function cella(o: Order): void {
  const { kit } = o, { hx, hz, top } = CELLA, y0 = STY;
  kit.box(hx * 2 + 9.4, 0.7, hz * 2 + 0.7, 0, y0 + 0.35, 0, MARBLE_SH, 'marble');
  kit.masonry(hx * 2, hz * 2, 0, 0, y0 + 0.7, top, MARBLE, 0.52, 'marble', 4, 0, 0.025);
  // The Ionic frieze: a blue ground with the procession in relief along it.
  kit.box(hx * 2 + 0.16, 1.05, hz * 2 + 0.16, 0, top - 0.72, 0, BLUE, 'marble');
  for (const s of [-1, 1]) for (let i = 0; i < 64; i++) {
    const x = -hx + 0.5 + i * ((hx * 2 - 1) / 63);
    const g = new THREE.BoxGeometry(0.42, 0.55 + rnd(i, 7) * 0.3, 0.1);
    kit.put(g, MARBLE, 'marble', x, top - 0.8, s * (hz + 0.12), 0, 0, (rnd(i, 8) - 0.5) * 0.4);
  }
  for (const s of [-1, 1]) { // each porch: six columns, a tall door behind
    const m = face((s * Math.PI) / 2, s * hx, 0, 0);
    kit.add(new THREE.BoxGeometry(6.2, 10.4, 0.3), MARBLE_SH, 'marble', on(m, 0, y0 + 5.9, 0.08));
    kit.add(new THREE.BoxGeometry(4.9, 9.7, 0.3), DARK, 'marble', on(m, 0, y0 + 5.55, 0.14));
    kit.add(new THREE.BoxGeometry(0.12, 9.7, 0.3), GILT, 'marble', on(m, 0, y0 + 5.55, 0.18));
    for (const w of s > 0 ? [-6.4, 6.4] : []) kit.add(new THREE.BoxGeometry(2.5, 3, 0.3), DARK, 'marble', on(m, w, y0 + 5.2, 0.08)); // the east windows
    for (let i = 0; i < 6; i++) o.column(s * (hx + 3.6), -10 + i * 4, y0 + 0.7, 10.1, 0.83, 1, 200 + i);
    kit.box(1.6, 1.9, hz * 2 + 0.6, s * (hx + 3.6), top - 0.15, 0, MARBLE, 'marble');
  }
  // The ceiling over the walk between the wall and the columns.
  kit.box(HX * 2 + 0.4, 0.4, HZ * 2 + 0.4, 0, GEISON_Y + 0.1, 0, BLUE, 'marble');
}

/** Which of a side's columns stand today, and how much of each. */
function standing(side: 'south' | 'north' | 'east' | 'west', i: number): number {
  // The south flank lost six in 1687; the gap is part re-erected, some to a stump.
  if (side === 'south') return ({ 5: 0.93, 6: 0.42, 7: 0.3, 8: 0.36, 9: 0.62, 10: 0.88 } as Record<number, number>)[i] ?? 1;
  return 1;
}

function ruin(kit: Kit): void {
  const o = new Order(kit, true);
  const F = FLANKS(), ax = axes(P.colsX), az = axes(P.colsZ);
  krepis(kit, true);
  ax.forEach((x, i) => {
    o.column(x, HZ, STY, P.colH, P.colR, standing('south', i), i);
    o.column(x, -HZ, STY, P.colH, P.colR, standing('north', i), 30 + i);
  });
  az.slice(1, -1).forEach((z, i) => {
    o.column(-HX, z, STY, P.colH, P.colR, 1, 60 + i);
    o.column(HX, z, STY, P.colH, P.colR, 1, 70 + i);
  });
  // The fronts keep their entablature whole; the flanks keep it by the corners.
  o.entablature(F.west, az, -HZ - 0.9, HZ + 0.9, 300);
  o.entablature(F.east, az, -HZ - 0.9, HZ + 0.9, 310);
  o.entablature(F.south, ax, -HX - 0.9, ax[4] + 0.6, 320);
  o.entablature(F.south, ax, ax[11] - 0.6, HX + 0.9, 330);
  // North (its frame runs west): the re-erected middle carries architrave alone.
  o.entablature(F.north, ax, -HX - 0.9, ax[4] + 1, 340, true, true);
  o.entablature(F.north, ax, ax[4] + 1, ax[10], 350, false);
  o.entablature(F.north, ax, ax[10], HX + 0.9, 360, true, true);
  pediment(kit, F.west, true);
  // The east pediment survives only at its two corners.
  const half = HZ + 1.6, rise = P.pedimentH + 0.75;
  for (const s of [-1, 1]) {
    const cut = 5.2, at = (x: number) => TOP + rise * (1 - x / half);
    kit.add(slab([[s * half, TOP], [s * (half - cut), TOP], [s * (half - cut + 0.5), at(half - cut) - 0.3], [s * (half - cut * 0.7), at(half - cut * 0.7)]], 1.8), AGED, 'marble', on(F.east, 0, 0, 0.3));
  }
  // The cella: roofless; its west end stands high, the middle was blown out.
  const { hx, hz, wall } = CELLA, y0 = STY + 0.7;
  kit.box(hx * 2 + 9.4, 0.7, hz * 2 + 0.7, 0, STY + 0.35, 0, '#bfae8b', 'marble');
  for (const s of [-1, 1]) for (let i = 0; i < 24; i++) {
    const x = -hx + (i + 0.5) * ((hx * 2) / 24);
    const west = Math.max(0, 1 - i / 8), east = Math.max(0, (i - 17) / 14);
    const h = Math.min(11.4, 0.9 + west * 13 + east * 5 + rnd(i, s + 9) * 1.1);
    kit.masonry((hx * 2) / 24 + 0.02, wall, x, s * (hz - wall / 2), y0, y0 + h, rnd(i, s + 4) < 0.25 ? NEW : AGED, 0.52, 'marble', i + 40 * s, 0, 0.09);
  }
  for (const s of [-1, 1]) kit.masonry(wall * 1.6, 7.6, -hx + 1, s * 6.6, y0, y0 + 11.4, AGED, 0.52, 'marble', 5 + s, 0, 0.09);
  kit.box(wall * 1.6, 1.4, 6.4, -hx + 1, y0 + 10.7, 0, AGED, 'marble'); // the lintel of the west door
  for (let i = 0; i < 6; i++) {
    o.column(-hx - 3.6, -10 + i * 4, STY + 0.7, 10.1, 0.83, 1, 220 + i);
    o.column(hx + 3.6, -10 + i * 4, STY + 0.7, 10.1, 0.83, i === 0 ? 1 : 0.12 + rnd(i, 12) * 0.5, 230 + i);
  }
  kit.box(1.5, 1.6, hz * 2, -hx - 3.6, STY + 11.6, 0, AGED, 'marble');
  // Sorted blocks and drums on the south side, within the site.
  for (let i = 0; i < 26; i++) {
    const x = (rnd(i, 1) - 0.5) * 44, z = (rnd(i, 2) - 0.5) * 15, s = 0.5 + rnd(i, 3) * 0.6;
    if (i % 3) kit.box(s * 2.2, s, s * 1.3, x, y0 + s / 2, z, i % 5 ? AGED_DK : NEW, 'marble', rnd(i, 4) * 3);
    else kit.put(new THREE.CylinderGeometry(0.85, 0.88, 0.9, 16), AGED, 'marble', x, y0 + 0.45, z, 0, rnd(i, 4));
  }
}

function building(kit: Kit): void {
  const o = new Order(kit, false);
  const ax = axes(P.colsX), az = axes(P.colsZ);
  krepis(kit, false);
  // Rising from the west: whole columns, then drums, then bare stylobate.
  const part = (x: number, k: number) => Math.min(1, Math.max(0, 1.15 - (x + HX) / (HX * 1.75) + (rnd(k, 3) - 0.5) * 0.14));
  const put = (x: number, z: number, k: number) => { const p = part(x, k); if (p > 0.07) o.column(x, z, STY, P.colH, P.colR, p, k); };
  ax.forEach((x, i) => { put(x, HZ, i); put(x, -HZ, 30 + i); });
  az.slice(1, -1).forEach((z, i) => { put(-HX, z, 60 + i); put(HX, z, 70 + i); });
  const F = FLANKS();
  o.entablature(F.west, az, -HZ - 0.9, HZ + 0.9, 400, false);
  const { hx, hz, wall } = CELLA, y0 = STY + 0.7;
  kit.box(hx * 2 + 9.4, 0.7, hz * 2 + 0.7, 0, STY + 0.35, 0, MARBLE_SH, 'marble');
  for (let i = 0; i < 12; i++) for (const s of [-1, 1])
    kit.masonry((hx * 2) / 12 + 0.02, wall, -hx + (i + 0.5) * ((hx * 2) / 12), s * (hz - wall / 2), y0, y0 + 9 - i * 0.6, MARBLE, 0.52, 'marble', i, 0, 0.03);
  for (const s of [-1, 1]) kit.masonry(wall, hz * 2, s * (hx - 0.6), 0, y0, y0 + (s < 0 ? 8.6 : 2.4), MARBLE, 0.52, 'marble', 7 + s, 0, 0.03);
  // Timber scaffold on the south flank, two hoists, and blocks waiting.
  const T = '#7d5f3d';
  for (let i = 0; i < 9; i++) for (const z of [HZ - 2, HZ - 3.6]) kit.box(0.18, 11.5, 0.18, -HX + 3 + i * 3.4, STY + 5.75, z, T);
  for (const y of [3.6, 7.2, 10.8]) kit.box(28, 0.14, 1.8, -HX + 16.6, STY + y, HZ - 2.8, '#94744b');
  for (const [x, z] of [[4, HZ - 3], [6, -HZ + 3]]) {
    for (const s of [-1, 1]) kit.put(new THREE.CylinderGeometry(0.13, 0.17, 15, 6), T, 'matte', x + s * 1.7, STY + 7.1, z, 0, 0, s * 0.23);
    kit.box(0.06, 8, 0.06, x, STY + 10, z, '#5b4a35');
    kit.put(new THREE.CylinderGeometry(0.9, 0.9, 0.95, 20), MARBLE, 'marble', x, STY + 5.6, z);
  }
  for (let i = 0; i < 30; i++) kit.put(i % 2 ? new THREE.CylinderGeometry(0.93, 0.95, 0.95, 20) : new THREE.BoxGeometry(2.4, 0.9, 1.2), MARBLE_SH, 'marble',
    8 + rnd(i, 1) * 24, y0 - 0.25 + 0.75, (rnd(i, 2) - 0.5) * 18, 0, rnd(i, 3) * 3);
}

export function buildParthenon(group: THREE.Group, buildFrac?: number, ruined = false): string {
  const root = new THREE.Group();
  root.name = 'parthenon';
  root.scale.setScalar(ICON_U);
  group.add(root);
  const kit = new Kit();
  if (ruined) ruin(kit);
  else if ((buildFrac ?? 1) < 0.8) building(kit);
  else {
    const o = new Order(kit, false), F = FLANKS(), ax = axes(P.colsX), az = axes(P.colsZ);
    krepis(kit, false);
    ax.forEach((x, i) => { o.column(x, HZ, STY, P.colH, P.colR, 1, i); o.column(x, -HZ, STY, P.colH, P.colR, 1, 30 + i); });
    az.slice(1, -1).forEach((z, i) => { o.column(-HX, z, STY, P.colH, P.colR, 1, 60 + i); o.column(HX, z, STY, P.colH, P.colR, 1, 70 + i); });
    o.entablature(F.south, ax, -HX - 0.9, HX + 0.9, 100);
    o.entablature(F.north, ax, -HX - 0.9, HX + 0.9, 110);
    o.entablature(F.east, az, -HZ - 0.9, HZ + 0.9, 120);
    o.entablature(F.west, az, -HZ - 0.9, HZ + 0.9, 130);
    cella(o);
    pediment(kit, F.east, false);
    pediment(kit, F.west, false);
    roof(kit);
  }
  kit.flush(root, { matte: { side: THREE.DoubleSide }, marble: { side: THREE.DoubleSide, roughness: ruined ? 0.85 : 0.6 } });
  group.userData.selfRuined = true; // its real ruin, not the generic rubble pass
  return '#a99a7c';
}
