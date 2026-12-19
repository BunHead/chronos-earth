import * as THREE from 'three';
import { Kit } from './wonderKit';

/**
 * archetypeKit — geometry shared by the remade generic archetypes (Dec 2026:
 * pyramids.ts, castles.ts, amphitheatres.ts, sacreCoeur.ts). Everything goes
 * through wonderKit's `Kit`, so a whole model is one merged piece per finish
 * with its colours in vertex colours: the fleet's piece budget
 * (modelFiles.test.ts) pays one piece for a model however many parts it has.
 */

/** Plan faces of a frustum, in the order its triangles are written. */
export const FACE = { east: 0, north: 1, west: 2, south: 3, top: 4 } as const;
/** Baked light per face (east, north, west, south, top), as GIZA_FACE_SHADE:
 * the faces of a pyramid read apart even under a high sun or from above. */
export const FACE_SHADE = [0.86, 0.68, 0.76, 0.98, 0.92] as const;

const v3 = (a: number[]) => new THREE.Vector3(a[0], a[1], a[2]);

/**
 * A four-sided frustum (or, with zero top, a pyramid) centred on the y axis:
 * half-sizes (ax, az) at y0 and (bx, bz) at y1. Two triangles a face, east,
 * north, west, south, then the flat top (if any), each wound outward.
 */
export function frustumGeo(ax: number, az: number, bx: number, bz: number, y0: number, y1: number): THREE.BufferGeometry {
  const lo = [[ax, y0, az], [ax, y0, -az], [-ax, y0, -az], [-ax, y0, az]];
  const hi = [[bx, y1, bz], [bx, y1, -bz], [-bx, y1, -bz], [-bx, y1, bz]];
  const pos: number[] = [];
  const tri = (a: number[], b: number[], c: number[], out: THREE.Vector3) => {
    const n = new THREE.Vector3().subVectors(v3(b), v3(a)).cross(new THREE.Vector3().subVectors(v3(c), v3(a)));
    if (n.dot(out) < 0) pos.push(...a, ...c, ...b);
    else pos.push(...a, ...b, ...c);
  };
  // Faces in FACE order: +x (east), −z (north), −x (west), +z (south).
  const outs = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1)];
  const sides: Array<[number, number]> = [[0, 1], [1, 2], [2, 3], [3, 0]];
  sides.forEach(([i, j], f) => {
    tri(lo[i], lo[j], hi[j], outs[f]);
    tri(lo[i], hi[j], hi[i], outs[f]);
  });
  if (bx > 1e-6 && bz > 1e-6) {
    const up = new THREE.Vector3(0, 1, 0);
    tri(hi[0], hi[1], hi[2], up);
    tri(hi[0], hi[2], hi[3], up);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** Add a frustum with baked face light, placed at (x, z) and turned ry. */
export function frustum(kit: Kit, ax: number, az: number, bx: number, bz: number, y0: number, y1: number,
  color: THREE.ColorRepresentation, x = 0, z = 0, ry = 0, shade: readonly number[] = FACE_SHADE): void {
  const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z);
  kit.add(frustumGeo(ax, az, bx, bz, y0, y1), color, 'matte', m, (t) => shade[Math.min(4, Math.floor(t / 2))]);
}

/** A ring wall round an ellipse (semi-axes a, b), `t` thick, from y0 to y1,
 *  as `segs` straight panels that overlap a whisker. */
