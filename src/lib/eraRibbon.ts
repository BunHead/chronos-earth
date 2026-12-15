import { ERAS } from './timeScale';

export function eraRibbon(position: (yearsBP: number) => number) {
  const bands = ERAS.flatMap((era) => {
    const left = Math.max(0, position(era.startBP));
    const right = Math.min(1, position(era.endBP));
    return right > left ? [{ name: era.name, color: era.color, left, right }] : [];
  });
  // Limit the soft edge against both neighbours so short ages still have a
  // stretch in their own colour. Adjacent edges are the same calendar instant.
  const blends = bands.slice(1).map((band, i) =>
    Math.min(.012, (bands[i].right - bands[i].left) * .20, (band.right - band.left) * .20));
  const stops = bands.flatMap((band, i) => [
    `${band.color} ${100 * (band.left + (blends[i - 1] ?? 0))}%`,
    `${band.color} ${100 * (band.right - (blends[i] ?? 0))}%`,
  ]);
  return { bands, background: `linear-gradient(90deg, ${stops.join(', ')})` };
}
