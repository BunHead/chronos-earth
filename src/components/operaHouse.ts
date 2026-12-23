import * as THREE from 'three';
import { Kit, rnd } from './wonderKit';
import { ARCH_U } from '../lib/archetypeDims';
import {
  DECK_LOWER, DECK_UPPER, HALLS, PODIUM, SPHERE_R, STEPS_N, STEPS_RUN, STEPS_TOP, type Hall, type Pt, type Shell,
} from '../lib/operaHouseDims';

/**
 * The Sydney Opera House (Jørn Utzon, 1959-1973) on Bennelong Point, in TRUE
 * METRES (Dec 2026). What is measured, published and judged: operaHouseDims.ts.
 *
 * THE SHELLS are built the way the real ones are. Each half is a triangle on
 * one 75.2 m sphere: its ribs are great-circle arcs that fan from the
 * springing point up to the ridge, and the ridge is where the sphere meets the
 * hall's upright middle plane. Nothing is scaled or squashed, so every main
 * shell has the same curve, whatever its size.
 *
 * FRAME. x = east, z = south, y = up from the broadwalk; authored north-up
 * about the pin (facing 0), scaled by ARCH_U. Three pieces: granite and
 * concrete, tiles, glass. The colours are vertex colours: no textures.
 */
const TILE = '#f4f2ea';
const TILE_JOINT = '#d9d6cb'; // the matt cream lids along the ribs
const CONCRETE = '#b9ada0';
const GRANITE = '#cbaa99';
const GRANITE_WALL = '#b99480';
const GRANITE_STEP = '#d2b4a4';
const GLASS = '#1c2a33';
const MULLION = '#4c4138'; // the bronze and steel frames

type V3 = THREE.Vector3;
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Centre of the 75.2 m sphere through three points, on the building's side of them (`out` points away from it). */
export function sphereCentre(a: V3, b: V3, c: V3, out: V3, r = SPHERE_R): V3 {
  const ab = b.clone().sub(a), ac = c.clone().sub(a);
  const n = ab.clone().cross(ac);
  const cc = n.clone().cross(ab).multiplyScalar(ac.lengthSq())
    .add(ac.clone().cross(n).multiplyScalar(ab.lengthSq())).divideScalar(2 * n.lengthSq());
  const d = Math.sqrt(r * r - cc.lengthSq());
  n.normalize();
  if (n.dot(out) < 0) n.negate();
  return cc.add(a).addScaledVector(n, -d);
}

/** Point t of the way along the great-circle arc from a to b about c. */
function slerp(c: V3, a: V3, b: V3, t: number): V3 {
  const p = a.clone().sub(c), q = b.clone().sub(c);
  const w = p.angleTo(q);
  if (w < 1e-6) return a.clone();
  return p.multiplyScalar(Math.sin((1 - t) * w) / Math.sin(w)).addScaledVector(q, Math.sin(t * w) / Math.sin(w)).add(c);
}

/** One right-hand half of a main shell: its ribs from the springing point to the ridge. */
export class HalfShell {
  readonly foot: V3; readonly tip: V3; readonly back: V3; readonly centre: V3;
  private a0: number; private a1: number; private ridgeR: number;
  constructor(readonly d: Shell, footY: number) {
    this.foot = v3(d.w, footY, d.s);
    this.tip = v3(0, d.tipY, d.tipS);
    this.back = v3(0, d.backY, d.backS);
    this.centre = sphereCentre(this.foot, this.tip, this.back, v3(1, 0.3, 0));
    this.ridgeR = Math.sqrt(SPHERE_R ** 2 - this.centre.x ** 2);
    const ang = (p: V3) => Math.atan2(p.y - this.centre.y, p.z - this.centre.z);
    this.a0 = ang(this.tip); this.a1 = ang(this.back);
  }
  /** The ridge, t = 0 at the tip to 1 at the back: an arc in the plane x = 0. */
  ridge(t: number): V3 {
    const a = this.a0 + (this.a1 - this.a0) * t;
    return v3(0, this.centre.y + this.ridgeR * Math.sin(a), this.centre.z + this.ridgeR * Math.cos(a));
  }
  get ridgeLength(): number { return Math.abs(this.a1 - this.a0) * this.ridgeR; }
  /** A point on the shell: rib t, u of the way up it. */
  at(t: number, u: number): V3 { return slerp(this.centre, this.foot, this.ridge(t), u); }
}

