import * as THREE from 'three';
import { Kit, rnd } from './wonderKit';
import { GRID, HEIGHTS_DM, BASE_M } from '../data/haddonGround';
import {
  COURTS, GARDEN, GARDEN_WALLS, POND, RANGES, RETAINING, SITE, TERRACE, TERRACE_M,
  type Face, type Pt, type RangeKey,
} from '../data/haddonPlan';
import { HADDON_FIT_WIDTH_M } from '../lib/haddonFit';

/**
 * Haddon Hall, near Bakewell (Derbyshire): a medieval and Tudor manor house on
 * a limestone slope above the River Wye, through its history. A
 * REPRESENTATION, in true metres. It is a HALL, not a castle: two courtyards
 * ringed by low embattled ranges, the great hall between them, two towers.
 *
 * SOURCES (read 11 Dec 2026). Historic England's and the hall's own pages
 * could not be opened from the build machine (not on its network), so:
 *  - Wikipedia, "Haddon Hall": William Peverel held the manor in 1087 (the
 *    Domesday survey); "never a castle", but walled after a licence of 1194
 *    (the article's date; its source lists licences from 1199); forfeited to
 *    the Crown in 1153, then held by the Avenells, tenants of the Peverils;
 *    Sir Richard de Vernon gained it in 1170 by marrying Alice Avenell; the
 *    Vernons built most of the hall, "except for the Peveril Tower and part of
 *    the Chapel of St Nicholas, which preceded them, and the Long Gallery,
 *    which was built in the 16th century"; "the banqueting hall (with
 *    minstrels' gallery), kitchens and parlour date from 1370, and St Nicholas
 *    Chapel was completed in 1427"; Dorothy Vernon married John Manners in
 *    1563 and it passed to the Manners family (later Dukes of Rutland), who
 *    lived elsewhere from the 1700s, so it "lay almost in its unaltered 16th-
 *    century condition"; from the 1920s the 9th Duke restored it (architect
 *    Harold Brakspear). Layout: "two courtyards; the upper (north-east)
 *    courtyard contains the Peverel or Eagle Tower and the Long Gallery, the
 *    lower (south-west) courtyard houses the chapel, while the Great Hall lies
 *    between the two".
 *  - Wikipedia, "Listed buildings in Nether Haddon" (citing Historic England
 *    1334982, Grade I, and Pevsner's Derbyshire, 2016): "A fortified manor
 *    house ... 14th century ... later extended, particularly in the 15th
 *    century", limestone and gritstone, "embattled parapets ... and lead
 *    roofs", "mainly in two storeys, with a four-storey northwest gate tower,
 *    and a three-storey Peveril Tower and north-east lodgings", "a double-
 *    courtyard plan"; the terraces (Historic England 1158083, Grade II*):
 *    "four levels of terraces" to the south-east, "the wall of the top
 *    terrace, dating from the early 17th century, has a balustrade ... large
 *    ball finials".
 *  - Historic England's list entry 1334982, as QUOTED in web search results
 *    (not read on its own page): the north front's "late C15 entrance tower
 *    to west", with "a polygonal staircase turret corbelled out at first floor
 *    level" on its west side; "double transomed windows to Long Gallery at
 *    first floor level".
 *  - The long gallery's date: the sources disagree (16th century in most;
 *    17th in the Derbyshire HER, as quoted in search results; RIBApix dates a
 *    view of it to 1597). "About 1600" is used, hedged.
 *  - J. A. Gotch, "The Growth of the English House" (1909): the ground plan
 *    reproduced in Wikipedia's article, with a key of dates by wall. Which
 *    range is which (and what is oldest) is read by eye from it.
 *  - PLAN AND PLACE: OpenStreetMap's outline of the house (relation 3134597,
 *    with its two courtyards), its garden, retaining walls, garden walls and
 *    fountain pond, used AS PUBLISHED (read from the Overture Maps copy on
 *    Amazon S3, release 2026-11-18.0) by scripts/fetch-haddon-plan.py, which
 *    writes data/haddonPlan.ts. The house is 83 m by 49 m, its long north-west
 *    front on a bearing of 49 degrees.
 *  - GROUND: AWS Terrain Tiles (Terrarium, zoom 15), baked into
 *    data/haddonGround.ts by the same script. In the UK these tiles are built
 *    from the Environment Agency's LIDAR (Open Government Licence v3), with
 *    SRTM (U.S. Geological Survey) filling any gaps. The ground falls about
 *    8 m across the house, from the upper courtyard (north-east) to the chapel
 *    (south-west), and 17 m from the house to the Wye.
 *
 * CREDITS (shown to visitors in the info panel, lib/haddonNote.ts, and in
 * About, Data sources):
 *  - Plan: (c) OpenStreetMap contributors, Open Database Licence (ODbL),
 *    https://www.openstreetmap.org/copyright
 *  - Ground: AWS Terrain Tiles (Mapzen / Tilezen). United Kingdom terrain data
 *    (c) Environment Agency copyright and/or database right 2015. All rights
 *    reserved (released under the Open Government Licence v3). SRTM terrain
 *    data courtesy of the U.S. Geological Survey.
 *  - NO AERIAL PHOTO IS A SOURCE OF THIS MODEL. Esri World Imagery was looked
 *    at only in development review renders, which are not shipped. Nothing
 *    here is traced, measured or moved from it.
 *
 * NOT SOURCED, so hedged (say so wherever this is shown):
 *  - Nothing is shown before about 1370: what stood here from the Domesday
 *    manor (1086-87) to then is not known, so the model starts there.
 *  - The c. 1370 stage is a reconstruction: the hall, kitchens and parlour of
 *    about 1370, the older Peveril Tower and an enclosing wall on today's
 *    outer line. The chapel is shown whole, though only part of it is older
 *    than the Vernons and it was finished in 1427.
 *  - The late-1400s stage adds the gate tower and the ranges round both
 *    courtyards. Which range was built when is read from Gotch's 1909 key, by
 *    eye; the source says only "extended, particularly in the 15th century".
 *  - The cut lines between ranges, every height (only the storeys are
 *    sourced), the windows and the roofs (lead, low, behind battlements) are
 *    judged.
 *  - The top terrace is flat at its median surveyed level; the lower terraces
 *    are drawn as OSM's walls on the survey's smoothed ground. The balustrade
 *    is drawn on the top terrace's outer wall as OSM maps it.
 *  - The c. 1600 stage uses today's plan as a stand-in, and the last phase
 *    shares it: the house was left almost unaltered from the 1500s and
 *    restored from the 1920s.
 *
 * FRAME. Metres from the placement pin (53.1939, -1.6498, Wikipedia's point,
 * inside the house): x = EAST, z = SOUTH (north = -z), y = metres above BASE_M
 * (106 m above sea level, below the river). Scaled by U at the end; the fit's
 * facing is 0, so the globe stands it north-up where it stood. The house, its
 * garden and a few metres round them go to the globe; the rest of the ground
 * and the block's sides are viewer-only (the globe has the real ground there).
 *
 * THROUGH TIME (buildFrac, the phase bar and the globe's dated stages):
 *  1  < 0.33  c. 1370: the medieval house (reconstructed)
 *  2  < 0.6   late 1400s: the gate tower and the ranges round both courtyards
 *  3  >= 0.6  c. 1600 to today: the long gallery and the terraced garden
 */

