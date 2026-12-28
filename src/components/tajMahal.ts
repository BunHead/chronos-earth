import * as THREE from 'three';
import { ICON_U, TAJ } from '../lib/iconDims';
import { arch, face, lathe, on, prism, rect, slab, type Pt } from './iconParts';
import { Kit, rnd } from './wonderKit';

/**
 * The Taj Mahal, Agra: the marble tomb on its plinth, the four minarets, and
 * the red sandstone mosque and guest house (jawab) that stand either side.
 *
 * MEASURED (lib/iconDims.ts has the sources): the 95.5 m plinth, 6 m high; the
 * 57.3 m tomb with its cut corners; the 12 m drum, 23 m dome and 9.6 m finial;
 * 73 m in all; the 33 m pishtaq; the places and plan sizes of the mosque and
 * jawab; its bearing (true north-south to within a tenth of a degree).
 * JUDGED by eye from photographs: the width of the cut corners and the iwans,
 * the dome's curve, the chattris, the heights of the mosque and jawab. The
 * calligraphy and flower inlay are drawn as plain bands. The river terrace, the
 * garden and the great gate are left to the satellite photo.
 *
 * FRAME. Metres: +Z south (the garden front), +X east. Scaled by ICON_U.
 *
 * THROUGH TIME: < 0.8 -b40 1632, the plinth and walls going up with a brick
 * scaffold ramp (a picture of the work, not a record); '' 1648, complete.
 */
const MARBLE = '#d9d2c4';
const MARBLE_SH = '#bfb8aa';
const NICHE = '#a59f96';
const JALI = '#5f6266';
const INLAY = '#6c645a';
const RED = '#a4553b';
const RED_DK = '#86422f';
const GOLD = '#c79a3a';
const BRICK = '#a5694a';

/** The four sides of a square, as (turn, outward x, outward z). */
const SIDES = [0, 1, 2, 3].map((i) => (i * Math.PI) / 2);

/** A square of half-width `h` with its corners cut `c` back, corner by corner. */
function octagon(h: number, c: number): Pt[] {
  return [[-h + c, h], [h - c, h], [h, h - c], [h, -h + c], [h - c, -h], [-h + c, -h], [-h, -h + c], [-h, h - c]];
}

/** The onion dome's profile, for a dome of drum radius r and height h. */
function onion(r: number, h: number): Pt[] {
  const p: Pt[] = [[1, 0], [1.05, 0.06], [1.095, 0.14], [1.11, 0.23], [1.1, 0.33], [1.05, 0.44], [0.95, 0.55],
    [0.8, 0.66], [0.62, 0.76], [0.43, 0.85], [0.25, 0.925], [0.12, 0.97], [0.0, 1]];
  return p.map(([a, b]) => [a * r, b * h]);
}

/** Dome, lotus crown and finial standing on y0. The finial reaches y0 + h + fin. */
function dome(kit: Kit, x: number, z: number, y0: number, r: number, h: number, fin: number, seg: number, color: string): void {
  const at = new THREE.Matrix4().setPosition(x, y0, z);
  // Marble courses: narrow bands, each a shade apart.
  kit.add(lathe(onion(r, h), seg), color, 'marble', at, (t, c) => 0.95 + rnd(Math.floor((c.y - y0) / (h / 13)), 4) * 0.05 + ((t >> 1) % 2) * 0.012);
  // The rope moulding at its foot, and the lotus petals at its crown.
  kit.add(new THREE.TorusGeometry(r * 1.01, r * 0.035, 6, seg), MARBLE_SH, 'marble', at.clone().multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)));
  const petals = Math.max(8, seg / 2);
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2;
    kit.put(new THREE.ConeGeometry(r * 0.075, h * 0.16, 4), MARBLE_SH, 'marble',
      x + Math.sin(a) * r * 0.4, y0 + h * 0.835, z + Math.cos(a) * r * 0.4, Math.PI - 0.95, a, 0);
  }
  const f = fin / 9.6; // the finial: bulbs on a stem, a crescent at the top
  kit.add(lathe(([[0, 0], [1.3, 0.1], [0.5, 0.9], [0.42, 1.5], [1.15, 2.4], [0.42, 3.3], [0.3, 3.9], [0.85, 4.7], [0.3, 5.4], [0.2, 6.6], [0.45, 7], [0.12, 7.5], [0, 7.6]] as Pt[])
    .map(([a, b]) => [a * f, b * f] as Pt), 10), GOLD, 'gold', new THREE.Matrix4().setPosition(x, y0 + h - 0.1 * f, z));
  kit.add(new THREE.TorusGeometry(0.85 * f, 0.13 * f, 5, 12, Math.PI * 1.3), GOLD, 'gold',
    new THREE.Matrix4().makeRotationZ(Math.PI * 0.85).setPosition(x, y0 + h + 8.55 * f, z));
  kit.put(new THREE.ConeGeometry(0.12 * f, 1.4 * f, 5), GOLD, 'gold', x, y0 + h + fin - 0.7 * f, z);
}