/** An indexed grid of points, i across and j up. */
function grid(ni: number, nj: number, p: (i: number, j: number) => V3): THREE.BufferGeometry {
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= ni; i++) for (let j = 0; j <= nj; j++) { const q = p(i, j); pos.push(q.x, q.y, q.z); }
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) {
    const a = i * (nj + 1) + j, b = a + nj + 1;
    idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Where a rib's columns fall across its width: a narrow groove on each side of a flat lid. */
const RIB_COLS = [0, 0.1, 0.5, 0.9];
const GROOVE = 0.16;

/**
 * A ribbed skin. `surf(t, u)` is the smooth surface and `centre(t, u)` a point
 * inside it; the ribs run up u, their joints sunk by GROOVE. The tile rows bend
 * to a shallow chevron at each rib's middle, as the real tile lids do.
 */
function ribbed(kit: Kit, m: THREE.Matrix4, ribs: number, rows: number, surf: (t: number, u: number) => V3, inward: (p: V3) => V3): void {
  const nc = RIB_COLS.length, ni = ribs * nc;
  const g = grid(ni, rows, (i, j) => {
    const c = i % nc, t = i === ni ? 1 : (Math.floor(i / nc) + RIB_COLS[c]) / ribs;
    const mid = 1 - Math.abs(2 * (i === ni ? 0 : RIB_COLS[c]) - 1);
    const u = j === 0 || j === rows ? j / rows : (j - 0.45 * mid) / rows;
    const p = surf(t, u);
    if (c === 0 && i > 0 && i < ni) p.addScaledVector(inward(p), GROOVE * Math.min(1, u * 4));
    return p;
  });
  const tone = (tri: number) => {
    const quad = tri >> 1, c = Math.floor(quad / rows) % nc, row = quad % rows;
    if (c === 0 || c === nc - 1) return 0;
    return 1 - 0.035 * (row % 2) - 0.03 * rnd(quad, 11);
  };
  const joint = new THREE.Color(TILE_JOINT).r / new THREE.Color(TILE).r;
  kit.add(g, TILE, 'marble', m, (tri) => tone(tri) || joint);
}

/** A curved band between two edges (a shell's thickness, a wall). */
function strip(kit: Kit, m: THREE.Matrix4, a: V3[], b: V3[], color: string, finish: 'matte' | 'metal' | 'marble' = 'matte'): void {
  kit.add(grid(a.length - 1, 1, (i, j) => (j ? b[i] : a[i]).clone()), color, finish, m);
}

/**
 * Glazing between two edges: panes of dark glass, with proud bronze mullions
 * at every post and a transom at each level.
 */
function glazing(kit: Kit, m: THREE.Matrix4, lo: V3[], hi: V3[], levels: number, out: V3): void {
  const n = lo.length - 1;
  const p = (i: number, k: number) => lo[i].clone().lerp(hi[i], k);
  kit.add(grid(n, levels, (i, j) => p(i, j / levels)), GLASS, 'metal', m, (t) => 0.8 + 0.5 * rnd(t >> 1, 21));
  const bar = (a: V3, b: V3, w: number) => {
    const len = a.distanceTo(b);
    if (len < 0.3) return;
    const g = new THREE.BoxGeometry(w, w * 1.6, len);
    const q = new THREE.Matrix4().lookAt(b, a, out);
    q.setPosition(a.clone().add(b).multiplyScalar(0.5));
    kit.add(g, MULLION, 'metal', m.clone().multiply(q));
  };
  for (let i = 0; i <= n; i++) bar(p(i, 0), p(i, 1), 0.22);
  for (let j = 1; j < levels; j++) for (let i = 0; i < n; i++) bar(p(i, j / levels), p(i + 1, j / levels), 0.14);
}

/** Resample a polyline to n equal steps. */
function resample(pts: readonly Pt[], n: number): Pt[] {
  const d = [0];
  for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = d[d.length - 1];
  return Array.from({ length: n + 1 }, (_, k) => {
    const t = (k / n) * L;
    let i = 1;
    while (i < pts.length - 1 && d[i] < t) i++;
    const f = (t - d[i - 1]) / (d[i] - d[i - 1]);
    return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f] as Pt;
  });
}

