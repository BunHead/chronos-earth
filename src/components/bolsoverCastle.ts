import * as THREE from 'three';

/**
 * Bolsover Castle (Derbyshire) through its history. A REPRESENTATION, not a
 * survey: the plan is read off the satellite photo and Esri's map; heights and
 * details are hedged below.
 *
 * WHY ITS OWN MODEL. There was no pin and no 3D. The place is three things on
 * one hilltop that no generic castle box can show: the tall, turreted Little
 * Castle, the roofless Terrace Range along the edge of the scarp, and the long
 * roofed Riding House range, with the walled Fountain Garden beside them.
 *
 * SOURCES (read 3 Dec 2026).
 *  - Wikipedia, "Bolsover Castle": built by the Peverel family in the 12th
 *    century; Crown property from 1155; Henry II spent on it in the revolt of
 *    1173-74; taken by the Earl of Derby's forces after a siege in 1217; from
 *    1223 "four towers were added, the keep was repaired, various parts of the
 *    curtain wall were repaired, and a kitchen and barn were built" over about
 *    20 years; from 1290 let to local farmers and "gradually fell into a state
 *    of disrepair"; granted to the Earl of Shrewsbury in 1553; "the ruins" sold
 *    to Sir Charles Cavendish after 1590; the present castle's first building
 *    "between 1612 and 1617", designed with Robert Smythson; the Little Castle
 *    "completed around 1621"; Ben Jonson's masque for the King on 30 July 1634;
 *    taken by Parliament in the Civil War and slighted; William Cavendish
 *    "added a new hall and staterooms to the Terrace Range", restored by his
 *    death in 1676; uninhabited after 1883; given to the nation in 1945;
 *    English Heritage today. Wikidata Q2968590 (Historic England 1108976,
 *    scheduled monument 1012496).
 *  - Wikipedia, "Listed buildings in Old Bolsover" (Pevsner 2016 and Historic
 *    England 1108976): the keep, "known as the Little Castle, is in limestone,
 *    with a square plan, embattled parapets and tile roofs. There are square
 *    angle turrets and a larger square stair tower, all with pyramidal roofs.
 *    The inner ward, known as the Fountain Garden, is enclosed by massive
 *    walls, in the centre of which is the Venus Fountain. To the south is the
 *    Terrace Range which extends along the west boundary of the grounds, and
 *    attached at its south end and extending to the north east is the Riding
 *    House."
 *  - Search-result quotations of Historic England 1108976, the Derbyshire HER
 *    and English Heritage (their own pages could not be reached from here):
 *    the keep "three storeys over a semi-basement", "square projecting angle
 *    turrets and larger square stair tower in the north east corner", built
 *    1612-21, probably by Robert and John Smythson; further ranges c. 1627-42
 *    (John Smythson) and c. 1635-42 (probably Huntingdon Smythson); "the
 *    forecourt of the present keep stands on the foundations of the medieval
 *    castle of c1173-9"; the Fountain Garden walls are the 17th-century rebuild
 *    of the inner bailey wall; the outer bailey became the Great Court; the
 *    castle surrendered to Parliament in 1644 after a siege; the Riding House
 *    built in the 1660s; the Terrace Range in ruins by the 1770s.
 *  - PLAN AND PLACE: Esri World Imagery (z19) and Esri World Topo Map (z19).
 *    The map draws the Little Castle (22 m by 18 m with its turrets, its sides
 *    on bearings 47 and 137 degrees) and the Riding House range (about 85 m on
 *    bearing 48). The photo gives the Fountain Garden wall, the forecourt, the
 *    Terrace Range (about 101 m by 19 m on bearing 161, two parallel ranges of
 *    rooms) and the paths. The photo's roofs lean about 4 m west of the map's
 *    walls, so the model stands on the walls' feet (the map). OpenStreetMap,
 *    Historic England and English Heritage could not be reached.
 *
 * NOT SOURCED, so drawn plainly and hedged in the notes:
 *  - All heights. Read off photographs and the storey counts: the Little
 *    Castle about 19 m to its parapet, its turrets and stair tower higher; the
 *    Terrace Range about 10 m to its battlements on the court side; the Riding
 *    House range about 8.5 m to its eaves.
 *  - The medieval castle's look. Only "a keep", "a curtain wall", "four
 *    towers", "a kitchen and barn" and the bailey lines are sourced. The keep
 *    is drawn on the forecourt / Little Castle site, about 14 m square; the
 *    towers are spaced round the inner bailey wall; the timber castle before
 *    it is a picture of earthworks and a palisade.
 *  - Which end of the Riding House range is the Riding House; the window and
 *    dormer rhythm (the dormers follow the saw-tooth shadow in the photo).
 *  - William Cavendish's 1660s state rooms on the Terrace Range (pulled down
 *    again by his son) are not drawn: where they stood could not be checked.
 *  - How much the Civil War slighting broke: shown as roofs off and gaps in
 *    the parapets and garden wall, not as a blown-up ruin.
 *
 * LEFT TO THE REAL PHOTO: the modern visitor centre, the car park, the outer
 * bailey's line beyond the Great Court, the conduit houses in the town.
 *
 * FRAME. Metres from the placement pin (53.2307, -1.29611, the Wikidata point,
 * in the Great Court): x = EAST, z = SOUTH (north = -Z), y = metres above the
 * Great Court. Plan points below are written (east, north). Scaled by U at the
 * end; the fit's facing is 0, so the model stands north-up.
 *
 * THROUGH TIME (buildFrac, the phase bar and the globe's dated stages):
 *  1  < 0.15  c. 1100: the Peverel castle, banks and timber
 *  2  < 0.25  1173: a stone keep and curtain wall
 *  3  < 0.35  1243: four towers, a kitchen and a barn added
 *  4  < 0.45  1553: left to decay (the grant to Shrewsbury; "the ruins" by the 1590 sale)
 *  5  < 0.55  1612: the Little Castle going up
 *  6  < 0.65  1621: the Little Castle finished, the Fountain Garden walled
 *  7  < 0.73  1634: the Terrace Range; the King's visit
 *  8  < 0.80  1644: taken by Parliament and slighted
 *  9  < 0.88  1660s: restored; the Riding House range
 * 10  < 0.96  1770s: the Terrace Range a roofless ruin
 * 11  >= 0.96 today (from 1945): in the nation's care, English Heritage
 */

