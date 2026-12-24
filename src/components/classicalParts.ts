import * as THREE from 'three';
import { Kit, at, type Finish } from './wonderKit';

/**
 * classicalParts.ts: the pieces the classical remodels share (Dec 2026): the
 * generic Greek temple, the Temple of Artemis and the Palladian mansion.
 *
 * Everything is written into a wonderKit Kit in TRUE METRES, painted in vertex
 * colours, so a whole building is one or two pieces on the globe. `fitTo` then
 * scales the finished group to the footprint the fit table and manifest
 * already hold, so no placement moves.
 */

type C = THREE.ColorRepresentation;

/** Flush the kit into `group`, scaled so its longer side is `footprint` units. */
export function fitTo(group: THREE.Group, kit: Kit, footprint: number): void {
  const root = new THREE.Group();
  kit.flush(root);
  const size = new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3());
  root.scale.setScalar(footprint / Math.max(size.x, size.z));
  group.add(root);
}

/** A closed body of revolution with `flutes` hollows (0 = plain) and flat-lit facets.
 * `profile` is [radius, height] pairs from the bottom up. */
export function flutedShaft(profile: Array<[number, number]>, flutes: number, hollow = 0.9): THREE.BufferGeometry {
  const n = flutes * 2;
  const pos: number[] = [];
  const p = (i: number, k: number): [number, number, number] => {
    const a = ((i % n) / n) * Math.PI * 2;
    const r = profile[k][0] * (i % 2 ? hollow : 1);
    return [Math.cos(a) * r, profile[k][1], Math.sin(a) * r];
  };
  for (let k = 0; k < profile.length - 1; k++) {
    for (let i = 0; i < n; i++) {
      const a = p(i, k), b = p(i + 1, k), c = p(i + 1, k + 1), d = p(i, k + 1);
      pos.push(...a, ...c, ...b, ...a, ...d, ...c);
    }
  }
  const top = profile.length - 1;
  for (let i = 0; i < n; i++) pos.push(0, profile[top][1], 0, ...p(i + 1, top), ...p(i, top));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** A shaft's profile with a gentle entasis, cut off at `frac` of its height. */
export function entasis(r0: number, r1: number, h: number, frac = 1, segs = 3): Array<[number, number]> {
  return Array.from({ length: segs + 1 }, (_, k) => {
    const t = (k / segs) * frac;
    return [r0 + (r1 - r0) * t + Math.sin(t * Math.PI) * r0 * 0.02, h * t] as [number, number];
  });
}

/** Steps all round a w x d platform; returns the height of the top. */
export function steps(kit: Kit, w: number, d: number, n: number, rise: number, run: number, color: C, finish: Finish = 'marble'): number {
  for (let i = 0; i < n; i++) {
    const g = (n - 1 - i) * run * 2;
    // Each step reaches the ground, so no hidden face shares a plane.
    kit.masonry(w + g, d + g, 0, 0, 0, (i + 1) * rise, color, rise, finish, i, 0, 0.03);
  }
  return n * rise;
}

/** A triangular prism: base `w` wide at y0, rising `rise`, `t` thick, facing ±x at x. */
export function tympanum(w: number, rise: number, t: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(0, rise);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false });
  g.translate(0, 0, -t / 2);
  g.rotateY(Math.PI / 2); // drawn across z, thick along x
  return g;
}

export interface Gable {
  /** Half-length along x and half-width along z, measured to the eaves. */
  hx: number; hz: number;
  /** Underside of the eaves, and the rise to the ridge. */
  y: number; rise: number;
  roof: C; tile: C; trim: C; field: C;
  /** How far the pediment field sits back behind the raking cornice. */
  recess: number;
  /** Spacing of the cover tiles, metres. */
  tileM: number;
  finish?: Finish;
}

/** A low temple roof along x: tiled slopes, raking cornices, and a pediment set back at each end. */
export function templeRoof(kit: Kit, g: Gable): void {
  const fin = g.finish ?? 'marble';
  const slope = Math.atan2(g.rise, g.hz);
  const len = Math.hypot(g.rise, g.hz);
  const th = 0.35;
  for (const s of [-1, 1]) {
    const m = (x: number, along: number, up: number) => {
      // From the eaves (along = 0) to the ridge (along = len), `up` off the slope.
      const z = s * (g.hz - along * Math.cos(slope) + up * Math.sin(slope));
      const y = g.y + along * Math.sin(slope) + up * Math.cos(slope);
      return new THREE.Matrix4().compose(
        new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(s * slope, 0, 0)), new THREE.Vector3(1, 1, 1));
    };
    kit.add(new THREE.BoxGeometry(g.hx * 2 - 0.6, th, len), g.roof, fin, m(0, len / 2, th / 2));
    const n = Math.floor((g.hx * 2 - 1.6) / g.tileM);
    for (let i = 0; i <= n; i++) {
      const x = -((n * g.tileM) / 2) + i * g.tileM;
      kit.add(new THREE.BoxGeometry(g.tileM * 0.22, 0.16, len - 0.2), g.tile, fin, m(x, len / 2, th + 0.06));
    }
    for (const e of [-1, 1]) {
      kit.add(new THREE.BoxGeometry(0.9, 0.55, len + 0.15), g.trim, fin, m(e * (g.hx - 0.45), len / 2, 0.24)); // raking cornice
      kit.add(new THREE.BoxGeometry(1.15, 0.2, len + 0.2), g.trim, fin, m(e * (g.hx - 0.5), len / 2, 0.6)); // its crown
    }
  }
  kit.box(g.hx * 2 - 0.4, 0.4, 0.7, 0, g.y + g.rise + 0.42, 0, g.tile, fin); // ridge tiles
  for (const e of [-1, 1]) {
    kit.add(tympanum(g.hz * 2 - 0.5, g.rise - 0.1, 0.5), g.field, fin, at(e * (g.hx - g.recess), g.y, 0));
  }
}

