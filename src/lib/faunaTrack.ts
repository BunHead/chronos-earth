/**
 * faunaTrack.ts — where a prehistoric animal's find site lay at a moment.
 *
 * Every fauna.json row is pinned at its MODERN fossil site; its `track` is
 * that site's reconstructed position on the drifting plates (PALEOMAP,
 * scripts/fetch-fauna-paleo.mjs). The globe marker, its panel's "Fly here"
 * and a search pick all have to agree on one position, or a Permian animal
 * picked from search flies the camera to modern Texas while its marker
 * stands on Pangaea. So they all ask here.
 */
export interface Tracked {
  lon: number;
  lat: number;
  fromMa: number;
  toMa: number;
  track?: Array<{ ma: number; lon: number; lat: number }>;
}

/** The reconstructed [lon, lat] at `ma` (millions of years ago), interpolated
 * along the track and clamped to its ends. Today's spot if it has no track. */
export function trackPos(entry: Tracked, ma: number): [number, number] {
  const track = entry.track;
  if (!track || track.length === 0) return [entry.lon, entry.lat];
  if (ma <= track[0].ma) return [track[0].lon, track[0].lat];
  const last = track[track.length - 1];
  if (ma >= last.ma) return [last.lon, last.lat];
  for (let i = 0; i < track.length - 1; i++) {
    const a = track[i];
    const b = track[i + 1];
    if (ma >= a.ma && ma <= b.ma) {
      const f = (ma - a.ma) / (b.ma - a.ma || 1);
      // Take the short way around if the segment crosses the dateline.
      let dLon = b.lon - a.lon;
      if (dLon > 180) dLon -= 360;
      if (dLon < -180) dLon += 360;
      let lon = a.lon + dLon * f;
      if (lon > 180) lon -= 360;
      if (lon < -180) lon += 360;
      return [lon, a.lat + (b.lat - a.lat) * f];
    }
  }
  return [entry.lon, entry.lat];
}

/** The middle of an animal's time range — where a pick from search lands. */
export function faunaMidMa(entry: Tracked): number {
  return (entry.fromMa + entry.toMa) / 2;
}