const THICK = 1.3; // the shells' ribs and tile lids together (judged)

function buildHall(kit: Kit, h: Hall): void {
  const base = new THREE.Matrix4().makeRotationY((-h.bearing * Math.PI) / 180);
  base.setPosition(h.origin[0], 0, h.origin[1]);
  const footY = h.deck + 1.1;
  const halves = h.shells.map((d) => new HalfShell(d, footY));
  const last = halves.length - 1;

  for (const side of [1, -1]) {
    const m = base.clone().multiply(new THREE.Matrix4().makeScale(side, 1, 1));
    halves.forEach((hs, k) => {
      const ribs = Math.max(4, Math.round(hs.ridgeLength / 3.65)); // Utzon's ribs: 3.65 m at the widest
      const rows = Math.max(8, Math.round(hs.foot.distanceTo(hs.tip) / 3.2));
      const inward = (p: V3) => hs.centre.clone().sub(p).normalize();
      const inner = (t: number, u: number) => { const p = hs.at(t, u); p.addScaledVector(inward(p), THICK * Math.min(1, 0.25 + u * 3)); p.x = Math.max(0, p.x); return p; };
      ribbed(kit, m, ribs, rows, (t, u) => hs.at(t, u), inward);
      // The underside: bare concrete ribs, alternately lit.
      kit.add(grid(ribs, rows, (i, j) => inner(i / ribs, j / rows)), CONCRETE, 'matte', m, (tri) => (Math.floor((tri >> 1) / rows) % 2 ? 0.72 : 0.6));
      // The mouth's edge, the full thickness of the shell.
      const N = 24;
      const edge = Array.from({ length: N + 1 }, (_, j) => hs.at(0, j / N));
      strip(kit, m, edge, edge.map((_, j) => inner(0, j / N)), TILE_JOINT, 'marble');
      // The concrete pedestal the ribs spring from.
      kit.put(new THREE.CylinderGeometry(0.9, 1.7, footY - h.deck + 0.9, 8), CONCRETE, 'matte',
        ...new THREE.Vector3(hs.foot.x, h.deck + (footY - h.deck + 0.9) / 2 - 0.05, hs.foot.z).applyMatrix4(m).toArray() as [number, number, number]);

      // The side shell to the next main shell, on a lower arch.
      if (k === last) return;
      const nx = halves[k + 1];
      const backToBack = k === last - 1;
      const R1 = (u: number) => hs.at(1, u);
      if (!backToBack) {
        const top = hs.back;
        const c2 = sphereCentre(hs.foot, nx.foot, top, v3(1, 0.3, 0));
        sideShell(kit, m, h.deck, R1, (u) => slerp(c2, nx.foot, top, u), 3);
      } else {
        const cr = v3(...([h.crease[0], h.crease[2], h.crease[1]] as [number, number, number]));
        const saddle = hs.back.clone().add(nx.back).multiplyScalar(0.5);
        const cc = sphereCentre(cr, saddle, hs.foot, v3(1, 0.6, 0));
        const C = (u: number) => slerp(cc, cr, saddle, u);
        const n = Math.max(2, Math.round(cr.distanceTo(hs.foot) / 5));
        sideShell(kit, m, h.deck, R1, C, n);
        sideShell(kit, m, h.deck, C, (u) => nx.at(1, u), n);
      }
    });
  }

  // Dark glass recessed inside every mouth.
  halves.forEach((hs, k) => {
    const south = k === last;
    const t = Math.min(0.3, 3.2 / hs.ridgeLength); // set back from the lip
    const rib = (y: number): V3 => { // the point of the recessed rib at height y, inside the shell's thickness
      let lo = 0, hi = 1;
      for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (hs.at(t, mid).y < y) lo = mid; else hi = mid; }
      const p = hs.at(t, lo);
      p.addScaledVector(hs.centre.clone().sub(p).normalize(), THICK * 0.8);
      p.x = Math.max(0, p.x);
      return p;
    };
    const topY = hs.at(t, 1).y - THICK * 0.6;
    const outer = k === 0 || south;
    // Inner mouths only show above the shell in front of them.
    const footH = outer ? h.deck + (topY - h.deck) * 0.42 : halves[k - 1].at(1, 0.5).y;
    const out = v3(0, 0.2, south ? 1 : -1);
    // The upper wall: upright, hung from the shell. One post every ~2.2 m.
    const wall = rib(footH);
    const n = 2 * Math.max(3, Math.round(wall.x / 2.2));
    const col = (i: number, y: number) => {
      // Column i's x is fixed; its top is where the shell comes down to it.
      const x = -wall.x + (2 * wall.x * i) / n;
      let lo = footH, hi = topY;
      for (let q = 0; q < 24; q++) { const mid = (lo + hi) / 2; if (rib(mid).x > Math.abs(x)) lo = mid; else hi = mid; }
      const p = rib(lo + (footH - lo) * (1 - y));
      return v3(x, footH + (lo - footH) * y, p.z);
    };
    const foot = Array.from({ length: n + 1 }, (_, i) => col(i, 0));
    glazing(kit, base, foot, foot.map((_, i) => col(i, 1)), Math.max(2, Math.round((topY - footH) / 4)), out);
    if (!outer) return;
    // The lower wall leans out over the foyer to its eave, then drops upright to the deck.
    let plan = resample(south ? [...h.glassS].reverse() : h.glassN, n);
    const eaveY = h.deck + Math.min(4.2, (footH - h.deck) * 0.45);
    const eave = plan.map(([x, s]) => v3(x, eaveY, s));
    glazing(kit, base, eave, foot, 3, out.clone().setY(0.8));
    plan = plan.map(([x, s]) => [x * 0.98, s + (south ? -0.5 : 0.5)] as Pt);
    glazing(kit, base, plan.map(([x, s]) => v3(x, h.deck, s)), eave, 1, out);
  });
}

