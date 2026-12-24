/**
 * siteCompletion.ts: what a traced survey leaves open, closed from mapped data.
 *
 * The Tower of London survey traces the inner curtain in five runs that stop
 * short of each other: no wall at all between the Lanthorne and Salt Towers,
 * open corners at the Bell and Devereux Towers, plain drums for some towers and
 * none for the rest, and no way through at the Bloody Tower. This adds the
 * missing pieces from the OpenStreetMap plan already in the repo
 * (src/data/tower-of-london-plan.json, ODbL, way ids below) and leaves every
 * TRACED wall exactly where, and as high and thick as, it was traced.
 *
 * ONE DATE. A bake obeys one timeline gate (1272 here), so only towers built by
 * then are drawn. The Beauchamp Tower (1281) and Edward I's outer curtain are
 * later, so the traced west wall runs on unbroken where the Beauchamp now is.
 *
 * JUDGED, NOT MAPPED: the arch through the Bloody Tower, the batter, string
 * courses, arrow loops and parapets. Tower heights are the plan's own, many of
 * which are its 14 m default.
 */
import * as THREE from 'three';
import PLAN from '../data/tower-of-london-plan.json';
import { Kit, rnd } from '../components/wonderKit';
import { offsetM, type SitePlan } from './sitePlan';

export interface Pt { x: number; z: number }
/** A passage cut through whatever wall it crosses; (x, z) is its middle. */
export interface Gateway extends Pt { widthM: number; crownM: number }
export interface CompletionTower {
  name: string;
  ring: Pt[];
  heightM: number;
  /** A four-sided gate tower: the passage runs from edge `edge` to the one opposite. */
  gate?: { edge: number; widthM: number; crownM: number };
}
export interface SiteCompletion {
  towers: CompletionTower[];
  returns: Array<{ name: string; pts: Pt[]; heightM: number; thicknessM: number }>;
  gateways: Gateway[];
  /** Plan indices of the traced round towers these footprints stand in for. */
  replaces: number[];
}

export const TOWER_OF_LONDON_KEY = 'siteplan:tower-of-london@51.508,-0.076';

/** The inner curtain's towers standing in 1272, by OSM way id. */
const TOWERS: Array<[id: number, name: string]> = [
  [933043544, 'Bell Tower'],
  [933043557, 'Bell Tower range'],
  [933937202, 'Bloody Tower'],
  [369135029, 'Wakefield Tower'],
  [933937201, 'Lanthorne Tower'],
  [933937200, 'Lanthorne Tower turret'],
  [933937198, 'Salt Tower'],
  [933937199, 'Salt Tower turret'],
  [369139028, 'Broad Arrow Tower'],
  [369139029, 'Constable Tower'],
  [933300389, 'Martin Tower'],
  [369142725, 'Brick Tower'],
  [933300394, 'Bowyer Tower'],
  [369143087, 'Flint Tower'],
  [933300391, 'Devereux Tower'],
];
const GATE_W = 3.6;
const GATE_CROWN = 4.9;

/** Shortest distance from p to the segment a-b, and the point there. */
function nearest(p: Pt, a: Pt, b: Pt): { d: number; at: Pt } {
  const dx = b.x - a.x, dz = b.z - a.z;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
  const at = { x: a.x + dx * t, z: a.z + dz * t };
  return { d: Math.hypot(p.x - at.x, p.z - at.z), at };
}

/** Where the line p-q crosses the line a-b. */
function cross(p: Pt, q: Pt, a: Pt, b: Pt): Pt {
  const r = { x: q.x - p.x, z: q.z - p.z }, s = { x: b.x - a.x, z: b.z - a.z };
  const t = ((a.x - p.x) * s.z - (a.z - p.z) * s.x) / (r.x * s.z - r.z * s.x);
  return { x: p.x + r.x * t, z: p.z + r.z * t };
}

export function centre(r: Pt[]): Pt {
  return { x: r.reduce((s, p) => s + p.x, 0) / r.length, z: r.reduce((s, p) => s + p.z, 0) / r.length };
}

