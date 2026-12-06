import * as THREE from 'three';
import { Kit, apron, rnd, rubble, type Finish } from './wonderKit';

/**
 * The Statue of Zeus at Olympia, in its temple — a REPRESENTATION (Dec 2026).
 * The temple's plan, columns and height are known from its ruins and from
 * Pausanias; the statue is known only from writers and coins, so its look
 * here is a reconstruction.
 *
 * SOURCES (links in the PR).
 *  - The temple (Wikipedia 'Temple of Zeus, Olympia'; World History
 *    Encyclopedia; Britannica 'Olympia: the remains'): Doric, 6 × 13 columns,
 *    built c. 472-456 BCE to the design of Libon of Elis; stylobate 64.12 ×
 *    27.68 m; columns 10.53 m high and 2.25 m across; Pausanias: 68 ft
 *    (20.7 m) to the top of the pediment; three unequal steps; reached by a
 *    ramp on the east; local poros stone coated in stucco to look like
 *    marble; roof of Pentelic marble tiles; pediments in Parian marble, the
 *    chariot race of Pelops and Oenomaus on the east and the Lapiths and
 *    Centaurs on the west; a pronaos and an opisthodomos; the cella divided
 *    into three aisles by two rows of seven columns.
 *  - Pausanias 5.10.4 (Perseus): a gilt cauldron at each end of the roof, a
 *    gilt Victory in the middle of the pediment and a golden shield with the
 *    Gorgon beneath it (the Spartan dedication after Tanagra).
 *  - The statue (Wikipedia 'Statue of Zeus at Olympia'; World History
 *    Encyclopedia): by Phidias, c. 435 BCE; about 12.4 m high (the temple
 *    article: about 13 m); ivory plates and gold panels on a wooden frame; a
 *    cedarwood throne with ebony, ivory, gold and precious stones; a Nike in
 *    the right hand, a sceptre with an eagle in the left; a base of black
 *    Eleusinian stone 9.93 × 6.25 m; in front of it a floor of black tiles
 *    with a raised marble rim to hold the olive oil that kept the ivory
 *    from cracking. Strabo: were he to stand up, he would unroof the temple.
 *
 * DATES (hedged). Building from c. 472 BCE; the temple finished in 456 BCE,
 * before the statue; the statue from c. 435 BCE. The sanctuary burned in 426
 * CE (Wikipedia's infobox; traditionally under Theodosius II, though his part
 * is doubted). The statue was gone by then: either carried to Constantinople
 * and burned in the Palace of Lausus in 475 CE (Kedrenos) or burned with the
 * temple in 425. The earthquakes of 522 and 551 CE threw down the columns,
 * which still lie where they fell; floods then buried the site under up to 8
 * m of silt until the German excavations began in 1875.
 *
 * NOT IN ANY SOURCE, so a guess: the height of the foundation and steps; the
 * cella's exact walls and door; the two-storey inner colonnades (only the
 * two rows of seven are recorded); the painted colours (Greek temples were
 * painted, but the scheme here is the usual reconstruction); the pediment
 * figures' poses; the statue's exact proportions; the ramp's size; how the
 * temple looked while it was being built and after the fire.
 *
 * A MUSEUM CUTAWAY. In the finished stages the south half of the roof over
 * the cella is left off, and the cella's south wall is cut low, so the
 * statue can be seen from the air. The real temple was fully roofed.
 *
 * FRAME. Metres from the pin: x = east (the temple's long axis), z = south,
 * y = up. The entrance and the ramp are on the east (+X). Scaled by U.
 *
 * THROUGH TIME (buildFrac, the phase bar and the globe's dated stages):
 *  < 0.35  -b20  c. 472 BCE  building: the platform done, columns rising
 *  < 0.65  -b50  456 BCE     the temple finished, its cella still empty
 *  < 0.90  -b80  426 CE      burned: roofless, the statue gone
 *  ≥ 0.90  ''    c. 435 BCE  the statue in place
 *  ruined  -ruin 522 CE      the columns thrown down by earthquakes
 */
export type ZeusStage = 'building' | 'temple' | 'complete' | 'burned' | 'remains';

export function zeusStage(buildFrac: number | undefined, ruined: boolean): ZeusStage {
  if (ruined) return 'remains';
  const f = buildFrac ?? 1;
  return f < 0.35 ? 'building' : f < 0.65 ? 'temple' : f < 0.9 ? 'burned' : 'complete';
}

/** The measurements the tests (and the notes) rely on, in metres. */
export const ZEUS = {
  /** The paved precinct round the temple: the same in every stage (it carries the scale). */
  apronX: 88,
  apronZ: 54,
  apronH: 0.5,
  /** The stylobate (the top step): 64.12 × 27.68 m. */
  stylX: 64.12,
  stylZ: 27.68,
  /** The foundation and three steps under it (a guess at their height). */
  platformH: 2.5,
  /** 6 × 13 Doric columns, 10.53 m high, 2.25 m across at the foot. */
  colsX: 13,
  colsZ: 6,
  colH: 10.53,
  colD: 2.25,
  /** Pausanias: 68 ft to the top of the pediment. */
  heightM: 20.7,
  /** The statue: about 12.4 m on its 9.93 × 6.25 m base. */
  statueM: 12.4,
  baseX: 9.93,
  baseZ: 6.25,
  /** Metres to model units. */
  U: 0.1,
};

const STUCCO = '#e7ddca';
const STUCCO_DK = '#d3c7b0';
const POROS = '#c4b08a'; // the shelly limestone under the stucco
const POROS_DK = '#a8966f';
const ROOF = '#efe9dc';
const TRIGLYPH = '#2f4166';
const RED = '#8f3b2c';
const TYMPANUM = '#4a6a92';
const SCULPT = '#f2ede2';
const IVORY = '#e8d2a6';
const GOLD = '#d6aa48';
const GOLD_DK = '#b58a31';
const EBONY = '#3b2a1f';
const BLACK = '#2a292b';
const TIMBER = '#7a5a38';
const GROUND = '#b9ad90';
const FLOOR = '#cbbd9e';

