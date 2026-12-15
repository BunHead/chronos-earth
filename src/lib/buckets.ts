/**
 * buckets.ts — the temporal half of the tiled skeleton (docs/plan-spatial-tiling.md).
 *
 * The tiled loader splits each spatial cell's events into coarse era buckets so
 * scrubbing swaps buckets instead of re-reading a cell whole. A bucket is simply
 * an index into the timeline's ERAS table — the log-scale era boundaries are the
 * natural cut points.
 *
 * CELL FORMULA MIRRORED in scripts/build-core-index.mjs (bucketFor / ERA_START_BP)
 * — change one, change both. Parity with the app's own getEra is unit-tested in
 * src/lib/coreIndex.test.ts.
 */
import { OLDEST_BP, PRESENT_YEAR, type TimeWindow } from './timeScale';
import { EVENT_QUERY_SPAN } from './eventVisibility';

/** Older edge (startBP) of each era, oldest→youngest. Kept in lockstep with the
 * ERAS table in timeScale.ts (there's a test asserting bucketFor === getEra). */
const ERA_START_BP = [
  538_800_000, 485_400_000, 443_800_000, 419_200_000, 358_900_000, 298_900_000,
  251_900_000, 201_400_000, 145_000_000, 66_000_000, 23_000_000, 2_580_000,
  12_000, 5_300, 3_200, 2_525, 1_526, 526, 226,
];
export const BUCKET_COUNT = ERA_START_BP.length;

/** The era-bucket index a signed startYear falls in — an era covers
 * (endBP, startBP], the present folds into the youngest era (mirrors getEra). */
export function bucketFor(startYear: number): number {
  const bp = Math.min(Math.max(PRESENT_YEAR - startYear, 0), OLDEST_BP);
  for (let i = 0; i < ERA_START_BP.length; i++) {
    const startBP = ERA_START_BP[i];
    const endBP = i + 1 < ERA_START_BP.length ? ERA_START_BP[i + 1] : 0;
    if (bp <= startBP && bp > endBP) return i;
  }
  return ERA_START_BP.length - 1;
}

/** How much of the timeline window the loader prefetches around the playhead.
 * The window is only a hint for scrubbing: the loader re-runs whenever the
 * playhead moves, so a 538-million-year window must not pull in every era for the
 * view (it used to: one zoomed-out look at Europe fetched ~400 tiles). 2,000
 * years keeps a normal scrub inside what is already fetched. */
export const PREFETCH_SPAN = 2000;

/**
 * How far from the playhead a marker can still be drawn, in years — measured from
 * eventVisibleAt (src/lib/eventVisibility.ts), not guessed:
 *  - PAST: the globe only looks at rows that started within EVENT_QUERY_SPAN years
 *    before the playhead (a city founded 3000 BCE is still drawn in 2026).
 *  - FUTURE: only "milestone" rows show before their own date, within 150 x age
 *    (age = 1 in modern times, up to 30 in deep time).
 */
export const DRAW_REACH_PAST = EVENT_QUERY_SPAN;
export function drawReachFuture(year: number): number {
  return 150 * Math.min(30, Math.max(1, -year / 300));
}

/**
 * Every era bucket whose events could be drawn for a playhead and timeline window.
 * The window is capped at PREFETCH_SPAN (see above), then padded by exactly the
 * distance a marker can be drawn from the playhead — DRAW_REACH_PAST into the
 * past, drawReachFuture() towards the present. Anything tighter would starve a
 * marker the globe would draw (tested against the real data in
 * coreIndex.test.ts); anything looser is wasted bandwidth. This replaces a blanket
 * 6,000-year margin on both sides.
 */
export function bucketsForWindow(win: TimeWindow, prefetchSpan = PREFETCH_SPAN): Set<number> {
  const half = Math.min(win.span, prefetchSpan) / 2;
  const olderBP = win.centerBP + half + DRAW_REACH_PAST;
  const olderYear = PRESENT_YEAR - (win.centerBP + half);
  const youngerBP = Math.max(0, win.centerBP - half - drawReachFuture(olderYear));
  const set = new Set<number>();
  for (let i = 0; i < ERA_START_BP.length; i++) {
    const startBP = ERA_START_BP[i];
    const endBP = i + 1 < ERA_START_BP.length ? ERA_START_BP[i + 1] : 0;
    // Era interval (endBP, startBP] overlaps the window [youngerBP, olderBP].
    if (endBP <= olderBP && youngerBP <= startBP) set.add(i);
  }
  return set;
}
