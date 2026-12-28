import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ICON_U, KHAZNEH as K } from '../lib/iconDims';
import { figure, lathe, slab, type Pt } from './iconParts';
import { Kit, rnd } from './wonderKit';

/**
 * Al-Khazneh, "the Treasury", Petra: a tomb front carved into the cliff, with
 * the cut rock that frames it. In true metres.
 *
 * MEASURED (lib/iconDims.ts has the sources): 25.3 m wide and 39.1 m high; the
 * bearing it faces (69°, east-north-east) and its place, from OpenStreetMap.
 * FROM DESCRIPTIONS: six columns below under a pediment, a round pavilion
 * (tholos) between two halves of a broken pediment above, an urn on top, the
 * riders by the entrance, the Amazons, victories and eagles, and the two
 * obelisk stumps that run up into the rock.
 * JUDGED by eye from photographs: how the height splits between storeys, the
 * columns' spacing, every figure (schematic: the real ones are badly worn),
 * the bands in the sandstone and the shape of the cliff. The rooms behind the
 * door are not drawn.
 *
 * FRAME. Metres: +Z out of the front (the court), the carved wall at z = 0,
 * the rock behind it. Scaled by ICON_U. One stage: no dated steps are known.
 */
const ROSE = '#c98566';
const ROSE_LT = '#d99a79';
const ROSE_DK = '#ad6a50';
const DARK = '#3a231c';
const CLIFF = '#b8775a';

/** The sandstone's own bands: rose, ochre, pale and iron-dark, dipping and
 * swirling a little across the face. One tint per channel, so the HUE bands. */
export function strata(x: number, y: number, z: number, k = 1): readonly [number, number, number] {
  const w = y + 0.9 * Math.sin(x * 0.16 + 1) + 0.35 * Math.sin(x * 0.55 + y * 0.3) + z * 0.12;
  const a = Math.sin(w * 1.15) * 0.5 + Math.sin(w * 2.7 + 1.3) * 0.32 + Math.sin(w * 0.37) * 0.35;
  const b = Math.sin(w * 0.83 + 2.1);
  return [1 + 0.07 * a * k + 0.03 * b * k, 1 + 0.17 * a * k, 1 + 0.2 * a * k - 0.09 * b * k];
}

