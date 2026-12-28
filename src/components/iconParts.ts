import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Kit, rnd } from './wonderKit';

/**
 * iconParts — geometry the four world icons share (parthenon.ts, angkorWat.ts,
 * tajMahal.ts, khazneh.ts). Everything is written through a wonderKit Kit, so
 * colour costs no pieces and a whole model ships as one piece per finish.
 */

export type Pt = readonly [number, number];

/** Extrude a closed outline drawn in X-Y by `depth`, its FRONT face at z = 0. */
export function slab(outline: Pt[], depth: number, holes: Pt[][] = []): THREE.BufferGeometry {
  const s = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
  g.translate(0, 0, -depth);
  return g;
}

/** Stand a plan outline (x, z) up from y0 to y1. */
export function prism(plan: Pt[], y0: number, y1: number): THREE.BufferGeometry {
  // Drawn in (x, −z) and laid down, so a plan keeps its handedness.
  const s = new THREE.Shape(plan.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y0, 0);
  return g;
}

/** A slab whose four SIDES are cut into nx (and nz) blocks to be toned one by
 * one, under a plain top. A BoxGeometry cut the same way spends nx × nz blocks on
 * a top nobody sees; the base, which nobody sees either, is left off. */
export function courseBox(w: number, h: number, d: number, nx: number, nz: number): THREE.BufferGeometry {
  const side = (len: number, n: number, ry: number, out: number) =>
    new THREE.PlaneGeometry(len, h, n, 1).translate(0, 0, out / 2).rotateY(ry);
  return mergeGeometries([
    side(w, nx, 0, d), side(w, nx, Math.PI, d), side(d, nz, Math.PI / 2, w), side(d, nz, -Math.PI / 2, w),
    new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(0, h / 2, 0),
  ])!;
}

/** Turn a profile of [radius, height] points about the vertical. */
export function lathe(profile: Pt[], segments: number): THREE.BufferGeometry {
  return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segments);
}

/** An arch opening from y0, `w` wide: straight jambs, then a pointed Persian
 * arch (four-centred, as at the Taj) or a round one. */
export function arch(cx: number, y0: number, w: number, spring: number, rise: number, kind: 'pointed' | 'round' = 'pointed', n = 14): Pt[] {
  const out: Pt[] = [[cx - w / 2, y0]];
  for (let i = 0; i <= n; i++) {
    const t = -Math.cos((i / n) * Math.PI); // closer points near the springing
    const s = Math.abs(t);
    const y = kind === 'round' ? Math.sqrt(1 - s * s) : Math.pow(1 - Math.pow(s, 1.25), 0.6);
    out.push([cx + (t * w) / 2, y0 + spring + rise * y]);
  }
  out.push([cx + w / 2, y0]);
  return out;
}

export const rect = (cx: number, y0: number, w: number, h: number): Pt[] =>
  [[cx - w / 2, y0], [cx + w / 2, y0], [cx + w / 2, y0 + h], [cx - w / 2, y0 + h]];

/** The frame of one face of a building: +Z out of the wall, x along it. */
export function face(ry: number, x: number, y: number, z: number): THREE.Matrix4 {
  return new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
}

/** Pre-multiply: put a part drawn at (x, y, z) in a face's own frame. */
export function on(m: THREE.Matrix4, x: number, y: number, z: number, ry = 0): THREE.Matrix4 {
  return m.clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z));
}

/** A standing figure in relief or in the round, `h` high, facing +Z of `m`:
 * a draped body, shoulders, head and one arm. Schematic, not a portrait. */
export function figure(kit: Kit, m: THREE.Matrix4, h: number, color: THREE.ColorRepresentation, finish: 'matte' | 'marble' = 'matte', seed = 0): void {
  const lean = (rnd(seed, 1) - 0.5) * 0.24;
  const put = (g: THREE.BufferGeometry, x: number, y: number, z: number, rz = 0, sx = 1, sy = 1, sz = 1) => {
    const q = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, rz)), new THREE.Vector3(sx, sy, sz));
    kit.add(g, color, finish, m.clone().multiply(q));
  };
  put(new THREE.CylinderGeometry(h * 0.1, h * 0.15, h * 0.55, 7), 0, h * 0.275, 0, lean * 0.3, 1, 1, 0.75);
  put(new THREE.CylinderGeometry(h * 0.12, h * 0.095, h * 0.3, 7), lean * h * 0.2, h * 0.68, 0, lean, 1.15, 1, 0.7);
  put(new THREE.SphereGeometry(h * 0.075, 7, 5), lean * h * 0.35, h * 0.92, 0);
  const side = seed % 2 ? 1 : -1;
  put(new THREE.CylinderGeometry(h * 0.032, h * 0.04, h * 0.36, 5), side * h * 0.19, h * 0.7, h * 0.03, side * (0.5 + rnd(seed, 2) * 0.8));
}