export function siteCompletionFor(key: string, plan: SitePlan): SiteCompletion | null {
  if (key !== TOWER_OF_LONDON_KEY) return null;
  const o: [number, number] = [plan.origin.lat, plan.origin.lon];
  const shift = offsetM(o, PLAN.origin as [number, number]);
  const local = ([e, n]: number[]): Pt => ({ x: e + shift.eastM, z: -(n + shift.northM) });
  const towers = TOWERS.map(([id, name]): CompletionTower => {
    const p = PLAN.parts.find((q) => q.id === id);
    if (!p) throw new Error(`the Tower plan has no way ${id} (${name})`);
    const ring = p.r.map(local);
    return { name, ring, heightM: p.h, ...(name === 'Bloody Tower' ? { gate: { edge: 1, widthM: GATE_W, crownM: GATE_CROWN } } : {}) };
  });
  const ringOf = (name: string) => towers.find((t) => t.name === name)!.ring;

  const runs = plan.parts
    .filter((p) => p.type === 'wall' && (p.verts?.length ?? 0) >= 2)
    .map((p) => p.verts!.map(([la, lo]) => { const m = offsetM(o, [la, lo]); return { x: m.eastM, z: -m.northM }; }));
  const ends = runs.flatMap((r) => [r[0], r[r.length - 1]]);
  const endNear = (c: Pt, ok: (e: Pt) => boolean): Pt =>
    ends.filter(ok).reduce((a, b) => (Math.hypot(a.x - c.x, a.z - c.z) <= Math.hypot(b.x - c.x, b.z - c.z) ? a : b));

  // The gateway: carry the Bloody Tower's passage on through the traced wall it stands behind.
  const g = ringOf('Bloody Tower');
  const mid = (a: Pt, b: Pt): Pt => ({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 });
  const outer = mid(g[1], g[2]), inner = mid(g[3], g[0]);
  const gateways: Gateway[] = [];
  for (const r of runs) for (let i = 0; i < r.length - 1; i++) {
    if (nearest(outer, r[i], r[i + 1]).d < 6) gateways.push({ ...cross(inner, outer, r[i], r[i + 1]), widthM: GATE_W, crownM: GATE_CROWN });
  }

  const bell = centre(ringOf('Bell Tower')), dev = centre(ringOf('Devereux Tower'));
  // The south wall's west end lies south-east of the Bell Tower; the north wall's west end, due east of the Devereux.
  const south = endNear(bell, (e) => e.z > bell.z);
  const north = endNear(dev, (e) => e.x > dev.x && e.z < dev.z + 2);
  return {
    towers,
    gateways,
    returns: [
      // OSM way 369135035, along its middle: the run the survey has no wall for.
      { name: 'Lanthorne to Salt', pts: [[9, -79.2], [29.7, -76.8], [57, -73.9]].map(local), heightM: 8, thicknessM: 3 },
      { name: 'south wall to the Bell Tower', pts: [south, bell], heightM: 8, thicknessM: 3 },
      { name: 'north wall to the Devereux Tower', pts: [north, dev], heightM: 8, thicknessM: 3 },
    ],
    replaces: plan.parts.flatMap((p, i) => {
      if (p.type !== 'cylinder' || p.lat == null || p.lon == null) return [];
      const m = offsetM(o, [p.lat, p.lon]);
      const c = { x: m.eastM, z: -m.northM };
      return towers.some((t) => Math.hypot(centre(t.ring).x - c.x, centre(t.ring).z - c.z) < 14) ? [i] : [];
    }),
  };
}

const STONE = '#b8b0a0', DRESS = '#cdc5b4', LEAD = '#6d7276', DARK = '#23211e';

/** A ring pushed out from its middle by `out` metres. */
function swell(r: Pt[], out: number): Pt[] {
  const c = centre(r);
  return r.map((p) => {
    const d = Math.hypot(p.x - c.x, p.z - c.z) || 1;
    return { x: p.x + ((p.x - c.x) / d) * out, z: p.z + ((p.z - c.z) / d) * out };
  });
}

/** The ring extruded from y0 to y1 (courses drawn as `segs` bands). */
function prism(r: Pt[], y0: number, y1: number, segs = 1): THREE.BufferGeometry {
  const s = new THREE.Shape(r.map((p) => new THREE.Vector2(p.x, -p.z)));
  const g = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false, steps: segs });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y0, 0);
  return g;
}

/** Is p inside the ring? */
export function inside(r: Pt[], p: Pt): boolean {
  let hit = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    if ((r[i].z > p.z) !== (r[j].z > p.z) && p.x < ((r[j].x - r[i].x) * (p.z - r[i].z)) / (r[j].z - r[i].z) + r[i].x) hit = !hit;
  }
  return hit;
}

interface DressedRun { color: string; geos: THREE.BufferGeometry[]; part: { heightM?: number; thicknessM?: number } | null; pts: Pt[] }

