/**
 * operaHouseDims.ts — the plan and heights behind the Sydney Opera House model
 * (components/operaHouse.ts), in TRUE METRES about its placement pin
 * (-33.8568, 151.2153): x = east, z = south, y = up from the broadwalk.
 *
 * MEASURED. The podium outline, the three shell groups' axes, and each shell's
 * springing point, tip and back edge in plan: OpenStreetMap relation 9596872
 * and its building parts, © OpenStreetMap contributors (ODbL), read from the
 * Overture Maps copy (release 2026-12-16.0). The Monumental Steps' run (17.5 m)
 * is OSM's steps way down from the podium's south edge.
 * PUBLISHED. Every shell is cut from a sphere of 75.2 m radius; the highest
 * roof point is 67 m above the sea, the site about 4 m (Wikipedia).
 * JUDGED. The heights of every other shell, the podium's two levels, the side
 * shells' arches and the glass walls' slopes.
 */
import type { MonumentFit } from './monumentFit';

export type Pt = readonly [number, number];

/** Radius of the one sphere every shell is cut from (m). */
export const SPHERE_R = 75.2;
/** The highest shell tip above the broadwalk: 67 m above the sea, less the site's 4 m. */
export const TOP_M = 63;
/** Podium levels above the broadwalk (judged). */
export const DECK_LOWER = 8.2;
export const DECK_UPPER = 10.4;
/** The Monumental Steps, below the podium's south edge: run (OSM) and number of risers (judged). */
export const STEPS_RUN = 17.5;
export const STEPS_N = 48;

/** The podium's outline (OSM relation 9596872, outer ring), clockwise from the west. */
export const PODIUM: readonly Pt[] = [
  [-69.9, 60.7], [-74.7, 80.5], [-80.8, 105.6], [-77, 106.5], [-36.5, 116], [3.1, 125.4], [5.3, 117.6], [8.8, 102.8],
  [18.2, 105], [21, 94.1], [24.1, 82.5], [38.3, 23.2], [47.8, 9.9], [54.5, -18.6], [51.2, -22.4], [47.7, -24.8],
  [43.6, -27.4], [38.7, -29.6], [33.8, -31.6], [27.4, -33], [23, -33.2], [19.7, -33.6], [4.7, -14], [0.2, -15.2],
  [-0.7, -22.1], [-1.7, -29.2], [1.8, -29.7], [1.1, -38.2], [-0.7, -48.7], [-8.9, -51.6], [-19.1, -54],
  [-25.4, -54.7], [-32.1, -54.9], [-38.7, -54.4], [-44.4, -53.5], [-51.2, -52.2], [-55.4, -50.7], [-57.8, -40.1],
  [-59.6, -32.2], [-54.4, -31.1], [-59.3, -12.7], [-56.2, 3], [-59.4, 16.5], [-63.3, 32.7], [-68.7, 55.6],
];
/** The top of the Monumental Steps: the podium's straight south edge. */
export const STEPS_TOP: readonly [Pt, Pt] = [[-80.8, 105.6], [3.1, 125.4]];

/**
 * One main shell, in its hall's own frame: s metres south along the axis, x
 * metres either side of it. Two mirrored halves spring from (±w, s) and meet
 * on the ridge, which runs from the tip down to the back.
 */
export interface Shell { w: number; s: number; tipS: number; tipY: number; backS: number; backY: number }
export interface Hall {
  name: string;
  /** Axis: its north end (x, z) and its compass bearing, looking north. */
  origin: Pt; bearing: number;
  /** The level the shells spring from. */
  deck: number;
  /** North to south. All but the last open north to the harbour; the last opens south. */
  shells: readonly Shell[];
  /** Where the side shells between the back-to-back pair crease: x, s, y. */
  crease: readonly [number, number, number];
  /** Foot of the north and south glass walls: from the west side to the east side (x, s). */
  glassN: readonly Pt[]; glassS: readonly Pt[];
}

