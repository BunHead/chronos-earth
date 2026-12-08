import * as THREE from 'three';
import { Kit, rnd } from './wonderKit';
import { GRID, HEIGHTS_DM } from '../data/peverilGround';
import { PEVERIL_FIT_WIDTH_M } from '../lib/peverilFit';

/**
 * Peveril Castle, Castleton (Derbyshire), on its limestone crag, through its
 * history. A REPRESENTATION, in true metres.
 *
 * WHY ITS OWN MODEL. The pin was kept off the generic 'castle' model on
 * purpose (NO_3D_NAMES: "a fragmentary Norman ruin; an intact keep overstates
 * it"). The real place is a walled, roughly triangular bailey on the top of a
 * crag between the Peak Cavern gorge and Cave Dale, with a small square keep in
 * its southern corner. Today the keep stands roofless and stripped of most of
 * its facing, the north wall stands, and the rest is low walls and footings.
 *
 * SOURCES (read 08 Dec 2026). Historic England's and English Heritage's own
 * pages could not be reached from the build machine, so the history comes
 * from Wikipedia's article, which cites them (the list entries and Richard
 * Eales's 2006 English Heritage guidebook):
 *  - Wikipedia, "Peveril Castle": founded by William Peverel "some time
 *    between the Norman Conquest of 1066 and its first recorded mention in the
 *    Domesday Survey of 1086"; it "seems to have been designed from outset to
 *    be built in stone"; Norman curtain walls marked by opus spicatum
 *    (herringbone) work; "between 1175 and 1177 £184 was spent on building the
 *    keep" (Henry II; begun "probably ... around 1176"); "In the 12th century, a
 *    tower projecting less than 2 m was added to the north wall"; the gatehouse
 *    "to the east ... 7 m wide with a passage 2.5 m across", its mouldings
 *    suggesting the 12th century; walkways next to it "about 5 m above the
 *    ground level immediately outside"; work in 1204-07, 1210-12, 1235 (the north
 *    wall), 1250-52, 1272-75 and 1288-90, so "the castle buildings were complete by
 *    1300"; a chapel recorded in 1246; an "old hall" against the south wall and a
 *    new hall at the west end of the north wall (by 1251); buildings against the
 *    west wall; two round or semicircular towers on the south curtain (perhaps
 *    13th century); in 1374 John of Gaunt ordered the lead stripped from the
 *    buildings; decayed by 1561; "very ruinous and serveth for no use" in 1609;
 *    the keep's facing later "removed from three sides" (not the steep south-east
 *    side); the southern curtain "a modern replacement along the line of the
 *    medieval wall"; in the care of the Office of Works from 1932, English
 *    Heritage today. The keep: square, "less than 12 by 12 m", "the parapet is
 *    15 m above the keep's base; as the ground is uneven, on the other side it
 *    rises 10.5 m above ground level"; a garderobe projection in the south-east
 *    face; entered at first floor. The bailey "roughly triangular ... about 90 by
 *    65 m". Listed Grade I (1250966); scheduled monument (1010829).
 *  - A plan of the castle in J. A. Gotch, "The Growth of the English House"
 *    (1909), reproduced in that article: the north wall 275 ft (84 m) long,
 *    nearly straight, its small tower near the east end, the gate at the
 *    north-east corner, the west wall running down to the keep, the keep set
 *    corner-on in the southern angle, the south-east side the crag's edge.
 *  - PLAN AND PLACE: OpenStreetMap's outlines, used AS PUBLISHED (read from the
 *    Overture Maps copy on Amazon S3, release 2026-11-18.0): the keep (12 m
 *    square, walls about 2.3 m thick, its faces turned 47.6 degrees), the north
 *    and west walls with the north tower and the west wall's turret, the south
 *    curtain with the old hall's and the chapel's footings against it, and the
 *    walls of a yard by the gate. OSM's kissing gate marks the way in at the
 *    north-east corner. Its position is OSM's own, good to a few metres; its
 *    size and shape agree with Gotch's plan to about 2 m.
 *  - GROUND: AWS Terrain Tiles (Terrarium, zoom 15), baked into
 *    data/peverilGround.ts by scripts/fetch-peveril-ground.py. In the UK these
 *    tiles are built from the Environment Agency's LIDAR (2 m composite DTM,
 *    Open Government Licence v3), with SRTM (U.S. Geological Survey) filling
 *    any gaps; the tiles do not record which of the two covers this spot. The bailey falls about 15 m from the keep to the north wall; the
 *    gorge floor is 70 m below.
 *  - Photographs in the Wikipedia article: from the north (the north wall and
 *    its tower, the keep behind), from inside the bailey, from Cave Dale.
 *
 * CREDITS (shown to visitors in the info panel, lib/peverilNote.ts, and in
 * About, Data sources):
 *  - Plan: (c) OpenStreetMap contributors, Open Database Licence (ODbL),
 *    https://www.openstreetmap.org/copyright
 *  - Ground: AWS Terrain Tiles (Mapzen / Tilezen). United Kingdom terrain data
 *    (c) Environment Agency copyright and/or database right 2015. All rights
 *    reserved (released under the Open Government Licence v3). SRTM terrain
 *    data courtesy of the U.S. Geological Survey.
 *  - ESRI IMAGERY IS NOT A SOURCE OF THIS MODEL. Esri World Imagery ("Source:
 *    Esri, Vantor, Earthstar Geographics, and the GIS User Community") was
 *    looked at only in development review renders, which are not shipped. An
 *    early draft moved OSM's plan 6 m to sit on that photo; that move was taken
 *    out (Dec 2026) because Esri's terms of use could not be read from the
 *    build machine to confirm it was allowed. Nothing here is traced, measured
 *    or derived from Esri's imagery.
 *
 * NOT SOURCED, so hedged (say so wherever this is shown):
 *  - The 1086 stage is a reconstruction: the source says the castle "seems" to
 *    have been built in stone from the outset. What stood inside the walls
 *    (only an "old hall" is drawn, on its footings), and whether there was an
 *    earlier tower where the keep stands, are not known.
 *  - The buildings' heights and roofs, the curtain's height away from the gate,
 *    and the battlements: judged. Roofs are lead (the lead was stripped in 1374).
 *  - The keep's windows (from the photographs), its roof (a low lead roof inside
 *    the parapet), and where its first-floor door was (not drawn).
 *  - The new hall, kitchen and west range, and the two south towers: placed
 *    where the sources say, their outlines a best guess. The yard by the gate is
 *    drawn from OSM's footings; its use is not recorded.
 *  - 1374 records that the lead was ordered stripped. Showing every roof gone
 *    from that year is an interpretation, not a record.
 *  - How the castle fell between 1374 and 1609: the 1609 stage is a
 *    representation of the ruin recorded then ("very ruinous"), using today's
 *    remains as a stand-in; the last two phases share it. The west gate, its
 *    bridge and the enclosure beyond (unexcavated) are not drawn.
 *
 * FRAME. Metres from the placement pin (53.34028, -1.77722, Wikipedia's point in
 * the bailey): x = EAST, z = SOUTH (north = -z), y = metres above BASE_M (190 m
 * above sea level, below the gorge floor). Scaled by U at the end; the fit's
 * facing is 0, so the globe stands it north-up where it stood. The crag's top
 * goes to the globe; its falls, the block's sides and the trees are viewer-only
 * (the globe has the real ground there).
 *
 * THROUGH TIME (buildFrac, the phase bar and the globe's dated stages):
 *  1  < 0.2   1086: the Norman castle (reconstructed): a stone curtain, an old hall, no keep
 *  2  < 0.4   1176: Henry II's keep; the north wall's tower; the gatehouse
 *  3  < 0.6   by 1300: complete: the south towers, the chapel, the new hall
 *  4  < 0.85  1374: lead removal recorded; shown roofless (an interpretation)
 *  5  >= 0.85 1609 to today: the ruin recorded in 1609, represented by today's remains
 */

