import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * wonderKit — the small toolkit the Seven Wonders rebuilds share (Dec 2026:
 * the Lighthouse of Alexandria, the Mausoleum at Halicarnassus, the Hanging
 * Gardens of Babylon and the Statue of Zeus at Olympia).
 *
 * WHY. The globe unpacks one piece per MATERIAL (modelFiles.test.ts caps the
 * whole fleet), and a wonder with four or five dated stages cannot spend a
 * piece on every colour of stone. So every part is painted in VERTEX COLOURS
 * and written into one geometry per FINISH (matte stone, polished marble,
 * metal, glowing fire). A whole stage is then two to four pieces however many
 * colours it uses; the colours survive the .glb export as COLOR_0 (the
 * Colossus's plate seams proved it, PR #183). Merging near colours, as
 * Bins.flush does for the Great Wall, is not needed: colour costs no pieces.
 *
 * Masonry courses are drawn by colour too: `masonry` cuts a block into
 * course-high bands and shades each band's triangles a little lighter or
 * darker (deterministically), so the coursing reads in raking light with no
 * texture.
 */

export type Finish = 'matte' | 'marble' | 'metal' | 'gold' | 'glow';

const FINISH: Record<Finish, THREE.MeshStandardMaterialParameters> = {
  matte: { roughness: 0.93, metalness: 0 },
  marble: { roughness: 0.55, metalness: 0 },
  metal: { roughness: 0.45, metalness: 0.7 },
  gold: { roughness: 0.32, metalness: 0.85 },
  glow: { roughness: 0.6, metalness: 0, emissive: '#ffae3a', emissiveIntensity: 1.4 },
};

/** A deterministic 0-1 hash, so every render (and every stage) shows the same jitter. */
export function rnd(i: number, k = 0): number {
  const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

const tmpC = new THREE.Color();

export class Kit {
  private bins = new Map<Finish, THREE.BufferGeometry[]>();

  /** Add a geometry (any three.js primitive), placed by `m`, in one colour.
   * `shade(triIndex, centroid)` may vary the colour per triangle: one factor
   * (0.8-1.2), or one factor per channel [r, g, b] where the HUE itself varies
   * (Petra's banded sandstone). */
  add(
    geo: THREE.BufferGeometry, color: THREE.ColorRepresentation, finish: Finish = 'matte',
    m?: THREE.Matrix4, shade?: (tri: number, c: THREE.Vector3) => number | readonly [number, number, number],
  ): void {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (m) g.applyMatrix4(m);
    // Nothing may dip below the ground (y = 0): the export stands a model on
    // its lowest point, so a sunk block would lift a whole stage.
    g.computeBoundingBox();
    if (g.boundingBox!.min.y < 0) g.translate(0, -g.boundingBox!.min.y, 0);
    const pos = g.attributes.position;
    const n = pos.count;
    const col = new Float32Array(n * 3);
    tmpC.set(color);
    const c = new THREE.Vector3();
    for (let t = 0; t < n / 3; t++) {
      let sr = 1, sg = 1, sb = 1;
      if (shade) {
        c.set(0, 0, 0);
        for (let v = 0; v < 3; v++) c.add(new THREE.Vector3().fromBufferAttribute(pos, t * 3 + v));
        c.multiplyScalar(1 / 3);
        const s = shade(t, c);
        [sr, sg, sb] = typeof s === 'number' ? [s, s, s] : s;
      }
      for (let v = 0; v < 3; v++) {
        col[(t * 3 + v) * 3] = Math.min(1, tmpC.r * sr);
        col[(t * 3 + v) * 3 + 1] = Math.min(1, tmpC.g * sg);
        col[(t * 3 + v) * 3 + 2] = Math.min(1, tmpC.b * sb);
      }
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    let list = this.bins.get(finish);
    if (!list) this.bins.set(finish, (list = []));
    list.push(g);
  }

  /** A box centred at (x, y, z), turned ry about the vertical. */
  box(w: number, h: number, d: number, x: number, y: number, z: number, color: THREE.ColorRepresentation,
    finish: Finish = 'matte', ry = 0): void {
    this.add(new THREE.BoxGeometry(w, h, d), color, finish, at(x, y, z, ry));
  }

  /** A box from y0 to y1 with its courses (every `course` m) shaded by colour.
   * `seed` keeps neighbouring blocks from banding in step. */
  masonry(w: number, d: number, x: number, z: number, y0: number, y1: number, color: THREE.ColorRepresentation,
    course = 1, finish: Finish = 'matte', seed = 0, ry = 0, jitter = 0.07): void {
    const h = y1 - y0;
    const segs = Math.max(1, Math.round(h / course));
    this.add(new THREE.BoxGeometry(w, h, d, 1, segs, 1), color, finish, at(x, (y0 + y1) / 2, z, ry),
      (_t, c) => {
        const k = Math.floor((c.y - y0) / (h / segs) + 1e-6);
        return 1 + (rnd(k + seed * 31, 3) - 0.5) * 2 * jitter;
      });
  }

  /** A tapering square/round/octagonal shaft from y0 to y1 (radius to the corners). */
  shaft(r0: number, r1: number, y0: number, y1: number, sides: number, x: number, z: number,
    color: THREE.ColorRepresentation, course = 0, finish: Finish = 'matte', seed = 0, ry = Math.PI / sides): void {
    const h = y1 - y0;
    const segs = course > 0 ? Math.max(1, Math.round(h / course)) : 1;
    const geo = new THREE.CylinderGeometry(r1, r0, h, sides, segs, false);
    this.add(geo, color, finish, at(x, (y0 + y1) / 2, z, ry), course > 0
      ? (_t, c) => {
        const k = Math.floor((c.y - y0) / (h / segs) + 1e-6);
        return 1 + (rnd(k + seed * 31, 5) - 0.5) * 0.14;
      }
      : undefined);
  }

  /** A round column (shaft + optional capital/base slabs) standing on y0. */
  column(x: number, z: number, y0: number, h: number, r: number, color: THREE.ColorRepresentation,
    finish: Finish = 'marble', capColor: THREE.ColorRepresentation = color, flutes = 12): void {
    this.add(new THREE.CylinderGeometry(r * 0.86, r, h * 0.9, flutes, 1), color, finish, at(x, y0 + h * 0.45, z),
      (t) => (t % 4 < 2 ? 1 : 0.9)); // faceted flutes, alternately lit
    this.box(r * 2.5, h * 0.1, r * 2.5, x, y0 + h * 0.95, z, capColor, finish);
  }

  /** Any geometry placed at (x,y,z) with rotation (rx, ry, rz) and scale. */
  put(geo: THREE.BufferGeometry, color: THREE.ColorRepresentation, finish: Finish,
    x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx): void {
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
      new THREE.Vector3(sx, sy, sz),
    );
    this.add(geo, color, finish, m);
  }

  /** How many finishes (= pieces on the globe) this kit will write. */
  get pieces(): number {
    return [...this.bins.values()].filter((l) => l.length).length;
  }

  /** One mesh per finish, added to `root`. */
  flush(root: THREE.Object3D, tint: Partial<Record<Finish, THREE.MeshStandardMaterialParameters>> = {}): THREE.Mesh[] {
    const out: THREE.Mesh[] = [];
    for (const [finish, list] of this.bins) {
      if (!list.length) continue;
      const g = mergeGeometries(list, false)!;
      const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, ...FINISH[finish], ...tint[finish] });
      const mesh = new THREE.Mesh(g, mat);
      mesh.name = `wonder-${finish}`;
      root.add(mesh);
      out.push(mesh);
    }
    this.bins.clear();
    return out;
  }
}

