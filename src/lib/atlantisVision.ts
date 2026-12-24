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
 * ~195 km away — far closer, but not to the door. The harbour sea round the
 * city is part of the imagined vision.
 */

/** How far the vision raises the sea, metres vs today. */
export const ATLANTIS_SEA_M = 200;
/** Framing width (m) for the dive onto the city: close enough that the stepped
 * rings, the bridges and the first bends of the canal read as architecture. */
export const ATLANTIS_VIEW_M = 1700;
/** Looking down at 30°, lower than most sites, so the terraces show their height. */
export const ATLANTIS_PITCH_DEG = 30;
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
 * THE WATERWAY — the canal, its estuary and the link to the raised sea. One
 * course, shared by the city model (components/atlantisCity.ts, out to about
 * 11 km) and the ribbon draped on the real terrain (from there to the coast),
 * so the two halves meet.
 *
 * Plato gives the canal's width (3 plethra, ~91 m) and length (50 stadia,
 * ~9 km). Its bends, the lagoon it opens into and the whole estuary beyond are
 * OUR OWN INVENTION, NOT in Plato (the Captain, 15 Oct 2026: "connect the
 * canal to the actual raised sea").
 *
 * Coast measured on public/data/earth-elev-2048.png (ocean-connected flood
 * at +200 m): the nearest raised shore lies almost due west, at
 * 21.006°N 13.271°W, ~195 km from the Richat centre (21.124°N 11.396°W).
 */
export const RAISED_COAST = { lat: 21.006, lon: -13.271 } as const;
const RICHAT = { lat: 21.124, lon: -11.396 } as const;
const KM_PER_DEG_LAT = 111.32;
const kmPerDegLon = (lat: number) => KM_PER_DEG_LAT * Math.cos((lat * Math.PI) / 180);
const COAST_WEST = (RICHAT.lon - RAISED_COAST.lon) * kmPerDegLon(RICHAT.lat);
const COAST_SOUTH = (RICHAT.lat - RAISED_COAST.lat) * KM_PER_DEG_LAT;
/** Straight-line distance from the city to the raised coast, km. */
export const COAST_KM = Math.hypot(COAST_WEST, COAST_SOUTH);

const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** How far the waterway's middle has swung SOUTH of due west, in radians, at
 * `km` from the city: straight out of the harbour, then easy river bends. */
export function waterwayAngle(km: number): number {
  if (km <= 2.6) return 0;
  const drift = Math.atan2(COAST_SOUTH, COAST_WEST) * smooth(3, 14, km);
  const swing = (0.3 * smooth(2.6, 6, km) + 2 * smooth(12, 70, km)) * (1 - smooth(COAST_KM - 45, COAST_KM, km));
  return drift + (swing * Math.sin(2 * Math.PI * 2.4 * Math.log(1 + (km - 2.6) / 9))) / km;
}

// Width in km at each distance: Plato's canal, a lagoon at its mouth (the
// imagined harbour sea), a narrow reach across the desert, a funnel at the coast.
const WIDTHS: Array<[number, number]> = [
  [3.4, 0.091], [5, 0.14], [7, 0.28], [9, 0.75], [11.5, 1.6], [13.5, 1.9], [18, 1],
  [26, 0.4], [45, 0.26], [110, 0.4], [160, 2.2], [COAST_KM, 9], [COAST_KM + 18, 13],
];
/** Width of the open water, km, at `km` from the city. */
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
  /** The open water, or the wider damp margin that softens its edge. */
  band: 'margin' | 'water';
}

/** Where the draped ribbon takes over, km: under the model's own opaque lagoon. */
export const RIBBON_START_KM = 9.4;

/**
 * The estuary beyond the model as a fixed handful of curved polygons (a few KB
 * of geometry): `segments` lengths, each a faint wide margin with the water
 * over it, running to `overshootKm` past the raised coast.
 */
export function estuaryRibbon(segments = 10, startKm = RIBBON_START_KM, overshootKm = 18, steps = 8): RibbonSegment[] {
  const n = Math.max(2, Math.min(24, Math.floor(segments)));
  const kx = kmPerDegLon(RICHAT.lat);
  // The last lengths lie past the coast, each fainter; the rest are even in log
  // distance: short by the city, long by the sea.
  const tail = Math.max(1, Math.round(n * 0.3));
  const shore = 1 - tail / n;
  const kmAt = (t: number) => (t <= shore
    ? startKm * Math.pow(COAST_KM / startKm, t / shore)
    : COAST_KM + ((t - shore) / (1 - shore)) * overshootKm);
  const at = (km: number, side: number, widthKm: number): [number, number] => {
    const a = waterwayAngle(km) + (side * widthKm) / 2 / km;
    return [RICHAT.lon - (Math.cos(a) * km) / kx, RICHAT.lat - (Math.sin(a) * km) / KM_PER_DEG_LAT];
  };
  const out: RibbonSegment[] = [];
  for (const band of ['margin', 'water'] as const) {
    for (let i = 0; i < n; i++) {
      const kms = Array.from({ length: steps + 1 }, (_, k) => kmAt((i + k / steps) / n));
      const width = (km: number) => waterwayWidth(km) * (band === 'margin' ? 1.35 : 1) + (band === 'margin' ? 0.25 : 0);
      const mid = kmAt((i + 0.5) / n);
      // Strong in the lagoon, thinning as it crosses the desert.
      const base = (band === 'margin' ? 0.3 : 0.85) * (1 - 0.35 * smooth(12, 30, mid));
      // Full strength to the coast, then fade into the real raised sea.
      const alpha = mid <= COAST_KM ? base : Math.max(0.1, base * (1 - (mid - COAST_KM) / overshootKm));
      out.push({
        ring: [...kms.map((k) => at(k, -1, width(k))), ...[...kms].reverse().map((k) => at(k, 1, width(k)))],
        alpha,
        band,
      });
    }
  }
  return out;
}