export function ellipseWall(kit: Kit, a: number, b: number, t: number, y0: number, y1: number, segs: number,
  color: THREE.ColorRepresentation, keep: (theta: number) => boolean = () => true, course = 0): void {
  for (let i = 0; i < segs; i++) {
    const t0 = (i / segs) * Math.PI * 2;
    const t1 = ((i + 1) / segs) * Math.PI * 2;
    const tm = (t0 + t1) / 2;
    if (!keep(tm)) continue;
    const p0 = new THREE.Vector2(Math.cos(t0) * a, Math.sin(t0) * b);
    const p1 = new THREE.Vector2(Math.cos(t1) * a, Math.sin(t1) * b);
    const len = p0.distanceTo(p1) * 1.04;
    const mid = p0.clone().add(p1).multiplyScalar(0.5);
    const ry = -Math.atan2(p1.y - p0.y, p1.x - p0.x);
    if (course > 0) kit.masonry(len, t, mid.x, mid.y, y0, y1, color, course, 'matte', i, ry);
    else kit.box(len, y1 - y0, t, mid.x, (y0 + y1) / 2, mid.y, color, 'matte', ry);
  }
}

/** A sloping bank round an ellipse: inner edge (ai, bi) at height hi, outer
 *  edge (ao, bo) at height ho. One ring of quads, both faces lit up. */
export function ellipseBank(kit: Kit, ai: number, bi: number, hi: number, ao: number, bo: number, ho: number, segs: number,
  color: THREE.ColorRepresentation, shade?: (k: number) => number, keep: (theta: number) => boolean = () => true): void {
  const pos: number[] = [];
  for (let i = 0; i < segs; i++) {
    const t0 = (i / segs) * Math.PI * 2;
    const t1 = ((i + 1) / segs) * Math.PI * 2;
    if (!keep((t0 + t1) / 2)) continue;
    const a = [Math.cos(t0) * ai, hi, Math.sin(t0) * bi];
    const b = [Math.cos(t1) * ai, hi, Math.sin(t1) * bi];
    const c = [Math.cos(t1) * ao, ho, Math.sin(t1) * bo];
    const d = [Math.cos(t0) * ao, ho, Math.sin(t0) * bo];
    // Wound so the face looks up (and out or in, whichever way it slopes).
    pos.push(...a, ...c, ...b, ...a, ...d, ...c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  kit.add(g, color, 'matte', undefined, shade ? (t) => shade(Math.floor(t / 2)) : undefined);
}

/**
 * A wall panel `w` wide and `h` high, `d` deep, pierced by a real arch (a
 * rectangle with a semicircular head) whose opening is `ow` wide and springs
 * at `spring`. Daylight passes through it (the craft book's arch technique).
 * Centred on x, standing on y = 0, its faces towards ±z. `centres` places
 * one opening at each x offset (a twin-portal Roman gate has two).
 */
export function archPanelGeo(w: number, h: number, d: number, ow: number, spring: number, centres: readonly number[] = [0]): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, h);
  s.lineTo(-w / 2, h);
  s.closePath();
  const r = ow / 2;
  for (const c of centres) {
    const hole = new THREE.Path();
    // A whisker above the foot: a hole touching the outline is dropped (craft book).
    hole.moveTo(c - r, 0.02);
    hole.lineTo(c - r, spring);
    hole.absarc(c, spring, r, Math.PI, 0, true);
    hole.lineTo(c + r, 0.02);
    hole.closePath();
    s.holes.push(hole);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 8 });
  g.translate(0, 0, -d / 2);
  return g;
}

/** Merlons along a straight wall top from (x0, z0) to (x1, z1) at height y. */
export function merlons(kit: Kit, x0: number, z0: number, x1: number, z1: number, y: number, t: number,
  color: THREE.ColorRepresentation, size = 0.9, gap = 0.8): void {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const n = Math.max(1, Math.floor(len / (size + gap)));
  const ry = -Math.atan2(z1 - z0, x1 - x0);
  for (let i = 0; i < n; i++) {
    const k = (i + 0.5) / n;
    kit.box(size, size * 1.1, t, x0 + (x1 - x0) * k, y + size * 0.55, z0 + (z1 - z0) * k, color, 'matte', ry);
  }
}