/** An open kiosk: a plinth, eight columns, an overhanging eave and a dome. */
function chattri(kit: Kit, x: number, z: number, y0: number, r: number, colH: number, body: string, domeCol = MARBLE): number {
  const t = r * 0.16;
  kit.shaft(r * 1.08, r * 1.12, y0, y0 + t, 8, x, z, body, 0, 'marble');
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    kit.shaft(r * 0.075, r * 0.09, y0 + t, y0 + t + colH, 6, x + Math.cos(a) * r * 0.92, z + Math.sin(a) * r * 0.92, body, 0, 'marble');
  }
  const y1 = y0 + t + colH;
  kit.shaft(r * 1.02, r * 1.02, y1 - colH * 0.14, y1, 8, x, z, body, 0, 'marble');
  kit.shaft(r * 1.02, r * 1.42, y1, y1 + r * 0.18, 8, x, z, MARBLE_SH, 0, 'marble');
  dome(kit, x, z, y1 + r * 0.18, r * 0.9, r * 1.35, r * 0.75, 16, domeCol);
  return y1 + r * (0.18 + 1.35 + 0.75);
}

/** A slender engaged shaft ending in a bud: the guldasta at each wall edge. */
function guldasta(kit: Kit, x: number, z: number, y0: number, y1: number, r = 0.42): void {
  kit.shaft(r * 0.8, r, y0, y1 - 1.6, 8, x, z, MARBLE_SH, 0, 'marble');
  kit.add(lathe([[0, 0], [r * 1.5, 0.35], [r * 1.1, 0.9], [r * 0.3, 1.3], [0, 1.9]], 8), MARBLE, 'marble', new THREE.Matrix4().setPosition(x, y1 - 1.9, z));
}

/** A framed arched recess in a panel: the wall round it, and the jali screen
 * and doorway at its back. `m` is the face's frame, its wall plane at z = 0. */
function iwan(kit: Kit, m: THREE.Matrix4, w: number, y0: number, y1: number, holes: Array<{ cx: number; y: number; w: number; spring: number; rise: number }>,
  depth: number, wall: string, back: string): void {
  kit.add(slab(rect(0, y0, w, y1 - y0), depth, holes.map((h) => arch(h.cx, h.y, h.w, h.spring, h.rise))), wall, 'marble', m);
  for (const h of holes) {
    // The back wall, darker with height under the vault; then its screen.
    kit.add(new THREE.PlaneGeometry(h.w * 1.02, h.spring + h.rise, 1, 6), back, 'marble', on(m, h.cx, h.y + (h.spring + h.rise) / 2, -depth + 0.12),
      (_t, c) => 1.06 - 0.34 * Math.min(1, Math.max(0, (c.y - h.y - m.elements[13]) / (h.spring + h.rise))));
    const d = h.w * 0.46, big = h.w > 8;
    kit.add(slab(arch(0, 0, d, h.spring * (big ? 0.34 : 0.5), d * 0.45), 0.12), JALI, 'marble', on(m, h.cx, h.y, -depth + 0.3));
    if (big) kit.add(slab(arch(0, 0, d, h.spring * 0.24, d * 0.45), 0.12), JALI, 'marble', on(m, h.cx, h.y + h.spring * 0.6, -depth + 0.3));
    // The spandrels' flower inlay, as two faint panels, and the arch's outline.
    const rim = arch(h.cx, h.y, h.w + 0.5, h.spring, h.rise + 0.25);
    kit.add(slab(rim, 0.05, [arch(h.cx, h.y + 0.02, h.w + 0.06, h.spring, h.rise + 0.03)]), INLAY, 'marble', on(m, 0, 0, 0.06));
  }
}