type Pt = readonly [number, number];


/** The lead of the roofs (stripped in 1374): the tests look for it. */
export const LEAD_ROOF = '#8b9297';

/** The real figures the model is built to (sources above). */
export const PEVERIL = {
  /** The keep's side (OSM 12.3 m; "less than 12 by 12 m"). */
  keepSideM: 11.8,
  /** Its walls' thickness (OSM's hollow keep). */
  keepWallM: 2.3,
  /** Parapet above the keep's lowest foot ("15 m above the keep's base"). */
  keepParapetM: 15,
  /** Compass bearing of the keep's north-east face (OpenStreetMap's outline). */
  keepFaceDeg: 47.6,
  /** The gatehouse's width and its passage. */
  gateWidthM: 7,
  gatePassageM: 2.5,
  /** The north wall's tower: how far it stands out (less than 2 m). */
  northTowerProjM: 1.65,
} as const;

/** Key points of the plan, in the model's frame (OpenStreetMap, as published). */
export const PLAN = {
  /** The keep's middle. */
  keep: [-11.1, 39.6],
  /** The gate's middle (between the north wall's end and the yard's wall). */
  gate: [51.25, -4.65],
  /** The north wall's tower: west and east ends, its outer face. */
  northTower: { x0: 24.2, x1: 32.0, zOut: -19.6 },
} as const;

/** The curtain's runs (centre lines), in the model's frame. */
const WEST: Pt[] = [[-22.0, 35.5], [-28.2, 24], [-35.3, 5.5], [-36.3, 3], [-40.5, 0.2], [-37, -2.5], [-37, -15.8]];
/** The last 10 m of the west wall, to the keep: gone today (OSM ends at its foot). */
const WEST_GAP = 1;
const NORTH: Pt[] = [[-37, -15.8], [-22, -16.0], [-7, -17.0], [10, -17.0], [24.4, -16.8], [32, -16.9], [46.2, -12.9], [49.3, -8.3]];
const EAST: Pt[] = [[53.2, -1.0], [53.3, 5.5], [50.8, 8.0], [43.6, 10.2]];
const SOUTH: Pt[] = [[43.6, 10.2], [42.6, 16.5], [39.5, 20], [34, 23.5], [30, 27.5], [24.8, 33.3], [15.2, 39.1], [9.5, 44.5], [5, 46.5], [-3.4, 48.8], [-4.0, 44.0]];
/** The yard by the gate (OSM's footings): its west and south walls. */
const YARD: Pt[] = [[44.7, -3.1], [27.2, 0.5], [24.5, 4.0], [23.7, 11.0], [39.0, 12.6], [40.0, 9.5], [43.6, 10.2]];
/** The old hall's north wall (OSM), and the chapel's north wall (OSM). */
const OLD_HALL: Pt[] = [[5.6, 31.8], [26.7, 24.6]];
const CHAPEL = { x0: 24.9, x1: 37.0, zN: 16.5, zS: 22.6 };
/** The new hall at the west end of the north wall: OSM's footing marks its west end. */
const NEW_HALL = { x0: -30.3, x1: -6.5, zN: -15.2, zS: -6.8 };
/** The south curtain's two half-round towers (at its two bends; their places judged). */
const SOUTH_TOWERS: Pt[] = [[30.5, 27.0], [42.3, 17.6]];

/** The crag's top that goes to the globe: the bailey and a few metres round it. */
const CRAG: Pt[] = [
  [-48.5, -24], [35.5, -26], [52.5, -21], [62.5, -5], [62.5, 12], [52.5, 20], [40.5, 30], [22.5, 44], [8.5, 54], [-6.5, 58],
  [-15.5, 54], [-23.5, 46], [-32.5, 32], [-41.5, 14], [-49.5, 2],
];

/** Height of the real ground (m above BASE_M) at x, z (bilinear). */
export function groundAt(x: number, z: number): number {
  const fi = Math.min(GRID.nx - 1.001, Math.max(0, (x - GRID.x0) / GRID.step));
  const fk = Math.min(GRID.nz - 1.001, Math.max(0, (z - GRID.z0) / GRID.step));
  const i = Math.floor(fi), k = Math.floor(fk), fx = fi - i, fz = fk - k;
  const h = (ii: number, kk: number) => HEIGHTS_DM[kk * GRID.nx + ii] / 10;
  return h(i, k) * (1 - fx) * (1 - fz) + h(i + 1, k) * fx * (1 - fz) + h(i, k + 1) * (1 - fx) * fz + h(i + 1, k + 1) * fx * fz;
}

/** The stage (1-5) for a build fraction. */
export function peverilStage(buildFrac: number | undefined): number {
  const f = buildFrac ?? 1;
  return f < 0.2 ? 1 : f < 0.4 ? 2 : f < 0.6 ? 3 : f < 0.85 ? 4 : 5;
}

/** The model's footprint (the ground block): the fit's width, the same in every
 * stage. One constant (lib/peverilFit.ts) for the model, the fit table and the tests. */
export function peverilFitWidthM(): number {
  return PEVERIL_FIT_WIDTH_M;
}

