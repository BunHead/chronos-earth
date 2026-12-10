import { fetchData } from './fetchData';
/**
 * data.ts — loads JSON content from /public/data at runtime.
 *
 * Using fetch (rather than importing the JSON directly) keeps the historical
 * content fully separate from the code and lets us lazy-load larger datasets in
 * later phases without rebuilding the app.
 */
import type { AncientSite, Battle, BattleView, Fauna, TimelineEvent, Tour } from './types';
import { eventsFromColumns, type CoreColumns } from './coreIndex';

/** Resolve a path inside /public/data, respecting the app's base URL. */
function dataUrl(file: string): string {
  return `${import.meta.env.BASE_URL}data/${file}`;
}

/**
 * Add streamed-in events (region chunks, core-index tiles) to the ones already
 * held, skipping any we have by id or by Wikidata id. Returns `prev` itself
 * when nothing is new, so React skips the re-render.
 */
export function mergeNewEvents(prev: TimelineEvent[], fresh: TimelineEvent[]): TimelineEvent[] {
  if (fresh.length === 0) return prev;
  const seenIds = new Set(prev.map((e) => e.id));
  const seenQids = new Set(prev.map((e) => e.wikidataId).filter(Boolean));
  const add = fresh.filter((e) => !seenIds.has(e.id) && !(e.wikidataId && seenQids.has(e.wikidataId)));
  return add.length ? [...prev, ...add] : prev;
}

export async function loadAncientSites(): Promise<AncientSite[]> {
  const res = await fetchData(dataUrl('ancient-sites.json'));
  if (!res.ok) {
    throw new Error(`Failed to load ancient-sites.json (HTTP ${res.status})`);
  }
  const json = (await res.json()) as { sites: AncientSite[] };
  return json.sites ?? [];
}

export async function loadBattles(): Promise<Battle[]> {
  const res = await fetchData(dataUrl('battles.json'));
  if (!res.ok) {
    throw new Error(`Failed to load battles.json (HTTP ${res.status})`);
  }
  const json = (await res.json()) as { battles: Battle[] };
  return json.battles ?? [];
}

export async function loadBattleViews(): Promise<Record<string, BattleView>> {
  const res = await fetchData(dataUrl('battle-views.json'));
  if (!res.ok) {
    throw new Error(`Failed to load battle-views.json (HTTP ${res.status})`);
  }
  const json = (await res.json()) as { battleViews: Record<string, BattleView> };
  const views = json.battleViews ?? {};
  // The curated JSON keeps ids as OBJECT KEYS only — stamp them inside too,
  // so every consumer can rely on view.id (a bare view.id crashed 3D once).
  for (const [id, v] of Object.entries(views)) v.id = v.id ?? id;
  return views;
}

export async function loadTours(): Promise<Tour[]> {
  const res = await fetchData(dataUrl('tours.json'));
  if (!res.ok) {
    throw new Error(`Failed to load tours.json (HTTP ${res.status})`);
  }
  const json = (await res.json()) as { tours: Tour[] };
  return json.tours ?? [];
}

/**
 * Bulk history events imported from Wikidata (scripts/fetch-wikidata-events.mjs).
 * A missing file just means the import hasn't been run yet — the app still works.
 *
 * Fast path: the columnar skeleton (core-index.json, pre-sorted + pre-celled,
 * built by scripts/build-core-index.mjs) — per-event detail then streams in
 * lazily via lib/detail.ts. The full events.json stays as the fallback.
 */
export async function loadEvents(): Promise<TimelineEvent[]> {
  try {
    const res = await fetchData(dataUrl('core-index.json'));
    if (res.ok) {
      const events = eventsFromColumns((await res.json()) as CoreColumns);
      if (events.length > 0) return events;
    }
  } catch {
    // fall through to the legacy single file
  }
  try {
    const res = await fetchData(dataUrl('imported/events.json'));
    if (!res.ok) return [];
    const json = (await res.json()) as { events: TimelineEvent[] };
    return json.events ?? [];
  } catch {
    return [];
  }
}

/** Prehistoric creatures (public/data/fauna.json) — also fed to the timeline mural. */
export async function loadFauna(): Promise<Fauna[]> {
  try {
    const res = await fetchData(dataUrl('fauna.json'));
    if (!res.ok) return [];
    const json = (await res.json()) as { fauna: Fauna[] };
    return json.fauna ?? [];
  } catch {
    return [];
  }
}