/** The lead of the roofs: the tests look for it. */
export const LEAD_ROOF = '#5d6569';

/** The real figures the model is built to (sources above; heights judged from the storeys). */
export const HADDON = {
  /** Storeys (Historic England, as quoted): the gate tower, the Peveril Tower, the north-east lodgings, the rest. */
  gateTowerStoreys: 4,
  peverilTowerStoreys: 3,
  neLodgingsStoreys: 3,
  rangeStoreys: 2,
  /** The house's size (OpenStreetMap's outline), metres. */
  lengthM: 83,
  widthM: 49,
} as const;

/** Height of each range's parapet above the highest ground under it, m (judged from the storeys). */
export const RANGE_H: Record<RangeKey, number> = {
  gateTower: 19,
  eagleTower: 15.5,
  neRange: 12,
  greatHall: 11.5,
  kitchen: 9,
  dining: 9,
  longGallery: 10,
  chapel: 8.5,
  upperNW: 8.5,
  lowerNW: 8.5,
  lowerSW: 8.5,
  lowerSE: 8,
};

/** Which ranges stand in each stage (1: c. 1370 · 2: late 1400s · 3: c. 1600 to today). */
export function rangesInStage(stage: number): RangeKey[] {
  const first: RangeKey[] = ['eagleTower', 'greatHall', 'kitchen', 'dining', 'chapel'];
  const second: RangeKey[] = ['gateTower', 'neRange', 'upperNW', 'lowerNW', 'lowerSW', 'lowerSE'];
  if (stage <= 1) return first;
  if (stage === 2) return [...first, ...second];
  return [...first, ...second, 'longGallery'];
}

