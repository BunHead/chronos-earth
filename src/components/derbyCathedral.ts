import * as THREE from 'three';
import { Kit, rnd, type Finish } from './wonderKit';

/**
 * Derby Cathedral — the Cathedral Church of All Saints, Derby — through its
 * history. A REPRESENTATION, in true metres.
 *
 * WHY ITS OWN MODEL. There was no pin and no 3D for it. The place is a tall
 * Perpendicular tower of about 1510-32 with a plain classical church by James
 * Gibbs (1723-25) behind it, lengthened east in 1967-72. No generic church
 * box shows a Gothic tower on a Georgian body.
 *
 * SOURCES (read 07 Dec 2026).
 *  - Wikipedia, "Derby Cathedral": founded about 943 as a royal collegiate
 *    church, "of which building no trace survives"; a new church in the 14th
 *    century, "which surviving drawings show was about the same size as the
 *    present building"; "In 1510–1532, the surviving 212 ft (65 m) tower was
 *    built in the Perpendicular Gothic style"; "twelve large sculpted grotesque
 *    animal figures, three per face" on top; the tower is of Ashover Grit; the
 *    church "in a ruinous state in 1700"; in February 1723 the vicar, Dr
 *    Michael Hutchinson, had it pulled down overnight; rebuilt to James Gibbs's
 *    design, the first sermon 25 November 1725; a cathedral from 1 July 1927;
 *    "a retroquire designed by Sebastian Comper, constructed between 1967 and
 *    1972" (Pevsner 1986); the clock has "two dials, one facing West along
 *    St Mary's Gate, and one facing South down Irongate", stone, 8 ft across.
 *    Wikidata Q2310409 (Historic England list entry 1228277, Grade I).
 *  - Wikipedia, "Listed buildings in Derby (Arboretum Ward)" (Hartwell,
 *    Pevsner and Williamson 2016; HE 1228277): dated 1520-32 there; "a nave,
 *    north and south aisles, a chancel with chapels and an apse, and a west
 *    tower. The tower is Perpendicular in style and has three stages decorated
 *    with friezes and canopies. There are buttresses, a four-light west window,
 *    clock faces, and four-light bell-openings, above which is an embattled
 *    parapet with tall crocketed pinnacles. Along the body of the church are
 *    tall semicircular-headed windows, those on the aisles with Gibbs
 *    surrounds. Between the windows are paired Tuscan pilasters, and the top is
 *    balustraded."
 *  - The Derbyshire Historic Environment Record (MDR4512), AS QUOTED IN WEB
 *    SEARCH RESULTS (the site itself could not be reached): "5 semi-circular
 *    headed windows at each side with characteristic Gibbs rustication and
 *    with coupled pilasters between balustraded parapet"; "an arcaded hall
 *    church" (one roof over nave and aisles); Gibbs's church "extended as far
 *    as the present position of the high altar, with a large three-light
 *    Venetian east window"; the old church had "a nave and chancel, a shorter
 *    north aisle and a longer south aisle, which included St Katharine's Quire
 *    and incorporated a south porch".
 *  - PLAN AND PLACE: Esri World Topo Map (z19) draws the footprint: the body
 *    52 m by 26.4 m, its long axis on bearing 82.8 (turned 7.2 degrees north of
 *    east); the tower 10.1 m across and 9.6 m deep at the west end, on the
 *    axis; a shallow three-sided bay 2.6 m deep in the middle of the east end.
 *    Esri World Imagery (z19) shows one pitched roof over the Gibbs body
 *    ending about 39 m east of the tower, and a lower flat-roofed east part
 *    (the 1967-72 retrochoir) beyond it. The photo leans tall things south
 *    (the tower top lies about 10 m south of its feet), so the model stands on
 *    the map's feet, not the photo's roofs. The Wikidata point 52.9248,
 *    -1.4773 lies inside the body, 5 m south of its middle line.
 *  - Photographs in the Wikipedia article (from Irongate, from the east, the
 *    tower's south side): one tall bell opening a side, a panelled middle
 *    stage, the clock low in it, corner buttresses rising into the four tall
 *    corner pinnacles, a smaller pinnacle in the middle of each side; the east
 *    end pale ashlar with a canted bay, tall round-headed windows and a
 *    balustrade.
 *  - Ground: AWS Terrarium heights fall about 2.5 m from the tower (52.7 m) to
 *    the east end (50.2 m), toward Full Street and the river.
 *
 * NOT SOURCED, so hedged (say so wherever this is shown):
 *  - How the 212 ft splits between the stages and the pinnacles: read off one
 *    photograph, good to a couple of metres. The tower's width comes from the
 *    map (no figure is published).
 *  - Wall and roof heights of the Gibbs body and the retrochoir, and the
 *    retrochoir's windows: judged from the photographs.
 *  - The medieval church's look (only its plan in words, and "about the same
 *    size" as now): drawn as a nave with a clerestory, lean-to aisles, a lower
 *    chancel and a south porch. Its earlier tower, pulled down for the new
 *    one, is not drawn: where it stood is not known.
 *  - When the clock dials went up (a clock is recorded from 1738): shown from
 *    the 1967 stage on.
 *
 * FRAME. Metres. The church is built in its OWN axes (x toward the east end,
 * z toward its south side, y up, origin at the Wikidata pin) and that group is
 * turned 7.2 degrees, so it stands on its real bearing; the fit's facing is 0.
 * y = 0 is the ground at the east end, the lowest; the church floor is FL.
 *
 * THROUGH TIME (buildFrac, the phase bar and the globe's dated stages):
 *  1  < 0.2   1510: the medieval church; the new tower going up
 *  2  < 0.4   c. 1532: the tower finished
 *  3  < 0.6   1723: the old church pulled down; Gibbs's walls rising
 *  4  < 0.8   1725: Gibbs's church (a cathedral from 1927, unchanged outside)
 *  5  < 0.9   1967: the retrochoir going up
 *  6  >= 0.9  1972 to today
 */

