import * as THREE from 'three';
import { Kit, rnd } from './wonderKit';

/**
 * The White House, Washington, D.C., through its history: James Hoban's house
 * (1792-1800) to the building as it stands on 11 Dec 2026, with the old East
 * Wing gone and the new East Wing (the State Ballroom) under construction.
 * A REPRESENTATION, in true metres.
 *
 * WHY ITS OWN MODEL. There was no White House pin and no 3D for it (the only
 * "White House" on the globe is the town in Tennessee, q2787872, left alone).
 * No generic archetype shows a Palladian house with two porticoes and its wings.
 *
 * SOURCES (read 11 Dec 2026; the primary sites, whitehousehistory.org, nps.gov,
 * loc.gov, ncpc.gov and whitehouse.gov, could not be reached from the job's
 * sandbox, so these are what could be read):
 *  - PLAN: OpenStreetMap (© OpenStreetMap contributors, ODbL), as published,
 *    read from the Overture Maps release 2026-11-18.0 copy: relation 19761182
 *    "White House" and its parts (the main block 52.2 m by 26.6 m, its long
 *    walls due east-west; the North Portico 16.3 m wide and 12.9 m deep; the
 *    South Portico's bow and colonnade to 7.5 m beyond the south wall;
 *    building:part heights 18 m to the parapet and 21 m to the roof above the
 *    north ground, chimneys 23 m), relation 19761232 "The West Wing" and its
 *    parts (heights 7-10 m, the Oval Office 9 m), way 238241017 "West
 *    Colonnade", and way 1536631257 "State Ballroom" (edited 26 Oct 2026: the
 *    new East Wing's outline, about 4,430 m2, from the East Colonnade's line to
 *    107 m east and 90 m south). The model's origin is the main block's
 *    centroid, 38.897674 N, 77.036553 W.
 *  - HEIGHT: Wikidata Q35525 gives 21.33 m (70 ft), the south front; the north
 *    front stands about 60 ft above its higher ground. AWS Terrain Tiles (z15)
 *    show the ground falling about 2.8 m from the north lawn to the south lawn
 *    at the house, and about 2 m more to the new wing's south end.
 *  - HISTORY: Wikipedia, "White House" and "White House State Ballroom" (read
 *    as their PDFs, 11 Dec 2026), and the reports they cite. The cornerstone
 *    13 Oct 1792; walls of Aquia Creek sandstone (some say stone from Brac;
 *    researchers place that in 1902); whitewashed in 1798 (White House
 *    Historical Association, as quoted in search results); John Adams moved in
 *    1 Nov 1800; burned by British forces 24 Aug 1814, only the outer walls
 *    left, and most of them rebuilt (parts of the south wall kept); rebuilt
 *    1815-17 (Monroe moved in Oct 1817); the South Portico 1824; the North
 *    Portico 1829-30 (sources give 1829 or 1830); the West Wing and the East
 *    entrance 1902 (McKim, Mead & White); the first Oval Office 1909; the third
 *    floor 1927; the West Wing's second storey and today's Oval Office in the
 *    1930s (1934); the East Wing's second storey 1942; the Truman Balcony 1948
 *    (one Wikipedia section says 1946); the Truman reconstruction 1949-52, the
 *    inside taken out and rebuilt on a steel frame within the old walls; the
 *    East Wing pulled down from 20 Oct 2025; the new wing's last steel beam
 *    4 Nov 2026 (CBS News, Dezeen, Reuters, as found by search).
 *
 * NOT SOURCED, so judged (say so wherever this is shown):
 *  - Window and column details, the roof's pitch before 1927, the chimneys'
 *    sizes. The North Portico is drawn with eight columns, the South Portico
 *    with six on its curve.
 *  - The old East Wing's outline (OSM no longer maps it): about 25 m by 36 m,
 *    against the end of the East Colonnade, judged from photographs; its 1902
 *    form (one storey) is drawn smaller still. The 1902 West Wing is drawn as a
 *    one-storey block on the core of today's wing.
 *  - The Truman reconstruction is drawn without its roof so the steel frame
 *    inside shows; whether the roof was kept is not in the sources read.
 *  - THE NEW EAST WING IS A MASSING, NOT A SURVEY AND NOT THE FINISHED DESIGN:
 *    the steel frame of what is reported built (topped out on 4 Nov 2026), on
 *    the OSM outline, to the residence's parapet height (the plans give 60 ft
 *    on the north side and 70 ft on the south). The concrete cores and the two
 *    cranes are placed from photographs. Nothing unbuilt is drawn: no columns
 *    (the first went up in early Dec 2026), no stone, no windows, no interior.
 *
 * FRAME. Metres; x east, z SOUTH (real north is -Z), y up. Authored north-up,
 * so the fit's facing is 0. y = 0 is the lowest ground (the new wing's south
 * end); the south lawn at the house is G, the north lawn NG. The house stands
 * on a hidden foundation from y = 0 (the globe's ground covers it).
 *
 * THROUGH TIME (buildFrac). The globe ships SEVEN of these as .glb files
 * (stages 2, 3, 5, 6, 9, 10 and 11: the fleet's piece budget); the others stay
 * in the builder for the workshop. Dates in lib/stageTable.ts:
 *   1  < 0.15   1792: the walls rising
 *   2  < 0.25   1800: Hoban's house (and again from 1817, rebuilt)
 *   3  < 0.35   1814: burned, a roofless shell
 *   4  < 0.45   1824: the South Portico
 *   5  < 0.55   1830: the North Portico too
 *   6  < 0.65   1902: Roosevelt's West Wing, East entrance and colonnades
 *   7  < 0.75   1942: the East Wing's second storey (with the 1927 third floor
 *                     and the 1934 West Wing)
 *   8  < 0.85   1949: the Truman reconstruction (gutted, a steel frame inside)
 *   9  < 0.925  1952-2025: the house as rebuilt, with the Truman Balcony
 *  10  < 0.975  2025: the East Wing pulled down, the site dug out
 *  11  >= 0.975 2026: the new wing's steel frame topped out (11 Dec 2026)
 */

/** The real figures the model is built to (sources above). */
export const WH = {
  /** The model's origin: the main block's OSM centroid. */
  lat: 38.897674,
  lon: -77.036553,
  /** The south front, ground to the top of the balustrade: 70 ft (Wikidata Q35525). */
  southFrontM: 21.33,
  /** Window bays along each long front. */
  bays: 11,
} as const;

