/**
 * forbiddenCity.ts — the WHOLE Forbidden City, Beijing (1406-1420), in true
 * metres: the walled palace (961 m north-south by 753 m east-west), its moat,
 * corner towers and four gates, the Outer Court and the Inner Court with the
 * side palaces round them. A representation, simplified, built procedurally.
 *
 * Frame: y up, y = 0 the ground; x east, z SOUTH (north is -z). The Hall of
 * Supreme Harmony is at the origin, which is the pin (39.916 N, 116.397 E).
 *
 * WHERE THE PLACES COME FROM (Dec 2026). From this build machine only the
 * Wikidata query service could be reached (Wikipedia, OpenStreetMap, Esri and
 * UNESCO were all blocked). Wikidata's coordinates (P625) for the palace come
 * in two sets:
 *   - set A, in WGS84 (the satellite photo's frame): the halls on the axis and
 *     a dozen others. The app's pin (116.397 E) lies ~530 m east of them, in
 *     China's shifted map datum (GCJ-02); public/data/model-review.json already
 *     carries the reviewed move for that (530 m west, 50 m south, turned 2.5°
 *     to Beijing's tilted axis), so the model keeps its frame and set A gives
 *     the distances from the Hall of Supreme Harmony;
 *   - set B, in GCJ-02: side halls. Shifted back by the offset that makes the
 *     two gates at the ends of the square before the Gate of Heavenly Purity
 *     symmetric (0.0063° lon) and Jingren Palace level with Yanxi Palace
 *     (0.0013° lat), they are marked "Wikidata, calibrated" (±15 m or so).
 *
 *   Set A (relative to the Hall of Supreme Harmony; ±10 m):
 *     Gate of Supreme Harmony  213 m S        Hall of Central Harmony    65 m N
 *     Hall of Preserving Harm. 127 m N        Gate of Heavenly Purity   217 m N
 *     Palace of Heavenly Purity 321 m N       Hall of Union             355 m N
 *     Palace of Earthly Tranq.  389 m N       Imperial Garden (middle)  472 m N
 *     Gate of Divine Might     562 m N        Meridian Gate             377 m S
 *     East Glorious Gate  387 E 241 S         West Glorious Gate   337 W 275 S
 *     Hall of Literary Glory 206 E 176 S      Hall of Martial Valour 199 W 187 S
 *     Hall of Mental Cultiv. 108 W 274 N      Grand Council           84 W 196 N
 *     Belvederes of Embodying Benevolence / Spreading Righteousness ~110 m E / W, ~108 S
 *     Palace of Tranquil Longevity 293 E 332 N   Yanxi Palace       148 E 332 N
 *     Palace of Gathered Elegance  112 W 438 N   Hall of Ancestral Worship 185 E 260 N
 *     Jingshan (Prospect Hill) 843 m N — NOT modelled (see below).
 *   Documented sizes: walls 961 x 753 m, 7.9 m tall, 8.62 m thick at the foot
 *     and 6.66 m on top; the moat 52 m wide; the Meridian Gate 37.95 m; the Hall
 *     of Supreme Harmony 35.05 m on its 8.13 m three-tier terrace; the corner
 *     towers about 27.5 m; the Nine Dragon Wall 29.4 m long and 3.5 m tall.
 *   Placed from the published plan (APPROXIMATE, tens of metres): every
 *     building's footprint and height except the great halls and gates above,
 *     the six East and six West Palaces' grid, the compounds without a
 *     Wikidata point, the Imperial Garden's pavilions, the Palace of Tranquil
 *     Longevity's halls and the Golden Water River's run outside its court.
 *   NOT modelled: Prospect Hill (Jingshan), 280 m north of the Gate of Divine
 *     Might beyond the moat — its height and outline could not be checked from
 *     here, and it would stand outside the palace; hundreds of small rooms and
 *     lanes; the paving.
 *
 * Today's buildings are mostly later rebuilds to the Ming plan (the great hall
 * 1695-97, the Meridian Gate 1647 and 1801, the Palace of Tranquil Longevity
 * 1771-76, the Pavilion of Literary Profundity 1774-76); they are shown
 * throughout, except that the build stages leave out the two Qianlong-era
 * pieces that plainly did not stand in 1406-1420 (the Pavilion of Literary
 * Profundity and the Nine Dragon Wall).
 *
 * Stages (the 1406-1420 build window, lib/globeModels.ts):
 *  -b30  the moat dug, terraces and platforms laid, the walls rising (brick)
 *  -b60  the timber frames standing, unpainted
 *  -b90  walls plastered and painted, roofs boarded, single and lower eaves tiled
 */
import { Builder, type LandmarkMesh, type V3 } from './meshBuilder.ts';

const FC_RED = '#9b3326'; // the vermilion plastered walls
const FC_COLUMN = '#a3301f';
const FC_YELLOW = '#d6a42c'; // imperial yellow glazed tiles
const FC_YELLOW_COURSE = '#bf8f26';
const FC_GREEN_TILE = '#3f7a4c'; // green glazed tiles (the princes' quarters)
const FC_GREEN_COURSE = '#356a41';
const FC_BLACK_TILE = '#4a5056'; // the library's black tiles (water against fire)
const FC_BRACKET = '#2f6b62'; // blue-green painted dougong under the eaves
const FC_BRACKET_BLUE = '#3a5a8a';
const FC_LATTICE = '#7c2a1e';
const FC_DOOR = '#5a463a';
const FC_MARBLE = '#e6e2d6';
const FC_MARBLE_SHADE = '#d2cdbf';
const FC_BRICK = '#8e8a82'; // brick before it is plastered red
const FC_PAVE = '#a29f97'; // the wall-walk's brick paving
const FC_TIMBER = '#a07850'; // bare timber, before the lacquer
const FC_BOARDS = '#8a6a48'; // roof boarding before the tiles go on
const FC_WATER = '#4f6f6a';
const FC_ROCK = '#8d8676'; // the garden's rockery
const FC_TREE = '#3a6a3a'; // old cypresses
const FC_GILT = '#c9a23a';

/** The wall's line, its centre (m): 961 m north-south, 753 m east-west. */
export const FC_WALL = { n: -575, s: 386, e: 376.5, w: -376.5 } as const;
const WALL_H = 7.9, WALL_FOOT = 8.62, WALL_TOP = 6.66;
const MOAT_GAP = 20, MOAT_W = 52; // the strip between the wall's foot and the moat; the moat itself

type Tiles = 'yellow' | 'green' | 'black';
type RoofKind = 'hip' | 'xieshan' | 'pyramid';