/** A draped figure, `h` tall, standing (or leaning back by `lean` radians along z). */
export function figure(kit: Kit, x: number, y: number, z: number, h: number, color: C, lean = 0, finish: Finish = 'marble'): void {
  const m = new THREE.Matrix4().makeRotationX(lean).setPosition(x, y, z);
  const part = (g: THREE.BufferGeometry, px: number, py: number, pz: number) =>
    kit.add(g, color, finish, m.clone().multiply(at(px, py, pz)));
  part(new THREE.CylinderGeometry(h * 0.1, h * 0.17, h * 0.55, 7), 0, h * 0.275, 0);
  part(new THREE.CylinderGeometry(h * 0.13, h * 0.09, h * 0.3, 7), 0, h * 0.68, 0);
  part(new THREE.IcosahedronGeometry(h * 0.075, 1), 0, h * 0.92, 0);
  part(new THREE.BoxGeometry(h * 0.07, h * 0.36, h * 0.08), 0, h * 0.62, h * 0.16);
  part(new THREE.BoxGeometry(h * 0.07, h * 0.36, h * 0.08), 0, h * 0.62, -h * 0.16);
}

/** A palmette (the leaf-fan ornament on a temple's ridge and eaves), `h` tall, spread across z. */
export function palmette(kit: Kit, x: number, y: number, z: number, h: number, color: C, finish: Finish = 'marble'): void {
  kit.box(h * 0.3, h * 0.22, h * 0.5, x, y + h * 0.11, z, color, finish);
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.42;
    const l = h * (0.8 - Math.abs(i) * 0.1);
    const m = new THREE.Matrix4().makeRotationX(a).setPosition(x, y + h * 0.18 + (Math.cos(a) * l) / 2, z + (Math.sin(a) * l) / 2);
    kit.add(new THREE.CylinderGeometry(h * 0.085, h * 0.035, l, 5), color, finish, m);
  }
}

/** One spiral volute as a raised, tapering band on a disc, facing +z, turning by `hand`. */
function volute(r: number, hand: number, turns = 1.75, segs = 16): THREE.BufferGeometry {
  const pos: number[] = [];
  const q = (a: number[], b: number[], c: number[], d: number[]) =>
    (hand < 0 ? pos.push(...a, ...b, ...c, ...a, ...c, ...d) : pos.push(...a, ...c, ...b, ...a, ...d, ...c));
  const p = (k: number, out: boolean, z: number): number[] => {
    const t = k / segs;
    const rr = r * Math.pow(1 - t, 0.85) * 0.86 + r * 0.14;
    const w = r * 0.24 * (1 - t * 0.6);
    const a = Math.PI / 2 - t * turns * Math.PI * 2;
    const R = out ? rr : Math.max(0, rr - w);
    return [hand * Math.cos(a) * R, Math.sin(a) * R, z];
  };
  const d = r * 0.2;
  for (let k = 0; k < segs; k++) {
    q(p(k, false, d), p(k, true, d), p(k + 1, true, d), p(k + 1, false, d)); // the band's face
    q(p(k, true, d), p(k, true, 0), p(k + 1, true, 0), p(k + 1, true, d)); // its outer edge
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/**
 * An Ionic capital standing on y0, `r` the shaft's top radius: echinus, two
 * bolsters ending in curled volutes on both faces, and the abacus. `ry` turns
 * its faces (0 = facing ±z). Returns the height it takes up.
 */
export function ionicCapital(kit: Kit, x: number, y0: number, z: number, r: number, color: C, shade: C, ry = 0, finish: Finish = 'marble'): number {
  const m = at(x, y0, z, ry);
  const add = (g: THREE.BufferGeometry, c: C, px: number, py: number, pz: number, rx = 0) =>
    kit.add(g, c, finish, m.clone().multiply(new THREE.Matrix4().makeRotationX(rx).setPosition(px, py, pz)));
  const v = r * 0.62; // volute radius
  const off = r * 1.12; // volute centre from the axis
  const dep = r * 1.75; // bolster length, front to back
  const cy = v * 0.98;
  add(new THREE.CylinderGeometry(r * 1.2, r * 0.98, r * 0.4, 12), color, 0, r * 0.45, 0); // echinus
  add(new THREE.BoxGeometry(off * 2, r * 0.42, dep * 0.9), color, 0, cy + v * 0.66, 0); // the band between
  for (const s of [-1, 1]) {
    add(new THREE.CylinderGeometry(v * 0.9, v * 0.9, dep, 12), shade, s * off, cy, 0, Math.PI / 2); // bolster
    for (const f of [0, Math.PI]) {
      const g = volute(v, f ? -s : s);
      g.translate(f ? -s * off : s * off, 0, dep / 2 - 0.005);
      g.rotateY(f);
      add(g, color, 0, cy, 0);
      add(new THREE.CylinderGeometry(v * 0.17, v * 0.17, r * 0.12, 6), color, s * off, cy, (f ? -1 : 1) * (dep / 2 + r * 0.07), Math.PI / 2); // eye
    }
  }
  const top = cy + v * 0.66 + r * 0.21;
  add(new THREE.BoxGeometry(r * 2.5, r * 0.24, dep * 1.06), color, 0, top + r * 0.12, 0); // abacus
  return top + r * 0.24;
}

/** The height ionicCapital takes up for a top radius r. */
export const ionicCapitalH = (r: number): number => r * 0.62 * 1.64 + r * 0.45;
