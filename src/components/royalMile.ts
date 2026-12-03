import * as THREE from 'three';

/**
 * The Royal Mile, upper part: Castlehill, the Lawnmarket and the High Street,
 * from the foot of the Castle Esplanade to the Netherbow Port, through its
 * history. A REPRESENTATION, not a survey.
 *
 * WHY ITS OWN MODEL. Edinburgh Castle has its own model (edinburghCastle.ts),
 * but the street running down the ridge from it, the spine of the Old Town,
 * had nothing. This builds the street, the tall stone "lands" (tenements) on
 * both sides, the closes running down the slopes behind them, and the
 * landmarks in the street: St Giles', the Tolbooth, the Luckenbooths, the
 * Mercat Cross, the Tron Kirk and the Netherbow Port.
 *
 * HOW FAR. About 790 m of the 1.8 km Royal Mile: from the east end of the
 * Castle Esplanade to the site of the Netherbow Port (the old burgh of
 * Edinburgh). The Canongate (the next burgh, Netherbow to Holyrood, about
 * 1 km) is NOT built yet.
 *
 * SOURCES (read 3 Dec 2026; Wikipedia, OpenStreetMap and the map libraries
 * could not be reached from the build machine, so the plan comes from Wikidata).
 *  - THE STREET LINE: the coordinates on Wikidata of about 150 listed buildings
 *    fronting Castlehill, the Lawnmarket and the High Street (Historic
 *    Environment Scotland list numbers, e.g. LB29233 Gladstone's Land, LB27381
 *    St Giles', LB27552 the Tron, LB29033 John Knox House). Odd numbers stand
 *    on the north side, even on the south. The street runs between the two rows.
 *    Wikidata gives most of them to 4 decimals (about 11 m north-south), so
 *    the street line is good to about 10 m.
 *  - Landmarks placed from their Wikidata coordinates: St Giles' (55.94944,
 *    -3.19083), the Old Tolbooth (55.9494, -3.19173), the Heart of Midlothian
 *    (55.9496, -3.19153), the Luckenbooths (55.9497, -3.191), the Mercat Cross
 *    (55.9496, -3.1902), the City Chambers (55.9503, -3.1904), Parliament
 *    House (55.94917, -3.19056), the Tron Kirk (55.95, -3.18778), The Hub
 *    (55.9489, -3.19515), the Camera Obscura (55.949, -3.19557), Ramsay Garden
 *    (55.94917, -3.19667), New College (55.9498, -3.1952), the Bank of
 *    Scotland on the Mound (55.95032, -3.19303), George IV Bridge, North
 *    Bridge, South Bridge (the listed buildings along them), John Knox House
 *    (55.95059, -3.18507) and the Netherbow Wellhead (55.9505, -3.18526).
 *  - Dates: Wikidata (Gladstone's Land 1617, Parliament House 1639, City
 *    Chambers 1753, George IV Bridge 1829, The Hub 1842, Ramsay Garden 1893,
 *    the Esplanade 1753, John Knox House 1490); Historic Environment
 *    Scotland's list entry for George IV Bridge (Thomas Hamilton, 1829-34);
 *    Canmore and The Scotsman's "Lost Edinburgh" on the Netherbow Port
 *    (a gate with the Flodden Wall of 1513, rebuilt 1571 and again 1606,
 *    taken down 31 August 1764) and on the Old Tolbooth (pulled down 1817;
 *    the Luckenbooths 1802-1817); Canmore on Bank Street (laid out 1798) and
 *    the Bank of Scotland (moved there 1806); the Tron Kirk (built 1636-47,
 *    its timber spire of 1671 burnt in 1824, the stone spire 1828); the crown
 *    steeple of St Giles' (c. 1495, rebuilt by John Mylne 1648); North Bridge
 *    (finished 1772). Heights: Britannica (after 1600 the Old Town gained
 *    "6-, 10-, and even 12-story" tenements); the council's survey of pre-1750
 *    buildings (at the start of the 1500s houses were no more than two storeys,
 *    with attics, many thatched); after 17th-century fires the council banned
 *    thatch and timber fronts (University of Edinburgh).
 *  - The street falls from about 109 m above the sea at the castle to 42 m at
 *    Holyrood (4.1 %). The levels along this part are judged from that, not
 *    surveyed.
 *
 * NOT SOURCED, so drawn plainly and hedged in the notes: the size and shape of
 * each house (plot widths, storeys, roofs are a pattern, not a record), the
 * look of the medieval houses, the shape of the Tolbooth, the Luckenbooths and
 * the Netherbow Port, the height of the crown steeple and The Hub's spire,
 * the side slopes of the ridge. Gordon of Rothiemay's view (1647) and Edgar's
 * plan (1765) give the stage dates; their drawings could not be opened here.
 *
 * LEFT OUT: the Canongate and Holyrood; the Weigh House at the head of the
 * Lawnmarket (no dates found); Victoria Street, Johnston Terrace and Cockburn
 * Street; the Cowgate below.
 *
 * FRAME. Metres from the placement pin (55.9495, -3.1910), on the High Street
 * by St Giles': x = EAST, z = SOUTH (north = -Z), y = metres above BASE (55 m
 * above the sea). Scaled by U at the end; the fit's facing is 0 (north-up).
 *
 * THE RIDGE (ground under and round the street) is viewerOnly: the globe has
 * the real ground. Its west end stands where the castle model's Esplanade
 * fades out, so the two models meet on the globe.
 *
 * THROUGH TIME (buildFrac):
 *  1  < 0.18  1130  David I's new burgh: low thatched houses on long plots
 *  2  < 0.35  1513  the walled burgh: timber-fronted houses, St Giles' with its
 *                   crown steeple, the Tolbooth, the Luckenbooths, the
 *                   Mercat Cross, the first Netherbow Port
 *  3  < 0.55  1647  Gordon of Rothiemay's town: tall stone lands, Gladstone's
 *                   Land, Parliament House, the Tron Kirk, the Netherbow of 1606
 *  4  < 0.75  1765  Edgar's town: the highest lands; the Royal Exchange (City
 *                   Chambers); the Netherbow Port and the Mercat Cross gone
 *  5  < 0.92  1834  the improvers' cuts: Bank Street, George IV Bridge, North
 *                   and South Bridges; the Tolbooth and Luckenbooths cleared;
 *                   St Giles' re-cased; the Tron's stone spire
 *  6  ≥ 0.92  today: The Hub, Ramsay Garden, New College, the Mercat Cross back
 */