/** A translation (and turn about the vertical). */
export function at(x: number, y: number, z: number, ry = 0): THREE.Matrix4 {
  const m = new THREE.Matrix4().makeRotationY(ry);
  m.setPosition(x, y, z);
  return m;
}

/** Fallen blocks lying half sunk round a point: `n` blocks within `spread` m. */
export function rubble(kit: Kit, n: number, cx: number, cz: number, spread: number, size: number,
  color: THREE.ColorRepresentation, seed: number, ground = 0, skipInside?: (x: number, z: number) => boolean): void {
  for (let i = 0; i < n; i++) {
    const a = rnd(i, seed) * Math.PI * 2;
    const r = Math.sqrt(rnd(i, seed + 1)) * spread;
    const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
    if (skipInside?.(x, z)) continue;
    const s = size * (0.5 + rnd(i, seed + 2));
    const sh = 0.85 + rnd(i, seed + 3) * 0.25;
    kit.put(new THREE.BoxGeometry(s * 1.4, s * 0.7, s), new THREE.Color(color).multiplyScalar(sh), 'matte',
      x, ground + s * 0.3, z, (rnd(i, seed + 4) - 0.5) * 0.4, a, (rnd(i, seed + 5) - 0.5) * 0.3);
  }
}

/**
 * Keep a stage's footprint: the scale on the globe comes from the model's own
 * box, so every stage carries the same apron. Nothing may dip below y = 0
 * either (the export grounds a model by its lowest point).
 */
export function apron(kit: Kit, w: number, d: number, h: number, color: THREE.ColorRepresentation, cx = 0, cz = 0): void {
  kit.masonry(w, d, cx, cz, 0, h, color, h, 'matte', 7, 0, 0);
}