/** The real figures the model is built to (sources above). */
export const DERBY = {
  /** Top of the tower's pinnacles above its foot: 212 ft. */
  towerTipM: 64.6,
  /** Compass bearing of the church's long axis, west to east (Esri's map). */
  axisBearingDeg: 82.8,
  /** Gibbs's body, west wall to its 1725 east wall (where the high altar is). */
  gibbsLengthM: 38.9,
  /** The body's width outside (Esri's map). */
  bodyWidthM: 26.4,
  /** Round-headed windows along each side of Gibbs's body. */
  gibbsBays: 5,
} as const;

/** The church's own frame (metres, origin at the pin). */
export const PLAN = {
  /** Middle line of the church (z). */
  Z0: -5.3,
  /** North and south walls of the body. */
  ZN: -18.3, ZS: 8.1,
  /** West wall of the body; Gibbs's east wall (1725); the retrochoir's east wall. */
  XW: -26.1, XG: 12.8, XR: 25.6,
  /** The apex face of the east bay. */
  XA: 28.2,
  /** The tower: middle, half the core, and how far its buttresses stand out. */
  TX: -30.9, TH: 4.3, TB: 0.5,
  /** Floor level above y = 0 (the ground at the east end). */
  FL: 1.2,
} as const;

/** An invisible pad: the same fit box in every stage (church frame, metres). */
export const DERBY_PAD = { x0: -38, x1: 30.5, z0: -20.5, z1: 10.5 } as const;

/** The stage (1-6) for a build fraction. */
export function derbyStage(buildFrac: number | undefined): number {
  const f = buildFrac ?? 1;
  return f < 0.2 ? 1 : f < 0.4 ? 2 : f < 0.6 ? 3 : f < 0.8 ? 4 : f < 0.9 ? 5 : 6;
}

/** The world box of the pad, turned onto the real bearing: the fit's width. */
export function derbyFitWidthM(): number {
  const a = ((90 - DERBY.axisBearingDeg) * Math.PI) / 180;
  const w = DERBY_PAD.x1 - DERBY_PAD.x0, d = DERBY_PAD.z1 - DERBY_PAD.z0;
  return Math.max(w * Math.cos(a) + d * Math.sin(a), w * Math.sin(a) + d * Math.cos(a));
}

/** A face of a wall: a point on it and its turn (outward normal = (sin ry, cos ry)). */
interface Face { px: number; pz: number; ry: number }