export function buildRoyalMile(
  group: THREE.Group,
  buildFrac: number | undefined,
  stoneMat: (color: string) => THREE.Material,
): void {
  const U = 0.1; // metres → model units
  const f = buildFrac ?? 1;
  const P = f < 0.18 ? 1 : f < 0.35 ? 2 : f < 0.55 ? 3 : f < 0.75 ? 4 : f < 0.92 ? 5 : 6;

  const root = new THREE.Group();
  root.scale.setScalar(U);
  group.add(root);

  const rnd = (i: number, k = 0) => {
    const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

  // ============================ MATERIALS ============================
  const cache = new Map<string, THREE.Material>();
  const plain = (color: string, roughness = 0.9, metalness = 0): THREE.Material => {
    const key = `${color}/${roughness}/${metalness}`;
    let m = cache.get(key);
    if (!m) { m = new THREE.MeshStandardMaterial({ color, roughness, metalness }); cache.set(key, m); }
    return m;
  };
  // Walls. The 1800s blackened the Old Town ("Auld Reekie"); today it is half cleaned.
  const WALLS: Record<number, string[]> = {
    1: ['#9c8a6c', '#a8987a'],
    2: ['#a89c86', '#bdb19a', '#c9bfa9'],
    3: ['#b3a891', '#c6bba3', '#d6cdb9', '#a99d86'],
    4: ['#aea38c', '#c2b79f', '#d2c9b4', '#9f947e'],
    5: ['#8c8373', '#9b9180', '#7d7568', '#a99f8b'],
    6: ['#a49a87', '#8e8576', '#b9ae98', '#c8bea9'],
  };
  const wallMats = WALLS[P].map((c) => plain(c));
  const timber = plain('#6b4a2e'), timberLt = plain('#866142');
  const thatch = plain('#8f7a4c'), slate = plain('#4d545d'), pantile = plain('#9b5a3c'), lead = plain('#7d878f', 0.6, 0.2);
  const glass = plain('#262b31', 0.5, 0.1);
  const kirk = plain(P >= 5 ? '#a39b8b' : '#b8ad97'), kirkDk = plain(P >= 5 ? '#8f8778' : '#a39880');
  const ashlar = plain('#cfc6b0'), ashlarDk = plain('#9e9583');
  const cobble = plain(P <= 1 ? '#7a6a52' : '#6f6a62'), gold = plain('#c9a240', 0.45, 0.5);
  const harlWhite = plain('#e8e2d4'), redStone = plain('#a3624a');

  // ====================== ONE MESH PER MATERIAL ======================
  type Bin = { pos: number[]; nor: number[]; idx: number[] };
  const bins = new Map<THREE.Material, Bin>();
  const M4 = new THREE.Matrix4(), N3 = new THREE.Matrix3(), V = new THREE.Vector3();
  const QT = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), SC = new THREE.Vector3(), PS = new THREE.Vector3();
  const put = (geo: THREE.BufferGeometry, mat: THREE.Material, m: THREE.Matrix4) => {
    let b = bins.get(mat);
    if (!b) { b = { pos: [], nor: [], idx: [] }; bins.set(mat, b); }
    const p = geo.getAttribute('position'), n = geo.getAttribute('normal');
    const base = b.pos.length / 3;
    N3.getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) {
      V.fromBufferAttribute(p, i).applyMatrix4(m);
      b.pos.push(V.x, V.y, V.z);
      V.fromBufferAttribute(n, i).applyMatrix3(N3).normalize();
      b.nor.push(V.x, V.y, V.z);
    }
    const ix = geo.getIndex();
    if (ix) for (let i = 0; i < ix.count; i++) b.idx.push(base + ix.getX(i));
    else for (let i = 0; i < p.count; i++) b.idx.push(base + i);
  };
  const UNIT = new THREE.BoxGeometry(1, 1, 1);
  const PLANE = new THREE.PlaneGeometry(1, 1);
  const rot = (angDeg: number) => QT.setFromAxisAngle(UP, (-angDeg * Math.PI) / 180);
  /** A box: (x, z) its middle, y its underside; turned `ang` degrees from +x toward +z (w along that). */
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material, ang = 0) => {
    if (h <= 0) return;
    M4.compose(PS.set(x, y + h / 2, z), rot(ang), SC.set(w, h, d));
    put(UNIT, mat, M4);
  };
  /** A flat panel (a window): faces local +z after turning `ang`. */
  const pane = (w: number, h: number, x: number, y: number, z: number, mat: THREE.Material, ang: number) => {
    M4.compose(PS.set(x, y, z), rot(ang), SC.set(w, h, 1));
    put(PLANE, mat, M4);
  };
  /** A gable roof over a w × d box, ridge along w (local x), eaves at y. */
  const gable = (w: number, d: number, rise: number, x: number, y: number, z: number, mat: THREE.Material, ang = 0, eave = 0.4) => {
    const a = w / 2 + 0.2, b = d / 2 + eave;
    const A = [-a, 0, -b], B = [a, 0, -b], C = [a, 0, b], D = [-a, 0, b], R0 = [-a, rise, 0], R1 = [a, rise, 0];
    const tris = [A, R0, R1, A, R1, B, C, R1, R0, C, R0, D, D, R0, A, B, R1, C, A, B, C, A, C, D];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(), 3));
    g.computeVertexNormals();
    M4.compose(PS.set(x, y, z), rot(ang), SC.set(1, 1, 1));
    put(g, mat, M4);
    g.dispose();
  };
  /** An upright cylinder or cone (rTop 0): y its underside. */
  const cyl = (rTop: number, rBot: number, h: number, x: number, y: number, z: number, mat: THREE.Material, sides = 10, ang = 0) => {
    const g = new THREE.CylinderGeometry(rTop, rBot, h, sides);
    M4.compose(PS.set(x, y + h / 2, z), rot(ang), SC.set(1, 1, 1));
    put(g, mat, M4);
    g.dispose();
  };
  /** A square spire (4-sided pyramid) of half-width r, aligned with `ang`. */
  const spire4 = (r: number, h: number, x: number, y: number, z: number, mat: THREE.Material, ang = 0) =>
    cyl(0, r * Math.SQRT2, h, x, y, z, mat, 4, ang + 45);
  /** A thin beam between two points. */
  const beam = (a: THREE.Vector3, b: THREE.Vector3, t: number, mat: THREE.Material) => {
    const dir = b.clone().sub(a);
    const len = dir.length();
    QT.setFromUnitVectors(UP, dir.normalize());
    M4.compose(PS.copy(a).add(b).multiplyScalar(0.5), QT, SC.set(t, len, t));
    put(UNIT, mat, M4);
  };
  /** A wall with a round-headed arch through it (the gate). Wall spans local x, thickness along local z. */
  const archWall = (w: number, h: number, t: number, aw: number, ah: number, x: number, y: number, z: number, mat: THREE.Material, ang: number) => {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.lineTo(-w / 2, 0);
    const hole = new THREE.Path();
    const r = aw / 2;
    // A sill a whisker above the foot keeps the hole inside the wall (a hole
    // touching the outline is dropped by the triangulator).
    hole.moveTo(-r, 0.05); hole.lineTo(-r, ah - r);
    hole.absarc(0, ah - r, r, Math.PI, 0, true);
    hole.lineTo(r, 0.05); hole.closePath();
    s.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false });
    g.translate(0, 0, -t / 2);
    M4.compose(PS.set(x, y, z), rot(ang), SC.set(1, 1, 1));
    put(g, mat, M4);
    g.dispose();
  };

  // ======================= THE STREET (metres, x E, z S) =======================
  /** The street's middle line, west to east: [x, z of the middle, half-width].
   * Read off the listed buildings on both sides (see SOURCES). */
  const CL: ReadonlyArray<readonly [number, number, number]> = [
    [-385, 70, 7], [-345, 63, 7], [-290, 64, 7], [-255, 52, 9], [-210, 32, 12], [-150, 19, 11],
    [-100, 12, 10], [-50, -12, 12], [0, -26, 14], [60, -32, 13], [120, -50, 12], [200, -72, 10],
    [240, -85, 12], [300, -104, 8], [360, -108, 7], [450, -118, 7],
  ];
  /** Street level above BASE (55 m a.s.l.): about 108 m at the Esplanade, 67 m at the Netherbow. */
  const LV: ReadonlyArray<readonly [number, number]> = [
    [-385, 108], [-345, 106], [-255, 100], [-150, 96], [-50, 91], [50, 87], [150, 83], [240, 79], [340, 73], [450, 67],
  ];
  const BASE = 55;
  const XMIN = -385, XMAX = 450, ZMIN = -310, ZMAX = 260;
  const interp = (tab: ReadonlyArray<readonly number[]>, x: number, k: number) => {
    if (x <= tab[0][0]) return tab[0][k];
    for (let i = 1; i < tab.length; i++) {
      if (x <= tab[i][0]) return lerp(tab[i - 1][k], tab[i][k], (x - tab[i - 1][0]) / (tab[i][0] - tab[i - 1][0]));
    }
    return tab[tab.length - 1][k];
  };
  const zc = (x: number) => interp(CL, x, 1);
  const hw = (x: number) => interp(CL, x, 2);
  const E = (x: number) => interp(LV, x, 1) - BASE;
  /** The ridge's ground: level street, then the slopes down to the Nor' Loch
   * valley (north) and the Cowgate (south). Indicative, not surveyed. */
  const ground = (x: number, z: number) => {
    const s = z - zc(x);
    const d = Math.abs(s) - hw(x);
    const e = E(x);
    if (d <= 0) return e;
    const slope = s < 0 ? 0.33 : 0.42;
    const fall = 0.08 * Math.min(d, 8) + slope * Math.max(0, d - 8);
    return Math.max(6, e - fall);
  };

  /** The frontage at x on one side (-1 north, +1 south): the point on the
   * building line, the street's direction t and the direction a away from it. */
  const frame = (x: number, side: -1 | 1) => {
    const dz = (zc(x + 1) - zc(x - 1)) / 2;
    const L = Math.hypot(1, dz);
    const tx = 1 / L, tz = dz / L;
    // North normal (left of travel east): (tz, -tx).
    const ax = side < 0 ? tz : -tz, az = side < 0 ? -tx : tx;
    const h = hw(x);
    return { px: x + ax * h, pz: zc(x) + az * h, tx, tz, ax, az, ang: (Math.atan2(tz, tx) * 180) / Math.PI };
  };
  type Frame = ReturnType<typeof frame>;
  /** A point u along the street and v away from it, from a frame. */
  const at = (F: Frame, u: number, v: number): [number, number] => [F.px + F.tx * u + F.ax * v, F.pz + F.tz * u + F.az * v];

  // ======================= WHAT STANDS WHERE, WHEN =======================
  type Zone = { x0: number; x1: number; z0: number; z1: number };
  /** Ground the ordinary houses keep off, stage by stage. */
  const zones: Zone[] = [];
  const keepOff = (x0: number, x1: number, z0: number, z1: number) => zones.push({ x0, x1, z0, z1 });
  /** A corridor: a road from (x0, z0) to (x1, z1), half-width w. */
  const corridors: Array<[number, number, number, number, number]> = [];
  const inCorridor = (x: number, z: number) =>
    corridors.some(([ax, az, bx, bz, w]) => {
      const dx = bx - ax, dz = bz - az;
      const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
      return Math.hypot(x - ax - t * dx, z - az - t * dz) < w;
    });
  const blocked = (x: number, z: number) =>
    inCorridor(x, z) || zones.some((q) => x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1);

  // St Giles' and its kirkyard (Parliament Square from the 1600s), every stage.
  keepOff(-26, 56, -14, 75);
  // The Esplanade's foot: open ground below the castle.
  keepOff(XMIN, -342, -400, 400);
  // The Netherbow and the start of the Canongate beyond the model.
  keepOff(417, XMAX, -400, 400);
  if (P >= 4) keepOff(12, 68, -100, -40); // the Royal Exchange (City Chambers), 1753-61
  if (P >= 3) keepOff(190, 224, -72, -36); // the Tron Kirk, 1636-47
  if (P >= 3) keepOff(0, 56, 30, 70); // Parliament House, 1632-39
  if (P >= 4) corridors.push([228, -85, 200, -200, 11]); // North Bridge: Hart's Close cleared in 1763
  if (P >= 5) {
    corridors.push([-96, 14, -60, 150, 9]); // George IV Bridge, 1829-34
    corridors.push([-96, 10, -118, -80, 8]); // Bank Street, 1798
    corridors.push([232, -70, 300, 150, 9]); // South Bridge
    keepOff(-150, -95, -120, -60); // the Bank of Scotland on the Mound, 1806
  }
  if (P >= 6) {
    keepOff(-275, -240, 60, 106); // The Hub, 1842-45
    keepOff(-385, -312, -40, 54); // Ramsay Garden (1890s) and the Castlehill reservoir
    keepOff(-285, -228, -75, 20); // New College and the Assembly Hall
  }

  // ============================ THE LANDS ============================
  // Plots: the long narrow burgage plots David I's burgh was laid out in.
  // Each keeps its width and its place through every stage; what stands on it
  // grows from a thatched house to a stone land of up to a dozen storeys.
  type Plot = { side: -1 | 1; x: number; w: number; i: number };
  const plots: Plot[] = [];
  for (const side of [-1, 1] as const) {
    let x = -340;
    let i = side < 0 ? 0 : 1000;
    while (x < 416) {
      const w = 6.5 + 5.5 * rnd(i, 3);
      const close = 0.9 + 0.7 * rnd(i, 4); // the close down the side of the plot
      if (x + w > 416) break;
      plots.push({ side, x: x + w / 2, w, i });
      x += w + close;
      i++;
    }
  }

  /** Storeys at the street front, by stage (a pattern, not a record). */
  const storeysFor = (p: Plot) => {
    const r = rnd(p.i, 7), q = rnd(p.i, 8);
    switch (P) {
      case 1: return 1 + (r > 0.55 ? 1 : 0);
      case 2: return 2 + Math.floor(r * 2.6);
      case 3: return 4 + Math.floor(r * 3.6) + (q > 0.9 ? 2 : 0);
      case 4: return 5 + Math.floor(r * 4.6) + (q > 0.85 ? 2 : 0);
      case 5: return 5 + Math.floor(r * 4.2) + (q > 0.88 ? 1 : 0);
      default: return 4 + Math.floor(r * 3.4) + (q > 0.85 ? 1 : 0);
    }
  };
  const STOREY = 3;

  /** One house or land: a box down to the ground behind it, a roof, windows on
   * the street face (and on the back, where the north side faces the valley). */
  const land = (o: {
    F: Frame; u: number; v0: number; w: number; d: number; storeys: number; wall: THREE.Material;
    roof: THREE.Material; timberFront?: boolean; key: number; backWindows?: boolean; streetY: number;
  }) => {
    const { F, u, v0, w, d } = o;
    const [cx, cz] = at(F, u, v0 + d / 2);
    const [bx, bz] = at(F, u, v0 + d);
    const yTop = o.streetY + o.storeys * STOREY;
    const yBot = Math.max(0, Math.min(ground(bx, bz), ground(cx, cz)) - 1.5);
    box(w, yTop - yBot, d, cx, yBot, cz, o.wall, F.ang);
    // Roof: ridge along the street for stone lands; gable to the street for
    // the early timber houses (as the oldest drawings show them).
    const steep = o.roof === thatch;
    if (o.roof === thatch || (o.timberFront && rnd(o.key, 11) > 0.5)) {
      gable(d, w, Math.min(5.5, w * (steep ? 0.7 : 0.5)), cx, yTop, cz, o.roof, F.ang + 90, 0.3);
    } else {
      gable(w, d, d * (0.32 + 0.1 * rnd(o.key, 12)), cx, yTop, cz, o.roof, F.ang, 0.3);
      // Chimney stacks on the gables of the taller lands.
      if (o.storeys >= 4) {
        const [hx, hz] = at(F, u - w / 2 + 0.8, v0 + d / 2);
        box(1.2, d * 0.32 + 2, 2.4, hx, yTop, hz, o.wall, F.ang);
      }
    }
    // Timber front: a projecting wooden gallery over the stone ground floor.
    if (o.timberFront && o.storeys >= 2) {
      const [gx, gz] = at(F, u, v0 - 0.7);
      box(w - 0.3, (o.storeys - 1) * STOREY - 0.2, 1.6, gx, o.streetY + STOREY, gz, rnd(o.key, 13) > 0.5 ? timber : timberLt, F.ang);
    }
    // Windows: panes on the street face, facing the street.
    if (P >= 2) {
      // A pane faces local +z once turned by the street's angle, and local +z
      // points south of the street: right for the north side, turned round
      // for the south side.
      const toStreet = F.ang + (F.az < 0 ? 0 : 180);
      const n = Math.max(1, Math.floor((w - 1) / 2.6));
      const vFace = o.timberFront ? v0 - 1.55 : v0 - 0.06;
      for (let s = 1; s < o.storeys; s++) {
        for (let k = 0; k < n; k++) {
          const uu = u - w / 2 + (w / n) * (k + 0.5);
          const [wx, wz] = at(F, uu, vFace);
          pane(0.9, 1.4, wx, o.streetY + s * STOREY + 1.4, wz, glass, toStreet);
        }
      }
      if (o.backWindows) {
        const yb = Math.max(o.streetY - 3 * STOREY, ground(bx, bz));
        for (let y = yb + 1.6; y < yTop - 1; y += STOREY) {
          for (let k = 0; k < n; k++) {
            const uu = u - w / 2 + (w / n) * (k + 0.5);
            const [wx, wz] = at(F, uu, v0 + d + 0.06);
            pane(0.9, 1.4, wx, y, wz, glass, toStreet + 180);
          }
        }
      }
    }
  };

  /** How full the back lands are, stage by stage: [blocks behind, storeys]. */
  const BACKS: Record<number, [number, number]> = { 1: [1, 1], 2: [2, 2], 3: [3, 4], 4: [4, 5], 5: [4, 5], 6: [3, 4] };

  for (const p of plots) {
    const F = frame(p.x, p.side);
    const [fx, fz] = at(F, 0, 6);
    if (blocked(fx, fz)) continue;
    // In David I's burgh not every plot was built on yet.
    if (P === 1 && rnd(p.i, 1) > 0.72) continue;
    const st = storeysFor(p);
    const streetY = E(p.x);
    const timberFront = P <= 2 || (P === 3 && rnd(p.i, 9) > 0.75);
    const roof = P <= 1 ? thatch : P === 2 ? (rnd(p.i, 10) > 0.55 ? thatch : slate) : P <= 4 && rnd(p.i, 10) > 0.78 ? pantile : slate;
    const d = P <= 2 ? 8 + 3 * rnd(p.i, 5) : 12 + 5 * rnd(p.i, 5);
    const wall = wallMats[Math.floor(rnd(p.i, 6) * wallMats.length)];
    land({ F, u: 0, v0: 0, w: p.w - 0.3, d, storeys: st, wall, roof, timberFront, key: p.i, streetY, backWindows: p.side < 0 && P >= 3 });
    // The back lands, down the close: narrower blocks, each on its own ground.
    const [nb, bst] = BACKS[P];
    let v = d + 1 + 2 * rnd(p.i, 14);
    for (let k = 0; k < nb; k++) {
      if (rnd(p.i, 20 + k) < (P <= 2 ? 0.45 : 0.1)) { v += 10; continue; }
      const bd = (P <= 2 ? 7 : 10) + 6 * rnd(p.i, 30 + k);
      const bw = Math.max(4, p.w - 1.1);
      const [bx, bz] = at(F, -0.6, v + bd / 2);
      if (blocked(bx, bz) || bz < ZMIN + 20 || bz > ZMAX - 20) break;
      const [nx, nz] = at(F, -0.6, v);
      const gy = ground(nx, nz);
      const bs = Math.max(1, bst + Math.floor(rnd(p.i, 40 + k) * 3) - 1);
      land({
        F, u: -0.6, v0: v, w: bw, d: bd, storeys: bs, wall: wallMats[Math.floor(rnd(p.i, 50 + k) * wallMats.length)],
        roof: P <= 1 ? thatch : roof, timberFront: false, key: p.i * 7 + k, streetY: gy, backWindows: p.side < 0 && P >= 3,
      });
      v += bd + (P <= 2 ? 4 : 0.8) + (P <= 2 ? 5 : 2) * rnd(p.i, 60 + k);
    }
  }

  // ============================ ST GILES' ============================
  // On the south side of the High Street, its west end facing the Lawnmarket.
  // Axis east-west. About 60 m long (indicative); the tower over the crossing.
  const gY = E(10);
  if (P === 1) {
    // The first stone church (12th century): a small Romanesque kirk.
    box(22, 9, 9, 4, gY - 2, 6, kirk);
    gable(22, 9, 4.5, 4, gY + 7, 6, slate);
    box(9, 7, 7, 19.5, gY - 2, 6, kirk);
    gable(9, 7, 3.5, 19.5, gY + 5, 6, slate);
    box(7, 16, 7, 11, gY - 2, 6, kirkDk);
    spire4(3.5, 4, 11, gY + 14, 6, slate);
  } else {
    // The great Gothic kirk: nave and aisles, transepts, choir, and the
    // aisles of chapels added through the 1400s.
    const y0 = gY - 3;
    box(36, 18, 12, -6, y0, 6, kirk); // nave
    gable(36, 12, 6, -6, y0 + 18, 6, slate);
    box(36, 11, 9, -6, y0, -4.5, kirkDk); // north aisle and chapels
    box(36, 11, 13, -6, y0, 17.5, kirkDk); // south aisles and chapels
    box(10, 18, 30, 17, y0, 6, kirk); // transepts
    gable(10, 30, 5, 17, y0 + 18, 6, slate, 90);
    box(22, 19, 12, 33, y0, 6, kirk); // choir
    gable(22, 12, 6, 33, y0 + 19, 6, slate);
    box(22, 13, 22, 33, y0, 6, kirkDk); // choir aisles
    // The crossing tower and its crown steeple (c. 1495, rebuilt 1648).
    const tY = y0 + 33;
    box(10, 33, 10, 17, y0, 6, kirk);
    box(10.8, 1.2, 10.8, 17, tY, 6, kirkDk); // parapet
    for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) spire4(0.7, 4, 17 + dx * 4.6, tY, 6 + dz * 4.6, kirkDk);
    // Eight flying ribs from the corners and sides up to the central spirelet.
    for (let r = 0; r < 8; r++) {
      const a0 = (r * Math.PI) / 4;
      const R = r % 2 ? 4.6 : 4.6 * Math.SQRT2 * 0.95;
      let prev = new THREE.Vector3(17 + Math.cos(a0) * R, tY + 1, 6 + Math.sin(a0) * R);
      for (let s = 1; s <= 6; s++) {
        const t = s / 6;
        const next = new THREE.Vector3(17 + Math.cos(a0) * R * (1 - t) * 0.9 + Math.cos(a0) * 0.4,
          tY + 1 + 9 * Math.sin((t * Math.PI) / 2), 6 + Math.sin(a0) * R * (1 - t) * 0.9 + Math.sin(a0) * 0.4);
        beam(prev, next, 0.55, kirkDk);
        prev = next;
      }
    }
    box(2, 4, 2, 17, tY + 9, 6, kirkDk);
    spire4(1, 6, 17, tY + 13, 6, kirkDk);
    cyl(0.3, 0.3, 1.5, 17, tY + 19, 6, gold, 6);
  }

  // ===================== THE TOLBOOTH AND THE LUCKENBOOTHS =====================
  if (P >= 2 && P <= 4) {
    const tY = E(-40);
    // The Old Tolbooth (council house, court and prison) at the north-west
    // corner of St Giles', out in the street; pulled down in 1817.
    box(26, 14, 13, -39, tY - 2, -4, ashlarDk, -8);
    gable(26, 13, 6, -39, tY + 12, -4, slate, -8);
    box(8, 18, 8, -50, tY - 2, -2, ashlarDk, -8); // its west tower
    spire4(4, 5, -50, tY + 16, -2, slate, -8);
    for (const dx of [-46, -32]) cyl(1.3, 1.3, 3, dx, tY + 12, -10.5, ashlarDk, 8); // corner turrets
    // The Luckenbooths: a narrow row of lands in the street along St Giles'
    // north side, with the Krames (a lane of stalls) between; cleared 1802-1817.
    for (let k = 0; k < 6; k++) {
      const x = -22 + k * 10.5;
      const st = (P === 2 ? 3 : 5) + (k % 3);
      const ly = E(x);
      box(10, st * STOREY + 2, 10, x, ly - 2, -21, wallMats[k % wallMats.length], -8);
      gable(10, 10, 4, x, ly + st * STOREY, -21, P === 2 ? thatch : slate, -8);
      // Windows on the north face (toward the High Street).
      const c = Math.cos((-8 * Math.PI) / 180), sn = Math.sin((-8 * Math.PI) / 180);
      for (let s = 1; s < st; s++) for (const dx of [-2.5, 2.5]) {
        pane(0.9, 1.4, x + sn * 5.06 + dx * c, ly + s * STOREY + 1.4, -21 - c * 5.06 + dx * sn, glass, 172);
      }
    }
  }

  // ============================ THE MERCAT CROSS ============================
  // Moved here in 1617, taken down 1756, put back (restored) in 1885.
  if (P === 2 || P === 3 || P === 6) {
    const mx = 50, mz = -14, my = E(50);
    cyl(3, 3, 4, mx, my, mz, ashlarDk, 8); // the octagonal drum
    cyl(0.5, 0.6, 7, mx, my + 4, mz, ashlar, 8); // the shaft
    box(1.2, 1.4, 0.6, mx, my + 11, mz, P === 6 ? gold : ashlar); // the unicorn
  }

  // ============================ PARLIAMENT HOUSE ============================
  if (P >= 3) {
    const py = E(30) - 4;
    if (P <= 4) {
      // 1632-39: the hall and its wing, harled, with turrets (indicative).
      box(16, 18, 34, 22, py, 50, wallMats[1], 0);
      gable(34, 16, 6, 22, py + 18, 50, slate, 90);
      box(26, 15, 12, 42, py, 38, wallMats[2], 0);
      gable(26, 12, 5, 42, py + 15, 38, slate);
      for (const [x, z] of [[14, 33], [30, 33]]) { cyl(2, 2, 22, x, py, z, wallMats[1], 10); cyl(0, 2.4, 5, x, py + 22, z, slate, 10); }
    } else {
      // The classical front of 1807-10 round the square.
      box(48, 17, 26, 25, py, 52, ashlar, 0);
      box(48.6, 1.4, 26.6, 25, py + 17, 52, ashlarDk, 0);
      for (let k = 0; k < 12; k++) box(1, 9, 1, 3 + k * 4, py + 6, 38.4, ashlar);
    }
  }

  // ============================ THE CITY CHAMBERS ============================
  // The Royal Exchange, 1753-61, on the north side round a court open to the
  // street through an arcaded screen; the council's chambers from 1811.
  if (P >= 4) {
    const F = frame(40, -1);
    const y = E(40);
    const back = (u: number, v: number, w: number, d: number, st: number, mat: THREE.Material) => {
      const [x, z] = at(F, u, v + d / 2);
      const yb = Math.max(0, ground(...at(F, u, v + d)) - 1.5);
      box(w, y + st * STOREY - yb, d, x, yb, z, mat, F.ang);
      if (w >= d) gable(w, d, d * 0.3, x, y + st * STOREY, z, slate, F.ang);
      else gable(d, w, w * 0.3, x, y + st * STOREY, z, slate, F.ang + 90);
      for (let s = 1; s < st; s++) for (let k = 0; k < Math.floor(w / 3.2); k++) {
        const [wx, wz] = at(F, u - w / 2 + 1.6 + k * 3.2, v - 0.06);
        pane(1, 1.6, wx, y + s * STOREY + 1.4, wz, glass, F.ang);
      }
    };
    back(0, 26, 50, 14, 5, ashlar); // the main range across the court
    back(-19, 2, 12, 24, 5, ashlar); // the west wing
    back(19, 2, 12, 24, 5, ashlar); // the east wing
    // The screen: a low arcade across the front of the court.
    const [sx, sz] = at(F, 0, 0.8);
    archWall(26, 6, 1.6, 3, 4.5, sx, y, sz, ashlar, F.ang);
  }

  // ============================ THE TRON KIRK ============================
  if (P >= 3) {
    const F = frame(207, 1);
    const y = E(207);
    const [kx, kz] = at(F, 0, 13);
    box(22, 13, 24, kx, y - 3, kz, ashlar, F.ang);
    gable(22, 24, 7, kx, y + 10, kz, slate, F.ang + 90);
    // The steeple on the street front.
    const [sx, sz] = at(F, 0, 2.5);
    box(6.5, 21, 6.5, sx, y - 3, sz, ashlar, F.ang);
    if (P === 3) spire4(3.4, 3, sx, y + 18, sz, lead, F.ang); // 1647: the tower, roofed
    else if (P === 4) { box(4.2, 5, 4.2, sx, y + 18, sz, timber, F.ang); spire4(2.1, 20, sx, y + 23, sz, lead, F.ang); } // the timber spire, 1671
    else { cyl(2.2, 2.6, 8, sx, y + 18, sz, ashlar, 8); cyl(0, 2.2, 16, sx, y + 26, sz, ashlar, 8); } // the stone spire, 1828
  }

  // ============================ THE NETHERBOW PORT ============================
  // The town's east gate, across the street where St Mary's Street and Jeffrey
  // Street now meet it: with the Flodden Wall (1513), rebuilt 1571 and 1606,
  // taken down in 1764. Its shape here follows the old views loosely.
  if (P === 2 || P === 3) {
    const F = frame(425, -1);
    const y = E(425);
    const [gx, gz] = [425, zc(425)];
    const across = F.ang + 90;
    const gw = 2 * hw(425) + 8;
    archWall(gw, P === 2 ? 10 : 12, 7, 4.2, 6.5, gx, y, gz, ashlarDk, across);
    // The Flodden Wall running off either side.
    for (const s of [-1, 1]) {
      const [wx, wz] = [gx + s * F.ax * (gw / 2 + 20), gz + s * F.az * (gw / 2 + 20)];
      box(40, 7, 1.6, wx, Math.max(0, ground(wx, wz) - 2), wz, ashlarDk, across);
    }
    if (P === 2) {
      for (let k = -2; k <= 2; k++) box(1.2, 1.2, 7.4, gx + F.ax * k * 2.6, y + 10, gz + F.az * k * 2.6, ashlarDk, across);
    } else {
      // 1606: a central tower and spire over the arch, round towers either side.
      box(7, 10, 7, gx, y + 12, gz, ashlarDk, F.ang);
      spire4(3.5, 14, gx, y + 22, gz, slate, F.ang);
      cyl(0.25, 0.25, 2, gx, y + 36, gz, gold, 6);
      for (const s of [-1, 1]) {
        const tx = gx + s * F.ax * (gw / 2 - 2) + F.tx * 2, tz = gz + s * F.az * (gw / 2 - 2) + F.tz * 2;
        cyl(3, 3, 15, tx, y - 1, tz, ashlarDk, 12);
        cyl(0, 3.4, 6, tx, y + 14, tz, slate, 12);
      }
    }
  }

  // ============================ JOHN KNOX HOUSE ============================
  // On the north side near the Netherbow (c. 1490 on): it keeps its timber
  // galleries to this day, standing forward into the street.
  if (P >= 2) {
    const F = frame(372, -1);
    const y = E(372);
    const [hx, hz] = at(F, 0, 5);
    box(10, 4 * STOREY, 10, hx, y - 1, hz, wallMats[2], F.ang);
    const [gx, gz] = at(F, 0, -1.2);
    box(10.4, 2 * STOREY, 2.4, gx, y + STOREY, gz, timber, F.ang);
    gable(10, 12, 6, hx, y + 4 * STOREY - 1, hz - F.az * 0.6, slate, F.ang + 90);
  }

  // ========================== GLADSTONE'S LAND ==========================
  // 1617-20 on the north side of the Lawnmarket: six storeys with an arcade
  // of shop booths at the street.
  if (P >= 3) {
    const F = frame(-172, -1);
    const y = E(-172);
    const [lx, lz] = at(F, 0, 9);
    box(8, 6 * STOREY + 2, 18, lx, y - 2, lz, wallMats[2], F.ang);
    gable(8, 18, 6, lx, y + 6 * STOREY, lz, pantile, F.ang + 90);
    const [ax, az] = at(F, 0, 0.6);
    archWall(8.4, 3.4, 1.2, 2.4, 2.8, ax, y, az, wallMats[3], F.ang);
  }

  // ========================== THE IMPROVERS' CUTS ==========================
  if (P >= 4) {
    // North Bridge: 1763 the first ground cleared; finished 1772.
    if (P >= 5) {
      const y = E(228);
      for (let k = 0; k < 6; k++) {
        const x = 226 - k * 3.6, z = -100 - k * 17;
        box(18, 2, 17.5, x, y - 2, z, ashlarDk, 78);
        const g = ground(x, z);
        if (k > 0) box(4, y - 2 - g + 1, 14, x, g - 1, z, ashlarDk, 78);
      }
    }
  }
  if (P >= 5) {
    // George IV Bridge (1829-34), on arches over the Cowgate, lined at its north end.
    const y = E(-90);
    for (let k = 0; k < 9; k++) {
      const t = (k + 0.5) / 9;
      const x = lerp(-96, -60, t), z = lerp(16, 150, t);
      box(15, 2, 16, x, y - 2, z, ashlarDk, 75);
      const g = ground(x, z);
      // The arches let daylight through east-west, under the deck.
      if (g < y - 6) archWall(15.6, y - 2 - g, 14, 9, Math.min(12, (y - 2 - g) * 0.8), x, g - 0.5, z, ashlarDk, 75);
    }
    // South Bridge (1780s): a street on hidden arches, lined both sides.
    for (let k = 0; k < 6; k++) {
      const x = 240 + k * 7, z = -45 + k * 22;
      for (const s of [-1, 1]) {
        const bx = x + s * 13, top = E(232) - k * 1.2 + 4 * STOREY;
        box(16, top - ground(bx, z) + 3, 12, bx, ground(bx, z) - 3, z, wallMats[k % wallMats.length], 72);
        gable(16, 12, 4, bx, top, z, slate, 72);
        for (let st = 1; st < 4; st++) for (let w = -2; w <= 2; w++) {
          const c = Math.cos((72 * Math.PI) / 180), sn = Math.sin((72 * Math.PI) / 180);
          // Face the bridge's roadway (toward the middle line).
          const off = -s * 6.06;
          pane(1, 1.5, bx + w * 3 * c + sn * off, top - (4 - st) * STOREY + 1.4, z + w * 3 * sn - c * off, glass, 72 + (s < 0 ? 180 : 0));
        }
      }
    }
    // The Bank of Scotland at the head of the Mound (1802-06); its great dome is Victorian.
    const by = ground(-125, -89);
    box(P >= 6 ? 44 : 30, 20, 24, -124, by - 2, -92, ashlar);
    cyl(P >= 6 ? 6 : 4, P >= 6 ? 6 : 4.5, 4, -124, by + 18, -92, ashlar, 16);
    cyl(0, P >= 6 ? 6.5 : 4.5, P >= 6 ? 9 : 3, -124, by + 22, -92, lead, 16);
    if (P >= 6) cyl(0.5, 0.5, 3, -124, by + 31, -92, gold, 6);
  }

  // ============================ TODAY'S SKYLINE ============================
  if (P >= 6) {
    // The Hub (1842-45, built as the Tolbooth Kirk): its spire, about 70 m
    // high, is the highest point in the Old Town.
    const hy = E(-258);
    box(20, 15, 32, -258, hy - 4, 86, kirk);
    gable(20, 32, 8, -258, hy + 11, 86, slate, 90);
    box(9, 28, 9, -258, hy - 4, 67, kirk);
    for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) spire4(0.6, 6, -258 + dx * 4, hy + 24, 67 + dz * 4, kirk);
    cyl(0, 4.4, 42, -258, hy + 24, 67, kirk, 8);
    // Ramsay Garden (1890s): white harl and red stone, turrets and timber.
    const rg: Array<[number, number, number, number, THREE.Material]> = [
      [-372, 30, 16, 7, harlWhite], [-356, 24, 14, 8, redStone], [-340, 30, 12, 7, harlWhite], [-326, 22, 10, 6, redStone],
    ];
    for (const [x, z, w, st, m] of rg) {
      const gy = ground(x, z);
      box(w, st * STOREY + 2, 14, x, gy - 2, z, m, -10);
      gable(w, 14, 5, x, gy + st * STOREY, z, slate, -10);
      cyl(2.2, 2.2, st * STOREY + 4, x + w / 2, gy - 2, z - 7, m, 10);
      cyl(0, 2.6, 6, x + w / 2, gy + st * STOREY + 2, z - 7, slate, 10);
      box(w * 0.7, 4, 0.8, x - 1, gy + st * STOREY - 5, z - 7.3, timber, -10);
    }
    // The Castlehill reservoir (Victorian), a plain walled block.
    box(28, 9, 26, -326, E(-326) - 4, 38, ashlarDk, -3);
    // The Camera Obscura on the Outlook Tower: a 17th-century land raised in the 1800s.
    const oF = frame(-286, -1);
    const [ox, oz] = at(oF, 0, 7);
    box(11, 7 * STOREY, 14, ox, E(-286) - 3, oz, wallMats[1], oF.ang);
    cyl(2.8, 2.8, 3, ox, E(-286) + 7 * STOREY - 3, oz, ashlar, 12);
    cyl(0, 3, 3, ox, E(-286) + 7 * STOREY, oz, lead, 12);
    // New College and the Assembly Hall (1840s): twin towers facing the Mound.
    const ny = ground(-255, -40);
    box(46, 16, 40, -255, ny - 3, -38, ashlar);
    gable(46, 40, 6, -255, ny + 13, -38, slate);
    for (const x of [-272, -238]) {
      box(7, 32, 7, x, ny - 3, -60, ashlar);
      for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) spire4(0.5, 5, x + dx * 3, ny + 29, -60 + dz * 3, ashlar);
    }
    // The Mercat Cross's unicorn is gilded (above); the Heart of Midlothian
    // marks the Tolbooth's door in the setts.
    box(2.4, 0.1, 2.4, -33, E(-33) + 0.12, -11, plain('#8a3b33'));
  }

  // ============================ THE STREET ============================
  // Setts (cobbles) along the street, on the globe as well as in the viewer.
  {
    const pos: number[] = [];
    const idx: number[] = [];
    const nor: number[] = [];
    let n = 0;
    for (let x = -345; x <= XMAX - 5; x += 5) {
      const F = frame(x, -1);
      const h = hw(x);
      const y = E(x) + 0.12;
      const cz = zc(x);
      pos.push(x + F.ax * h, y, cz + F.az * h, x - F.ax * h, y, cz - F.az * h);
      nor.push(0, 1, 0, 0, 1, 0);
      if (n > 0) {
        const a = (n - 1) * 2;
        idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
      }
      n++;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    put(g, cobble, M4.identity());
    g.dispose();
  }

  // ============================ THE RIDGE (viewer only) ============================
  {
    const G = 5;
    const nx = Math.round((XMAX - XMIN) / G), nz = Math.round((ZMAX - ZMIN) / G);
    const pos: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];
    const grass = new THREE.Color('#5f7a3d'), grassDk = new THREE.Color('#516b34');
    const yard = new THREE.Color(P <= 2 ? '#6d7a45' : '#77705f'), street = new THREE.Color('#6a655c');
    for (let k = 0; k <= nz; k++) {
      for (let i = 0; i <= nx; i++) {
        const x = XMIN + i * G, z = ZMIN + k * G;
        // Close the ridge down to the viewer's flat ground at the edges.
        const edge = Math.min(x - XMIN, XMAX - x, z - ZMIN, ZMAX - z);
        const y = ground(x, z) * clamp(edge / 25, 0, 1);
        pos.push(x, edge <= 0 ? 0 : y - 0.25, z);
        const d = Math.abs(z - zc(x)) - hw(x);
        const c = d <= 0 && x > -345 ? street : d < 85 && x > -345 ? yard : rnd(i, k) > 0.5 ? grass : grassDk;
        col.push(c.r, c.g, c.b);
      }
    }
    for (let k = 0; k < nz; k++) {
      for (let i = 0; i < nx; i++) {
        const a = k * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const ridge = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }));
    ridge.userData.viewerOnly = true;
    root.add(ridge);
  }

  // ============================ FLUSH ============================
  for (const [mat, b] of bins) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
    g.setIndex(b.idx);
    root.add(new THREE.Mesh(g, mat));
  }
  UNIT.dispose();
  PLANE.dispose();
  // stoneMat is the shared rubble texture; these lands are drawn in plain
  // colours (kept so every site model has one signature).
  void stoneMat;
}
