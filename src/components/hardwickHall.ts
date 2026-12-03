import * as THREE from 'three';

/**
 * Hardwick Hall — Bess of Hardwick's New Hall and the Old Hall beside it,
 * through their history. A representation, not a survey.
 *
 * WHY ITS OWN MODEL. The pin had no 3D at all ("Hardwick Hall" matched no
 * keyword). What makes the place is a tall, glassy, nearly square-cut house
 * with six towers crowned by Bess's initials, and the ruin of the older house
 * she built a few years before it, 140 m away on the edge of the hill.
 *
 * SOURCES (all read 3 Dec 2026).
 *  - Wikipedia, "Hardwick Hall": built 1590–1597 for Bess of Hardwick to a
 *    design by Robert Smythson; "more glass than wall"; chimneys built into the
 *    inner walls to leave room for the windows; the great hall on an axis
 *    through the centre; each of the three main storeys higher than the one
 *    below; "six rooftop banqueting house pavilions with Bess of Hardwick's
 *    initials 'ES' in openwork"; passed to her son in 1608; Hobbes died there
 *    in 1679; "a low, 19th-century service wing … at the rear"; to the Treasury
 *    in 1956 and the National Trust in 1959, "approaching ruin" and restored;
 *    the Old Hall "today a ruin beside the newer hall", "most of the building
 *    is unroofed", its plasterwork "protected by preservative coatings and
 *    rain-shields". Its photographs (the west front; the house down the
 *    avenue; an ES parapet; the Old Hall) were read from the article's PDF.
 *  - Wikipedia, "Listed buildings in Ault Hucknall" (the Historic England list
 *    entries): Hardwick Hall, Grade I, list entry 1051617, 1590–97, "altered in
 *    1788, and a service wing added in 1860", sandstone, "an openwork parapet",
 *    "three-storey towers with openwork parapets incorporating initials, an
 *    H-shaped plan, and a symmetrical front of 14 bays. Across the middle six
 *    bays is a colonnade on Tuscan columns", windows mullioned and transomed,
 *    "to the rear is a two-storey service range" (53.16882, −1.30871).
 *    Hardwick Old Hall, Grade I, list entry 1052337: "now derelict … sandstone
 *    and without a roof … four and five storeys on a basement storey, and an
 *    irregular plan with a south front of ten bays" (53.16812, −1.31072).
 *    Gazebo and garden walls, 1590–97: walls with "elaborate shaped finials …
 *    at the corners are triangular bastions, and at the entrance is a lodge …
 *    tower-like, and contains a chamfered round arch" (53.16887, −1.30990).
 *  - Wikipedia, "Bess of Hardwick": she built the New Hall after the Earl of
 *    Shrewsbury died in November 1590; her arms are "displayed on parapet
 *    above main entrance".
 *  - Wikidata Q2526406 (label "Hardwick Hall", Derbyshire; Historic England
 *    1051617; inception 1590).
 *  - Plan: the New Hall's outline on Esri's World Topo Map (z19): a main block
 *    59 m north–south by 31 m east–west across its towers, a tower 13.6 m wide
 *    standing 9 m out from the middle of its south end, and the service wing at
 *    the north-east; its long axis is turned 6.5° clockwise of north. Checked
 *    on Esri World Imagery (z19). The towers' places along the fronts and all
 *    heights were read off the two Wikipedia photographs, scaled by the map's
 *    59 m (front towers 11.3 m wide, 3.4 m in from the ends; parapet about
 *    23 m; tower tops about 31 m, the crests to 33.5 m). The Old Hall's walls
 *    were read off the photo (the map does not draw the ruin).
 *    Historic England's own site, English Heritage, the National Trust and
 *    OpenStreetMap could not be reached.
 *
 * NOT SOURCED, so drawn plainly and said so in the notes:
 *  - How far the front towers stand out from the colonnade (3.5 m here), how
 *    far their top storeys run into the house (8 m; their roofs look near
 *    square from above), the window sizes, and where the chimney stacks stand
 *    across the roof.
 *  - The ES crests are drawn on all four sides of every tower; the photographs
 *    show them on the sides that face the camera.
 *  - The Old Hall's plan is good to a few metres (trees hide much of it), its
 *    heights are judged from the photograph, and its roof before it fell is a
 *    best guess. When it lost its roof is not in the sources that could be
 *    reached: "by the later 1700s" is a hedge.
 *  - The 1587 stage (Bess rebuilding the Old Hall) is a picture of the work,
 *    not a record of which parts were old and which new.
 *  - What the 1788 alteration was is not said; it is not shown.
 *
 * GROUND. The model stands on the New Hall's level. The Old Hall is at the top
 * of the slope that falls to the west, within one map contour of the New Hall;
 * its basement storey is carried 4 m down so the walls meet the real ground on
 * the globe (the globe sinks the model 4 m). The grass slab and its bank are
 * viewer-only: on the globe the real ground and gardens are there instead.
 *
 * FRAME. Metres from the placement pin (53.16883, −1.30874), the middle of the
 * New Hall's main block: x = EAST, z = SOUTH (north = −Z), y = metres above the
 * New Hall's ground. Scaled by U at the end; the fit's facing is 0.
 *
 * THROUGH TIME (buildFrac, the phase bar and the globe's dated stages):
 *  1  < 0.15  c. 1587: Bess rebuilds the Old Hall
 *  2  < 0.28  1590: the New Hall rising beside it
 *  3  < 0.42  1597: the New Hall finished; both halls in use
 *  4  < 0.60  1700s: the Old Hall left to fall into ruin
 *  5  < 0.85  1860: the service wing at the rear of the New Hall
 *  6  ≥ 0.85  today: National Trust (1959); the Old Hall's rain-shields
 */