/** A side shell between two edges that meet at the top, with dark glass set in the arch below it. */
function sideShell(kit: Kit, m: THREE.Matrix4, deck: number, a: (u: number) => V3, b: (u: number) => V3, ribs: number): void {
  const surf = (t: number, u: number): V3 => {
    const p = a(u), q = b(u);
    const chord = q.clone().sub(p), L = chord.length();
    if (L < 1e-3) return p;
    // An arc of the same 75.2 m radius between the edges; at the foot it rises as an arch.
    const outw = v3(1, 0.5, 0).addScaledVector(chord, -v3(1, 0.5, 0).dot(chord) / (L * L)).normalize();
    const rise = SPHERE_R - Math.sqrt(SPHERE_R ** 2 - (L / 2) ** 2);
    const lift = (1 - u) ** 3 * L * 0.16;
    const k = 4 * t * (1 - t);
    const out = p.lerp(q, t).addScaledVector(outw, rise * k);
    out.y += lift * k;
    return out;
  };
  const inDir = v3(-1, -0.4, 0).normalize();
  ribbed(kit, m, ribs, 12, surf, () => inDir);
  const N = ribs * 4;
  const lip = Array.from({ length: N + 1 }, (_, i) => surf(i / N, 0));
  const inn = lip.map((p) => p.clone().addScaledVector(inDir, 1));
  strip(kit, m, lip, inn, TILE_JOINT, 'marble');
  // (The mirrored half's glass is built mirrored too: DoubleSide keeps both lit.)
  const head = inn.map((p) => p.clone().setX(p.x - 0.3));
  glazing(kit, m, head.map((p) => v3(p.x, deck, p.z)), head, 1, v3(1, 0, 0));
}

// ------------------------------------------------------------------ podium

const area = (p: readonly Pt[]) => p.reduce((s, [x, z], i) => { const [X, Z] = p[(i + 1) % p.length]; return s + x * Z - X * z; }, 0) / 2;

/** Keep the part of a polygon where f(p) >= 0 (f linear). */
function clip(poly: readonly Pt[], f: (p: Pt) => number): Pt[] {
  const out: Pt[] = [];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length], a = f(p), b = f(q);
    if (a >= 0) out.push(p);
    if ((a >= 0) !== (b >= 0)) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  });
  return out;
}

/** The podium's own frame: e east along the Monumental Steps, s south across them. */
const STEP_DIR = Math.atan2(STEPS_TOP[1][1] - STEPS_TOP[0][1], STEPS_TOP[1][0] - STEPS_TOP[0][0]);
const CE = Math.cos(STEP_DIR), SE = Math.sin(STEP_DIR);
const toE = ([x, z]: Pt) => x * CE + z * SE;
const toS = ([x, z]: Pt) => -x * SE + z * CE;

