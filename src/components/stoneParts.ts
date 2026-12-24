import * as THREE from 'three';
import { Kit, rnd, type Finish } from './wonderKit';
import type { Pt } from './iconParts';

/**
 * stoneParts — masonry shapes shared by the remodelled bridges and palaces
 * (pontDuGard.ts, louvrePalace.ts, towerBridge.ts, towerOfLondon.ts). All of it
 * is written through a wonderKit Kit, so colour costs no pieces on the globe.
 */

type Colour = THREE.ColorRepresentation;

/** A box placed in a frame `m` (centre at x, y, z of that frame). */
export function boxOn(kit: Kit, m: THREE.Matrix4, w: number, h: number, d: number, x: number, y: number, z: number,
  color: Colour, finish: Finish = 'matte'): void {
  kit.add(new THREE.BoxGeometry(w, h, d), color, finish, m.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z)));
}

/** A flat pane facing the frame's +Z: two triangles, for glass and shadow. */
export function paneOn(kit: Kit, m: THREE.Matrix4, w: number, h: number, x: number, y: number, z: number,
  color: Colour, finish: Finish = 'matte'): void {
  kit.add(new THREE.PlaneGeometry(w, h), color, finish, m.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z)));
}

/** A straight bar of w × h section from a to b (its height stays upright). */
export function bar(kit: Kit, a: THREE.Vector3, b: THREE.Vector3, w: number, h: number, color: Colour, finish: Finish = 'matte'): void {
  const len = a.distanceTo(b);
  if (len < 1e-4) return;
  const m = new THREE.Matrix4().lookAt(b, a, Math.abs(b.x - a.x) + Math.abs(b.z - a.z) < 1e-4 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0));
  m.setPosition(a.clone().add(b).multiplyScalar(0.5));
  kit.add(new THREE.BoxGeometry(w, h, len), color, finish, m);
}

const signedArea = (r: readonly Pt[]): number =>
  r.reduce((s, [x, z], i) => { const [u, v] = r[(i + 1) % r.length]; return s + x * v - u * z; }, 0) / 2;

/** The ring wound so that (dz, −dx) of every edge points OUT of it. */
export function outward(ring: readonly Pt[]): Pt[] {
  return signedArea(ring) > 0 ? [...ring] : [...ring].reverse();
}

/** A solid standing on a plan ring (x, z), its sides cut into courses that are
 * toned one by one. `batter` spreads the foot outward by that many metres. */
export function wallRing(kit: Kit, ring: readonly Pt[], y0: number, y1: number, color: Colour,
  course = 1.4, seed = 0, batter = 0, cap: Colour | null = color, finish: Finish = 'matte', jitter = 0.06): void {
  const r = outward(ring), n = Math.max(1, Math.round((y1 - y0) / course));
  const cx = r.reduce((s, p) => s + p[0], 0) / r.length, cz = r.reduce((s, p) => s + p[1], 0) / r.length;
  const at = (p: Pt, k: number): [number, number, number] => {
    const out = batter * (1 - k / n) ** 2, d = Math.hypot(p[0] - cx, p[1] - cz) || 1;
    return [p[0] + ((p[0] - cx) / d) * out, y0 + ((y1 - y0) * k) / n, p[1] + ((p[1] - cz) / d) * out];
  };
  const pos: number[] = [];
  for (let i = 0; i < r.length; i++) for (let k = 0; k < n; k++) {
    const a = at(r[i], k), b = at(r[(i + 1) % r.length], k), c = at(r[(i + 1) % r.length], k + 1), d = at(r[i], k + 1);
    pos.push(...a, ...c, ...b, ...a, ...d, ...c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  kit.add(g, color, finish, undefined, (t) => 1 + (rnd((t >> 1) + seed * 17, 3) - 0.5) * 2 * jitter);
  if (cap == null) return;
  const tris = THREE.ShapeUtils.triangulateShape(r.map(([x, z]) => new THREE.Vector2(x, z)), []);
  const top = new THREE.BufferGeometry();
  top.setAttribute('position', new THREE.Float32BufferAttribute(tris.flatMap(([a, b, c]) => {
    const up = (r[b][0] - r[a][0]) * (r[c][1] - r[a][1]) - (r[c][0] - r[a][0]) * (r[b][1] - r[a][1]) < 0;
    return (up ? [a, b, c] : [a, c, b]).flatMap((i) => [r[i][0], y1, r[i][1]]);
  }), 3));
  top.computeVertexNormals();
  kit.add(top, cap, finish);
}

/** Battlements round a ring at height y: a low parapet, and merlons set at an
 * even pitch along it, so a round tower is crenellated as evenly as a wall. */
export function battlements(kit: Kit, ring: readonly Pt[], y: number, color: Colour, coping: Colour,
  { merlon = 1.5, gap = 1.0, h = 0.9, sill = 0.6, thick = 0.55 } = {}): void {
  const r = outward(ring);
  let next = merlon / 2, done = 0; // distance along the ring
  r.forEach((a, i) => {
    const b = r[(i + 1) % r.length], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
    if (len < 0.05) return;
    const m = edgeFrame(a, b, y);
    boxOn(kit, m, len, sill, thick, 0, sill / 2, -thick / 2, color);
    for (; next < done + len; next += merlon + gap) {
      const x = -(next - done) + len / 2; // the frame's +X runs back along the edge
      const w = Math.min(merlon, len * 1.05);
      boxOn(kit, m, w, h, thick, x, sill + h / 2, -thick / 2, color);
      boxOn(kit, m, w + 0.12, 0.14, thick + 0.14, x, sill + h + 0.07, -thick / 2, coping);
    }
    done += len;
  });
}

/** The frame of one edge a→b of an `outward` ring: +Z looks out of the ring. */
export function edgeFrame(a: Pt, b: Pt, y = 0): THREE.Matrix4 {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  return new THREE.Matrix4().makeRotationY(Math.atan2(dz, -dx)).setPosition((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2);
}

/** The part of a plan ring where n · p ≥ d (one half-plane cut). */
export function clipRing(ring: readonly Pt[], n: Pt, d: number): Pt[] {
  const out: Pt[] = [], side = (p: Pt) => p[0] * n[0] + p[1] * n[1] - d;
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length], sa = side(a), sb = side(b);
    if (sa >= 0) out.push(a);
    if (sa * sb < 0) { const t = sa / (sa - sb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  });
  return out;
}

/** Four sloping sides from a w0 × d0 rectangle up to w1 × d1, with its flat top. */
export function frustum(w0: number, d0: number, w1: number, d1: number, h: number): THREE.BufferGeometry {
  const lo = [[-w0, -d0], [w0, -d0], [w0, d0], [-w0, d0]].map(([x, z]) => [x / 2, 0, z / 2]);
  const hi = [[-w1, -d1], [w1, -d1], [w1, d1], [-w1, d1]].map(([x, z]) => [x / 2, h, z / 2]);
  const pos: number[] = [];
  const quad = (a: number[], b: number[], c: number[], d: number[]) => pos.push(...a, ...c, ...b, ...a, ...d, ...c);
  for (let i = 0; i < 4; i++) quad(lo[i], lo[(i + 1) % 4], hi[(i + 1) % 4], hi[i]);
  if (w1 * d1 > 1e-6) quad(hi[0], hi[1], hi[2], hi[3]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  // A side that comes to a point leaves slivers with no normal: point them up.
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) if (Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) < 0.5) n.setXYZ(i, 0, 1, 0);
  return g;
}