/** The plan (metres, origin at the centroid; OSM). */
export const PLAN = {
  /** The main block's walls. */
  X0: -26.1, X1: 26.1, ZN: -13.5, ZS: 13.0,
  /** The North Portico. */
  NPX0: -7.8, NPX1: 8.5, NPZ: -26.4,
  /** The South Portico's ellipse: its middle, half-width and depth. */
  SPX: -0.15, SPA: 9.45, SPB: 7.5,
  /** The south lawn at the house, and the north lawn, above y = 0. */
  G: 2.0, NG: 4.8,
} as const;

/** The new East Wing (OSM way 1536631257, 'State Ballroom'), going round. */
export const NEW_WING: Array<[number, number]> = [
  [26.1, -3.1], [64.4, -3.5], [64.4, -5.2], [72.1, -5.3], [72.2, -10.0], [99.1, -10.2], [99.1, -5.5],
  [104.9, -5.5], [104.9, -4.0], [106.9, -3.9], [107.0, 24.3], [103.0, 24.2], [103.4, 90.0], [65.8, 89.9],
  [64.7, 11.2], [26.1, 11.5],
];

/** The new wing's frame as three boxes (inside the OSM outline). */
export const WING_BOXES = {
  link: { x0: 26.3, x1: 64.4, z0: -3.1, z1: 11.2 },
  north: { x0: 64.6, x1: 106.8, z0: -9.9, z1: 24.2 },
  south: { x0: 65.9, x1: 103.2, z0: 24.2, z1: 89.8 },
} as const;

/** The old East Wing (1942-2025), judged (see above). */
export const OLD_EAST_WING = { x0: 64.5, x1: 89.0, z0: -9.0, z1: 27.0 } as const;

/** An invisible pad: the same fit box in every stage (metres). */
export const WH_PAD = { x0: -112, x1: 111, z0: -28, z1: 94 } as const;

/** Heights above y = 0 (metres). */
export const LEVELS = (() => {
  const G = PLAN.G;
  return {
    sf: G + 4.9,   // the State Floor's line (top of the rusticated ground floor)
    f2: G + 11.9,  // the second floor
    ent: G + 17.4, // the entablature's foot
    cor: G + 19.6, // the cornice's top, the balustrade's foot
    par: G + WH.southFrontM, // the balustrade's top
  };
})();

/** The stage (1-11) for a build fraction. */
export function whStage(buildFrac: number | undefined): number {
  const f = buildFrac ?? 1;
  const cuts = [0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.925, 0.975];
  const i = cuts.findIndex((c) => f < c);
  return i < 0 ? 11 : i + 1;
}

/** The fit's width: the pad's longer side (east-west). */
export function whFitWidthM(): number {
  return Math.max(WH_PAD.x1 - WH_PAD.x0, WH_PAD.z1 - WH_PAD.z0);
}

