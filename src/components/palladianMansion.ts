import * as THREE from 'three';
import { Kit, at, rnd, rubble } from './wonderKit';
import { entasis, fitTo, flutedShaft, ionicCapital, ionicCapitalH } from './classicalParts';

/**
 * palladianMansion.ts: the 'mansion' archetype, a GENERIC English Palladian
 * country house of the mid 1700s. It is not a model of any one house: every
 * size is judged from the type.
 *
 * TRUE METRES, then scaled to the archetype's old 20-unit footprint (65 m on
 * the fit table). The entrance front faces local +z.
 *
 * The plan is the usual five parts: a seven-bay main block with a rusticated
 * basement, a tall main floor and an attic; a four-column portico with a true
 * triangular pediment at the head of a flight of steps; low links; and a
 * pavilion at each end. Every window is a real hole in a 0.6 m wall with the
 * glass set back inside it. As a ruin the same walls stand roofless and open.
 */

const STONE = '#dccfb2', TRIM = '#ece2ca', BASE = '#c4b594', SLATE = '#59616b', LEAD = '#7a8086';
const GLASS = '#26303b', BAR = '#e9e6dc';
const T = 0.6; // wall thickness

interface Opening {
  x: number; y: number; w: number; h: number;
  /** How it is dressed: a plain sill, a full frame, a frame with a small pediment, or a door. */
  kind: 'plain' | 'frame' | 'pediment' | 'door';
}