/** A raised frame line (calligraphy or inlay) round a panel. */
function band(kit: Kit, m: THREE.Matrix4, w: number, y0: number, y1: number, t: number, color: string): void {
  const put = (bw: number, bh: number, x: number, y: number) => kit.add(new THREE.BoxGeometry(bw, bh, 0.12), color, 'marble', on(m, x, y, 0.03));
  put(t, y1 - y0, -w / 2 + t, (y0 + y1) / 2);
  put(t, y1 - y0, w / 2 - t, (y0 + y1) / 2);
  put(w - t * 3, t, 0, y1 - t / 2);
}

function plinth(kit: Kit): void {
  const { plinthM: P, plinthH: H } = TAJ;
  kit.masonry(P, P, 0, 0, 0, H, MARBLE, 1, 'marble', 1, 0, 0.02);
  kit.box(P + 0.7, 0.45, P + 0.7, 0, H - 0.22, 0, MARBLE_SH, 'marble');
  kit.box(P + 0.7, 0.5, P + 0.7, 0, 0.25, 0, MARBLE_SH, 'marble');
  // Blind arches all round, and the low parapet on the edge.
  for (const ry of SIDES) {
    const m = face(ry, Math.sin(ry) * (P / 2), 0, Math.cos(ry) * (P / 2));
    for (let i = 0; i < 15; i++) kit.add(slab(arch(0, 0, 3.6, 2.5, 1.2), 0.16), NICHE, 'marble', on(m, -37.8 + i * 5.4, 0.9, 0.1));
    kit.add(new THREE.BoxGeometry(P, 0.7, 0.3), MARBLE_SH, 'marble', on(m, 0, H + 0.35, -0.3));
  }
  // The octagon under each minaret.
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) kit.shaft(5.6, 5.8, 0, H + 0.35, 8, x * 46, z * 46, MARBLE, 1, 'marble', 3);
  // The two covered stairs up the garden side.
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) kit.box(1.1, (H * (i + 1)) / 12, 2.6, s * (15 - i * 1.1), (H * (i + 1)) / 24, P / 2 + 1.2, MARBLE_SH, 'marble');
}

function minaret(kit: Kit, x: number, z: number): void {
  const { plinthH: H, minaretTopM: top } = TAJ;
  const shaftTop = top - 7.2, h = (shaftTop - H) / 3;
  const r = (y: number) => 2.95 - 0.85 * ((y - H) / (shaftTop - H));
  for (let s = 0; s < 3; s++) {
    const y0 = H + s * h, y1 = y0 + h;
    kit.shaft(r(y1), r(y0), y0, y1, 16, x, z, MARBLE, 1.05, 'marble', s);
    // Its dark joints, drawn as thin rings (the real courses are inlaid black).
    for (let y = y0 + 1.05; y < y1 - 0.8; y += 1.05) kit.shaft(r(y) * 1.006, r(y) * 1.006, y, y + 0.09, 16, x, z, '#a9a49d', 0, 'marble');
    kit.shaft(r(y1) * 1.5, r(y1) * 1.02, y1 - 0.9, y1, 16, x, z, MARBLE_SH, 0, 'marble'); // the bracketed balcony
    kit.shaft(r(y1) * 1.5, r(y1) * 1.5, y1, y1 + 0.75, 16, x, z, MARBLE, 0, 'marble');
  }
  chattri(kit, x, z, shaftTop + 0.5, 1.9, 2.1, MARBLE);
}