export function buildWhiteHouse(group: THREE.Group, buildFrac: number | undefined): void {
  const U = 0.1; // metres → model units
  const P = whStage(buildFrac);
  const { X0, X1, ZN, ZS, NPX0, NPX1, NPZ, SPX, SPA, SPB, G, NG } = PLAN;
  const L = LEVELS;

  const root = new THREE.Group();
  root.scale.setScalar(U);
  group.add(root);

  // One fit box in every stage: an invisible, viewer-only pad (MODELLER-CRAFT).
  {
    const { x0, x1, z0, z1 } = WH_PAD;
    const pad = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.1, z1 - z0), new THREE.MeshBasicMaterial());
    pad.position.set((x0 + x1) / 2, -0.05, (z0 + z1) / 2);
    pad.visible = false;
    pad.userData.viewerOnly = true;
    root.add(pad);
  }

  const K = new Kit();
  // ============================ COLOURS ============================
  const SAND = '#c8ab84';     // raw Aquia Creek sandstone (1792)
  const LIME = '#ece5d3';     // the early whitewash (warmer)
  const WHITE = '#f1efe9';    // the painted walls
  const WHITE_DK = '#dcd8cf'; // rusticated ground floor, shaded parts
  const TRIM = '#fbfaf6';     // cornice, columns, balustrades
  const SOOT = '#3b3733';     // fire-blackened stone
  const CHAR = '#26221f';
  const FOUND = '#8d877b';    // foundations (below the lawn)
  const ROOF = '#7b8084';     // slate / lead roofs
  const ROOF_DK = '#62676b';
  const GLASS = '#2c323a';
  const DOOR = '#3a3029';
  const TIMBER = '#8a6a42', PLANK = '#a5855a', EARTH = '#6f5b45';
  const STEEL = '#6b6560';    // structural steel (2026)
  const PRIMER = '#8b4a32';   // red-primed steel (1949-52)
  const CONCRETE = '#b9b6ae';
  const DECK = '#9c9a94';
  const CRANE = '#e9e6dc';
  const MACHINE = '#d7a522';
  const HOARD = '#e4e2dc';

  // ============================ HELPERS ============================
  /** A box between x0..x1, y0..y1, z0..z1. */
  const B = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, col: string) =>
    K.box(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, col);
  /** Coursed walling between x0..x1, y0..y1, z0..z1. */
  const M = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, col: string, course = 0.6, seed = 0, jitter = 0.05) =>
    K.masonry(Math.abs(x1 - x0), Math.abs(z1 - z0), (x0 + x1) / 2, (z0 + z1) / 2, y0, y1, col, course, 'matte', seed, 0, jitter);
  /** A band round a plan (four strips `t` wide inside the outline), so a hollow shell stays open. */
  const R = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, t: number, col: string) => {
    B(x0, x1, y0, y1, z0, z0 + t, col);
    B(x0, x1, y0, y1, z1 - t, z1, col);
    B(x0, x0 + t, y0, y1, z0 + t, z1 - t, col);
    B(x1 - t, x1, y0, y1, z0 + t, z1 - t, col);
  };
  /** A box on a wall face: centre (x, z) on the face, outward bearing ry (normal (sin ry, cos ry)), `out` proud. */
  const onFace = (x: number, z: number, ry: number, y0: number, w: number, h: number, d: number, out: number, col: string) =>
    K.box(w, h, d, x + Math.sin(ry) * out, y0 + h / 2, z + Math.cos(ry) * out, col, 'matte', ry);
  /** A window: a light frame and the dark glass standing proud of it. */
  const win = (x: number, z: number, ry: number, y0: number, w: number, h: number, frame = TRIM, glass = GLASS) => {
    onFace(x, z, ry, y0 - 0.15, w + 0.45, h + 0.3, 0.2, 0.05, frame);
    onFace(x, z, ry, y0, w, h, 0.3, 0.12, glass);
  };
  /** A window head: a triangular pediment, or a segmental one (alternating on the State Floor). */
  const triGeo = new THREE.ExtrudeGeometry(
    (() => { const s = new THREE.Shape(); s.moveTo(-1, 0); s.lineTo(1, 0); s.lineTo(0, 1); s.lineTo(-1, 0); return s; })(),
    { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5);
  const segGeo = new THREE.ExtrudeGeometry(
    (() => {
      // A chord of 2 and a rise of 0.45: R = (1 + 0.2025) / 0.9.
      const s = new THREE.Shape(), R = 1.2025 / 0.9, cy = 0.45 - R, a0 = Math.atan2(-cy, 1);
      s.moveTo(-1, 0); s.lineTo(1, 0); s.absarc(0, cy, R, a0, Math.PI - a0, false); s.lineTo(-1, 0); return s;
    })(), { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5);
  const head = (x: number, z: number, ry: number, y: number, w: number, kind: 'tri' | 'seg' | 'flat', col = TRIM) => {
    const hw = w / 2 + 0.4;
    const px = x + Math.sin(ry) * 0.2, pz = z + Math.cos(ry) * 0.2;
    K.box(w + 0.8, 0.22, 0.45, px, y + 0.11, pz, col, 'matte', ry);
    if (kind === 'flat') return;
    K.put(kind === 'tri' ? triGeo : segGeo, col, 'matte', px, y + 0.22, pz, 0, ry, 0, hw, kind === 'tri' ? 0.75 : 1, 0.4);
  };
  /** A hipped roof over x0..x1, z0..z1 from y0, `h` high (ridge along the longer side). */
  const hipRoof = (x0: number, x1: number, z0: number, z1: number, y0: number, h: number, col: string) => {
    const alongX = x1 - x0 >= z1 - z0;
    const half = alongX ? (z1 - z0) / 2 : (x1 - x0) / 2;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const r0: [number, number, number] = alongX ? [x0 + half, y0 + h, cz] : [cx, y0 + h, z0 + half];
    const r1: [number, number, number] = alongX ? [x1 - half, y0 + h, cz] : [cx, y0 + h, z1 - half];
    const a: [number, number, number] = [x0, y0, z0], b: [number, number, number] = [x1, y0, z0];
    const c: [number, number, number] = [x1, y0, z1], d: [number, number, number] = [x0, y0, z1];
    const tris = alongX
      ? [[a, r0, r1], [a, r1, b], [d, c, r1], [d, r1, r0], [a, d, r0], [b, r1, c]]
      : [[a, r0, b], [d, r0, a], [d, r1, r0], [c, r1, d], [b, r0, r1], [b, r1, c]];
    const pos: number[] = [];
    for (const t of tris) for (const p of t) pos.push(...p);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    // Make every face look outward (up): flip a triangle whose normal points down.
    const n = geo.getAttribute('normal');
    for (let i = 0; i < n.count; i += 3) if (n.getY(i) < 0) {
      for (let k = 0; k < 3; k++) { const j = i * 3 + k; const t = pos[j]; pos[j] = pos[j + 3]; pos[j + 3] = t; }
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    K.add(geo, col, 'matte');
  };
  /** A balustrade along a straight run: plinth, balusters, rail (balusters every `step` m). */
  const balustrade = (x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, col = TRIM, step = 0.55, gaps?: (t: number) => boolean) => {
    const len = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(z1 - z0, x1 - x0);
    const n = Math.max(1, Math.floor(len / step));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      if (gaps?.(t)) continue;
      K.box(0.2, y1 - y0 - 0.45, 0.2, x0 + (x1 - x0) * t, (y0 + 0.25 + y1 - 0.2) / 2, z0 + (z1 - z0) * t, col);
    }
    if (gaps) {
      // A broken parapet: the rail and plinth only where the balusters stand.
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        if (gaps(t)) continue;
        const cx = x0 + (x1 - x0) * t, cz = z0 + (z1 - z0) * t;
        K.box(len / n + 0.02, 0.25, 0.45, cx, y0 + 0.125, cz, col, 'matte', -ry);
        K.box(len / n + 0.02, 0.2, 0.5, cx, y1 - 0.1, cz, col, 'matte', -ry);
      }
      return;
    }
    K.box(len, 0.25, 0.45, (x0 + x1) / 2, y0 + 0.125, (z0 + z1) / 2, col, 'matte', -ry);
    K.box(len + 0.05, 0.2, 0.5, (x0 + x1) / 2, y1 - 0.1, (z0 + z1) / 2, col, 'matte', -ry);
  };
  /** Builders' scaffolding along a wall line, h high (poles and two plank decks). */
  const scaffold = (x0: number, z0: number, x1: number, z1: number, h: number, pole = TIMBER, deck = PLANK) => {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(len / 3));
    const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      K.box(0.2, h + 1, 0.2, x0 + (x1 - x0) * t, (h + 1) / 2, z0 + (z1 - z0) * t, pole);
    }
    for (const lv of [0.5, 1]) {
      K.box(alongX ? len : 1.3, 0.12, alongX ? 1.3 : len, (x0 + x1) / 2, h * lv, (z0 + z1) / 2, deck);
    }
  };
  /** A column with a base and a plain (Ionic-like) capital. */
  const column = (x: number, z: number, y0: number, y1: number, r: number, col = TRIM) => {
    K.box(r * 2.5, 0.4, r * 2.5, x, y0 + 0.2, z, col);
    K.column(x, z, y0 + 0.4, y1 - y0 - 0.4, r, col, 'matte', col, 14);
  };
  /** A half-ellipse slab (the South Portico's floor, roof, balcony), y0..y1, about (cx, cz). */
  const halfEllipse = (cx: number, cz: number, a: number, b: number, y0: number, y1: number, col: string) => {
    const s = new THREE.Shape();
    // From angle π round to 2π: the half with y < 0 (three.js's 'clockwise' π → 0 is the other half).
    s.moveTo(-a, 0);
    s.absellipse(0, 0, a, b, Math.PI, 2 * Math.PI, false);
    s.lineTo(-a, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false, curveSegments: 20 });
    // Turned flat: the depth goes up, and the shape's -y half (drawn above) lies toward +z, the south.
    g.rotateX(-Math.PI / 2);
    K.put(g, col, 'matte', cx, y0, cz);
  };

  // ============================ THE HOUSE ============================
  type Wall = 'raw' | 'lime' | 'white' | 'burnt';
  interface HouseOpts {
    wall: Wall;
    /** Top of the walls (lower while rising). */
    top: number;
    /** A hollow shell (rising, burned, gutted) instead of a solid block. */
    shell: boolean;
    roof: 'none' | 'low' | 'third';
    sPortico: boolean;
    nPortico: boolean;
    balcony: boolean;
  }
  const BAYW = (X1 - X0) / WH.bays;
  const northX = Array.from({ length: WH.bays }, (_, i) => X0 + BAYW * (i + 0.5));
  // The south front: four bays each side of the three-window bow.
  const southX = [-20.7, -16.1, -11.5, -6.9, 6.9, 11.5, 16.1, 20.7].map((x) => x + SPX);
  // The bow: half an ellipse 9.2 m across and 2.3 m deep (OSM).
  const BOWA = 4.6, BOWB = 2.3;
  const house = (o: HouseOpts) => {
    const col = o.wall === 'raw' ? SAND : o.wall === 'lime' ? LIME : o.wall === 'burnt' ? WHITE_DK : WHITE;
    const rust = o.wall === 'raw' ? '#b99a72' : o.wall === 'burnt' ? '#c9c3b6' : WHITE_DK;
    const trim = o.wall === 'raw' ? '#d3b893' : o.wall === 'burnt' ? '#d8d2c6' : TRIM;
    const done = o.top >= L.ent;
    // Foundations, under the lawn (the globe's ground hides them).
    B(X0 - 0.3, X1 + 0.3, 0, G, ZN - 0.3, ZS + 0.3, FOUND);
    // The walls.
    const wTop = Math.min(o.top, L.ent);
    if (o.shell) {
      const t = 0.9;
      M(X0, X1, G, wTop, ZN, ZN + t, col, 0.6, 1);
      M(X0, X1, G, wTop, ZS - t, ZS, col, 0.6, 2);
      M(X0, X0 + t, G, wTop, ZN + t, ZS - t, col, 0.6, 3);
      M(X1 - t, X1, G, wTop, ZN + t, ZS - t, col, 0.6, 4);
      // The cellar floor inside.
      B(X0 + t, X1 - t, G - 0.6, G - 0.4, ZN + t, ZS - t, o.wall === 'burnt' ? CHAR : EARTH);
      // Burned: the inner faces blackened by the fire.
      if (o.wall === 'burnt') R(X0 + t - 0.06, X1 - t + 0.06, G - 0.4, wTop - 0.6, ZN + t - 0.06, ZS - t + 0.06, 0.08, SOOT);
    } else {
      M(X0, X1, G, wTop, ZN, ZS, col, 0.6, 1, 0.025);
    }
    // The bow on the south front (part of Hoban's plan).
    {
      const bow = new THREE.CylinderGeometry(BOWA, BOWA, wTop - G, 24, 1, false, -Math.PI / 2, Math.PI);
      K.put(bow, col, 'matte', SPX, (G + wTop) / 2, ZS, 0, 0, 0, 1, 1, BOWB / BOWA);
    }
    // The rusticated ground floor (south and the ends), a whisker proud.
    if (wTop > L.sf) {
      M(X0 - 0.12, X1 + 0.12, G, L.sf, ZS - 1, ZS + 0.12, rust, 0.55, 5, 0.1);
      M(X0 - 0.12, X0 + 1, G, L.sf, ZN + 1, ZS - 1, rust, 0.55, 6, 0.1);
      M(X1 - 1, X1 + 0.12, G, L.sf, ZN + 1, ZS - 1, rust, 0.55, 7, 0.1);
      // The belt course at the State Floor.
      R(X0 - 0.2, X1 + 0.2, L.sf - 0.1, L.sf + 0.25, ZN - 0.2, ZS + 0.2, 1.1, trim);
    }
    const burnt = o.wall === 'burnt';
    const glass = burnt ? CHAR : GLASS;
    // ---- windows ----
    const floors: Array<{ y: number; h: number; kind: 'state' | 'second' | 'ground' }> = [
      { y: G + 1.0, h: 2.5, kind: 'ground' },
      { y: L.sf + 1.3, h: 3.7, kind: 'state' },
      { y: L.f2 + 0.9, h: 2.9, kind: 'second' },
    ];
    const W = 1.7;
    for (const f of floors) {
      if (f.y + f.h > wTop + 0.01) continue;
      // North front (the ground floor is below the north lawn, in an areaway).
      northX.forEach((x, i) => {
        if (f.kind === 'ground' && !o.shell) return;
        if (f.kind === 'state' && i === 5) {
          // The north door with its fanlight.
          win(x, ZN, Math.PI, L.sf + 0.3, 2.2, 4.4, trim, burnt ? CHAR : DOOR);
          return;
        }
        win(x, ZN, Math.PI, f.y, W, f.h, trim, glass);
        if (f.kind === 'state') head(x, ZN, Math.PI, f.y + f.h + 0.15, W, i % 2 ? 'seg' : 'tri', trim);
        if (f.kind === 'second') head(x, ZN, Math.PI, f.y + f.h + 0.15, W, 'flat', trim);
        if (burnt) onFace(x, ZN, Math.PI, f.y + f.h + 0.25, W + 0.6, 1.2 + rnd(i, f.y) * 1.4, 0.06, 0.06, SOOT);
      });
      // South front, either side of the bow.
      southX.forEach((x, i) => {
        win(x, ZS, 0, f.y, W, f.h, trim, glass);
        if (f.kind === 'state') head(x, ZS, 0, f.y + f.h + 0.15, W, i % 2 ? 'tri' : 'seg', trim);
        if (f.kind === 'second') head(x, ZS, 0, f.y + f.h + 0.15, W, 'flat', trim);
        if (burnt) onFace(x, ZS, 0, f.y + f.h + 0.25, W + 0.6, 1.2 + rnd(i, f.y + 1) * 1.4, 0.06, 0.06, SOOT);
      });
      // The bow's three windows.
      for (const th of [-0.75, 0, 0.75]) {
        const x = SPX + BOWA * Math.sin(th), z = ZS + BOWB * Math.cos(th);
        const ry = Math.atan2(Math.sin(th) / BOWA, Math.cos(th) / BOWB);
        win(x, z, ry, f.y, f.kind === 'state' ? 1.9 : W, f.kind === 'state' ? f.h + 0.5 : f.h, trim, glass);
      }
      // The ends: three bays each.
      for (const zc of [ZN + 6.6, (ZN + ZS) / 2, ZS - 6.6]) {
        for (const [x, ry] of [[X1, Math.PI / 2], [X0, -Math.PI / 2]] as const) {
          win(x, zc, ry, f.y, W, f.h, trim, glass);
          if (f.kind === 'state') head(x, zc, ry, f.y + f.h + 0.15, W, 'tri', trim);
          if (burnt) onFace(x, zc, ry, f.y + f.h + 0.25, W + 0.6, 1.8, 0.06, 0.06, SOOT);
        }
      }
    }
    if (!done) return;
    // ---- the entablature, cornice and balustrade ----
    if (o.shell) R(X0 - 0.35, X1 + 0.35, L.ent, L.cor, ZN - 0.35, ZS + 0.35, 1.25, trim);
    else B(X0 - 0.35, X1 + 0.35, L.ent, L.cor, ZN - 0.35, ZS + 0.35, trim);
    K.put(new THREE.CylinderGeometry(BOWA + 0.35, BOWA + 0.35, L.cor - L.ent, 24, 1, false, -Math.PI / 2, Math.PI),
      trim, 'matte', SPX, (L.ent + L.cor) / 2, ZS + 0.35, 0, 0, 0, 1, 1, (BOWB + 0.35) / (BOWA + 0.35));
    // Burned: the parapet broken in places (deterministic).
    const gaps = burnt ? (t: number) => rnd(Math.floor(t * 20), 41) < 0.35 : undefined;
    const by = L.cor, bt = L.par;
    balustrade(X0 - 0.25, ZN - 0.25, X1 + 0.25, ZN - 0.25, by, bt, trim, 0.55, gaps);
    balustrade(X0 - 0.25, ZS + 0.25, X1 + 0.25, ZS + 0.25, by, bt, trim, 0.55, gaps);
    balustrade(X0 - 0.25, ZN - 0.25, X0 - 0.25, ZS + 0.25, by, bt, trim, 0.55, gaps);
    balustrade(X1 + 0.25, ZN - 0.25, X1 + 0.25, ZS + 0.25, by, bt, trim, 0.55, gaps);
    // Pedestals over every other bay.
    for (const x of northX.filter((_, i) => i % 2 === 0)) for (const z of [ZN - 0.25, ZS + 0.25]) B(x - 0.4, x + 0.4, by, bt + 0.12, z - 0.3, z + 0.3, trim);
    // ---- the roof ----
    const chimneys = (top: number) => {
      // OSM's chimney points (about), 1.6 m by 3 m.
      for (const x of [-12.7, -4.7, 4.5, 12.3]) for (const z of [-9.3, 5.5]) {
        B(x - 0.8, x + 0.8, L.cor, top, z - 1.5, z + 1.5, WHITE_DK);
        B(x - 0.95, x + 0.95, top, top + 0.35, z - 1.65, z + 1.65, trim);
      }
    };
    if (o.roof === 'low') {
      // A low hipped roof behind the balustrade (its pitch is judged).
      hipRoof(X0 + 1.2, X1 - 1.2, ZN + 1.2, ZS - 1.2, L.cor, 3.0, ROOF);
      chimneys(L.cor + 4.4);
    } else if (o.roof === 'third') {
      // 1927: the third floor, a steeper hip with long shed dormers (OSM: the
      // roof to 21 m above the north ground, 22.5 m by 19.5 m at its foot).
      hipRoof(-22.5, 22.5, -10, 9.5, L.cor, 5.2, ROOF);
      for (const [z, ry] of [[-9.0, Math.PI], [8.5, 0]] as const) {
        B(-17, 17, L.cor + 0.4, L.cor + 2.8, z - 1.6, z + 1.6, ROOF_DK);
        for (let x = -15.5; x <= 15.6; x += BAYW) onFace(x, z + (ry ? -1.6 : 1.6), ry, L.cor + 0.9, 1.2, 1.4, 0.2, 0.1, GLASS);
      }
      chimneys(L.cor + 6.2);
    }
    // ---- the areaway on the north (the ground floor below the north lawn) ----
    if (!o.shell) {
      const za = ZN - 3.2;
      B(X0 - 2.5, X1 + 2.5, 0, NG + 0.25, za - 0.5, za, WHITE_DK);
      balustrade(X0 - 2.5, za - 0.25, X1 + 2.5, za - 0.25, NG + 0.25, NG + 1.2, trim, 0.6);
      for (const x of [X0 - 2.5, X1 + 2.5]) B(x - 0.25, x + 0.25, 0, NG + 0.25, za, ZN, WHITE_DK);
    }
    // ---- the South Portico (1824): a curved colonnade on its podium ----
    if (o.sPortico) {
      halfEllipse(SPX, ZS, SPA, SPB, 0, L.sf, rust);
      onFace(SPX, ZS + SPB, 0, G, 2.4, 3.2, 0.3, 0.1, DOOR); // the ground-floor door under it
      halfEllipse(SPX, ZS, SPA - 0.2, SPB - 0.2, L.sf, L.sf + 0.35, trim);
      // The two curved stairs down to the lawn (drawn as straight flights).
      for (const s of [-1, 1]) for (let k = 0; k < 9; k++) {
        const x = SPX + s * (SPA + 0.6 + k * 0.42), h = L.sf - (k + 1) * ((L.sf - G) / 9);
        B(x - 0.21, x + 0.21, 0, Math.max(G + 0.1, h), ZS + 0.6, ZS + 3.4, trim);
      }
      const angles = [-1.31, -0.79, -0.26, 0.26, 0.79, 1.31];
      for (const th of angles) {
        column(SPX + (SPA - 0.9) * Math.sin(th), ZS + (SPB - 0.85) * Math.cos(th), L.sf + 0.35, L.ent, 0.62, trim);
      }
      halfEllipse(SPX, ZS, SPA, SPB, L.ent, L.cor, trim);
      // Its balustrade round the curve.
      const N = 16;
      for (let i = 0; i < N; i++) {
        const t0 = Math.PI / 2 - (i / N) * Math.PI, t1 = Math.PI / 2 - ((i + 1) / N) * Math.PI;
        balustrade(SPX + SPA * Math.sin(t0) * 0.98, ZS + SPB * Math.cos(t0) * 0.98, SPX + SPA * Math.sin(t1) * 0.98, ZS + SPB * Math.cos(t1) * 0.98, L.cor, L.par, trim, 0.55);
      }
      if (o.balcony) {
        // 1948: the Truman Balcony at the second floor, behind the columns.
        halfEllipse(SPX, ZS, SPA - 1.9, SPB - 1.8, L.f2 - 0.35, L.f2, trim);
        const n = 12;
        for (let i = 0; i < n; i++) {
          const t0 = Math.PI / 2 - (i / n) * Math.PI, t1 = Math.PI / 2 - ((i + 1) / n) * Math.PI;
          const a = (SPA - 1.95) * 0.98, b = (SPB - 1.85) * 0.98;
          balustrade(SPX + a * Math.sin(t0), ZS + b * Math.cos(t0), SPX + a * Math.sin(t1), ZS + b * Math.cos(t1), L.f2, L.f2 + 1.1, trim, 0.45);
        }
      }
    }
    // ---- the North Portico (1829-30): a porch for carriages, eight columns ----
    if (o.nPortico) {
      B(NPX0, NPX1, 0, NG + 0.35, NPZ + 0.2, ZN - 3.2, WHITE_DK);
      const cx = (NPX0 + NPX1) / 2, half = (NPX1 - NPX0) / 2 - 0.9;
      for (const dx of [-half, -half / 3, half / 3, half]) column(cx + dx, NPZ + 1.0, NG + 0.35, L.ent, 0.72, trim);
      for (const dx of [-half, half]) for (const z of [NPZ + 5.0, NPZ + 9.0]) column(cx + dx, z, NG + 0.35, L.ent, 0.72, trim);
      B(NPX0, NPX1, L.ent, L.cor, NPZ, ZN, trim);
      // The pediment facing north, and its roof.
      const w = NPX1 - NPX0, rise = 3.2, depth = ZN - NPZ;
      K.put(triGeo, trim, 'matte', cx, L.cor, (NPZ + ZN) / 2, 0, 0, 0, w / 2, rise, depth);
      const slope = Math.hypot(w / 2, rise), ang = Math.atan2(rise, w / 2);
      for (const s of [-1, 1]) {
        K.put(new THREE.BoxGeometry(slope + 0.3, 0.25, depth + 0.3), ROOF, 'matte',
          cx + s * (w / 4), L.cor + rise / 2 + 0.15, (NPZ + ZN) / 2, 0, 0, -s * ang);
      }
    }
  };

  // ============================ THE WINGS ============================
  /** A colonnade: a terrace roof on piers along its south side, a solid back. */
  const colonnade = (x0: number, x1: number, z0: number, z1: number) => {
    B(x0, x1, 0, G + 0.3, z0, z1, WHITE_DK);
    M(x0, x1, G, G + 4.6, z0, z0 + 5.2, WHITE, 0.6, 9, 0.02);
    B(x0, x1, G + 4.4, G + 5.1, z0, z1, TRIM);
    const n = Math.round(Math.abs(x1 - x0) / 3.2);
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      B(x - 0.35, x + 0.35, G + 0.3, G + 4.4, z1 - 0.9, z1 - 0.2, TRIM);
    }
    for (let i = 0; i < n; i++) {
      const x = x0 + ((x1 - x0) * (i + 0.5)) / n;
      onFace(x, z0 + 5.2, 0, G + 1.0, 1.4, 2.4, 0.3, 0.1, GLASS);
    }
    balustrade(x0, z1 - 0.3, x1, z1 - 0.3, G + 5.1, G + 6.0, TRIM, 0.6);
  };
  /** A flat-roofed block with a parapet and rows of windows. */
  const block = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, rows: number[], col = WHITE) => {
    B(x0, x1, 0, y0, z0, z1, FOUND);
    M(x0, x1, y0, y1, z0, z1, col, 0.7, 11, 0.02);
    B(x0 - 0.25, x1 + 0.25, y1, y1 + 0.6, z0 - 0.25, z1 + 0.25, TRIM);
    for (const wy of rows) {
      for (let x = x0 + 2; x < x1 - 1.5; x += 3.2) {
        onFace(x, z1, 0, wy, 1.3, 2.0, 0.25, 0.1, GLASS);
        onFace(x, z0, Math.PI, wy, 1.3, 2.0, 0.25, 0.1, GLASS);
      }
      for (let z = z0 + 2; z < z1 - 1.5; z += 3.2) {
        onFace(x1, z, Math.PI / 2, wy, 1.3, 2.0, 0.25, 0.1, GLASS);
        onFace(x0, z, -Math.PI / 2, wy, 1.3, 2.0, 0.25, 0.1, GLASS);
      }
    }
  };
  const GW = 2.5; // the ground at the West Wing (a little higher than the south lawn)
  const westWing1902 = () => block(-104, -80, 2, 26, GW, GW + 6.0, [GW + 1.6]);
  const westWingToday = () => {
    // OSM parts: the flat-roofed main wing (7 m), its mansard core (10 m),
    // the east range (7-8 m) and the Oval Office (9 m).
    block(-110, -78.3, 7.5, 38, GW, GW + 7, [GW + 1.2, GW + 4.4]);
    block(-108.4, -79.8, 9.1, 36.4, GW + 7.6, GW + 8.6, []);
    hipRoof(-108.4, -79.8, 9.1, 36.4, GW + 9.2, 1.5, ROOF);
    block(-78.2, -64.4, -2.4, 26.6, GW, GW + 7.4, [GW + 1.2, GW + 4.4]);
    block(-74.9, -66.7, 7.2, 27.4, GW + 7.4, GW + 8.0, []);
    // The Oval Office (1934), its curved south side to the Rose Garden.
    K.put(new THREE.CylinderGeometry(4.7, 4.7, 9 - 0.5, 28), WHITE, 'matte', -74.1, GW + 4.25 - 0.25, 33.1);
    K.put(new THREE.CylinderGeometry(4.95, 4.95, 0.6, 28), TRIM, 'matte', -74.1, GW + 8.6, 33.1);
    for (const th of [-0.6, 0, 0.6]) {
      onFace(-74.1 + 4.7 * Math.sin(th), 33.1 + 4.7 * Math.cos(th), th, GW + 1.2, 1.4, 3.4, 0.3, 0.1, GLASS);
    }
    B(-78.2, -69.4, GW, GW + 8.0, 26.6, 33.1, WHITE);
  };
  const eastWing1902 = () => {
    // The 1902 east entrance, one storey (drawn smaller than the 1942 wing: judged).
    block(64.5, 82, -4, 13, G, G + 5.6, [G + 1.4]);
  };
  const eastWing1942 = () => {
    const { x0, x1, z0, z1 } = OLD_EAST_WING;
    block(x0, x1, z0, z1, G, G + 10.4, [G + 1.4, G + 6.2]);
    // Its east entrance under a portico of four columns (judged from photographs).
    B(x1, x1 + 4.2, 0, G + 0.4, 2.5, 15.5, WHITE_DK);
    for (const z of [3.5, 7.5, 10.5, 14.5]) column(x1 + 3.3, z, G + 0.4, G + 6.4, 0.42);
    B(x1, x1 + 4.2, G + 6.4, G + 7.2, 2.5, 15.5, TRIM);
  };

  // ============================ SITES ============================
  const stones = (cx: number, cz: number, n: number, seed: number, col: string) => {
    for (let i = 0; i < n; i++) {
      const x = cx + (rnd(i, seed) - 0.5) * 10, z = cz + (rnd(i, seed + 1) - 0.5) * 4;
      B(x - 0.7, x + 0.7, 0, G + 0.5 + rnd(i, seed + 2) * 0.6, z - 0.5, z + 0.5, col);
    }
  };
  /** A tower crane: a lattice mast and a jib along x. */
  const towerCrane = (x: number, z: number, h: number, jib: number, back: number) => {
    for (const dx of [-0.9, 0.9]) for (const dz of [-0.9, 0.9]) B(x + dx - 0.12, x + dx + 0.12, 0, h, z + dz - 0.12, z + dz + 0.12, CRANE);
    for (let y = 3; y < h; y += 3.5) {
      B(x - 1.02, x + 1.02, y, y + 0.14, z - 1.02, z - 0.78, CRANE);
      B(x - 1.02, x + 1.02, y, y + 0.14, z + 0.78, z + 1.02, CRANE);
      B(x - 1.02, x - 0.78, y, y + 0.14, z - 1.02, z + 1.02, CRANE);
      B(x + 0.78, x + 1.02, y, y + 0.14, z - 1.02, z + 1.02, CRANE);
    }
    B(x - 1.4, x + 1.4, h, h + 2.4, z - 1.4, z + 1.4, CRANE); // the slewing unit and cab
    for (const dz of [-0.6, 0.6]) B(x - jib, x + back, h + 2.4, h + 2.7, z + dz - 0.12, z + dz + 0.12, CRANE);
    B(x - jib, x + back, h + 3.6, h + 3.85, z - 0.12, z + 0.12, CRANE);
    B(x - 0.4, x + 0.4, h + 2.4, h + 7.5, z - 0.4, z + 0.4, CRANE); // the tower top
    B(x + back - 4, x + back, h + 0.6, h + 2.4, z - 1, z + 1, CONCRETE); // counterweights
    B(x - jib * 0.55 - 0.2, x - jib * 0.55 + 0.2, h - 9, h + 2.4, z - 0.05, z + 0.05, '#3a3a3a'); // the hook line
  };
  const machine = (x: number, z: number, ry: number) => {
    K.box(3.2, 1.6, 2.4, x, G + 0.8, z, MACHINE, 'matte', ry);
    K.box(1.6, 1.4, 1.8, x - Math.cos(ry) * 0.4, G + 2.3, z + Math.sin(ry) * 0.4, MACHINE, 'matte', ry);
    K.box(4.2, 0.4, 0.4, x + Math.cos(ry) * 3.2, G + 2.4, z - Math.sin(ry) * 3.2, '#4a4a4a', 'matte', ry);
  };
  /** Site hoarding round the new wing (white panels, 2.5 m). */
  const hoarding = () => {
    const pts = NEW_WING;
    for (let i = 0; i < pts.length; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[(i + 1) % pts.length];
      if (x0 < 30 && x1 < 30) continue; // not across the house's east front
      const len = Math.hypot(x1 - x0, z1 - z0);
      if (len < 2) continue;
      const ry = Math.atan2(z1 - z0, x1 - x0);
      // 3 m outside the line (the outline runs clockwise seen from above: outward is to the left).
      const ox = Math.sin(ry) * 3, oz = -Math.cos(ry) * 3;
      K.box(len, 2.5, 0.15, (x0 + x1) / 2 + ox, G + 1.25, (z0 + z1) / 2 + oz, HOARD, 'matte', -ry);
    }
  };
  /** The new wing's steel frame in one box, to `top`, with a floor deck at `deck`. */
  const frameBox = (b: { x0: number; x1: number; z0: number; z1: number }, top: number, deck: number, bay = 7.5) => {
    const nx = Math.max(1, Math.round((b.x1 - b.x0) / bay)), nz = Math.max(1, Math.round((b.z1 - b.z0) / bay));
    const sx = (b.x1 - b.x0) / nx, sz = (b.z1 - b.z0) / nz;
    // Columns on the perimeter and on every other interior line.
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
      const edge = i === 0 || j === 0 || i === nx || j === nz;
      if (!edge && (i % 2 || j % 2)) continue;
      const x = b.x0 + i * sx, z = b.z0 + j * sz;
      B(x - 0.25, x + 0.25, 0, top, z - 0.25, z + 0.25, STEEL);
    }
    // Perimeter beams at each level, and the roof's beams both ways.
    const levels = deck < top - 1 ? [deck, top] : [top];
    for (const y of levels) {
      for (const z of [b.z0, b.z1]) B(b.x0, b.x1, y - 0.7, y, z - 0.22, z + 0.22, STEEL);
      for (const x of [b.x0, b.x1]) B(x - 0.22, x + 0.22, y - 0.7, y, b.z0, b.z1, STEEL);
    }
    for (let i = 1; i < nx; i++) B(b.x0 + i * sx - 0.18, b.x0 + i * sx + 0.18, top - 0.6, top, b.z0, b.z1, STEEL);
    for (let j = 1; j < nz; j++) B(b.x0, b.x1, top - 0.6, top, b.z0 + j * sz - 0.18, b.z0 + j * sz + 0.18, STEEL);
    // The floor deck (concrete on metal deck), a whisker inside the beams.
    if (deck < top - 1) B(b.x0 + 0.3, b.x1 - 0.3, deck - 0.45, deck - 0.1, b.z0 + 0.3, b.z1 - 0.3, DECK);
  };
  /** The dug-out site: dark ground on the outline, shoring round its edge. */
  const pit = () => {
    const s = new THREE.Shape();
    NEW_WING.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)));
    s.lineTo(NEW_WING[0][0], -NEW_WING[0][1]);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.15, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    K.add(g, EARTH, 'matte');
    for (let i = 0; i < NEW_WING.length; i++) {
      const [x0, z0] = NEW_WING[i], [x1, z1] = NEW_WING[(i + 1) % NEW_WING.length];
      const len = Math.hypot(x1 - x0, z1 - z0);
      if (len < 2) continue;
      const ry = Math.atan2(z1 - z0, x1 - x0);
      K.box(len, G + 0.8, 0.6, (x0 + x1) / 2, (G + 0.8) / 2, (z0 + z1) / 2, CONCRETE, 'matte', -ry);
    }
  };

  // ============================ THE STAGES ============================
  const standing = (roof: 'low' | 'third', sP: boolean, nP: boolean, balcony: boolean, wall: Wall = 'white') =>
    house({ wall, top: L.par, shell: false, roof, sPortico: sP, nPortico: nP, balcony });

  if (P === 1) {
    // 1792-1800: Hoban's sandstone walls rising (Aquia Creek stone), hollow.
    house({ wall: 'raw', top: G + 6.2, shell: true, roof: 'none', sPortico: false, nPortico: false, balcony: false });
    for (const [x0, z0, x1, z1] of [[X0 - 1.6, ZN - 1.6, X1 + 1.6, ZN - 1.6], [X0 - 1.6, ZS + 1.6, X1 + 1.6, ZS + 1.6],
      [X0 - 1.6, ZN - 1.6, X0 - 1.6, ZS + 1.6], [X1 + 1.6, ZN - 1.6, X1 + 1.6, ZS + 1.6]] as const) scaffold(x0, z0, x1, z1, G + 6.2);
    stones(-10, ZS + 9, 9, 3, SAND);
    stones(14, ZN - 9, 7, 5, SAND);
    // A timber sheer-leg derrick for lifting the stone.
    for (const s of [-1, 1]) K.box(0.3, 12, 0.3, 3 + s * 1.2, 6.2, ZS + 6, TIMBER, 'matte', 0);
    B(1.5, 4.5, 11.8, 12.2, ZS + 5.8, ZS + 6.2, TIMBER);
  } else if (P === 2) {
    // 1800 (and again from 1817): the whitewashed house, no porticoes yet.
    standing('low', false, false, false, 'lime');
  } else if (P === 3) {
    // 24 August 1814: burned; the walls stand, roofless and blackened.
    house({ wall: 'burnt', top: L.par, shell: true, roof: 'none', sPortico: false, nPortico: false, balcony: false });
    // Fallen, charred timbers inside.
    for (let i = 0; i < 14; i++) {
      const x = X0 + 3 + rnd(i, 51) * (X1 - X0 - 6), z = ZN + 3 + rnd(i, 52) * (ZS - ZN - 6);
      K.box(5 + rnd(i, 53) * 4, 0.4, 0.4, x, G + 0.6 + rnd(i, 54) * 1.5, z, CHAR, 'matte', rnd(i, 55) * Math.PI);
    }
  } else if (P === 4) {
    // 1824: the South Portico.
    standing('low', true, false, false);
  } else if (P === 5) {
    // 1830: the North Portico too.
    standing('low', true, true, false);
  } else if (P === 6) {
    // 1902: Roosevelt's West Wing, the East entrance and the rebuilt colonnades.
    standing('low', true, true, false);
    colonnade(-64.4, X0, -2.3, 8.6);
    colonnade(X1, 64.5, -3.1, 8.7);
    westWing1902();
    eastWing1902();
  } else if (P === 7) {
    // 1942: the East Wing's second storey (with the 1927 third floor and the 1934 West Wing).
    standing('third', true, true, false);
    colonnade(-64.4, X0, -2.3, 8.6);
    colonnade(X1, 64.5, -3.1, 8.7);
    westWingToday();
    eastWing1942();
  } else if (P === 8) {
    // 1949-52: the Truman reconstruction. The inside taken out; a new steel
    // frame rising within the old walls (drawn without the roof: see above).
    house({ wall: 'white', top: L.par, shell: true, roof: 'none', sPortico: true, nPortico: true, balcony: true });
    for (let x = X0 + 4; x < X1 - 3; x += 5.2) for (let z = ZN + 4; z < ZS - 3; z += 5.4) B(x - 0.2, x + 0.2, G - 0.4, L.f2 + 2.5, z - 0.2, z + 0.2, PRIMER);
    for (const y of [L.sf, L.f2]) {
      for (let z = ZN + 4; z < ZS - 3; z += 5.4) B(X0 + 1, X1 - 1, y - 0.5, y, z - 0.18, z + 0.18, PRIMER);
      for (let x = X0 + 4; x < X1 - 3; x += 5.2) B(x - 0.18, x + 0.18, y - 0.5, y, ZN + 1, ZS - 1, PRIMER);
    }
    machine(-8, 0, 0.4);
    colonnade(-64.4, X0, -2.3, 8.6);
    colonnade(X1, 64.5, -3.1, 8.7);
    westWingToday();
    eastWing1942();
  } else if (P === 9) {
    // 1952-2025: the house as rebuilt, with the Truman Balcony (1948).
    standing('third', true, true, true);
    colonnade(-64.4, X0, -2.3, 8.6);
    colonnade(X1, 64.5, -3.1, 8.7);
    westWingToday();
    eastWing1942();
  } else if (P === 10) {
    // From 20 October 2025: the East Wing and East Colonnade pulled down, the site dug out.
    standing('third', true, true, true);
    colonnade(-64.4, X0, -2.3, 8.6);
    westWingToday();
    pit();
    hoarding();
    machine(80, 10, 0.3);
    machine(86, 55, 1.9);
    machine(72, 75, 0.9);
    for (let i = 0; i < 5; i++) K.put(new THREE.ConeGeometry(3 + rnd(i, 61) * 2, 2 + rnd(i, 62) * 1.5, 7), EARTH, 'matte',
      70 + rnd(i, 63) * 28, G + 1, 30 + rnd(i, 64) * 50);
  } else {
    // 11 Dec 2026: the new wing's steel frame, topped out on 4 Nov 2026. A MASSING.
    standing('third', true, true, true);
    colonnade(-64.4, X0, -2.3, 8.6);
    westWingToday();
    const top = L.par - 0.1; // level with the residence's parapet (the plans: 60 ft north, 70 ft south)
    const deck = G + 7.4;    // the ballroom level (judged)
    frameBox(WING_BOXES.north, top, deck);
    frameBox(WING_BOXES.south, top, deck);
    frameBox(WING_BOXES.link, G + 7.2, G + 7.2, 6.4);
    // Concrete cores (stairs and lifts), placed from photographs: judged.
    B(97, 106, 0, top + 1.6, -9.5, 1, CONCRETE);
    B(66, 73, 0, top + 1.6, -2.5, 8, CONCRETE);
    B(90, 102.5, 0, top + 1.6, 78, 89.4, CONCRETE);
    B(66.3, 74, 0, top + 1.6, 58, 68, CONCRETE);
    hoarding();
    towerCrane(86, 18, 50, 34, 12);
    towerCrane(85, 66, 46, 32, 12);
  }

  for (const m of K.flush(root)) m.userData.whiteHouse = true;
}