class Rock {
  constructor(readonly kit: Kit) {}
  /** Add a part, banded with the rock it is cut from; `k` how strongly. */
  add(g: THREE.BufferGeometry, color: string, m: THREE.Matrix4, k = 0.55, dim = 1): void {
    this.kit.add(g, color, 'matte', m, (_t, c) => {
      const s = strata(c.x, c.y, c.z, k);
      return [s[0] * dim, s[1] * dim, s[2] * dim] as const;
    });
  }
  box(w: number, h: number, d: number, x: number, y: number, z: number, color = ROSE, k = 0.55, dim = 1): void {
    this.add(new THREE.BoxGeometry(w, h, d, Math.max(1, Math.round(w / 1.6)), Math.max(1, Math.round(h / 0.6)), 1), color, new THREE.Matrix4().setPosition(x, y, z), k, dim);
  }
  /** A Nabataean Corinthian column on y0, `h` high over all. */
  column(x: number, z: number, y0: number, h: number, r: number): void {
    const at = (y: number) => new THREE.Matrix4().setPosition(x, y, z);
    this.box(r * 2.7, h * 0.03, r * 2.7, x, y0 + h * 0.015, z, ROSE_LT);
    this.add(lathe([[r * 1.3, 0], [r * 1.32, h * 0.012], [r * 1.05, h * 0.022], [r * 1.18, h * 0.034], [r, h * 0.042]], 18), ROSE, at(y0 + h * 0.03));
    this.add(new THREE.CylinderGeometry(r * 0.86, r, h * 0.81, 18, 16), ROSE_LT, at(y0 + h * 0.072 + h * 0.405));
    // The capital: a bell, two rings of leaves, corner scrolls and an abacus.
    const cy = y0 + h * 0.882, ch = h * 0.118;
    this.add(lathe([[r * 0.86, 0], [r * 0.95, ch * 0.5], [r * 1.25, ch * 0.86]], 14), ROSE_DK, at(cy));
    for (let ringNo = 0; ringNo < 2; ringNo++) for (let i = 0; i < 8; i++) {
      const a = ((i + ringNo / 2) / 8) * Math.PI * 2, rr = r * (1.0 + ringNo * 0.12);
      this.kit.put(new THREE.ConeGeometry(r * 0.27, ch * 0.5, 4), ROSE_LT, 'matte', x + Math.sin(a) * rr, cy + ch * (0.24 + ringNo * 0.3), z + Math.cos(a) * rr, 0.2, a, 0);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.kit.put(new THREE.SphereGeometry(r * 0.25, 6, 5), ROSE_LT, 'matte', x + sx * r * 0.98, cy + ch * 0.76, z + sz * r * 0.98);
    this.box(r * 2.6, ch * 0.16, r * 2.6, x, cy + ch * 0.92, z, ROSE_LT);
  }
  /** Architrave, carved frieze and stepped cornice over a front. */
  entablature(w: number, d: number, x: number, y0: number, h: number, z: number): void {
    this.box(w, h * 0.32, d, x, y0 + h * 0.16, z, ROSE_LT);
    this.box(w - 0.15, h * 0.34, d - 0.15, x, y0 + h * 0.49, z, ROSE_DK);
    const n = Math.round(w / 1.1); // vases and garlands, as small swags
    for (let i = 0; i < n; i++) this.kit.put(new THREE.SphereGeometry(h * 0.1, 6, 5), ROSE_LT, 'matte', x - w / 2 + (i + 0.5) * (w / n), y0 + h * (i % 2 ? 0.52 : 0.46), z + d / 2 - 0.05, 0, 0, 0, 1.5, 1, 0.8);
    this.box(w + 0.3, h * 0.12, d + 0.3, x, y0 + h * 0.72, z, ROSE_LT);
    const t = Math.round(w / 0.55); // the dentils
    for (let i = 0; i < t; i++) this.kit.box(0.26, h * 0.08, 0.3, x - w / 2 + (i + 0.5) * (w / t), y0 + h * 0.81, z + d / 2 + 0.1, ROSE);
    this.box(w + 0.9, h * 0.15, d + 0.9, x, y0 + h * 0.925, z, ROSE_LT);
  }
}

/** Relief riders and dancers are a figure or two on a plinth, worn smooth. */
function rider(kit: Kit, x: number, y: number, z: number, dir: number): void {
  const c = ROSE_LT;
  kit.put(new THREE.SphereGeometry(1, 10, 7), c, 'matte', x, y + 2.5, z, 0, 0, dir * 0.12, 1.45, 0.72, 0.55); // the horse's body
  kit.put(new THREE.CylinderGeometry(0.3, 0.5, 1.7, 7), c, 'matte', x + dir * 1.35, y + 3.4, z, 0, 0, -dir * 0.55);
  kit.put(new THREE.SphereGeometry(0.4, 7, 5), c, 'matte', x + dir * 1.9, y + 4.05, z, 0, 0, -dir * 0.5, 1.5, 0.7, 0.7);
  for (const [dx, l] of [[-1, 2], [-0.6, 2], [0.7, 1.9], [1.1, 1.6]]) kit.put(new THREE.CylinderGeometry(0.17, 0.13, l, 6), c, 'matte', x + dir * dx, y + l / 2, z, 0, 0, dir * dx * 0.1);
  figure(kit, new THREE.Matrix4().setPosition(x - dir * 0.7, y + 0.4, z + 0.55), 4.3, c, 'matte', dir > 0 ? 3 : 4);
}

function cliff(rock: Rock): void {
  const { extentM } = K;
  const W = extentM / 2, H = 62, back = -13, ox = K.widthM / 2 + 1.1, oy = K.heightM + 2.6;
  // How far the raw rock stands in front of the carved wall at (x, y).
  const out = (x: number, y: number) => {
    const edge = Math.max(0, Math.abs(x) - ox) / (W - ox); // 0 at the cut, 1 at the side
    const up = Math.max(0, y - oy) / (H - oy);
    const ledge = Math.sin(y * 0.9 + x * 0.2) * 0.5 + Math.sin(y * 0.37 + 2) * 0.7 + Math.sin(y * 2.1 + x * 0.35) * 0.22;
    const cleft = -Math.pow(Math.max(0, Math.sin(x * 0.72 + 0.6 + y * 0.03)), 6) * 1.6;
    const front = 5.6 + ledge * (0.4 + edge * 0.6) + cleft - up * up * 4;
    // The front stands in a recess: the rock on each side comes forward as it
    // drops to the court. On the globe these shoulders meet the hillside.
    const k = Math.min(1, edge * 1.25), side = 22 * (1 - y / 46) + ledge;
    return front + Math.max(0, side - front) * k * k * (3 - 2 * k) - (y > 46 ? edge * edge * 3 : 0);
  };
  const xs: number[] = [], ys: number[] = [];
  const cut = (a: number, b: number, step: number) => { const n = Math.ceil((b - a) / step); return Array.from({ length: n }, (_, i) => a + (i * (b - a)) / n); };
  xs.push(...cut(-W, -ox, 1.1), ...cut(-ox, ox, 1.5), ...cut(ox, W, 1.1), W);
  ys.push(...cut(0, oy, 1), ...cut(oy, H, 0.9), H);
  const topAt = (x: number) => H - 3.2 + Math.sin(x * 0.31 + 0.8) * 1.6 + Math.sin(x * 1.1) * 0.35;
  const P = (i: number, j: number): [number, number, number] => {
    const x = xs[i], y = j === ys.length - 1 ? topAt(x) : Math.min(ys[j], topAt(x));
    const inner = Math.abs(x) <= ox + 1e-6 && y <= oy + 1e-6;
    const jag = Math.abs(x) > ox + 0.1 || y > oy + 0.1 ? (rnd(i * 7 + j, 6) - 0.5) * 0.34 : 0;
    // The two sides are held straight, so the model's width (its scale) is exact.
    return [i === 0 || i === xs.length - 1 ? x : x + (inner ? 0 : jag * 0.4), y, out(x, y) + jag];
  };
  const pos: number[] = [];
  const tri = (a: number[], b: number[], c: number[]) => pos.push(...a, ...b, ...c);
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) {
    const mx = (xs[i] + xs[i + 1]) / 2, my = (ys[j] + ys[j + 1]) / 2;
    if (Math.abs(mx) < ox && my < oy) continue; // the opening
    const [a, b, c, d] = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)];
    if ((i + j) % 2) { tri(a, b, c); tri(a, c, d); } else { tri(a, b, d); tri(b, c, d); }
  }
  // The cut's cheeks and brow, back to the carved wall; then the sides and top.
  for (const s of [-1, 1]) {
    const i = xs.findIndex((x) => Math.abs(x - s * ox) < 1e-6);
    for (let j = 0; ys[j + 1] <= oy + 1e-6; j++) {
      const a = P(i, j), b = P(i, j + 1);
      tri(a, b, [a[0], a[1], -0.5]); tri(b, [b[0], b[1], -0.5], [a[0], a[1], -0.5]);
    }
  }
  const jo = ys.findIndex((y) => Math.abs(y - oy) < 1e-6), last = ys.length - 1;
  for (let i = 0; i < xs.length - 1; i++) {
    if (Math.abs((xs[i] + xs[i + 1]) / 2) < ox) {
      const a = P(i, jo), b = P(i + 1, jo);
      tri(a, b, [a[0], a[1], -0.5]); tri(b, [b[0], b[1], -0.5], [a[0], a[1], -0.5]);
    }
    const a = P(i, last), b = P(i + 1, last), A: [number, number, number] = [a[0], a[1] + 14, back], B: [number, number, number] = [b[0], b[1] + 14, back]; // the slope climbs on behind
    for (let k = 0; k < 6; k++) { // ledges, so the bands run across the slope
      const q = (p: number[], P1: number[], t: number) => p.map((v, d) => v + ((P1[d] - v) * t) / 6 + (d === 1 && t % 6 ? Math.sin(t * 2.4) * 0.7 : 0));
      tri(q(a, A, k), q(b, B, k), q(a, A, k + 1)); tri(q(b, B, k), q(b, B, k + 1), q(a, A, k + 1));
    }
    for (let k = 0; k < 14; k++) { // in beds, so the bands cross the back too
      const q = (p: number[], t: number) => [p[0], (p[1] * t) / 14, back];
      tri(q(A, k), q(A, k + 1), q(B, k + 1)); tri(q(A, k), q(B, k + 1), q(B, k));
    }
  }
  for (const i of [0, xs.length - 1]) for (let j = 0; j < last; j++) {
    const a = P(i, j), b = P(i, j + 1);
    const lid = (P(i, last)[1] + 14) / P(i, last)[1], a1 = [a[0], a[1] * lid, back], b1 = [b[0], b[1] * lid, back];
    tri(a, b, a1); tri(b, b1, a1);
  }
  const raw = new THREE.BufferGeometry();
  raw.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  // Weathered rock is rounded; only the edges the masons cut stay sharp.
  const g = toCreasedNormals(raw, 0.95);
  // Freshly cut stone inside the opening is paler; the old face is darkened.
  rock.kit.add(g, CLIFF, 'matte', undefined, (_t, c) => {
    const s = strata(c.x, c.y, c.z * 0.3, 1.1), d = 0.92 + 0.05 * Math.sin(c.x * 0.9 + c.y * 0.2);
    return [s[0] * d, s[1] * d, s[2] * d] as const;
  });
}

