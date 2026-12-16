/**
 * tileQueue.ts — how the app fetches core-index tiles.
 *
 * Before: every (cell, era) tile a view needed was fetched at once with
 * Promise.all (one zoomed-out view of Europe and Africa asked for ~400 files),
 * in no particular order, and nothing was dropped when the camera moved on.
 *
 * Now: at most MAX_TILE_FETCHES run at a time, the tiles nearest the view centre
 * go first (and, within a cell, the eras nearest the playhead), and when the view
 * changes every tile that has NOT started yet is dropped — the caller un-marks it
 * so it is requested again if the camera comes back. A tile already in flight is
 * never abandoned: its result is still merged, because it is valid data and its
 * key is already marked loaded.
 */
import type { TimelineEvent } from './types';

/** Concurrent tile fetches. Browsers allow ~6 per host over HTTP/1.1. */
export const MAX_TILE_FETCHES = 6;

export interface TileRef { cell: string; bucket: number; layer?: 'major' | 'rest' }

const CELL = 10;
const CELLS = 360 / CELL;

/** Centre of a "latIdx|lonIdx" cell (mirrors cellKey in eventIndex.ts), degrees. */
export function cellCentre(cell: string): { lat: number; lon: number } {
  const [la, lo] = cell.split('|').map(Number);
  const lonStart = lo >= CELLS / 2 ? lo * CELL - 360 : lo * CELL;
  return { lat: la * CELL + CELL / 2, lon: lonStart + CELL / 2 };
}

/** Squared ground distance (in degrees, longitude shrunk by latitude) — only used for ordering. */
function distance2(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  let dLon = Math.abs(a.lon - b.lon);
  if (dLon > 180) dLon = 360 - dLon;
  const dLat = a.lat - b.lat;
  const x = dLon * Math.cos((((a.lat + b.lat) / 2) * Math.PI) / 180);
  return x * x + dLat * dLat;
}

/** Nearest the view centre first; within a cell, the era nearest the playhead first. */
export function sortTilesByDistance(
  tiles: TileRef[],
  centre: { lat: number; lon: number },
  playheadBucket: number,
): TileRef[] {
  return tiles
    .map((t) => ({ t, d: distance2(cellCentre(t.cell), centre), b: Math.abs(t.bucket - playheadBucket) }))
    .sort((x, y) => x.d - y.d || x.b - y.b)
    .map((x) => x.t);
}

export interface TileScheduler {
  /** Queue tiles (already ordered). They start as slots free up. */
  enqueue(tiles: TileRef[]): void;
  /** Drop every tile that has not started; returns them so the caller can un-mark them. */
  dropPending(): TileRef[];
  /** Tiles waiting + in flight (for tests and diagnostics). */
  stats(): { pending: number; inFlight: number };
}

export function createTileScheduler(
  load: (t: TileRef) => Promise<TimelineEvent[]>,
  onTiles: (events: TimelineEvent[]) => void,
  concurrency = MAX_TILE_FETCHES,
): TileScheduler {
  let pending: TileRef[] = [];
  let inFlight = 0;
  const pump = () => {
    while (inFlight < concurrency && pending.length > 0) {
      const tile = pending.shift() as TileRef;
      inFlight++;
      void load(tile)
        .then((events) => { if (events.length) onTiles(events); })
        .catch(() => undefined) // loadTile already swallows failures; never wedge the queue
        .finally(() => { inFlight--; pump(); });
    }
  };
  return {
    enqueue(tiles) { pending.push(...tiles); pump(); },
    dropPending() { const dropped = pending; pending = []; return dropped; },
    stats: () => ({ pending: pending.length, inFlight }),
  };
}
