import * as THREE from 'three';

/**
 * Wollaton Hall, Nottingham — Robert Smythson's prospect house, through its
 * history. A representation, not a survey.
 *
 * WHY ITS OWN MODEL. The pin had no 3D at all ("Wollaton Hall" matched no
 * keyword), and a generic mansion box cannot show what makes the house: a
 * square block with a tall Prospect Room rising out of the middle and a
 * three-storey tower at each corner.
 *
 * SOURCES (read 3 Dec 2026).
 *  - Wikipedia, "Wollaton Hall": built 1580–1588 for Sir Francis Willoughby,
 *    believed designed by Robert Smythson; Ancaster stone; "a central block
 *    dominated by a hall three storeys high … with the 'Prospect Room' above
 *    that", "towers at each corner, projecting out from this top floor", "at
 *    each corner of the house is a square pavilion of three storeys, with
 *    decorative features rising above the roof line"; "much of the basement
 *    storey is cut from the rock". A fire in 1642; "unused for about four
 *    decades before 1687", then re-occupied; Wyatville remodelled from 1801
 *    into the 1830s; sold to Nottingham Corporation (1925), a museum from 1926;
 *    closed 2005, reopened April 2007; Wayne Manor in The Dark Knight Rises
 *    (filmed 2011). The exterior "remains largely intact" (Jenkins).
 *  - Wikipedia, "Listed buildings in Nottingham (Wollaton West ward)", quoting
 *    Historic England list entry 1255269 (Grade I): "a square plan with
 *    symmetrical fronts. In the centre is a two-storey block with a basement
 *    and four bays, surmounted by a prospect room with a balustrade and corner
 *    bartizan turrets. The block is flanked by two-storey single bays, and
 *    projecting three-storey towers with shaped gables and pinnacles. In the
 *    centre of the entrance front, steps with balusters lead up to a
 *    round-arched recessed doorway flanked by Doric columns and Ionic
 *    pilasters." The circular pond south-east of the house (52.94766,
 *    −1.20908) and the terrace wall 75 m south-east of it.
 *  - Historic England list entry 1255269, as quoted in web search results (the
 *    page itself could not be reached from here): a "western service extension
 *    1823, by Sir Jeffry Wyatville …; 9 bays, single-storey with pair of outer
 *    service yards", "central projecting porch and ends, turned balusters to
 *    parapet"; the NORTH front is the entrance front, its straight flight of
 *    steps with turned balusters c. 1804; the SOUTH front's central bay has
 *    paired Doric columns and a ground-floor window made into French doors in
 *    the early 19th century.
 *  - G. Fellows (1902), as quoted in web search results: the hall about 60 by
 *    30 feet (18.3 m by 9.1 m) and about 50 feet high; the Prospect Room above
 *    "of roughly similar dimensions".
 *  - Wikidata Q17528596 (label "Wollaton Hall", English Wikipedia sitelink,
 *    Historic England ids 1255269 and 1000344, point 52.9479, −1.20966).
 *  - Plan and facing: Esri World Imagery (z19) and Esri World Topo Map (z19),
 *    measured on a 5 m grid. The house's walls run at bearings of about 49°
 *    and 139°, so its fronts face about 319° (the north, entrance front),
 *    139° (the south, garden front: the path from it runs straight to the
 *    circular pond), 229° (west) and 49° (east). The four corner towers stand
 *    about 37 m apart both ways; each is about 10 m across. The raised
 *    Prospect Room is about 20 m by 11 m, long side parallel to the north and
 *    south fronts (the hall's 60 by 30 feet, plus its walls). Wyatville's wing
 *    lies along the west front, about 44 m by 14 m (the topo map's outline
 *    agrees). In the photo the tower tops lean about 11 m north-north-west
 *    of their feet (the picture was taken from the south-south-east); the
 *    model stands on the feet, which fall within about 3 m of the pin.
 *    OpenStreetMap (Overpass) could not be reached.
 *
 * NOT SOURCED, so drawn plainly and hedged in the notes:
 *  - Every height. No measured height was found: storeys, the towers' gables
 *    and the Prospect Room are judged from the usual proportions and the
 *    photo (towers about 18.5 m to the gables' feet, the Prospect Room's
 *    parapet about 25 m).
 *  - The carving: the strapwork, niches and busts are shown as plain blocks.
 *  - The 1580 building site: a picture of a house going up, not a record.
 *  - How the house looked while empty after the 1642 fire: shown weathered
 *    and dark-windowed, not wrecked (the outside survived; the fire's damage
 *    is not described in these sources).
 *  - The steps before c. 1804: a plain flight is drawn, because the doorway is
 *    raised over the basement; their real form is not known here.
 *  - A late-17th-century lead-roofed porch off the west stair is in the list
 *    entry, but where it stands could not be read, so it is left out.
 *
 * LEFT TO THE REAL PHOTO, not modelled: the 1743 stables (about 100 m west),
 * the 1823 Camellia House, the terraces, the circular pond, the park and its
 * lake. Carrying that ground would lay an apron over the real park.
 *
 * FRAME. The house is built in its own frame (metres): +z = out of the north
 * (entrance) front, −z = the south (garden) front, +x = the west front (the
 * wing side), −x = the east front, y = up from the ground at the house's feet.
 * That frame is turned so +z faces bearing 319° (rotation.y = 180° − 319°),
 * then scaled by U. On the globe the fit's facing is 0: it stands as authored.
 *
 * THROUGH TIME (buildFrac, the phase bar and the globe's dated stages):
 *  1  < 0.18  1580: building begins
 *  2  < 0.33  1588: Smythson's house as built (and again from 1687)
 *  3  < 0.55  1642: after the fire, empty until 1687
 *  4  ≥ 0.55  1823 onward: Wyatville's steps and service wing; the museum
 */