function tomb(kit: Kit): void {
  const { tombM, chamfer: c, plinthH: H, roofH, pishtaqTopM, drumH, domeH, finialH } = TAJ;
  const h = tombM / 2, roof = H + roofH, deep = 4.4;
  // The core stands behind the recesses; the faces are pierced slabs.
  kit.add(prism(octagon(h - deep + 0.05, c - deep * 0.55), H, roof - 0.2), NICHE, 'marble');
  kit.add(prism(octagon(h, c), roof - 1, roof), MARBLE, 'marble');
  kit.add(prism(octagon(h + 0.35, c), roof - 1.5, roof - 1), MARBLE_SH, 'marble');
  kit.add(prism(octagon(h + 0.35, c), H, H + 0.9), MARBLE_SH, 'marble');
  const flat = tombM - 2 * c, bay = 10.7, mid = flat - 2 * bay;
  const two = (cx: number, w: number) => [
    { cx, y: H + 1.1, w, spring: 5.2, rise: w * 0.42 },
    { cx, y: H + 11.4, w, spring: 5.2, rise: w * 0.42 },
  ];
  for (const ry of SIDES) {
    const m = face(ry, Math.sin(ry) * h, 0, Math.cos(ry) * h);
    for (const s of [-1, 1]) {
      const b = on(m, s * (mid / 2 + bay / 2), 0, 0);
      iwan(kit, b, bay, H, roof - 0.6, two(0, 6.6), deep, MARBLE, NICHE);
      for (const y of [0.7, 11]) band(kit, on(b, 0, 0, 0), bay - 0.9, H + y, H + y + 10, 0.22, INLAY);
      kit.add(new THREE.BoxGeometry(bay, 1.5, 0.5), MARBLE, 'marble', on(m, s * (mid / 2 + bay / 2), roof + 0.6, -0.25));
    }
    // The great pishtaq: proud of the wall, rising over the roof.
    const p = on(m, 0, 0, 0.9);
    iwan(kit, p, mid, H, pishtaqTopM, [{ cx: 0, y: H + 0.9, w: 12.6, spring: 13.4, rise: 6 }], deep + 0.9, MARBLE, NICHE);
    band(kit, p, mid - 1.4, H + 0.9, pishtaqTopM - 1.7, 1.15, '#a39c92'); // the calligraphy
    kit.add(new THREE.BoxGeometry(mid + 0.5, 0.6, deep + 1.4), MARBLE_SH, 'marble', on(p, 0, pishtaqTopM - 0.3, -deep / 2 - 0.4));
    for (const s of [-1, 1]) {
      const v = new THREE.Vector3(s * (mid / 2), 0, 0.1).applyMatrix4(p);
      guldasta(kit, v.x, v.z, H, pishtaqTopM + 4.2);
      const e = new THREE.Vector3(s * (flat / 2), 0, 0.1).applyMatrix4(m);
      guldasta(kit, e.x, e.z, H, roof + 4.6);
    }
    // The cut corner: the same two-storey bay, turned 45 degrees.
    const q = face(ry + Math.PI / 4, Math.sin(ry + Math.PI / 4) * (h - c / 2) * Math.SQRT2, 0, Math.cos(ry + Math.PI / 4) * (h - c / 2) * Math.SQRT2);
    iwan(kit, q, c * Math.SQRT2, H, roof - 0.6, two(0, 6.6), deep * 0.8, MARBLE, NICHE);
    for (const y of [0.7, 11]) band(kit, q, c * Math.SQRT2 - 0.9, H + y, H + y + 10, 0.22, INLAY);
    kit.add(new THREE.BoxGeometry(c * Math.SQRT2, 1.5, 0.5), MARBLE, 'marble', on(q, 0, roof + 0.6, -0.25));
  }
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) chattri(kit, x * 17.2, z * 17.2, roof, 4.7, 5.4, MARBLE);
  // The drum with its band of inlay, the dome, and the finial to 73 m.
  const R = 13;
  kit.shaft(R, R, roof, roof + drumH, 48, 0, 0, MARBLE, 1.2, 'marble', 9);
  kit.shaft(R + 0.35, R + 0.35, roof, roof + 1.2, 48, 0, 0, MARBLE_SH, 0, 'marble');
  kit.shaft(R + 0.08, R + 0.08, roof + drumH - 2.6, roof + drumH - 1.2, 48, 0, 0, '#b8b0a4', 0, 'marble');
  kit.shaft(R + 0.4, R + 0.2, roof + drumH - 0.6, roof + drumH, 48, 0, 0, MARBLE_SH, 0, 'marble');
  dome(kit, 0, 0, roof + drumH, R, domeH, finialH, 48, MARBLE);
}