/** A deck paved in granite slabs: the polygon cut on a 3 m grid, each slab its own tone. */
function pave(kit: Kit, poly: readonly Pt[], y: number, seed: number): void {
  const S = 3;
  const es = poly.map(toE), ss = poly.map(toS);
  const pos: number[] = [], slab: number[] = [];
  for (let e = Math.floor(Math.min(...es) / S) * S; e < Math.max(...es); e += S) {
    const col = clip(clip(poly, (p) => toE(p) - e), (p) => e + S - toE(p));
    if (col.length < 3) continue;
    for (let s = Math.floor(Math.min(...ss) / S) * S; s < Math.max(...ss); s += S) {
      const c = clip(clip(col, (p) => toS(p) - s), (p) => s + S - toS(p));
      if (c.length < 3 || Math.abs(area(c)) < 0.02) continue;
      const id = Math.round(e / S) * 101 + Math.round(s / S);
      for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(c.map(([x, z]) => new THREE.Vector2(x, z)), [])) {
        for (const k of [a, d, b]) pos.push(c[k][0], y, c[k][1]);
        slab.push(id);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  kit.add(g, GRANITE, 'matte', undefined, (t) => 0.88 + 0.22 * rnd(slab[t], seed));
}

/** Walls of precast granite panels round a polygon, 2.4 m wide, in courses. */
function panelWall(kit: Kit, poly: readonly Pt[], y0: number, y1: number, courses: number, seed: number, skip?: (p: Pt) => boolean): void {
  const sign = area(poly) > 0 ? 1 : -1;
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length];
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (L < 0.05 || skip?.([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2])) return;
    const n = Math.max(1, Math.round(L / 2.4));
    const nx = (sign * (q[1] - p[1])) / L, nz = (-sign * (q[0] - p[0])) / L;
    const g = grid(n, courses, (a, b) => v3(p[0] + ((q[0] - p[0]) * a) / n, y0 + ((y1 - y0) * b) / courses, p[1] + ((q[1] - p[1]) * a) / n));
    const nrm = g.attributes.normal;
    for (let k = 0; k < nrm.count; k++) nrm.setXYZ(k, nx, 0, nz);
    kit.add(g, GRANITE_WALL, 'matte', undefined, (t) => 0.88 + 0.22 * rnd((t >> 1) + i * 37, seed));
  });
}

/** A straight flight between e0 and e1, from (s0, y0) down to (s1, y1). */
function flight(kit: Kit, e0: number, e1: number, s0: number, s1: number, y0: number, y1: number, n: number, foot: number): void {
  const m = new THREE.Matrix4().makeRotationY(-STEP_DIR);
  for (let i = 0; i < n; i++) {
    const top = y0 - ((y0 - y1) * (i + 1)) / (n + 1);
    const sa = s0 + ((s1 - s0) * i) / n, sb = s0 + ((s1 - s0) * (i + 1)) / n;
    const g = new THREE.BoxGeometry(e1 - e0, top - foot, sb - sa + 0.02);
    g.translate((e0 + e1) / 2, (top + foot) / 2, (sa + sb) / 2);
    // Treads light, risers in their own shade: the steps read in any light.
    kit.add(g, GRANITE_STEP, 'matte', m, (t) => (t >> 1 === 2 ? 1.02 + 0.06 * rnd(i, 5) : 0.76));
  }
}