/** A round tower: a course-shaded drum from y0 to y1 with a merlon crown. */
export function roundTower(kit: Kit, x: number, z: number, r: number, y0: number, y1: number,
  color: THREE.ColorRepresentation, crown: THREE.ColorRepresentation, seed = 0, crenel = true): void {
  kit.shaft(r, r * 0.97, y0, y1, 16, x, z, color, 1.2, 'matte', seed);
  if (!crenel) return;
  kit.shaft(r * 1.06, r * 1.06, y1 - 0.5, y1 + 0.3, 16, x, z, crown); // corbelled parapet band, proud
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    kit.box(1, 1.1, 0.7, x + Math.cos(a) * r * 0.98, y1 + 0.85, z + Math.sin(a) * r * 0.98, crown, 'matte', -a + Math.PI / 2);
  }
}

/** A gabled roof over a rectangle (w along x, d along z) from eaves height y, rising `rise`. */
export function gable(kit: Kit, w: number, d: number, x: number, z: number, y: number, rise: number,
  color: THREE.ColorRepresentation, ry = 0): void {
  const hw = w / 2 + 0.3, hd = d / 2 + 0.3;
  const p = [
    [-hw, 0, -hd], [hw, 0, -hd], [hw, rise, 0], [-hw, rise, 0], // north slope
    [-hw, 0, hd], [hw, 0, hd], [hw, rise, 0], [-hw, rise, 0], // south slope
  ];
  const pos: number[] = [];
  pos.push(...p[0], ...p[3], ...p[2], ...p[0], ...p[2], ...p[1]);
  pos.push(...p[4], ...p[5], ...p[6], ...p[4], ...p[6], ...p[7]);
  // The two gable ends.
  pos.push(-hw, 0, -hd, -hw, 0, hd, -hw, rise, 0);
  pos.push(hw, 0, -hd, hw, rise, 0, hw, 0, hd);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
  kit.add(g, color, 'matte', m, (t) => (t < 2 ? 0.8 : t < 4 ? 1 : 0.9));
}

/**
 * The perimeter of a rounded rectangle (half-sizes hx, hz, corner radius r)
 * as straight runs: each side, and each corner in `n` pieces. Every run is
 * [x0, z0, x1, z1]; walk them to lay a wall (the Roman "playing card").
 */
export function roundedRectRuns(hx: number, hz: number, r: number, n = 4): Array<[number, number, number, number]> {
  const runs: Array<[number, number, number, number]> = [];
  const corners: Array<[number, number, number]> = [[hx - r, hz - r, 0], [-(hx - r), hz - r, Math.PI / 2], [-(hx - r), -(hz - r), Math.PI], [hx - r, -(hz - r), Math.PI * 1.5]];
  // Sides: south (+z), west (−x), north (−z), east (+x), each between corners.
  runs.push([hx - r, hz, -(hx - r), hz], [-hx, hz - r, -hx, -(hz - r)], [-(hx - r), -hz, hx - r, -hz], [hx, -(hz - r), hx, hz - r]);
  for (const [cx, cz, a0] of corners) {
    for (let i = 0; i < n; i++) {
      const t0 = a0 + (i / n) * (Math.PI / 2), t1 = a0 + ((i + 1) / n) * (Math.PI / 2);
      runs.push([cx + Math.cos(t0) * r, cz + Math.sin(t0) * r, cx + Math.cos(t1) * r, cz + Math.sin(t1) * r]);
    }
  }
  return runs;
}

/** A course-shaded wall along a run from (x0, z0) to (x1, z1), `t` thick. */
export function runWall(kit: Kit, x0: number, z0: number, x1: number, z1: number, t: number, y0: number, y1: number,
  color: THREE.ColorRepresentation, course = 0.8, seed = 0, overlap = 0.3): void {
  const len = Math.hypot(x1 - x0, z1 - z0) + overlap;
  const ry = -Math.atan2(z1 - z0, x1 - x0);
  kit.masonry(len, t, (x0 + x1) / 2, (z0 + z1) / 2, y0, y1, color, course, 'matte', seed, ry);
}