/** The mosque (its twin the jawab mirrors it), facing the tomb along +Z of `m`. */
function flank(kit: Kit, sx: number): void {
  const { flankX, flankLenM: L, flankDepthM: D } = TAJ;
  const x0 = sx * flankX, ry = -sx * (Math.PI / 2); // its front looks back at the tomb
  const m = face(ry, x0 - sx * (D / 2), 0, 0);
  const top = 15.5;
  kit.masonry(D - 3.4, L - 0.6, x0 + sx * 1.6, 0, 0, top, RED, 1.1, 'matte', 5, 0, 0.05);
  kit.box(D + 0.8, 0.8, L + 0.8, x0, 0.4, 0, RED_DK);
  const wing = (L - 15) / 2;
  for (const s of [-1, 1]) {
    const w = on(m, s * (7.5 + wing / 2), 0, 0);
    kit.add(slab(rect(0, 0.8, wing, top - 0.8), 3.2, [arch(0, 1, 9.4, 6, 4)]), RED, 'matte', w, (t) => 0.95 + rnd(t, 8) * 0.08);
    kit.add(slab(arch(0, 1, 9.3, 6, 4), 0.1), RED_DK, 'matte', on(w, 0, 0, -3), () => 0.72);
    kit.add(slab(arch(0, 1, 10.2, 6, 4.35), 0.06, [arch(0, 1.02, 9.5, 6, 4.02)]), MARBLE, 'marble', on(w, 0, 0, 0.08));
    band(kit, w, wing - 1.2, 1, top - 1, 0.28, MARBLE_SH);
    dome(kit, x0, s * 17.6, top + 3.4, 5.1, 9, 3.4, 28, MARBLE);
    kit.shaft(5.1, 5.1, top, top + 3.4, 28, x0, s * 17.6, RED, 0);
  }
  // The central pishtaq and the greater dome over it.
  const p = on(m, 0, 0, 0.6);
  kit.add(slab(rect(0, 0.4, 15, 20.6), 4, [arch(0, 1, 9.6, 10, 4.6)]), RED, 'matte', p, (t) => 0.95 + rnd(t, 9) * 0.08);
  kit.add(slab(arch(0, 1, 9.5, 10, 4.6), 0.1), RED_DK, 'matte', on(p, 0, 0, -3.7), () => 0.7);
  kit.add(slab(arch(0, 1, 10.5, 10, 5), 0.06, [arch(0, 1.02, 9.7, 10, 4.63)]), MARBLE, 'marble', on(p, 0, 0, 0.08));
  band(kit, p, 13.4, 1, 20, 0.5, MARBLE);
  kit.shaft(6.4, 6.4, top, top + 5, 32, x0, 0, RED, 0);
  dome(kit, x0, 0, top + 5, 6.4, 11.2, 4, 32, MARBLE);
  // Corner turrets with marble-domed kiosks.
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    const x = x0 + a * (D / 2 - 2), z = b * (L / 2 - 1);
    kit.shaft(1.7, 1.9, 0, top + 1.2, 8, x, z, RED, 1.2);
    chattri(kit, x, z, top + 1.2, 1.8, 2.4, RED);
  }
  kit.box(D + 0.4, 0.7, L + 0.4, x0, top + 0.1, 0, MARBLE_SH);
}