export function buildZeus(group: THREE.Group, buildFrac: number | undefined, ruined = false): void {
  const stage = zeusStage(buildFrac, ruined);
  const Z = ZEUS;
  const root = new THREE.Group();
  root.name = 'zeus';
  root.scale.setScalar(Z.U);
  group.add(root);
  if (stage === 'remains') group.userData.selfRuined = true;
  const kit = new Kit();
  const finished = stage === 'temple' || stage === 'complete';
  // Stucco while it was kept up; the bare poros once it weathered away.
  const wall = stage === 'building' || stage === 'remains' ? POROS : stage === 'burned' ? STUCCO_DK : STUCCO;
  const wallDk = stage === 'building' || stage === 'remains' ? POROS_DK : STUCCO_DK;

  // =====================================================================
  // THE PRECINCT, the platform and the ramp — the same in every stage.
  // =====================================================================
  apron(kit, Z.apronX, Z.apronZ, Z.apronH, GROUND);
  const G = Z.apronH;
  const Y0 = G + Z.platformH; // the stylobate's top: the temple's floor
  const hx = Z.stylX / 2, hz = Z.stylZ / 2;
  // The foundation's visible top course, then three steps of 0.5 m.
  kit.masonry(Z.stylX + 4, Z.stylZ + 4, 0, 0, G, G + 1, stage === 'remains' ? POROS_DK : wallDk, 0.5, 'matte', 1, 0, 0.04);
  for (let s = 0; s < 3; s++) {
    const grow = (3 - s) * 1.2 - 1.2;
    kit.masonry(Z.stylX + grow, Z.stylZ + grow, 0, 0, G + 1 + s * 0.5, G + 1.5 + s * 0.5,
      s === 2 ? wall : wallDk, 0.5, 'matte', 3 + s, 0, 0.03);
  }
  // The ramp up to the east front (Wikipedia; its size is a guess).
  {
    const x0 = hx, L = 11, H = Z.platformH;
    const sh = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(L, 0), new THREE.Vector2(0, H)]);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 8, bevelEnabled: false });
    geo.translate(0, 0, -4);
    kit.put(geo, stage === 'remains' ? POROS_DK : wallDk, 'matte', x0 - 0.01, G, 0);
  }

  // =====================================================================
  // THE PARTS
  // =====================================================================
  const colR = Z.colD / 2;
  const inset = colR + 0.35;
  const colXs = Array.from({ length: Z.colsX }, (_, i) => -hx + inset + (i * (Z.stylX - 2 * inset)) / (Z.colsX - 1));
  const colZs = Array.from({ length: Z.colsZ }, (_, i) => -hz + inset + (i * (Z.stylZ - 2 * inset)) / (Z.colsZ - 1));
  const peristyle: Array<[number, number, number]> = []; // x, z, index
  {
    let i = 0;
    for (const x of colXs) for (const z of [colZs[0], colZs[Z.colsZ - 1]]) peristyle.push([x, z, i++]);
    for (const z of colZs.slice(1, -1)) for (const x of [colXs[0], colXs[Z.colsX - 1]]) peristyle.push([x, z, i++]);
  }
  const DRUMS = 4;
  const shaftH = Z.colH - 1.15;
  const drumH = shaftH / DRUMS;
  const shaftR = (y: number, r: number) => r * (1 - 0.22 * y); // taper by height fraction

  /** A Doric column: `drums` of its four shaft drums, then (if all are up) the capital. */
  const doric = (x: number, z: number, y0: number, h: number, r: number, color: string, drums = DRUMS, finish: Finish = 'matte') => {
    const sh = h - 1.15 * (h / Z.colH);
    const dh = sh / DRUMS;
    for (let d = 0; d < drums; d++) {
      const r0 = shaftR(d / DRUMS, r), r1 = shaftR((d + 1) / DRUMS, r);
      // Twenty flutes, drawn as faceted bands alternately lit.
      kit.add(new THREE.CylinderGeometry(r1, r0, dh, 20, 1), color, finish, new THREE.Matrix4().makeTranslation(x, y0 + dh * (d + 0.5), z),
        (t) => (t % 2 ? 1 : 0.88) * (1 + (rnd(d, x * 3 + z) - 0.5) * 0.04));
    }
    if (drums < DRUMS) return;
    const k = h / Z.colH;
    const top = y0 + sh;
    kit.add(new THREE.CylinderGeometry(r * 1.22, r * 0.8, 0.65 * k, 20), color, finish, new THREE.Matrix4().makeTranslation(x, top + 0.325 * k, z));
    kit.box(r * 2.5, 0.5 * k, r * 2.5, x, top + 0.65 * k + 0.25 * k, z, color, finish);
  };

  const colTop = Y0 + Z.colH;
  const archTop = colTop + 1.55;
  const friezeTop = archTop + 1.6;
  const corniceTop = friezeTop + 0.65;
  const apex = G + Z.heightM;
  const eaveZ = hz + 0.55;
  const rise = apex - corniceTop;
  const slope = Math.atan2(rise, eaveZ);

  /** The entablature round the peristyle: architrave, triglyph frieze, cornice. */
  const entablature = (sides: Array<'n' | 's' | 'e' | 'w'>, color: string) => {
    const dep = 1.9;
    const runs = {
      n: { cx: 0, cz: colZs[0], len: Z.stylX - 2 * inset + dep, alongX: true },
      s: { cx: 0, cz: colZs[Z.colsZ - 1], len: Z.stylX - 2 * inset + dep, alongX: true },
      e: { cx: colXs[Z.colsX - 1], cz: 0, len: Z.stylZ - 2 * inset + dep, alongX: false },
      w: { cx: colXs[0], cz: 0, len: Z.stylZ - 2 * inset + dep, alongX: false },
    };
    for (const k of sides) {
      const r = runs[k];
      const [w, d] = r.alongX ? [r.len, dep] : [dep, r.len];
      kit.box(w, 1.55, d, r.cx, colTop + 0.775, r.cz, color);
      kit.box(r.alongX ? w + 0.1 : 0.2, 0.22, r.alongX ? 0.2 : d + 0.1, r.cx + (r.alongX ? 0 : Math.sign(r.cx) * (dep / 2)), archTop - 0.11,
        r.cz + (r.alongX ? Math.sign(r.cz) * (dep / 2) : 0), finished ? RED : color); // the taenia
      kit.box(w - 0.1, 1.6, d - 0.1, r.cx, archTop + 0.8, r.cz, color);
      // Triglyphs over every column and every gap, a hand's breadth proud.
      const n = (r.alongX ? Z.colsX - 1 : Z.colsZ - 1) * 2 + 1;
      const span = r.len - dep;
      const out = r.alongX ? Math.sign(r.cz) * (dep / 2) : Math.sign(r.cx) * (dep / 2);
      for (let i = 0; i < n; i++) {
        const a = -span / 2 + (i * span) / (n - 1);
        const tw = i === 0 || i === n - 1 ? 1.1 : 0.95;
        if (r.alongX) kit.box(tw, 1.6, 0.12, a, archTop + 0.8, r.cz + out, finished ? TRIGLYPH : color);
        else kit.box(0.12, 1.6, tw, r.cx + out, archTop + 0.8, a, finished ? TRIGLYPH : color);
      }
      // The cornice, overhanging, with a painted band.
      kit.box(r.alongX ? w + 1.1 : dep + 1.1, 0.65, r.alongX ? dep + 1.1 : d + 1.1, r.cx, friezeTop + 0.325, r.cz, color);
      kit.box(r.alongX ? w + 1.12 : 0.1, 0.16, r.alongX ? 0.1 : d + 1.12,
        r.cx + (r.alongX ? 0 : Math.sign(r.cx) * (dep / 2 + 0.56)), friezeTop + 0.5, r.cz + (r.alongX ? Math.sign(r.cz) * (dep / 2 + 0.56) : 0),
        finished ? RED : color);
    }
  };

  /** A pediment at the east (+1) or west (−1) end: tympanum, raking cornices, figures. */
  const pediment = (end: 1 | -1, color: string, figures: boolean) => {
    const xFace = end * (hx - 0.4);
    const tyH = rise - 0.75, tyW = eaveZ - 1.2;
    const tri = (w: number, h: number, depth: number) => {
      const sh = new THREE.Shape([new THREE.Vector2(-w, 0), new THREE.Vector2(w, 0), new THREE.Vector2(0, h)]);
      const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false });
      g.translate(0, 0, -depth / 2);
      return g;
    };
    // The recessed back wall, painted, then the raking cornices.
    kit.put(tri(tyW, tyH, 1.0), finished ? TYMPANUM : color, 'matte', xFace - end * 0.9, corniceTop, 0, 0, Math.PI / 2);
    for (const s of [-1, 1]) {
      const len = Math.hypot(eaveZ, rise) + 0.3;
      kit.put(new THREE.BoxGeometry(1.8, 0.75, len), color, 'matte', xFace - end * 0.2, corniceTop + rise / 2 - 0.12, s * eaveZ / 2, s * slope, 0, 0);
      if (finished) kit.put(new THREE.BoxGeometry(0.1, 0.16, len), RED, 'matte', xFace + end * 0.71, corniceTop + rise / 2 - 0.3, s * eaveZ / 2, s * slope, 0, 0);
    }
    if (!figures) return;
    // The sculpture (Parian marble, painted): heights follow the slope.
    const room = (z: number) => tyH * (1 - Math.abs(z) / tyW) - 0.25;
    const fx = xFace - end * 0.2;
    const fig = (z: number, h: number, lean = 0, robe = SCULPT) => {
      // Near life-size and heavy, as the Olympia figures are (a body, a head).
      kit.put(new THREE.CylinderGeometry(0.36, 0.52, h * 0.8, 7), robe, 'marble', fx, corniceTop + h * 0.4, z, lean, 0, 0, 0.8, 1, 1);
      kit.put(new THREE.SphereGeometry(0.26, 7, 5), SCULPT, 'marble', fx, corniceTop + h * 0.87, z + lean * h * 0.4);
    };
    const recline = (z: number) => {
      const s = Math.sign(z);
      kit.put(new THREE.BoxGeometry(0.7, 0.55, 2.4), SCULPT, 'marble', fx, corniceTop + 0.28, z, 0, 0, 0);
      kit.put(new THREE.SphereGeometry(0.22, 6, 4), SCULPT, 'marble', fx, corniceTop + 0.75, z - s * 1.0);
    };
    if (end === 1) {
      // East: Zeus between Oenomaus and Pelops, the women, the two chariot
      // teams, seated attendants, and the river gods in the corners.
      fig(0, Math.min(3.15, room(0)), 0, '#e9e1cf');
      for (const s of [-1, 1]) {
        fig(s * 1.3, room(s * 1.3) * 0.9, 0, s > 0 ? '#c9b07a' : '#9db0c4');
        fig(s * 2.4, room(s * 2.4) * 0.88, 0, '#e3d7c3');
        // A four-horse team in profile, with its wheel.
        const z = s * 4.8;
        kit.put(new THREE.BoxGeometry(0.8, 1.05, 2.8), '#e4dccb', 'marble', fx, corniceTop + 1.0, z);
        for (const k of [-0.9, 0.9]) kit.put(new THREE.BoxGeometry(0.7, 0.75, 0.25), '#e4dccb', 'marble', fx, corniceTop + 0.37, z + k);
        kit.put(new THREE.BoxGeometry(0.5, 0.5, 0.6), '#e4dccb', 'marble', fx, corniceTop + 1.75, z - s * 1.4);
        kit.put(new THREE.CylinderGeometry(0.55, 0.55, 0.12, 12), '#b48a52', 'marble', fx + end * 0.4, corniceTop + 0.55, z + s * 1.7, 0, 0, Math.PI / 2);
        fig(s * 7.5, room(s * 7.5) * 0.9, 0);
        fig(s * 9.2, room(s * 9.2) * 0.85, 0, '#d8c9ad');
        recline(s * 11.3);
      }
    } else {
      // West: Apollo stands in the middle of the Lapiths fighting the Centaurs.
      fig(0, Math.min(3.1, room(0)), 0);
      for (const s of [-1, 1]) {
        for (const [z, lean] of [[1.9, 0.2], [3.0, -0.25], [4.8, 0.3], [5.9, -0.2], [7.6, 0.25], [8.6, -0.3]] as const) {
          fig(s * z, room(s * z) * 0.85, s * lean, lean > 0 ? '#d9c8a6' : SCULPT);
        }
        kit.put(new THREE.BoxGeometry(0.7, 0.8, 1.6), '#cdb88f', 'marble', fx, corniceTop + 0.5, s * 3.6); // a centaur's body
        kit.put(new THREE.BoxGeometry(0.7, 0.7, 1.5), '#cdb88f', 'marble', fx, corniceTop + 0.45, s * 7.0);
        fig(s * 9.9, room(s * 9.9) * 0.8, 0);
        recline(s * 11.4);
      }
    }
  };

  /** The marble-tiled roof: the north slope, and the south slope (cut away over the cella if `cut`). */
  const roof = (cut: boolean) => {
    const len = Z.stylX + 1.0;
    const w = Math.hypot(eaveZ, rise) + 0.2;
    const tiles = (_t: number, c: THREE.Vector3) => (Math.floor((c.x + 40) / 0.66) % 2 ? 1 : 0.9);
    const slab = (x0: number, x1: number, s: 1 | -1) => {
      const l = x1 - x0;
      const geo = new THREE.BoxGeometry(l, 0.35, w, Math.max(1, Math.round(l / 0.66)), 1, 1);
      const m = new THREE.Matrix4().compose(new THREE.Vector3((x0 + x1) / 2, corniceTop + rise / 2 + 0.1, s * eaveZ / 2),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(s * slope, 0, 0)), new THREE.Vector3(1, 1, 1));
      kit.add(geo, ROOF, 'marble', m, tiles);
    };
    slab(-len / 2, len / 2, -1);
    if (!cut) { slab(-len / 2, len / 2, 1); return; }
    slab(-len / 2, CUT_X0, 1);
    slab(CUT_X1, len / 2, 1);
    // The cut edges, and the roof's timbers seen in section (a museum cutaway).
    for (const x of [CUT_X0, CUT_X1]) {
      const m = new THREE.Matrix4().compose(new THREE.Vector3(x, corniceTop + rise / 2 - 0.3, eaveZ / 2),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(slope, 0, 0)), new THREE.Vector3(1, 1, 1));
      kit.add(new THREE.BoxGeometry(0.6, 0.6, w - 0.4), TIMBER, 'matte', m);
    }
    kit.box(CUT_X1 - CUT_X0, 0.6, 0.6, (CUT_X0 + CUT_X1) / 2, apex - 0.6, 0, TIMBER); // the ridge beam
  };

  // The cella: pronaos (east), naos, opisthodomos (west).
  const cz = 8.2; // half the cella's outer width (a guess, from the plans)
  const t = 1.0;
  const antaX = 24.5;
  const naosE = 17.0, naosW = -17.5;
  const wallTop = friezeTop;
  const CUT_X0 = naosW - 0.5, CUT_X1 = naosE + 0.5;
  /** The cella walls up to `top` (or a profile per wall). `southCut` lowers the naos's south wall. */
  const cella = (top: (part: string) => number, color: string, soot = false) => {
    const shade = (y0: number, y1: number) => (_t: number, c: THREE.Vector3) => {
      const k = (c.y - y0) / Math.max(0.01, y1 - y0);
      return (soot ? 1 - 0.68 * Math.min(1, Math.max(0, k - 0.35) / 0.45) : 1) * (1 + (rnd(Math.floor(c.y / 0.9), 4) - 0.5) * 0.06);
    };
    const wallBox = (w: number, d: number, x: number, z: number, part: string) => {
      const y1 = top(part);
      if (y1 <= Y0 + 0.05) return;
      const segs = Math.max(1, Math.round((y1 - Y0) / 0.9));
      kit.add(new THREE.BoxGeometry(w, y1 - Y0, d, 1, segs, 1), color, 'matte',
        new THREE.Matrix4().makeTranslation(x, (Y0 + y1) / 2, z), shade(Y0, y1));
    };
    const L = antaX * 2;
    wallBox(L, t, 0, -cz + t / 2, 'north');
    // The south wall in three: pronaos, naos (the part the cutaway lowers), opisthodomos.
    wallBox(antaX - naosE, t, (antaX + naosE) / 2, cz - t / 2, 'south-e');
    wallBox(naosE - naosW, t, (naosE + naosW) / 2, cz - t / 2, 'south');
    wallBox(naosW + antaX, t, (naosW - antaX) / 2, cz - t / 2, 'south-w');
    // The naos's east wall, with its great door; the west wall is blind.
    for (const s of [-1, 1]) wallBox(t, cz - 2.6, naosE, s * (cz + 2.6) / 2, 'east');
    const lintel = top('east');
    if (lintel > Y0 + 9.6) kit.add(new THREE.BoxGeometry(t, lintel - (Y0 + 9.6), 5.2), color, 'matte',
      new THREE.Matrix4().makeTranslation(naosE, (Y0 + 9.6 + lintel) / 2, 0), shade(Y0, lintel));
    wallBox(t, cz * 2 - 2 * t, naosW, 0, 'west');
    // Antae (the walls' thickened ends) and the porch columns in antis.
    for (const e of [1, -1]) for (const s of [-1, 1]) wallBox(1.5, 1.5, e * antaX, s * (cz - 0.75), e > 0 ? 'anta-e' : 'anta-w');
  };
  const porches = (color: string, upTo: number) => {
    for (const e of [1, -1]) {
      for (const s of [-1, 1]) doric(e * (antaX - 0.2), s * 2.75, Y0, Z.colH, colR * 0.9, color, upTo);
      if (upTo < DRUMS) continue;
      // The porch's own architrave and frieze, where the twelve metopes of
      // Heracles' labours were carved (six over each porch).
      kit.box(1.8, 1.55, cz * 2, e * (antaX - 0.2), colTop + 0.775, 0, color);
      kit.box(1.7, 1.6, cz * 2 - 0.1, e * (antaX - 0.2), archTop + 0.8, 0, color);
      if (finished) for (let i = 0; i < 7; i++) {
        kit.box(0.12, 1.6, 0.85, e * (antaX - 0.2 + 0.9), archTop + 0.8, -cz + 0.45 + (i * (cz * 2 - 0.9)) / 6, TRIGLYPH);
      }
    }
  };
  /** The naos's two rows of seven columns, in two storeys (the storeys are a guess). */
  const innerRows = (color: string, storeys: number) => {
    const lowH = 7.3, upH = 5.2;
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) {
      const x = -13 + (i * 26) / 6, z = s * 4.1;
      doric(x, z, Y0, lowH, 0.62, color);
      if (storeys < 2) continue;
      kit.box(0.9, 0.55, 26 + 1.5, 0, Y0 + lowH + 0.275, z, color); // the epistyle (one beam per row)
      doric(x, z, Y0 + lowH + 0.55, upH, 0.44, color);
    }
    if (storeys >= 2) for (const s of [-1, 1]) kit.box(0.8, 0.5, 26 + 1.5, 0, Y0 + lowH + 0.55 + upH + 0.25, s * 4.1, color);
  };
  const naosFloor = (color: string) => kit.box(naosE - naosW - t, 0.08, cz * 2 - 2 * t, (naosE + naosW) / 2, Y0 + 0.04, 0, color);

  /** The statue's base, the oil floor, and (if `statue`) Phidias's Zeus on his throne. */
  const statueGroup = (statue: boolean, baseColor = BLACK) => {
    const bx0 = naosW + t / 2 + 0.15, bx1 = bx0 + Z.baseX;
    const bcx = (bx0 + bx1) / 2;
    const bt = Y0 + 1.0; // the base's top
    kit.box(Z.baseX, 1.0, Z.baseZ, bcx, Y0 + 0.5, 0, baseColor, 'marble');
    kit.box(Z.baseX + 0.3, 0.2, Z.baseZ + 0.3, bcx, Y0 + 0.9, 0, baseColor, 'marble'); // its moulded top
    // The black-tiled floor in front, with its raised marble rim for the oil.
    const px0 = bx1, px1 = bx1 + 6.5;
    kit.box(px1 - px0, 0.06, Z.baseZ, (px0 + px1) / 2, Y0 + 0.11, 0, '#1c1b1c', 'marble');
    for (const s of [-1, 1]) kit.box(px1 - px0, 0.2, 0.3, (px0 + px1) / 2, Y0 + 0.18, s * (Z.baseZ / 2 + 0.15), SCULPT, 'marble');
    kit.box(0.3, 0.2, Z.baseZ + 0.6, px1 + 0.15, Y0 + 0.18, 0, SCULPT, 'marble');
    if (!statue) return;

    // The throne: ebony and gold, its back standing as high as the god.
    const back = bx0 + 0.7; // the throne back's x
    const seatX0 = back + 0.45, seatX1 = seatX0 + 4.6;
    const seatY = bt + 4.0;
    kit.box(seatX1 - seatX0, seatY - bt, 6.0, (seatX0 + seatX1) / 2, (bt + seatY) / 2, 0, EBONY, 'marble');
    kit.box(seatX1 - seatX0 + 0.1, 0.3, 6.1, (seatX0 + seatX1) / 2, seatY - 0.15, 0, GOLD, 'gold');
    for (const s of [-1, 1]) kit.box(0.2, seatY - bt - 0.4, 0.2, seatX1, (bt + seatY) / 2, s * 3.05, GOLD, 'gold'); // gilt legs
    const backTop = bt + Z.statueM - 1.1;
    kit.box(0.8, backTop - bt, 4.6, back, (bt + backTop) / 2, 0, EBONY, 'marble');
    for (const s of [-1, 1]) kit.box(0.85, backTop - seatY, 0.25, back + 0.05, (seatY + backTop) / 2, s * 2.2, GOLD, 'gold'); // gilt frame
    kit.box(0.9, 0.35, 4.7, back, backTop - 0.15, 0, GOLD, 'gold');
    for (const z of [-1.5, 1.5]) { // the Graces and the Seasons on the throne's top
      kit.put(new THREE.CylinderGeometry(0.22, 0.32, 0.8, 7), GOLD, 'gold', back, backTop + 0.4, z);
      kit.put(new THREE.SphereGeometry(0.2, 7, 5), GOLD, 'gold', back, backTop + 0.95, z);
    }
    for (const s of [-1, 1]) {
      kit.box(3.6, 0.45, 0.6, seatX0 + 1.9, seatY + 2.1, s * 2.75, EBONY, 'marble'); // armrests
      kit.box(0.6, 2.1, 0.6, seatX0 + 3.4, seatY + 1.05, s * 2.75, GOLD, 'gold'); // their sphinx supports
      kit.put(new THREE.SphereGeometry(0.3, 7, 5), GOLD, 'gold', seatX0 + 3.5, seatY + 2.45, s * 2.75);
      kit.box(3.6, 1.6, 0.15, seatX0 + 1.8, bt + 2.1, s * 3.06, GOLD_DK, 'gold'); // gilt panels on the throne's side
    }
    // The footstool.
    kit.box(2.0, 0.9, 4.8, seatX1 + 1.4, bt + 0.45, 0, EBONY, 'marble');
    kit.box(2.1, 0.12, 4.9, seatX1 + 1.4, bt + 0.9, 0, GOLD, 'gold');

    // Zeus: ivory flesh, a gold robe over his lap, legs and left shoulder.
    const limb = (a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, color: string, finish: Finish) => {
      const d = new THREE.Vector3().subVectors(b, a);
      const m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5),
        new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), new THREE.Vector3(1, 1, 1));
      kit.add(new THREE.CylinderGeometry(r1, r0, d.length(), 12), color, finish, m);
    };
    const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    const tx = seatX0 + 1.3; // the torso's x
    const knee = seatX1 + 0.3;
    // The lap and thighs, robed.
    kit.box(knee - seatX0 - 0.5, 1.45, 4.5, (seatX0 + 0.5 + knee) / 2, seatY + 0.6, 0, GOLD, 'gold');
    // The shins and the robe falling to the feet, and the sandalled feet.
    kit.add(new THREE.BoxGeometry(1.6, seatY + 1.0 - (bt + 0.95), 4.2, 1, 4, 1), GOLD, 'gold',
      new THREE.Matrix4().makeTranslation(knee - 0.35, (seatY + 1.0 + bt + 0.95) / 2, 0), (_t, c) => 0.86 + 0.16 * (Math.round(c.z * 2.2) % 2 ? 1 : 0));
    for (const s of [-1, 1]) kit.box(1.5, 0.45, 0.8, knee + 0.75, bt + 1.15, s * 0.9, GOLD_DK, 'gold');
    // The torso (bare ivory), and the robe over the left (north) shoulder.
    kit.put(new THREE.CylinderGeometry(2.0, 1.7, 4.1, 14), IVORY, 'marble', tx, seatY + 0.8 + 2.05, 0, 0, 0, 0, 0.66, 1, 1);
    // The robe wraps the torso's left (north) half up to the shoulder.
    kit.put(new THREE.CylinderGeometry(2.12, 1.82, 3.7, 14, 1, false, Math.PI * 0.45, Math.PI * 1.1), GOLD, 'gold',
      tx, seatY + 0.8 + 1.85, 0, 0, 0, 0, 0.7, 1, 1);
    // Neck, head, gold hair and beard, and the olive wreath.
    const hy = seatY + 6.4;
    limb(V(tx, seatY + 4.7, 0), V(tx + 0.1, hy - 0.6, 0), 0.5, 0.45, IVORY, 'marble');
    kit.put(new THREE.SphereGeometry(1.0, 14, 10), IVORY, 'marble', tx + 0.15, hy, 0, 0, 0, 0, 1, 1.15, 0.95);
    kit.put(new THREE.SphereGeometry(1.06, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), GOLD, 'gold', tx, hy + 0.14, 0, 0, 0, 0, 1, 1.1, 1);
    kit.put(new THREE.ConeGeometry(0.72, 1.5, 10), GOLD, 'gold', tx + 0.7, hy - 1.0, 0, 0, 0, Math.PI - 0.35);
    kit.put(new THREE.TorusGeometry(1.03, 0.14, 6, 18), '#8f9a4a', 'gold', tx + 0.05, hy + 0.5, 0, Math.PI / 2, 0, 0);
    // The right arm (south) forward, the Nike standing on the open palm.
    const shR = V(tx, seatY + 4.5, 2.05), elR = V(tx + 0.6, seatY + 2.4, 2.45), hdR = V(tx + 3.7, seatY + 2.8, 2.35);
    limb(shR, elR, 0.72, 0.58, IVORY, 'marble');
    limb(elR, hdR, 0.58, 0.45, IVORY, 'marble');
    kit.put(new THREE.SphereGeometry(0.75, 12, 8), IVORY, 'marble', shR.x, shR.y, shR.z);
    kit.box(0.9, 0.25, 0.7, hdR.x + 0.2, hdR.y + 0.1, hdR.z, IVORY, 'marble');
    {
      const nx = hdR.x + 0.2, ny = hdR.y + 0.25, nz = hdR.z;
      kit.put(new THREE.CylinderGeometry(0.17, 0.35, 1.4, 8), GOLD, 'gold', nx, ny + 0.7, nz);
      kit.put(new THREE.SphereGeometry(0.16, 8, 6), IVORY, 'marble', nx, ny + 1.55, nz);
      for (const s of [-1, 1]) kit.put(new THREE.BoxGeometry(0.08, 0.9, 0.55), GOLD, 'gold', nx - 0.2, ny + 1.25, nz + s * 0.3, s * 0.5, 0, -0.3);
    }
    // The left arm (north) raised to the sceptre, the eagle on its top.
    const shL = V(tx, seatY + 4.5, -2.05), elL = V(tx + 1.6, seatY + 3.0, -2.7), hdL = V(knee + 0.3, seatY + 4.6, -2.75);
    kit.put(new THREE.SphereGeometry(0.78, 12, 8), GOLD, 'gold', shL.x, shL.y, shL.z);
    limb(shL, elL, 0.72, 0.6, GOLD, 'gold'); // the robe over the upper arm
    limb(elL, hdL, 0.55, 0.42, IVORY, 'marble');
    kit.put(new THREE.SphereGeometry(0.38, 10, 8), IVORY, 'marble', hdL.x, hdL.y, hdL.z);
    limb(V(hdL.x, bt + 0.95, hdL.z - 0.1), V(hdL.x, bt + Z.statueM - 0.6, hdL.z - 0.1), 0.11, 0.09, GOLD_DK, 'gold');
    const ey = bt + Z.statueM - 0.35;
    kit.put(new THREE.SphereGeometry(0.32, 9, 7), GOLD, 'gold', hdL.x, ey, hdL.z - 0.1, 0, 0, 0, 1.3, 0.9, 0.9);
    for (const s of [-1, 1]) kit.put(new THREE.BoxGeometry(0.7, 0.08, 0.45), GOLD, 'gold', hdL.x - 0.1, ey + 0.2, hdL.z - 0.1 + s * 0.35, s * 0.6, 0, 0);
  };

  /** Pausanias's roof ornaments: a gilt cauldron at each corner, a gilt Victory and a golden shield on the east. */
  const ornaments = () => {
    const ex = hx - 0.3;
    for (const e of [1, -1]) for (const s of [-1, 1]) {
      const x = e * ex, z = s * (eaveZ - 0.5), y = corniceTop;
      kit.put(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 5), GOLD_DK, 'gold', x, y + 0.45, z);
      kit.put(new THREE.SphereGeometry(0.55, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), GOLD, 'gold', x, y + 1.35, z);
      kit.put(new THREE.TorusGeometry(0.55, 0.06, 5, 14), GOLD, 'gold', x, y + 1.35, z, Math.PI / 2, 0, 0);
    }
    // The Victory on the east gable's peak.
    const nx = hx - 0.3;
    kit.put(new THREE.CylinderGeometry(0.2, 0.42, 1.8, 8), GOLD, 'gold', nx, apex + 0.9, 0);
    kit.put(new THREE.SphereGeometry(0.2, 8, 6), GOLD, 'gold', nx, apex + 2.0, 0);
    for (const s of [-1, 1]) kit.put(new THREE.BoxGeometry(0.1, 1.3, 0.8), GOLD, 'gold', nx - 0.25, apex + 1.6, s * 0.45, s * 0.55, 0, 0);
    kit.box(0.7, 0.25, 0.7, nx, apex + 0.05, 0, STUCCO, 'matte'); // its plinth
    // The golden shield with the Gorgon, under the Victory.
    kit.put(new THREE.CylinderGeometry(0.75, 0.75, 0.12, 20), GOLD, 'gold', hx - 0.55, apex - 1.35, 0, 0, 0, Math.PI / 2);
    // The west peak: a palmette (a guess).
    kit.put(new THREE.ConeGeometry(0.5, 1.2, 8), STUCCO, 'matte', -nx, apex + 0.6, 0);
  };

  // =====================================================================
  // THE STAGES
  // =====================================================================
  if (stage === 'building') {
    // c. 472 BCE: the platform done; the cella walls half up in bare poros;
    // the east front's columns standing, the rest rising drum by drum.
    cella((p) => (p === 'east' ? Y0 + 4.2 : p.startsWith('anta-e') ? Y0 + 7.5 : p === 'west' ? Y0 + 2.7 : Y0 + 5.4 - (p === 'south-w' ? 1.8 : 0)), POROS);
    for (const [x, z, i] of peristyle) {
      const east = x > colXs[Z.colsX - 1] - 0.1;
      const drums = east ? DRUMS : Math.max(0, Math.min(DRUMS, Math.round((x + hx) / (Z.stylX / 4.2) + (rnd(i, 7) - 0.5) * 1.4)));
      doric(x, z, Y0, Z.colH, colR, POROS, drums);
    }
    // The east front's architrave going on.
    {
      const L = (Z.stylZ - 2 * inset) * 0.6 + 1.9;
      kit.box(1.9, 1.55, L, colXs[Z.colsX - 1], colTop + 0.775, colZs[0] - 0.95 + L / 2, POROS);
    }
    // Drums waiting in rows on the precinct to the north, and a timber crane.
    for (let i = 0; i < 18; i++) {
      const x = -30 + (i % 9) * 3.1 + rnd(i, 2) * 0.4, z = -hz - 4.6 - Math.floor(i / 9) * 2.9;
      kit.add(new THREE.CylinderGeometry(colR * 0.95, colR, drumH, 20), POROS, 'matte', new THREE.Matrix4().makeTranslation(x, G + drumH / 2, z));
    }
    {
      const cx = -18, czr = hz + 0.5;
      for (const s of [-1, 1]) kit.put(new THREE.BoxGeometry(0.4, 17, 0.4), TIMBER, 'matte', cx + s * 2.2, G + 8.2, czr + 3.4, 0, 0, s * 0.12);
      kit.put(new THREE.BoxGeometry(0.35, 0.35, 9), TIMBER, 'matte', cx, G + 16, czr - 0.6, -0.25, 0, 0); // the boom over the wall
      kit.put(new THREE.CylinderGeometry(0.04, 0.04, 6.5, 4), '#3a3026', 'matte', cx, G + 12.2, czr - 4.6);
      kit.put(new THREE.CylinderGeometry(1.6, 1.6, 0.9, 16), TIMBER, 'matte', cx, G + 1.6, czr + 4.4, Math.PI / 2, 0, 0); // a treadwheel
    }
    // Scaffold poles along the cella's south wall.
    for (let i = 0; i < 8; i++) kit.box(0.25, 8.5, 0.25, -21 + i * 6, Y0 + 4.25, cz + 1.4, TIMBER);
    for (let i = 0; i < 2; i++) kit.box(46, 0.25, 0.25, 0, Y0 + 3 + i * 3, cz + 1.4, TIMBER);
  } else if (stage === 'temple' || stage === 'complete') {
    // 456 BCE: the finished temple; from c. 435 BCE Phidias's statue within.
    const cutY = Y0 + 4.2;
    cella((p) => (p === 'south' ? cutY : wallTop), STUCCO);
    // The cut face of the south wall, a little lighter (a museum section).
    kit.box(naosE - naosW, 0.06, t + 0.02, (naosE + naosW) / 2, cutY + 0.03, cz - t / 2, '#f4efe4');
    porches(STUCCO, DRUMS);
    innerRows(STUCCO, 2);
    naosFloor(FLOOR);
    for (const [x, z] of peristyle) doric(x, z, Y0, Z.colH, colR, STUCCO);
    entablature(['n', 's', 'e', 'w'], STUCCO);
    pediment(1, STUCCO, true);
    pediment(-1, STUCCO, true);
    roof(true);
    ornaments();
    // The marble gutter (sima) along the eaves, with its lion-head spouts.
    for (const s of [-1, 1]) {
      kit.box(Z.stylX + 0.9, 0.55, 0.3, 0, corniceTop + 0.3, s * (eaveZ + 0.1), ROOF, 'marble');
      kit.box(Z.stylX + 0.9, 0.1, 0.32, 0, corniceTop + 0.52, s * (eaveZ + 0.1), RED, 'marble');
      for (let i = 0; i < 26; i++) kit.box(0.35, 0.3, 0.3, -hx + 1.2 + (i * (Z.stylX - 2.4)) / 25, corniceTop + 0.3, s * (eaveZ + 0.35), '#d9cba8', 'marble');
    }
    // The statue, its base and the oil floor came with Phidias, c. 435 BCE.
    if (stage === 'complete') statueGroup(true);
  } else if (stage === 'burned') {
    // 426 CE: the sanctuary burned. The timber roof and ceiling are gone,
    // the walls scorched; the statue gone (to Constantinople, or burned
    // here); the gilt ornaments long stripped. The stone peristyle stands.
    cella(() => wallTop, STUCCO_DK, true);
    porches(STUCCO_DK, DRUMS);
    innerRows(STUCCO_DK, 1);
    naosFloor('#a39478');
    for (const [x, z] of peristyle) doric(x, z, Y0, Z.colH, colR, STUCCO_DK);
    entablature(['n', 's', 'e', 'w'], STUCCO_DK);
    pediment(1, STUCCO_DK, true);
    pediment(-1, STUCCO_DK, true);
    statueGroup(false, '#3a3836');
    // Fallen marble roof tiles and charred beams heaped in the naos.
    rubble(kit, 130, 0, 0, 16, 1.3, '#cfc6b4', 41, Y0, (x, z) => Math.abs(z) > cz - 1.3 || x > naosE - 1 || x < naosW + 1);
    for (let i = 0; i < 9; i++) {
      kit.put(new THREE.BoxGeometry(7 + rnd(i, 3) * 5, 0.45, 0.45), '#2d2622', 'matte',
        -12 + i * 3.2, Y0 + 0.3, (rnd(i, 5) - 0.5) * 9, 0, rnd(i, 6) * 1.2 - 0.6, (rnd(i, 7) - 0.5) * 0.15);
    }
  } else {
    // 522 CE on: thrown down by the earthquakes of 522 and 551. The drums
    // lie in lines where the columns fell, as they lie today; the walls
    // are robbed to their lowest courses; the stucco has weathered off.
    group.userData.selfRuined = true;
    cella((p) => Y0 + 0.4 + rnd(p.length, 3) * 1.1, POROS);
    naosFloor('#b2a586');
    kit.box(Z.baseX, 0.5, Z.baseZ, naosW + t / 2 + 0.15 + Z.baseX / 2, Y0 + 0.25, 0, '#4a4743'); // the base's footing
    for (const [x, z, i] of peristyle) {
      const stump = rnd(i, 11) < 0.35 ? 1 : 0;
      if (stump) doric(x, z, Y0, Z.colH, colR, POROS, 1);
      // Which way it fell: outward from its side (with a little scatter).
      const onEnd = Math.abs(x) > hx - inset - 0.1 && Math.abs(z) < hz - inset - 0.1;
      const dir = onEnd ? new THREE.Vector2(Math.sign(x), 0) : new THREE.Vector2(0, Math.sign(z));
      // The east end's columns fan out, clear of the ramp.
      const fan = onEnd && x > 0 ? Math.sign(z) * (Math.abs(z) < 4 ? 0.65 : 0.3) : 0;
      const ang = Math.atan2(dir.y, dir.x) + fan + (rnd(i, 12) - 0.5) * 0.3;
      const ux = Math.cos(ang), uz = Math.sin(ang);
      const edge = onEnd ? hx - Math.abs(x) : hz - Math.abs(z);
      // (The ends' lines lie a little closer, inside the precinct.)
      const lead = onEnd ? 2.2 : 3.2, gap = onEnd ? 0.05 : 0.15;
      for (let d = stump; d < DRUMS; d++) {
        const dist = edge + lead + (d - stump) * (drumH + gap) + rnd(i * 7 + d, 13) * 0.4;
        const px = x + ux * dist + (rnd(i * 5 + d, 14) - 0.5) * 0.6, pz = z + uz * dist + (rnd(i * 5 + d, 15) - 0.5) * 0.6;
        const r = shaftR(d / DRUMS, colR);
        // A drum on its side, its axis along the fall.
        const m = new THREE.Matrix4().compose(new THREE.Vector3(px, G + r * 0.9, pz),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -ang, Math.PI / 2 + (rnd(i, d + 16) - 0.5) * 0.15)), new THREE.Vector3(1, 1, 1));
        kit.add(new THREE.CylinderGeometry(r, r, drumH, 20), POROS, 'matte', m, (tt) => (tt % 2 ? 1 : 0.88));
      }
      // The capital, upside down at the end of its line.
      const cd = edge + lead + (DRUMS - stump) * (drumH + gap) + 0.6;
      if (Math.abs(x + ux * cd) < Z.apronX / 2 - 1.6 && Math.abs(z + uz * cd) < Z.apronZ / 2 - 1.6) {
        kit.put(new THREE.BoxGeometry(colR * 2.5, 0.5, colR * 2.5), POROS_DK, 'matte', x + ux * cd, G + 0.25, z + uz * cd, 0, ang + 0.3, 0);
      }
    }
    // The porch and inner columns: low stumps and scattered drums.
    for (const e of [1, -1]) for (const s of [-1, 1]) doric(e * (antaX - 0.2), s * 2.75, Y0, Z.colH, colR * 0.9, POROS, 1);
    rubble(kit, 46, 0, 0, 20, 1.0, POROS_DK, 61, Y0, (x, z) => Math.abs(z) > cz - 1 || Math.abs(x) > antaX - 1);
    for (let i = 0; i < 10; i++) {
      kit.put(new THREE.CylinderGeometry(0.55, 0.55, 1.8, 14), POROS, 'matte', -12 + i * 2.8, Y0 + 0.5, (i % 2 ? 1 : -1) * (3 + rnd(i, 3) * 1.5), Math.PI / 2, rnd(i, 4) * 3, 0);
    }
  }

  kit.flush(root);
}