/**
 * Write the whole site as ONE piece in vertex colours. The kit keeps everything
 * above y = 0, so it is written `sink` metres up and the mesh lowered again:
 * the ground datum, and every surveyed height, is unchanged.
 */
export function dressCompletion(group: THREE.Group, c: SiteCompletion, runs: DressedRun[], sink: number): void {
  const kit = new Kit();
  const up = new THREE.Matrix4().makeTranslation(0, sink, 0);
  /** `band`: shade whole courses of this height (it must match the mesh's own bands, or triangles split). */
  const add = (g: THREE.BufferGeometry, color: string, seed = 0, band = 0) =>
    kit.add(g, color, 'matte', up, band ? (_t, p) => 0.95 + rnd(Math.floor(p.y / band) + seed * 13, 3) * 0.1 : undefined);
  const boxAt = (w: number, h: number, d: number, x: number, y: number, z: number, ry: number, color: string) => {
    const g = new THREE.BoxGeometry(w, h, d);
    g.rotateY(ry);
    g.translate(x, y, z);
    add(g, color);
  };
  const inTower = (p: Pt) => c.towers.some((t) => inside(t.ring, p));

  // ---- the walls, with arrow loops and a coping line along both faces
  runs.forEach((r) => {
    for (const g of r.geos) { add(g, r.color); g.dispose(); }
    const h = r.part?.heightM ?? 8, t = r.part?.thicknessM ?? 3;
    for (let i = 0; i < r.pts.length - 1; i++) {
      const a = r.pts[i], b = r.pts[i + 1];
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      const ux = (b.x - a.x) / len, uz = (b.z - a.z) / len;
      const n = Math.floor(len / 7);
      for (let j = 0; j < n; j++) {
        const s = ((j + 0.5) / n) * len;
        for (const f of [-1, 1]) {
          const p = { x: a.x + ux * s - uz * f * (t / 2), z: a.z + uz * s + ux * f * (t / 2) };
          if (inTower(p) || c.gateways.some((g) => Math.hypot(g.x - p.x, g.z - p.z) < 4)) continue;
          loop(p, -Math.atan2(uz, ux), h * 0.42);
        }
      }
    }
  });
  function loop(p: Pt, ry: number, y: number): void {
    boxAt(0.62, 1.95, 0.05, p.x, y, p.z, ry, DRESS);
    boxAt(0.16, 1.6, 0.09, p.x, y, p.z, ry, DARK);
    boxAt(0.5, 0.16, 0.09, p.x, y + 0.15, p.z, ry, DARK);
  }

  // ---- the towers
  c.towers.forEach((t, k) => {
    const h = t.heightM, par = 1.7, body = h - par;
    const r = t.ring;
    if (t.gate) {
      gateTower(t, t.gate, body);
    } else {
      const bands = Math.round((body + sink) / 0.9);
      add(prism(r, -sink, body, bands), STONE, 30 + k, (body + sink) / bands);
      // A battered foot in three steps, then a dressed course.
      [[0.45, 0.7], [0.3, 1.3], [0.15, 1.9]].forEach(([o, y]) => add(prism(swell(r, o), -sink, y), STONE));
    }
    if (!t.gate) add(prism(swell(r, 0.12), body * 0.55, body * 0.55 + 0.28), DRESS);
    add(prism(swell(r, 0.2), body - 0.3, body + 0.02), DRESS);
    add(prism(swell(r, -0.7), body, body + 0.12), LEAD);
    // The parapet: a low wall all round, then merlons evenly round the ring.
    const per = r.map((p, i) => Math.hypot(r[(i + 1) % r.length].x - p.x, r[(i + 1) % r.length].z - p.z));
    const mid = centre(r);
    const inward = (a: Pt, b: Pt): Pt => {
      const L = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      const nx = -(b.z - a.z) / L, nz = (b.x - a.x) / L;
      const m = { x: (a.x + b.x) / 2 + nx * 0.05, z: (a.z + b.z) / 2 + nz * 0.05 };
      return inside(r, m) || (L < 0.1 && (mid.x - m.x) * nx + (mid.z - m.z) * nz > 0) ? { x: nx, z: nz } : { x: -nx, z: -nz };
    };
    r.forEach((a, i) => {
      const b = r[(i + 1) % r.length], L = per[i];
      const n = inward(a, b);
      boxAt(L + 0.12, 0.75, 0.55, (a.x + b.x) / 2 + n.x * 0.27, body + 0.375, (a.z + b.z) / 2 + n.z * 0.27, -Math.atan2(b.z - a.z, b.x - a.x), STONE);
    });
    const total = per.reduce((s, v) => s + v, 0);
    const teeth = Math.round(total / 1.9);
    const along = (d: number): { p: Pt; ry: number; n: Pt } => {
      let i = 0;
      while (i < r.length - 1 && d > per[i]) d -= per[i++];
      const a = r[i], b = r[(i + 1) % r.length], f = Math.min(1, d / (per[i] || 1));
      return { p: { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f }, ry: -Math.atan2(b.z - a.z, b.x - a.x), n: inward(a, b) };
    };
    for (let i = 0; i < teeth; i++) {
      const { p, ry, n } = along(((i + 0.5) / teeth) * total);
      boxAt(1.05, par - 0.75, 0.55, p.x + n.x * 0.27, body + 0.75 + (par - 0.75) / 2, p.z + n.z * 0.27, ry, STONE);
      boxAt(1.13, 0.1, 0.63, p.x + n.x * 0.27, h - 0.05, p.z + n.z * 0.27, ry, DRESS);
    }
    const slots = t.name.endsWith('turret') ? 0 : Math.round(total / 5.5);
    for (const [row, y] of [[0, body * 0.32], [0.5, body * 0.78]] as const) {
      for (let i = 0; i < slots; i++) {
        const { p, ry } = along(((i + 0.25 + row) / slots) * total);
        if (t.gate && y < t.gate.crownM + 1.5) continue;
        if (c.towers.some((o) => o !== t && o.heightM > y && inside(o.ring, p))) continue;
        loop(p, ry, y);
      }
    }
  });

  /** The Bloody Tower: its mapped outline with an arch right through it. */
  function gateTower(t: CompletionTower, g: NonNullable<CompletionTower['gate']>, body: number): void {
    const r = t.ring;
    const a = r[g.edge], b = r[(g.edge + 1) % 4], d = r[(g.edge + 3) % 4], e = r[(g.edge + 2) % 4];
    const w = Math.hypot(b.x - a.x, b.z - a.z);
    const from = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, to = { x: (d.x + e.x) / 2, z: (d.z + e.z) / 2 };
    const depth = Math.hypot(to.x - from.x, to.z - from.z);
    const ry = -Math.atan2(b.z - a.z, b.x - a.x);
    const c0 = { x: (from.x + to.x) / 2, z: (from.z + to.z) / 2 };
    const arch = (width: number, crown: number, y0: number, y1: number, across: number, thick: number, at: Pt, color: string) => {
      const s = new THREE.Shape();
      s.moveTo(-across / 2, y0); s.lineTo(across / 2, y0); s.lineTo(across / 2, y1); s.lineTo(-across / 2, y1); s.closePath();
      const p = new THREE.Path(), q = width / 2;
      p.moveTo(-q, Math.max(0, y0 + 0.001)); p.lineTo(q, Math.max(0, y0 + 0.001)); p.lineTo(q, crown - q);
      p.absarc(0, crown - q, q, 0, Math.PI, false); p.closePath();
      s.holes.push(p);
      const geo = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false, curveSegments: 10, steps: 1 });
      geo.translate(0, 0, -thick / 2);
      geo.rotateY(ry);
      geo.translate(at.x, 0, at.z);
      add(geo, color);
    };
    arch(g.widthM, g.crownM, -sink, body, w, depth, c0, STONE);
    for (const m of [from, to]) { // dressed surrounds, proud of both faces
      const out = m === from ? -1 : 1;
      const ux = (to.x - from.x) / depth, uz = (to.z - from.z) / depth;
      arch(g.widthM - 0.1, g.crownM - 0.05, -0.2, g.crownM + 0.55, g.widthM + 1.2, 0.3, { x: m.x + ux * out * 0.05, z: m.z + uz * out * 0.05 }, DRESS);
    }
    // The portcullis, drawn half up behind the outer arch.
    const px = from.x + (to.x - from.x) * 0.12, pz = from.z + (to.z - from.z) * 0.12;
    const vx = Math.cos(ry), vz = -Math.sin(ry);
    for (let i = -3; i <= 3; i++) boxAt(0.1, 1.9, 0.1, px + vx * i * 0.5, 3.75, pz + vz * i * 0.5, ry, DARK);
    for (const y of [3.1, 3.7]) boxAt(g.widthM, 0.1, 0.12, px, y, pz, ry, DARK);
  }

  const root = new THREE.Group();
  kit.flush(root);
  for (const m of root.children as THREE.Mesh[]) m.geometry.translate(0, -sink, 0);
  group.add(...root.children);
}
