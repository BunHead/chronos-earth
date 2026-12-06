import * as THREE from 'three';

/**
 * The Royal Mile, lower part: the Canongate, from the Netherbow down to the
 * Palace of Holyroodhouse and the ruins of Holyrood Abbey, through its
 * history. A REPRESENTATION, not a survey.
 *
 * WHY ITS OWN MODEL. The upper part of the Royal Mile (royalMile.ts, Castlehill
 * to the Netherbow) ends at the Netherbow Port, the old town gate. Beyond it
 * lay a different burgh, the Canongate, which belonged to Holyrood Abbey. This
 * model carries on from where that one stops. The two meet at the Netherbow:
 * this model's west edge is that model's east edge (see FRAME).
 *
 * WHAT IS IN IT. The street and the houses ("lands") on both sides; the
 * Canongate Tolbooth, the Canongate Kirk, Huntly House, Moray House,
 * Queensberry House, Whitefoord House, White Horse Close, Abbey Strand; the
 * Palace of Holyroodhouse and Holyrood Abbey; the Scottish Parliament and
 * Dynamic Earth at the foot. The Netherbow Port itself is drawn by the upper
 * model (it stood 1513-1764 just west of the join), not again here.
 *
 * SOURCES (read 3 Dec 2026).
 *  - THE STREET LINE: Esri's World Imagery (z18-19) and World Topo Map tiles,
 *    and the Wikidata coordinates of about 60 listed buildings on the
 *    Canongate (Historic Environment Scotland numbers: odd numbers on the
 *    north side, even on the south, e.g. LB28433 167-169 Canongate, LB28445
 *    Huntly House, LB28449 Moray House, LB28454 238-244 Canongate). The line
 *    was drawn over the photo and checked by eye: good to about 5-10 m.
 *  - THE PALACE AND THE ABBEY: their outline from Esri's World Topo Map,
 *    checked on the photo. The palace is a square of about 66 m round a
 *    court, turned so its long axis runs to a bearing of about 74 degrees
 *    (east-north-east); the abbey nave runs along its north side on the same
 *    line. The topo map and the photo differ by up to about 8 m on the nave's
 *    north wall (the photo is taken at a slant); the nave is laid between them.
 *  - Landmarks placed from Wikidata: the Canongate Tolbooth (55.9515, -3.1800,
 *    LB27582), the Kirk of the Canongate (55.95172, -3.17956, LB26823), Huntly
 *    House (55.9513, -3.17956), Moray House (55.951, -3.18051), Queensberry
 *    House (55.952, -3.17598, LB28440), Whitefoord House (55.95253, -3.17643),
 *    White Horse Close (LB28427), Abbey Strand (55.95289, -3.17389), the
 *    palace fountain (55.9526, -3.17292), the Scottish Parliament
 *    (55.95222, -3.17472) and Dynamic Earth (55.9506, -3.17437).
 *  - Dates (Wikipedia, "Holyrood Abbey", "Holyrood Palace", "The Canongate",
 *    "Canongate Tolbooth", "Canongate Kirk", "Museum of Edinburgh", "Moray
 *    House School of Education", "Queensberry House", "White Horse Close",
 *    "Scottish Parliament Building", "Dynamic Earth"): the abbey founded by
 *    David I in 1128; the burgh allowed by David I's charter, c. 1143; the
 *    abbey church rebuilt 1195-1230 (six-bay aisled choir, transepts with a
 *    central tower, eight-bay aisled nave, twin west towers); James IV's
 *    palace 1501-05 round a quadrangle west of the cloister, with a gatehouse
 *    (pulled down 1753); James V's tower 1528-36; burnt by the English 1544;
 *    the choir and transepts pulled down 1570, the nave kept as the parish
 *    kirk with a new east gable; the palace burnt in 1650 and rebuilt by Sir
 *    William Bruce 1671-79 with a matching south-west tower; the Tolbooth
 *    1591 (restored 1875, its clock 1884); Huntly House 1570; Moray House
 *    after 1618; Queensberry House 1667-70; the Canongate Kirk 1688-91;
 *    White Horse Close late 1600s; the abbey's stone roof (1758-60) fell on
 *    2 December 1768; Robert Reid cleared the palace's outbuildings 1824-34;
 *    the burgh joined to Edinburgh 1856; brewers on the Dynamic Earth site
 *    until the mid-1990s; the 1950s-60s rebuilding of the Canongate; Dynamic
 *    Earth 1999; the Parliament 2004.
 *  - Levels: the street falls from about 67 m above the sea at the Netherbow
 *    (the upper model's figure) to about 42 m at Holyrood. Judged, not surveyed.
 *
 * NOT SOURCED, so drawn plainly and hedged in the notes: the size and shape of
 * each house (plot widths, storeys, roofs are a pattern, not a record), the
 * first abbey church (known only from excavation), the shape of James IV's
 * palace, the heights of towers and the Parliament's roofs (drawn as simple
 * "upturned boats"), the Victorian brewery buildings (a pattern), the side
 * slopes. The abbey's south-west tower: twin west towers are recorded; only
 * the north-west one stands today. It is drawn until the roof fell in 1768.
 *
 * LEFT OUT: Calton Road and the New Street gasworks behind the north side;
 * Holyrood Road behind the south side; Acheson House and Panmure House (in
 * closes); the Queen's Gallery; Holyrood Park beyond the palace gardens.
 *
 * FRAME. Metres from the placement pin (55.9518, -3.1777, Wikidata's point for
 * The Canongate, Q4251125): x = EAST, z = SOUTH (north = -Z), y = metres above
 * BASE (38 m above the sea). Scaled by U at the end; the fit's facing is 0
 * (north-up). The west edge, x = -380, is x = 450 in the upper model's frame.
 *
 * THROUGH TIME (buildFrac):
 *  1  < 0.17  1128  the abbey founded: a small church, a few houses on the road
 *  2  < 0.32  1513  the great Gothic abbey; James IV's palace; timber houses
 *  3  < 0.47  1647  James V's tower; only the nave left; the Tolbooth,
 *                   Huntly House, Moray House; stone lands
 *  4  < 0.62  1691  Bruce's palace; the Canongate Kirk; Queensberry House
 *  5  < 0.77  1834  Georgian: the abbey a roofless ruin; Whitefoord House
 *  6  < 0.92  1880  Victorian: breweries; the Tolbooth restored; soot-black
 *  7  ≥ 0.92  2004  today: the Parliament, Dynamic Earth, the rebuilt houses
 */
