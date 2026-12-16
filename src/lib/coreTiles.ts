import { fetchData } from './fetchData';
/**
 * coreTiles.ts — the tiled skeleton loader (docs/plan-spatial-tiling.md).
 *
 * The monolithic public/data/core-index.json holds the whole planet's whole
 * timeline and loads in full at startup. That's fine at a few thousand events
 * but becomes a multi-MB blocking download as the harvest climbs. This module
 * is the path the app uses (since 2026-08-14): load only the spatial cells the
 * view covers and the era buckets the timeline window touches, with a tiny
 * always-loaded "headline" tier so the globe is never empty while cells stream.
 *
 * scripts/build-core-index.mjs emits the tiles this reads:
 *   core-index/manifest.json          — which era buckets each cell holds
 *   core-index/headline.json          — the most-notable events worldwide (LOD)
 *   core-index/<cell>__b<bucket>.json  — one cell's events for one era bucket
 * Every file is the same columnar shape core-index.json uses, so the existing
 * eventsFromColumns() decode is reused unchanged.
 */
import type { TimelineEvent } from './types';
import { eventsFromColumns, type CoreColumns } from './coreIndex';

export interface TileManifest {
  /** Format version. */
  v: number;
  /** Degrees per spatial cell (mirrors CELL in eventIndex). */
  cell: number;
  /** Era-bucket count. */
  buckets: number;
  /** How many events ride in the headline tier. */
  headline: number;
  /** cell key → the era-bucket indices that have a tile file. */
  tiles: Record<string, number[]>;
  /**
   * Step B importance layers. Since manifest v2 each tile is split into a MAJOR
   * layer (the old file name) and a REST layer (<cell>__b<bucket>r.json).
   * cell key → the era buckets that have a rest layer. Absent on an older
   * (v1) manifest, where every tile file holds all of its rows.
   */
  rest?: Record<string, number[]>;
  /**
   * cell key → the era buckets whose major layer has rows. A layer with no rows
   * is not written, so this avoids requesting a file that isn't there. Absent on
   * a v1 manifest.
   */
  major?: Record<string, number[]>;
}

/** Which layer of a tile: 'major' (or the whole tile on a v1 manifest) or 'rest'. */
export type TileLayer = 'major' | 'rest';

function tilesUrl(baseUrl: string, file: string): string {
  return `${baseUrl}data/core-index/${file}`;
}

/** The manifest — null means the tiled layout isn't built/deployed (flag no-ops). */
export async function loadTileManifest(baseUrl: string): Promise<TileManifest | null> {
  try {
    const res = await fetchData(tilesUrl(baseUrl, 'manifest.json'));
    if (!res.ok) return null;
    return (await res.json()) as TileManifest;
  } catch {
    return null;
  }
}

/** The always-loaded headline LOD tier ([] on any failure — never breaks boot). */
export async function loadHeadline(baseUrl: string): Promise<TimelineEvent[]> {
  try {
    const res = await fetchData(tilesUrl(baseUrl, 'headline.json'));
    if (!res.ok) return [];
    return eventsFromColumns((await res.json()) as CoreColumns);
  } catch {
    return [];
  }
}

/** A tile's on-disk name — MIRRORED from tileFileName in build-core-index.mjs. */
function tileFileName(cell: string, bucket: number, layer: TileLayer = 'major'): string {
  return `${cell.replace('|', '_')}__b${bucket}${layer === 'rest' ? 'r' : ''}.json`;
}

/** The loaded-set key for one layer of one (cell, bucket) tile. */
export function tileKey(cell: string, bucket: number, layer: TileLayer = 'major'): string {
  return layer === 'rest' ? `${cell}#${bucket}#rest` : `${cell}#${bucket}`;
}

/** One layer of one (cell, bucket) tile's events ([] on any failure — never breaks the app). */
export async function loadTile(baseUrl: string, cell: string, bucket: number, onFailure?: () => void, layer: TileLayer = 'major'): Promise<TimelineEvent[]> {
  try {
    const res = await fetchData(tilesUrl(baseUrl, tileFileName(cell, bucket, layer)));
    if (!res.ok) { onFailure?.(); return []; }
    return eventsFromColumns((await res.json()) as CoreColumns);
  } catch {
    onFailure?.();
    return [];
  }
}

/**
 * The tiles a view needs: for each covered cell, the era buckets that both
 * exist (per manifest) and fall in the timeline window. Skips tiles already in
 * `loaded` and marks the returned ones as loaded, so a caller can fire the
 * fetches without re-requesting on the next pan/scrub.
 *
 * Step B: asks for the MAJOR layer of each tile. With `includeRest` (zoom
 * tier 3, below 1,200 km) it also asks for the REST layer wherever the manifest
 * says one exists. A tile whose major layer loaded earlier at tier 1 or 2 is not
 * fetched again; only its rest layer is added.
 */
export function tilesToLoad(
  manifest: TileManifest,
  cells: string[],
  buckets: Set<number>,
  loaded: Set<string>,
  includeRest = false,
): Array<{ cell: string; bucket: number; layer: TileLayer }> {
  const out: Array<{ cell: string; bucket: number; layer: TileLayer }> = [];
  for (const cell of cells) {
    const avail = manifest.tiles[cell];
    if (!avail) continue; // no data in this cell — don't 404-probe
    const restAvail = includeRest ? manifest.rest?.[cell] : undefined;
    for (const bucket of avail) {
      if (!buckets.has(bucket)) continue;
      const key = tileKey(cell, bucket);
      // v2 manifest: skip a major layer that has no rows (no file written).
      const majorMissing = manifest.major !== undefined && !(manifest.major[cell]?.includes(bucket) ?? false);
      if (!majorMissing && !loaded.has(key)) {
        loaded.add(key);
        out.push({ cell, bucket, layer: 'major' });
      }
      if (restAvail && restAvail.includes(bucket)) {
        const rkey = tileKey(cell, bucket, 'rest');
        if (!loaded.has(rkey)) {
          loaded.add(rkey);
          out.push({ cell, bucket, layer: 'rest' });
        }
      }
    }
  }
  return out;
}