function buildPodium(kit: Kit): void {
  // The upper deck carries the two halls; it ends at a cross flight, and in the
  // west stops short of the restaurant, which stands on the lower deck.
  const EW = -19.5, SN = 60, SS = 75, SF = 82;
  const upperOf = (poly: readonly Pt[]): Pt[][] => [
    clip(poly, (p) => SN - toS(p)),
    clip(clip(clip(poly, (p) => toS(p) - SN), (p) => SS - toS(p)), (p) => toE(p) - EW),
  ];
  const lower = clip(PODIUM, (p) => toS(p) - SN);
  panelWall(kit, PODIUM, 0, DECK_LOWER, 3, 3);
  pave(kit, lower, DECK_LOWER, 9);
  // Harbour front: under each foyer the podium steps up in broad granite tiers,
  // inside the mapped outline.
  const TIERS = 6, SET = 0.55;
  for (let k = 0; k < TIERS; k++) {
    const ring = tierRing((k + 1) * SET);
    const y0 = DECK_LOWER + ((DECK_UPPER - DECK_LOWER) * k) / TIERS, y1 = DECK_LOWER + ((DECK_UPPER - DECK_LOWER) * (k + 1)) / TIERS;
    const parts = upperOf(ring);
    const cut = (p: Pt) => Math.abs(toS(p) - SN) < 0.05;
    // The cut line at SN is open deck east of the restaurant and a wall behind it.
    const west = parts[0].filter((p) => Math.abs(toS(p) - SN) < 0.05).sort((a, b) => toE(a) - toE(b))[0];
    const f = EW - toE(west);
    panelWall(kit, [west, [west[0] + CE * f, west[1] + SE * f]], y0, y1, 1, 41 + k);
    parts.forEach((poly, i) => {
      if (poly.length < 3) return;
      panelWall(kit, poly, y0, y1, 1, 13 + k, cut);
      if (k === TIERS - 1) pave(kit, poly, y1, 17 + i);
    });
    // The tread of each tier: a ring as wide as the set-back.
    const prev = tierRing(k * SET);
    const tread: number[] = [];
    prev.forEach((p, i) => {
      const j = (i + 1) % prev.length;
      if (toS(p) > SN || toS(prev[j]) > SN) return;
      const [a, b, c, d] = [p, prev[j], ring[j], ring[i]];
      if (Math.hypot(a[0] - d[0], a[1] - d[1]) + Math.hypot(b[0] - c[0], b[1] - c[1]) < 0.02) return;
      for (const q of [a, c, b, a, d, c]) tread.push(q[0], y0, q[1]);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(tread, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(tread.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    kit.add(g, GRANITE_STEP, 'matte');
  }
  // The cross flight between the decks, and the Monumental Steps to the forecourt.
  const eMax = Math.max(...clip(clip(PODIUM, (p) => toS(p) - SS), (p) => SF - toS(p)).map(toE)) - 1.2;
  flight(kit, EW, eMax, SS, SF, DECK_UPPER, DECK_LOWER, 12, DECK_LOWER);
  const [w, e] = STEPS_TOP;
  flight(kit, toE(w), toE(e), toS(w), toS(w) + STEPS_RUN, DECK_LOWER, 0, STEPS_N, 0);
  // Low granite parapets along the decks' seaward sides.
  for (const [a, b] of [[0, 2], [7, 11], [43, 45]] as const) {
    for (let i = a; i < b; i++) {
      const p = PODIUM[i], q = PODIUM[(i + 1) % PODIUM.length];
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      kit.box(L, 1, 0.45, (p[0] + q[0]) / 2, DECK_LOWER + 0.5, (p[1] + q[1]) / 2, GRANITE_WALL, 'matte', -Math.atan2(q[1] - p[1], q[0] - p[0]));
    }
  }
}
/** The podium's outline with its two harbour fronts (the arcs under the north foyers) drawn in by d metres. */
function tierRing(d: number): Pt[] {
  const front = (i: number) => (i >= 14 && i <= 20) || (i >= 29 && i <= 35);
  return PODIUM.map((p, i) => {
    if (!front(i)) return p;
    const a = PODIUM[i - 1], b = PODIUM[i + 1];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    // Inward = south of the arc.
    let nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L;
    if (nz < 0) { nx = -nx; nz = -nz; }
    return [p[0] + nx * d, p[1] + nz * d] as Pt;
  });
}

/** Build the Opera House into `group`; returns the ground colour for the viewer. */
export function buildOperaHouse(group: THREE.Group): string {
  const root = new THREE.Group();
  root.name = 'opera-house-site';
  root.scale.setScalar(ARCH_U);
  group.add(root);
  const kit = new Kit();
  buildPodium(kit);
  for (const h of HALLS) buildHall(kit, h);
  kit.flush(root, {
    matte: { side: THREE.DoubleSide },
    marble: { side: THREE.DoubleSide, roughness: 0.38 },
    metal: { side: THREE.DoubleSide, roughness: 0.22, metalness: 0.35 },
  });
  group.userData.selfRuined = true; // it stands today: no ruin
  return '#5b7f8c';
}