export function buildKhazneh(group: THREE.Group): string {
  const root = new THREE.Group();
  root.name = 'khazneh';
  root.scale.setScalar(ICON_U);
  group.add(root);
  const kit = new Kit(), rock = new Rock(kit);
  const W = K.widthM, H = K.heightM;
  cliff(rock);

  // The carved back wall, pierced by the entrance bay (a real recess).
  const porchW = 14.4, base = 1, colH = 12.4, e1 = base + colH, eH = 2.5;
  rock.box((W - porchW) / 2 + 1.6, e1, 1, -(porchW / 2 + ((W - porchW) / 2 + 1.6) / 2), e1 / 2, -0.5);
  rock.box((W - porchW) / 2 + 1.6, e1, 1, porchW / 2 + ((W - porchW) / 2 + 1.6) / 2, e1 / 2, -0.5);
  rock.box(W + 2.4, H + 3 - e1, 1, 0, e1 + (H + 3 - e1) / 2, -0.5, ROSE, 0.8, 0.93);
  // The vestibule: 6 m deep, with the great door and a smaller one each side.
  const vd = 6;
  rock.box(porchW, e1, 0.5, 0, e1 / 2, -vd - 0.25, ROSE_DK, 0.7, 0.8);
  for (const s of [-1, 1]) rock.box(0.5, e1, vd, s * (porchW / 2 + 0.25), e1 / 2, -vd / 2, ROSE_DK, 0.7, 0.82);
  rock.box(porchW, 0.4, vd, 0, e1 - 0.2, -vd / 2, ROSE_DK, 0.5, 0.6);
  rock.box(4.8, 9.6, 0.4, 0, base + 4.8, -vd + 0.1, ROSE_LT, 0.6, 0.9);
  kit.box(3.5, 8.3, 0.3, 0, base + 4.15, -vd + 0.3, DARK);
  for (const s of [-1, 1]) {
    rock.box(0.3, 6, 3, s * (porchW / 2 - 0.05), base + 3, -vd * 0.55, ROSE_LT, 0.6, 0.85);
    kit.box(0.3, 5.2, 2.2, s * (porchW / 2 - 0.18), base + 2.6, -vd * 0.55, DARK);
  }

  // The podium and its worn steps.
  rock.box(W + 1, base, 3.4, 0, base / 2, 1.2, ROSE_DK);
  rock.box(porchW, base, vd, 0, base / 2, -vd / 2, ROSE_DK);
  for (let i = 0; i < 3; i++) rock.box(7 - i * 0.4, base * ((3 - i) / 4), 0.9, 0, (base * ((3 - i) / 4)) / 2, 3.3 + i * 0.85, ROSE);

  // Lower order: six columns, the middle four carrying the pediment.
  const lx = [-11.3, -6.1, -2.75, 2.75, 6.1, 11.3];
  for (const x of lx) rock.column(x, 1.5, base, colH, 0.8);
  for (const s of [-1, 1]) { // the twin riders, on their pedestals between columns
    rock.box(4, 1.6, 0.9, s * 8.7, base + 0.8, 0.3, ROSE_LT);
    rider(kit, s * 8.7, base + 1.6, 0.35, -s);
  }
  rock.entablature(W, 2.9, 0, e1, eH, 0.9);
  const p0 = e1 + eH, attic = 3.1;
  rock.box(W - 0.6, attic, 2, 0, p0 + attic / 2, 0.6);
  const ped: Pt[] = [[-7.7, p0], [7.7, p0], [0, p0 + 2.9]];
  rock.add(slab(ped, 1.1), ROSE_DK, new THREE.Matrix4().setPosition(0, 0, 2.3));
  const raking = (x0: number, y0: number, x1: number, y1: number, z: number, d: number) => {
    const len = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0);
    rock.add(new THREE.BoxGeometry(len + 0.3, 0.5, d, 8, 1, 1), ROSE_LT, new THREE.Matrix4().makeRotationZ(a).setPosition((x0 + x1) / 2, (y0 + y1) / 2 + 0.15, z));
  };
  raking(-8, p0 + 0.05, 0, p0 + 3, 1.9, 1.9);
  raking(0, p0 + 3, 8, p0 + 0.05, 1.9, 1.9);
  kit.put(new THREE.CylinderGeometry(0.75, 0.75, 0.3, 14), ROSE_LT, 'matte', 0, p0 + 1.2, 2.4, Math.PI / 2); // the sun disc of Isis
  for (const s of [-1, 1]) kit.put(new THREE.SphereGeometry(0.5, 6, 5), ROSE_LT, 'matte', s * 2.6, p0 + 0.75, 2.35, 0, 0, s * 0.3, 2, 0.6, 0.5);
  for (const s of [-1, 1]) figure(kit, new THREE.Matrix4().setPosition(s * 11.6, p0, 2), 2.6, ROSE_LT, 'matte', s + 7);

  // Upper order: two side pavilions with half pediments, and the tholos.
  const u0 = p0 + attic, uH = 8.4, u1 = u0 + uH, ue = 1.9;
  for (const s of [-1, 1]) {
    const cx = s * 9;
    rock.box(7.4, 0.8, 2.6, cx, u0 + 0.4, 0.9, ROSE_LT);
    rock.box(6.2, uH - 0.8, 0.9, cx, u0 + 0.8 + (uH - 0.8) / 2, 0.15, ROSE, 0.7, 0.86);
    for (const dx of [-2.75, 2.75]) rock.column(cx + dx, 1.25, u0 + 0.8, uH - 0.8, 0.6);
    rock.box(2.6, 0.9, 0.9, cx, u0 + 1.25, 0.8, ROSE_LT);
    figure(kit, new THREE.Matrix4().setPosition(cx, u0 + 1.7, 0.75), 4.6, ROSE_LT, 'matte', s + 11); // an Amazon
    rock.entablature(7.2, 2.6, cx, u1, ue, 0.7);
    // Half a pediment, its high side broken off beside the tholos.
    const xo = s * 12.7, xi = s * 5.3, y = u1 + ue;
    rock.add(slab([[xo, y], [xi, y], [xi, y + 3]], 1.9), ROSE_DK, new THREE.Matrix4().setPosition(0, 0, 1.7));
    raking(Math.min(xo, xi), s > 0 ? y + 3.05 : y + 0.05, Math.max(xo, xi), s > 0 ? y + 0.05 : y + 3.05, 0.9, 2.3);
    // The obelisk stump that runs up into the living rock, and an eagle.
    rock.add(new THREE.CylinderGeometry(0.85, 1.35, H + 1.4 - y - 1.6, 4, 8), ROSE, new THREE.Matrix4().makeRotationY(Math.PI / 4).setPosition(s * 8.6, y + 1.6 + (H + 1.4 - y - 1.6) / 2, 0.2));
    kit.put(new THREE.SphereGeometry(0.5, 7, 5), ROSE_LT, 'matte', xo - s * 0.5, y + 0.9, 1.3, 0, 0, 0, 0.8, 1.3, 0.7);
    for (const w of [-1, 1]) kit.put(new THREE.ConeGeometry(0.3, 1.2, 4), ROSE_LT, 'matte', xo - s * 0.5 + w * 0.55, y + 1, 1.3, 0, 0, w * 0.5);
  }
  // The tholos: a round cella with six columns, a tent roof, and the urn.
  const tz = 0.7, tr = 2.75;
  const at = (y: number) => new THREE.Matrix4().setPosition(0, y, tz);
  rock.add(new THREE.CylinderGeometry(tr + 0.7, tr + 0.8, 0.8, 28, 2), ROSE_LT, at(u0 + 0.4));
  rock.add(new THREE.CylinderGeometry(tr - 0.65, tr - 0.65, uH - 0.8, 24, 12), ROSE, at(u0 + 0.8 + (uH - 0.8) / 2), 0.7, 0.88);
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) / 6) * Math.PI * 2;
    rock.column(Math.sin(a) * tr, tz + Math.cos(a) * tr, u0 + 0.8, uH - 0.8, 0.55);
  }
  rock.box(1.9, 1, 0.8, 0, u0 + 1.3, tz + tr - 0.4, ROSE_LT);
  figure(kit, new THREE.Matrix4().setPosition(0, u0 + 1.8, tz + tr - 0.35), 4.8, ROSE_LT, 'matte', 14); // Isis-Tyche
  const ring = (r: number, y0: number, h: number, c: string) => rock.add(new THREE.CylinderGeometry(r, r, h, 32, 1), c, at(y0 + h / 2));
  ring(tr + 0.72, u1, ue * 0.34, ROSE_LT);
  ring(tr + 0.6, u1 + ue * 0.34, ue * 0.36, ROSE_DK);
  ring(tr + 1.05, u1 + ue * 0.7, ue * 0.3, ROSE_LT);
  // The roof, the capital and the urn split what is left up to 39.1 m.
  const r0 = u1 + ue, urnH = 3.4, capH = 1.7, roofH = H - r0 - urnH - capH;
  rock.add(lathe([[tr + 1, 0], [tr * 0.86, roofH * 0.2], [tr * 0.55, roofH * 0.55], [0.72, roofH]], 32), ROSE, at(r0));
  rock.add(lathe([[0.72, 0], [0.8, capH * 0.45], [1.15, capH * 0.8], [1.15, capH]], 16), ROSE_LT, at(r0 + roofH));
  rock.add(lathe([[0, 0], [0.75, 0], [0.42, 0.25], [0.55, 0.45], [1.25, 1.15], [1.45, 1.75], [1.2, 2.3], [0.5, 2.55], [0.72, 2.75], [0.55, 2.95], [0.15, 3.15], [0, urnH]], 20), ROSE_LT, at(H - urnH));
  // The rows of footholds cut up each side of the front.
  for (const s of [-1, 1]) for (let i = 0; i < 26; i++) kit.box(0.3, 0.3, 0.3, s * (W / 2 + 0.98), 2.5 + i * 1.35, 1.9, DARK);
  kit.flush(root, { matte: { side: THREE.DoubleSide } });
  group.userData.selfRuined = true;
  return '#b98a67';
}