/** Plan figures (metres, east/north of the pin), shared with the tests. */
export const BOLSOVER_PLAN = {
  /** The Little Castle's middle (Esri World Topo Map footprint). */
  keep: { e: -53.7, n: 78.8, bearing: 47, long: 17.5, short: 12.5, turret: 4.5 },
  /** The Terrace Range: its north-west corner, its axis bearing, length and width. */
  terrace: { e: -65.8, n: 46.0, bearing: 161, length: 101.5, width: 18.8 },
  /** The Riding House range: axis bearing, and its ends along/across that axis. */
  riding: { bearing: 48, a0: -33, a1: 51.4, n0: 10.5, n1: 20 },
  /** The Venus Fountain. */
  fountain: { e: -23.5, n: 67.7 },
};

/** The site's north and south ends (metres north of the pin): every stage reaches both. */
export const SITE_N = 97, SITE_S = -54;
/** So every stage spans this many metres north to south (its longest side). */
export const SITE_SPAN_M = SITE_N - SITE_S;

/** Which of the eleven stages a build fraction shows. */
export function bolsoverStage(buildFrac: number | undefined): number {
  const f = buildFrac ?? 1;
  return f < 0.15 ? 1 : f < 0.25 ? 2 : f < 0.35 ? 3 : f < 0.45 ? 4 : f < 0.55 ? 5 : f < 0.65 ? 6
    : f < 0.73 ? 7 : f < 0.8 ? 8 : f < 0.88 ? 9 : f < 0.96 ? 10 : 11;
}