export function buildDerbyCathedral(group: THREE.Group, buildFrac: number | undefined): void {
  const U = 0.1; // metres → model units
  const P = derbyStage(buildFrac);
  const { Z0, ZN, ZS, XW, XG, XR, XA, TX, TH, TB, FL } = PLAN;

  const root = new THREE.Group();
  root.scale.setScalar(U);
  group.add(root);
  /** The church in its own axes, turned onto its real bearing (+x to bearing 82.8). */
  const ch = new THREE.Group();
  ch.rotation.y = ((90 - DERBY.axisBearingDeg) * Math.PI) / 180;
  root.add(ch);

  // One fit box in every stage: an invisible, viewer-only pad (MODELLER-CRAFT).
  {
    const { x0, x1, z0, z1 } = DERBY_PAD;
    const pad = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.1, z1 - z0), new THREE.MeshBasicMaterial());
    pad.position.set((x0 + x1) / 2, -0.05, (z0 + z1) / 2);
    pad.visible = false;
    pad.userData.viewerOnly = true;
    ch.add(pad);
  }

  const K = new Kit();
  // ============================ COLOURS ============================
  const GRIT = '#a2927a';     // the tower: Ashover Grit, weathered
  const GRIT_LT = '#b5a58b';  // its dressings
  const GRIT_DK = '#8a7b66';  // its buttresses
  const ASHLAR = '#d2c3a2';   // Gibbs's body
  const ASHLAR_LT = '#e0d4b8';// pilasters, surrounds, balustrade
  const RETRO = '#d9ccad';    // the 1960s east end
  const MEDIEVAL = '#a49479'; // the old church
  const PLINTH = '#8f826d';
  const ROOF = '#6e7277';     // the pitched roof (lead or slate: not recorded)
  const LEAD = '#8d959a';     // the old church's low roofs, the flat east roof
  const GLASS = '#2a313b';
  const DOOR = '#2a2420';
  const TIMBER = '#8a6a42', PLANK = '#a5855a', EARTH = '#7d6a52';
  const GILT = '#cfa83d';

  // ============================ HELPERS ============================
  /** A box between x0..x1, y0..y1, z0..z1 in the church's axes. */
  const B = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, col: string, fin: Finish = 'matte') =>
    K.box(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, col, fin);
  /** Coursed masonry between x0..x1, y0..y1, z0..z1. */
  const M = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, col: string, course = 0.9, seed = 0) =>
    K.masonry(Math.abs(x1 - x0), Math.abs(z1 - z0), (x0 + x1) / 2, (z0 + z1) / 2, y0, y1, col, course, 'matte', seed);
  /** A point a metres along face F (rightward seen from outside is -a... any fixed sense) and `out` metres proud. */
  const onFace = (F: Face, a: number, out: number): [number, number] =>
    [F.px + Math.cos(F.ry) * a + Math.sin(F.ry) * out, F.pz - Math.sin(F.ry) * a + Math.cos(F.ry) * out];
  /** A block on face F: `w` along the wall, `h` high from y0, `d` deep, centred `out` proud. */
  const fbox = (F: Face, a: number, y0: number, w: number, h: number, d: number, out: number, col: string, fin: Finish = 'matte') => {
    const [x, z] = onFace(F, a, out);
    K.box(w, h, d, x, y0 + h / 2, z, col, fin, F.ry);
  };
  const shapes = new Map<string, THREE.ShapeGeometry>();
  /** An opening's outline (in its own plane, foot at y = 0): pointed (Gothic) or round-headed. */
  const opening = (w: number, h: number, kind: 'pointed' | 'round'): THREE.ShapeGeometry => {
    const key = `${kind}/${w}/${h}`;
    let g = shapes.get(key);
    if (!g) {
      const sh = new THREE.Shape();
      if (kind === 'round') {
        const spring = h - w / 2;
        sh.moveTo(-w / 2, 0);
        sh.lineTo(w / 2, 0);
        sh.lineTo(w / 2, spring);
        sh.absarc(0, spring, w / 2, 0, Math.PI, false);
        sh.lineTo(-w / 2, 0);
      } else {
        const spring = h - w * 0.75;
        sh.moveTo(-w / 2, 0);
        sh.lineTo(w / 2, 0);
        sh.lineTo(w / 2, spring);
        sh.quadraticCurveTo(w / 2, spring + w * 0.5, 0, h);
        sh.quadraticCurveTo(-w / 2, spring + w * 0.5, -w / 2, spring);
        sh.lineTo(-w / 2, 0);
      }
      g = new THREE.ShapeGeometry(sh, 8);
      shapes.set(key, g);
    }
    return g;
  };
  /** A window (or door) on face F: glass a whisker proud, stone mullions for `lights` > 1. */
  const windowOn = (F: Face, a: number, y0: number, w: number, h: number, kind: 'pointed' | 'round', lights = 1,
    col = GLASS, mullion = GRIT_LT, transomAt = 0) => {
    const [x, z] = onFace(F, a, 0.06);
    K.put(opening(w, h, kind), col, col === GLASS ? 'marble' : 'matte', x, y0, z, 0, F.ry);
    const spring = kind === 'round' ? h - w / 2 : h - w * 0.75;
    for (let i = 1; i < lights; i++) {
      const off = -w / 2 + (w * i) / lights;
      fbox(F, a + off, y0, 0.16, spring + (kind === 'pointed' ? w * 0.3 : w * 0.25), 0.1, 0.1, mullion);
    }
    if (transomAt > 0) fbox(F, a, y0 + transomAt, w, 0.14, 0.1, 0.1, mullion);
  };
  /** Builders' scaffolding along a wall line, h high (poles and two plank decks). */
  const scaffold = (x0: number, z0: number, x1: number, z1: number, h: number, yb = 0) => {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(len / 2.6));
    const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      K.box(0.18, h + 1 - yb, 0.18, x0 + (x1 - x0) * t, (yb + h + 1) / 2, z0 + (z1 - z0) * t, TIMBER);
    }
    for (const lv of [0.45, 0.9]) {
      const y = yb + (h - yb) * lv;
      K.box(alongX ? len : 1.3, 0.12, alongX ? 1.3 : len, (x0 + x1) / 2, y, (z0 + z1) / 2, PLANK);
    }
  };
  /** A gabled roof: ridge along x, eaves at y, `rise` high, over z0..z1. */
  const gableX = (x0: number, x1: number, z0: number, z1: number, y: number, rise: number, col: string, ends = false, endCol = col) => {
    const wid = Math.abs(z1 - z0), len = Math.abs(x1 - x0);
    const sh = new THREE.Shape();
    sh.moveTo(-wid / 2, 0); sh.lineTo(wid / 2, 0); sh.lineTo(0, rise); sh.lineTo(-wid / 2, 0);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false });
    geo.translate(0, 0, -len / 2);
    K.put(geo, col, 'matte', (x0 + x1) / 2, y, (z0 + z1) / 2, 0, Math.PI / 2, 0, 1, 1, ends ? (len - 0.2) / len : 1);
    if (ends) {
      // Stone gable walls, a whisker larger than the roof so they stand proud.
      const g2 = new THREE.ExtrudeGeometry(
        (() => { const s = new THREE.Shape(); s.moveTo(-wid / 2 - 0.1, 0); s.lineTo(wid / 2 + 0.1, 0); s.lineTo(0, rise + 0.15); s.lineTo(-wid / 2 - 0.1, 0); return s; })(),
        { depth: 0.5, bevelEnabled: false });
      g2.translate(0, 0, -0.25);
      for (const x of [x0 + 0.3, x1 - 0.3]) K.put(g2, endCol, 'matte', x, y, (z0 + z1) / 2, 0, Math.PI / 2);
    }
  };
  /** A lean-to roof over an aisle: low at zOut, high at zIn. */
  const leanTo = (x0: number, x1: number, zOut: number, zIn: number, yOut: number, yIn: number, col: string) => {
    const run = Math.abs(zIn - zOut), rise = yIn - yOut;
    const ang = Math.atan2(rise, run) * (zIn > zOut ? -1 : 1);
    K.put(new THREE.BoxGeometry(Math.abs(x1 - x0), 0.25, Math.hypot(run, rise)), col, 'matte',
      (x0 + x1) / 2, (yOut + yIn) / 2, (zOut + zIn) / 2, ang, 0, 0);
  };
  /** A crocketed pinnacle: a square shaft and a tall point with little crockets up its edges. */
  const pinnacle = (x: number, z: number, y0: number, tip: number, r: number, col: string) => {
    const shaftH = (tip - y0) * 0.22;
    K.shaft(r, r, y0, y0 + shaftH, 4, x, z, col, 0, 'matte', 0, Math.PI / 4);
    K.shaft(r * 1.15, r * 1.15, y0 + shaftH, y0 + shaftH + 0.3, 4, x, z, col, 0, 'matte', 0, Math.PI / 4);
    const pt0 = y0 + shaftH + 0.3;
    K.shaft(r * 0.95, 0.03, pt0, tip, 8, x, z, col, 0, 'matte', 0);
    const n = Math.max(2, Math.floor((tip - pt0) / 1.4));
    for (let i = 1; i < n; i++) {
      const t = i / n, y = pt0 + (tip - pt0) * t, rr = r * 0.95 * (1 - t) + 0.16;
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2 + (i % 2) * (Math.PI / 4);
        K.box(0.22, 0.28, 0.22, x + Math.cos(a) * rr, y, z + Math.sin(a) * rr, col);
      }
    }
  };

  // ============================ THE TOWER (c. 1510-32) ============================
  const T = {
    stage1: FL + 17.5,   // lower stage top (string course)
    stage2: FL + 39,     // middle stage top
    belfry: FL + 50.5,   // bell stage top
    parapet: FL + 53.4,  // battlements' top
    tip: FL + DERBY.towerTipM,
    midTip: FL + 59.5,   // the smaller middle pinnacles (judged)
  };
  const towerFaces: Record<'W' | 'S' | 'N' | 'E', Face> = {
    W: { px: TX - TH, pz: Z0, ry: -Math.PI / 2 },
    S: { px: TX, pz: Z0 + TH, ry: 0 },
    N: { px: TX, pz: Z0 - TH, ry: Math.PI },
    E: { px: TX + TH, pz: Z0, ry: Math.PI / 2 },
  };
  const buildTower = (top: number) => {
    const done = top >= T.parapet;
    const wallTop = done ? T.belfry : top;
    // The core, coursed, from the ground (y 0: its foot is hidden by the real ground).
    M(TX - TH, TX + TH, 0, wallTop, Z0 - TH, Z0 + TH, GRIT, 0.8, 1);
    // Angle buttresses: two at each corner, standing out TB, stepping in near the top.
    for (const sx of [-1, 1] as const) for (const sz of [-1, 1] as const) {
      const cx = TX + sx * TH, cz = Z0 + sz * TH;
      const bTop = done ? T.parapet - 0.6 : top;
      // One standing out along x, one along z, flush with the corner.
      B(cx - (sx < 0 ? TB : 0), cx + (sx > 0 ? TB : 0), 0, Math.min(bTop, T.stage2), cz - sz * 1.2, cz, GRIT_DK);
      B(cx - sx * 1.2, cx, 0, Math.min(bTop, T.stage2), cz - (sz < 0 ? TB : 0), cz + (sz > 0 ? TB : 0), GRIT_DK);
      if (bTop > T.stage2) {
        const s = TB * 0.55;
        B(cx - (sx < 0 ? s : 0), cx + (sx > 0 ? s : 0), T.stage2, bTop, cz - sz * 1.0, cz, GRIT_DK);
        B(cx - sx * 1.0, cx, T.stage2, bTop, cz - (sz < 0 ? s : 0), cz + (sz > 0 ? s : 0), GRIT_DK);
      }
    }
    // String courses (friezes), proud of the walls.
    for (const y of [FL + 0.9, T.stage1, T.stage2, T.belfry]) {
      if (y > wallTop) continue;
      B(TX - TH - 0.18, TX + TH + 0.18, y - 0.25, y + 0.35, Z0 - TH - 0.18, Z0 + TH + 0.18, GRIT_LT);
    }
    // The west door and the four-light west window.
    windowOn(towerFaces.W, 0, FL, 2.4, 5.2, 'pointed', 1, DOOR);
    // The doorway's moulded surround: jambs and a square hood over the arch.
    for (const s of [-1, 1]) fbox(towerFaces.W, s * 1.55, FL, 0.6, 5.6, 0.3, 0.15, GRIT_LT);
    fbox(towerFaces.W, 0, FL + 5.6, 3.7, 0.6, 0.3, 0.15, GRIT_LT);
    if (wallTop > FL + 16) windowOn(towerFaces.W, 0, FL + 7.4, 4.2, 8.6, 'pointed', 4, GLASS, GRIT_LT, 4.6);
    // The middle stage: blind panelling and canopied niches, drawn as raised ribs.
    if (wallTop > FL + 27) {
      for (const f of ['W', 'S', 'N', 'E'] as const) {
        const F = towerFaces[f];
        const yTop = Math.min(wallTop, T.stage2) - 0.4;
        for (let i = -3; i <= 3; i++) fbox(F, i * 1.05, FL + 25.5, 0.14, yTop - FL - 25.5, 0.1, 0.05, GRIT_LT);
        if (yTop > FL + 26) fbox(F, 0, FL + 25.3, 2 * TH - 0.6, 0.3, 0.12, 0.06, GRIT_LT);
        if (yTop > FL + 33) for (const a of [-2.2, 2.2]) {
          // A niche under a canopy (empty now; statues are not recorded).
          windowOn(F, a, FL + 30, 1, 3.4, 'pointed', 1, '#5b5145');
          fbox(F, a, FL + 33.5, 1.4, 1.2, 0.35, 0.18, GRIT_LT);
        }
      }
    }
    if (!done) return;
    // The bell stage: one tall four-light bell opening a side, with a transom.
    for (const f of ['W', 'S', 'N', 'E'] as const) windowOn(towerFaces[f], 0, T.stage2 + 1.2, 4, 9.6, 'pointed', 4, GLASS, GRIT_LT, 4.8);
    // The embattled parapet: a solid band, then merlons a whisker proud.
    B(TX - TH - 0.05, TX + TH + 0.05, T.belfry, T.belfry + 1.6, Z0 - TH - 0.05, Z0 + TH + 0.05, GRIT_LT);
    for (const f of ['W', 'S', 'N', 'E'] as const) {
      for (let i = -3; i <= 3; i++) {
        if (Math.abs(i) === 3) continue; // the corners carry the pinnacles
        fbox(towerFaces[f], i * 1.12, T.belfry + 1.6, 0.7, T.parapet - T.belfry - 1.6, 0.45, -0.2, GRIT_LT);
      }
    }
    // Four tall crocketed corner pinnacles, on the buttresses, to 212 ft.
    for (const sx of [-1, 1] as const) for (const sz of [-1, 1] as const) {
      const px = TX + sx * (TH - 0.15), pz = Z0 + sz * (TH - 0.15);
      pinnacle(px, pz, T.parapet - 0.6, T.tip, 0.72, GRIT_LT);
    }
    // A smaller pinnacle in the middle of each side.
    for (const f of ['W', 'S', 'N', 'E'] as const) {
      const [px, pz] = onFace(towerFaces[f], 0, -0.25);
      pinnacle(px, pz, T.parapet, T.midTip, 0.42, GRIT_LT);
    }
  };

  // The clock: two stone dials, west and south, 8 ft across, gilded (shown from 1967).
  const clocks = () => {
    for (const f of ['W', 'S'] as const) {
      const F = towerFaces[f];
      const [x, z] = onFace(F, 0, 0.12);
      K.put(new THREE.CylinderGeometry(1.22, 1.22, 0.2, 28), '#cbbd9e', 'matte', x, FL + 22.6, z, Math.PI / 2, F.ry);
      const [x2, z2] = onFace(F, 0, 0.24);
      K.put(new THREE.TorusGeometry(1.12, 0.08, 6, 28), GILT, 'gold', x2, FL + 22.6, z2, 0, F.ry);
      K.put(new THREE.BoxGeometry(0.1, 0.8, 0.06), '#2b2622', 'matte', x2, FL + 22.95, z2, 0, F.ry);
      K.put(new THREE.BoxGeometry(0.55, 0.1, 0.06), '#2b2622', 'matte', x2, FL + 22.6, z2, 0, F.ry);
    }
  };

  // ============================ THE MEDIEVAL CHURCH (14th century) ============================
  const buildMedieval = () => {
    const HN = 4.2, AIS = 6.2, XC = -1.5; // half the nave; aisle width; where the chancel begins
    const zNa = Z0 - HN, zSa = Z0 + HN, zNo = zNa - AIS, zSo = zSa + AIS;
    const H_AISLE = FL + 6.8, H_NAVE = FL + 11.6, H_CHAN = FL + 9;
    // The nave with a clerestory over the aisles.
    M(XW, XC, 0, H_NAVE, zNa, zSa, MEDIEVAL, 0.8, 2);
    K.box(XC - XW - 0.4, 1.4, 2 * HN - 0.5, (XW + XC) / 2, H_NAVE + 0.1, Z0, LEAD); // a low lead roof
    for (const z of [zNa, zSa]) B(XW, XC, H_NAVE, H_NAVE + 0.9, z - 0.15, z + 0.15, MEDIEVAL); // parapets
    // The chancel, lower and narrower.
    M(XC - 0.2, XG, 0, H_CHAN, Z0 - 3.8, Z0 + 3.8, MEDIEVAL, 0.8, 3);
    gableX(XC, XG - 0.3, Z0 - 3.6, Z0 + 3.6, H_CHAN, 2.6, LEAD, true, MEDIEVAL);
    // The north aisle, shorter (to the chancel); the south aisle, longer (St Katharine's quire).
    M(XW, XC - 2, 0, H_AISLE, zNo, zNa, MEDIEVAL, 0.8, 4);
    leanTo(XW + 0.1, XC - 2, zNo + 0.3, zNa, H_AISLE + 0.1, H_AISLE + 1.6, LEAD);
    M(XW, XG - 1.5, 0, H_AISLE, zSa, zSo, MEDIEVAL, 0.8, 5);
    leanTo(XW + 0.1, XG - 1.5, zSo - 0.3, zSa, H_AISLE + 0.1, H_AISLE + 1.6, LEAD);
    // Windows (Perpendicular, judged): aisles, clerestory, chancel, east end.
    const nS: Face = { px: 0, pz: zSo, ry: 0 }, nN: Face = { px: 0, pz: zNo, ry: Math.PI };
    for (let i = 0; i < 5; i++) {
      const x = XW + 3 + i * 4.3;
      if (i !== 1) windowOn(nS, x, FL + 1.6, 2.4, 4.2, 'pointed', 3);
      windowOn(nN, -x, FL + 1.6, 2.4, 4.2, 'pointed', 3);
      windowOn({ px: 0, pz: zSa, ry: 0 }, x, H_AISLE + 1.9, 1.8, 2.2, 'pointed', 2);
      windowOn({ px: 0, pz: zNa, ry: Math.PI }, -x, H_AISLE + 1.9, 1.8, 2.2, 'pointed', 2);
    }
    for (const x of [XC + 3.5, XC + 8.5]) windowOn({ px: 0, pz: zSo, ry: 0 }, x, FL + 1.6, 2.4, 4.2, 'pointed', 3);
    for (const x of [XC + 3.5, XC + 8.5]) windowOn({ px: 0, pz: Z0 - 3.8, ry: Math.PI }, -x, FL + 2, 2.4, 4.8, 'pointed', 3);
    windowOn({ px: XG, pz: Z0, ry: Math.PI / 2 }, 0, FL + 2.2, 4.4, 6.2, 'pointed', 5);
    windowOn({ px: XG - 1.5, pz: (zSa + zSo) / 2, ry: Math.PI / 2 }, 0, FL + 1.6, 3, 4.4, 'pointed', 3);
    // Buttresses along the aisles.
    for (let i = 0; i <= 6; i++) {
      const x = XW + 0.8 + i * 4.3;
      B(x - 0.4, x + 0.4, 0, H_AISLE - 1, zSo, zSo + 0.9, MEDIEVAL);
      if (x < XC - 2) B(x - 0.4, x + 0.4, 0, H_AISLE - 1, zNo - 0.9, zNo, MEDIEVAL);
    }
    // The south porch, in the second bay from the west.
    const PX = XW + 7.3;
    M(PX - 2.6, PX + 2.6, 0, FL + 4.8, zSo, zSo + 4.2, MEDIEVAL, 0.8, 6);
    K.put(new THREE.ExtrudeGeometry((() => { const s = new THREE.Shape(); s.moveTo(-2.7, 0); s.lineTo(2.7, 0); s.lineTo(0, 2); s.lineTo(-2.7, 0); return s; })(),
      { depth: 4.4, bevelEnabled: false }).translate(0, 0, -2.2), LEAD, 'matte', PX, FL + 4.8, zSo + 2.1);
    windowOn({ px: PX, pz: zSo + 4.2, ry: 0 }, 0, FL, 2.2, 3.6, 'pointed', 1, DOOR);
    // Low battlements along the aisle walls (the photographs of the tower's type; judged).
    for (const [z0, z1, x1] of [[zSo - 0.3, zSo, XG - 1.5], [zNo, zNo + 0.3, XC - 2]] as const) B(XW, x1, H_AISLE, H_AISLE + 0.7, z0, z1, MEDIEVAL);
  };

  // ============================ GIBBS'S BODY (1723-25) ============================
  const GH = {
    plinth: FL + 0.7,
    pil: FL + 12,     // pilasters' capitals
    ent: FL + 13,     // the entablature's top
    bal: FL + 14.3,   // the balustrade's top
    rise: 4.6,        // the roof's rise (one roof over nave and aisles)
  };
  const XM = (XW + XG) / 2, BAY = (XG - XW) / DERBY.gibbsBays;
  /** Window spacing along the sides, and where the paired pilasters stand (between
   * the windows and just in from each corner). */
  const WIN = 7.5, HALF = (XG - XW) / 2;
  const PAIRS = [-(HALF - 1), -1.5 * WIN, -0.5 * WIN, 0.5 * WIN, 1.5 * WIN, HALF - 1];
  const gS: Face = { px: XM, pz: ZS, ry: 0 }, gN: Face = { px: XM, pz: ZN, ry: Math.PI };
  /** A round-headed window with a Gibbs surround (rusticated blocks and a keystone). */
  const gibbsWindow = (F: Face, a: number, y0: number, w: number, h: number, col: string) => {
    windowOn(F, a, y0, w, h, 'round', 1, GLASS, col);
    // Glazing bars (sashes): a light grid.
    for (const off of [-w / 4, w / 4]) fbox(F, a + off, y0, 0.07, h - w / 2 + w / 2 * 0.9, 0.06, 0.09, '#d8d2c2');
    for (let y = y0 + 1.1; y < y0 + h - w / 2; y += 1.1) fbox(F, a, y, w, 0.06, 0.06, 0.09, '#d8d2c2');
    // The surround: alternating blocks up each jamb, a sill, voussoirs and a keystone.
    const spring = h - w / 2, n = 5;
    for (let i = 0; i < n; i++) {
      const bw = i % 2 ? 0.4 : 0.7, bh = spring / n - 0.06;
      for (const s of [-1, 1]) fbox(F, a + s * (w / 2 + bw / 2), y0 + i * (spring / n), bw, bh, 0.3, 0.15, col);
    }
    fbox(F, a, y0 - 0.35, w + 1.4, 0.35, 0.4, 0.2, col);
    for (let k = 1; k < 6; k++) {
      const th = (k * Math.PI) / 6, r = w / 2 + 0.35;
      const [x, z] = onFace(F, a + Math.cos(th) * r, 0.15);
      const blk = new THREE.BoxGeometry(k === 3 ? 0.75 : 0.5, k === 3 ? 0.95 : 0.6, 0.3);
      K.put(blk, col, 'matte', x, y0 + spring + Math.sin(th) * r, z, 0, F.ry, th - Math.PI / 2);
    }
  };
  /** A Tuscan pilaster on face F at a (base to capital), a whisker proud. */
  const pilaster = (F: Face, a: number, col: string, top = GH.pil) => {
    fbox(F, a, GH.plinth, 0.85, 0.45, 0.45, 0.22, col);              // base
    fbox(F, a, GH.plinth + 0.45, 0.72, top - GH.plinth - 0.95, 0.3, 0.15, col); // shaft
    fbox(F, a, top - 0.5, 0.98, 0.5, 0.45, 0.22, col);               // capital
  };
  /** A balustrade along a straight run (balusters every 0.42 m, rail on top). */
  const balustrade = (x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, col: string) => {
    const len = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0);
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    K.box(len, 0.3, 0.55, mx, y0 + 0.15, mz, col, 'matte', ry);
    K.box(len + 0.1, 0.25, 0.6, mx, y1 - 0.125, mz, col, 'matte', ry);
    const n = Math.floor(len / 0.42);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      K.shaft(0.13, 0.13, y0 + 0.3, y1 - 0.25, 6, x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, col);
    }
  };
  const buildGibbs = (top: number) => {
    const done = top >= GH.ent;
    const wTop = done ? GH.ent : top;
    // The plinth and the walls: one hall-church block, ashlar.
    M(XW, XG, 0, GH.plinth, ZN - 0.25, ZS + 0.25, PLINTH, 0.7, 7);
    if (done) {
      M(XW, XG, GH.plinth, GH.pil, ZN, ZS, ASHLAR, 0.65, 8);
      // The entablature, all round, proud of the pilasters' capitals.
      B(XW - 0.35, XG + 0.35, GH.pil, GH.ent, ZN - 0.35, ZS + 0.35, ASHLAR_LT);
    } else {
      // Going up (1723-25): hollow walls, so the building site reads as a shell.
      for (const [x0, x1, z0, z1] of [[XW, XG, ZN, ZN + 0.9], [XW, XG, ZS - 0.9, ZS], [XW, XW + 0.9, ZN, ZS], [XG - 0.9, XG, ZN, ZS]] as const)
        M(x0, x1, GH.plinth, wTop, z0, z1, ASHLAR, 0.65, 8);
      // The arcade's column bases inside (an arcaded hall church).
      for (let i = 1; i < DERBY.gibbsBays; i++) for (const z of [Z0 - 4.6, Z0 + 4.6]) K.shaft(0.6, 0.6, GH.plinth, GH.plinth + 1.6, 12, XW + i * BAY, z, ASHLAR_LT);
    }
    // The five bays each side: paired pilasters between round-headed windows.
    for (const F of [gS, gN]) {
      for (let i = 0; i < DERBY.gibbsBays; i++) {
        if (done) gibbsWindow(F, (i - (DERBY.gibbsBays - 1) / 2) * WIN, FL + 3.4, 2.6, 7.4, ASHLAR_LT);
      }
      for (const a of PAIRS) for (const s of [-0.6, 0.6]) pilaster(F, a + s, ASHLAR_LT, done ? GH.pil : wTop);
    }
    if (!done) return;
    // The west end beside the tower and the east end: plain ashlar walls, paired
    // pilasters at the corners (their windows, if any, are not recorded).
    const gW: Face = { px: XW, pz: Z0, ry: -Math.PI / 2 };
    for (const a of [(ZN - Z0) + 1.2, (ZS - Z0) - 1.2]) for (const s of [-0.6, 0.6]) pilaster(gW, a + s, ASHLAR_LT);
    // The balustrade round the top, with pedestals over the pilaster pairs.
    balustrade(XW - 0.2, ZN - 0.2, XG + 0.2, ZN - 0.2, GH.ent, GH.bal, ASHLAR_LT);
    balustrade(XW - 0.2, ZS + 0.2, XG + 0.2, ZS + 0.2, GH.ent, GH.bal, ASHLAR_LT);
    balustrade(XG + 0.2, ZN - 0.2, XG + 0.2, ZS + 0.2, GH.ent, GH.bal, ASHLAR_LT);
    for (const z0 of [ZN - 0.2, Z0 + TH + TB + 0.3]) {
      const z1 = z0 < Z0 ? Z0 - TH - TB - 0.3 : ZS + 0.2;
      balustrade(XW - 0.2, z0, XW - 0.2, z1, GH.ent, GH.bal, ASHLAR_LT);
    }
    for (const F of [gS, gN]) for (const a of PAIRS) fbox(F, a, GH.ent, 2.4, GH.bal - GH.ent + 0.1, 0.8, 0.05, ASHLAR_LT);
    // One pitched roof over nave and aisles (Esri's photo), its gables in stone.
    gableX(XW, XG, ZN + 0.5, ZS - 0.5, GH.ent, GH.rise, ROOF, true, ASHLAR);
  };
  /** Gibbs's east end in 1725: the three-light Venetian east window. */
  const venetian = () => {
    const F: Face = { px: XG, pz: Z0, ry: Math.PI / 2 };
    windowOn(F, 0, FL + 3, 3, 8.4, 'round', 1, GLASS);
    for (const s of [-1, 1]) {
      windowOn(F, s * 2.65, FL + 3, 1.6, 5.6, 'round', 1, GLASS); // drawn round-topped below the impost: judged
      fbox(F, s * 1.75, FL + 3, 0.45, 5.9, 0.4, 0.2, ASHLAR_LT);  // the columns between the lights
      fbox(F, s * 3.6, FL + 3, 0.45, 5.9, 0.4, 0.2, ASHLAR_LT);
    }
    fbox(F, 0, FL + 8.6, 7.8, 0.5, 0.5, 0.22, ASHLAR_LT); // the impost (entablature) over the side lights
    fbox(F, 0, FL + 2.6, 8.4, 0.4, 0.5, 0.22, ASHLAR_LT); // the sill
    for (const a of [(Z0 - ZN) - 1.2, -(ZS - Z0) + 1.2]) for (const s of [-0.6, 0.6]) pilaster(F, a + s, ASHLAR_LT);
  };

  // ============================ THE RETROCHOIR (1967-72) ============================
  const RH = { ent0: FL + 10.2, ent: FL + 11, bal: FL + 12.2 };
  /** The east end's outline (going round from the north-west corner, clockwise seen from above). */
  const ZB0 = Z0 - 5.5, ZB1 = Z0 + 5.5, HA = 2; // the bay's foot (z) and half its apex face
  const outline: Array<[number, number]> = [
    [XG, ZN], [XR, ZN], [XR, ZB0], [XA, Z0 - HA], [XA, Z0 + HA], [XR, ZB1], [XR, ZS], [XG, ZS],
  ];
  const buildRetro = (top: number) => {
    const done = top >= RH.ent;
    const wTop = done ? RH.ent0 : top;
    // The walls as a prism over the outline (solid when finished, a shell going up).
    const sh = new THREE.Shape();
    outline.forEach(([x, z], i) => (i ? sh.lineTo(x, -z) : sh.moveTo(x, -z)));
    sh.lineTo(outline[0][0], -outline[0][1]);
    const prism = (y0: number, y1: number, grow: number, col: string) => {
      const g = new THREE.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false });
      g.rotateX(-Math.PI / 2); // shape's y → -z: undo the sign flip above
      // Grow about the bay's middle a little (proud bands).
      const s = 1 + grow;
      g.translate(-(XG + XA) / 2, 0, -Z0); g.scale(s, 1, s); g.translate((XG + XA) / 2, y0, Z0);
      K.add(g, col, 'matte');
    };
    if (done) {
      prism(0, GH.plinth, 0.012, PLINTH);
      prism(GH.plinth, RH.ent0, 0, RETRO);
      prism(RH.ent0, RH.ent, 0.014, ASHLAR_LT);
      K.box(XR - XG, 0.2, ZS - ZN - 0.6, (XG + XR) / 2 + 0.2, RH.ent + 0.1, (ZN + ZS) / 2, LEAD); // the flat roof
    } else {
      prism(0, GH.plinth, 0.012, PLINTH);
      for (let i = 0; i + 1 < outline.length; i++) {
        const [x0, z0] = outline[i], [x1, z1] = outline[i + 1];
        const len = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0);
        // (sin ry, cos ry) points INTO the church on this clockwise outline.
        const [nx, nz] = [Math.sin(ry), Math.cos(ry)];
        K.box(len, wTop - GH.plinth, 0.9, (x0 + x1) / 2 + nx * 0.45, (GH.plinth + wTop) / 2, (z0 + z1) / 2 + nz * 0.45, RETRO, 'matte', ry);
        scaffold(x0 - nx * 1.6, z0 - nz * 1.6, x1 - nx * 1.6, z1 - nz * 1.6, wTop);
      }
      return;
    }
    // Windows: tall round-headed lights on each outer face (judged from the photographs).
    for (let i = 0; i + 1 < outline.length; i++) {
      const [x0, z0] = outline[i], [x1, z1] = outline[i + 1];
      const len = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0);
      // The outline runs clockwise seen from above, so the outward face is turned a half turn.
      const F: Face = { px: (x0 + x1) / 2, pz: (z0 + z1) / 2, ry: ry + Math.PI };
      if (len > 2.5) gibbsWindow(F, 0, FL + 3.2, 2.3, 5.8, ASHLAR_LT);
      // Corner pilasters at each end of the face (single strips).
      for (const s of [-1, 1]) if (len > 5) fbox(F, s * (len / 2 - 0.55), GH.plinth, 0.8, RH.ent0 - GH.plinth, 0.3, 0.15, ASHLAR_LT);
      balustrade(x0, z0, x1, z1, RH.ent, RH.bal, ASHLAR_LT);
    }
  };

  // ============================ A BUILDING SITE ============================
  const site = (cx: number, cz: number, n: number, seed: number) => {
    for (let i = 0; i < n; i++) {
      const x = cx + (rnd(i, seed) - 0.5) * 8, z = cz + (rnd(i, seed + 1) - 0.5) * 3;
      B(x - 0.8, x + 0.8, 0, 0.6 + rnd(i, seed + 2) * 0.6, z - 0.6, z + 0.6, ASHLAR_LT);
    }
  };

  // ============================ THE STAGES ============================
  if (P === 1) {
    // 1510: the medieval church; the new tower going up at its west end.
    buildMedieval();
    buildTower(FL + 22);
    for (const [x0, z0, x1, z1] of [
      [TX - TH - 1.4, Z0 - TH - 1.4, TX + TH + 1.4, Z0 - TH - 1.4], [TX - TH - 1.4, Z0 + TH + 1.4, TX + TH + 1.4, Z0 + TH + 1.4],
      [TX - TH - 1.4, Z0 - TH - 1.4, TX - TH - 1.4, Z0 + TH + 1.4],
    ] as const) scaffold(x0, z0, x1, z1, FL + 22);
    B(TX - TH - 1.4, TX + TH + 1.4, FL + 22, FL + 22.15, Z0 - TH - 1.4, Z0 + TH + 1.4, PLANK);
    // A treadwheel crane on the working floor (judged: how such towers were raised).
    K.put(new THREE.CylinderGeometry(1.6, 1.6, 0.9, 14), TIMBER, 'matte', TX - 1, FL + 23.8, Z0, 0, 0, Math.PI / 2);
    site(TX - 4, ZS + 3, 6, 11);
  } else if (P === 2) {
    // c. 1532: the tower finished, on the old church.
    buildMedieval();
    buildTower(T.tip);
  } else if (P === 3) {
    // 1723: the old church pulled down overnight in February; the tower stands
    // alone, and Gibbs's walls are going up behind it (opened November 1725).
    buildTower(T.tip);
    buildGibbs(FL + 5.2);
    for (const [x0, z0, x1, z1] of [[XW + 0.5, ZN - 1.5, XG + 0.5, ZN - 1.5], [XW + 0.5, ZS + 1.5, XG + 0.5, ZS + 1.5], [XG + 1.5, ZN - 1.2, XG + 1.5, ZS + 1.2]] as const)
      scaffold(x0, z0, x1, z1, FL + 5.2);
    // Heaps of the old church's rubble, and new stone stacked ready.
    for (let i = 0; i < 9; i++) {
      const x = XW + 3 + rnd(i, 31) * (XG - XW - 6), z = Z0 + (rnd(i, 32) - 0.5) * 16;
      K.put(new THREE.ConeGeometry(1.6 + rnd(i, 33) * 1.4, 1 + rnd(i, 34) * 0.8, 7), i % 3 ? MEDIEVAL : EARTH, 'matte', x, 0.5, z);
    }
    site(XG + 4, Z0 + 9, 6, 13);
  } else if (P === 4) {
    // 1725: Gibbs's church, with its Venetian east window.
    buildTower(T.tip);
    buildGibbs(GH.ent);
    venetian();
  } else if (P === 5) {
    // 1967: the retrochoir going up against Gibbs's east wall.
    buildTower(T.tip);
    buildGibbs(GH.ent);
    venetian();
    buildRetro(FL + 6.5);
    clocks();
  } else {
    // 1972 to today.
    buildTower(T.tip);
    buildGibbs(GH.ent);
    buildRetro(RH.ent);
    clocks();
  }

  for (const m of K.flush(ch)) m.userData.derby = true;
}