export const WOLLATON_FACING_BEARING = 319;
/** The ground the model carries, in the house's own frame (metres). */
export const WOLLATON_PAD = { x0: -27, x1: 40, z0: -27, z1: 31 } as const;

export function buildWollatonHall(
  group: THREE.Group,
  buildFrac: number | undefined,
  stoneMat: (color: string) => THREE.Material,
): void {
  const U = 0.1; // metres → model units
  const f = buildFrac ?? 1;
  const P = f < 0.18 ? 1 : f < 0.33 ? 2 : f < 0.55 ? 3 : 4;
  const aged = P === 3;

  const root = new THREE.Group();
  root.scale.setScalar(U);
  root.rotation.y = ((180 - WOLLATON_FACING_BEARING) * Math.PI) / 180;
  group.add(root);

  // ============================ MATERIALS ============================
  // Dressed Ancaster limestone, not rubble: plain colour, no stone texture.
  const cache = new Map<string, THREE.Material>();
  const plain = (color: string, roughness = 0.88, metalness = 0): THREE.Material => {
    const key = `${color}/${roughness}/${metalness}`;
    let m = cache.get(key);
    if (!m) { m = new THREE.MeshStandardMaterial({ color, roughness, metalness }); cache.set(key, m); }
    return m;
  };
  const stone = plain(aged ? '#a99a78' : '#dccb9f');
  const stoneDk = plain(aged ? '#8e8164' : '#c4b385');
  const stoneLt = plain(aged ? '#b8aa88' : '#ece0bd');
  const wingStone = plain('#cdb38a'); // Hollington sandstone, a little warmer
  const lead = plain(aged ? '#4e5256' : '#686c70');
  const glass = plain(aged ? '#1b1e22' : '#2a3440', 0.35, 0.1);
  const turf = plain('#8a7a55', 0.95); // bare earth on the building site
  const gravel = plain('#cbbd98');
  const timber = plain('#8a6a45');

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
  /** A box in metres: (x, z) its middle, y its underside; turned `ang` degrees about y. */
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material, ang = 0) => {
    QT.setFromAxisAngle(UP, (ang * Math.PI) / 180);
    M4.compose(PS.set(x, y + h / 2, z), QT, SC.set(w, h, d));
    put(UNIT, mat, M4);
  };
  /** A box between two corners, from y0 up to y1. */
  const blk = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, mat: THREE.Material) =>
    box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2, mat);
  /** An upright cylinder (or cone): y its underside. */
  const cyl = (rTop: number, rBot: number, h: number, x: number, y: number, z: number, mat: THREE.Material, sides = 8) => {
    const g = new THREE.CylinderGeometry(rTop, rBot, h, sides);
    put(g, mat, M4.makeTranslation(x, y + h / 2, z));
    g.dispose();
  };
  const ball = (r: number, x: number, y: number, z: number, mat: THREE.Material) => {
    const g = new THREE.SphereGeometry(r, 8, 6);
    put(g, mat, M4.makeTranslation(x, y + r, z));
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

  /**
   * A wall face: a line from (ax, az) to (bx, bz) with outward normal (nx, nz).
   * `at(s, out)` gives the point at fraction s along it, `out` metres proud.
   */
  interface Face { ax: number; az: number; bx: number; bz: number; nx: number; nz: number }
  const at = (F: Face, s: number, out: number): [number, number] =>
    [F.ax + (F.bx - F.ax) * s + F.nx * out, F.az + (F.bz - F.az) * s + F.nz * out];
  const alongX = (F: Face) => F.nz !== 0;
  const flen = (F: Face) => Math.hypot(F.bx - F.ax, F.bz - F.az);
  /** A box lying on a face: `w` along it, `t` out from it, centred `out` proud. */
  const onFace = (F: Face, s: number, out: number, w: number, t: number, y: number, h: number, mat: THREE.Material) => {
    const [x, z] = at(F, s, out);
    if (alongX(F)) box(w, h, t, x, y, z, mat); else box(t, h, w, x, y, z, mat);
  };
  /**
   * A big mullion-and-transom window, as Wollaton's are: dark glass, a stone
   * surround and a cross of stone bars, all standing proud of the wall.
   */
  const win = (F: Face, s: number, y: number, w: number, h: number, lights = 3) => {
    onFace(F, s, 0.12, w + 0.5, 0.3, y - 0.25, h + 0.5, stoneLt); // the surround
    onFace(F, s, 0.2, w, 0.3, y, h, glass);
    if (P === 1) return;
    const L = flen(F);
    for (let i = 1; i < lights; i++) {
      const s2 = s + ((i / lights - 0.5) * w) / L;
      onFace(F, s2, 0.3, 0.18, 0.2, y, h, stoneLt); // mullions
    }
    if (h > 2.4) onFace(F, s, 0.3, w, 0.2, y + h * 0.62, 0.18, stoneLt); // the transom
  };
  /** A band (string course, cornice) along a face. */
  const band = (F: Face, y: number, h: number, out: number, mat: THREE.Material = stoneLt, s0 = 0, s1 = 1, extra = 0) => {
    const L = flen(F) * (s1 - s0) + extra;
    onFace(F, (s0 + s1) / 2, out / 2, L, out, y, h, mat);
  };
  /** A balustrade along a face, on top of a wall at y. */
  const balustrade = (F: Face, y: number, s0 = 0, s1 = 1, mat: THREE.Material = stoneLt) => {
    band(F, y, 0.2, 0.5, mat, s0, s1);
    band(F, y + 0.85, 0.2, 0.5, mat, s0, s1);
    const L = flen(F) * (s1 - s0);
    const k = Math.max(2, Math.round(L / 0.6));
    for (let i = 0; i < k; i++) onFace(F, s0 + ((i + 0.5) / k) * (s1 - s0), 0.22, 0.2, 0.2, y + 0.2, 0.65, mat);
  };
  /**
   * Strapwork cresting along a parapet: upright scrolls (plain blocks here)
   * between little obelisks. The real carving is far richer.
   */
  const cresting = (F: Face, y: number, s0: number, s1: number) => {
    band(F, y, 0.9, 0.5, stone, s0, s1);
    const L = flen(F) * (s1 - s0);
    const k = Math.max(2, Math.round(L / 2.2));
    for (let i = 0; i <= k; i++) {
      const s = s0 + (i / k) * (s1 - s0);
      const [x, z] = at(F, s, 0.25);
      if (i % 2 === 0) { box(0.45, 0.4, 0.45, x, y + 0.9, z, stoneLt); cyl(0.02, 0.2, 1.3, x, y + 1.3, z, stoneLt, 4); }
      else onFace(F, s, 0.25, 1.1, 0.3, y + 0.9, 0.7, stoneLt);
    }
  };

  // ======================= THE PLAN (metres, house frame) =======================
  const B = 19; // the main block's half-width: a 38 m square
  const TC = 18.5, TH = 5; // tower centres (±18.5 both ways, 37 m apart) and half-size (10 m)
  const T0 = TC - TH, T1 = TC + TH; // 13.5 .. 23.5
  const Y0 = -2; // the house's underside: the basement is cut into the hill
  const GF = 1.8, FF = 7.3, TOP = 12.8; // ground floor, first floor, the block's parapet base
  const TT = 18.5; // the towers' wall top (three storeys)
  const HX = 10.5, HZ = 5.8; // the hall and Prospect Room: 21 m by 11.6 m outside
  const CL = 17.6; // the hall's clerestory top, the Prospect Room's floor
  const PR = 24.6; // the Prospect Room's parapet base

  // ============================ THE GROUND ============================
  // One pad through every stage, so the true-metre scale never shifts. It is
  // INVISIBLE and viewer-only: it only fixes the fit box (the export measures
  // the footprint before it drops viewer-only meshes), so no green apron lies
  // over the real park. The house's underside (the basement, 2 m down) is the
  // model's lowest point; the globe sinks it 2 m.
  const { x0: PX0, x1: PX1, z0: PZ0, z1: PZ1 } = WOLLATON_PAD;
  {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(PX1 - PX0, 0.1, PZ1 - PZ0), new THREE.MeshBasicMaterial());
    pad.position.set((PX0 + PX1) / 2, -0.05, (PZ0 + PZ1) / 2);
    pad.visible = false;
    pad.userData.viewerOnly = true;
    root.add(pad);
  }
  if (P === 1) blk(-27, 27, -27, 27, 0.02, 0.1, turf); // the building site's bare earth
  else {
    // A gravel walk round the house, the path to the garden and the forecourt.
    for (const [a, b, c, d] of [[-25.5, 25.5, 23.5, 25.5], [-25.5, 25.5, -25.5, -23.5], [-25.5, -23.5, -23.5, 23.5], [23.5, 25.5, -23.5, 23.5]]) blk(a, b, c, d, 0.02, 0.1, gravel);
    blk(-2.5, 2.5, PZ0, -25.5, 0.02, 0.1, gravel);
    blk(-6, 6, 25.5, PZ1, 0.02, 0.1, gravel);
  }

  // ============================ THE FRONTS ============================
  // Each front: a tower, a single bay, the four-bay middle, a single bay, a tower.
  const fronts: Array<{ F: Face; name: 'north' | 'south' | 'west' | 'east' }> = [
    { F: { ax: -T0, az: B, bx: T0, bz: B, nx: 0, nz: 1 }, name: 'north' },
    { F: { ax: T0, az: -B, bx: -T0, bz: -B, nx: 0, nz: -1 }, name: 'south' },
    { F: { ax: B, az: T0, bx: B, bz: -T0, nx: 1, nz: 0 }, name: 'west' },
    { F: { ax: -B, az: -T0, bx: -B, bz: T0, nx: -1, nz: 0 }, name: 'east' },
  ];
  /** The six bay centres along a front, as fractions (1 + 4 + 1). */
  const BAYS = [0.5, 1.5, 2.5, 3.5, 4.5, 5.5].map((b) => b / 6);

  /** The house as built (and every later stage): the main block. */
  const mainBlock = (wallTop: number) => {
    blk(-B, B, -B, B, Y0, Math.min(wallTop, TOP), stone);
    if (wallTop < TOP) return;
    // Lead roof behind the parapet, low-pitched.
    hip(-B + 1, B - 1, -B + 1, B - 1, TOP + 0.9, 0.9, lead);
    for (const { F, name } of fronts) {
      band(F, GF - 0.4, 0.4, 0.35, stoneDk, 0, 1); // the basement's top
      band(F, FF - 0.35, 0.45, 0.4); // the first floor's string course
      band(F, TOP - 0.6, 0.6, 0.55); // the cornice
      cresting(F, TOP, 0, 1);
      // Pilasters between the bays, both storeys (Wollaton's are in tiers).
      for (let i = 0; i <= 6; i++) {
        if (i === 0 || i === 6) continue;
        onFace(F, i / 6, 0.2, 0.55, 0.4, GF, FF - GF - 0.35, stoneLt);
        onFace(F, i / 6, 0.2, 0.5, 0.4, FF + 0.1, TOP - FF - 0.7, stoneLt);
      }
      BAYS.forEach((s, b) => {
        const door = (name === 'north' || name === 'south') && (b === 2 || b === 3);
        // Basement lights, low in the plinth.
        win(F, s, 0.2, 2.2, 1.1, 2);
        if (!door) win(F, s, GF + 0.7, 3.1, 4.1, 3);
        win(F, s, FF + 0.6, 3.1, 4.1, 3);
      });
      // The middle of the entrance and garden fronts: the doorway (sourced) or
      // the garden door, between the two middle bays.
      if (name === 'north') {
        onFace(F, 0.5, 0.25, 3.0, 0.5, GF, 4.6, stoneDk); // the recessed, round-arched doorway
        onFace(F, 0.5, 0.45, 1.8, 0.3, GF, 3.4, glass);
        for (const d of [-2.2, 2.2]) {
          const [x, z] = at(F, 0.5 + d / flen(F), 0.7);
          cyl(0.3, 0.34, 4.2, x, GF, z, stoneLt, 10); // Doric columns
          box(0.9, 0.3, 0.9, x, GF + 4.2, z, stoneLt);
        }
        onFace(F, 0.5, 0.5, 6.4, 1.0, GF + 4.5, 0.6, stoneLt); // the entablature
        for (const d of [-3.1, 3.1]) onFace(F, 0.5 + d / flen(F), 0.3, 0.6, 0.4, GF, 4.5, stoneLt); // Ionic pilasters
        balustrade(F, GF + 5.1, 0.5 - 3.2 / flen(F), 0.5 + 3.2 / flen(F));
      }
      if (name === 'south') {
        onFace(F, 0.5, 0.25, 2.6, 0.5, GF, 4.2, stoneDk);
        // Early-19th-century French doors; before then a window (indicative).
        if (P >= 4) onFace(F, 0.5, 0.45, 1.7, 0.3, GF, 3.4, glass);
        else onFace(F, 0.5, 0.45, 1.7, 0.3, GF + 1.2, 2.4, glass);
        for (const d of [-2.0, -1.4, 1.4, 2.0]) {
          const [x, z] = at(F, 0.5 + d / flen(F), 0.6);
          cyl(0.24, 0.27, 4.0, x, GF, z, stoneLt, 10); // paired Doric columns
        }
        onFace(F, 0.5, 0.5, 5.0, 1.0, GF + 4.0, 0.55, stoneLt);
      }
    }
  };

  /** A corner tower: three storeys, a shaped gable on each face, pinnacles. */
  const tower = (cx: number, cz: number, wallTop: number) => {
    blk(cx - TH, cx + TH, cz - TH, cz + TH, Y0, Math.min(wallTop, TT), stone);
    if (wallTop < TT) return;
    const faces: Face[] = [
      { ax: cx - TH, az: cz + TH, bx: cx + TH, bz: cz + TH, nx: 0, nz: 1 },
      { ax: cx + TH, az: cz - TH, bx: cx - TH, bz: cz - TH, nx: 0, nz: -1 },
      { ax: cx + TH, az: cz + TH, bx: cx + TH, bz: cz - TH, nx: 1, nz: 0 },
      { ax: cx - TH, az: cz - TH, bx: cx - TH, bz: cz + TH, nx: -1, nz: 0 },
    ];
    for (const F of faces) {
      // Only the faces that stand clear of the main block get windows.
      const [mx, mz] = at(F, 0.5, 0.3);
      if (Math.abs(mx) < B && Math.abs(mz) < B) continue;
      band(F, GF - 0.4, 0.4, 0.35, stoneDk);
      band(F, FF - 0.35, 0.45, 0.4);
      band(F, TOP - 0.6, 0.5, 0.4);
      band(F, TT - 0.6, 0.6, 0.55);
      win(F, 0.5, 0.2, 2.2, 1.1, 2);
      win(F, 0.5, GF + 0.7, 3.4, 4.1, 3);
      win(F, 0.5, FF + 0.6, 3.4, 4.1, 3);
      win(F, 0.5, TOP + 0.5, 3.4, 4.0, 3);
      // The shaped (Flemish) gable: stepped and narrowing, a little window in it.
      const steps: Array<[number, number, number]> = [[8.6, 0, 1.1], [6.6, 1.1, 1.0], [4.4, 2.1, 1.0], [2.4, 3.1, 0.9]];
      for (const [w, dy, h] of steps) onFace(F, 0.5, 0.1, w, 0.7, TT + dy, h, stone);
      onFace(F, 0.5, 0.5, 1.4, 0.2, TT + 1.0, 1.6, glass);
      const [gx, gz] = at(F, 0.5, 0.1);
      ball(0.35, gx, TT + 4.0, gz, stoneLt);
      for (const s of [0.07, 0.93]) {
        const [px, pz] = at(F, s, 0.1);
        cyl(0.04, 0.3, 2.2, px, TT, pz, stoneLt, 4); // pinnacles on the gable's shoulders
      }
    }
    // The corner pinnacles (obelisks) and a low lead roof behind the gables.
    for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
      box(0.9, 0.6, 0.9, cx + sx * (TH - 0.45), TT, cz + sz * (TH - 0.45), stoneLt);
      cyl(0.05, 0.4, 3.4, cx + sx * (TH - 0.45), TT + 0.6, cz + sz * (TH - 0.45), stoneLt, 4);
    }
    hip(cx - TH + 0.6, cx + TH - 0.6, cz - TH + 0.6, cz + TH - 0.6, TT, 2.4, lead);
  };

  /** The hall's clerestory and the Prospect Room above it, with corner turrets. */
  const prospect = () => {
    blk(-HX, HX, -HZ, HZ, TOP, PR, stone);
    const faces: Face[] = [
      { ax: -HX, az: HZ, bx: HX, bz: HZ, nx: 0, nz: 1 },
      { ax: HX, az: -HZ, bx: -HX, bz: -HZ, nx: 0, nz: -1 },
      { ax: HX, az: HZ, bx: HX, bz: -HZ, nx: 1, nz: 0 },
      { ax: -HX, az: -HZ, bx: -HX, bz: HZ, nx: -1, nz: 0 },
    ];
    for (const F of faces) {
      const long = alongX(F);
      const n = long ? 4 : 2;
      band(F, CL - 0.3, 0.5, 0.45);
      band(F, PR - 0.6, 0.6, 0.55);
      for (let i = 0; i < n; i++) {
        const s = (i + 0.5) / n;
        win(F, s, TOP + 1.2, long ? 3.2 : 3.0, 3.4, 3); // the hall's clerestory (traceried)
        win(F, s, CL + 1.1, long ? 3.2 : 3.0, 4.6, 3); // the Prospect Room
      }
      balustrade(F, PR);
    }
    hip(-HX + 0.8, HX - 0.8, -HZ + 0.8, HZ - 0.8, PR, 1.6, lead);
    // The four corner turrets (bartizans), standing out from the top floor.
    for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
      const x = sx * (HX + 0.4), z = sz * (HZ + 0.4);
      cyl(1.4, 0.6, 1.8, x, CL - 1.8, z, stoneDk, 8); // the corbel under it
      cyl(1.4, 1.4, PR + 1.4 - CL, x, CL, z, stone, 8);
      cyl(1.55, 1.55, 0.45, x, PR + 1.4, z, stoneLt, 8);
      cyl(0.05, 1.2, 2.2, x, PR + 1.85, z, lead, 8);
      ball(0.25, x, PR + 4.0, z, stoneLt);
    }
  };

  /** Steps up to the north (entrance) door. */
  const northSteps = (grand: boolean) => {
    const n = 7, run = grand ? 0.85 : 0.6;
    const w = grand ? 5.6 : 3.6;
    for (let i = 0; i < n; i++) {
      const z0 = B + (n - i) * run;
      blk(-w / 2, w / 2, B, z0, Y0 + 2, ((i + 1) / n) * GF, stoneDk);
    }
    if (grand) {
      // c. 1804: a straight flight with turned balusters each side.
      for (const sx of [-1, 1]) {
        const x = (sx * (w + 0.5)) / 2;
        const z1 = B + n * run;
        blk(x - 0.25, x + 0.25, B, z1, 0, GF + 0.15, stoneLt);
        const k = Math.round((n * run) / 0.5);
        for (let i = 0; i < k; i++) {
          const zz = B + ((i + 0.5) / k) * n * run;
          const yb = GF * (1 - (i + 0.5) / k) + 0.15;
          box(0.22, 0.7, 0.22, x, Math.max(yb, GF * 0.15), zz, stoneLt);
        }
        box(0.6, 1.2, 0.6, x, 0, z1, stoneLt);
        ball(0.3, x, 1.2, z1, stoneLt);
      }
    }
  };

  /** Wyatville's western service wing, 1823: nine bays, one storey, two yards. */
  const serviceWing = () => {
    const X0 = T1, X1 = T1 + 12; // its inner and outer walls
    const Z0 = -12, Z1 = 20; // the nine-bay range
    const WT = 5.2; // its wall top (indicative)
    blk(X0, X1, Z0, Z1, Y0, WT, wingStone);
    hip(X0 + 0.6, X1 - 0.6, Z0 + 0.6, Z1 - 0.6, WT + 0.2, 1.2, lead);
    const F: Face = { ax: X1, az: Z1, bx: X1, bz: Z0, nx: 1, nz: 0 };
    const L = flen(F);
    band(F, WT - 0.5, 0.5, 0.4, stoneLt);
    balustrade(F, WT, 0, 1, stoneLt); // "turned balusters to parapet"
    for (let b = 0; b < 9; b++) {
      const s = (b + 0.5) / 9;
      if (b === 4) continue;
      win(F, s, 1.2, 1.6, 2.6, 2);
    }
    // The central projecting porch and the projecting ends.
    for (const [s, w] of [[0.5, 4.2], [0.6 / L * 2, 3.6], [1 - 0.6 / L * 2, 3.6]] as Array<[number, number]>) {
      const [x, z] = at(F, s, 0.9);
      box(1.8, WT + 0.6, w, x, Y0, z, wingStone);
      box(2.0, 0.4, w + 0.3, x, WT + 0.6, z, stoneLt);
    }
    { const [x, z] = at(F, 0.5, 1.9); box(0.2, 2.8, 1.6, x, 0, z, glass); }
    // The pair of outer service yards, walled.
    for (const [za, zb] of [[-18, Z0], [Z1, 26]] as Array<[number, number]>) {
      blk(X0, X1, za, za + 0.5, 0, 3.4, wingStone);
      blk(X0, X1, zb - 0.5, zb, 0, 3.4, wingStone);
      blk(X1 - 0.5, X1, za, zb, 0, 3.4, wingStone);
      blk(X0, X0 + 0.5, za, zb, 0, 3.4, wingStone);
      blk(X0 + 0.5, X1 - 0.5, za + 0.5, zb - 0.5, 0.02, 0.12, gravel);
    }
    // The low link between the house's west front and the wing.
    blk(B, X0, -T0, T0, Y0, 4.2, wingStone);
    blk(B + 0.3, X0 - 0.3, -T0 + 0.3, T0 - 0.3, 4.2, 4.5, lead);
  };

  // ============================ THE STAGES ============================
  const towers: Array<[number, number]> = [[-TC, -TC], [-TC, TC], [TC, -TC], [TC, TC]];
  if (P === 1) {
    // 1580: the walls part-raised, the towers a little ahead; scaffolding, a
    // crane and stone stacked on the site. A picture of the work, not a record.
    // Hollow shells, so the rooms read: outer walls, the hall's walls, towers.
    const shell = (x0: number, x1: number, z0: number, z1: number, top: number, t = 1.2) => {
      blk(x0, x1, z0, z0 + t, Y0, top, stone);
      blk(x0, x1, z1 - t, z1, Y0, top, stone);
      blk(x0, x0 + t, z0 + t, z1 - t, Y0, top, stone);
      blk(x1 - t, x1, z0 + t, z1 - t, Y0, top, stone);
    };
    shell(-B, B, -B, B, 5.5);
    shell(-HX, HX, -HZ, HZ, 4.2);
    for (const [x, z] of towers) shell(x - TH, x + TH, z - TH, z + TH, 7.5);
    blk(-B + 1, B - 1, -B + 1, B - 1, Y0, 0.05, plain('#8f8160')); // the cellars' floor, cut into the rock
    for (const { F } of fronts) BAYS.forEach((s) => win(F, s, 0.2, 2.2, 1.1, 2));
    const poles = (x0: number, x1: number, z0: number, z1: number) => {
      for (let x = x0; x <= x1 + 0.01; x += 3) for (const z of [z0, z1]) cyl(0.08, 0.08, 9, x, 0, z, timber, 4);
      for (let z = z0; z <= z1 + 0.01; z += 3) for (const x of [x0, x1]) cyl(0.08, 0.08, 9, x, 0, z, timber, 4);
      for (const y of [3, 6, 8.6]) {
        blk(x0, x1, z0 - 0.04, z0 + 0.04, y, y + 0.08, timber); blk(x0, x1, z1 - 0.04, z1 + 0.04, y, y + 0.08, timber);
        blk(x0 - 0.04, x0 + 0.04, z0, z1, y, y + 0.08, timber); blk(x1 - 0.04, x1 + 0.04, z0, z1, y, y + 0.08, timber);
      }
    };
    poles(-T1 - 1.5, T1 + 1.5, -T1 - 1.5, T1 + 1.5);
    // A treadwheel crane's jib and stacks of dressed stone.
    cyl(0.18, 0.18, 12, 0, Y0, 0, timber, 6);
    box(0.25, 0.25, 14, 0, 11.6, 4, timber);
    for (let i = 0; i < 8; i++) {
      const x = -22 + (i % 4) * 2.2, z = -26 + Math.floor(i / 4) * 1.8;
      blk(x, x + 1.8, z, z + 1.2, 0.1, 0.9 + (i % 3) * 0.3, stoneLt);
    }
    blk(28, 36, -14, 14, 0.02, 0.5, plain('#7a6a4a')); // a spoil heap from the cellars
  } else {
    mainBlock(TOP);
    for (const [x, z] of towers) tower(x, z, TT);
    prospect();
    northSteps(P >= 4);
    // The south door's few steps down to the garden.
    for (let i = 0; i < 4; i++) blk(-3, 3, -B - (4 - i) * 0.55, -B, 0, ((i + 1) / 4) * GF, stoneDk);
    if (P >= 4) serviceWing();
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
  // stoneMat is the shared rubble texture; this house is dressed stone
  // throughout, so it goes unused (kept so every site model has one signature).
  void stoneMat;
}
