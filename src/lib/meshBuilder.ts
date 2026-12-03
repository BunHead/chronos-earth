/**
 * meshBuilder.ts — the small vertex-coloured mesh builder shared by the
 * procedural landmarks (lib/landmarkMesh.ts, lib/forbiddenCity.ts). Pure
 * numbers, no three.js, deterministic.
 */

export interface LandmarkMesh {
  positions: Float32Array; // xyz
  normals: Float32Array; // xyz
  colors: Float32Array; // linear rgb, 0..1
  indices: Uint32Array;
}

/** sRGB hex → linear rgb (glTF vertex colours are linear). */
export function lin(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return [c((n >> 16) & 255), c((n >> 8) & 255), c(n & 255)];
}


export type V3 = [number, number, number];

export class Builder {
  p: number[] = [];
  n: number[] = [];
  c: number[] = [];
  i: number[] = [];

  /**
   * A solid of revolution about the y axis. `profile` runs [radius, y] from the
   * bottom up; each pair of points is one flat-shaded band (so a ledge or an
   * eave stays crisp). A radius of 0 closes the end. (cx, cz) moves the axis.
   */
  lathe(profile: Array<[number, number]>, hex: string, seg = 32, cx = 0, cz = 0): void {
    const col = lin(hex);
    for (let k = 0; k < profile.length - 1; k++) {
      const [r0, y0] = profile[k], [r1, y1] = profile[k + 1];
      // Outward normal of the band, in its (r, y) plane.
      const dr = r1 - r0, dy = y1 - y0, len = Math.hypot(dr, dy) || 1;
      const nr = dy / len, ny = -dr / len;
      const base = this.p.length / 3;
      for (let s = 0; s <= seg; s++) {
        const a = (s / seg) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        this.p.push(cx + r0 * ca, y0, cz + r0 * sa, cx + r1 * ca, y1, cz + r1 * sa);
        this.n.push(nr * ca, ny, nr * sa, nr * ca, ny, nr * sa);
        this.c.push(...col, ...col);
      }
      for (let s = 0; s < seg; s++) {
        const a = base + s * 2;
        this.i.push(a, a + 1, a + 3, a, a + 3, a + 2);
      }
    }
  }

  /** An axis-aligned box centred at (x, y, z), size w × h × d. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, hex: string): void {
    const col = lin(hex);
    const faces: Array<[[number, number, number], Array<[number, number, number]>]> = [
      [[1, 0, 0], [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]]],
      [[-1, 0, 0], [[-1, -1, 1], [-1, 1, 1], [-1, 1, -1], [-1, -1, -1]]],
      [[0, 1, 0], [[-1, 1, -1], [-1, 1, 1], [1, 1, 1], [1, 1, -1]]],
      [[0, -1, 0], [[-1, -1, 1], [-1, -1, -1], [1, -1, -1], [1, -1, 1]]],
      [[0, 0, 1], [[1, -1, 1], [1, 1, 1], [-1, 1, 1], [-1, -1, 1]]],
      [[0, 0, -1], [[-1, -1, -1], [-1, 1, -1], [1, 1, -1], [1, -1, -1]]],
    ];
    for (const [nrm, corners] of faces) {
      const base = this.p.length / 3;
      for (const [a, b, cc] of corners) {
        this.p.push(x + (a * w) / 2, y + (b * h) / 2, z + (cc * d) / 2);
        this.n.push(...nrm);
        this.c.push(...col);
      }
      this.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }

  /** A flat quad a-b-c-d (a triangle if two corners meet), its front turned away from `ref`. */
  quad(a: V3, b: V3, c: V3, d: V3, hex: string, ref: V3): void {
    const col = lin(hex);
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0];
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;
    const m = [0, 1, 2].map((k) => (a[k] + b[k] + c[k] + d[k]) / 4);
    const out = nx * (m[0] - ref[0]) + ny * (m[1] - ref[1]) + nz * (m[2] - ref[2]) >= 0;
    const pts = out ? [a, b, c, d] : [a, d, c, b];
    if (!out) { nx = -nx; ny = -ny; nz = -nz; }
    const base = this.p.length / 3;
    for (const q of pts) {
      this.p.push(q[0], q[1], q[2]);
      this.n.push(nx, ny, nz);
      this.c.push(...col);
    }
    this.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  /** A convex six-sided solid: four bottom corners in order round, then the four above them. */
  hex8(v: V3[], hex: string, topHex = hex): void {
    const ref: V3 = [0, 1, 2].map((k) => v.reduce((t, q) => t + q[k], 0) / 8) as V3;
    this.quad(v[0], v[1], v[2], v[3], hex, ref);
    this.quad(v[4], v[5], v[6], v[7], topHex, ref);
    for (let k = 0; k < 4; k++) this.quad(v[k], v[(k + 1) % 4], v[4 + ((k + 1) % 4)], v[4 + k], hex, ref);
  }