export function forbiddenCityMesh(stage: string): LandmarkMesh {
  const b = new Builder();
  const s30 = stage === '-b30', s60 = stage === '-b60', s90 = stage === '-b90';
  const building = s30 || s60 || s90;
  const framed = !s30, walled = !s30 && !s60;
  const upperTiles = !building;
  const red = s30 ? FC_BRICK : FC_RED;

  // ——————————————————— shared pieces ———————————————————

  const tileHex = (t: Tiles): [string, string] =>
    t === 'green' ? [FC_GREEN_TILE, FC_GREEN_COURSE] : t === 'black' ? [FC_BLACK_TILE, FC_GREEN_TILE] : [FC_YELLOW, FC_YELLOW_COURSE];

  /**
   * Roof levels for a hall (hw x hd half-sizes of its eave, from y up by rise):
   * shallow at the eave and steep at the top. A hip roof's ridge is the
   * difference of the two sides; a hip-and-gable (xieshan) keeps a longer
   * ridge; a pyramid closes to a point.
   */
  const roofLevels = (hw: number, hd: number, y: number, rise: number, kind: RoofKind): Array<[number, number, number]> => {
    const short = Math.min(hw, hd), long = Math.max(hw, hd), along = hw >= hd;
    const shrink = short - 0.35;
    const out: Array<[number, number, number]> = [];
    for (const f of [0, 0.12, 0.32, 0.55, 0.78, 1]) {
      const sh = short - f * shrink;
      const lg = kind === 'pyramid' ? sh : long - f * shrink * (kind === 'xieshan' ? 0.4 : 1);
      out.push(along ? [lg, sh, y + rise * Math.pow(f, 1.6)] : [sh, lg, y + rise * Math.pow(f, 1.6)]);
    }
    return out;
  };

  /**
   * A single-eaved hall on a plinth: body w (E-W) x d (N-S) from y0, walls h
   * tall, under a glazed roof. Follows the stage: platform only (b30), a bare
   * timber frame (b60), painted and roofed (b90 and after).
   */
  const minorHall = (x: number, z: number, w: number, d: number, h: number,
    o: { y0?: number; plinth?: number; kind?: RoofKind; tiles?: Tiles; rise?: number; overhang?: number; lift?: number; qing?: boolean } = {}) => {
    if (o.qing && building) return;
    const plinth = o.plinth ?? 0.9, y0 = (o.y0 ?? 0) + plinth;
    const ov = o.overhang ?? Math.min(2.6, 0.6 + Math.min(w, d) * 0.12);
    if (plinth > 0) b.box(x, y0 - plinth / 2, z, w + 2 * ov, plinth, d + 2 * ov, FC_MARBLE_SHADE);
    if (s30) return;
    if (!walled) {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(x + sx * (w / 2 - 0.3), y0 + h / 2, z + sz * (d / 2 - 0.3), 0.6, h, 0.6, FC_TIMBER);
      b.box(x, y0 + h - 0.3, z, w, 0.6, d, FC_TIMBER);
      return;
    }
    b.box(x, y0 + h / 2, z, w, h, d, FC_RED);
    b.box(x, y0 + h + 0.35, z, w + 0.8, 0.7, d + 0.8, FC_BRACKET);
    const [t, alt] = s90 ? [FC_BOARDS, FC_BOARDS] : tileHex(o.tiles ?? 'yellow');
    const kind = o.kind ?? 'xieshan';
    const hw = w / 2 + ov, hd = d / 2 + ov;
    const rise = o.rise ?? Math.min(hw, hd) * (kind === 'pyramid' ? 0.95 : 0.75);
    const lv = roofLevels(hw, hd, y0 + h + 0.6, rise, kind);
    b.roof(x, z, lv, t, alt, o.lift ?? Math.min(1.0, Math.min(w, d) * 0.04));
    if (kind !== 'pyramid' && !s90) {
      const top = lv[lv.length - 1];
      const along = hw >= hd;
      b.box(x, top[2] + 0.3, z, along ? top[0] * 2 : 0.7, 0.6, along ? 0.7 : top[1] * 2, alt);
    }
  };

  /**
   * A double-eaved hall, its proportions scaled from the Hall of Supreme
   * Harmony's (60 x 33 m body, 26 m from its plinth to the ridge's top).
   */
  const doubleHall = (x: number, z: number, y0: number, w: number, d: number, H: number, bays: number, tiles: Tiles = 'yellow') => {
    const k = H / 26.02, sw = w / 60, sd = d / 33;
    const L = (a: number, c: number, y: number): [number, number, number] => [a * sw, c * sd, y0 + (y - 9.03) * k];
    hall(x, z, y0, w, d, y0 + (19.0 - 9.03) * k,
      [L(35.5, 21.5, 19.4), L(33.6, 19.6, 20.4), L(30.5, 16.5, 22.6)],
      [28.5 * sw, y0 + (25.4 - 9.03) * k, 14.5 * sd],
      [L(33.5, 19.5, 25.1), L(31.6, 17.6, 26.1), L(28.2, 14.2, 28.2), L(24.8, 10.6, 30.2), L(21.6, 6.8, 31.9), L(18.8, 3.0, 33.3), L(17, 0.5, 34.0)],
      [33 * sw, y0 + (34.0 - 9.03) * k, y0 + (34.5 - 9.03) * k], y0 + (35.05 - 9.03) * k, bays, tiles);
  };

  // A double-eaved hall: plinth top y0; body (w x d) to y1; lower eave; upper
  // storey; upper hip roof. `up` lists the upper roof's levels, `low` the lower eave's.
  const hall = (x: number, z: number, y0: number, w: number, d: number, y1: number,
    low: Array<[number, number, number]>, up2: [number, number, number], up: Array<[number, number, number]>,
    ridge: [number, number, number], chiwenTop: number, bays: number, tiles: Tiles = 'yellow') => {
    if (s30) return;
    const [tHex, tAlt] = tileHex(tiles);
    // the timber frame: columns on the bay lines, front and back
    const colH = y1 - y0;
    for (let k = 0; k <= bays; k++) {
      const cx = x - w / 2 + (k / bays) * w;
      for (const side of [-1, 1]) b.box(cx, y0 + colH / 2, z + side * (d / 2 + 0.6), 0.95, colH, 0.95, walled ? FC_COLUMN : FC_TIMBER);
    }
    for (const side of [-1, 1]) b.box(x + side * (w / 2 + 0.6), y0 + colH / 2, z, 0.95, colH, 0.95, walled ? FC_COLUMN : FC_TIMBER);
    if (!walled) {
      // tie beams across the top of the frame
      b.box(x, y1 - 0.4, z, w + 2, 0.8, d + 2, FC_TIMBER);
      b.box(x, up2[1] - 0.4, z, up2[0] * 2, 0.8, up2[2] * 2, FC_TIMBER);
      return;
    }
    b.box(x, (y0 + y1) / 2, z, w, y1 - y0, d, FC_RED);
    // lattice doors across the front, a gilt-studded band above
    b.box(x, y0 + (y1 - y0) * 0.38, z + d / 2 + 0.05, w - 2, (y1 - y0) * 0.72, 0.2, FC_LATTICE);
    // painted brackets under the lower eave
    b.box(x, y1 + 0.5, z, w + 2.4, 1.0, d + 2.4, FC_BRACKET);
    b.roof(x, z, low, tHex, tAlt, 1.4 * (w / 60 + 0.3));
    // the upper storey (a clerestory under the second eave)
    const [uw, uy, ud] = up2;
    b.box(x, (low[low.length - 1][2] + uy) / 2, z, uw * 2, uy - low[low.length - 1][2], ud * 2, FC_RED);
    b.box(x, uy - 0.5, z, uw * 2 + 1.6, 1.0, ud * 2 + 1.6, FC_BRACKET_BLUE);
    if (!upperTiles) {
      b.roof(x, z, up, FC_BOARDS, FC_BOARDS, 1.4);
      return;
    }
    b.roof(x, z, up, tHex, tAlt, 1.6 * (w / 60 + 0.3));
    // the main ridge and its two dragon-headed ends (chiwen)
    const [rl, ry0, ry1] = ridge;
    b.box(x, (ry0 + ry1) / 2, z, rl, ry1 - ry0, 1.1, tAlt);
    for (const side of [-1, 1]) b.box(x + side * (rl / 2 - 0.4), (ry0 + chiwenTop) / 2, z, 1.2, chiwenTop - ry0, 2.0, tAlt);
  };

  /** A courtyard wall from (x0, z0) to (x1, z1), axis-aligned, under a yellow-tiled coping. */
  const wall = (x0: number, z0: number, x1: number, z1: number, h = 6, t = 1.6) => {
    const ns = Math.abs(z1 - z0) > Math.abs(x1 - x0);
    const len = ns ? Math.abs(z1 - z0) : Math.abs(x1 - x0);
    if (len < 0.5) return;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const hh = s30 ? h * 0.6 : h;
    b.box(cx, hh / 2, cz, ns ? t : len, hh, ns ? len : t, red);
    if (walled) b.box(cx, hh + 0.3, cz, ns ? t + 0.8 : len + 0.2, 0.6, ns ? len + 0.2 : t + 0.8, s90 ? FC_BOARDS : FC_YELLOW);
  };

  /** A wall with a gap of `gap` metres at `at` along it (for a gate). */
  const wallGap = (x0: number, z0: number, x1: number, z1: number, at: number, gap: number, h = 6) => {
    if (Math.abs(z1 - z0) > Math.abs(x1 - x0)) {
      wall(x0, z0, x0, at - gap / 2, h); wall(x0, at + gap / 2, x1, z1, h);
    } else {
      wall(x0, z0, at - gap / 2, z0, h); wall(at + gap / 2, z0, x1, z1, h);
    }
  };

  /** A long, low range of rooms (a gallery) between two points, axis-aligned. */
  const gallery = (x0: number, z0: number, x1: number, z1: number, deep = 9, h = 4.6) => {
    const ns = Math.abs(z1 - z0) > Math.abs(x1 - x0);
    const len = ns ? Math.abs(z1 - z0) : Math.abs(x1 - x0);
    minorHall((x0 + x1) / 2, (z0 + z1) / 2, ns ? deep : len, ns ? len : deep, h, { plinth: 0.7, kind: 'hip', overhang: 1.2, lift: 0 });
  };

  /**
   * A walled courtyard palace (the pattern of the six East and West Palaces):
   * a gate in the south wall, a front hall and a rear hall of five bays, and
   * side halls of three bays facing the front court.
   */
  const courtyard = (cx: number, cz: number, w: number, d: number, o: { tiles?: Tiles; gateSide?: 'S' | 'E' | 'W' } = {}) => {
    const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2; // z0 north, z1 south
    const side = o.gateSide ?? 'S';
    if (side === 'S') wallGap(x0, z1, x1, z1, cx, 6); else wall(x0, z1, x1, z1);
    wall(x0, z0, x1, z0);
    if (side === 'W') wallGap(x0, z0, x0, z1, cz + d * 0.2, 6); else wall(x0, z0, x0, z1);
    if (side === 'E') wallGap(x1, z0, x1, z1, cz + d * 0.2, 6); else wall(x1, z0, x1, z1);
    const fw = Math.min(28, w * 0.55), rw = Math.min(26, w * 0.5);
    minorHall(cx, cz - d * 0.02, fw, Math.min(14, d * 0.26), 5.2, { tiles: o.tiles, plinth: 1.1 });
    minorHall(cx, z0 + d * 0.17, rw, Math.min(12, d * 0.22), 4.6, { tiles: o.tiles });
    for (const sx of [-1, 1]) minorHall(cx + sx * w * 0.32, cz + d * 0.22, Math.min(8, w * 0.16), Math.min(14, d * 0.24), 4.0, { tiles: o.tiles, kind: 'hip' });
    if (side === 'S') minorHall(cx, z1, 7, 4, 3.6, { tiles: o.tiles, plinth: 0.5 });
  };

  /** A gate tower on a brick platform pierced by passages (the four great gates). */
  const gateTower = (x: number, z: number, along: 'EW' | 'NS', pw: number, pd: number, ph: number, bw: number, bd: number, top: number) => {
    const ew = along === 'EW';
    const W = ew ? pw : pd, D = ew ? pd : pw;
    const h = s30 ? ph * 0.6 : ph;
    b.box(x, h / 2, z, W, h, D, red);
    b.box(x, 0.6, z, W + 0.4, 1.2, D + 0.4, FC_MARBLE_SHADE);
    if (!s30) {
      b.box(x, ph + 0.5, z, W, 1.0, D, FC_MARBLE_SHADE);
      // three passages through, both faces
      for (const o of [-1, 0, 1]) for (const f of [-1, 1]) {
        if (ew) b.box(x + o * pw * 0.18, 3.6, z + f * (pd / 2 + 0.05), o ? 4.2 : 5.2, 7.2, 0.2, FC_DOOR);
        else b.box(x + f * (pd / 2 + 0.05), 3.6, z + o * pw * 0.18, 0.2, 7.2, o ? 4.2 : 5.2, FC_DOOR);
      }
    }
    const y0 = ph + 1.0;
    doubleHall(x, z, y0, ew ? bw : bd, ew ? bd : bw, top - y0, 5);
  };

  // ——————————————————— the moat, walls and corner towers ———————————————————

  // The moat (Tongzi He): 52 m of water 20 m outside the wall's foot, stone-banked.
  const mIn = WALL_FOOT / 2 + MOAT_GAP, mOut = mIn + MOAT_W;
  const water = (x0: number, z0: number, x1: number, z1: number) => {
    const ref: V3 = [(x0 + x1) / 2, -50, (z0 + z1) / 2];
    b.quad([x0, 0.5, z0], [x1, 0.5, z0], [x1, 0.5, z1], [x0, 0.5, z1], FC_WATER, ref);
    // the stone banks, a low kerb each side
    if (Math.abs(x1 - x0) > Math.abs(z1 - z0)) {
      for (const zz of [z0, z1]) b.box((x0 + x1) / 2, 0.6, zz, Math.abs(x1 - x0), 1.2, 1.2, FC_MARBLE_SHADE);
    } else {
      for (const xx of [x0, x1]) b.box(xx, 0.6, (z0 + z1) / 2, 1.2, 1.2, Math.abs(z1 - z0), FC_MARBLE_SHADE);
    }
  };
  const { n: WN, s: WS, e: WE, w: WW } = FC_WALL;
  water(WW - mOut, WN - mOut, WE + mOut, WN - mIn); // north, corner to corner
  water(WW - mOut, WN - mIn, WW - mIn, WS + mIn); // west
  water(WE + mIn, WN - mIn, WE + mOut, WS + mIn); // east
  // south: either side of the Meridian Gate's forecourt, which crosses it
  water(WW - mOut, WS + mIn, -66, WS + mOut);
  water(66, WS + mIn, WE + mOut, WS + mOut);

  // The wall: 7.9 m, battered from 8.62 m to 6.66 m, a crenellated parapet outside.
  const wallRun = (x0: number, z0: number, x1: number, z1: number, outX: number, outZ: number) => {
    const ns = x0 === x1;
    const len = ns ? Math.abs(z1 - z0) : Math.abs(x1 - x0);
    const H = s30 ? WALL_H * 0.6 : WALL_H;
    const half = (t: number, y: number): V3[] => ns
      ? [[x0 - t / 2, y, z0], [x0 + t / 2, y, z0], [x0 + t / 2, y, z1], [x0 - t / 2, y, z1]]
      : [[x0, y, z0 - t / 2], [x1, y, z0 - t / 2], [x1, y, z0 + t / 2], [x0, y, z0 + t / 2]];
    b.hex8([...half(WALL_FOOT, 0), ...half(WALL_TOP, H)], red, s30 ? FC_BRICK : FC_PAVE);
    if (s30) return;
    // merlons along the outer edge, one every 5 m; a low parapet along the inner
    const n = Math.floor(len / 5);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const px = ns ? x0 + outX * (WALL_TOP / 2 - 0.35) : x0 + (x1 - x0) * t;
      const pz = ns ? z0 + (z1 - z0) * t : z0 + outZ * (WALL_TOP / 2 - 0.35);
      b.box(px, H + 0.85, pz, ns ? 0.7 : 2.6, 1.7, ns ? 2.6 : 0.7, red);
    }
    const ix = ns ? x0 - outX * (WALL_TOP / 2 - 0.25) : (x0 + x1) / 2, iz = ns ? (z0 + z1) / 2 : z0 - outZ * (WALL_TOP / 2 - 0.25);
    b.box(ix, H + 0.45, iz, ns ? 0.5 : len, 0.9, ns ? len : 0.5, red);
  };
  // gaps for the gates: Meridian (south, its platform), Divine Might (north), East and West Glorious
  const GZ = WS; // the Meridian Gate's platform sits on the south wall
  const DH_Z = 258; // the East and West Glorious Gates (Wikidata: 241 and 275 m south; drawn opposite, at their mean)
  wallRun(WW, WN, -36, WN, 0, -1); wallRun(36, WN, WE, WN, 0, -1);
  wallRun(WW, WS, -63, WS, 0, 1); wallRun(63, WS, WE, WS, 0, 1);
  for (const [x, o] of [[WW, -1], [WE, 1]] as const) {
    wallRun(x, WN, x, DH_Z - 30, o, 0);
    wallRun(x, DH_Z + 30, x, WS, o, 0);
  }

  // The four corner towers: a cross-shaped pavilion of many gables, ~27.5 m to the finial.
  const cornerTower = (x: number, z: number) => {
    const y0 = WALL_H;
    if (s30) return;
    b.box(x, y0 + 0.3, z, 22, 0.6, 22, FC_MARBLE_SHADE);
    const col = walled ? FC_RED : FC_TIMBER;
    b.box(x, y0 + 2.6, z, 13, 4.4, 13, col); // the core
    for (const [ax, az] of [[1, 0], [0, 1]] as const) b.box(x, y0 + 2.8, z, ax ? 21 : 8, 4.6, az ? 21 : 8, col); // the four porches
    if (!walled) return;
    const [t, alt] = s90 ? [FC_BOARDS, FC_BOARDS] : [FC_YELLOW, FC_YELLOW_COURSE];
    // the porches' hip-and-gable roofs, crossing
    b.roof(x, z, roofLevels(12, 5.2, y0 + 5.2, 3.6, 'xieshan'), t, alt, 0.6);
    b.roof(x, z, roofLevels(5.2, 12, y0 + 5.2, 3.6, 'xieshan'), t, alt, 0.6);
    // the core's middle eave, then its upper crossing roofs
    b.box(x, y0 + 9.6, z, 10, 3.6, 10, FC_RED);
    b.roof(x, z, roofLevels(7.6, 7.6, y0 + 9.4, 1.2, 'hip').slice(0, 3), t, alt, 0.5);
    b.box(x, y0 + 12.0, z, 9, 2.4, 9, FC_RED);
    if (s90) return;
    b.roof(x, z, roofLevels(7.4, 3.8, y0 + 13.0, 5.6, 'xieshan'), t, alt, 0.5);
    b.roof(x, z, roofLevels(3.8, 7.4, y0 + 13.0, 5.6, 'xieshan'), t, alt, 0.5);
    if (upperTiles) b.lathe([[0.55, y0 + 18.4], [0.8, y0 + 18.8], [0.55, y0 + 19.2], [0.12, y0 + 19.6], [0, y0 + 19.6]], FC_GILT, 10, x, z);
  };
  for (const [x, z] of [[WW, WN], [WE, WN], [WW, WS], [WE, WS]] as const) cornerTower(x, z);

  // ——————————————————— the four gates ———————————————————

  // The Meridian Gate (Wumen): the U-shaped red platform, its double-eaved
  // tower (37.95 m) and four corner pavilions on the wings.
  const PH = 12; // the platform: 12 m of red wall
  const platform = (x: number, z: number, w: number, d: number) => {
    const h = s30 ? PH * 0.6 : PH;
    b.box(x, h / 2, z, w, h, d, red);
    b.box(x, 0.6, z, w + 0.4, 1.2, d + 0.4, FC_MARBLE_SHADE); // a stone footing course
    if (!s30) b.box(x, PH + 0.5, z, w, 1.0, d, FC_MARBLE_SHADE); // a stone coping
  };
  platform(0, GZ, 126, 36);
  for (const side of [-1, 1]) platform(side * 50, GZ + 18 + 46, 26, 92);
  if (!s30) {
    for (const [x, w] of [[0, 6], [-13, 4.6], [13, 4.6]] as const) {
      b.box(x, 4.4, GZ + 18.05, w, 8.8, 0.2, FC_DOOR);
      b.box(x, 4.4, GZ - 18.05, w, 8.8, 0.2, FC_DOOR);
    }
    for (const side of [-1, 1]) b.box(side * 36.95, 3.8, GZ + 30, 0.2, 7.6, 4.2, FC_DOOR);
  }
  const Y = PH + 1;
  b.box(0, Y + 0.4, GZ, 64, 0.8, 30, FC_MARBLE); // the gate tower's plinth
  hall(0, GZ, Y + 0.8, 58, 23, 22.0,
    [[34, 17, 21.8], [32, 15, 22.8], [29.5, 12.5, 24.8]],
    [27.5, 27.4, 10.5],
    [[33, 16, 27.2], [31, 14, 28.2], [27.5, 10.5, 30.4], [24, 7, 32.6], [21, 3.6, 34.8], [19, 0.5, 36.0]],
    [36, 36.0, 37.0], 37.95, 9);
  if (framed) {
    for (const side of [-1, 1]) {
      for (const z of [GZ + 26, GZ + 102]) {
        const x = side * 50;
        b.box(x, Y + 0.4, z, 17, 0.8, 17, FC_MARBLE);
        b.box(x, Y + 0.8 + 3.2, z, 13, 6.4, 13, walled ? FC_RED : FC_TIMBER);
        if (walled) b.box(x, Y + 7.7, z, 14.6, 1.0, 14.6, FC_BRACKET);
        if (walled) b.roof(x, z, [[10, 10, Y + 7.6], [9, 9, Y + 8.4], [7, 7, Y + 10.0], [4.6, 4.6, Y + 11.6], [1.5, 1.5, Y + 13.0], [0.4, 0.4, Y + 13.4]], upperTiles || s90 ? FC_YELLOW : FC_BOARDS, upperTiles || s90 ? FC_YELLOW_COURSE : FC_BOARDS, 0.9);
      }
      const x = side * 50, z0 = GZ + 34.5, z1 = GZ + 93.5, gz = (z0 + z1) / 2, gl = z1 - z0;
      b.box(x, Y + 2.8, gz, 8, 5.6, gl, walled ? FC_RED : FC_TIMBER);
      if (walled) {
        const roofHex = upperTiles || s90 ? FC_YELLOW : FC_BOARDS;
        b.quad([x - 5.5, Y + 5.4, z0], [x - 5.5, Y + 5.4, z1], [x, Y + 8.4, z1], [x, Y + 8.4, z0], roofHex, [x, Y - 50, gz]);
        b.quad([x + 5.5, Y + 5.4, z0], [x + 5.5, Y + 5.4, z1], [x, Y + 8.4, z1], [x, Y + 8.4, z0], roofHex, [x, Y - 50, gz]);
      }
    }
  }

  // The Gate of Divine Might (Shenwumen), north: ~31 m, double-eaved, on a 10 m platform.
  gateTower(0, WN, 'EW', 72, 30, 10, 40, 16, 31);
  // The East and West Glorious Gates (Donghuamen, Xihuamen): the same pattern, a little smaller (height approximate).
  gateTower(WE, DH_Z, 'NS', 60, 26, 9.5, 36, 14, 30);
  gateTower(WW, DH_Z, 'NS', 60, 26, 9.5, 36, 14, 30);

  // ——————————————————— the Outer Court ———————————————————

  // The three great halls on one three-tier white marble terrace, 8.13 m.
  // Drawn as a plain rectangle (the real one is waisted, like the character 工).
  const TS = 58, TN = -155, TZ = (TS + TN) / 2, TD = TS - TN;
  const TIERS: Array<[number, number, number, number]> = [[130, TD, 0, 2.71], [118, TD - 12, 2.71, 5.42], [106, TD - 24, 5.42, 8.13]];
  for (const [w, d, y0, y1] of TIERS) {
    b.box(0, (y0 + y1) / 2, TZ, w, y1 - y0, d, FC_MARBLE);
    if (s30) continue;
    for (const side of [-1, 1]) {
      b.box(0, y1 + 0.55, TZ + side * (d / 2 - 0.3), w - 0.6, 1.1, 0.35, FC_MARBLE_SHADE);
      b.box(side * (w / 2 - 0.3), y1 + 0.55, TZ, 0.35, 1.1, d - 0.6, FC_MARBLE_SHADE);
    }
  }
  for (const dir of [1, -1]) {
    const edge = dir > 0 ? TS : TN;
    for (const x of [-14, 0, 14]) {
      for (let k = 0; k < 9; k++) {
        const h = 8.13 * (1 - k / 9), zz = edge + dir * (14 - (k + 0.5) * (14 / 9) + 0.01);
        b.box(x, h / 2, zz, x === 0 ? 8 : 7, h, 14 / 9, x === 0 ? FC_MARBLE_SHADE : FC_MARBLE);
      }
    }
  }
  b.box(0, 8.13 + 0.45, 0, 66, 0.9, 39, FC_MARBLE); // the Hall of Supreme Harmony's own plinth
  hall(0, 0, 9.03, 60, 33, 19.0,
    [[35.5, 21.5, 19.4], [33.6, 19.6, 20.4], [30.5, 16.5, 22.6]],
    [28.5, 25.4, 14.5],
    [[33.5, 19.5, 25.1], [31.6, 17.6, 26.1], [28.2, 14.2, 28.2], [24.8, 10.6, 30.2], [21.6, 6.8, 31.9], [18.8, 3.0, 33.3], [17, 0.5, 34.0]],
    [33, 34.0, 34.5], 35.05, 10);

  // The Hall of Central Harmony: a square hall, 5 bays a side, one pyramidal roof, a gilt finial.
  const ZZ = -65, ZY = 9.03;
  b.box(0, 8.13 + 0.45, ZZ, 28, 0.9, 28, FC_MARBLE);
  if (framed) {
    for (let i = 0; i <= 5; i++) {
      for (const side of [-1, 1]) {
        const t = -12 + (i / 5) * 24;
        b.box(t, ZY + 3.75, ZZ + side * 12.6, 0.8, 7.5, 0.8, walled ? FC_COLUMN : FC_TIMBER);
        b.box(side * 12.6, ZY + 3.75, ZZ + t, 0.8, 7.5, 0.8, walled ? FC_COLUMN : FC_TIMBER);
      }
    }
    if (walled) {
      b.box(0, ZY + 3.75, ZZ, 23, 7.5, 23, FC_LATTICE);
      b.box(0, ZY + 8.0, ZZ, 26, 1.0, 26, FC_BRACKET);
      const tiled = upperTiles || s90;
      b.roof(0, ZZ, [[16, 16, ZY + 8.3], [15, 15, ZY + 9.1], [12.5, 12.5, ZY + 11.2], [9.5, 9.5, ZY + 13.4], [6.2, 6.2, ZY + 15.4], [2.8, 2.8, ZY + 17.0], [0.6, 0.6, ZY + 17.6]],
        tiled ? FC_YELLOW : FC_BOARDS, tiled ? FC_YELLOW_COURSE : FC_BOARDS, 1.0);
      if (upperTiles) b.box(0, ZY + 18.6, ZZ, 1.4, 2.0, 1.4, FC_GILT);
    } else {
      b.box(0, ZY + 7.2, ZZ, 26, 0.6, 26, FC_TIMBER);
    }
  }

  // The Hall of Preserving Harmony: 9 bays, double-eaved, ~29.5 m in all.
  const BZ = -127, BH = 5.63;
  b.box(0, 8.13 + 0.45, BZ, 52, 0.9, 27, FC_MARBLE);
  hall(0, BZ, 9.03, 46, 20, 12.0 + BH,
    [[27, 14, 12.4 + BH], [25.5, 12.5, 13.3 + BH], [23.5, 10.5, 15.2 + BH]],
    [22, 17.6 + BH, 9],
    [[26, 13, 17.4 + BH], [24.5, 11.5, 18.3 + BH], [21.5, 8.6, 19.9 + BH], [18.6, 5.6, 21.4 + BH], [16.2, 2.4, 22.6 + BH], [15, 0.4, 23.1 + BH]],
    [29, 23.1 + BH, 23.5 + BH], 23.8 + BH, 9);

  // The Gate of Supreme Harmony, 213 m south of the hall (Wikidata): 9 bays,
  // double-eaved, ~23.8 m, on a 3.4 m marble platform.
  const TM = 213;
  b.box(0, 1.7, TM, 64, 3.4, 34, FC_MARBLE);
  if (!s30) for (const side of [-1, 1]) b.box(0, 3.4 + 0.5, TM + side * 16.7, 63, 1.0, 0.35, FC_MARBLE_SHADE);
  for (const side of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const h = 3.4 * (1 - k / 4);
      b.box(0, h / 2, TM + side * (17 + (k + 0.5) * 1.5), 16, h, 1.5, FC_MARBLE_SHADE);
    }
  }
  hall(0, TM, 3.4, 46, 20, 12.0,
    [[27, 14, 12.4], [25.5, 12.5, 13.3], [23.5, 10.5, 15.2]],
    [22, 17.6, 9],
    [[26, 13, 17.4], [24.5, 11.5, 18.3], [21.5, 8.6, 19.9], [18.6, 5.6, 21.4], [16.2, 2.4, 22.6], [15, 0.4, 23.1]],
    [29, 23.1, 23.5], 23.8, 9);
  // its two side gates (Gates of Luminous Virtue and Correct Conduct), in the ranges either side
  for (const sx of [-1, 1]) {
    gallery(sx * 34, TM, sx * 70, TM);
    minorHall(sx * 80, TM, 20, 11, 5.6, { plinth: 1.6 });
    gallery(sx * 90, TM, sx * 125, TM);
  }

  // The Meridian Gate's court: ranges east and west, with the Gates of
  // Blending Harmony (east) and Glorious Harmony (west) midway (Wikidata: 109-132 m out; drawn at ±125 m).
  const MC = (TM + GZ - 18) / 2;
  for (const sx of [-1, 1]) {
    gallery(sx * 125, TM + 6, sx * 125, MC - 12);
    minorHall(sx * 125, MC, 12, 22, 5.6, { plinth: 1.4 });
    gallery(sx * 125, MC + 12, sx * 125, GZ - 18);
    wall(sx * 63, GZ - 18, sx * 121, GZ - 18, 6);
  }

  // The Inner Golden Water River: a marble-banked channel across the court,
  // bowed toward the Meridian Gate (Wikidata puts it ~300 m south on the
  // axis), crossed by five bridges; then on east and west past the Halls of
  // Literary Glory and Martial Valour (that run is simplified).
  const RW = 10;
  const river = (x: number) => Math.abs(x) <= 125 ? 300 - 24 * (x / 125) ** 2 : 276;
  const riverPts: Array<[number, number]> = [];
  for (let i = 0; i <= 28; i++) {
    const x = -300 + (i / 28) * 600;
    riverPts.push([x, river(x)]);
  }
  for (let i = 0; i < riverPts.length - 1; i++) {
    const [x0, z0] = riverPts[i], [x1, z1] = riverPts[i + 1];
    const ref: V3 = [(x0 + x1) / 2, -50, (z0 + z1) / 2];
    b.quad([x0, 0.4, z0 - RW / 2], [x1, 0.4, z1 - RW / 2], [x1, 0.4, z1 + RW / 2], [x0, 0.4, z0 + RW / 2], FC_WATER, ref);
    if (s30) continue;
    for (const side of [-1, 1]) {
      const za = z0 + side * (RW / 2 + 0.3), zb = z1 + side * (RW / 2 + 0.3);
      b.hex8([[x0, 0, za - 0.3], [x1, 0, zb - 0.3], [x1, 0, zb + 0.3], [x0, 0, za + 0.3],
        [x0, 1.1, za - 0.3], [x1, 1.1, zb - 0.3], [x1, 1.1, zb + 0.3], [x0, 1.1, za + 0.3]], FC_MARBLE_SHADE, FC_MARBLE);
    }
  }
  if (!s30) {
    for (const x of [-26, -13, 0, 13, 26, -206, 206]) {
      const zc = river(x), w = x === 0 ? 7 : 5.5;
      b.box(x, 0.8, zc, w, 1.6, RW + 5, FC_MARBLE);
      for (const side of [-1, 1]) b.box(x + side * (w / 2 - 0.2), 2.1, zc, 0.35, 1.0, RW + 5, FC_MARBLE_SHADE);
    }
  }

  // The court of the Hall of Supreme Harmony: ranges round it (±117 m), with
  // the Belvederes of Embodying Benevolence (east) and Spreading
  // Righteousness (west) half-way along, and gates beside the terrace.
  for (const sx of [-1, 1]) {
    const x = sx * 117;
    gallery(x, TM - 6, x, 128);
    minorHall(x, 108, 14, 40, 9.5, { plinth: 1.6, rise: 6 }); // the two-storey belvedere (~25 m), drawn as one tall storey
    minorHall(x, 108, 10, 36, 5.0, { y0: 12.2, plinth: 0, rise: 5.5 });
    gallery(x, 88, x, -50);
    minorHall(x, -65, 11, 18, 5.4, { plinth: 1.2 }); // Middle Left / Right Gate
    gallery(x, -80, x, -160);
    wallGap(sx * 65, -160, sx * 117, -160, sx * 90, 10, 6);
    minorHall(sx * 90, -160, 12, 7, 4.4, { plinth: 0.8 }); // Rear Left / Right Gate
  }

  // The Hall of Literary Glory (east, Wikidata 206 m E, 176 m S) and the Hall
  // of Martial Valour (west, set opposite): a gate, a front hall joined by a
  // corridor to a rear hall (the 工 plan), all in a walled court.
  for (const sx of [-1, 1]) {
    const cx = sx * 206, cz = 176;
    wallGap(cx - 48, cz + 60, cx + 48, cz + 60, cx, 16);
    wall(cx - 48, cz - 60, cx + 48, cz - 60);
    wall(cx - 48, cz - 60, cx - 48, cz + 60);
    wall(cx + 48, cz - 60, cx + 48, cz + 60);
    minorHall(cx, cz + 60, 20, 9, 5, { plinth: 1.0 });
    minorHall(cx, cz + 8, 32, 18, 7.5, { plinth: 1.6 });
    if (s30) b.box(cx, 0.4, cz - 8, 6, 0.8, 14, FC_MARBLE_SHADE);
    else b.box(cx, 1.6 + 2.4, cz - 8, 6, 4.8, 14, walled ? FC_RED : FC_TIMBER);
    minorHall(cx, cz - 24, 24, 14, 6.0, { plinth: 1.2 });
    for (const s2 of [-1, 1]) minorHall(cx + s2 * 34, cz + 28, 9, 30, 4.4, { kind: 'hip' });
  }
  // The Pavilion of Literary Profundity (1774-76), the imperial library north
  // of the Hall of Literary Glory: black tiles, green trim, a pond in front.
  {
    const cx = 206, cz = 84;
    if (!building) {
      const ref: V3 = [cx, -50, cz + 19];
      b.quad([cx - 14, 0.4, cz + 15], [cx + 14, 0.4, cz + 15], [cx + 14, 0.4, cz + 23], [cx - 14, 0.4, cz + 23], FC_WATER, ref);
    }
    minorHall(cx, cz, 34, 15, 13.5, { plinth: 1.0, tiles: 'black', rise: 6, qing: true });
    if (!building) b.box(cx, 7.2, cz, 36.4, 0.8, 17.4, FC_GREEN_TILE); // the half-eave between its storeys
    wall(cx - 40, cz - 20, cx + 40, cz - 20);
  }

  // ——————————————————— the Inner Court ———————————————————

  // The square before the Gate of Heavenly Purity, with the Gates of
  // Prosperous Fortune (east) and Thriving Imperial Clan (west) at its ends.
  const QM = -218;
  for (const sx of [-1, 1]) {
    wallGap(sx * 112, -160, sx * 112, QM, -189, 8, 6);
    minorHall(sx * 112, -189, 10, 14, 5.0, { plinth: 1.0 });
    wall(sx * 112, QM, sx * 21, QM, 6.5);
    // the yellow-glazed screen walls splayed either side of the gate
    if (walled) b.obox(sx * 25, QM + 6, sx * 0.7, 0.7, 12, 1.4, 0, 6.5, upperTiles || s90 ? FC_YELLOW : FC_RED);
  }
  // the Grand Council's low rooms by the west end (Wikidata 84 m W, 196 m N)
  minorHall(-84, -197, 30, 6, 3.4, { plinth: 0.4, kind: 'hip' });
  // The Gate of Heavenly Purity: 5 bays, single hip-and-gable roof, on a marble platform.
  minorHall(0, QM, 32, 13, 8.5, { plinth: 1.8, rise: 7.5 });

  // The Inner Court's own enclosure: ranges either side (±58 m) to the Gate of Earthly Tranquility.
  const KM = -438;
  for (const sx of [-1, 1]) {
    gallery(sx * 58, QM, sx * 58, -290);
    minorHall(sx * 58, -300, 9, 14, 5.0, { plinth: 1.0 }); // the Gates of Solar and Lunar Essence
    gallery(sx * 58, -310, sx * 58, KM);
    wall(sx * 58, KM, sx * 6, KM, 6);
  }
  minorHall(0, KM, 14, 8, 5.2, { plinth: 0.9 }); // the Gate of Earthly Tranquility
  // a raised walk from the gate to the palace, then the one-tier terrace under the three rear halls
  b.box(0, 0.9, (QM + 7 - 292) / 2, 8, 1.8, -292 - (QM + 7), FC_MARBLE_SHADE);
  const IT = 2.0;
  b.box(0, IT / 2, -315, 72, IT, 46, FC_MARBLE); // under the Palace of Heavenly Purity, its dais in front
  b.box(0, IT / 2, -356, 32, IT, 36, FC_MARBLE); // the neck, under the Hall of Union
  b.box(0, IT / 2, -390, 66, IT, 32, FC_MARBLE); // under the Palace of Earthly Tranquility
  if (!s30) {
    for (const [w, d, z] of [[72, 46, -315], [66, 32, -390]] as const) {
      for (const sz of [-1, 1]) b.box(0, IT + 0.5, z + sz * (d / 2 - 0.3), w - 0.6, 1.0, 0.35, FC_MARBLE_SHADE);
    }
  }
  // The Palace of Heavenly Purity (Wikidata 321 m N): 9 bays, double-eaved, ~24 m (approximate).
  doubleHall(0, -321, IT + 0.4, 48, 22, 21.4, 9);
  // The Hall of Union (355 m N): a small square hall under a pyramidal roof and gilt finial.
  minorHall(0, -355, 15, 15, 7.0, { y0: IT, plinth: 0.5, kind: 'pyramid', rise: 7.5 });
  if (upperTiles) b.box(0, IT + 0.5 + 7.0 + 0.6 + 7.5 + 0.8, -355, 1.1, 1.6, 1.1, FC_GILT);
  // The Palace of Earthly Tranquility (389 m N): 9 bays, double-eaved, a little lower.
  doubleHall(0, -389, IT + 0.4, 44, 20, 19.2, 9);

  // The Imperial Garden: 130 x 82 m behind the Gate of Earthly Tranquility.
  const G0 = KM - 2, G1 = -522;
  wall(-65, G0, -65, G1); wall(65, G0, 65, G1);
  wallGap(-65, G1, 65, G1, 0, 8);
  minorHall(0, G1, 10, 6, 4.4, { plinth: 0.6 }); // the Gate of Compliance with Purity
  for (const sx of [-1, 1]) wall(sx * 65, G0, sx * 8, G0);
  if (!s30) {
    // the Hall of Imperial Peace, on the axis, in its own walled court
    minorHall(0, -492, 26, 14, 6.4, { plinth: 1.4, kind: 'hip', rise: 4.6 });
    // the Pavilions of Ten Thousand Springs (east) and a Thousand Autumns (west): square, cross-armed, round-roofed (drawn pyramidal)
    for (const sx of [-1, 1]) {
      minorHall(sx * 40, -468, 10, 10, 4.4, { plinth: 1.2, kind: 'pyramid', rise: 6 });
      minorHall(sx * 40, -468, 16, 5, 3.6, { plinth: 1.2, kind: 'xieshan', rise: 2.4 });
      minorHall(sx * 40, -468, 5, 16, 3.6, { plinth: 1.2, kind: 'xieshan', rise: 2.4 });
      // the pavilions over the pools (Floating Jade, Clarity and Auspiciousness)
      const ref: V3 = [sx * 50, -50, -453];
      b.quad([sx * 42, 0.4, -458], [sx * 58, 0.4, -458], [sx * 58, 0.4, -448], [sx * 42, 0.4, -448], FC_WATER, ref);
      minorHall(sx * 50, -453, 7, 7, 3.4, { plinth: 0.8, kind: 'xieshan' });
    }
    // the Hill of Accumulated Elegance (a rockery, NE) with the Imperial View Pavilion on top
    b.lathe([[11, 0], [9.5, 4], [7, 8.5], [4.5, 11.5], [0, 12]], FC_ROCK, 9, 52, -510);
    minorHall(52, -510, 5, 5, 2.8, { y0: 12, plinth: 0.3, kind: 'pyramid', rise: 3 });
  }
  // Old cypresses through the garden.
  if (!s30) {
    for (let i = 0; i < 26; i++) {
      const tx = -58 + ((i * 37) % 116), tz = G0 - 6 - ((i * 23) % 70);
      if (Math.abs(tx) < 16) continue;
      b.box(tx, 2.6, tz, 3.4, 5.2, 3.4, FC_TREE);
    }
  }

  // The six East Palaces and six West Palaces: walled courtyards about 50 m
  // square in two columns of three, either side of the Inner Court. Yanxi
  // (east, south-east) and Gathered Elegance (west, north) are on Wikidata.
  for (const sx of [-1, 1]) for (const cx of [95, 155]) for (const cz of [-330, -385, -440]) courtyard(sx * cx, cz, 50, 50);

  // South of them: the Hall of Ancestral Worship (east, Wikidata 185 m E) and
  // the Palace of Abstinence; the Hall of Mental Cultivation (west, Wikidata
  // 108 m W, 274 m N), where the Qing emperors lived from 1723.
  courtyard(185, -258, 66, 80); // the Hall of Ancestral Worship
  courtyard(124, -262, 40, 64); // the Palace of Accumulated Fortune (Yuqing; Wikidata, calibrated)
  courtyard(82, -262, 36, 56); // the Palace of Abstinence
  {
    const cx = -108, cz = -265;
    wallGap(cx - 42, cz + 36, cx + 42, cz + 36, cx, 8); wall(cx - 42, cz - 36, cx + 42, cz - 36);
    wall(cx - 42, cz - 36, cx - 42, cz + 36); wall(cx + 42, cz - 36, cx + 42, cz + 36);
    minorHall(cx, cz - 6, 36, 16, 6.2, { plinth: 1.2 }); // the hall (front), joined to its rear hall
    if (s30) b.box(cx, 0.4, cz - 19, 6, 0.8, 10, FC_MARBLE_SHADE);
    else b.box(cx, 1.2 + 2.2, cz - 19, 6, 4.4, 10, walled ? FC_RED : FC_TIMBER);
    minorHall(cx, cz - 27, 30, 10, 5.0, { plinth: 1.0 });
    minorHall(cx, cz + 36, 9, 5, 4.0, { plinth: 0.6 }); // the Gate of Mental Cultivation
  }
  // North of the six palaces: the Five Eastern Lodges and, west, the Palace of
  // Double Glory and the Garden of Established Happiness (approximate).
  for (let i = 0; i < 5; i++) courtyard(78 + i * 21, -505, 19, 56, { tiles: 'green' });
  courtyard(-150, -505, 50, 56); // the Palace of Double Glory (Wikidata, calibrated)
  courtyard(-102, -505, 40, 56); // the Studio of Fresh Fragrance, east of it
  courtyard(-205, -505, 50, 56); // the Garden of Established Happiness, west of it
  // The Archery Pavilion (east of the square before the Gate of Heavenly Purity) in its open ground.
  minorHall(215, -175, 34, 18, 6.4, { plinth: 1.4 });

  // The west side: the Palaces of Compassion and Tranquility, and of
  // Longevity and Health (the empress dowagers'), the Garden of Compassion and
  // Tranquility, the Palace of Peaceful Longevity and the Hall of Flourishing
  // Splendour. All placed from the plan.
  {
    const cx = -232, cz = -215;
    wallGap(cx - 40, cz + 60, cx + 40, cz + 60, cx, 10); wall(cx - 40, cz - 60, cx + 40, cz - 60);
    wall(cx - 40, cz - 60, cx - 40, cz + 60); wall(cx + 40, cz - 60, cx + 40, cz + 60);
    minorHall(cx, cz + 60, 22, 10, 5.6, { plinth: 1.2 });
    doubleHall(cx, cz + 6, 1.8, 36, 18, 16.5, 7); // the Palace of Compassion and Tranquility
    minorHall(cx, cz - 38, 30, 12, 5.0);
    for (const s2 of [-1, 1]) minorHall(cx + s2 * 30, cz + 32, 9, 24, 4.2, { kind: 'hip' });
  }
  courtyard(-305, -235, 50, 110); // the Palace of Longevity and Health
  {
    const cx = -232, cz = -105; // the Garden of Compassion and Tranquility, south of its palace
    wall(cx - 40, cz - 30, cx + 40, cz - 30); wall(cx - 40, cz + 30, cx + 40, cz + 30);
    wall(cx - 40, cz - 30, cx - 40, cz + 30); wall(cx + 40, cz - 30, cx + 40, cz + 30);
    minorHall(cx, cz - 4, 18, 18, 5.4, { plinth: 1.6, kind: 'xieshan' }); // the Pavilion of Approaching the Stream (simplified)
    if (!s30) for (let i = 0; i < 10; i++) b.box(cx - 32 + ((i * 29) % 64), 2.6, cz - 24 + ((i * 17) % 48), 3.2, 5.2, 3.2, FC_TREE);
  }
  courtyard(-270, -385, 80, 80); // the Palace of Peaceful Longevity
  courtyard(-280, -495, 80, 64); // the Hall of Flourishing Splendour
  // The Hall of Martial Valour's neighbours: the Hall of the South Wind (SW
  // corner) and the Imperial Household Department's courts (approximate).
  courtyard(-275, 330, 60, 60); // the Hall of the South Wind (Wikidata, calibrated)
  courtyard(-305, 150, 80, 90);

  // The east side: the Southern Three Lodges (green-tiled, the princes'; Wikidata, calibrated), north-east of the Hall of Literary Glory.
  for (let i = 0; i < 3; i++) courtyard(255 + i * 32, -60, 30, 70, { tiles: 'green' });

  // The Palace of Tranquil Longevity (Ningshou), built for Qianlong's
  // retirement in 1771-76 (Wikidata gives 1771): a walled palace within the
  // palace, 112 m wide, from the Nine Dragon Wall north to the outer wall.
  const NX = 310, NX0 = 254, NX1 = 366, NZ0 = -185, NZ1 = -560;
  wallGap(NX0, NZ0, NX1, NZ0, NX, 12, 7);
  wall(NX0, NZ1, NX1, NZ1, 7);
  wall(NX0, NZ0, NX0, NZ1, 7);
  wall(NX1, NZ0, NX1, NZ1, 7);
  minorHall(NX, NZ0, 20, 9, 6.0, { plinth: 1.0 }); // the Gate of Imperial Supremacy
  if (!building) {
    // The Nine Dragon Wall (1771-72): a glazed screen 29.4 m long and 3.5 m tall, facing the gate.
    b.box(NX, 0.4, NZ0 + 23, 30.4, 0.8, 2.4, FC_MARBLE_SHADE);
    b.box(NX, 0.8 + 1.75, NZ0 + 23, 29.4, 3.5, 1.4, FC_BRACKET_BLUE);
    b.box(NX, 0.8 + 3.5 + 0.35, NZ0 + 23, 30.6, 0.7, 2.2, FC_YELLOW);
  }
  wallGap(NX0, -235, NX1, -235, NX, 10, 6);
  minorHall(NX, -235, 26, 11, 6.4, { plinth: 1.6 }); // the Gate of Tranquil Longevity
  b.box(NX, 1.0, -290, 52, 2.0, 40, FC_MARBLE);
  doubleHall(NX, -286, 2.4, 40, 18, 18.6, 9); // the Hall of Imperial Supremacy
  minorHall(NX, -332, 36, 16, 6.6, { y0: 2.0, plinth: 0.4 }); // the Palace of Tranquil Longevity (Wikidata)
  wall(NX0, -360, NX1, -360, 6);
  // The northern part in three strips: the Qianlong Garden (west), the halls on the axis, the theatre (east).
  for (let i = 0; i < 4; i++) {
    const gz = -380 - i * 42;
    wall(NX0, gz - 18, NX0 + 34, gz - 18, 5);
    minorHall(NX0 + 17, gz, 14 - i, 10, 4.2, { plinth: 0.8, kind: i % 2 ? 'pyramid' : 'xieshan' });
    if (!s30) for (let k = 0; k < 3; k++) b.box(NX0 + 6 + k * 11, 2.4, gz + 12, 3, 4.8, 3, FC_TREE);
  }
  minorHall(NX, -395, 34, 16, 7.0, { plinth: 1.2 }); // the Hall of Mental Cultivation (Ningshou)
  minorHall(NX, -440, 34, 16, 7.4, { plinth: 1.2 }); // the Hall of Joyful Longevity
  minorHall(NX, -485, 30, 14, 6.0, { plinth: 1.0 }); // the Hall of Harmonious Pleasure
  minorHall(NX, -530, 28, 12, 7.0, { plinth: 1.0 }); // the Pavilion of Prospect (two storeys, drawn as one)
  // The Pavilion of Cheerful Melodies: the three-storey theatre (~21 m, approximate).
  {
    const tx = 346, tz = -390; // Wikidata (calibrated): 328 m E, 383 m N
    minorHall(tx, tz, 16, 16, 5.6, { plinth: 1.0, kind: 'hip', rise: 1.6 });
    minorHall(tx, tz, 14, 14, 4.6, { y0: 9.2, plinth: 0, kind: 'hip', rise: 1.4 });
    minorHall(tx, tz, 12, 12, 4.0, { y0: 16.0, plinth: 0, kind: 'xieshan', rise: 3.6 });
    minorHall(tx, tz - 28, 18, 10, 6.0, { plinth: 1.0 });
  }

  return b.done();
}
