/**
 * atlantisVision.ts — "Plato's Atlantis, imagined" on the Richat (15 Oct 2026).
 *
 * Switching the vision on raises the sea with the EXISTING manual sea-level
 * engine (oceanDrain), in a short, FIXED number of steps — never a loop that
 * re-arms itself (the PR #4 freeze was an update re-triggering its own
 * repaint). oceanDrain already coalesces calls that arrive mid-repaint, so at
 * most `steps` repaints are ever asked for, and every timer is cancelled when
 * the vision is switched off or the visitor leaves.
 *
 * HONEST NUMBERS (measured on public/data/earth-elev-2048.png): the Richat sits
 * ~400 m up and ~530 km from today's coast. +200 m brings the Atlantic to
 * ~195 km away — far closer, but not to the door. The rivers, the moats and
 * the outflow that joins them to it are part of the imagined vision.
 */

import { CHUTE_FALLS, CHUTES } from './atlantisChutes';
import { FALLS, OUTFLOW, RIVERS, type Km } from './atlantisTerrain';

/** How far the vision raises the sea, metres vs today. */
export const ATLANTIS_SEA_M = 200;
/** Framing width (m) for the dive onto the city: the whole 16 km city, its
 * canal and the rivers coming in behind it. */
export const ATLANTIS_VIEW_M = 5600;
/** Looking down at 30°, lower than most sites, so the terraces show their height. */
export const ATLANTIS_PITCH_DEG = 30;
/** Every other monument hides beyond 80 km. The vision is a landscape 40 km
 * across with a 230 km river, so while it is on it shows from this far out. */
export const ATLANTIS_REVEAL_M = 420_000;
/** …and is loaded a little before it can be seen. */
export const ATLANTIS_LOAD_M = 450_000;

/** Is the camera near enough for the vision's own weather? From street level to
 * the whole landscape: below 1,200 km (the globe's zoom tier 3) with the ground
 * under the camera within ~600 km. NOT the span of the visible rectangle, which
 * balloons as soon as a tilted camera takes in the horizon. */
export const atlantisInView = (zoomTier: number, under: { lon: number; lat: number }): boolean =>
  zoomTier >= 3 && Math.hypot(under.lat - ATLANTIS_CENTRE.lat, under.lon - ATLANTIS_CENTRE.lon) < 6;

/**
 * The sea levels to step through, from `from` to `to` in `steps` even steps
 * (rounded to whole metres, no repeats, ending exactly on `to`). Empty when
 * there is nothing to do. Hard-capped at 24 steps.
 */
export function atlantisSeaSteps(from: number | null, to = ATLANTIS_SEA_M, steps = 10): number[] {
  const start = from ?? 0;
  const n = Math.max(1, Math.min(24, Math.floor(steps)));
  if (!Number.isFinite(start) || !Number.isFinite(to) || start >= to) return [];
  const out: number[] = [];
  for (let i = 1; i <= n; i++) {
    const m = Math.round(start + ((to - start) * i) / n);
    if (m !== 0 && m !== out[out.length - 1]) out.push(m);
  }
  if (out[out.length - 1] !== to) out.push(to);
  return out;
}

/**
 * THE WATERS — canal and outflow, northern rivers and the ring river that
 * joins them. Every course is a real valley or low gap in today's terrain,
 * traced by scripts/trace-atlantis-waters.py; that water runs in them, how wide
 * it is, and the join to the raised sea are OUR OWN INVENTION, NOT in Plato.
 *
 * One course is shared by the city model (components/atlantisCity.ts, out to
 * 12 km) and the ribbon draped on the terrain (from the moat to the coast), so
 * the two lie on the same line and there is no seam.
 *
 * Coast measured on public/data/earth-elev-2048.png (ocean-connected flood at
 * +200 m): the nearest raised shore lies almost due west, ~195 km away. The
 * outflow goes the long way: south-west through the pale groove that breaches
 * the outer ridge (387 m, its lowest point on that side), down the eastern flank of the long mesa, round its southern tip near
 * 20.75°N 11.6°W, then west. HONEST: past the plateau's edge (~100 km out) the
 * real ground stands ~130 m above the basin, so the last part is imagined as a
 * gorge. The truly downhill way is a ~400 km loop much further south.
 */
export const RAISED_COAST = { lat: 21.006, lon: -13.271 } as const;
/** The city's centre: the middle of the circle that best fits the Richat's
 * inner ridge (crest 6.5 km out all the way round). */
export const ATLANTIS_CENTRE = { lat: 21.121, lon: -11.4 } as const;
/** Compass bearing at which the canal leaves the city (the groove
 * at half past seven, where the outer ridge is breached). */