  /**
   * A box turned to run along (ux, uz) in plan: `len` along it, `thick` across,
   * from y0 to y1, centred on (x, z).
   */
  obox(x: number, z: number, ux: number, uz: number, len: number, thick: number, y0: number, y1: number, hex: string): void {
    const ax = (ux * len) / 2, az = (uz * len) / 2, sx = (-uz * thick) / 2, sz = (ux * thick) / 2;
    const ring: Array<[number, number]> = [[x - ax - sx, z - az - sz], [x + ax - sx, z + az - sz], [x + ax + sx, z + az + sz], [x - ax + sx, z - az + sz]];
    this.hex8([...ring.map(([px, pz]): V3 => [px, y0, pz]), ...ring.map(([px, pz]): V3 => [px, y1, pz])], hex);
  }

  /**
   * A Chinese hip roof (or one eave of a double roof) as a stack of rectangles
   * [half-width E-W, half-depth N-S, y] from the eave up, centred on (x, z):
   * each pair is one band of four faces, alternating tile colours so the glaze
   * reads as courses. Shallow at the eave and steep above it, so it sweeps.
   * `lift` (m) turns the eave's corners up, rising toward each corner along
   * the cubic of the distance from the eave's mid-point.
   */
  roof(x: number, z: number, levels: Array<[number, number, number]>, hex: string, alt: string, lift = 0): void {
    const ref: V3 = [x, levels[0][2] - 60, z];
    const corners = ([w, d, y]: [number, number, number]): V3[] => [[x - w, y, z - d], [x + w, y, z - d], [x + w, y, z + d], [x - w, y, z + d]];
    const N = 8;
    for (let k = 0; k < levels.length - 1; k++) {
      if (k === 0 && lift > 0) {
        const lo = corners(levels[0]), hi = corners(levels[1]);
        for (let e = 0; e < 4; e++) {
          const a = lo[e], bb = lo[(e + 1) % 4], ha = hi[e], hb = hi[(e + 1) % 4];
          // outward across this edge, in plan
          const ox = Math.sign((a[0] + bb[0]) / 2 - x), oz = Math.sign((a[2] + bb[2]) / 2 - z);
          const at = (u: number): [V3, V3] => {
            const t = Math.pow(Math.abs(2 * u - 1), 3);
            const l: V3 = [a[0] + (bb[0] - a[0]) * u + ox * t * lift * 0.6, a[1] + t * lift, a[2] + (bb[2] - a[2]) * u + oz * t * lift * 0.6];
            return [l, [ha[0] + (hb[0] - ha[0]) * u, ha[1], ha[2] + (hb[2] - ha[2]) * u]];
          };
          for (let i = 0; i < N; i++) {
            const [l0, h0] = at(i / N), [l1, h1] = at((i + 1) / N);
            this.quad(l0, l1, h1, h0, hex, ref);
          }
        }
        continue;
      }
      const lo = corners(levels[k]), hi = corners(levels[k + 1]);
      for (let e = 0; e < 4; e++) this.quad(lo[e], lo[(e + 1) % 4], hi[(e + 1) % 4], hi[e], k % 2 ? alt : hex, ref);
    }
    const top = corners(levels[levels.length - 1]);
    this.quad(top[0], top[1], top[2], top[3], alt, ref);
  }

  done(): LandmarkMesh {
    return {
      positions: Float32Array.from(this.p),
      normals: Float32Array.from(this.n),
      colors: Float32Array.from(this.c),
      indices: Uint32Array.from(this.i),
    };
  }
}
