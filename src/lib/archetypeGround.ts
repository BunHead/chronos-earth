// The surface model can include the monument itself. Use the low side of
// the surrounding ground, rejecting a lone bad tile or ditch. Never raise a
// low centre (e.g. an amphitheatre) to the level of the surrounding seats.
export function footingHeight(centre: number, heights: number[]): number | undefined {
  const ring = heights.filter(Number.isFinite).sort((a, b) => a - b);
  if (ring.length < 6) return undefined;
  return Number.isFinite(centre) ? Math.min(centre, ring[1]) : ring[1];
}

// The exported archetypes start at zero. Leave a small overlap even on flat
// ground, scaled to the footprint so Cestius keeps its travertine footing.
export function embedMetres(width: number) {
  return Math.min(1.5, width * .01);
}

/** How long a model may stay hidden while the ground round it is measured. */
export const GROUND_WAIT_MS = 3_000;

/**
 * Whether `work` finishes within `ms`. Cesium's most-detailed terrain sampling
 * has no time limit of its own: it queues behind the globe's tiles and walks
 * the levels one at a time, 17 s and more. A model hidden until it answered was
 * simply never seen (the amphitheatre of El Jem, Dec 2026).
 */
export function finishesWithin(work: Promise<unknown>, ms: number): Promise<boolean> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(false), ms);
    const done = () => { clearTimeout(timer); resolve(true); };
    work.then(done, done);
  });
}