export const CANAL_BEARING = 228;
/** Outer edge of the outer moat, km: the city is 16 km across. */
export const CITY_KM = 8;
const KM_PER_DEG_LAT = 111.32;
const KX = KM_PER_DEG_LAT * Math.cos((ATLANTIS_CENTRE.lat * Math.PI) / 180);
/** Km east/north of the centre → [lon, lat]. */
export const toLonLat = ([e, n]: Km): [number, number] => [ATLANTIS_CENTRE.lon + e / KX, ATLANTIS_CENTRE.lat + n / KM_PER_DEG_LAT];
/** Straight-line distance from the city to the raised coast, km. */
export const COAST_KM = Math.hypot((RAISED_COAST.lon - ATLANTIS_CENTRE.lon) * KX, (RAISED_COAST.lat - ATLANTIS_CENTRE.lat) * KM_PER_DEG_LAT);

const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Catmull-Rom through the traced points: river bends, not corners. */
export function curve(pts: readonly Km[], per = 4): Km[] {
  const out: Km[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const p = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    for (let k = 0; k < per; k++) {
      const t = k / per;
      const at = (c: 0 | 1) => 0.5 * (2 * p[1][c] + (p[2][c] - p[0][c]) * t
        + (2 * p[0][c] - 5 * p[1][c] + 4 * p[2][c] - p[3][c]) * t * t
        + (3 * p[1][c] - p[0][c] - 3 * p[2][c] + p[3][c]) * t * t * t);
      out.push([at(0), at(1)]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** Bearing (radians, clockwise from north) of a course where it crosses the
 * circle `km` out. Only for the stretch by the city, where it runs outward. */
function bearingAt(course: readonly Km[], km: number): number {
  const line = [...course].sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
  let i = 1;
  while (i < line.length - 1 && Math.hypot(...line[i]) < km) i++;
  const r0 = Math.hypot(...line[i - 1]), r1 = Math.hypot(...line[i]);
  const t = Math.max(0, Math.min(1, (km - r0) / (r1 - r0 || 1)));
  const e = line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t;
  const n = line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t;
  return Math.atan2(e, n);
}
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const OUTFLOW_LINE = curve(OUTFLOW);
const OUTFLOW_NEAR = OUTFLOW_LINE.filter((p) => Math.hypot(...p) < 16);
const FEEDER_LINE = curve(RIVERS.northFeeder);
/** How far the outflow has swung clockwise of CANAL_BEARING, radians, `km` out. */
export const waterwayAngle = (km: number) => wrap(bearingAt(OUTFLOW_NEAR, km) - (CANAL_BEARING * Math.PI) / 180);
/** The same for the due-north feeder that fills the moat. */
export const feederAngle = (km: number) => wrap(bearingAt(FEEDER_LINE, km) - (CANAL_BEARING * Math.PI) / 180);
/** Width of the northern feeder's open water, km. */
export const FEEDER_KM = 0.3;

// Width in km at each distance ALONG the outflow from the centre: the ship
// canal, then a river as wide as the Nile (0.8 to 2 km), flaring to the coast.
const lengthOf = (p: readonly Km[]) => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
/** Length of the outflow measured from the city's centre, km. */
export const OUTFLOW_KM = CITY_KM + lengthOf(OUTFLOW_LINE);
const WIDTHS: Array<[number, number]> = [
  [CITY_KM, 0.4], [10, 0.5], [12.5, 0.85], [22, 1.1], [60, 1.3], [120, 1.7],
  [OUTFLOW_KM - 60, 2], [OUTFLOW_KM - 25, 3], [OUTFLOW_KM, 6], [OUTFLOW_KM + 8, 7],
];
/** Width of the open water, km, at `km` along the outflow. */
export function waterwayWidth(km: number): number {
  if (km <= WIDTHS[0][0]) return WIDTHS[0][1];
  for (let i = 1; i < WIDTHS.length; i++) {
    const [x1, w1] = WIDTHS[i];
    const [x0, w0] = WIDTHS[i - 1];
    if (km <= x1) return w0 * Math.pow(w1 / w0, smooth(x0, x1, km));
  }
  return WIDTHS[WIDTHS.length - 1][1];
}

export interface RibbonSegment {
  /** Closed ring of [lon, lat] corners: down one bank, back up the other. */
  ring: Array<[number, number]>;
  /** 0..1 opacity — fading out past the coast. */
  alpha: number;
  /** The open water, the wider damp margin that softens its edge, or the
   * white water where a river drops off the plateau. */
  band: 'margin' | 'water' | 'white';
}

/** The two banks of a course as one closed ring. */
function banks(line: readonly Km[], width: (i: number) => number): Array<[number, number]> {
  const side = (s: 1 | -1) => line.map((p, i): [number, number] => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const w = (s * width(i)) / 2;
    return toLonLat([p[0] + ((b[1] - a[1]) / L) * w, p[1] - ((b[0] - a[0]) / L) * w]);
  });
  return [...side(-1), ...side(1).reverse()];
}

/**
 * The outflow as a fixed handful of curved polygons (a few KB of geometry):
 * `segments` lengths, each a faint wide margin with the water over it, from the
 * moat's edge (under the model's own canal) to `overshootKm` past the coast.
 */
export function estuaryRibbon(segments = 10, overshootKm = 8): RibbonSegment[] {
  const n = Math.max(4, Math.min(24, Math.floor(segments)));
  const tail = Math.max(2, Math.round(n * 0.3));
  const end = OUTFLOW_LINE[OUTFLOW_LINE.length - 1], prev = OUTFLOW_LINE[OUTFLOW_LINE.length - 6];
  const L = Math.hypot(end[0] - prev[0], end[1] - prev[1]);
  const lengths: Array<{ line: Km[]; past: number }> = [];
  const per = (OUTFLOW_LINE.length - 1) / (n - tail);
  for (let i = 0; i < n - tail; i++) lengths.push({ line: OUTFLOW_LINE.slice(Math.round(i * per), Math.round((i + 1) * per) + 1), past: 0 });
  for (let i = 0; i < tail; i++) {
    const at = (k: number): Km => [end[0] + ((end[0] - prev[0]) / L) * k, end[1] + ((end[1] - prev[1]) / L) * k];
    lengths.push({ line: [0, 0.5, 1].map((t) => at(((i + t) / tail) * overshootKm)), past: (i + 0.5) / tail });
  }
  const out: RibbonSegment[] = [];
  for (const band of ['margin', 'water'] as const) {
    let km = CITY_KM;
    for (const { line, past } of lengths) {
      const at = [km];
      for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
      km = at[at.length - 1];
      out.push({
        ring: banks(line, (i) => waterwayWidth(at[i]) * (band === 'margin' ? 1.35 : 1) + (band === 'margin' ? 0.3 : 0)),
        // Full strength to the coast, then fade into the real raised sea.
        alpha: (band === 'margin' ? 0.35 : 0.9) * (past ? Math.max(0.1, 1 - past) : 1),
        band,
      });
    }
  }
  return out;
}

/** The northern rivers and the ring river that gathers them round the basin,
 * [width at the source, width at the end] in km. */
export const RIVER_WIDTHS: Record<string, [number, number]> = {
  north: [0.2, 0.5], northFeeder: [0.4, FEEDER_KM], northwest: [0.2, 0.5], northwestBranch: [0.15, 0.35],
  northNorthwest: [0.18, 0.34], northNortheast: [0.2, 0.5], northNortheastBranch: [0.15, 0.35],
  // The ring river stays slim, so the outflow it joins reads as the great one.
  farNortheast: [0.18, 0.32], eastArc: [0.34, 0.42], southArc: [0.42, 0.55], westArc: [0.3, 0.45],
};

/** The rivers draped on the terrain, with white water where they drop. */
export function riverRibbons(): RibbonSegment[] {
  const out: RibbonSegment[] = [];
  for (const band of ['margin', 'water'] as const) {
    for (const [name, pts] of Object.entries(RIVERS)) {
      const line = curve(pts, 3), [w0, w1] = RIVER_WIDTHS[name];
      // Run on a little into the water it joins, so no notch shows at the bend.
      const [p, q] = line.slice(-2), L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      line.push([q[0] + ((q[0] - p[0]) / L) * w1 * 0.5, q[1] + ((q[1] - p[1]) / L) * w1 * 0.5]);
      const w = (i: number) => w0 + ((w1 - w0) * i) / (line.length - 1);
      out.push({ ring: banks(line, (i) => (band === 'margin' ? w(i) * 1.5 + 0.2 : w(i))), alpha: band === 'margin' ? 0.35 : 0.9, band });
    }
  }
  for (const f of FALLS) {
    const line = curve(f.steps.map(([e, n]): Km => [e, n]), 3);
    out.push({ ring: banks(line, (i) => 0.26 + (0.22 * i) / (line.length - 1)), alpha: 0.8, band: 'white' });
  }
  return out;
}

/** The braided chutes down the northern escarpment, between the westernmost
 * river and the central one, with white water where each leaves the crest. Like
 * the rivers they lie in real notches and gullies that are dry today. */
export function chuteRibbons(): RibbonSegment[] {
  const out: RibbonSegment[] = [];
  for (const band of ['margin', 'water'] as const) {
    for (const [name, pts] of Object.entries(CHUTES)) {
      const braid = name.startsWith('braid');
      const w = (i: number, n: number) => (braid ? 0.12 : 0.13 + (0.13 * i) / n);
      out.push({ ring: banks(pts, (i) => w(i, pts.length - 1) * (band === 'margin' ? 1.6 : 1) + (band === 'margin' ? 0.12 : 0)), alpha: band === 'margin' ? 0.3 : 0.88, band });
    }
  }
  for (const f of CHUTE_FALLS) {
    const line = curve(f.steps.map(([e, n]): Km => [e, n]), 3);
    out.push({ ring: banks(line, (i) => 0.18 + (0.14 * i) / (line.length - 1)), alpha: 0.8, band: 'white' });
  }
  return out;
}