/** Height of the real ground (m above BASE_M) at x, z (bilinear). */
export function groundAt(x: number, z: number): number {
  const fi = Math.min(GRID.nx - 1.001, Math.max(0, (x - GRID.x0) / GRID.step));
  const fk = Math.min(GRID.nz - 1.001, Math.max(0, (z - GRID.z0) / GRID.step));
  const i = Math.floor(fi), k = Math.floor(fk), fx = fi - i, fz = fk - k;
  const h = (ii: number, kk: number) => HEIGHTS_DM[kk * GRID.nx + ii] / 10;
  return h(i, k) * (1 - fx) * (1 - fz) + h(i + 1, k) * fx * (1 - fz) + h(i, k + 1) * (1 - fx) * fz + h(i + 1, k + 1) * fx * fz;
}

/** The top terrace's level, m above BASE_M. */
export const TERRACE_Y = TERRACE_M - BASE_M;

/** The stage (1-3) for a build fraction. */
export function haddonStage(buildFrac: number | undefined): number {
  const f = buildFrac ?? 1;
  return f < 0.33 ? 1 : f < 0.6 ? 2 : 3;
}

export function inPoly(poly: readonly Pt[], x: number, z: number): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
const nearestOn = (poly: readonly Pt[], x: number, z: number): Pt => {
  let best = Infinity, q: Pt = [x, z];
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[j], [bx, bz] = poly[i];
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    const px = ax + t * dx, pz = az + t * dz, d = Math.hypot(x - px, z - pz);
    if (d < best) { best = d; q = [px, pz]; }
  }
  return q;
};

/** The lowest and highest ground under a ring (its corners, edges and middle). */
export function groundRange(ring: readonly Pt[]): { lo: number; hi: number } {
  let lo = Infinity, hi = -Infinity;
  const take = (x: number, z: number) => { const y = groundAt(x, z); lo = Math.min(lo, y); hi = Math.max(hi, y); };
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % ring.length];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 2));
    for (let s = 0; s < n; s++) take(ax + ((bx - ax) * s) / n, az + ((bz - az) * s) / n);
  }
  let cx = 0, cz = 0;
  for (const [x, z] of ring) { cx += x / ring.length; cz += z / ring.length; }
  take(cx, cz);
  return { lo, hi };
}

/** A range's parapet top (m above BASE_M): its height above the highest ground under it. */
export function parapetY(key: RangeKey): number {
  return groundRange(RANGES[key].ring).hi + RANGE_H[key];
}

/** The model's footprint (the ground block): the fit's width, the same in every stage. */
export function haddonFitWidthM(): number {
  return HADDON_FIT_WIDTH_M;
}

/** A vertical prism over a plan ring, from y0 to y1 (plan x east, z south). */
function prism(ring: readonly Pt[], y0: number, y1: number): THREE.BufferGeometry {
  const sh = new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)));
  const geo = new THREE.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, y0, 0);
  return geo;
}
/** A flat plan ring at height y (facing up). */
function flat(ring: readonly Pt[], y: number): THREE.BufferGeometry {
  const sh = new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)));
  const geo = new THREE.ShapeGeometry(sh);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, y, 0);
  return geo;
}