/** The keep's frame: u toward its north-east face, v toward its south-east face. */
const KB = (PEVERIL.keepFaceDeg * Math.PI) / 180;
export function keepPoint(u: number, v: number): Pt {
  const [cx, cz] = PLAN.keep;
  return [cx + u * Math.sin(KB) + v * Math.cos(KB), cz - u * Math.cos(KB) + v * Math.sin(KB)];
}
/** The keep's lowest foot and its parapet (model metres). */
export function keepLevels(): { low: number; high: number; parapet: number } {
  const h = PEVERIL.keepSideM / 2;
  const feet: number[] = [];
  for (const [u, v] of [[h, 0], [-h, 0], [0, h], [0, -h], [h, h], [h, -h], [-h, h], [-h, -h]] as const) feet.push(groundAt(...keepPoint(u * 1.02, v * 1.02)));
  const low = Math.min(...feet), high = Math.max(...feet);
  return { low, high, parapet: low + PEVERIL.keepParapetM };
}

const inPoly = (poly: readonly Pt[], x: number, z: number) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
};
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

export function buildPeverilCastle(group: THREE.Group, buildFrac: number | undefined): void {
  const U = 0.1; // metres → model units
  const P = peverilStage(buildFrac);
  const root = new THREE.Group();
  root.scale.setScalar(U);
  group.add(root);
  root.userData.peveril = P;

  // ============================ COLOURS ============================
  const LIME = '#a8a191';      // the curtain: Carboniferous limestone rubble
  const LIME_DK = '#958f81';   // weathered, and the ruin's stumps
  const GRIT = '#bcac8c';      // the keep's gritstone ashlar facing
  const GRIT_LT = '#c9bb9c';   // its dressings: plinth, string courses, pilasters
  const CORE = '#8f897c';      // the keep's rubble core where the facing is gone
  const MODERN = '#a49d8d';    // the rebuilt south curtain
  const LEAD = LEAD_ROOF;     // lead roofs (stripped in 1374)
  const TIMBER = '#5a4632';
  const DARK = '#24211d';      // window and door openings

  const K = new Kit();
  const g = groundAt;

  // ============================ THE CRAG ============================
  // One grid over the block (3 m), heights from the survey. The cells on the
  // castle's top go to the globe; the rest (the falls to the gorge, Cave Dale
  // and the village) are viewer-only. Grid points just outside the crag's
  // edge are pulled onto it, so the globe's piece ends on a clean line.
  {
    const { x0, z0, step, nx, nz } = GRID;
    const at = (i: number, k: number) => k * nx + i;
    const VX: number[] = [], VZ: number[] = [], VY: number[] = [], IN: boolean[] = [];
    for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
      const x = x0 + i * step, z = z0 + k * step;
      VX.push(x); VZ.push(z); VY.push(HEIGHTS_DM[at(i, k)] / 10); IN.push(inPoly(CRAG, x, z));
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
      const [qx, qz] = nearestOn(CRAG, VX[v], VZ[v]);
      VX[v] = qx; VZ[v] = qz; VY[v] = g(qx, qz);
    }
    // Colour: grass where it is gentle, bare limestone in beds where it is steep.
    const grass = new THREE.Color('#6f8a49'), grassDk = new THREE.Color('#5f7b3e');
    const rockA = new THREE.Color('#a9a597'), rockB = new THREE.Color('#959184'), scree = new THREE.Color('#8f8d7a');
    const wood = new THREE.Color('#3e5a2d'), woodDk = new THREE.Color('#34502a');
    const colourAt = (i: number, k: number, x: number, z: number, y: number) => {
      const ii = Math.min(nx - 2, i), kk = Math.min(nz - 2, k);
      const dx = (HEIGHTS_DM[at(ii + 1, kk)] - HEIGHTS_DM[at(ii, kk)]) / 10 / step;
      const dz = (HEIGHTS_DM[at(ii, kk + 1)] - HEIGHTS_DM[at(ii, kk)]) / 10 / step;
      const slope = Math.atan(Math.hypot(dx, dz)) * (180 / Math.PI);
      const r = rnd(i * 7 + k, 3);
      if (!inPoly(CRAG, x, z) && isWood(x, z)) return r > 0.45 ? wood : woodDk;
      // The crag's slopes are mostly grass, with bare limestone where they are steepest.
      if (slope > 50 + r * 8) return Math.floor(y / 2.6 + r * 0.6) % 2 ? rockA : rockB;
      if (slope > 42 + r * 6) return r > 0.55 ? scree : grassDk;
      return r > 0.5 ? grass : grassDk;
    };
    const mk = (keep: (a: number, b: number, c: number, d: number) => boolean) => {
      const pos: number[] = [], col: number[] = [], idx: number[] = [];
      for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
        const v = at(i, k);
        pos.push(VX[v], VY[v], VZ[v]);
        const c = colourAt(i, k, VX[v], VZ[v], VY[v]);
        col.push(c.r, c.g, c.b);
      }
      for (let k = 0; k < nz - 1; k++) for (let i = 0; i < nx - 1; i++) {
        const a = at(i, k), b = a + 1, c = at(i, k + 1), d = c + 1;
        if (keep(a, b, c, d)) idx.push(a, c, b, b, c, d);
      }
      return { pos, col, idx };
    };
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, flatShading: true, side: THREE.DoubleSide });
    // The crag's top (to the globe), with a short skirt down its edge so it
    // never shows a gap over the real ground.
    {
      const top = mk((a, b, c, d) => IN[a] || IN[b] || IN[c] || IN[d]);
      const base = top.pos.length / 3;
      const edge: Pt[] = [];
      for (let i = 0; i < CRAG.length; i++) {
        const [ax, az] = CRAG[i], [bx, bz] = CRAG[(i + 1) % CRAG.length];
        const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 2));
        for (let s = 0; s < n; s++) edge.push([ax + ((bx - ax) * s) / n, az + ((bz - az) * s) / n]);
      }
      const earth = new THREE.Color('#8a7d66');
      for (const [x, z] of edge) {
        const y = g(x, z);
        top.pos.push(x, y, z, x, y - 6, z);
        top.col.push(earth.r, earth.g, earth.b, earth.r, earth.g, earth.b);
      }
      for (let e = 0; e < edge.length; e++) {
        const a = base + e * 2, b = base + ((e + 1) % edge.length) * 2;
        top.idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(top.pos, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(top.col, 3));
      geo.setIndex(top.idx);
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mat);
      m.name = 'peveril-crag';
      m.userData.peverilCrag = true;
      root.add(m);
    }
    // The falls round it, and the block's sides down to the viewer's ground:
    // viewer-only (the globe has the real ground and its own imagery there).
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
        const c = Math.floor(VY[v] / 6) % 2 ? side : sideDk;
        rest.col.push(c.r, c.g, c.b, c.r, c.g, c.b);
      }
      for (let e = 0; e < ring.length; e++) {
        const a = base + e * 2, b = base + ((e + 1) % ring.length) * 2;
        rest.idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(rest.pos, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(rest.col, 3));
      geo.setIndex(rest.idx);
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mat);
      m.userData.viewerOnly = true;
      root.add(m);
    }
    // Trees in the gorge and on the slopes (rough areas, judged by eye): viewer-only.
    {
      const T = new Kit();
      let n = 0;
      for (let k = 0; k < nz; k += 2) for (let i = 0; i < nx; i += 2) {
        const x = x0 + i * step + (rnd(i, k) - 0.5) * 4, z = z0 + k * step + (rnd(k, i) - 0.5) * 4;
        if (inPoly(CRAG, x, z) || !isWood(x, z) || rnd(i * 3 + k, 9) < 0.25) continue;
        const r = 3.2 + rnd(i, k + 5) * 2.4, y = g(x, z);
        // Keep every crown inside the ground block, so the footprint stays true.
        if (x - r < x0 || x + r > x0 + (nx - 1) * step || z - r < z0 || z + r > z0 + (nz - 1) * step) continue;
        T.box(0.6, r * 1.2, 0.6, x, y + r * 0.6, z, '#4a3b2a');
        const geo = new THREE.IcosahedronGeometry(r, 0);
        T.put(geo, rnd(i, k + 7) > 0.5 ? '#3d5c2c' : '#47662f', 'matte', x, y + r * 1.6, z, 0, rnd(i, k + 9) * 3, 0, 1, 0.85, 1);
        n++;
      }
      for (const m of T.flush(root)) m.userData.viewerOnly = true;
      root.userData.peverilTrees = n;
    }
  }

  // ============================ HELPERS ============================
  /** A wall along a run of points, cut into pieces (at most 3 m), each on its own
   * ground: its foot below the lowest ground under it, its top `walk(piece)`
   * above the higher side's ground. `crenel` adds battlements on the low side. */
  interface RunOpts {
    t: number; col: string; seed: number;
    /** Height of the wall (above its higher side) for a piece at distance s along the run. */
    h: (s: number, i: number) => number;
    crenel?: boolean;
    jitter?: number;
  }
  const run = (pts: readonly Pt[], o: RunOpts) => {
    let s0 = 0, piece = 0;
    for (let j = 0; j + 1 < pts.length; j++) {
      const [ax, az] = pts[j], [bx, bz] = pts[j + 1];
      const len = Math.hypot(bx - ax, bz - az);
      const n = Math.max(1, Math.ceil(len / 3));
      const ry = Math.atan2(-(bz - az), bx - ax);
      const nx = -(bz - az) / len, nz = (bx - ax) / len; // a normal to the run
      for (let p = 0; p < n; p++) {
        const t0 = p / n, t1 = (p + 1) / n, tm = (t0 + t1) / 2;
        const cx = ax + (bx - ax) * tm, cz = az + (bz - az) * tm;
        const w = len / n + o.t * 0.5; // overlap at the joints
        const off = o.t / 2 + 0.8;
        const gA = g(cx + nx * off, cz + nz * off), gB = g(cx - nx * off, cz - nz * off);
        const hi = Math.max(gA, gB, g(cx, cz));
        // The foot goes below the lowest ground just outside the piece too, so
        // where the crag falls away the wall never shows its underside.
        let lo = Infinity;
        for (const tt of [t0, tm, t1]) for (const sgn of [-1, 1]) for (const e of [o.t / 2, o.t / 2 + 2]) {
          lo = Math.min(lo, g(ax + (bx - ax) * tt + nx * sgn * e, az + (bz - az) * tt + nz * sgn * e));
        }
        const s = s0 + len * tm;
        const h = o.h(s, piece);
        piece++;
        if (h <= 0.05) continue;
        const top = hi + h;
        K.masonry(w, o.t, cx, cz, lo - 1.2, top, o.col, 0.55, 'matte', o.seed + piece, ry, o.jitter ?? 0.07);
        if (o.crenel) {
          // Battlements on the outer (lower) side: a parapet and merlons.
          const out = gA < gB ? 1 : -1;
          const px = cx + nx * out * (o.t / 2 - 0.3), pz = cz + nz * out * (o.t / 2 - 0.3);
          K.box(w, 0.9, 0.6, px, top + 0.45, pz, o.col, 'matte', ry);
          const m = Math.max(1, Math.round((len / n) / 2.4));
          for (let q = 0; q < m; q++) {
            const a = (-0.5 + (q + 0.5) / m) * (len / n);
            K.box(1.1, 0.9, 0.6, px + Math.cos(ry) * a, top + 1.35, pz - Math.sin(ry) * a, o.col, 'matte', ry);
          }
        }
      }
      s0 += len;
    }
  };
  /** Smooth 1-D noise 0..1 along a run. */
  const n1 = (s: number, seed: number) => {
    const i = Math.floor(s), f = s - i, sm = f * f * (3 - 2 * f);
    return rnd(i, seed) * (1 - sm) + rnd(i + 1, seed) * sm;
  };
  /** A ruined wall's height: mostly `lo..hi`, with deeper notches here and there. */
  const ruinH = (lo: number, hi: number, seed: number) => (s: number) => {
    const v = n1(s / 7, seed) * 0.7 + n1(s / 2.5, seed + 9) * 0.3;
    const notch = n1(s / 4, seed + 21) > 0.82 ? 0.45 : 1;
    return (lo + (hi - lo) * v) * notch;
  };
  /** A building against the ground: walls t thick round a rectangle (in a frame
   * turned ry), standing `wallH` above its highest corner, with an optional gable
   * roof along its length. Ruined: footings only. */
  const building = (cx: number, cz: number, len: number, wid: number, ry: number, wallH: number,
    o: { roof?: boolean; footing?: number; col?: string; seed: number }) => {
    const col = o.col ?? LIME;
    const c = Math.cos(ry), s = Math.sin(ry);
    const P2 = (a: number, b: number): Pt => [cx + a * c + b * s, cz - a * s + b * c];
    const corners = [P2(-len / 2, -wid / 2), P2(len / 2, -wid / 2), P2(len / 2, wid / 2), P2(-len / 2, wid / 2)];
    const gTop = Math.max(...corners.map(([x, z]) => g(x, z)), g(cx, cz));
    const loop = [...corners, corners[0]];
    if (o.footing != null) {
      run(loop, { t: 1.1, col: LIME_DK, seed: o.seed, h: (sv) => o.footing! * (0.6 + 0.4 * n1(sv / 3, o.seed)), jitter: 0.12 });
      return;
    }
    // Walls: built from the highest corner's level, so the floor is level.
    for (let j = 0; j < 4; j++) {
      const [ax, az] = loop[j], [bx, bz] = loop[j + 1];
      const L = Math.hypot(bx - ax, bz - az), r2 = Math.atan2(-(bz - az), bx - ax);
      const lo = Math.min(g(ax, az), g(bx, bz)) - 1;
      K.masonry(L + 1, 1, (ax + bx) / 2, (az + bz) / 2, lo, gTop + wallH, col, 0.6, 'matte', o.seed + j, r2);
    }
    if (o.roof) {
      // A lead roof, ridge along the length (and stone gables).
      const rise = wid * 0.42;
      const sh = new THREE.Shape();
      sh.moveTo(-wid / 2 - 0.4, 0); sh.lineTo(wid / 2 + 0.4, 0); sh.lineTo(0, rise); sh.lineTo(-wid / 2 - 0.4, 0);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: len + 0.4, bevelEnabled: false }).translate(0, 0, -(len + 0.4) / 2);
      K.put(geo, LEAD, 'matte', cx, gTop + wallH, cz, 0, ry + Math.PI / 2);
      const gab = new THREE.ExtrudeGeometry((() => {
        const q = new THREE.Shape(); q.moveTo(-wid / 2, 0); q.lineTo(wid / 2, 0); q.lineTo(0, rise - 0.3); q.lineTo(-wid / 2, 0); return q;
      })(), { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5);
      for (const a of [-len / 2 + 0.5, len / 2 - 0.5]) {
        const [x, z] = P2(a, 0);
        K.put(gab, col, 'matte', x, gTop + wallH, z, 0, ry + Math.PI / 2, 0, 1, 1.04, 1);
      }
    }
    // Two small round-headed windows a side, dark (judged).
    for (const sd of [-1, 1]) for (const a of [-len / 4, len / 4]) {
      const [x, z] = P2(a, sd * (wid / 2 + 0.52));
      K.put(arch(0.8, 1.6), DARK, 'matte', x, gTop + wallH * 0.45, z, 0, ry + (sd > 0 ? 0 : Math.PI));
    }
  };
  const arches = new Map<string, THREE.ShapeGeometry>();
  /** A round-headed opening's outline (foot at y = 0, facing +z). */
  function arch(w: number, h: number): THREE.ShapeGeometry {
    const key = `${w}/${h}`;
    let geo = arches.get(key);
    if (!geo) {
      const sh = new THREE.Shape();
      const spring = h - w / 2;
      sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, spring);
      sh.absarc(0, spring, w / 2, 0, Math.PI, false);
      sh.lineTo(-w / 2, 0);
      geo = new THREE.ShapeGeometry(sh, 6);
      arches.set(key, geo);
    }
    return geo;
  }

  // ============================ THE CURTAIN ============================
  const WALK = 3.6; // the wall-walk above the bailey side (about 5 m over the outside by the gate)
  const curtain = () => {
    if (P <= 4) {
      const h = () => WALK;
      run(WEST, { t: 2.2, col: LIME, seed: 11, h, crenel: true });
      run(NORTH, { t: 2.2, col: LIME, seed: 13, h, crenel: true });
      run(EAST, { t: 2.0, col: LIME, seed: 15, h, crenel: true });
      run(SOUTH, { t: 2.0, col: LIME, seed: 17, h, crenel: true });
      return;
    }
    // TODAY. The north wall stands near its full height, its battlements gone;
    // the west wall lower, and gone for its last 10 m to the keep; the south
    // curtain a low modern rebuild on the old line; the east side footings.
    run(NORTH, { t: 2.2, col: LIME_DK, seed: 13, h: (sv) => 3.0 + 0.9 * n1(sv / 6, 13) - (sv < 12 ? 1.2 : 0), jitter: 0.11 });
    run(WEST.slice(WEST_GAP), { t: 2.2, col: LIME_DK, seed: 11, h: ruinH(1.0, 2.6, 11), jitter: 0.11 });
    run(SOUTH, { t: 1.6, col: MODERN, seed: 17, h: ruinH(1.2, 1.9, 17) });
    run(EAST, { t: 1.8, col: LIME_DK, seed: 15, h: ruinH(0.4, 1.1, 15), jitter: 0.12 });
  };

  // The north wall's tower (12th century): it stands out less than 2 m.
  const northTower = () => {
    const { x0, x1 } = PLAN.northTower;
    const zOut = -16.9 - 1.1 - PEVERIL.northTowerProjM, zIn = -16.9 + 1.1 + 0.8;
    const lo = Math.min(g(x0, zOut), g(x1, zOut)) - 1.2;
    const gIn = Math.max(g(x0, zIn), g(x1, zIn));
    const top = P <= 4 ? gIn + WALK + 3.2 : gIn + WALK + 2.2;
    K.masonry(x1 - x0, zIn - zOut, (x0 + x1) / 2, (zIn + zOut) / 2, lo, top, P <= 4 ? LIME : LIME_DK, 0.55, 'matte', 31, 0, P <= 4 ? 0.07 : 0.11);
    if (P <= 4) {
      for (let q = 0; q < 3; q++) K.box(1.2, 0.9, 0.7, x0 + 1.2 + q * ((x1 - x0 - 2.4) / 2), top + 0.45, zOut + 0.35, LIME);
      for (const x of [x0 + 0.35, x1 - 0.35]) K.box(0.7, 0.9, 1.6, x, top + 0.45, zOut + 1.2, LIME);
      K.put(arch(0.5, 1.4), DARK, 'matte', (x0 + x1) / 2, top - 3, zOut - 0.03, 0, Math.PI);
    } else {
      // Broken back at one end (Wikipedia's photograph from the north).
      K.masonry(2.4, zIn - zOut, x1 - 1.2, (zIn + zOut) / 2, top - 0.5, top + 0.8, LIME_DK, 0.55, 'matte', 33, 0, 0.11);
    }
  };

  // The gatehouse (12th century), 7 m wide, its passage 2.5 m, at the north-east corner.
  const gatehouse = (kind: 'gate' | 'house' | 'stump') => {
    const [ax, az] = NORTH[NORTH.length - 1], [bx, bz] = EAST[0];
    const L = Math.hypot(bx - ax, bz - az);
    const ux = (bx - ax) / L, uz = (bz - az) / L; // along the wall
    const ox = uz, oz = -ux;                      // outward (east-north-east)
    const ry = Math.atan2(-uz, ux);
    const [cx, cz] = PLAN.gate;
    const depth = 7, gw = PEVERIL.gateWidthM, pw = PEVERIL.gatePassageM;
    const icx = cx - ox * 1.6, icz = cz - oz * 1.6; // the house stands mostly inside the wall line
    const gIn = Math.max(g(icx, icz), g(cx, cz));
    if (kind === 'gate') {
      // 1086: a plain gate through the wall (its form is not recorded).
      for (const sd of [-1, 1]) {
        const a = sd * (pw / 2 + (gw - pw) / 4);
        K.masonry((gw - pw) / 2, 2.2, cx + ux * a, cz + uz * a, gIn - 2, gIn + WALK, LIME, 0.55, 'matte', 41, ry);
      }
      K.box(pw, 2.8, 0.25, cx + ox * 0.6, gIn + 1.4, cz + oz * 0.6, TIMBER, 'matte', ry);
      return;
    }
    const lo = Math.min(g(cx + ox * 2, cz + oz * 2), g(icx - ox * 3, icz - oz * 3)) - 1.2;
    const top = kind === 'house' ? gIn + WALK + 4.2 : gIn + 1.4;
    for (const sd of [-1, 1]) {
      const a = sd * (pw / 2 + (gw - pw) / 4);
      K.masonry((gw - pw) / 2, depth, icx + ux * a, icz + uz * a, lo, kind === 'house' ? top : top - (sd > 0 ? 0.5 : 0), kind === 'house' ? LIME : LIME_DK, 0.55, 'matte', 43 + sd, ry, kind === 'house' ? 0.07 : 0.12);
    }
    if (kind === 'stump') return;
    // Over the passage, and the gate's leaves.
    K.masonry(pw + 0.2, depth, icx, icz, gIn + 3.4, top, LIME, 0.55, 'matte', 47, ry);
    K.box(pw, 3.2, 0.25, icx + ox * (depth / 2 - 0.8), gIn + 1.6, icz + oz * (depth / 2 - 0.8), TIMBER, 'matte', ry);
    K.put(arch(pw, 3.4), DARK, 'matte', icx + ox * (depth / 2 + 0.03), gIn, icz + oz * (depth / 2 + 0.03), 0, ry + Math.PI / 2);
    // Battlements round its top.
    for (let q = 0; q < 3; q++) for (const sd of [-1, 1]) {
      const a = (q - 1) * 2.4;
      K.box(1.1, 0.9, 0.6, icx + ux * a + ox * sd * (depth / 2 - 0.3), top + 0.45, icz + uz * a + oz * sd * (depth / 2 - 0.3), LIME, 'matte', ry);
    }
  };

  // The south curtain's two half-round towers (perhaps 13th century).
  const southTowers = (ruin: boolean) => {
    SOUTH_TOWERS.forEach(([x, z], i) => {
      // Push the drum out to the crag (lower) side, so half stands proud of the wall.
      let best: Pt = [x, z], low = Infinity;
      for (let a = 0; a < 12; a++) {
        const th = (a * Math.PI) / 6, px = x + Math.cos(th) * 1.4, pz = z + Math.sin(th) * 1.4, h = g(px, pz);
        if (h < low) { low = h; best = [px, pz]; }
      }
      const gIn = g(x, z) + 0.5;
      let lo = Infinity;
      for (let a = 0; a < 16; a++) lo = Math.min(lo, g(best[0] + Math.cos(a * 0.3927) * 2.9, best[1] + Math.sin(a * 0.3927) * 2.9));
      lo -= 1;
      const top = ruin ? gIn + 1.2 + i * 0.7 : gIn + WALK + 1.6;
      K.add(new THREE.CylinderGeometry(2.8, 2.9, top - lo, 14, Math.max(1, Math.round((top - lo) / 0.6))), ruin ? LIME_DK : LIME, 'matte',
        new THREE.Matrix4().makeTranslation(best[0], (top + lo) / 2, best[1]),
        (_t, c) => 1 + (rnd(Math.floor(c.y / 0.6) + i * 31, 5) - 0.5) * (ruin ? 0.22 : 0.14));
      if (!ruin) for (let q = 0; q < 6; q++) {
        const th = (q * Math.PI) / 3;
        K.box(1, 0.9, 0.6, best[0] + Math.cos(th) * 2.45, top + 0.45, best[1] + Math.sin(th) * 2.45, LIME, 'matte', -th + Math.PI / 2);
      }
    });
  };

  // ============================ THE KEEP (1175-77) ============================
  const KEEP = keepLevels();
  const H = PEVERIL.keepSideM / 2, TW = PEVERIL.keepWallM;
  const KRY = Math.PI / 2 - KB;
  /** A block in the keep's frame: u0..u1 (toward the NE face), v0..v1 (toward the SE face). */
  const kblock = (u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, col: string, course = 0.45, seed = 0, jitter = 0.06) => {
    const [x, z] = keepPoint((u0 + u1) / 2, (v0 + v1) / 2);
    K.masonry(u1 - u0, v1 - v0, x, z, y0, y1, col, course, 'matte', seed, KRY, jitter);
  };
  /** The keep's faces: outward bearing, and how a point a along it, `out` proud, sits. */
  const FACES = {
    NE: { u: 1, v: 0 }, SE: { u: 0, v: 1 }, SW: { u: -1, v: 0 }, NW: { u: 0, v: -1 },
  } as const;
  type FaceName = keyof typeof FACES;
  const onFace = (f: FaceName, a: number, out: number): Pt => {
    const { u, v } = FACES[f];
    // Along the face: (−v, u) in the keep's frame.
    return keepPoint(u * (H + out) - v * a, v * (H + out) + u * a);
  };
  const faceRy = (f: FaceName) => {
    const { u, v } = FACES[f];
    const bearing = KB + Math.atan2(v, u); // u is KB, v is KB + 90°
    return Math.PI - bearing;
  };
  const windowOn = (f: FaceName, a: number, y0: number, w: number, h: number) => {
    const [x, z] = onFace(f, a, 0.06);
    K.put(arch(w, h), DARK, 'matte', x, y0, z, 0, faceRy(f));
  };
  // The keep's foot: below the lowest ground within 2.5 m of its walls (the
  // crag falls away on its outer sides), so it never shows its underside.
  let foot = KEEP.low;
  for (let a = 0; a < 24; a++) {
    const th = (a / 24) * Math.PI * 2, r = (H + 2.5) * Math.SQRT2;
    const [x, z] = keepPoint(Math.max(-H - 2.5, Math.min(H + 2.5, Math.cos(th) * r)), Math.max(-H - 2.5, Math.min(H + 2.5, Math.sin(th) * r)));
    foot = Math.min(foot, g(x, z));
  }
  foot -= 1.5;
  const buildKeep = (state: 'roofed' | 'roofless' | 'ruin') => {
    const top = KEEP.parapet;
    const walk = top - 1.7;
    if (state !== 'ruin') {
      // Four walls round the hollow middle, faced in gritstone ashlar.
      kblock(H - TW, H, -H, H, foot, walk, GRIT, 0.45, 1);
      kblock(-H, -H + TW, -H, H, foot, walk, GRIT, 0.45, 2);
      kblock(-H + TW, H - TW, H - TW, H, foot, walk, GRIT, 0.45, 3);
      kblock(-H + TW, H - TW, -H, -H + TW, foot, walk, GRIT, 0.45, 4);
      // A chamfered plinth, and flat clasping pilasters at the corners (Norman).
      kblock(-H - 0.35, H + 0.35, -H - 0.35, H + 0.35, foot, KEEP.high + 0.9, GRIT_LT, 0.45, 5, 0.04);
      for (const su of [-1, 1]) for (const sv of [-1, 1]) {
        kblock(su > 0 ? H - 1.8 : -H - 0.3, su > 0 ? H + 0.3 : -H + 1.8, sv > 0 ? H - 0.3 : -H - 0.3, sv > 0 ? H + 0.3 : -H + 0.3, foot, walk + 0.6, GRIT_LT, 0.45, 6, 0.03);
        kblock(su > 0 ? H - 0.3 : -H - 0.3, su > 0 ? H + 0.3 : -H + 0.3, sv > 0 ? H - 1.8 : -H - 0.3, sv > 0 ? H + 0.3 : -H + 1.8, foot, walk + 0.6, GRIT_LT, 0.45, 7, 0.03);
      }
      // The parapet and its battlements, to 15 m over the lowest foot.
      for (const f of ['NE', 'SE', 'SW', 'NW'] as const) {
        const { u, v } = FACES[f];
        const ru = u !== 0, s = u + v;
        if (ru) kblock(s > 0 ? H - 0.7 : -H, s > 0 ? H : -H + 0.7, -H, H, walk, walk + 0.8, GRIT_LT, 0.4, 8);
        else kblock(-H, H, s > 0 ? H - 0.7 : -H, s > 0 ? H : -H + 0.7, walk, walk + 0.8, GRIT_LT, 0.4, 8);
        for (let q = -2; q <= 2; q++) {
          const a = q * 2.3;
          if (ru) kblock(s > 0 ? H - 0.7 : -H, s > 0 ? H : -H + 0.7, a - 0.6, a + 0.6, walk + 0.8, top, GRIT_LT, 0.4, 9);
          else kblock(a - 0.6, a + 0.6, s > 0 ? H - 0.7 : -H, s > 0 ? H : -H + 0.7, walk + 0.8, top, GRIT_LT, 0.4, 9);
        }
      }
      if (state === 'roofed') {
        // A low lead roof inside the parapet (judged), its ridge below the merlons.
        const r = (H - 0.7) * Math.SQRT2;
        const [x, z] = keepPoint(0, 0);
        K.put(new THREE.ConeGeometry(r, 2.4, 4, 1), LEAD, 'matte', x, walk - 0.6 + 1.2, z, 0, KRY + Math.PI / 4);
      } else {
        // Roofless: a dark well inside the walls.
        const [x, z] = keepPoint(0, 0);
        K.box(2 * (H - TW) + 0.1, 0.2, 2 * (H - TW) + 0.1, x, KEEP.low + 0.3, z, '#3a352e', 'matte', KRY);
      }
      // The garderobe projection on the south-east face.
      kblock(-1.4 - 2.6, -1.4, H, H + 1.1, foot, walk - 0.4, GRIT, 0.45, 10);
    } else {
      // TODAY: roofless, floors gone. The south-east face keeps its ashlar (the
      // slope saved it); the other three show their rubble core, the corners
      // standing highest, the wall-tops broken between them.
      // How far each face's top has fallen in its middle (m): least on the
      // faced south-east side, most on the stripped south-west and north-west.
      const sag: Record<FaceName, number> = { NE: 2.4, SE: 0.9, SW: 3.4, NW: 3.0 };
      const N = 11;
      (['NE', 'SE', 'SW', 'NW'] as const).forEach((f, fi) => {
        const { u, v } = FACES[f];
        const ru = u !== 0, s = u + v;
        const ashlar = f === 'SE';
        // The wall's span along its face: the NE/SW walls run the full side,
        // the SE/NW walls fit between them.
        const a0 = ru ? -H : -H + TW, a1 = ru ? H : H - TW;
        for (let c = 0; c < N; c++) {
          const b0 = a0 + ((a1 - a0) * c) / N, b1 = a0 + ((a1 - a0) * (c + 1)) / N;
          const t = (c + 0.5) / N;
          // A broken profile: the corners stand highest, the middle has sagged,
          // and every stretch is a little ragged.
          const drop = sag[f] * Math.pow(Math.sin(Math.PI * t), 0.7) * (0.75 + 0.5 * rnd(c, 40 + fi)) + rnd(c, 50 + fi) * 0.5;
          const y1 = top - drop;
          const col = ashlar ? GRIT : CORE;
          if (ru) kblock(s > 0 ? H - TW : -H, s > 0 ? H : -H + TW, b0, b1, foot, y1, col, ashlar ? 0.45 : 0.5, 20 + c + fi * 11, ashlar ? 0.06 : 0.13);
          else kblock(b0, b1, s > 0 ? H - TW : -H, s > 0 ? H : -H + TW, foot, y1, col, ashlar ? 0.45 : 0.5, 20 + c + fi * 11, ashlar ? 0.06 : 0.13);
        }
      });
      // The plinth survives only under the ashlar face; corner pilasters there too.
      kblock(-H - 0.1, H + 0.1, H - 0.2, H + 0.35, foot, KEEP.high + 0.9, GRIT_LT, 0.45, 5, 0.05);
      for (const su of [-1, 1]) kblock(su > 0 ? H - 1.8 : -H - 0.3, su > 0 ? H + 0.3 : -H + 1.8, H - 0.3, H + 0.3, foot, top - 0.6, GRIT_LT, 0.45, 6, 0.04);
      // The garderobe projection, faced, on the south-east face.
      kblock(-1.4 - 2.6, -1.4, H, H + 1.1, foot, top - 2.4, GRIT, 0.45, 10);
      // The dark well of the roofless inside.
      const [x, z] = keepPoint(0, 0);
      K.box(2 * (H - TW) + 0.1, 0.2, 2 * (H - TW) + 0.1, x, KEEP.low + 0.3, z, '#3a352e', 'matte', KRY);
    }
    // Small round-headed windows (judged from the photographs): two on the first
    // floor, one above, and a slit to the basement on the low sides.
    for (const f of ['NE', 'SE', 'SW', 'NW'] as const) {
      const base = KEEP.low;
      windowOn(f, -2.0, base + 5.2, 0.7, 1.6);
      windowOn(f, 2.0, base + 5.2, 0.7, 1.6);
      windowOn(f, f === 'NW' || f === 'NE' ? 1.2 : -1.2, base + 9.4, 0.6, 1.3);
      if (f === 'NW' || f === 'NE') windowOn(f, -0.4, base + 1.6, 0.25, 1.1);
    }
  };

  // ============================ BUILDINGS INSIDE ============================
  const [ohA, ohB] = OLD_HALL;
  const ohLen = Math.hypot(ohB[0] - ohA[0], ohB[1] - ohA[1]);
  const ohRy = Math.atan2(-(ohB[1] - ohA[1]), ohB[0] - ohA[0]);
  // The hall lies on the curtain side (south) of OSM's north wall line.
  const ohN: Pt = [Math.sin(ohRy), Math.cos(ohRy)];
  const OH_W = 7.4;
  const ohC: Pt = [(ohA[0] + ohB[0]) / 2 + ohN[0] * (OH_W / 2), (ohA[1] + ohB[1]) / 2 + ohN[1] * (OH_W / 2)];
  const oldHall = (state: 'roofed' | 'roofless' | 'footing') => {
    if (state === 'footing') building(ohC[0], ohC[1], ohLen, OH_W, ohRy, 0, { footing: 0.7, seed: 51 });
    else building(ohC[0], ohC[1], ohLen, OH_W, ohRy, 4.2, { roof: state === 'roofed', seed: 51 });
  };
  const chapel = (state: 'roofed' | 'roofless' | 'footing') => {
    const { x0, x1, zN, zS } = CHAPEL;
    const cx = (x0 + x1) / 2, cz = (zN + zS) / 2;
    if (state === 'footing') building(cx, cz, x1 - x0, zS - zN, 0, 0, { footing: 0.6, seed: 61 });
    else building(cx, cz, x1 - x0, zS - zN, 0, 5, { roof: state === 'roofed', seed: 61 });
  };
  const newHall = (state: 'roofed' | 'roofless' | 'footing') => {
    const { x0, x1, zN, zS } = NEW_HALL;
    const kx1 = x1 + 10; // the kitchen east of it (judged)
    if (state === 'footing') {
      // OSM's footing at its west end stands highest; the rest is low.
      building((x0 + x1) / 2, (zN + zS) / 2, x1 - x0, zS - zN, 0, 0, { footing: 0.5, seed: 71 });
      run([[x0, zN], [x0, zS]], { t: 1.3, col: LIME_DK, seed: 73, h: () => 1.1, jitter: 0.12 });
      return;
    }
    building((x0 + x1) / 2, (zN + zS) / 2 + 0.6, x1 - x0, zS - zN - 1.2, 0, 6, { roof: state === 'roofed', seed: 71 });
    building((x1 + kx1) / 2, (zN + zS) / 2 + 0.6, kx1 - x1 - 0.4, zS - zN - 1.2, 0, 4, { roof: state === 'roofed', seed: 75 });
  };
  /** The range against the west wall (probably apartments; outline judged). */
  const westRange = (state: 'roofed' | 'roofless') => {
    const [ax, az] = WEST[2], [bx, bz] = WEST[1];
    const ry = Math.atan2(-(bz - az), bx - ax);
    const L = Math.hypot(bx - ax, bz - az) - 2;
    const nx = Math.sin(ry), nz = Math.cos(ry); // into the bailey (east)
    const s = (nx > 0 ? 1 : -1) * 4.4;
    building((ax + bx) / 2 + nx * s, (az + bz) / 2 + nz * s, L, 6, ry, 5, { roof: state === 'roofed', seed: 81 });
  };
  const yard = (ruin: boolean) => run(YARD, { t: 1.2, col: ruin ? LIME_DK : LIME, seed: 91, h: ruin ? ruinH(0.4, 0.9, 91) : () => 2.4, jitter: ruin ? 0.12 : 0.07 });

  // ============================ FALLEN STONE (today) ============================
  /** A few blocks lying half sunk close under the walls they fell from (the
   * Captain's law: aged, not blown up). */
  const fallen = (cx: number, cz: number, n: number, spread: number, seed: number, col: string) => {
    for (let i = 0; i < n; i++) {
      const a = rnd(i, seed) * Math.PI * 2, r = Math.sqrt(rnd(i, seed + 1)) * spread;
      const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, s = 0.5 + rnd(i, seed + 2) * 0.7;
      K.put(new THREE.BoxGeometry(s * 1.3, s * 0.7, s), col, 'matte', x, g(x, z) + s * 0.12, z, (rnd(i, seed + 3) - 0.5) * 0.5, a, (rnd(i, seed + 4) - 0.5) * 0.4);
    }
  };

  // ============================ THE STAGES ============================
  if (P === 1) {
    // 1086: the Norman castle, walled in stone from the first; the gate a plain
    // opening; an old hall against the south wall. No keep yet.
    curtain();
    gatehouse('gate');
    oldHall('roofed');
  } else if (P === 2) {
    // 1176: Henry II's keep (1175-77), the north wall's tower, the gatehouse.
    curtain();
    northTower();
    gatehouse('house');
    buildKeep('roofed');
    oldHall('roofed');
  } else if (P === 3) {
    // By 1300: complete. The south towers, the chapel, the new hall and kitchen,
    // the west range, the yard by the gate.
    curtain();
    northTower();
    gatehouse('house');
    southTowers(false);
    buildKeep('roofed');
    oldHall('roofed');
    chapel('roofed');
    newHall('roofed');
    westRange('roofed');
    yard(false);
  } else if (P === 4) {
    // 1374: the lead stripped for Pontefract: every roof gone, the walls stand.
    curtain();
    northTower();
    gatehouse('house');
    southTowers(false);
    buildKeep('roofless');
    oldHall('roofless');
    chapel('roofless');
    newHall('roofless');
    westRange('roofless');
    yard(false);
  } else {
    // 1609 to today: the ruin as it stands.
    curtain();
    northTower();
    gatehouse('stump');
    southTowers(true);
    buildKeep('ruin');
    oldHall('footing');
    chapel('footing');
    newHall('footing');
    yard(true);
    // Stone that fell lies close under the keep and the broken west wall.
    fallen(...keepPoint(-H - 2.5, -2), 7, 2.5, 101, CORE);
    fallen(...keepPoint(0, -H - 2.2), 5, 2.0, 103, CORE);
    const [wx, wz] = WEST[0];
    fallen(wx - 3, wz - 4, 6, 3, 105, LIME_DK);
  }

  for (const m of K.flush(root)) m.userData.peverilStage = P;
}

/** Roughly where woods grow (judged by eye, decoration only: viewer-only, never on
 * the globe): the gorge to the west and the slopes to the north-east. */
function isWood(x: number, z: number): boolean {
  if (x < -40 && z < 52) return true;           // the Peak Cavern gorge's wooded side
  if (x < -30 && z > 40 && z < 70) return x < -36; // down to the cave mouth
  if (x > 36 && x < 80 && z > -55 && z < 14) return true; // the north-east slope and the gate's trees
  return false;
}