export function buildHardwickHall(
  group: THREE.Group,
  buildFrac: number | undefined,
  stoneMat: (color: string) => THREE.Material,
): void {
  const U = 0.1; // metres → model units
  const f = buildFrac ?? 1;
  const P = f < 0.15 ? 1 : f < 0.28 ? 2 : f < 0.42 ? 3 : f < 0.6 ? 4 : f < 0.85 ? 5 : 6;

  const root = new THREE.Group();
  root.scale.setScalar(U);
  group.add(root);

  const rnd = (i: number, k = 0) => {
    const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };

  // ============================ MATERIALS ============================
  // Dressed sandstone, not rubble: plain colour, no stone texture.
  const cache = new Map<string, THREE.Material>();
  const plain = (color: string, roughness = 0.88, metalness = 0): THREE.Material => {
    const key = `${color}/${roughness}/${metalness}`;
    let m = cache.get(key);
    if (!m) { m = new THREE.MeshStandardMaterial({ color, roughness, metalness }); cache.set(key, m); }
    return m;
  };
  const ashlar = plain('#d2b783'), ashlarLt = plain('#e2cc9c'), ashlarDk = plain('#b89c6b');
  const oldStone = plain('#c4ab7f'), oldStoneDk = plain('#a99068');
  // The ruin: the same stone, weathered darker and rougher.
  const ruinStone = plain('#8f7d62', 0.97), ruinStoneDk = plain('#76674f', 0.98), rubble = plain('#7d705c', 1);
  const glass = plain('#3f5566', 0.25, 0.25), oldGlass = plain('#34444f', 0.35, 0.15);
  const lead = plain('#7f878c', 0.6, 0.2), slate = plain('#5a6168'), stoneSlate = plain('#6e6a5f');
  const timber = plain('#8a6a45'), earth = plain('#8d7a55');
  const lawn = plain('#6f8c48'), gravel = plain('#cbbf9f'), hedge = plain('#3b5a2c');
  const shield = plain('#c9a84a', 0.5, 0.35);

  // ====================== ONE MESH PER MATERIAL ======================
  type Bin = { pos: number[]; nor: number[]; idx: number[] };
  const bins = new Map<THREE.Material, Bin>();
  const M4 = new THREE.Matrix4(), MW = new THREE.Matrix4(), N3 = new THREE.Matrix3(), V = new THREE.Vector3();
  const QT = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), SC = new THREE.Vector3(), PS = new THREE.Vector3();
  /** The frame the next pieces are laid out in (a building's own axes). */
  const FR = new THREE.Matrix4();
  const put = (geo: THREE.BufferGeometry, mat: THREE.Material, m: THREE.Matrix4) => {
    let b = bins.get(mat);
    if (!b) { b = { pos: [], nor: [], idx: [] }; bins.set(mat, b); }
    MW.multiplyMatrices(FR, m);
    const p = geo.getAttribute('position'), n = geo.getAttribute('normal');
    const base = b.pos.length / 3;
    N3.getNormalMatrix(MW);
    for (let i = 0; i < p.count; i++) {
      V.fromBufferAttribute(p, i).applyMatrix4(MW);
      b.pos.push(V.x, V.y, V.z);
      V.fromBufferAttribute(n, i).applyMatrix3(N3).normalize();
      b.nor.push(V.x, V.y, V.z);
    }
    const ix = geo.getIndex();
    if (ix) for (let i = 0; i < ix.count; i++) b.idx.push(base + ix.getX(i));
    else for (let i = 0; i < p.count; i++) b.idx.push(base + i);
  };
  /** Lay out in a frame centred at (x, z), turned `deg` clockwise (seen from above, north up). */
  const frame = (x: number, z: number, deg: number) => {
    QT.setFromAxisAngle(UP, (-deg * Math.PI) / 180);
    FR.compose(PS.set(x, 0, z), QT, SC.set(1, 1, 1));
  };
  const UNIT = new THREE.BoxGeometry(1, 1, 1);
  /** A box: (x, z) its middle, y its underside; turned `ang` degrees. */
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material, ang = 0) => {
    if (w <= 0.001 || h <= 0.001 || d <= 0.001) return;
    QT.setFromAxisAngle(UP, (-ang * Math.PI) / 180);
    M4.compose(PS.set(x, y + h / 2, z), QT, SC.set(w, h, d));
    put(UNIT, mat, M4);
  };
  /** A box between two corners, from y0 up to y1. */
  const blk = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, mat: THREE.Material) =>
    box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2, mat);
  /** An upright cylinder: y its underside. */
  const cyl = (rTop: number, rBot: number, h: number, x: number, y: number, z: number, mat: THREE.Material, sides = 10) => {
    const g = new THREE.CylinderGeometry(rTop, rBot, h, sides);
    put(g, mat, M4.makeTranslation(x, y + h / 2, z));
    g.dispose();
  };
  /** A hipped roof over a rectangle, eaves at y. */
  const hip = (x0: number, x1: number, z0: number, z1: number, y: number, rise: number, mat: THREE.Material) => {
    const w = x1 - x0, d = z1 - z0;
    const alongX = w >= d;
    const run = Math.min(w, d) / 2;
    const r0: [number, number] = alongX ? [x0 + run, (z0 + z1) / 2] : [(x0 + x1) / 2, z0 + run];
    const r1: [number, number] = alongX ? [x1 - run, (z0 + z1) / 2] : [(x0 + x1) / 2, z1 - run];
    const A = [x0, y, z0], B = [x1, y, z0], C = [x1, y, z1], D = [x0, y, z1];
    const R0 = [r0[0], y + rise, r0[1]], R1 = [r1[0], y + rise, r1[1]];
    const tris = alongX
      ? [A, R0, R1, A, R1, B, C, R1, R0, C, R0, D, D, R0, A, B, R1, C]
      : [B, R0, R1, B, R1, C, D, R1, R0, D, R0, A, A, R0, B, C, R1, D];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(), 3));
    g.computeVertexNormals();
    put(g, mat, M4.identity());
    g.dispose();
  };

  // ======================= WALLS WITH REAL OPENINGS =======================
  // A wall between two points along one axis of the current frame, its outer
  // face on the line, `t` thick going inward. Each storey's windows are real
  // holes (daylight passes through a ruin's), glazed when `glazed`.
  interface Storey { y0: number; y1: number; sill: number; h: number }
  interface WallSpec {
    a: [number, number]; b: [number, number];
    n: [number, number]; // outward
    t: number;
    storeys: Storey[];
    /** Window centres as fractions along the wall, and their width. */
    at: number[]; w: number;
    mat: THREE.Material;
    /** Glass in the openings (a roofed house); 'mullions' adds the stone grid. */
    glazed?: false | 'plain' | 'mullions';
    pane?: THREE.Material;
    /** Where the wall stops: a height for each place along it (0..1); a ruin's broken top. */
    top?: (s: number) => number;
    mullionMat?: THREE.Material;
  }
  const wall = (W: WallSpec) => {
    const [ax, az] = W.a, [bx, bz] = W.b, [nx, nz] = W.n;
    const alongX = Math.abs(bx - ax) >= Math.abs(bz - az);
    const L = alongX ? Math.abs(bx - ax) : Math.abs(bz - az);
    const dir = alongX ? Math.sign(bx - ax) : Math.sign(bz - az);
    const yTop = W.storeys[W.storeys.length - 1].y1, yBot = W.storeys[0].y0;
    /** A piece from s0 to s1 along the wall (metres from a), y0 to y1. */
    const piece = (s0: number, s1: number, y0: number, y1: number, mat = W.mat) => {
      // Clip to the broken top, column by column (2 m steps) for a ruin.
      if (W.top) {
        const step = 1.6;
        for (let s = s0; s < s1 - 1e-6; s += step) {
          const e = Math.min(s1, s + step);
          const cut = Math.min(y1, W.top((s + e) / 2 / L));
          if (cut > y0 + 0.05) piece0(s, e, y0, cut, mat);
        }
      } else piece0(s0, s1, y0, y1, mat);
    };
    const piece0 = (s0: number, s1: number, y0: number, y1: number, mat: THREE.Material) => {
      const sm = (s0 + s1) / 2, len = s1 - s0;
      const cx = alongX ? ax + dir * sm - nx * W.t / 2 : ax - nx * W.t / 2;
      const cz = alongX ? az - nz * W.t / 2 : az + dir * sm - nz * W.t / 2;
      box(alongX ? len : W.t, y1 - y0, alongX ? W.t : len, cx, y0, cz, mat);
    };
    // The openings, sorted along the wall.
    const holes = W.at.map((s) => [s * L - W.w / 2, s * L + W.w / 2]).sort((p, q) => p[0] - q[0]);
    for (const st of W.storeys) {
      const s0 = st.sill, s1 = Math.min(st.y1, st.sill + st.h);
      piece(0, L, st.y0, s0); // below the sills
      piece(0, L, s1, st.y1); // above the heads
      let s = 0;
      for (const [h0, h1] of holes) { piece(s, h0, s0, s1); s = h1; }
      piece(s, L, s0, s1);
      if (W.glazed) {
        for (const [h0, h1] of holes) {
          const sm = (h0 + h1) / 2;
          const cap = W.top ? Math.min(s1, W.top(sm / L)) : s1;
          if (cap < s0 + 0.5) continue;
          const px = alongX ? ax + dir * sm - nx * 0.35 : ax - nx * 0.35;
          const pz = alongX ? az - nz * 0.35 : az + dir * sm - nz * 0.35;
          const ww = h1 - h0, hh = cap - s0;
          box(alongX ? ww : 0.12, hh, alongX ? 0.12 : ww, px, s0, pz, W.pane ?? glass);
          if (W.glazed === 'mullions') {
            // Mullions and transoms: the stone grid of an Elizabethan window,
            // a little proud of the glass and inside the reveal.
            const mm = W.mullionMat ?? W.mat;
            const lights = Math.max(2, Math.round(ww / 0.85));
            const qx = alongX ? ax + dir * sm - nx * 0.2 : ax - nx * 0.2;
            const qz = alongX ? az - nz * 0.2 : az + dir * sm - nz * 0.2;
            for (let k = 1; k < lights; k++) {
              const o = -ww / 2 + (k * ww) / lights;
              box(alongX ? 0.16 : 0.2, hh, alongX ? 0.2 : 0.16, qx + (alongX ? dir * o : 0), s0, qz + (alongX ? 0 : dir * o), mm);
            }
            const tr = hh > 4.5 ? [0.38, 0.7] : hh > 2.4 ? [0.55] : [];
            for (const r of tr) box(alongX ? ww : 0.2, 0.16, alongX ? 0.2 : ww, qx, s0 + hh * r, qz, mm);
          }
        }
      }
    }
    void yTop; void yBot;
  };
  /** Window centres for n bays evenly along a wall. */
  const even = (n: number) => Array.from({ length: n }, (_, i) => (i + 0.5) / n);

  // ============================ THE GROUND ============================
  // A grass slab the size of the model's ground, closed down 4 m by a bank. It
  // is viewer-only: on the globe the real ground is there instead. Its foot
  // fixes the model's footprint and underside in every stage.
  const GX0 = -185, GX1 = 35, GZ0 = -60, GZ1 = 120, BANK = 8, DEEP = 4;
  {
    const ringTop = [[GX0, GZ0], [GX1, GZ0], [GX1, GZ1], [GX0, GZ1]];
    const ringBot = [[GX0 - BANK, GZ0 - BANK], [GX1 + BANK, GZ0 - BANK], [GX1 + BANK, GZ1 + BANK], [GX0 - BANK, GZ1 + BANK]];
    const pos: number[] = [];
    for (const [x, z] of ringTop) pos.push(x, 0, z);
    for (const [x, z] of ringBot) pos.push(x, -DEEP, z);
    const idx = [0, 2, 1, 0, 3, 2]; // the top
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      idx.push(i, j, 4 + j, i, 4 + j, 4 + i);
    }
    idx.push(4, 5, 6, 4, 6, 7); // the underside
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const slab = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: P === 1 ? '#7a8c50' : '#6f8c48', roughness: 0.95, side: THREE.DoubleSide, flatShading: true }));
    slab.userData.viewerOnly = true;
    root.add(slab);
  }

  // ============================ THE NEW HALL ============================
  // Laid out in the house's own axes: u east, v south, turned 6.5° clockwise.
  const ROT = 6.5;
  const UE = 12, UT = 15.5; // the colonnade fronts; the front towers' faces
  const UI = 7.5; // the front towers' inner wall above the roof (a best guess)
  const VE = 29.5; // the end walls
  const VT0 = 14.8, VT1 = 26.1; // the front towers, along each front
  const UK = 6.8, VK = 38.5; // the end towers: half-width, outer face
  const Y_P = 0.9, Y_G = 6.3, Y_1 = 13.6, Y_2 = 21.6, Y_T = 30.4; // plinth; floors; cornice; tower cornice
  const newHall = P >= 2;
  const rising = P === 2;
  const RISE = 10.5; // how high the walls stand in 1590 (a picture, not a record)
  const storeysFull: Storey[] = [
    { y0: 0, y1: Y_G, sill: 2.1, h: 3.4 },
    { y0: Y_G, y1: Y_1, sill: Y_G + 1.1, h: 5.2 },
    { y0: Y_1, y1: Y_2, sill: Y_1 + 1.1, h: 6.2 },
  ];
  const towerStorey: Storey = { y0: Y_2, y1: Y_T, sill: Y_2 + 1.3, h: 5.6 };
  const risingTop = (k: number) => (s: number) => RISE - 1.2 * Math.abs(Math.sin(s * 5 + k)); // ragged courses

  if (newHall) {
    frame(0, 0, ROT);
    const mat = ashlar;
    const glazed = rising ? false : 'mullions';
    const top = rising ? risingTop : () => undefined;
    const S = storeysFull;
    const TS = rising ? S : [...S, towerStorey];
    const W = (a: [number, number], b: [number, number], n: [number, number], at: number[], w: number, st: Storey[], k: number) =>
      wall({ a, b, n, t: 1.3, storeys: st, at, w, mat, glazed, top: top(k), mullionMat: ashlarLt });
    for (const sx of [-1, 1] as const) {
      // The long fronts (west sx = −1, east sx = +1).
      // The middle six bays, recessed behind the colonnade (the photo's three
      // pairs of windows), the ground floor open as a loggia.
      const mid = [0.074, 0.185, 0.396, 0.611, 0.815, 0.937];
      const upper = S.slice(1);
      W([sx * UE, -VT0], [sx * UE, VT0], [sx, 0], mid, 2.7, rising ? S : upper, 1 + sx);
      if (!rising) {
        // The loggia's back wall: a doorway and windows behind the columns.
        wall({ a: [sx * UE, -VT0], b: [sx * UE, VT0], n: [sx, 0], t: 1.3, storeys: [{ y0: 0, y1: Y_G, sill: 1.0, h: 3.6 }], at: [0.2, 0.35, 0.5, 0.65, 0.8], w: 2.2, mat: ashlarDk, glazed: 'plain', pane: oldGlass });
      }
      // The front towers.
      for (const sv of [-1, 1] as const) {
        const v0 = sv < 0 ? -VT1 : VT0, v1 = sv < 0 ? -VT0 : VT1;
        W([sx * UT, v0], [sx * UT, v1], [sx, 0], [0.28, 0.72], 3.0, TS, 3 + sv);
        // Their returns, 3.5 m deep, plain.
        const vin = sv < 0 ? -VT0 : VT0, vout = sv < 0 ? -VT1 : VT1;
        for (const vv of [vin, vout]) {
          const out = vv === vin ? -sv : sv;
          wall({ a: [sx * UE, vv], b: [sx * UT, vv], n: [0, out], t: 1.0, storeys: TS, at: [], w: 0, mat, top: top(7) });
          // Above the main roof the tower runs 8 m into the house (its roof
          // is near square in the photo from above): the top storey's sides.
          if (!rising) W([sx * UI, vv], [sx * UE, vv], [0, out], [0.5], 2.2, [towerStorey], 7);
        }
        // ... and its inner wall, over the roof.
        if (!rising) W([sx * UI, v0], [sx * UI, v1], [-sx, 0], [0.28, 0.72], 2.6, [towerStorey], 7);
        // The short stretch of front between the tower and the end wall.
        const s0 = sv < 0 ? -VE : VT1, s1 = sv < 0 ? -VT1 : VE;
        W([sx * UE, s0], [sx * UE, s1], [sx, 0], [0.5], 1.5, S, 5);
      }
      // The end walls beside the end towers.
      for (const sv of [-1, 1] as const) {
        W([sx * UK, sv * VE], [sx * UE, sv * VE], [0, sv], [0.5], 2.4, S, 6);
      }
    }
    // The end towers, standing 9 m out from the middle of each end.
    for (const sv of [-1, 1] as const) {
      W([-UK, sv * VK], [UK, sv * VK], [0, sv], [0.28, 0.72], 3.0, TS, 8);
      for (const sx of [-1, 1] as const) W([sx * UK, sv * VE], [sx * UK, sv * VK], [sx, 0], [0.5], 2.6, TS, 9);
    }
    // Floors seen through the glass (and the building site's first floor).
    for (const y of rising ? [Y_G] : [Y_G, Y_1, Y_2]) {
      blk(-UE + 1, UE - 1, -VE + 1, VE - 1, y - 0.4, y, ashlarDk);
    }
    // The plinth and the string courses: moulded bands a whisker proud.
    const bands = rising ? [Y_P] : [Y_P, Y_G, Y_1];
    const outline: Array<[number, number, number, number]> = [
      [-UT, -UE, -VT1, -VT0], [-UT, -UE, VT0, VT1], [UE, UT, -VT1, -VT0], [UE, UT, VT0, VT1],
      [-UK, UK, -VK, -VE], [-UK, UK, VE, VK],
    ];
    for (const y of bands) {
      for (const [u0, u1, v0, v1] of outline) blk(u0 - 0.25, u1 + 0.25, v0 - 0.25, v1 + 0.25, y - 0.35, y, ashlarLt);
      for (const sx of [-1, 1]) blk(sx < 0 ? -UE - 0.25 : UE - 1.4, sx < 0 ? -UE + 1.4 : UE + 0.25, -VE - 0.25, VE + 0.25, y - 0.35, y, ashlarLt);
      for (const sv of [-1, 1]) blk(-UE - 0.25, UE + 0.25, sv < 0 ? -VE - 0.25 : VE - 1.4, sv < 0 ? -VE + 1.4 : VE + 0.25, y - 0.35, y, ashlarLt);
    }

    if (rising) {
      // 1590: scaffolding of poles and ledgers round the rising walls, a
      // hoist, and stone and timber stacked on the ground.
      const poles: Array<[number, number]> = [];
      for (let v = -VE; v <= VE + 0.1; v += 4.2) for (const sx of [-1, 1]) poles.push([sx * (UT + 1.6), v]);
      for (let u = -UK; u <= UK + 0.1; u += 3.4) for (const sv of [-1, 1]) poles.push([u, sv * (VK + 1.6)]);
      for (const [u, v] of poles) cyl(0.12, 0.12, RISE + 3, u, 0, v, timber, 5);
      for (let y = 2; y <= RISE + 2; y += 2.2) {
        for (const sx of [-1, 1]) box(0.14, 0.14, 2 * VE, sx * (UT + 1.6), y, 0, timber);
        for (const sv of [-1, 1]) box(2 * UK + 0.2, 0.14, 0.14, 0, y, sv * (VK + 1.6), timber);
      }
      // A treadwheel crane's mast and jib, and the stone yard to the west.
      cyl(0.25, 0.3, 17, -22, 0, 0, timber, 6);
      box(10, 0.3, 0.3, -18, 16.5, 0, timber);
      for (let i = 0; i < 14; i++) box(1.6, 0.8, 1.0, -30 - (i % 4) * 2.2, (Math.floor(i / 4) % 2) * 0.8, -14 + Math.floor(i / 2) * 2.4, ashlarLt, 6.5);
      blk(-40, -24, 10, 22, 0, 0.12, earth);
    } else {
      // THE COLONNADE: Tuscan columns across the middle six bays of each front,
      // carrying a flat roof at the first floor.
      for (const sx of [-1, 1] as const) {
        const uc = sx * (UT - 0.55);
        for (let i = 0; i <= 6; i++) {
          const v = -VT0 + 0.8 + (i * (2 * VT0 - 1.6)) / 6;
          box(1.1, 0.5, 1.1, uc, 0, v, ashlarLt);
          cyl(0.36, 0.42, Y_G - 1.55, uc, 0.5, v, ashlarLt, 12);
          box(1.1, 0.4, 1.1, uc, Y_G - 1.05, v, ashlarLt);
        }
        blk(sx < 0 ? -UT : UE, sx < 0 ? -UE : UT, -VT0, VT0, Y_G - 0.65, Y_G - 0.05, ashlarLt); // the entablature and roof
        blk(sx < 0 ? -UT + 0.1 : UE, sx < 0 ? -UE : UT - 0.1, -VT0, VT0, 0, 0.3, ashlarDk); // the loggia floor
      }

      // THE ROOF: flat leads behind an openwork balustrade on the main block,
      // the towers' roofs a storey higher behind their crests.
      blk(-UE + 0.2, UE - 0.2, -VE + 0.2, VE - 0.2, Y_2 - 0.2, Y_2 + 0.15, lead);
      blk(-UE - 0.2, UE + 0.2, -VE - 0.2, VE + 0.2, Y_2 - 0.6, Y_2, ashlarLt); // the cornice
      // The balustrade: a base, a rail and balusters, round the main block
      // wherever no tower rises.
      const rails: Array<[[number, number], [number, number]]> = [];
      for (const sx of [-1, 1]) {
        rails.push([[sx * UE, -VT0], [sx * UE, VT0]]);
        rails.push([[sx * UE, -VE], [sx * UE, -VT1]]);
        rails.push([[sx * UE, VT1], [sx * UE, VE]]);
        for (const sv of [-1, 1]) rails.push([[sx * UK, sv * VE], [sx * UE, sv * VE]]);
      }
      for (const [[u0, v0], [u1, v1]] of rails) {
        const alongU = Math.abs(u1 - u0) > Math.abs(v1 - v0);
        const L = alongU ? Math.abs(u1 - u0) : Math.abs(v1 - v0);
        const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2;
        box(alongU ? L : 0.6, 0.25, alongU ? 0.6 : L, cu, Y_2, cv, ashlarLt);
        box(alongU ? L : 0.55, 0.22, alongU ? 0.55 : L, cu, Y_2 + 1.2, cv, ashlarLt);
        const n = Math.floor(L / 0.55);
        for (let i = 0; i < n; i++) {
          const s = -L / 2 + (i + 0.5) * (L / n);
          box(0.22, 0.95, 0.22, alongU ? cu + s : cu, Y_2 + 0.25, alongU ? cv : cv + s, ashlarLt);
        }
      }
      // Bess's arms on the parapet above the main entrance (the west front),
      // between two obelisk finials: the shield drawn plainly.
      box(0.7, 3.4, 3.6, -UE - 0.1, Y_2 + 0.2, 0, ashlarLt);
      box(0.3, 1.9, 1.6, -UE - 0.5, Y_2 + 1.0, 0, shield);
      cyl(0.05, 0.45, 2.2, -UE - 0.2, Y_2 + 3.6, 0, ashlarLt, 4);
      for (const sv of [-1, 1]) {
        box(0.8, 0.8, 0.8, -UE - 0.1, Y_2 + 1.4, sv * 4.6, ashlarLt);
        cyl(0.04, 0.32, 2.4, -UE - 0.1, Y_2 + 2.2, sv * 4.6, ashlarLt, 4);
      }
      // Chimney stacks on the inner walls (the windows' walls carry none):
      // the photographs place them at about 6.4 m and 12 m either side of
      // the middle, rising to about 29 m. Where they stand across the roof is
      // a best guess.
      for (const v of [-12, -6.4, 6.4, 12]) for (const u of [-5.5, 5.5]) {
        blk(u - 0.9, u + 0.9, v - 1.5, v + 1.5, Y_2, 27.6, ashlar);
        blk(u - 1.05, u + 1.05, v - 1.65, v + 1.65, 27.6, 28.2, ashlarLt);
        for (const dv of [-0.9, 0, 0.9]) cyl(0.32, 0.32, 0.8, u, 28.2, v + dv, ashlarDk, 8);
      }

      // THE TOWERS' TOPS: cornice, leads, and the openwork crests with Bess's
      // initials ES under a coronet (Elizabeth Shrewsbury).
      const towers: Array<[number, number, number, number]> = [];
      for (const sx of [-1, 1]) for (const sv of [-1, 1]) {
        const v0 = sv < 0 ? -VT1 : VT0, v1 = sv < 0 ? -VT0 : VT1;
        towers.push([sx < 0 ? -UT : UI, sx < 0 ? -UI : UT, v0, v1]);
      }
      for (const sv of [-1, 1]) towers.push([-UK, UK, sv < 0 ? -VK : VE - 1.3, sv < 0 ? -VE + 1.3 : VK]);
      for (const [u0, u1, v0, v1] of towers) {
        blk(u0 + 0.3, u1 - 0.3, v0 + 0.3, v1 - 0.3, Y_T - 0.3, Y_T + 0.1, lead);
        blk(u0 - 0.3, u1 + 0.3, v0 - 0.3, v1 + 0.3, Y_T - 0.7, Y_T, ashlarLt);
        crest(u0, u1, v0, v1, Y_T);
      }
    }
  }

  /** The openwork crest along the four sides of a tower top: Bess's initials
   * E S, big and bold under a coronet, between bands of strapwork. */
  function crest(u0: number, u1: number, v0: number, v1: number, y: number) {
    const side = (a: [number, number], b: [number, number], n: [number, number]) => {
      const alongU = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]);
      const L = alongU ? Math.abs(b[0] - a[0]) : Math.abs(b[1] - a[1]);
      const cu = (a[0] + b[0]) / 2 - n[0] * 0.25, cv = (a[1] + b[1]) / 2 - n[1] * 0.25;
      const at = (s: number, yy: number, w: number, h: number, d = 0.3) =>
        box(alongU ? w : d, h, alongU ? d : w, alongU ? cu + s : cu, yy, alongU ? cv : cv + s, ashlarLt);
      at(0, y, L, 0.4); // the base
      // The strapwork either side: an open band of uprights under a rail,
      // stepping down toward the corners.
      for (const sgn of [-1, 1]) {
        const s0 = sgn * 2.5, s1 = sgn * (L / 2 - 0.5);
        const len = Math.abs(s1 - s0);
        const n2 = Math.max(2, Math.round(len / 0.75));
        for (let i = 0; i <= n2; i++) at(s0 + ((s1 - s0) * i) / n2, y + 0.4, 0.18, 0.8);
        at((s0 + s1) / 2, y + 1.2, len, 0.2);
        for (let i = 0; i < n2; i += 2) at(s0 + ((s1 - s0) * (i + 0.5)) / n2, y + 1.4, 0.18, 0.35);
      }
      // E and S, 2.4 m high and bold, reading from outside.
      const flip = alongU ? (n[1] > 0 ? 1 : -1) : (n[0] > 0 ? -1 : 1);
      const LH = 2.4, LW = 1.6, B = 0.44, y0 = y + 0.4;
      const xE = -1.1 * flip, xS = 1.1 * flip, edge = (LW / 2 - B / 2) * flip;
      at(xE - edge, y0, B, LH, 0.44); // E: the upright and three arms
      at(xE, y0, LW, B, 0.44); at(xE + 0.1 * flip, y0 + LH / 2 - B / 2, LW - 0.2, B, 0.44); at(xE, y0 + LH - B, LW, B, 0.44);
      at(xS, y0, LW, B, 0.44); at(xS, y0 + LH / 2 - B / 2, LW, B, 0.44); at(xS, y0 + LH - B, LW, B, 0.44); // S
      at(xS - edge, y0 + LH / 2, B, LH / 2, 0.44);
      at(xS + edge, y0, B, LH / 2, 0.44);
      // The coronet above the letters.
      at(0, y0 + LH + 0.05, 2.2, 0.42, 0.44);
      for (const k of [-0.9, -0.45, 0, 0.45, 0.9]) at(k, y0 + LH + 0.47, 0.24, k === 0 ? 0.65 : 0.4, 0.44);
      // An obelisk finial at each corner.
      for (const e of [-L / 2 + 0.35, L / 2 - 0.35]) {
        const px = alongU ? cu + e : cu, pz = alongU ? cv : cv + e;
        box(0.6, 0.7, 0.6, px, y + 0.4, pz, ashlarLt);
        cyl(0.03, 0.26, 1.7, px, y + 1.1, pz, ashlarLt, 4);
      }
    };
    side([u0, v0], [u1, v0], [0, -1]);
    side([u0, v1], [u1, v1], [0, 1]);
    side([u0, v0], [u0, v1], [-1, 0]);
    side([u1, v0], [u1, v1], [1, 0]);
  }

  // ===================== THE 1860 SERVICE WING =====================
  // Two storeys, at the rear (north-east), beside the north tower; its outline
  // from Esri's map. Its looks are plain and indicative.
  if (P >= 5) {
    frame(0, 0, ROT);
    const u0 = UK + 0.2, u1 = 15.3, v0 = -43.5, v1 = -VE;
    for (const [a, b, n] of [
      [[u0, v0], [u1, v0], [0, -1]], [[u1, v0], [u1, v1], [1, 0]], [[u0, v0], [u0, -VK], [-1, 0]],
    ] as Array<[[number, number], [number, number], [number, number]]>) {
      wall({ a, b, n, t: 0.8, storeys: [{ y0: 0, y1: 4.3, sill: 1.2, h: 2.0 }, { y0: 4.3, y1: 8.4, sill: 5.3, h: 1.9 }],
        at: even(Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3.4))), w: 1.2, mat: ashlarDk, glazed: 'plain', pane: oldGlass });
    }
    blk(u0, u1, v0, v1, 8.2, 8.6, ashlarDk);
    hip(u0 - 0.3, u1 + 0.3, v0 - 0.3, v1, 8.6, 3.2, slate);
    for (const v of [-41, -33]) blk(10.2, 11.4, v - 0.5, v + 0.5, 9.5, 13.3, ashlarDk);
  }

  // ===================== THE FORECOURT (1590s) =====================
  // The walled court before the west front: walls with finials, a tower-like
  // lodge at the entrance with a round arch, triangular bastions at the outer
  // corners (Historic England). Laid out on the house's axes; its size from
  // Esri's photo.
  if (P >= 3) {
    frame(0, 0, ROT);
    const CU = -73, CV0 = -31, CV1 = 28.5, H = 2.8;
    const wseg = (u0: number, v0: number, u1: number, v1: number) => {
      blk(Math.min(u0, u1) - 0.35, Math.max(u0, u1) + 0.35, Math.min(v0, v1) - 0.35, Math.max(v0, v1) + 0.35, 0, H, ashlarDk);
      const L = Math.hypot(u1 - u0, v1 - v0);
      for (let i = 0; i <= Math.floor(L / 4.5); i++) {
        const s = (i * 4.5) / L;
        const u = u0 + (u1 - u0) * s, v = v0 + (v1 - v0) * s;
        box(0.7, 0.4, 0.7, u, H, v, ashlarLt);
        cyl(0.05, 0.25, 0.9, u, H + 0.4, v, ashlarLt, 6);
      }
    };
    wseg(CU, CV0, CU, -2.6); wseg(CU, 2.6, CU, CV1);
    wseg(CU, CV0, -UE - 0.4, CV0); wseg(CU, CV1, -UE - 0.4, CV1);
    // The lodge: tower-like, with an arch through it and a crest of its own.
    for (const sv of [-1, 1]) blk(CU - 2.6, CU + 2.6, sv < 0 ? -2.6 : 1.4, sv < 0 ? -1.4 : 2.6, 0, 7.2, ashlarLt);
    blk(CU - 2.6, CU + 2.6, -1.4, 1.4, 4.6, 7.2, ashlarLt);
    blk(CU - 2.7, CU + 2.7, -2.7, 2.7, 7.2, 7.6, ashlarLt);
    for (const [du, dv] of [[-2.3, -2.3], [2.3, -2.3], [-2.3, 2.3], [2.3, 2.3]]) cyl(0.04, 0.3, 1.8, CU + du, 7.6, dv, ashlarLt, 6);
    {
      const arch = new THREE.CylinderGeometry(1.4, 1.4, 5.2, 16, 1, false, 0, Math.PI);
      M4.makeRotationZ(Math.PI / 2).premultiply(new THREE.Matrix4().makeTranslation(CU, 4.6, 0));
      put(arch, ashlarDk, M4);
      arch.dispose();
    }
    // The triangular bastions at the outer corners.
    for (const sv of [-1, 1]) box(3.2, H + 0.4, 3.2, CU - 0.6, 0, sv * (sv < 0 ? -CV0 : CV1) + sv * 0.6, ashlarDk, 45);
    // The court: two lawns either side of the path to the colonnade.
    blk(CU + 0.4, -UT, -2.4, 2.4, 0, 0.1, gravel);
    blk(CU + 0.4, -UT, CV0 + 0.4, CV1 - 0.4, 0, 0.05, lawn);
    blk(-UT - 3, -UT, CV0 + 0.4, CV1 - 0.4, 0, 0.09, gravel);
  }

  // ============================ THE OLD HALL ============================
  // A long range east–west, a taller west wing reaching further south, and a
  // short cross-wing at the east end, read off the photo round the listed
  // building's point (53.16812, −1.31072), on the same 6.5° turn as the New
  // Hall. Four and five storeys on a basement storey (Historic England).
  {
    frame(-130.1, 78.8, ROT);
    const ruin = P >= 4;
    const building = P === 1;
    const sM = ruin ? ruinStone : oldStone, sD = ruin ? ruinStoneDk : oldStoneDk;
    const BASE = -DEEP; // the basement storey, down the slope to the west
    const st = (n: number, hs: number[]): Storey[] => {
      const out: Storey[] = [{ y0: BASE, y1: 0, sill: -2.6, h: 1.6 }];
      let y = 0;
      for (let i = 0; i < n; i++) { out.push({ y0: y, y1: y + hs[i], sill: y + 1.0, h: hs[i] - 1.9 }); y += hs[i]; }
      return out;
    };
    const ST4 = st(4, [4.2, 4.6, 4.8, 4.2]); // the range, to 17.8 m
    const ST5 = st(5, [4.2, 4.6, 4.8, 5.4, 5.6]); // the west wing, to 24.6 m
    const ST4E = st(4, [4.2, 4.6, 4.8, 5.0]); // the east wing, to 18.6 m
    const topOf = (s: Storey[]) => s[s.length - 1].y1;
    interface Part { u0: number; u1: number; v0: number; v1: number; s: Storey[]; k: number }
    const parts: Part[] = [
      { u0: -36, u1: -21, v0: 5, v1: 27, s: ST5, k: 1 }, // the west wing
      { u0: -21, u1: 19, v0: 8, v1: 20, s: ST4, k: 2 }, // the range: a south front of ten bays with the wing's
      { u0: 11, u1: 19, v0: -4, v1: 8, s: ST4E, k: 3 }, // the east cross-wing
    ];
    // The ruin's broken tops: the west wing stands nearly whole, the range is
    // brought down in its middle, the east wing part-way. Deterministic.
    // A smooth broken line in runs of several metres (knots every ~1/5 of the
    // wall), not a battlement of single stones.
    const ruinTop = (p: Part, side: number) => (s: number) => {
      const full = topOf(p.s);
      const K = 5, x = s * K, i = Math.floor(x), t = x - i, sm = t * t * (3 - 2 * t);
      const knot = (k: number) => rnd(k + side * 17, p.k + 3);
      const j = (knot(i) * (1 - sm) + knot(i + 1) * sm) * 3.2;
      // Outside the breach the walls keep their top-storey window heads and
      // lose only parapet and coping (within 0.85 m).
      const worn = full - 0.05 - j * 0.25;
      if (p.k !== 2) return worn; // the west wing and the east wing stand nearly whole
      // The range: broken down in one long breach through its middle.
      const breach = s > 0.3 && s < 0.75 ? Math.sin((Math.PI * (s - 0.3)) / 0.45) : 0;
      return worn - breach * (side % 2 ? 4.5 : 7);
    };
    /** A pitched roof along the part's longer side, with a stone gable at
     * each end standing a little proud of the roof (coped). */
    const RISE_R = 4.2;
    /** Triangles drawn from both sides (their winding then cannot hide them). */
    const twoSided = (tris: number[][], mat: THREE.Material) => {
      const all: number[][] = [];
      for (let i = 0; i < tris.length; i += 3) all.push(tris[i], tris[i + 1], tris[i + 2], tris[i], tris[i + 2], tris[i + 1]);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(all.flat(), 3));
      g.computeVertexNormals();
      put(g, mat, M4.identity());
      g.dispose();
    };
    const gableTri = (p: Part, T: number, end: 0 | 1, mat: THREE.Material) => {
      const alongU = p.u1 - p.u0 >= p.v1 - p.v0;
      const t = 0.9;
      const pts: number[][] = alongU
        ? (() => { const u = end ? p.u1 - t : p.u0; const vm = (p.v0 + p.v1) / 2;
          return [[u, T, p.v0 - 0.2], [u, T, p.v1 + 0.2], [u, T + RISE_R + 0.5, vm], [u + t, T, p.v0 - 0.2], [u + t, T, p.v1 + 0.2], [u + t, T + RISE_R + 0.5, vm]]; })()
        : (() => { const v = end ? p.v1 - t : p.v0; const um = (p.u0 + p.u1) / 2;
          return [[p.u0 - 0.2, T, v], [p.u1 + 0.2, T, v], [um, T + RISE_R + 0.5, v], [p.u0 - 0.2, T, v + t], [p.u1 + 0.2, T, v + t], [um, T + RISE_R + 0.5, v + t]]; })();
      const tri = [0, 1, 2, 3, 5, 4, 0, 3, 4, 0, 4, 1, 1, 4, 5, 1, 5, 2, 2, 5, 3, 2, 3, 0];
      twoSided(tri.map((i) => pts[i]), mat);
    };
    const oldRoof = (p: Part, T: number, stone: THREE.Material, cover: THREE.Material) => {
      const alongU = p.u1 - p.u0 >= p.v1 - p.v0;
      const u0 = p.u0 - 0.2, u1 = p.u1 + 0.2, v0 = p.v0 - 0.2, v1 = p.v1 + 0.2;
      const A = [u0, T, v0], B = [u1, T, v0], C = [u1, T, v1], D = [u0, T, v1];
      const tris = alongU
        ? (() => { const vm = (v0 + v1) / 2, R0 = [u0, T + RISE_R, vm], R1 = [u1, T + RISE_R, vm];
          return [A, R0, R1, A, R1, B, C, R1, R0, C, R0, D]; })()
        : (() => { const um = (u0 + u1) / 2, R0 = [um, T + RISE_R, v0], R1 = [um, T + RISE_R, v1];
          return [A, D, R1, A, R1, R0, B, R0, R1, B, R1, C]; })();
      twoSided(tris, cover);
      gableTri(p, T, 0, stone); gableTri(p, T, 1, stone);
    };
    // 1587: the west wing rising in scaffolding (which parts were the old
    // manor and which new is not shown).
    const buildTop = (s: number) => 11 - 1.2 * Math.abs(Math.sin(s * 6));
    let side = 0;
    for (const p of parts) {
      const raised = building && p.k === 1;
      const sides: Array<[[number, number], [number, number], [number, number], number]> = [
        [[p.u0, p.v1], [p.u1, p.v1], [0, 1], Math.round((p.u1 - p.u0) / 5.5)], // south: ten bays with the wing's
        [[p.u0, p.v0], [p.u1, p.v0], [0, -1], Math.round((p.u1 - p.u0) / 6)], // north
        [[p.u0, p.v0], [p.u0, p.v1], [-1, 0], Math.round((p.v1 - p.v0) / 6)], // west
        [[p.u1, p.v0], [p.u1, p.v1], [1, 0], Math.round((p.v1 - p.v0) / 6)], // east
      ];
      for (const [a, b, n, bays] of sides) {
        side++;
        // Skip the walls hidden inside where the parts meet.
        if (p.k === 2 && n[0] === -1) continue; // the range's west end is the wing's east wall
        if (p.k === 2 && n[0] === 1) { // the range's east end: only north of nothing, south of the cross-wing
          continue;
        }
        if (p.k === 3 && n[1] === 1) continue; // the cross-wing's south end is the range's
        let A = a, Bp = b;
        if (p.k === 3 && n[0] === -1) Bp = [p.u0, 8]; // the cross-wing's west wall stops at the range
        if (p.k === 2 && n[1] === -1) Bp = [11, p.v0]; // the range's north wall stops at the cross-wing
        if (p.k === 1 && n[0] === 1) { A = [p.u1, p.v0]; Bp = [p.u1, 8]; } // the wing's east wall north of the range
        if (p.k === 1 && n[0] === 1) wall({ a: [p.u1, 20], b: [p.u1, p.v1], n, t: 1.2, storeys: p.s, at: [0.5], w: 1.6, mat: sM, glazed: ruin || raised ? false : 'mullions', pane: oldGlass, top: ruin ? ruinTop(p, side + 50) : raised ? buildTop : undefined, mullionMat: sD });
        wall({ a: A, b: Bp, n, t: 1.2, storeys: p.s, at: even(Math.max(1, bays)), w: 2.8, mat: sM, glazed: ruin || raised ? false : 'mullions', pane: oldGlass, top: ruin ? ruinTop(p, side) : raised ? buildTop : undefined, mullionMat: sD });
      }
      // The range's east end beyond the cross-wing is closed by the cross-wing's east wall.
      if (p.k === 3) wall({ a: [p.u1, 8], b: [p.u1, 20], n: [1, 0], t: 1.2, storeys: p.s, at: [0.3, 0.7], w: 2.8, mat: sM, glazed: ruin ? false : 'mullions', pane: oldGlass, top: ruin ? ruinTop(p, 99) : undefined, mullionMat: sD });
      const T = topOf(p.s);
      if (!ruin && !raised) {
        // Roofed: floors, and pitched roofs between coped stone gables
        // (Historic England records "the remains of coped gables and
        // parapets"; the pitch and covering are a best guess).
        for (const s of p.s.slice(1)) blk(p.u0 + 0.6, p.u1 - 0.6, p.v0 + 0.6, p.v1 - 0.6, s.y0 - 0.3, s.y0, sD);
        oldRoof(p, T, sM, stoneSlate);
        // Chimney stacks.
        for (let i = 0; i < 2; i++) {
          const u = p.u0 + (p.u1 - p.u0) * (0.3 + 0.4 * i), v = (p.v0 + p.v1) / 2;
          blk(u - 0.8, u + 0.8, v - 0.8, v + 0.8, T, T + 3.4, sM);
        }
      }
      if (raised) {
        // Scaffolding round the rising wing.
        for (let u = p.u0 - 1.5; u <= p.u1 + 1.6; u += 3.7) for (const v of [p.v0 - 1.5, p.v1 + 1.5]) cyl(0.12, 0.12, 14, u, BASE, v, timber, 5);
        for (let y = 1; y <= 12; y += 2.2) for (const v of [p.v0 - 1.5, p.v1 + 1.5]) box(p.u1 - p.u0 + 3, 0.14, 0.14, (p.u0 + p.u1) / 2, y, v, timber);
        blk(p.u0 + 0.6, p.u1 - 0.6, p.v0 + 0.6, p.v1 - 0.6, 4.0, 4.3, sD);
      }
      if (ruin) {
        // The west wing's south gable still stands (weathered, its coping
        // broken), as in the photographs.
        if (p.k === 1) gableTri(p, T - 2.0, 1, ruinStone);
        // Inside the ruin: grass, a cross wall or two standing part-way, and
        // the floors' joist sockets only (no floors).
        blk(p.u0 + 1.2, p.u1 - 1.2, p.v0 + 1.2, p.v1 - 1.2, 0, 0.12, lawn);
        if (p.k !== 3) {
          // A cross wall inside, broken down toward the middle of the house.
          const um = (p.u0 + p.u1) / 2;
          const n = Math.round((p.v1 - p.v0 - 2) / 1.6);
          for (let i = 0; i < n; i++) {
            const v = p.v0 + 1 + (i + 0.5) * ((p.v1 - p.v0 - 2) / n);
            const h = T * (p.k === 1 ? 0.78 : 0.5) - 3 * rnd(Math.floor(i / 2), p.k + 9);
            blk(um - 0.5, um + 0.5, v - (p.v1 - p.v0 - 2) / n / 2, v + (p.v1 - p.v0 - 2) / n / 2, BASE, h, ruinStoneDk);
          }
        }
        // Fallen stone lies close to the walls it fell from, half buried.
        // Low grassy mounds of rubble, and a few dressed blocks on them.
        for (let i = 0; i < 7; i++) {
          const a = rnd(i, p.k * 3), b = rnd(i, p.k * 3 + 1), c = rnd(i, p.k * 3 + 2);
          const outside = i % 2 === 0;
          const u = p.u0 + 2 + a * (p.u1 - p.u0 - 4);
          const v = outside ? p.v1 + 1.2 + b * 1.5 : p.v1 - 2.6 - b * 2;
          cyl(0.6 + c * 0.6, 1.4 + c * 1.2, 0.5 + c * 0.5, u, -0.2, v, rubble, 7);
          box(0.9, 0.45, 0.6, u + 0.3, 0.1 + c * 0.3, v - 0.2, ruinStoneDk, a * 80);
        }
        if (P >= 6 && p.k !== 3) {
          // Today: rain-shields over the surviving plasterwork, high on the
          // inner walls (Wikipedia), drawn as small lead hoods.
          // Each hood sits against the inside of the north wall.
          const y = p.k === 1 ? 16.5 : 9.5;
          for (const du of [-0.25, 0.25]) {
            const u = p.u0 + (p.u1 - p.u0) * (0.5 + du);
            blk(u - 1.6, u + 1.6, p.v0 + 1.2, p.v0 + 2.6, y, y + 0.2, lead);
            blk(u - 1.6, u + 1.6, p.v0 + 2.5, p.v0 + 2.6, y - 1.0, y, lead);
          }
        }
      }
    }
    // The basement's foot all round, down the slope.
    void BASE;
  }

  // ============================ GARDEN BITS ============================
  // Today's lawns south and east of the New Hall are left to the real photo.
  if (P === 1) {
    // The open hilltop where the New Hall will stand.
    frame(0, 0, ROT);
    blk(-3, 3, -40, 40, 0, 0.06, earth); // a track (a picture, not a record)
  }
  void hedge;

  // ============================ FLUSH ============================
  for (const [mat, b] of bins) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
    g.setIndex(b.idx);
    root.add(new THREE.Mesh(g, mat));
  }
  UNIT.dispose();
  // stoneMat is the shared rubble texture; these houses are dressed stone, so
  // it goes unused (kept so every site model has one signature).
  void stoneMat;
}