export function buildHaddonHall(group: THREE.Group, buildFrac: number | undefined): void {
  const U = 0.1; // metres → model units
  const P = haddonStage(buildFrac);
  const root = new THREE.Group();
  root.scale.setScalar(U);
  group.add(root);
  root.userData.haddon = P;

  // ============================ COLOURS ============================
  const LIME = '#a7a092';     // the walls: grey Carboniferous limestone
  const LIME_DK = '#98917f';  // the older walls, weathered
  const GRIT = '#b9a98a';     // gritstone dressings: quoins, copings, mullions
  const LEAD = LEAD_ROOF;
  const DARK = '#24221f';     // window glass and openings in shadow
  const WATER = '#55707a';

  const K = new Kit();
  const g = groundAt;
  const built = new Set(rangesInStage(P));
  const terraced = P >= 3;

  // ============================ THE GROUND ============================
  // One grid over the block (3 m), heights from the survey. The cells on the
  // site (the house, its garden and 3 m round) go to the globe; the rest is
  // viewer-only. Grid points just outside the site are pulled onto its edge.
  // Under the top terrace (from c. 1600) the ground is dropped below the
  // terrace's slab, which carries the lawn.
  {
    const { x0, z0, step, nx, nz } = GRID;
    const at = (i: number, k: number) => k * nx + i;
    const VX: number[] = [], VZ: number[] = [], VY: number[] = [], IN: boolean[] = [];
    for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
      const x = x0 + i * step, z = z0 + k * step;
      let y = HEIGHTS_DM[at(i, k)] / 10;
      if (terraced && inPoly(TERRACE, x, z)) y = Math.min(y, TERRACE_Y - 0.4);
      VX.push(x); VZ.push(z); VY.push(y); IN.push(inPoly(SITE, x, z));
    }
    for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
      const v = at(i, k);
      if (IN[v]) continue;
      let near = false;
      for (let dk = -1; dk <= 1 && !near; dk++) for (let di = -1; di <= 1; di++) {
        const ii = i + di, kk = k + dk;
        if (ii >= 0 && ii < nx && kk >= 0 && kk < nz && IN[at(ii, kk)]) { near = true; break; }
      }
      if (!near) continue;
      const [qx, qz] = nearestOn(SITE, VX[v], VZ[v]);
      VX[v] = qx; VZ[v] = qz; VY[v] = g(qx, qz);
    }
    const lawn = new THREE.Color('#6d8d48'), lawnDk = new THREE.Color('#628342');
    const field = new THREE.Color('#77904f'), fieldDk = new THREE.Color('#6a8546');
    const pave = new THREE.Color('#9a9386'), paveDk = new THREE.Color('#8d877b');
    const colourAt = (i: number, k: number, x: number, z: number) => {
      const r = rnd(i * 7 + k, 3);
      if (COURTS.some((c) => inPoly(c, x, z))) return r > 0.5 ? pave : paveDk;
      if (terraced && inPoly(GARDEN, x, z)) return r > 0.5 ? lawn : lawnDk;
      return r > 0.5 ? field : fieldDk;
    };
    const mk = (keep: (a: number, b: number, c: number, d: number) => boolean) => {
      const pos: number[] = [], col: number[] = [], idx: number[] = [];
      for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
        const v = at(i, k);
        pos.push(VX[v], VY[v], VZ[v]);
        const c = colourAt(i, k, VX[v], VZ[v]);
        col.push(c.r, c.g, c.b);
      }
      for (let k = 0; k < nz - 1; k++) for (let i = 0; i < nx - 1; i++) {
        const a = at(i, k), b = a + 1, c = at(i, k + 1), d = c + 1;
        if (keep(a, b, c, d)) idx.push(a, c, b, b, c, d);
      }
      return { pos, col, idx };
    };
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, flatShading: true, side: THREE.DoubleSide });
    const mesh = (m: { pos: number[]; col: number[]; idx: number[] }) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(m.pos, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(m.col, 3));
      geo.setIndex(m.idx);
      geo.computeVertexNormals();
      return new THREE.Mesh(geo, mat);
    };
    // The site (to the globe), with a short skirt down its edge so it never
    // shows a gap over the real ground.
    {
      const top = mk((a, b, c, d) => IN[a] || IN[b] || IN[c] || IN[d]);
      const base = top.pos.length / 3;
      const edge: Pt[] = [];
      for (let i = 0; i < SITE.length; i++) {
        const [ax, az] = SITE[i], [bx, bz] = SITE[(i + 1) % SITE.length];
        const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 2));
        for (let s = 0; s < n; s++) edge.push([ax + ((bx - ax) * s) / n, az + ((bz - az) * s) / n]);
      }
      const earth = new THREE.Color('#7d7360');
      for (const [x, z] of edge) {
        const y = g(x, z);
        top.pos.push(x, y, z, x, y - 3, z);
        top.col.push(earth.r, earth.g, earth.b, earth.r, earth.g, earth.b);
      }
      for (let e = 0; e < edge.length; e++) {
        const a = base + e * 2, b = base + ((e + 1) % edge.length) * 2;
        top.idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
      const m = mesh(top);
      m.name = 'haddon-ground';
      m.userData.haddonGround = true;
      root.add(m);
    }
    // The rest of the block and its sides down to the viewer's ground: viewer-only.
    {
      const rest = mk((a, b, c, d) => !(IN[a] || IN[b] || IN[c] || IN[d]));
      const side = new THREE.Color('#857963'), sideDk = new THREE.Color('#766b57');
      const ring: number[] = [];
      for (let i = 0; i < nx; i++) ring.push(at(i, 0));
      for (let k = 1; k < nz; k++) ring.push(at(nx - 1, k));
      for (let i = nx - 2; i >= 0; i--) ring.push(at(i, nz - 1));
      for (let k = nz - 2; k > 0; k--) ring.push(at(0, k));
      const base = rest.pos.length / 3;
      for (const v of ring) {
        rest.pos.push(VX[v], VY[v], VZ[v], VX[v], 0, VZ[v]);
        const c = Math.floor(VY[v] / 4) % 2 ? side : sideDk;
        rest.col.push(c.r, c.g, c.b, c.r, c.g, c.b);
      }
      for (let e = 0; e < ring.length; e++) {
        const a = base + e * 2, b = base + ((e + 1) % ring.length) * 2;
        rest.idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
      const m = mesh(rest);
      m.userData.viewerOnly = true;
      root.add(m);
    }
  }

  // ============================ HELPERS ============================
  const edgeRy = (ax: number, az: number, bx: number, bz: number) => Math.atan2(-(bz - az), bx - ax);
  /** A parapet round a range's roof at height y, with merlons only on the walls
   * that face out or onto a courtyard (not where it meets the next range). */
  const battlements = (key: RangeKey, y: number, col: string) => {
    const ring = RANGES[key].ring;
    for (let i = 0; i < ring.length; i++) {
      const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % ring.length];
      const L = Math.hypot(bx - ax, bz - az);
      if (L < 0.4) continue;
      const ry = edgeRy(ax, az, bx, bz);
      let nx = -(bz - az) / L, nz = (bx - ax) / L; // inward (tested: the ring may run either way)
      if (!inPoly(ring, (ax + bx) / 2 + nx * 0.4, (az + bz) / 2 + nz * 0.4)) { nx = -nx; nz = -nz; }
      K.box(L + 0.45, 0.7, 0.45, (ax + bx) / 2 + nx * 0.22, y + 0.35, (az + bz) / 2 + nz * 0.22, col, 'matte', ry);
    }
    for (const [ax, az, bx, bz, nx, nz] of RANGES[key].faces) {
      const L = Math.hypot(bx - ax, bz - az), ry = edgeRy(ax, az, bx, bz);
      const cx = (ax + bx) / 2 - nx * 0.22, cz = (az + bz) / 2 - nz * 0.22;
      const m = Math.floor(L / 1.6);
      for (let q = 0; q < m; q++) {
        const a = (-0.5 + (q + 0.5) / m) * L;
        K.box(0.75, 0.45, 0.45, cx + Math.cos(ry) * a, y + 0.92, cz - Math.sin(ry) * a, col, 'matte', ry);
      }
      // A gritstone coping along the top of the parapet.
      K.box(L + 0.1, 0.08, 0.52, cx, y + 0.73, cz, GRIT, 'matte', ry);
    }
  };
  /** A window on a face: dark glass a little proud of the wall, gritstone mullions. */
  const windowOn = (f: Face, t: number, y0: number, w: number, h: number, lights: number, transom = false, pointed = false) => {
    const [ax, az, bx, bz, nx, nz] = f;
    const x = ax + (bx - ax) * t + nx * 0.07, z = az + (bz - az) * t + nz * 0.07;
    const ry = edgeRy(ax, az, bx, bz);
    if (pointed) {
      // A pointed (Perpendicular) head: a box and a turned square on top.
      K.box(w, h - w * 0.35, 0.14, x, y0 + (h - w * 0.35) / 2, z, DARK, 'matte', ry);
      const s = w / Math.SQRT2;
      K.put(new THREE.BoxGeometry(s, s, 0.14), DARK, 'matte', x, y0 + h - w * 0.35, z, 0, ry, Math.PI / 4, 1, 0.7, 1);
    } else {
      K.box(w, h, 0.14, x, y0 + h / 2, z, DARK, 'matte', ry);
    }
    const ox = nx * 0.05, oz = nz * 0.05;
    for (let q = 1; q < lights; q++) {
      const a = (-0.5 + q / lights) * w;
      K.box(0.12, h, 0.12, x + ox + Math.cos(ry) * a, y0 + h / 2, z + oz - Math.sin(ry) * a, GRIT, 'matte', ry);
    }
    if (transom) K.box(w, 0.12, 0.12, x + ox, y0 + h * 0.58, z + oz, GRIT, 'matte', ry);
    // A dripstone (hood mould) over it.
    K.box(w + 0.3, 0.14, 0.2, x + nx * 0.04, y0 + h + 0.12, z + nz * 0.04, GRIT, 'matte', ry);
  };
  /** Windows along each face of a range: `rows` storeys from `y0`, `every` m apart. */
  const windows = (key: RangeKey, o: { rows: number[]; every: number; w: number; h: number; lights: number; transom?: boolean; pointed?: boolean; only?: 0 | 1 }) => {
    for (const f of RANGES[key].faces) {
      if (o.only != null && f[6] !== o.only) continue;
      const L = Math.hypot(f[2] - f[0], f[3] - f[1]);
      const n = Math.floor((L - 1.2) / o.every);
      if (n < 1) continue;
      for (let q = 0; q < n; q++) {
        const t = (q + 0.5) / n;
        const gx = f[0] + (f[2] - f[0]) * t + f[4], gz = f[1] + (f[3] - f[1]) * t + f[5];
        const gy = g(gx, gz);
        for (const y of o.rows) if (y > gy + 0.5) windowOn(f, t, y, o.w, o.h, o.lights, o.transom, o.pointed);
      }
    }
  };
  /** A range: its walls from below the lowest ground under it to the roof, a
   * low lead roof inside the parapet, and battlements. */
  const range = (key: RangeKey, col = LIME) => {
    const r = RANGES[key];
    const { lo, hi } = groundRange(r.ring);
    const top = hi + RANGE_H[key];
    const roof = top - 1.0;
    // One flat tone a wall (a prism's side is two triangles: shading them by
    // course would split each face on its diagonal).
    K.add(prism(r.ring, lo - 1.2, roof), col, 'matte');
    // A gritstone string course under the parapet.
    K.add(prism(r.ring, roof - 0.35, roof - 0.15), GRIT, 'matte', undefined, undefined);
    K.add(prism(r.inset, roof, roof + 0.3), LEAD, 'matte');
    battlements(key, roof, col);
    return { lo, hi, top, roof };
  };
  /** Courtyard and outer walls standing where a range is not yet built (an enclosing wall). */
  const curtain = (key: RangeKey) => {
    for (const f of RANGES[key].faces) {
      if (f[6] !== 0) continue;
      const [ax, az, bx, bz, nx, nz] = f;
      const L = Math.hypot(bx - ax, bz - az);
      const n = Math.max(1, Math.ceil(L / 4));
      const ry = edgeRy(ax, az, bx, bz);
      for (let p = 0; p < n; p++) {
        const tm = (p + 0.5) / n;
        const cx = ax + (bx - ax) * tm - nx * 0.8, cz = az + (bz - az) * tm - nz * 0.8;
        const lo = Math.min(g(cx + nx * 1.6, cz + nz * 1.6), g(cx - nx * 1.6, cz - nz * 1.6), g(cx, cz));
        const hi = Math.max(g(cx - nx * 1.6, cz - nz * 1.6), g(cx, cz));
        const w = L / n + 0.6;
        K.masonry(w, 1.6, cx, cz, lo - 1.2, hi + 6, LIME_DK, 0.5, 'matte', 300 + p, ry, 0.08);
        const m = Math.max(1, Math.floor((L / n) / 1.6));
        for (let q = 0; q < m; q++) {
          const a = (-0.5 + (q + 0.5) / m) * (L / n);
          K.box(0.75, 0.5, 0.45, cx + Math.cos(ry) * a + nx * 0.57, hi + 6.25, cz - Math.sin(ry) * a + nz * 0.57, LIME_DK, 'matte', ry);
        }
      }
    }
  };
  /** The face of a range whose outward normal is nearest a compass bearing. */
  const faceToward = (key: RangeKey, bearingDeg: number, kind: 0 | 1 = 0): Face => {
    const b = (bearingDeg * Math.PI) / 180, bx = Math.sin(b), bz = -Math.cos(b);
    let best: Face = RANGES[key].faces[0], score = -Infinity;
    for (const f of RANGES[key].faces) {
      if (f[6] !== kind) continue;
      const L = Math.hypot(f[2] - f[0], f[3] - f[1]);
      const s = f[4] * bx + f[5] * bz + L * 0.01;
      if (s > score) { score = s; best = f; }
    }
    return best;
  };

  // ============================ THE RANGES ============================
  for (const key of Object.keys(RANGES) as RangeKey[]) {
    if (!built.has(key)) { curtain(key); continue; }
    const old = key === 'eagleTower' || key === 'chapel';
    const { hi, top } = range(key, old ? LIME_DK : LIME);
    const storey = (n: number, h: number) => Array.from({ length: n }, (_, i) => hi + 1.0 + i * h);
    switch (key) {
      case 'greatHall':
        // One lofty storey: tall windows on both long sides.
        windows(key, { rows: [hi + 2.6], every: 3.4, w: 1.5, h: 4.2, lights: 2, transom: true });
        break;
      case 'chapel':
        windows(key, { rows: [hi + 2.0], every: 4.2, w: 1.8, h: 3.4, lights: 3, pointed: true });
        break;
      case 'longGallery':
        // The gallery on the first floor: big double-transomed windows.
        windows(key, { rows: [hi + 1.2], every: 3.6, w: 1.6, h: 1.4, lights: 2, only: 1 });
        windows(key, { rows: [hi + 4.6], every: 3.0, w: 2.6, h: 3.3, lights: 3, transom: true });
        windows(key, { rows: [hi + 0.8], every: 3.0, w: 1.8, h: 1.6, lights: 2, only: 0 });
        break;
      case 'gateTower':
        windows(key, { rows: storey(4, 4.3).slice(1), every: 2.6, w: 1.2, h: 1.5, lights: 2 });
        break;
      case 'eagleTower':
        windows(key, { rows: storey(3, 4.6).slice(1), every: 2.6, w: 1.1, h: 1.4, lights: 2 });
        break;
      case 'neRange':
        windows(key, { rows: storey(3, 3.6), every: 3.4, w: 1.4, h: 1.4, lights: 2 });
        break;
      default:
        windows(key, { rows: storey(2, 3.7), every: 3.6, w: 1.5, h: 1.4, lights: 2 });
    }
    if (key === 'gateTower') {
      // The entrance: steps up to a pointed arch in the north-west front.
      const f = faceToward(key, 319);
      const t = 0.5, [ax, az, bx, bz, nx, nz] = f;
      const x = ax + (bx - ax) * t, z = az + (bz - az) * t, ry = edgeRy(ax, az, bx, bz);
      const gy = g(x + nx * 2, z + nz * 2);
      K.box(2.6, 3.8, 0.16, x + nx * 0.08, gy + 1.2 + 1.9, z + nz * 0.08, DARK, 'matte', ry);
      K.put(new THREE.BoxGeometry(1.84, 1.84, 0.16), DARK, 'matte', x + nx * 0.08, gy + 1.2 + 3.8, z + nz * 0.08, 0, ry, Math.PI / 4, 1, 0.6, 1);
      for (let s = 0; s < 4; s++) K.box(3.6, 0.3, 0.45, x + nx * (0.3 + (3 - s) * 0.45), gy + s * 0.3 + 0.15, z + nz * (0.3 + (3 - s) * 0.45), GRIT, 'matte', ry);
      // The polygonal stair turret on its west side, corbelled out at the first floor.
      const w = faceToward(key, 229);
      const tx = (w[0] + w[2]) / 2 + w[4] * 0.7, tz = (w[1] + w[3]) / 2 + w[5] * 0.7;
      K.shaft(1.0, 1.0, hi + 4.2, top + 0.9, 8, tx, tz, LIME, 0, 'matte');
      K.shaft(0.3, 1.0, hi + 3.3, hi + 4.2, 8, tx, tz, GRIT, 0, 'matte');
      K.shaft(1.12, 1.12, top + 0.9, top + 1.3, 8, tx, tz, GRIT, 0, 'matte');
    }
  }

  // ============================ THE GARDEN (c. 1600 on) ============================
  if (terraced) {
    // The top terrace: a level lawn on a slab whose sides are its walls.
    const ty = TERRACE_Y;
    const { lo } = groundRange(TERRACE);
    K.add(prism(TERRACE, Math.max(0, lo - 1.5), ty - 0.04), LIME, 'matte');
    K.add(flat(TERRACE, ty), '#6d8d48', 'matte');
    // The fountain pond, with a stone kerb.
    if (POND.length) {
      K.add(prism(POND, ty - 0.2, ty + 0.25), GRIT, 'matte');
      let cx = 0, cz = 0;
      for (const [x, z] of POND) { cx += x / POND.length; cz += z / POND.length; }
      const inner = POND.map(([x, z]) => [cx + (x - cx) * 0.82, cz + (z - cz) * 0.82] as Pt);
      K.add(flat(inner, ty + 0.28), WATER, 'marble');
    }
    // The balustrade on the top terrace's outer wall (OSM's wall round it, with
    // its V round the fountain): a handrail on square balusters, big piers with
    // ball finials (Historic England 1158083, as Wikipedia gives it).
    const outer = RETAINING.reduce((a, b) => (len(b) > len(a) && b.some(([, z]) => z > 30) ? b : a), RETAINING[0]);
    for (let j = 0; j + 1 < outer.length; j++) {
      const [ax, az] = outer[j], [bx, bz] = outer[j + 1];
      const L = Math.hypot(bx - ax, bz - az), ry = edgeRy(ax, az, bx, bz);
      const at = (s: number): Pt => [ax + ((bx - ax) * s) / L, az + ((bz - az) * s) / L];
      const [mx, mz] = at(L / 2);
      K.box(L, 0.25, 0.5, mx, ty + 0.12, mz, GRIT, 'matte', ry);
      K.box(L + 0.3, 0.18, 0.55, mx, ty + 1.05, mz, GRIT, 'matte', ry);
      for (let s = 0.5; s < L - 0.3; s += 0.9) {
        const [x, z] = at(s);
        K.box(0.22, 0.75, 0.22, x, ty + 0.6, z, GRIT, 'matte', ry);
      }
      for (let s = 0; s <= L; s += Math.max(3, L / Math.max(1, Math.round(L / 6)))) {
        const [x, z] = at(Math.min(s, L));
        K.box(0.7, 1.3, 0.7, x, ty + 0.65, z, GRIT, 'matte', ry);
        K.put(new THREE.SphereGeometry(0.32, 6, 4), GRIT, 'matte', x, ty + 1.62, z);
      }
    }
    // The other retaining walls and the garden walls, on the surveyed ground.
    for (const w of [...RETAINING.filter((r) => r !== outer), ...GARDEN_WALLS]) {
      const garden = GARDEN_WALLS.includes(w);
      for (let j = 0; j + 1 < w.length; j++) {
        const [ax, az] = w[j], [bx, bz] = w[j + 1];
        const L = Math.hypot(bx - ax, bz - az);
        const n = Math.max(1, Math.ceil(L / 3)), ry = edgeRy(ax, az, bx, bz);
        const nx = -(bz - az) / L, nz = (bx - ax) / L;
        for (let p = 0; p < n; p++) {
          const tm = (p + 0.5) / n, cx = ax + (bx - ax) * tm, cz = az + (bz - az) * tm;
          // Its top clears the ground either side (sampled out to a grid step,
          // so the 3 m ground never pokes over it), its foot goes below both.
          let sLo = Infinity, sHi = -Infinity;
          for (const d of [-3, -1.5, 0, 1.5, 3]) {
            const y = surface(cx + nx * d, cz + nz * d);
            sLo = Math.min(sLo, y); sHi = Math.max(sHi, y);
          }
          const lo = sLo - 0.8, hi = sHi + (garden ? 2.0 : 0.6);
          K.box(L / n + 0.5, hi - Math.max(0, lo), 0.7, cx, (hi + Math.max(0, lo)) / 2, cz, LIME, 'matte', ry);
          K.box(L / n + 0.6, 0.12, 0.85, cx, hi + 0.06, cz, GRIT, 'matte', ry);
        }
      }
    }
  }

  for (const m of K.flush(root)) m.userData.haddonStage = P;

  /** The garden's surface: the terrace's level on it, else the surveyed ground. */
  function surface(x: number, z: number): number {
    return terraced && inPoly(TERRACE, x, z) ? TERRACE_Y : g(x, z);
  }
}

function len(l: readonly Pt[]): number {
  let s = 0;
  for (let i = 0; i + 1 < l.length; i++) s += Math.hypot(l[i + 1][0] - l[i][0], l[i + 1][1] - l[i][1]);
  return s;
}