/** 1632 and after: walls part-way, the brick scaffold and the haul ramp. */
function building(kit: Kit): void {
  const { tombM, chamfer: c, plinthH: H } = TAJ;
  const h = tombM / 2;
  for (const ry of SIDES) {
    const m = face(ry, Math.sin(ry) * h, 0, Math.cos(ry) * h);
    const flat = tombM - 2 * c;
    for (let i = 0; i < 7; i++) {
      const w = flat / 7, top = 5 + rnd(i, 21 + ry) * 7;
      kit.add(new THREE.BoxGeometry(w, top, 3), i % 2 ? MARBLE : BRICK, i % 2 ? 'marble' : 'matte', on(m, -flat / 2 + (i + 0.5) * w, H + top / 2, -1.5), (t) => 0.94 + rnd(t, i) * 0.08);
    }
    const q = face(ry + Math.PI / 4, Math.sin(ry + Math.PI / 4) * (h - c / 2) * Math.SQRT2, 0, Math.cos(ry + Math.PI / 4) * (h - c / 2) * Math.SQRT2);
    kit.add(new THREE.BoxGeometry(c * Math.SQRT2, 7, 3), BRICK, 'matte', on(q, 0, H + 3.5, -1.5));
  }
  kit.add(prism(octagon(h - 3, c - 1.5), H, H + 1), MARBLE_SH, 'marble');
  for (let i = 0; i < 8; i++) { // the great piers round the tomb chamber
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    kit.masonry(6, 6, Math.cos(a) * 13, Math.sin(a) * 13, H, H + 9 + rnd(i, 5) * 4, BRICK, 0.8, 'matte', i, -a);
  }
  // The haul ramp up the garden side, and blocks waiting on the plinth.
  kit.add(slab([[-46, 0], [0, 0], [0, H]], 9), '#9c8462', 'matte', face(-Math.PI / 2, -4.5, 0, TAJ.plinthM / 2).multiply(new THREE.Matrix4().makeScale(-1, 1, 1)));
  for (let i = 0; i < 34; i++) {
    const s = 0.8 + rnd(i, 7);
    kit.box(s * 2, s, s * 1.2, (rnd(i, 1) - 0.5) * 84, H + s / 2, (i % 2 ? 1 : -1) * (33 + rnd(i, 2) * 9), i % 3 ? MARBLE : MARBLE_SH, 'marble', rnd(i, 3) * 3);
  }
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) kit.shaft(2.8, 2.95, H, H + 4 + rnd(x + 2 * z, 3) * 5, 16, x * 46, z * 46, MARBLE, 1.05, 'marble');
  for (const sx of [-1, 1]) { // the mosque's and jawab's footings
    kit.masonry(TAJ.flankDepthM, TAJ.flankLenM, sx * TAJ.flankX, 0, 0, 1.4, RED, 0.7, 'matte', 2);
    kit.box(TAJ.flankDepthM + 0.8, 0.8, TAJ.flankLenM + 0.8, sx * TAJ.flankX, 0.4, 0, RED_DK);
  }
}

export function buildTajMahal(group: THREE.Group, buildFrac?: number): string {
  const root = new THREE.Group();
  root.name = 'taj-mahal';
  root.scale.setScalar(ICON_U);
  group.add(root);
  const kit = new Kit();
  plinth(kit);
  if ((buildFrac ?? 1) < 0.8) building(kit);
  else {
    tomb(kit);
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) minaret(kit, x * 46, z * 46);
    for (const s of [-1, 1]) flank(kit, s);
  }
  kit.flush(root, { matte: { side: THREE.DoubleSide }, marble: { side: THREE.DoubleSide, roughness: 0.42 } });
  group.userData.selfRuined = true; // it stands today: never pull it about
  return '#8a7a5c';
}