export const HALLS: readonly Hall[] = [
  {
    name: 'Concert Hall', origin: [-28.6, -48], bearing: 1.52, deck: DECK_UPPER,
    shells: [
      { w: 24.6, s: 15.5, tipS: -3.7, tipY: 36, backS: 23, backY: 28 },
      { w: 27.6, s: 36, tipS: 20.3, tipY: 47.5, backS: 44.6, backY: 36 },
      { w: 25.1, s: 56.4, tipS: 38.2, tipY: TOP_M, backS: 81.6, backY: 24 },
      { w: 15.2, s: 102.4, tipS: 120.4, tipY: 41, backS: 85.8, backY: 24 },
    ],
    crease: [21.7, 82, 18],
    glassN: [[-27.2, 7.9], [-23.8, 0.1], [-16.5, -1.7], [-8.9, -2.9], [0, -3.4], [8.9, -2.9], [16.5, -1.7], [23.8, 0.1], [27.2, 7.9]],
    glassS: [[15.6, 104], [12, 108.5], [6, 111.4], [0, 112.4], [-6, 111.4], [-12, 108.5], [-15.6, 104]],
  },
  {
    name: 'Joan Sutherland Theatre', origin: [38.6, -26], bearing: 24.2, deck: DECK_UPPER,
    shells: [
      { w: 19.2, s: 13.4, tipS: -1.7, tipY: 31, backS: 18.9, backY: 25 },
      { w: 21.2, s: 28.7, tipS: 17, tipY: 40.5, backS: 35, backY: 31.5 },
      { w: 18.9, s: 44.4, tipS: 31.2, tipY: 52, backS: 66, backY: 21.5 },
      { w: 11.4, s: 82, tipS: 95.7, tipY: 34, backS: 69.6, backY: 21.5 },
    ],
    crease: [15.9, 66.2, 16],
    glassN: [[-21, 8], [-18, 2.5], [-13, 0.2], [-6.5, -0.9], [0, -1.3], [6.5, -0.9], [13, 0.2], [18, 2.5], [21, 8]],
    glassS: [[11.8, 83.4], [8.6, 87], [4.4, 89], [0, 89.6], [-4.4, 89], [-8.6, 87], [-11.8, 83.4]],
  },
  {
    name: 'Bennelong Restaurant', origin: [-51.9, 60], bearing: 13.35, deck: DECK_LOWER,
    shells: [
      { w: 10.7, s: 9.8, tipS: -0.1, tipY: 20.5, backS: 15.3, backY: 15.6 },
      { w: 13.8, s: 24.2, tipS: 42.5, tipY: 26, backS: 15.7, backY: 15.6 },
    ],
    crease: [12, 16.4, 11.8],
    glassN: [[-10.2, 8.2], [-6.4, 4.3], [-3.2, 1.8], [0, 1], [3.2, 1.8], [6.4, 4.3], [10.2, 8.2]],
    glassS: [[13.2, 26], [10.2, 31.4], [5.8, 35.4], [0, 37.4], [-5.8, 35.4], [-10.2, 31.4], [-13.2, 26]],
  },
];

/** A hall-frame point (x, s) in site metres (x east, z south). */
export function hallToSite(h: Hall, x: number, s: number): Pt {
  const b = (h.bearing * Math.PI) / 180;
  return [h.origin[0] + x * Math.cos(b) - s * Math.sin(b), h.origin[1] + x * Math.sin(b) + s * Math.cos(b)];
}

/** Widest plan dimension (north to south, with the steps): what the export measures. */
const STEPS_FOOT_Z = STEPS_TOP[1][1] + STEPS_RUN * Math.cos(Math.atan2(19.8, 83.9));
export const OPERA_EXTENT_M = STEPS_FOOT_Z + 54.9;
export const OPERA_FIT: Pick<MonumentFit, 'widthM' | 'facingDeg'> = { widthM: OPERA_EXTENT_M, facingDeg: 0 };