export function buildBolsoverCastle(
  group: THREE.Group,
  buildFrac: number | undefined,
  stoneMat: (color: string) => THREE.Material,
): void {
  const U = 0.1; // metres → model units
  const P = bolsoverStage(buildFrac);
  const root = new THREE.Group();
  root.scale.setScalar(U);
  group.add(root);

  const rnd = (i: number, k = 0) => {
    const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };

  // ============================ MATERIALS ============================
  // Magnesian limestone, warm buff. Plain colours throughout: the merged
  // meshes carry no UVs, so stoneMat's rubble texture would read as one dark
  // brown texel. The medieval walls are a rougher, greyer buff instead.
  const cache = new Map<string, THREE.Material>();
  const plain = (color: string, roughness = 0.9, metalness = 0): THREE.Material => {
    const key = `${color}/${roughness}/${metalness}`;
    let m = cache.get(key);
    if (!m) { m = new THREE.MeshStandardMaterial({ color, roughness, metalness }); cache.set(key, m); }
    return m;
  };
  // FEW PIECES: each material is one piece of the .glb, and the whole fleet
  // has a budget (modelFiles.test.ts), so near-identical colours share one
  // material: doors take the roof colour, the statue the lead, the fountain's
  // water the dark glass, the scaffold the timber; gravel and the light stone
  // are one shade; each stage has one grass; once the Terrace Range is a ruin
  // (P >= 10) the mid stone is the weathered stone.
  const lime = plain('#d4bf8e'), limeLt = plain('#d9cba4');
  const limeOld = plain('#ad9a70');
  const limeDk = P >= 10 ? limeOld : plain('#bba878');
  const limeOldDk = limeOld;
  const rubble = plain('#bfae86', 0.97);
  const lead = plain('#80878c'), tile = plain('#5b5350');
  const glass = plain('#2a3038', 0.35, 0.1), door = tile;
  const timber = plain('#7a5a38'), timberDk = timber, thatch = plain('#8f7b4a');
  const turf = P <= 4 ? plain('#7a874e') : P >= 10 ? plain('#7a9450') : plain('#6a8546');
  const rough = turf, bank = turf, lawn = turf, lawnDk = turf;
  const gravel = limeLt, earth = gravel;
  const water = glass, bronze = lead, scaffold = timber;

  // ====================== ONE MESH PER MATERIAL ======================
  type Bin = { pos: number[]; nor: number[]; idx: number[] };
  const bins = new Map<THREE.Material, Bin>();
  const M4 = new THREE.Matrix4(), M5 = new THREE.Matrix4(), N3 = new THREE.Matrix3(), V = new THREE.Vector3();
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
  const deg = Math.PI / 180;

  /**
   * A building's own axes: u along compass bearing B from plan point (e, n),
   * v square to it, toward bearing B + 90. Boxes and roofs are written in
   * (u, v, y) and land in the right place on the plan.
   */
  const frame = (e: number, n: number, B: number) => {
    const F = new THREE.Matrix4().compose(
      new THREE.Vector3(e, 0, -n),
      new THREE.Quaternion().setFromAxisAngle(UP, -(B - 90) * deg),
      new THREE.Vector3(1, 1, 1),
    );
    const box = (u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, mat: THREE.Material) => {
      M5.compose(PS.set((u0 + u1) / 2, (y0 + y1) / 2, (v0 + v1) / 2), QT.identity(), SC.set(Math.abs(u1 - u0), Math.abs(y1 - y0), Math.abs(v1 - v0)));
      put(UNIT, mat, M4.multiplyMatrices(F, M5));
    };
    /** A geometry written in local (u, y, v) coordinates. */
    const geo = (g: THREE.BufferGeometry, mat: THREE.Material, local?: THREE.Matrix4) => {
      put(g, mat, local ? M4.multiplyMatrices(F, local) : F);
      g.dispose();
    };
    /** A plan point (east, north) of a local (u, v). */
    const pt = (u: number, v: number): [number, number] => {
      V.set(u, 0, v).applyMatrix4(F);
      return [V.x, -V.z];
    };
    return { box, geo, pt, F };
  };

  /** A gable prism over [u0,u1]×[v0,v1], ridge along u, eaves at y. */
  const gableGeo = (u0: number, u1: number, v0: number, v1: number, y: number, rise: number) => {
    const vm = (v0 + v1) / 2;
    const A = [u0, y, v0], B = [u1, y, v0], C = [u1, y, v1], D = [u0, y, v1];
    const R0 = [u0, y + rise, vm], R1 = [u1, y + rise, vm];
    const tris = [A, R0, R1, A, R1, B, C, R1, R0, C, R0, D, D, R0, A, B, R1, C];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(), 3));
    g.computeVertexNormals();
    return g;
  };
  /** A square pyramid roof of side s, its foot at y. */
  const pyramidGeo = (s: number, h: number) => {
    const g = new THREE.ConeGeometry(s / Math.SQRT2, h, 4, 1);
    g.rotateY(Math.PI / 4);
    g.translate(0, h / 2, 0);
    return g;
  };
  /** A box between two plan points (east, north), `t` thick. */
  const seg = (a: [number, number], b: [number, number], t: number, y0: number, y1: number, mat: THREE.Material) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const B = Math.atan2(b[0] - a[0], b[1] - a[1]) / deg;
    frame(a[0], a[1], B).box(-0.15, L + 0.15, -t / 2, t / 2, y0, y1, mat);
  };
  /** An upright cylinder at a plan point. */
  const cyl = (e: number, n: number, rTop: number, rBot: number, y0: number, h: number, mat: THREE.Material, sides = 12) => {
    const g = new THREE.CylinderGeometry(rTop, rBot, h, sides);
    put(g, mat, M4.makeTranslation(e, y0 + h / 2, -n));
    g.dispose();
  };
  /** A flat polygon of ground paint (plan points), a whisker above y. */
  const paint = (pts: Array<[number, number]>, y: number, mat: THREE.Material, h = 0.12) => {
    const s = new THREE.Shape(pts.map(([e, n]) => new THREE.Vector2(e, n)));
    const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false });
    g.rotateX(-Math.PI / 2); // shape y (north) → −z
    g.translate(0, y, 0);
    put(g, mat, M4.identity());
    g.dispose();
  };
  /** Battlements along a wall top in a frame: merlons every 1.4 m. */
  const crenel = (box: ReturnType<typeof frame>['box'], u0: number, u1: number, v0: number, v1: number, y: number, mat: THREE.Material, alongV = false, gap = 0) => {
    const L = alongV ? v1 - v0 : u1 - u0;
    const n = Math.max(1, Math.floor(L / 1.4));
    const step = L / n;
    for (let i = 0; i < n; i++) {
      if (gap > 0 && rnd(i + Math.round(u0 * 7 + v0 * 13), 4) < gap) continue;
      const a = (alongV ? v0 : u0) + i * step + step * 0.2, b = a + step * 0.6;
      if (alongV) box(u0, u1, a, b, y, y + 0.9, mat);
      else box(a, b, v0, v1, y, y + 0.9, mat);
    }
  };

  const K = BOLSOVER_PLAN.keep, T = BOLSOVER_PLAN.terrace, R = BOLSOVER_PLAN.riding;
  const kf = frame(K.e, K.n, K.bearing); // u toward NE (47°), v toward SE (137°)
  const hu = K.long / 2, hv = K.short / 2;
  // Plan corners of the keep's core: N, E, S, W (they are turned ~45°).
  const kN = kf.pt(hu, -hv), kE = kf.pt(hu, hv), kS = kf.pt(-hu, hv), kW = kf.pt(-hu, -hv);

  // ===================== THE INNER BAILEY / FOUNTAIN GARDEN =====================
  // The wall line (photo), from the keep's north corner round the east to the
  // keep's south corner. The 17th-century wall is the rebuilt medieval one.
  const GARDEN: Array<[number, number]> = [
    kN, [-42, 91], [-30, 88], [-17, 84.5], [-6, 81], [0, 77], [2.6, 71], [2.4, 64], [0, 57.5],
    [-6, 52], [-14, 49], [-24, 47.6], [-36, 48.5], [-46, 50.5], [-51, 56], kS,
  ];
  // The ground inside (garden lawn), closed along the keep's south-east face.
  const gardenFloor: Array<[number, number]> = [...GARDEN.slice(0, -1), kS, kE];
  // The forecourt in front of the keep's south-west face (photo).
  const fc = frame(K.e, K.n, K.bearing);
  const FC_DEPTH = 18; // from the keep's SW face out to the forecourt wall
  const fcU0 = -hu - K.turret * 0.55 - FC_DEPTH;

  // ============================ THE GROUND ============================
  // Only paint: the globe's real ground is under it (MODELLER-CRAFT: never a
  // skirt). The Great Court is the outer bailey; the garden is the inner one.
  const COURT: Array<[number, number]> = [
    [-46, 49.5], [-24, 46.6], [-6, 51], [8, 50], [40, 32], [46, 25], [-12, -27], [-15, -36], [-29.5, -36.5], [-44, 38],
  ];
  // ONE FOOTPRINT THROUGH EVERY STAGE (MODELLER-CRAFT): the globe scales every
  // stage by one fit width, so every stage must reach the same ends. Two small
  // pads of grass on the hilltop, beyond the stair tower in the north and the
  // end of the terrace walk in the south, fix the span at SITE_SPAN_M north to
  // south in every stage. Nothing built reaches past them.
  paint([[-58, SITE_N - 3], [-50, SITE_N - 3], [-50, SITE_N], [-58, SITE_N]], 0, P <= 4 ? rough : lawnDk, 0.1);
  paint([[-42, SITE_S], [-34, SITE_S], [-34, SITE_S + 4], [-42, SITE_S + 4]], 0, P <= 4 ? rough : lawnDk, 0.1);
  if (P <= 4) {
    paint(gardenFloor, 0, rough, 0.1);
    paint(COURT, 0, rough, 0.1);
  } else {
    paint(gardenFloor, 0, P >= 11 ? lawn : lawnDk, 0.1);
    paint(COURT, 0, P >= 10 ? lawn : lawnDk, 0.1);
    // Gravel: the walk along the garden wall's south side and round to the gate.
    if (P >= 7) {
      paint([[-44, 47.5], [-24, 44.7], [-6, 49.2], [9, 48], [12, 51.5], [-6, 53], [-24, 48.4], [-44, 51]], 0.1, gravel, 0.06);
      paint([[-42, 41], [-36.5, 41.3], [-29.5, -34.5], [-33, -35]], 0.1, gravel, 0.06); // along the Terrace Range
    }
    if (P >= 9) paint([[-26, -30], [-12, -24], [-13, -34], [-27, -34.5]], 0.1, gravel, 0.06); // the yard at the Riding House
  }

  // ======================= THE MEDIEVAL CASTLE (1-4) =======================
  if (P <= 4) {
    const ruin = P === 4;
    // The keep (c. 1173-79) on the forecourt / Little Castle site, ~14 m square.
    const mk = frame(K.e, K.n, K.bearing);
    const mku = -hu - 4; // its middle along the keep's axis: over the forecourt's inner half
    if (P === 1) {
      // Banks and timber: a palisade round the inner bailey and a timber tower.
      for (let i = 0; i < GARDEN.length - 1; i++) {
        seg(GARDEN[i], GARDEN[i + 1], 6, -0.5, 1.6, bank); // the bank
        seg(GARDEN[i], GARDEN[i + 1], 0.5, 1.6, 5.2, timber); // the palisade
      }
      seg(kS, [-62, 55], 6, -0.5, 1.6, bank);
      seg([-62, 55], [-78, 64], 6, -0.5, 1.6, bank);
      seg([-78, 64], kW, 6, -0.5, 1.6, bank);
      seg(kW, kN, 6, -0.5, 1.6, bank);
      for (const [a, b] of [[kS, [-62, 55]], [[-62, 55], [-78, 64]], [[-78, 64], kW], [kW, kN]] as Array<[[number, number], [number, number]]>) {
        seg(a, b, 0.5, 1.6, 5.2, timber);
      }
      mk.box(mku - 5, mku + 5, -5, 5, 0, 9, timber);
      mk.box(mku - 5.4, mku + 5.4, -5.4, 5.4, 9, 9.4, timberDk);
      mk.geo(pyramidGeo(10.6, 4), thatch, new THREE.Matrix4().makeTranslation(mku, 9.4, 0));
      // A timber hall in the bailey.
      frame(-30, 70, 100).box(-8, 8, -4, 4, 0, 4, timber);
      frame(-30, 70, 100).geo(gableGeo(-8.4, 8.4, -4.4, 4.4, 4, 3.5), thatch);
    } else {
      // Stone: the keep and the curtain wall on the inner bailey line.
      const kh = 18;
      if (!ruin) {
        mk.box(mku - 7, mku + 7, -7, 7, -1, kh, rubble);
        mk.box(mku - 7.3, mku + 7.3, -7.3, 7.3, kh, kh + 0.3, limeOldDk);
        crenel(mk.box, mku - 7.3, mku + 7.3, -7.3, -6.5, kh + 0.3, rubble);
        crenel(mk.box, mku - 7.3, mku + 7.3, 6.5, 7.3, kh + 0.3, rubble);
        crenel(mk.box, mku - 7.3, mku - 6.5, -6.5, 6.5, kh + 0.3, rubble, true);
        crenel(mk.box, mku + 6.5, mku + 7.3, -6.5, 6.5, kh + 0.3, rubble, true);
        // Narrow lights, a whisker proud.
        for (const y of [6, 11, 15]) for (const sd of [-1, 1]) {
          mk.box(mku - 0.4, mku + 0.4, sd * 7 - 0.06, sd * 7 + 0.06, y, y + 1.6, glass);
          mk.box(mku + sd * 7 - 0.06, mku + sd * 7 + 0.06, -0.4, 0.4, y, y + 1.6, glass);
        }
      } else {
        // Roofless and robbed: four walls standing to ragged heights, the
        // north-east side highest, stepping down. Fallen stone close under them.
        const tw = 2.4;
        for (let side = 0; side < 4; side++) {
          for (let k = 0; k < 4; k++) {
            const a = -7 + k * 3.5, b = a + 3.5;
            const h = 4 + rnd(side * 4 + k, 1) * 5 + (side === 0 ? 6 : 0);
            if (side === 0) mk.box(mku + 7 - tw, mku + 7, a, b, -1, h, rubble);
            if (side === 1) mk.box(mku - 7, mku - 7 + tw, a, b, -1, h * 0.7, rubble);
            if (side === 2) mk.box(mku + a, mku + b, -7, -7 + tw, -1, h * 0.85, rubble);
            if (side === 3) mk.box(mku + a, mku + b, 7 - tw, 7, -1, h * 0.8, rubble);
          }
        }
        for (let i = 0; i < 9; i++) {
          const u = mku - 9 + rnd(i, 2) * 18, v = (rnd(i, 4) < 0.5 ? -1 : 1) * (8.2 + rnd(i, 3) * 1.6);
          mk.box(u, u + 1.2 + rnd(i, 5), v - 0.6, v + 0.6, -0.3, 0.5, rubble);
        }
      }
      // The curtain wall: round the bailey and round the keep's ward.
      const ring: Array<[number, number]> = [...GARDEN, [-62, 55], [-78, 64], kW, kN];
      const ch = ruin ? 3 : 7;
      for (let i = 0; i < ring.length - 1; i++) {
        const broken = ruin && rnd(i, 5) < 0.4;
        seg(ring[i], ring[i + 1], 2.2, -1, broken ? 1 + rnd(i, 6) : ch + (ruin ? rnd(i, 7) * 2 : 0), rubble);
        if (!ruin) seg(ring[i], ring[i + 1], 2.4, ch, ch + 0.25, limeOldDk);
      }
      // The gate toward the outer bailey (the Great Court), where the paths meet now.
      cyl(-44, 49.2, 3, 3.2, -1, ruin ? 5 : 10, rubble, 10);
      cyl(-37.5, 48.3, 3, 3.2, -1, ruin ? 4 : 10, rubble, 10);
      if (P === 3 || ruin) {
        // Four towers (1220s-40s), spaced round the bailey wall. Where exactly is not known.
        const towers: Array<[number, number]> = [[-30, 88], [2.6, 71], [-6, 52], [-78, 64]];
        towers.forEach(([e, n], i) => {
          const h = ruin ? 4 + rnd(i, 8) * 4 : 11;
          cyl(e, n, 3.6, 3.9, -1, h, rubble, 12);
          if (!ruin) cyl(e, n, 3.9, 3.9, h, 0.3, limeOldDk, 12);
        });
        if (!ruin) {
          // The kitchen and the barn (built in the same campaign).
          const kit = frame(-24, 74, 100);
          kit.box(-5, 5, -4, 4, 0, 5, rubble);
          kit.geo(gableGeo(-5.3, 5.3, -4.3, 4.3, 5, 3.6), tile);
          const barn = frame(-10, 62, 120);
          barn.box(-9, 9, -4.5, 4.5, 0, 5, rubble);
          barn.geo(gableGeo(-9.3, 9.3, -4.8, 4.8, 5, 4.2), thatch);
        } else {
          frame(-24, 74, 100).box(-5, 5, -4, 4, -0.3, 1.2, rubble);
          frame(-10, 62, 120).box(-9, 9, -4.5, 4.5, -0.3, 0.9, rubble);
        }
      }
    }
    // A bank and ditch along the outer bailey's edge on the scarp, a hint of the
    // outer bailey (the Great Court); its true line runs far wider.
    seg([-50, 40], [-30, -45], 4, -0.5, P === 1 ? 1.2 : 0.9, P === 4 ? rough : bank);
    seg([-30, -45], [45, 22], 4, -0.5, P === 1 ? 1.2 : 0.9, P === 4 ? rough : bank);
  }

  // ====================== THE FOUNTAIN GARDEN WALL (5+) ======================
  // Massive walls with a walk along the top: about 4.5 m high, 3 m thick.
  if (P >= 5) {
    const building = P === 5;
    const slighted = P === 8;
    for (let i = 0; i < GARDEN.length - 1; i++) {
      const gapHere = slighted && rnd(i, 9) < 0.22;
      const h = building ? 2.5 : gapHere ? 1.8 : 4.5;
      seg(GARDEN[i], GARDEN[i + 1], 3, -1, h, building ? rubble : P >= 10 ? limeOld : limeDk);
      if (!building) {
        seg(GARDEN[i], GARDEN[i + 1], 3.1, h, h + 0.15, gravel); // the wall walk
        if (!gapHere) {
          seg(GARDEN[i], GARDEN[i + 1], 0.5, h + 0.15, h + 1.1, P >= 10 ? limeOld : lime); // parapet
        }
      }
      cyl(GARDEN[i][0], GARDEN[i][1], 1.55, 1.55, -1, building ? 2.5 : 4.6, building ? rubble : limeDk, 10); // the joints
    }
  }

  // ============================ THE LITTLE CASTLE (5+) ============================
  if (P >= 5) {
    const site = P === 5;
    const top = site ? 10 : 19; // parapet foot above the court
    const wallMat = site ? limeDk : P >= 10 ? limeDk : lime;
    // The core, from the semi-basement (the ground falls to the west).
    kf.box(-hu, hu, -hv, hv, -3, top, wallMat);
    // A plinth band and string courses, proud.
    kf.box(-hu - 0.15, hu + 0.15, -hv - 0.15, hv + 0.15, -3, 0.6, limeDk);
    if (!site) for (const y of [5.4, 10.2, 14.8]) kf.box(-hu - 0.1, hu + 0.1, -hv - 0.1, hv + 0.1, y, y + 0.3, limeLt);
    // Windows: mullioned, three storeys over the semi-basement; panes proud.
    const storeys = site ? [1.3] : [1.3, 6.4, 11.2, 15.6];
    for (const y of storeys) {
      const h = y > 15 ? 2.2 : 3.0;
      for (const u of [-5.2, 0, 5.2]) {
        kf.box(u - 0.9, u + 0.9, -hv - 0.12, -hv + 0.05, y, y + h, glass);
        kf.box(u - 0.9, u + 0.9, hv - 0.05, hv + 0.12, y, y + h, glass);
      }
      for (const v of [-3, 3]) {
        kf.box(-hu - 0.12, -hu + 0.05, v - 0.9, v + 0.9, y, y + h, glass);
        kf.box(hu - 0.05, hu + 0.12, v - 0.9, v + 0.9, y, y + h, glass);
      }
    }
    // The door on the forecourt (south-west) side.
    if (!site) kf.box(-hu - 0.15, -hu + 0.05, -1.1, 1.1, 0, 3.4, door);
    // Turrets at the angles; the larger stair tower at the north corner.
    const T4 = K.turret;
    const corners: Array<[number, number, boolean]> = [[hu, -hv, true], [hu, hv, false], [-hu, hv, false], [-hu, -hv, false]];
    for (const [cu, cv, stair] of corners) {
      const s = stair ? 6 : T4;
      const ou = cu + Math.sign(cu) * (s / 2 - 1.6), ov = cv + Math.sign(cv) * (s / 2 - 1.6);
      const th = site ? 11 : stair ? 24 : 21.5;
      kf.box(ou - s / 2, ou + s / 2, ov - s / 2, ov + s / 2, -3, th, wallMat);
      if (!site) {
        kf.box(ou - s / 2 - 0.2, ou + s / 2 + 0.2, ov - s / 2 - 0.2, ov + s / 2 + 0.2, th, th + 0.35, limeLt);
        crenel(kf.box, ou - s / 2 - 0.2, ou + s / 2 + 0.2, ov - s / 2 - 0.2, ov - s / 2 + 0.3, th + 0.35, lime);
        crenel(kf.box, ou - s / 2 - 0.2, ou + s / 2 + 0.2, ov + s / 2 - 0.3, ov + s / 2 + 0.2, th + 0.35, lime);
        kf.geo(pyramidGeo(s * 0.86, stair ? 4.2 : 3.2), tile, new THREE.Matrix4().makeTranslation(ou, th + 0.35, ov));
        // Small windows on the turrets, a whisker proud.
        for (const y of [6.4, 11.2, 15.6]) {
          kf.box(ou - 0.5, ou + 0.5, ov + Math.sign(cv) * (s / 2) - 0.05, ov + Math.sign(cv) * (s / 2 + 0.1), y + 0.4, y + 2.2, glass);
          kf.box(ou + Math.sign(cu) * (s / 2) - 0.05, ou + Math.sign(cu) * (s / 2 + 0.1), ov - 0.5, ov + 0.5, y + 0.4, y + 2.2, glass);
        }
      }
    }
    if (!site) {
      // Embattled parapet round the core, and the low roof behind it.
      kf.box(-hu - 0.25, hu + 0.25, -hv - 0.25, hv + 0.25, top, top + 0.4, limeLt);
      crenel(kf.box, -hu - 0.25, hu + 0.25, -hv - 0.25, -hv + 0.3, top + 0.4, lime);
      crenel(kf.box, -hu - 0.25, hu + 0.25, hv - 0.3, hv + 0.25, top + 0.4, lime);
      crenel(kf.box, -hu - 0.25, -hu + 0.3, -hv + 0.3, hv - 0.3, top + 0.4, lime, true);
      crenel(kf.box, hu - 0.3, hu + 0.25, -hv + 0.3, hv - 0.3, top + 0.4, lime, true);
      kf.geo(gableGeo(-hu + 0.6, hu - 0.6, -hv + 0.6, hv - 0.6, top, 2.2), tile);
      // The lantern on the roof, over the middle.
      cyl(K.e, K.n, 1.9, 2.1, top + 1.2, 3.2, limeLt, 8);
      cyl(K.e, K.n, 0.3, 2.3, top + 4.4, 1.8, lead, 8);
    } else {
      // Building in 1612: scaffold poles round the rising walls.
      for (let i = 0; i < 12; i++) {
        const side = i % 4, t = (Math.floor(i / 4) + 0.5) / 3;
        const [u, v] = side === 0 ? [-hu - 2.2 + t * 0, -hv + t * 2 * hv] : side === 1 ? [hu + 2.2, -hv + t * 2 * hv] : side === 2 ? [-hu + t * 2 * hu, -hv - 2.2] : [-hu + t * 2 * hu, hv + 2.2];
        kf.box(u - 0.12, u + 0.12, v - 0.12, v + 0.12, 0, 13.5, scaffold);
      }
      for (const y of [4, 8, 12]) {
        kf.box(-hu - 2.3, -hu - 2.1, -hv - 2.3, hv + 2.3, y, y + 0.2, scaffold);
        kf.box(hu + 2.1, hu + 2.3, -hv - 2.3, hv + 2.3, y, y + 0.2, scaffold);
        kf.box(-hu - 2.3, hu + 2.3, -hv - 2.3, -hv - 2.1, y, y + 0.2, scaffold);
        kf.box(-hu - 2.3, hu + 2.3, hv + 2.1, hv + 2.3, y, y + 0.2, scaffold);
      }
      // Stone stacked ready, and the old keep's stump being cleared.
      for (let i = 0; i < 6; i++) kf.box(fcU0 + 3 + i * 2.2, fcU0 + 4.6 + i * 2.2, -8, -6.2, 0, 1.1, limeLt);
      kf.box(-hu - 15, -hu - 6, -6, 4, -0.3, 1.4, rubble);
    }

    // The forecourt: walls on the medieval foundations, corner pavilions, a gate.
    if (!site) {
      const fw = P >= 10 ? limeOld : limeDk;
      const fh = 4.2;
      const uIn = -hu - T4 * 0.55; // the keep's turret line
      const vHalf = hv + 4.5;
      fc.box(fcU0, uIn, -vHalf - 0.4, -vHalf + 0.4, -1, fh, fw);
      fc.box(fcU0, uIn, vHalf - 0.4, vHalf + 0.4, -1, fh, fw);
      fc.box(fcU0 - 0.4, fcU0 + 0.4, -vHalf, -1.8, -1, fh, fw);
      fc.box(fcU0 - 0.4, fcU0 + 0.4, 1.8, vHalf, -1, fh, fw);
      // Gate piers with balls.
      for (const v of [-2, 2]) {
        fc.box(fcU0 - 0.6, fcU0 + 0.6, v - 0.6, v + 0.6, -1, 5.2, limeLt);
        fc.geo(new THREE.SphereGeometry(0.55, 10, 8), limeLt, new THREE.Matrix4().makeTranslation(fcU0, 5.75, v));
      }
      // Corner pavilions on the outer angles.
      for (const v of [-vHalf, vHalf]) {
        fc.box(fcU0 - 1.5, fcU0 + 1.5, v - 1.5, v + 1.5, -1, 6, fw);
        fc.geo(pyramidGeo(3.2, 2.2), tile, new THREE.Matrix4().makeTranslation(fcU0, 6, v));
      }
      paint([fc.pt(fcU0 + 0.4, -vHalf + 0.4), fc.pt(uIn, -vHalf + 0.4), fc.pt(uIn, vHalf - 0.4), fc.pt(fcU0 + 0.4, vHalf - 0.4)], 0, gravel, 0.12);
    }
  }

  // ============================ THE VENUS FOUNTAIN (7+) ============================
  if (P >= 7) {
    const F = BOLSOVER_PLAN.fountain;
    cyl(F.e, F.n, 3.6, 3.7, 0, 0.9, limeDk, 8);
    cyl(F.e, F.n, 3.2, 3.2, 0.2, 0.75, P === 8 || P === 10 ? earth : water, 8);
    cyl(F.e, F.n, 1.0, 1.3, 0.2, 2.6, lime, 8);
    cyl(F.e, F.n, 0.45, 0.6, 2.8, 2.0, bronze, 8); // the statue (a representation)
  }

  // ============================ THE TERRACE RANGE (7+) ============================
  // Two parallel ranges of rooms along the scarp: west (the long gallery side,
  // about 8 m) and east (court side, about 9 m), cross walls between.
  if (P >= 7) {
    const tf = frame(T.e, T.n, T.bearing); // u south-south-east along it, v... toward the WEST
    // v runs to bearing 251 (west) from the north-west corner; the court is at
    // negative v. Lay the range from v = 0 (west face) to v = -W (court face).
    const L = T.length, W = T.width;
    const roofless = P === 8 || P >= 10;
    const mat = P >= 10 ? limeOld : P === 8 ? limeDk : lime;
    const matDk = P >= 10 ? limeOldDk : limeDk;
    const wTop = 10; // court side, to the battlements' foot
    const midV = -8.3; // the spine wall between the two ranges
    const t = 0.9;
    /** A long wall with window openings (two storeys), from u0 to u1 at v. */
    const longWall = (v: number, y0: number) => {
      const bay = 4.2;
      const n = Math.floor(L / bay);
      tf.box(0, L, v - t / 2, v + t / 2, y0, 1.2, mat); // below the ground-floor sills
      for (const [s, h] of [[1.2, 3.2], [5.6, 3.0]] as const) {
        tf.box(0, L, v - t / 2, v + t / 2, s + h, s === 1.2 ? 5.6 : wTop, mat); // between storeys / to the top
        for (let i = 0; i <= n; i++) {
          const u = (i * L) / n;
          tf.box(u - (i === 0 ? 0 : 1.3), u + (i === n ? 0 : 1.3), v - t / 2, v + t / 2, s, s + h, mat);
        }
        if (!roofless) {
          for (let i = 0; i < n; i++) {
            const u = ((i + 0.5) * L) / n;
            tf.box(u - 0.85, u + 0.85, v - 0.08, v + 0.08, s, s + h, glass);
          }
        }
      }
      // Battlements; slighted in 1644, they lose some.
      crenel(tf.box, 0, L, v - t / 2 - 0.1, v + t / 2 + 0.1, wTop, mat, false, P === 8 ? 0.35 : P >= 10 ? 0.2 : 0);
    };
    longWall(0, -4); // the west face, down the scarp
    longWall(-W, -1); // the court face
    tf.box(0, L, midV - 0.45, midV + 0.45, -1, wTop - 0.8, matDk); // the spine wall
    // End walls and cross walls (rooms of about 8-12 m).
    const cross = [0, 9, 18, 30, 42, 52, 62, 74, 86, L];
    cross.forEach((u, i) => {
      const end = i === 0 || i === cross.length - 1;
      const h = end ? wTop : wTop - 1 - (roofless ? rnd(i, 11) * 3 : 0);
      tf.box(u - 0.45, u + 0.45, -W, 0, end ? -4 : -1, h, end ? mat : matDk);
    });
    if (!roofless) {
      // Lead roofs, low, behind the battlements: one over each range.
      tf.geo(gableGeo(0.3, L - 0.3, midV + 0.2, -0.3, wTop - 0.6, 1.6), lead);
      tf.geo(gableGeo(0.3, L - 0.3, -W + 0.3, midV - 0.2, wTop - 0.6, 1.6), lead);
      // Chimney stacks.
      for (const u of [9, 30, 52, 74]) tf.box(u - 0.8, u + 0.8, midV - 0.8, midV + 0.8, wTop - 1, wTop + 3.5, limeDk);
    } else {
      // The roofless shell's floors are grass and gravel.
      paint([tf.pt(0.5, -0.5), tf.pt(L - 0.5, -0.5), tf.pt(L - 0.5, midV + 0.5), tf.pt(0.5, midV + 0.5)], -0.9, gravel, 0.1);
      paint([tf.pt(0.5, midV - 0.5), tf.pt(L - 0.5, midV - 0.5), tf.pt(L - 0.5, -W + 0.5), tf.pt(0.5, -W + 0.5)], -0.9, lawnDk, 0.1);
      if (P === 8) {
        // Slighted, not blown up: fallen stone close under the walls.
        for (let i = 0; i < 14; i++) {
          const u = rnd(i, 12) * (L - 4) + 2, v = -W - 1.2 - rnd(i, 13) * 2.5;
          tf.box(u, u + 1.2 + rnd(i, 14), v, v + 1, -0.3, 0.5, limeDk);
        }
      }
    }
    // The terrace walk below the west face (on the scarp).
    tf.box(0, L, 0.5, 7.5, -4.6, -4, gravel);
    tf.box(0, L, 7.5, 8.2, -5, -3.2, matDk); // its outer wall
  }

  // ============================ THE RIDING HOUSE RANGE (9+) ============================
  // Built in the 1660s along the south-east of the Great Court; roofed today.
  if (P >= 9) {
    const rf = frame(0, 0, R.bearing); // u along bearing 48, v toward bearing 138 (south-east)
    const v0 = R.n0, v1 = R.n1, u0 = R.a0, u1 = R.a1;
    const eav = 8.5;
    const mat = P >= 10 ? limeDk : lime;
    rf.box(u0, u1, v0, v1, -1, eav, mat);
    rf.box(u0 - 0.15, u1 + 0.15, v0 - 0.15, v1 + 0.15, -1, 0.5, limeDk); // plinth
    rf.box(u0 - 0.2, u1 + 0.2, v0 - 0.2, v1 + 0.2, eav, eav + 0.35, limeLt); // eaves course
    rf.geo(gableGeo(u0 - 0.3, u1 + 0.3, v0 - 0.4, v1 + 0.4, eav + 0.35, 5.2), tile);
    // Gable ends, coped.
    for (const u of [u0, u1]) rf.box(u - 0.35, u + 0.35, v0 - 0.3, v1 + 0.3, eav, eav + 1.2, limeDk);
    // Dormers along the court (north-west) side, as the photo's saw-tooth shadow shows.
    for (let u = u0 + 4; u < u1 - 3; u += 4.5) {
      rf.box(u - 1.1, u + 1.1, v0 - 0.1, v0 + 1.8, eav, eav + 2.4, mat);
      rf.box(u - 0.6, u + 0.6, v0 - 0.2, v0 - 0.05, eav + 0.4, eav + 1.9, glass);
      rf.geo(gableGeo(-1.3, 1.3, -1.2, 1.2, 0, 1.3), tile, new THREE.Matrix4().makeRotationY(Math.PI / 2).premultiply(new THREE.Matrix4().makeTranslation(u, eav + 2.4, v0 + 0.9)));
    }
    // Tall windows on the court side, panes proud.
    for (let u = u0 + 6; u < u1 - 4; u += 9) {
      rf.box(u - 1.1, u + 1.1, v0 - 0.12, v0 + 0.05, 2.2, 6.8, glass);
      rf.box(u - 1.1, u + 1.1, v1 - 0.05, v1 + 0.12, 2.2, 6.8, glass);
    }
    // The great doorway into the riding house, facing the court (a representation).
    const ud = u0 + 18;
    rf.box(ud - 2.2, ud + 2.2, v0 - 0.12, v0 + 0.05, 0, 5.2, door);
    rf.box(ud - 3.4, ud + 3.4, v0 - 0.7, v0, 0, 7.2, limeLt);
    rf.box(ud - 2.2, ud + 2.2, v0 - 0.85, v0 - 0.6, 0, 5.2, door);
    // A wall linking it to the Terrace Range's south end.
    seg([-29.6, -37.2], rf.pt(u0, (v0 + v1) / 2), 1, -1, 4, limeDk);
  }

  // ============================ FLUSH ============================
  for (const [mat, b] of bins) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
    g.setIndex(b.idx);
    const mesh = new THREE.Mesh(g, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
  UNIT.dispose();
  void stoneMat; // kept so every site model has one signature
}
