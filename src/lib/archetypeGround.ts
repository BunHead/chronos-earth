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