export function buildPalladianMansion(group: THREE.Group, footprint: number, ruined: boolean): void {
  const kit = new Kit();
  const tone = (c: string) => (ruined ? `#${new THREE.Color(c).multiplyScalar(0.78).getHexString()}` : c);
  const stone = tone(STONE), trim = tone(TRIM), basec = tone(BASE);

  /** One wall, `w` wide from y0 to y1, standing with its outer face at the frame's z = 0. */
  const facade = (m: THREE.Matrix4, w: number, y0: number, y1: number, color: string, openings: Opening[], seed = 0) => {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, y0); s.lineTo(w / 2, y0); s.lineTo(w / 2, y1); s.lineTo(-w / 2, y1); s.closePath();
    for (const o of openings) {
      const p = new THREE.Path();
      const a = o.x - o.w / 2, b = o.x + o.w / 2;
      p.moveTo(a, o.y); p.lineTo(a, o.y + o.h); p.lineTo(b, o.y + o.h); p.lineTo(b, o.y); p.closePath();
      s.holes.push(p);
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: false });
    g.translate(0, 0, -T);
    kit.add(g, color, 'matte', m);
    const put = (bw: number, bh: number, bd: number, x: number, y: number, z: number, c: string) =>
      kit.add(new THREE.BoxGeometry(bw, bh, bd), c, 'matte', m.clone().multiply(at(x, y, z)));
    openings.forEach((o, i) => {
      const cy = o.y + o.h / 2;
      if (!ruined || rnd(i + seed, 4) > 0.8) {
        if (o.kind === 'door') {
          for (const k of [-1, 1]) {
            put(o.w / 2 - 0.04, o.h, 0.1, k * o.w / 4 + o.x, cy, -0.42, '#3d2c1e');
            for (const f of [0.22, 0.52, 0.8]) put(o.w / 2 - 0.4, o.h * 0.2, 0.06, k * o.w / 4 + o.x, o.y + o.h * f, -0.35, '#54402e');
          }
        } else {
          put(o.w, o.h, 0.06, o.x, cy, -0.42, GLASS);
          const rows = Math.max(2, Math.round(o.h / 0.62));
          for (let k = 1; k < 3; k++) put(0.05, o.h, 0.06, o.x - o.w / 2 + (k * o.w) / 3, cy, -0.37, BAR);
          for (let k = 1; k < rows; k++) put(o.w, k === Math.floor(rows / 2) ? 0.09 : 0.05, 0.07, o.x, o.y + (k * o.h) / rows, -0.365, BAR);
        }
      }
      if (o.kind !== 'door') put(o.w + 0.5, 0.16, 0.34, o.x, o.y - 0.08, 0.08, trim); // sill
      if (o.kind === 'plain') { put(o.w + 0.36, 0.3, 0.12, o.x, o.y + o.h + 0.15, 0.03, trim); return; } // flat arch
      for (const k of [-1, 1]) put(0.24, o.h + 0.1, 0.16, o.x + k * (o.w / 2 + 0.12), cy, 0.05, trim); // frame
      put(o.w + 0.48, 0.26, 0.17, o.x, o.y + o.h + 0.13, 0.055, trim);
      if (o.kind === 'frame') return;
      const top = o.y + o.h + 0.42;
      put(o.w + 1.0, 0.16, 0.46, o.x, top, 0.14, trim); // cornice shelf
      const hw = o.w / 2 + 0.5;
      const ped = new THREE.ExtrudeGeometry(new THREE.Shape([
        new THREE.Vector2(-hw, 0), new THREE.Vector2(hw, 0), new THREE.Vector2(0, hw * 0.46)]), { depth: 0.2, bevelEnabled: false });
      kit.add(ped, stone, 'matte', m.clone().multiply(at(o.x, top + 0.08, 0)));
      for (const k of [-1, 1]) {
        const a = Math.atan(0.46);
        const r = new THREE.Matrix4().makeRotationZ(-k * a).setPosition(o.x + (k * hw) / 2, top + 0.13 + hw * 0.23, 0.16);
        kit.add(new THREE.BoxGeometry(hw / Math.cos(a) + 0.08, 0.13, 0.42), trim, 'matte', m.clone().multiply(r));
      }
    });
  };

  /** The four walls of a w x d block centred at (cx, cz); openings per side. */
  const shell = (cx: number, cz: number, w: number, d: number, y0: number, y1: number, color: string,
    o: { front?: Opening[]; back?: Opening[]; left?: Opening[]; right?: Opening[] }, seed = 0) => {
    facade(at(cx, 0, cz + d / 2, 0), w, y0, y1, color, o.front ?? [], seed);
    facade(at(cx, 0, cz - d / 2, Math.PI), w, y0, y1, color, o.back ?? [], seed + 20);
    facade(at(cx + w / 2, 0, cz, Math.PI / 2), d - T * 2, y0, y1, color, o.right ?? [], seed + 40);
    facade(at(cx - w / 2, 0, cz, -Math.PI / 2), d - T * 2, y0, y1, color, o.left ?? [], seed + 60);
  };
  /** A moulding round a block, as four strips, so an open shell stays open. */
  const band = (cx: number, cz: number, w: number, d: number, y: number, h: number, out: number, c: string) => {
    const t = out + 0.3;
    for (const s of [-1, 1]) {
      kit.box(w + out * 2, h, t, cx, y + h / 2, cz + s * (d / 2 + out - t / 2), c);
      kit.box(t, h, d + out * 2 - t * 2, cx + s * (w / 2 + out - t / 2), y + h / 2, cz, c);
    }
  };
  const cornice = (cx: number, cz: number, w: number, d: number, y: number) => {
    band(cx, cz, w, d, y - 0.75, 0.3, 0.1, trim);
    for (const s of [-1, 1]) {
      const n = Math.round(w / 0.62), k = Math.round(d / 0.62);
      for (let i = 0; i <= n; i++) kit.box(0.28, 0.24, 0.36, cx - w / 2 + (i * w) / n, y - 0.33, cz + s * (d / 2 + 0.16), trim);
      for (let i = 0; i <= k; i++) kit.box(0.36, 0.24, 0.28, cx + s * (w / 2 + 0.16), y - 0.33, cz - d / 2 + (i * d) / k, trim);
    }
    band(cx, cz, w, d, y - 0.2, 0.24, 0.55, trim);
    band(cx, cz, w, d, y + 0.04, 0.16, 0.7, trim);
  };
  const quoins = (cx: number, cz: number, w: number, d: number, y0: number, y1: number) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      for (let y = y0 + 0.05, i = 0; y + 0.42 < y1; y += 0.5, i++) {
        const a = i % 2 ? 1.0 : 0.6, b = i % 2 ? 0.6 : 1.0;
        kit.box(a, 0.43, b, cx + sx * (w / 2 + 0.07 - a / 2), y + 0.215, cz + sz * (d / 2 + 0.07 - b / 2), trim);
      }
    }
  };
  /** A hipped slate roof from eaves y, rising to a lead flat (or an apex, flat = 0). */
  const hip = (cx: number, cz: number, w: number, d: number, y: number, rise: number, fw: number, fd: number) => {
    const c = (x: number, z: number, yy: number) => [cx + x, yy, cz + z];
    const e = [c(-w / 2, d / 2, y), c(w / 2, d / 2, y), c(w / 2, -d / 2, y), c(-w / 2, -d / 2, y)];
    const f = [c(-fw / 2, fd / 2, y + rise), c(fw / 2, fd / 2, y + rise), c(fw / 2, -fd / 2, y + rise), c(-fw / 2, -fd / 2, y + rise)];
    const pos: number[] = [];
    const rows = Math.max(4, Math.round(rise / 0.2));
    const lerp = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      for (let k = 0; k < rows; k++) {
        const a = lerp(e[i], f[i], k / rows), b = lerp(e[j], f[j], k / rows), cc = lerp(e[j], f[j], (k + 1) / rows), dd = lerp(e[i], f[i], (k + 1) / rows);
        pos.push(...a, ...b, ...cc, ...a, ...cc, ...dd);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    kit.add(g, SLATE, 'matte', undefined, (t) => 0.94 + rnd(Math.floor(t / 2), 6) * 0.12); // slate courses
    if (fw > 0.1) kit.box(fw + 0.3, 0.16, fd + 0.3, cx, y + rise + 0.02, cz, LEAD);
    // lead rolls down the hips
    for (let i = 0; i < 4; i++) {
      const a = new THREE.Vector3(...(e[i] as [number, number, number])), b = new THREE.Vector3(...(f[i] as [number, number, number]));
      const dir = b.clone().sub(a);
      const m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5),
        new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()), new THREE.Vector3(1, 1, 1));
      kit.add(new THREE.CylinderGeometry(0.13, 0.13, dir.length(), 6), LEAD, 'matte', m);
    }
  };
  /** Rusticated basement: raised stone bands between the openings. */
  const rustic = (cx: number, z: number, w: number, y1: number, holes: Opening[], face: 1 | -1) => {
    for (let y = 0.45; y + 0.5 < y1; y += 0.56) {
      let x = -w / 2;
      const cuts = holes.filter((o) => y + 0.5 > o.y - 0.2 && y < o.y + o.h + 0.32).sort((a, b) => a.x - b.x);
      for (const o of [...cuts, null]) {
        const end = o ? o.x - o.w / 2 - 0.2 : w / 2;
        if (end - x > 0.3) kit.box(end - x, 0.48, 0.12, cx + face * (x + end) / 2, y + 0.24, z + face * 0.03, basec);
        if (o) x = o.x + o.w / 2 + 0.2;
      }
    }
  };
  const bays = (n: number, pitch: number, y: number, w: number, h: number, kind: Opening['kind'], skip: number[] = []): Opening[] =>
    Array.from({ length: n }, (_, i) => ({ x: (i - (n - 1) / 2) * pitch, y, w, h, kind })).filter((_, i) => !skip.includes(i));

  // ---- the main block: 7 bays by 5
  const W = 25.4, D = 18, B = 3.6, H = 13.4, P = 3.4;
  const baseBack = bays(7, P, 1.1, 1.15, 1.5, 'plain', [3]);
  const doorBack: Opening = { x: 0, y: 0.45, w: 1.5, h: 2.6, kind: 'door' };
  const baseFront = bays(7, P, 1.1, 1.15, 1.5, 'plain', [2, 3, 4]);
  shell(0, 0, W, D, 0, B, basec, { front: baseFront, back: [...baseBack, doorBack],
    left: bays(5, P, 1.1, 1.15, 1.5, 'plain', [1, 2, 3]), right: bays(5, P, 1.1, 1.15, 1.5, 'plain', [1, 2, 3]) }, 1);
  rustic(0, D / 2, W, B, baseFront, 1);
  rustic(0, -D / 2, W, B, [...baseBack, doorBack], -1);
  const upper = (n: number, skip: number[] = []): Opening[] => [
    ...bays(n, P, B + 1.1, 1.35, 2.9, 'pediment', skip),
    ...bays(n, P, 10.05, 1.3, 1.55, 'frame'),
  ];
  const front = upper(7, [3]);
  front.push({ x: 0, y: B + 0.35, w: 1.9, h: 3.9, kind: 'pediment' }); // the hall door's opening
  front[front.length - 1].kind = 'door';
  shell(0, 0, W, D, B, H, stone, { front, back: upper(7), left: upper(5), right: upper(5) }, 90);
  band(0, 0, W, D, B - 0.05, 0.4, 0.16, trim);
  band(0, 0, W, D, 9.0, 0.28, 0.1, trim);
  quoins(0, 0, W, D, B + 0.4, H - 0.8);
  cornice(0, 0, W, D, H);

  // ---- the portico: a podium, four Ionic columns, and a real pediment
  const pd = 4.6, pw = 12.4;
  const zF = D / 2 + pd; // the podium's front face
  for (const s of [-1, 1]) { // side walls with an arch-headed opening's worth of shadow
    kit.masonry(0.8, pd, s * (pw / 2 - 0.4), D / 2 + pd / 2, 0, B, basec, 0.56, 'matte', 3 + s);
    kit.box(0.1, 2.1, 1.7, s * (pw / 2 + 0.01), 1.35, D / 2 + pd / 2, '#3a342c');
  }
  kit.masonry(pw, 0.8, 0, zF - 0.4, 0, B, basec, 0.56, 'matte', 6);
  kit.box(pw + 0.4, 0.35, pd + 0.2, 0, B + 0.175, D / 2 + pd / 2 + 0.1, trim); // the floor
  const n = 16; // the steps, between two plinths
  for (let i = 0; i < n; i++) kit.box(7, (B + 0.3) * ((n - i) / (n + 1)), 0.36, 0, ((B + 0.3) * (n - i)) / (n + 1) / 2, zF + 0.2 + 0.18 + i * 0.36, i % 2 ? trim : '#ddd2b8');
  for (const s of [-1, 1]) {
    kit.masonry(0.9, n * 0.36 * 0.55, s * 3.95, zF + 0.2 + n * 0.18 * 0.55, 0, B + 0.36, basec, 0.56, 'matte', 9 + s);
    kit.masonry(0.9, n * 0.36 * 0.45 + 0.3, s * 3.95, zF + 0.2 + n * 0.36 * 0.775 + 0.15, 0, 1.7, basec, 0.56, 'matte', 12 + s);
    kit.box(1.15, 0.18, n * 0.36 * 0.45 + 0.5, s * 3.95, 1.79, zF + 0.2 + n * 0.36 * 0.775 + 0.15, trim);
    kit.put(new THREE.SphereGeometry(0.36, 10, 8), trim, 'matte', s * 3.95, 2.45, zF + n * 0.36 * 0.8);
    kit.put(new THREE.CylinderGeometry(0.3, 0.18, 0.4, 10), trim, 'matte', s * 3.95, 2.06, zF + n * 0.36 * 0.8);
  }
  const fy = B + 0.35, r0 = 0.52, r1 = 0.44;
  const entY = 11.55;
  const capH = ionicCapitalH(r1);
  const cz = zF - 0.75;
  [-1.5, -0.5, 0.5, 1.5].forEach((k, i) => {
    const x = k * P;
    const frac = ruined && i === 3 ? 0.35 : 1;
    kit.box(1.4, 0.2, 1.4, x, fy + 0.1, cz, trim);
    kit.put(new THREE.CylinderGeometry(0.6, 0.66, 0.24, 18), trim, 'matte', x, fy + 0.32, cz);
    kit.add(flutedShaft(entasis(r0, r1, entY - fy - 0.44 - capH, frac), 20, 0.92), trim, 'matte', at(x, fy + 0.44, cz));
    if (frac === 1) ionicCapital(kit, x, entY - capH, cz, r1, trim, stone, 0, 'matte');
  });
  for (const k of [-1.5, 1.5]) { // flat pilasters answering them on the wall
    kit.box(0.95, entY - fy, 0.22, k * P, (entY + fy) / 2, D / 2 + 0.06, trim);
  }
  // Entablature: front beam and two returns, open beneath, with a ceiling.
  const ex = 1.5 * P + 0.5;
  const beamW = ruined ? ex + 0.5 * P + 0.4 : ex * 2;
  const beamX = ruined ? -ex + beamW / 2 : 0;
  kit.box(beamW, H - entY - 0.4, 0.95, beamX, (entY + H - 0.4) / 2, cz, trim);
  for (const s of ruined ? [-1] : [-1, 1]) kit.box(0.95, H - entY - 0.4, cz - D / 2 - 0.4, s * (ex - 0.475), (entY + H - 0.4) / 2, (cz + D / 2) / 2 - 0.2, trim);
  if (!ruined) {
    const pz0 = D / 2 - 0.2, pz1 = cz + 0.48;
    for (let i = 0; i <= 18; i++) kit.box(0.28, 0.24, 0.34, -ex + (i * ex * 2) / 18, H - 0.33, pz1 + 0.1, trim);
    kit.box(ex * 2 + 1.2, 0.4, pz1 - pz0 + 0.6, 0, H - 0.0, (pz0 + pz1) / 2 + 0.3, trim); // the level cornice
    const hw = ex + 0.6, rise = 2.75, a = Math.atan2(rise, hw), len = Math.hypot(hw, rise);
    const tri = new THREE.ExtrudeGeometry(new THREE.Shape([
      new THREE.Vector2(-hw + 0.2, 0), new THREE.Vector2(hw - 0.2, 0), new THREE.Vector2(0, rise - 0.08)]), { depth: 0.4, bevelEnabled: false });
    kit.add(tri, stone, 'matte', at(0, H + 0.2, pz1 - 0.5)); // the tympanum, set back
    for (const s of [-1, 1]) {
      const m = (up: number, z: number) => new THREE.Matrix4().makeRotationZ(-s * a)
        .setPosition((s * hw) / 2 + s * up * Math.sin(a), H + 0.2 + rise / 2 + up * Math.cos(a), z);
      kit.add(new THREE.BoxGeometry(len + 0.1, 0.34, 0.75), trim, 'matte', m(0.1, pz1 + 0.22)); // raking cornice
      kit.add(new THREE.BoxGeometry(len + 0.24, 0.14, 0.95), trim, 'matte', m(0.33, pz1 + 0.26));
      kit.add(new THREE.BoxGeometry(len, 0.14, pz1 - 3.9), SLATE, 'matte', m(0.24, (pz1 + 3.9) / 2)); // its roof runs back into the main roof
    }
    // A carved shield between scrolls in the pediment.
    kit.put(new THREE.SphereGeometry(0.72, 12, 8), trim, 'matte', 0, H + 1.25, pz1 - 0.1, 0, 0, 0, 0.8, 1, 0.25);
    for (const s of [-1, 1]) {
      kit.put(new THREE.TorusGeometry(0.42, 0.12, 6, 12), trim, 'matte', s * 1.25, H + 0.82, pz1 - 0.08);
      kit.put(new THREE.TorusGeometry(0.27, 0.1, 6, 12), trim, 'matte', s * 2.1, H + 0.66, pz1 - 0.08);
    }
  }

  // ---- roofs, chimneys
  if (!ruined) {
    hip(0, 0, W + 0.9, D + 0.9, H + 0.2, 3.6, 13, 6);
    for (const s of [-1, 1]) for (const z of [-3.9, 3.9]) {
      kit.masonry(2.6, 1.2, s * 7.4, z, H + 1.4, H + 6.1, stone, 0.5, 'matte', 20 + s);
      kit.box(2.95, 0.22, 1.55, s * 7.4, H + 5.6, z, trim);
      for (const k of [-0.8, 0, 0.8]) kit.put(new THREE.CylinderGeometry(0.17, 0.23, 0.75, 8), '#a5673f', 'matte', s * 7.4 + k, H + 6.45, z);
    }
  }

  // ---- the links and end pavilions
  const LW = 8.6, LH = 6.4, LD = 8, LZ = -1.6;
  const VW = 11, VH = 9.6, VD = 13, VZ = -0.4;
  for (const s of [-1, 1]) {
    const lx = s * (W / 2 + LW / 2), vx = s * (W / 2 + LW + VW / 2);
    const link = bays(3, 2.7, 1.5, 1.2, 2.9, 'frame');
    facade(at(lx, 0, LZ + LD / 2, 0), LW, 0, LH, stone, link, 7 + s);
    facade(at(lx, 0, LZ - LD / 2, Math.PI), LW, 0, LH, stone, link, 9 + s);
    for (const f of [-1, 1]) {
      const z = LZ + f * (LD / 2 + 0.1);
      kit.box(LW, 0.55, 0.3, lx, 0.275, z, basec);
      kit.box(LW, 0.22, 0.5, lx, LH - 0.35, z, trim);
      // a balustrade along the top
      kit.box(LW, 0.16, 0.42, lx, LH + 0.08, LZ + f * (LD / 2 - 0.2), trim);
      if (!ruined) {
        kit.box(LW, 0.16, 0.42, lx, LH + 1.0, LZ + f * (LD / 2 - 0.2), trim);
        for (let i = 0; i < 17; i++) kit.put(new THREE.CylinderGeometry(0.08, 0.12, 0.76, 6), trim, 'matte', lx - LW / 2 + 0.3 + i * 0.5, LH + 0.54, LZ + f * (LD / 2 - 0.2));
        for (const k of [-1, 0, 1]) kit.box(0.5, 1.05, 0.5, lx + k * (LW / 2 - 0.25), LH + 0.6, LZ + f * (LD / 2 - 0.2), trim);
      }
    }
    if (!ruined) kit.box(LW, 0.2, LD - 0.9, lx, LH - 0.1, LZ, LEAD);

    const pav = (): Opening[] => [...bays(3, 3.1, 1.5, 1.3, 2.8, 'pediment'), ...bays(3, 3.1, 6.3, 1.2, 1.5, 'frame')];
    const side = (): Opening[] => [...bays(3, 3.4, 1.5, 1.3, 2.8, 'frame'), ...bays(3, 3.4, 6.3, 1.2, 1.5, 'plain')];
    // The inner side wall is clear of windows where the link meets it.
    const inner = side().filter((o) => o.y > 5 && Math.abs(o.x) > 0);
    shell(vx, VZ, VW, VD, 0, VH, stone, { front: pav(), back: pav(), left: s > 0 ? inner : side(), right: s > 0 ? side() : inner }, 200 + s * 30);
    band(vx, VZ, VW, VD, 0, 0.7, 0.12, basec);
    band(vx, VZ, VW, VD, 5.35, 0.26, 0.1, trim);
    quoins(vx, VZ, VW, VD, 0.7, VH - 0.8);
    cornice(vx, VZ, VW, VD, VH);
    if (!ruined) {
      hip(vx, VZ, VW + 0.9, VD + 0.9, VH + 0.2, 3.1, 0.01, 2);
      kit.masonry(1.9, 1.1, vx, VZ - 3.4, VH + 1, VH + 4.6, stone, 0.5, 'matte', 30);
      kit.box(2.2, 0.2, 1.4, vx, VH + 4.2, VZ - 3.4, trim);
      for (const k of [-0.5, 0.5]) kit.put(new THREE.CylinderGeometry(0.17, 0.23, 0.7, 8), '#a5673f', 'matte', vx + k, VH + 4.9, VZ - 3.4);
    }
  }

  if (ruined) {
    // Roofless: a cross wall or two inside, grass and fallen stone on the floors.
    kit.masonry(T, D - 1.4, -4.6, 0, 0, 9.4, stone, 0.6, 'matte', 41);
    kit.masonry(T, D - 1.4, 5.1, 0, 0, 6.2, stone, 0.6, 'matte', 42);
    for (const [x, w, d] of [[0, W - 1.4, D - 1.4], [-(W / 2 + LW + VW / 2), VW - 1.4, VD - 1.4], [W / 2 + LW + VW / 2, VW - 1.4, VD - 1.4]] as const)
      kit.box(w, 0.3, d, x, 0.15, x ? VZ : 0, '#6d7148');
    rubble(kit, 40, 0, 0, 10, 0.9, BASE, 2, 0.3, (_x, z) => Math.abs(z) > 8);
    rubble(kit, 14, 4, zF + 3, 5, 0.9, BASE, 8, 0, (_x, z) => z < zF + 1);
  }
  fitTo(group, kit, footprint);
}