export function buildCanongate(
  group: THREE.Group,
  buildFrac: number | undefined,
  stoneMat: (color: string) => THREE.Material,
): void {
  const U = 0.1; // metres → model units
  const f = buildFrac ?? 1;
  const P = f < 0.17 ? 1 : f < 0.32 ? 2 : f < 0.47 ? 3 : f < 0.62 ? 4 : f < 0.77 ? 5 : f < 0.92 ? 6 : 7;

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
  // Walls: the same palette as the upper model, stage by stage. Soot-black in
  // the 1800s; harled and cleaned in the 1950s-60s rebuilding.
  const WALLS: Record<number, string[]> = {
    1: ['#9c8a6c', '#a8987a'],
    2: ['#a89c86', '#bdb19a', '#c9bfa9'],
    3: ['#b3a891', '#c6bba3', '#d6cdb9', '#a99d86'],
    4: ['#aea38c', '#c2b79f', '#d2c9b4', '#9f947e'],
    5: ['#9b9180', '#a99f8b', '#8c8373', '#b0a690'],
    6: ['#8c8373', '#9b9180', '#7d7568', '#a99f8b'],
    7: ['#c9c0ab', '#a49a87', '#e3ddcf', '#b9ae98'],
  };
  const wallMats = WALLS[P].map((c) => plain(c));
  const timber = plain('#6b4a2e'), timberLt = plain('#866142');
  // Lead roofs share the slate's mesh (one mesh per material keeps the .glb in few pieces).
  const thatch = plain('#8f7a4c'), slate = plain('#4d545d'), pantile = plain('#9b5a3c'), lead = slate;
  const glass = plain('#262b31', 0.5, 0.1);
  // The abbey: pale sandstone when whole; weathered darker as a ruin.
  const ashlar = plain(P === 6 ? '#a59c8b' : '#cfc6b0'), ashlarDk = plain('#9e9583');
  const abbeyMat = plain(P >= 5 ? '#8a8172' : '#bdb29b'), abbeyDk = P >= 5 ? plain('#756d60') : ashlarDk;
  const cobble = plain(P <= 1 ? '#7a6a52' : '#6f6a62'), gold = plain('#c9a240', 0.45, 0.5);
  const harlWhite = plain('#e8e2d4'), brick = plain('#8a4a36'), grassMat = plain('#5f7f3e');
  // Today's few extra colours reuse meshes already there: the pods' oak is
  // timber, the membrane is the white harl, the pool is slate-dark.
  const concrete = plain('#c9c6bd'), oak = timber;
  const membrane = harlWhite, water = slate;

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

  /** A rounded hull (half an ellipsoid, flat side down): the Parliament's
   * "upturned boat" roofs. len along local x after turning `ang`. */
  const HULL = new THREE.SphereGeometry(1, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  const hull = (len: number, wid: number, h: number, x: number, y: number, z: number, mat: THREE.Material, ang: number) => {
    M4.compose(PS.set(x, y, z), rot(ang), SC.set(len / 2, h, wid / 2));
    put(HULL, mat, M4);
  };
  /** Half a cylinder lying along local x (a barrel vault or a tent). */
  const barrel = (len: number, r: number, h: number, x: number, y: number, z: number, mat: THREE.Material, ang: number) => {
    const g = new THREE.CylinderGeometry(1, 1, 1, 20, 1, false, 0, Math.PI);
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2);
    M4.compose(PS.set(x, y, z), rot(ang).clone().multiply(q), SC.set(h, len, r));
    put(g, mat, M4);
    g.dispose();
  };

  // ======================= THE STREET (metres, x E, z S) =======================
  /** The street's middle line, west to east: [x, z of the middle, half-width].
   * Drawn over Esri's photo and checked against the listed buildings. The last
   * point is Abbey Strand, which runs on to the palace gates. */
  const CL: ReadonlyArray<readonly [number, number, number]> = [
    [-380, 134, 7], [-300, 104, 7], [-220, 76, 7], [-150, 50, 7.5], [-80, 24, 7.5], [0, -5, 7.5],
    [60, -33, 7.5], [120, -63, 7], [180, -92, 7], [232, -118, 7], [268, -110, 6],
  ];
  /** Street level above sea, judged: 67 m at the Netherbow, about 42 m at Holyrood. */
  const LV: ReadonlyArray<readonly [number, number]> = [
    [-380, 67], [-250, 62], [-150, 57], [-50, 52], [50, 48], [150, 45], [240, 43], [450, 42],
  ];
  const BASE = 38;
  const XMIN = -380, XMAX = 450, ZMIN = -240, ZMAX = 230;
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
  /** The ground: the street on its low ridge; the north side falls to the
   * valley of Calton Road, steeply at the west end and hardly at all by
   * Holyrood; the south side falls gently to Holyrood Road. Indicative. */
  const ground = (x: number, z: number) => {
    const s = z - zc(x);
    const d = Math.abs(s) - hw(x);
    const e = E(x);
    if (d <= 0) return e;
    const t = clamp((x + 380) / 480, 0, 1);
    const maxDrop = s < 0 ? lerp(20, 2, t) : lerp(9, 1, t);
    return Math.max(2, e - Math.min(maxDrop, (s < 0 ? 0.3 : 0.12) * d));
  };

  /** The frontage at x on one side (-1 north, +1 south). */
  const frame = (x: number, side: -1 | 1) => {
    const dz = (zc(x + 1) - zc(x - 1)) / 2;
    const L = Math.hypot(1, dz);
    const tx = 1 / L, tz = dz / L;
    const ax = side < 0 ? tz : -tz, az = side < 0 ? -tx : tx;
    const h = hw(x);
    return { px: x + ax * h, pz: zc(x) + az * h, tx, tz, ax, az, ang: (Math.atan2(tz, tx) * 180) / Math.PI };
  };
  type Frame = ReturnType<typeof frame>;
  const at = (F: Frame, u: number, v: number): [number, number] => [F.px + F.tx * u + F.ax * v, F.pz + F.tz * u + F.az * v];

  // ===================== THE PALACE FRAME (Esri topo + photo) =====================
  // The palace square's middle, and its axis: bearing about 74 degrees, so
  // turned 16 degrees north of east. u runs along the axis (east-north-east),
  // v across it (south-south-east). The west front is at u = -33.
  const PAL = { x: 351.75, z: -105.6 };
  const PANG = -16;
  const pc = Math.cos((PANG * Math.PI) / 180), ps = Math.sin((PANG * Math.PI) / 180);
  const pp = (u: number, v: number): [number, number] => [PAL.x + u * pc - v * ps, PAL.z + u * ps + v * pc];
  const palY = E(330) - 1; // the palace's ground, about 41 m above the sea
  /** A box in the palace frame: (u, v) its middle, w along u, d along v. */
  const pbox = (w: number, h: number, d: number, u: number, v: number, y: number, mat: THREE.Material) => {
    const [x, z] = pp(u, v);
    box(w, h, d, x, y, z, mat, PANG);
  };
  const pgable = (w: number, d: number, rise: number, u: number, v: number, y: number, mat: THREE.Material, across = false) => {
    const [x, z] = pp(u, v);
    gable(w, d, rise, x, y, z, mat, PANG + (across ? 90 : 0));
  };
  /** A ridged roof over a palace-frame block, its ridge along the longer side. */
  const proof = (w: number, d: number, rise: number, u: number, v: number, y: number, mat: THREE.Material) =>
    w >= d ? pgable(w, d, rise, u, v, y, mat) : pgable(d, w, rise, u, v, y, mat, true);
  /** Window panes on one face of a palace-frame block: face 'w' | 'e' | 'n' | 's'. */
  const pwins = (face: 'w' | 'e' | 'n' | 's', u0: number, u1: number, along: number, y0: number, rows: number, step: number, gap = 3.2) => {
    const n = Math.max(1, Math.floor((u1 - u0) / gap));
    // A pane faces local +z of its turn: west face → PANG + 90 - 180, etc.
    const ang = { s: PANG, n: PANG + 180, w: PANG + 90, e: PANG - 90 }[face];
    for (let r = 0; r < rows; r++) for (let k = 0; k < n; k++) {
      const t = u0 + ((u1 - u0) / n) * (k + 0.5);
      const [x, z] = face === 'w' || face === 'e' ? pp(along, t) : pp(t, along);
      pane(1.1, 1.8, x, y0 + r * step, z, glass, ang);
    }
  };

  // ======================= WHAT STANDS WHERE, WHEN =======================
  type Zone = { x0: number; x1: number; z0: number; z1: number };
  const zones: Zone[] = [];
  const keepOff = (x0: number, x1: number, z0: number, z1: number) => zones.push({ x0, x1, z0, z1 });
  const blocked = (x: number, z: number) => zones.some((q) => x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1);
  if (P >= 3) keepOff(-162, -128, 0, 44); // the Canongate Tolbooth, 1591
  if (P >= 3) keepOff(-130, -100, 50, 80); // Huntly House, 1570
  if (P >= 3) keepOff(-192, -160, 62, 110); // Moray House, after 1618
  if (P >= 4) keepOff(-136, -96, -40, 32); // the Canongate Kirk and its forecourt, 1688-91
  if (P >= 4) keepOff(88, 128, -50, 5); // Queensberry House, 1667-70, behind its court
  if (P >= 4) keepOff(108, 156, -140, -78); // White Horse Close, late 1600s
  if (P >= 5) keepOff(62, 100, -100, -60); // Whitefoord House, 1769
  if (P >= 7) keepOff(86, 290, -120, 230); // the Parliament, 2004, and Dynamic Earth, 1999
  keepOff(228, XMAX, -400, 400); // Abbey Strand and the palace precinct

  // ============================ THE LANDS ============================
  // The burgage plots of the canons' burgh: each keeps its width and place
  // through every stage, and what stands on it changes with the times.
  type Plot = { side: -1 | 1; x: number; w: number; i: number };
  const plots: Plot[] = [];
  for (const side of [-1, 1] as const) {
    let x = -366;
    let i = side < 0 ? 5000 : 6000;
    while (x < 228) {
      const w = 7 + 6 * rnd(i, 3);
      const close = 1 + 0.8 * rnd(i, 4);
      if (x + w > 228) break;
      plots.push({ side, x: x + w / 2, w, i });
      x += w + close;
      i++;
    }
  }
  /** Storeys at the street, by stage (a pattern, not a record). The Canongate
   * was lower than Edinburgh: a burgh of courtiers' houses with gardens. */
  const storeysFor = (p: Plot) => {
    const r = rnd(p.i, 7), q = rnd(p.i, 8);
    switch (P) {
      case 1: return 1 + (r > 0.6 ? 1 : 0);
      case 2: return 2 + Math.floor(r * 2.4);
      case 3: return 3 + Math.floor(r * 3.2) + (q > 0.92 ? 1 : 0);
      case 4: case 5: return 4 + Math.floor(r * 3.2) + (q > 0.9 ? 1 : 0);
      case 6: return 4 + Math.floor(r * 3);
      default: return 3 + Math.floor(r * 3) + (q > 0.85 ? 1 : 0);
    }
  };
  const STOREY = 3;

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
    if (o.roof === thatch || (o.timberFront && rnd(o.key, 11) > 0.5)) {
      gable(d, w, Math.min(5.5, w * (o.roof === thatch ? 0.7 : 0.5)), cx, yTop, cz, o.roof, F.ang + 90, 0.3);
    } else {
      gable(w, d, d * (0.3 + 0.1 * rnd(o.key, 12)), cx, yTop, cz, o.roof, F.ang, 0.3);
      if (o.storeys >= 3) {
        const [hx, hz] = at(F, u - w / 2 + 0.8, v0 + d / 2);
        box(1.2, d * 0.3 + 2, 2.4, hx, yTop, hz, o.wall, F.ang);
      }
    }
    if (o.timberFront && o.storeys >= 2) {
      const [gx, gz] = at(F, u, v0 - 0.7);
      box(w - 0.3, (o.storeys - 1) * STOREY - 0.2, 1.6, gx, o.streetY + STOREY, gz, rnd(o.key, 13) > 0.5 ? timber : timberLt, F.ang);
    }
    if (P >= 2) {
      const toStreet = F.ang + (F.az < 0 ? 0 : 180);
      const n = Math.max(1, Math.floor((w - 1) / 2.6));
      const vFace = o.timberFront ? v0 - 1.55 : v0 - 0.06;
      for (let s = 1; s < o.storeys; s++) {
        for (let k = 0; k < n; k++) {
          const [wx, wz] = at(F, u - w / 2 + (w / n) * (k + 0.5), vFace);
          pane(0.9, 1.4, wx, o.streetY + s * STOREY + 1.4, wz, glass, toStreet);
        }
      }
      if (o.backWindows) {
        const yb = Math.max(o.streetY - 3 * STOREY, ground(bx, bz));
        for (let y = yb + 1.6; y < yTop - 1; y += STOREY) {
          for (let k = 0; k < n; k++) {
            const [wx, wz] = at(F, u - w / 2 + (w / n) * (k + 0.5), v0 + d + 0.06);
            pane(0.9, 1.4, wx, y, wz, glass, toStreet + 180);
          }
        }
      }
    }
  };

  /** Back buildings down each close: [blocks behind, storeys]. Fewer than in
   * Edinburgh: the Canongate's plots ran back to gardens. */
  const BACKS: Record<number, [number, number]> = { 1: [0, 1], 2: [1, 2], 3: [2, 3], 4: [2, 3], 5: [2, 4], 6: [3, 4], 7: [2, 3] };

  for (const p of plots) {
    const F = frame(p.x, p.side);
    const [fx, fz] = at(F, 0, 6);
    if (blocked(fx, fz)) continue;
    // In the first years of the burgh most plots were still empty.
    if (P === 1 && rnd(p.i, 1) > 0.35) continue;
    // Victorian gaps (yards, works) and 1950s open courts.
    if ((P === 6 || P === 7) && rnd(p.i, 2) > 0.9) continue;
    const st = storeysFor(p);
    const streetY = E(p.x);
    const timberFront = P <= 2 || (P === 3 && rnd(p.i, 9) > 0.7);
    const roof = P <= 1 ? thatch : P === 2 ? (rnd(p.i, 10) > 0.5 ? thatch : slate) : P <= 5 && rnd(p.i, 10) > 0.75 ? pantile : slate;
    const d = P <= 2 ? 8 + 3 * rnd(p.i, 5) : 11 + 5 * rnd(p.i, 5);
    // The 1950s-60s rebuilding harled many fronts white.
    const wall = P === 7 && rnd(p.i, 15) > 0.6 ? harlWhite : wallMats[Math.floor(rnd(p.i, 6) * wallMats.length)];
    land({ F, u: 0, v0: 0, w: p.w - 0.3, d, storeys: st, wall, roof, timberFront, key: p.i, streetY, backWindows: p.side < 0 && P >= 3 });
    const [nb, bst] = BACKS[P];
    let v = d + 1 + 2 * rnd(p.i, 14);
    for (let k = 0; k < nb; k++) {
      if (rnd(p.i, 20 + k) < (P <= 2 ? 0.5 : 0.2)) { v += 12; continue; }
      const bd = 9 + 6 * rnd(p.i, 30 + k);
      const bw = Math.max(4, p.w - 1.2);
      const [bx, bz] = at(F, -0.6, v + bd / 2);
      if (blocked(bx, bz) || bz < ZMIN + 25 || bz > ZMAX - 25) break;
      const [nx, nz] = at(F, -0.6, v);
      const bs = Math.max(1, bst + Math.floor(rnd(p.i, 40 + k) * 3) - 1);
      land({
        F, u: -0.6, v0: v, w: bw, d: bd, storeys: bs, wall: wallMats[Math.floor(rnd(p.i, 50 + k) * wallMats.length)],
        roof: P <= 1 ? thatch : roof, timberFront: false, key: p.i * 7 + k, streetY: ground(nx, nz), backWindows: p.side < 0 && P >= 3,
      });
      v += bd + 2 + 6 * rnd(p.i, 60 + k);
    }
  }

  // ========================= THE CANONGATE TOLBOOTH =========================
  // 1591, on the north side: a tower with a spire and two corner turrets
  // (bartizans), and the council house to its east. Restored 1875; its clock,
  // hung out over the street on iron brackets, is dated 1884.
  if (P >= 3) {
    const F = frame(-150, -1);
    const y = E(-150);
    const [tx, tz] = at(F, -6, 4);
    box(7.5, 17, 7.5, tx, y - 1, tz, wallMats[1], F.ang);
    cyl(0, 3.9, 9, tx, y + 16, tz, slate, 8, F.ang);
    for (const s of [-1, 1]) {
      const [bx, bz] = at(F, -6 + s * 3.6, 0.5);
      cyl(1.1, 1.1, 3, bx, y + 11, bz, wallMats[1], 8);
      cyl(0, 1.2, 2.6, bx, y + 14, bz, slate, 8);
    }
    const [hx, hz] = at(F, 6, 6);
    box(15, 3 * STOREY, 12, hx, y - 1, hz, wallMats[2], F.ang);
    gable(15, 12, 5, hx, y + 3 * STOREY - 1, hz, slate, F.ang);
    // An outside stair and the arcade at the street (indicative).
    const [ax, az] = at(F, 6, -0.6);
    archWall(14, 3.6, 1.2, 2.6, 3, ax, y, az, wallMats[1], F.ang);
    if (P >= 7) {
      const [cx, cz] = at(F, -6, -2.6);
      box(0.4, 0.4, 4.5, cx, y + 9.6, cz - F.az * 0.5, timber, F.ang); // the iron bracket
      cyl(1.1, 1.1, 0.5, cx, y + 8.6, cz, gold, 16, F.ang); // the clock (1884)
    }
  }

  // ============================ HUNTLY HOUSE ============================
  // 1570, on the south side: three harled gables to the street over a stone
  // ground floor; now the Museum of Edinburgh.
  if (P >= 3) {
    const F = frame(-116, 1);
    const y = E(-116);
    const [hx, hz] = at(F, 0, 8);
    const wall = P === 6 ? wallMats[0] : harlWhite;
    box(22, 4 * STOREY + 1, 16, hx, y - 2, hz, wall, F.ang);
    for (const u of [-7.2, 0, 7.2]) {
      const [gx, gz] = at(F, u, 8);
      gable(16, 7.2, 5.5, gx, y + 4 * STOREY - 1, gz, pantile, F.ang + 90, 0.2);
      const [jx, jz] = at(F, u, -0.6);
      box(7, 3 * STOREY - 0.6, 1.4, jx, y + STOREY, jz, wall, F.ang); // the jettied upper floors
      for (let s = 1; s < 4; s++) {
        const [px, pz] = at(F, u, -1.36);
        pane(1, 1.4, px, y + s * STOREY + 1.4, pz, glass, F.ang + 180);
      }
    }
  }

  // ============================ MORAY HOUSE ============================
  // After 1618, the Countess of Home's mansion on the south side, with its
  // balcony to the street and its gate piers with pyramid tops.
  if (P >= 3) {
    const F = frame(-176, 1);
    const y = E(-176);
    const [mx, mz] = at(F, 0, 12);
    box(20, 4 * STOREY, 24, mx, y - 2, mz, wallMats[2], F.ang);
    gable(20, 24, 7, mx, y + 4 * STOREY - 2, mz, slate, F.ang);
    const [bx, bz] = at(F, 0, -0.8);
    box(9, 0.4, 1.6, bx, y + STOREY + 1, bz, ashlarDk, F.ang); // the balcony
    for (const u of [-13.5, -10.5]) {
      const [gx, gz] = at(F, u, 0.3);
      box(1.5, 4.6, 1.5, gx, y, gz, ashlarDk, F.ang);
      spire4(0.9, 2.6, gx, y + 4.6, gz, ashlarDk, F.ang);
    }
    for (let s = 1; s < 4; s++) for (const u of [-6, -2, 2, 6]) {
      const [px, pz] = at(F, u, -0.06);
      pane(1, 1.6, px, y + s * STOREY + 1.2, pz, glass, F.ang + 180);
    }
  }

  // ============================ THE CANONGATE KIRK ============================
  // 1688-91 by James Smith, on the north side, set back behind a forecourt:
  // a cross-shaped kirk with a curved ("Dutch") gable to the street, a portico,
  // and the Canongate's stag's antlers and cross on top.
  if (P >= 4) {
    const F = frame(-116, -1);
    const y = E(-116) - 0.5;
    const kang = F.ang + 90; // the kirk's long axis runs back from the street
    const [kx, kz] = at(F, 0, 26);
    box(30, 13, 13, kx, y, kz, wallMats[1], kang); // nave and chancel
    gable(30, 13, 6, kx, y + 13, kz, slate, kang);
    const [tx, tz] = at(F, 0, 30);
    box(25, 12, 9, tx, y, tz, wallMats[1], F.ang); // the transepts
    gable(25, 9, 5, tx, y + 12, tz, slate, F.ang);
    // The curved gable on the street front.
    const [gx, gz] = at(F, 0, 10.6);
    box(13, 6, 1.2, gx, y + 13, gz, wallMats[1], F.ang);
    box(8, 4, 1.2, gx, y + 19, gz, wallMats[1], F.ang);
    cyl(1.6, 1.6, 1.2, gx, y + 22.4, gz, wallMats[1], 12, F.ang);
    box(0.25, 2.2, 0.25, gx, y + 24, gz, gold, F.ang); // the cross
    box(2.4, 0.25, 0.25, gx, y + 25.2, gz, gold, F.ang); // the antlers (drawn plainly)
    // The portico and its columns.
    const [px, pz] = at(F, 0, 8.6);
    box(7, 0.8, 3, px, y + 7.5, pz, ashlar, F.ang);
    for (const u of [-3, 3]) { const [cx, cz] = at(F, u, 7.6); cyl(0.45, 0.45, 7.5, cx, y, cz, ashlar, 10); }
  }

  // ============================ QUEENSBERRY HOUSE ============================
  // 1667-70, behind a court on the south side; a hospital 1803-1996; kept
  // inside the Parliament.
  if (P >= 4) {
    const F = frame(107, 1);
    const y = E(107);
    const [qx, qz] = at(F, 0, 27);
    const wall = P === 7 ? harlWhite : wallMats[2];
    box(26, 5 * STOREY, 14, qx, y - 1, qz, wall, F.ang);
    gable(26, 14, 5, qx, y + 5 * STOREY - 1, qz, slate, F.ang);
    const [wx, wz] = at(F, -9, 40);
    box(8, 4 * STOREY, 14, wx, y - 1, wz, wall, F.ang); // the back wing
    for (let s = 1; s < 5; s++) for (let k = 0; k < 7; k++) {
      const [px, pz] = at(F, -10.5 + k * 3.5, 19.94);
      pane(1, 1.6, px, y + s * STOREY + 0.6, pz, glass, F.ang + 180);
    }
  }

  // ============================ WHITE HORSE CLOSE ============================
  // Late 1600s, at the foot of the Canongate on the north side: a court of
  // white harled houses with outside stairs, the old coaching inn at its head.
  if (P >= 4) {
    const F = frame(132, -1);
    const y = E(132);
    const wall = P === 6 ? wallMats[0] : harlWhite;
    const [ix, iz] = at(F, 0, 44);
    box(26, 3 * STOREY, 9, ix, y - 1, iz, wall, F.ang); // the inn
    gable(26, 9, 4.5, ix, y + 3 * STOREY - 1, iz, pantile, F.ang);
    for (const u of [-11, 11]) {
      const [sx, sz] = at(F, u, 26);
      box(5, 2 * STOREY, 22, sx, y - 1, sz, wall, F.ang); // the side ranges
      gable(22, 5, 3, sx, y + 2 * STOREY - 1, sz, pantile, F.ang + 90);
    }
    for (const u of [-7, 2]) { const [sx, sz] = at(F, u, 38.6); box(3.4, 3, 2, sx, y - 1, sz, wall, F.ang); } // outside stairs
  }

  // ============================ WHITEFOORD HOUSE ============================
  // 1769, a Georgian house set back from the north side of the street.
  if (P >= 5) {
    const F = frame(80, -1);
    const y = E(80);
    const [hx, hz] = at(F, 0, 30);
    box(22, 3 * STOREY + 1, 13, hx, y - 1, hz, ashlar, F.ang);
    gable(22, 13, 3.5, hx, y + 3 * STOREY, hz, slate, F.ang);
    for (let s = 0; s < 3; s++) for (let k = 0; k < 5; k++) {
      const [px, pz] = at(F, -8 + k * 4, 23.44);
      pane(1.1, 1.8, px, y + s * STOREY + 1.6, pz, glass, F.ang);
    }
  }

  // ============================ ABBEY STRAND ============================
  // The houses of the abbey's sanctuary (1500s) on the north side, and James
  // IV's gatehouse across the Strand (two storeys, about 1502, pulled down 1753).
  if (P >= 2) {
    const F = frame(244, -1);
    const y = E(244);
    const [ax, az] = at(F, 0, 7);
    const st = P === 2 ? 2 : 4;
    box(22, st * STOREY, 12, ax, y - 1, az, P === 7 ? harlWhite : wallMats[1], F.ang);
    gable(22, 12, 5, ax, y + st * STOREY - 1, az, P === 2 ? thatch : slate, F.ang);
    const S = frame(244, 1);
    const [bx, bz] = at(S, -4, 7);
    box(18, (st - 1) * STOREY, 12, bx, y - 1, bz, wallMats[2], S.ang);
    gable(18, 12, 4, bx, y + (st - 1) * STOREY - 1, bz, slate, S.ang);
  }
  if (P >= 2 && P <= 4) {
    const [gx, gz] = [262, zc(262)];
    const F = frame(262, -1);
    archWall(20, 9, 8, 4.5, 6, gx, E(262) - 0.5, gz, ashlarDk, F.ang + 90);
    for (const s of [-1, 1]) cyl(1.6, 1.6, 11, gx + s * F.ax * 9.5, E(262) - 0.5, gz + s * F.az * 9.5, ashlarDk, 10);
    gable(8, 20, 3.5, gx, E(262) + 8.5, gz, slate, F.ang);
  }

  // ============================ HOLYROOD ABBEY ============================
  // The nave runs along the palace's north side, on the palace's axis. Its
  // west front is beside James V's tower; its east end is the gable of 1570.
  const NV = { u0: -16, u1: 42, v: -42.5, w: 19 }; // nave and aisles
  if (P === 1) {
    // The first church (1128), known only from excavation: drawn small and plain.
    pbox(30, 10, 9, 8, -42.5, palY, abbeyMat);
    pgable(30, 9, 4.5, 8, -42.5, palY + 10, slate);
    pbox(9, 8, 7, 27.5, -42.5, palY, abbeyMat);
    pgable(9, 7, 3.5, 27.5, -42.5, palY + 8, slate);
    pbox(7, 15, 7, -9, -42.5, palY, abbeyDk);
    // Timber cloister buildings for the canons, south of the church.
    for (const [u, v, w, d] of [[8, -24, 30, 7], [27, -14, 7, 26], [8, -4, 30, 7]] as const) {
      pbox(w, 5, d, u, v, palY, timber);
      proof(w, d, 3, u, v, palY + 5, thatch);
    }
  } else if (P <= 4) {
    // The Gothic abbey (1195-1230): an eight-bay aisled nave with twin west towers.
    const nl = NV.u1 - NV.u0, nu = (NV.u0 + NV.u1) / 2;
    pbox(nl, 21, 9, nu, NV.v, palY, abbeyMat); // the nave's high walls
    pgable(nl, 9, 6, nu, NV.v, palY + 21, P === 4 ? slate : lead);
    for (const s of [-1, 1]) {
      pbox(nl, 11, 5, nu, NV.v + s * 7, palY, abbeyDk); // the aisles
      for (let b = 0; b <= 8; b++) pbox(1.4, 13, 1.6, NV.u0 + 3 + (b * (nl - 6)) / 8, NV.v + s * 10.2, palY, abbeyDk); // buttresses
    }
    for (const s of [-1, 1]) {
      pbox(7, 30, 7, NV.u0 + 3.5, NV.v + s * 6.5, palY, abbeyDk); // the west towers
      const [tx, tz] = pp(NV.u0 + 3.5, NV.v + s * 6.5);
      spire4(3.5, 6, tx, palY + 30, tz, lead, PANG);
    }
    // The west door.
    const [dx, dz] = pp(NV.u0 - 0.4, NV.v);
    archWall(7, 9, 1, 3, 6, dx, palY, dz, abbeyDk, PANG + 90);
    if (P === 2) {
      // The crossing, its tower, the transepts and the six-bay choir
      // (pulled down 1570).
      pbox(12, 22, 38, NV.u1 + 6, NV.v - 4, palY, abbeyMat); // the transepts
      pgable(38, 12, 6, NV.u1 + 6, NV.v - 4, palY + 22, lead, true);
      pbox(12, 38, 12, NV.u1 + 6, NV.v, palY, abbeyDk); // the central tower
      const [cx, cz] = pp(NV.u1 + 6, NV.v);
      spire4(6, 7, cx, palY + 38, cz, lead, PANG);
      pbox(36, 21, 9, NV.u1 + 30, NV.v, palY, abbeyMat); // the choir
      pgable(36, 9, 6, NV.u1 + 30, NV.v, palY + 21, lead);
      for (const s of [-1, 1]) pbox(30, 11, 5, NV.u1 + 27, NV.v + s * 7, palY, abbeyDk);
      // The cloister, south of the nave and east of the palace.
      for (const [u, v, w, d] of [[24, -27, 36, 3], [24, -1, 36, 8], [40, -14, 8, 26]] as const) {
        pbox(w, d < 5 ? 4 : 9, d, u, v, palY, abbeyDk);
        if (d >= 5) proof(w, d, 3.5, u, v, palY + 9, slate);
      }
    } else {
      // From 1570: the nave alone, closed by a new east gable; the parish kirk,
      // then (from 1687) the Chapel Royal.
      pbox(1.6, 25, 19, NV.u1 + 0.8, NV.v, palY, abbeyDk);
    }
  } else {
    // A ROOFLESS RUIN since the stone roof fell on 2 December 1768. Standing
    // today: the west front and its north-west tower, the north aisle wall,
    // stumps of the arcade, and the east gable of 1570 with its great window.
    const nl = NV.u1 - NV.u0;
    const [wx, wz] = pp(NV.u0 - 0.4, NV.v + 2);
    archWall(12, 18, 1.4, 3.2, 7, wx, palY, wz, abbeyMat, PANG + 90); // the west front
    pbox(7, 24, 7, NV.u0 + 3.5, NV.v - 6.5, palY, abbeyDk); // the north-west tower, roofless
    // The north aisle wall, its top broken and lower to the east.
    for (let b = 0; b < 8; b++) {
      const u = NV.u0 + 7 + (b + 0.5) * ((nl - 7) / 8);
      pbox((nl - 7) / 8 + 0.1, 9 - b * 0.35 + rnd(b, 71) * 1.5, 1.2, u, NV.v - 9.3, palY, abbeyMat);
      pbox(1.4, 10 - b * 0.4, 1.8, u + (nl - 7) / 16, NV.v - 10.4, palY, abbeyDk); // buttress
      // The arcade: a few piers still standing, the rest as stumps.
      const ph = b < 3 ? 12 - b * 2 : 1 + rnd(b, 72) * 1.5;
      for (const s of [-1, 1]) pbox(1.6, s < 0 ? ph : ph * 0.6, 1.6, NV.u0 + 7 + b * ((nl - 7) / 8), NV.v + s * 4.5, palY, abbeyDk);
    }
    // The east gable (1570), a tall wall with a great window opening.
    const [ex, ez] = pp(NV.u1 + 0.8, NV.v);
    archWall(19, 19, 1.6, 6, 13, ex, palY, ez, abbeyDk, PANG + 90);
    // Fallen stones lie close to the walls, half sunk in the grass.
    for (let k = 0; k < 14; k++) {
      const u = NV.u0 + 8 + rnd(k, 81) * (nl - 10), v = NV.v - 6 + rnd(k, 82) * 12;
      pbox(1 + rnd(k, 83) * 1.5, 0.5 + rnd(k, 84) * 0.5, 1 + rnd(k, 85), u, v, palY - 0.2, abbeyDk);
    }
  }

  // ======================== THE PALACE OF HOLYROODHOUSE ========================
  if (P === 1) {
    // The abbey's guest house, west of the cloister (where kings lodged).
    pbox(20, 6, 9, -14, -14, palY, timber);
    pgable(20, 9, 3.5, -14, -14, palY + 6, thatch);
  } else if (P === 2) {
    // James IV's palace (1501-05), round a quadrangle west of the cloister:
    // its shape is not recorded; drawn as plain two-storey ranges.
    for (const [u, v, w, d] of [[-14, -27, 36, 8], [-14, 27, 36, 8], [-28, 0, 8, 46], [0, 0, 8, 46]] as const) {
      pbox(w, 10, d, u, v, palY, wallMats[1]);
      proof(w, d, 4, u, v, palY + 10, slate);
    }
  } else {
    // James V's tower (1528-36) at the north-west corner, with its round
    // corner turrets and their conical roofs; from 1671 the matching
    // south-west tower and Bruce's palace round its quadrangle.
    const tower = (v: number) => {
      pbox(16, 21, 17, -25, v, palY, ashlar);
      pbox(16.6, 1, 17.6, -25, v, palY + 21, ashlarDk);
      pgable(14, 15, 5, -25, v, palY + 21, slate, true);
      for (const tv of [v - 8.5, v + 8.5]) {
        const [tx, tz] = pp(-33, tv);
        cyl(2.4, 2.4, 22, tx, palY, tz, ashlar, 14);
        cyl(0, 2.8, 7, tx, palY + 22, tz, slate, 14);
        cyl(0.25, 0.25, 1.4, tx, palY + 29, tz, gold, 6);
      }
      pwins('w', v - 5, v + 5, -33.06, palY + 4, 5, 3.6, 3.4);
    };
    tower(-24.5);
    if (P === 3) {
      // James IV's ranges, burnt 1544 and patched; the 1633 west front.
      for (const [u, v, w, d] of [[-14, 27, 36, 8], [-28, 3, 8, 40], [0, 0, 8, 46], [-8, -27, 16, 8]] as const) {
        pbox(w, 11, d, u, v, palY, wallMats[1]);
        proof(w, d, 4, u, v, palY + 11, slate);
      }
    } else {
      tower(24.5);
      // Bruce's palace (1671-79): three storeys and an attic round a square
      // court with arcades; a two-storey west front between the towers, with
      // the royal arms and a crowned cupola over the door.
      const R = 16; // range depth
      const wallP = ashlar;
      pbox(66, 16, R, 0, -33 + R / 2, palY, wallP); // north range
      pbox(66, 16, R, 0, 33 - R / 2, palY, wallP); // south range
      pbox(R, 16, 66 - 2 * R, 33 - R / 2, 0, palY, wallP); // east range
      pbox(R - 5, 11, 32, -33 + 5 + (R - 5) / 2, 0, palY, wallP); // the west front, recessed
      pgable(48, R, 4, 8, -33 + R / 2, palY + 16, slate);
      pgable(48, R, 4, 8, 33 - R / 2, palY + 16, slate);
      pgable(66 - 2 * R, R, 4, 33 - R / 2, 0, palY + 16, slate, true);
      pgable(32, R - 5, 3, -33 + 5 + (R - 5) / 2, 0, palY + 11, slate, true);
      const [cx, cz] = pp(-26, 0);
      cyl(2.2, 2.4, 5, cx, palY + 13, cz, ashlar, 8); // the cupola
      cyl(0, 2.4, 3, cx, palY + 18, cz, lead, 8);
      cyl(0.5, 0.6, 1.2, cx, palY + 21, cz, gold, 8); // the crown
      const [dx, dz] = pp(-28.2, 0);
      box(0.6, 9, 6, dx, palY, dz, ashlarDk, PANG); // the doorway and its columns
      pwins('w', -14, 14, -28.06, palY + 2, 2, 4.2, 3.4);
      pwins('s', -32, 32, 33.06, palY + 2, 3, 4.2, 3.4);
      pwins('n', -16, 32, -33.06, palY + 2, 3, 4.2, 3.4);
      pwins('e', -32, 32, 33.06, palY + 2, 3, 4.2, 3.4);
      // The court's arcades (9 arches a side), on its south side as seen from above.
      const [ax, az] = pp(0, 33 - R - 0.7);
      archWall(32, 5, 1.2, 2.2, 3.8, ax, palY, az, ashlarDk, PANG);
      if (P <= 4) {
        // Outbuildings north and south of the quadrangle, cleared 1824-34.
        for (const [u, v, w, d] of [[10, 46, 36, 12], [-5, 58, 22, 10]] as const) {
          pbox(w, 8, d, u, v, palY, wallMats[2]);
          proof(w, d, 3.5, u, v, palY + 8, slate);
        }
      }
    }
  }
  // The palace fountain in the forecourt (1850s), Victorian Gothic.
  if (P >= 6) {
    const [fx, fz] = [297, -90];
    cyl(4.5, 4.5, 0.8, fx, palY, fz, ashlarDk, 8);
    cyl(1.6, 2, 4, fx, palY + 0.8, fz, ashlar, 8);
    cyl(1, 1.4, 3, fx, palY + 4.8, fz, ashlar, 8);
    cyl(0, 0.9, 4, fx, palY + 7.8, fz, ashlarDk, 8);
    cyl(0.4, 0.4, 0.8, fx, palY + 11.8, fz, gold, 6);
  }

  // =========================== THE VICTORIAN BREWERIES ===========================
  // Brewers worked on both sides of the foot of the Canongate in the 1800s;
  // the site of Dynamic Earth was a brewery until the mid-1990s. These sheds
  // and chimneys are a pattern, not a record.
  if (P === 6) {
    const yb = (x: number, z: number) => Math.max(0, ground(x, z) - 1);
    const sheds: Array<[number, number, number, number, number, number]> = [
      [150, -30, 40, 22, 12, -16], [200, 0, 34, 26, 14, -16], [175, 50, 46, 20, 10, -27],
      [215, 120, 60, 34, 12, -27], [160, 160, 34, 22, 9, -27], [-120, 80, 30, 16, 12, -20],
    ];
    for (const [x, z, w, d, h, a] of sheds) {
      box(w, h, d, x, yb(x, z), z, brick, a);
      gable(w, d, 4, x, yb(x, z) + h, z, slate, a);
    }
    for (const [x, z] of [[188, 30], [240, 140], [-104, 88]]) cyl(1.1, 1.8, 32, x, yb(x, z), z, brick, 10);
  }

  // ============================ THE SCOTTISH PARLIAMENT ============================
  // 2004, by Enric Miralles: a campus of low buildings at the foot of the
  // Canongate, Queensberry House kept on the street, leaf-shaped "upturned
  // boat" roofs over the debating chamber and committee towers, the MSPs'
  // block with its window "pods", and a landscaped park running out toward
  // the Salisbury Crags. Drawn plainly; heights and shapes are indicative.
  if (P >= 7) {
    const yp = E(170);
    // The MSPs' building, west of the rest.
    box(14, 14, 66, 122, yp - 2, 16, concrete, -18);
    for (let k = 0; k < 16; k++) for (let s = 0; s < 3; s++) {
      const z = -14 + k * 4, x = 112 + (z - 16) * Math.tan((18 * Math.PI) / 180);
      box(1.6, 2.4, 3, x, yp + 2 + s * 4, z, oak, -18); // the pods
    }
    // The Canongate building and wall along the street.
    box(56, 10, 14, 150, E(150) - 1, -66, concrete, -27);
    // The towers and the chamber, each under its "boat" roof.
    const boats: Array<[number, number, number, number, number, number]> = [
      [195, -60, 44, 18, 21, -40], [170, -82, 34, 13, 18, -32], [152, -44, 30, 12, 17, -48],
      [180, -36, 32, 13, 18, -38], [212, -84, 28, 12, 16, -30], [160, -6, 40, 22, 12, -25],
    ];
    for (const [x, z, l, w, h, a] of boats) {
      box(l * 0.8, h - 4, w * 0.8, x, yp - 1, z, concrete, a);
      hull(l, w, 6, x, yp + h - 5, z, lead, a);
    }
    // The landscaped park: turf "leaves" with concrete lines, toward Dynamic Earth.
    for (let k = 0; k < 6; k++) {
      const x = 200 + k * 9, z = -6 + k * 13;
      box(36, 1.8 + (k % 2) * 0.6, 9, x, ground(x, z) - 1.2, z, grassMat, -50);
      box(36, 2 + (k % 2) * 0.6, 1.6, x + 2.5, ground(x, z) - 1.2, z + 5.2, concrete, -50);
    }
    // A pool before the public entrance.
    box(30, 0.3, 10, 232, ground(232, -36) - 0.1, -36, water, -20);
  }

  // ============================ DYNAMIC EARTH ============================
  // 1999, by Hopkins Architects: a white membrane roof on masts, with a round
  // stone amphitheatre in front.
  if (P >= 7) {
    const [dx, dz] = [208, 140];
    const yd = ground(dx, dz) - 0.5;
    box(70, 6, 42, dx, yd - 1, dz, concrete, -27);
    for (let k = 0; k < 6; k++) {
      const off = -30 + k * 12;
      const x = dx + off * Math.cos((-27 * Math.PI) / 180), z = dz + off * Math.sin((-27 * Math.PI) / 180);
      barrel(40, 21, 9 + (k % 2) * 2, x, yd + 5, z, membrane, -27 + 90);
      cyl(0.3, 0.3, 20, x, yd + 5, z, concrete, 6); // the masts
    }
    const [ax, az] = [170, 88];
    cyl(27, 27, 1.5, ax, ground(ax, az) - 1, az, concrete, 40);
    cyl(18, 18, 1.7, ax, ground(ax, az) - 1, az, grassMat, 40);
  }

  // ============================ THE STREET ============================
  {
    const pos: number[] = [];
    const idx: number[] = [];
    const nor: number[] = [];
    let n = 0;
    for (let x = XMIN + 3; x <= 268; x += 4) {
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
    // The palace forecourt (gravel and setts), from James IV's time on.
    if (P >= 2) {
      const [fx, fz] = pp(-58, 0);
      box(48, 0.2, 90, fx, palY - 0.05, fz, ashlarDk, PANG);
    }
  }

  // ============================ THE GROUND (viewer only) ============================
  {
    const G = 5;
    const nx = Math.round((XMAX - XMIN) / G), nz = Math.round((ZMAX - ZMIN) / G);
    const pos: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];
    const grass = new THREE.Color('#5f7a3d'), grassDk = new THREE.Color('#516b34');
    const yard = new THREE.Color(P <= 4 ? '#6d7a45' : '#77705f'), street = new THREE.Color('#57534c');
    const park = new THREE.Color('#6a8a45');
    for (let k = 0; k <= nz; k++) {
      for (let i = 0; i <= nx; i++) {
        const x = XMIN + i * G, z = ZMIN + k * G;
        const edge = Math.min(x - XMIN, XMAX - x, z - ZMIN, ZMAX - z);
        // The palace's level ground east of Abbey Strand.
        const g = x > 262 ? Math.min(ground(x, z), palY) : ground(x, z);
        const y = g * clamp(edge / 25, 0, 1);
        pos.push(x, edge <= 0 ? 0 : y - 0.25, z);
        const d = Math.abs(z - zc(x)) - hw(x);
        const c = d <= 0 && x <= 268 ? street : x > 262 ? park : d < 80 ? yard : rnd(i, k) > 0.5 ? grass : grassDk;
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
  HULL.dispose();
  void stoneMat;
  void timberLt;
  void beam;
}
