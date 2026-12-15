import { describe, expect, it } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';
// @ts-expect-error — untyped .mjs module outside src/
import { HEADLINE_BUDGET_BYTES, OPENING_YEAR, pickHeadline, eventVisibleAt as eventVisibleAtBuild, cellKeyFor, bucketFor, tileFileName } from '../../scripts/build-core-index.mjs';
import { eventVisibleAt, EVENT_QUERY_SPAN } from './eventVisibility';
import { cityProminence } from './capitals';
import { readSceneState } from './sceneState';
import { OLDEST_BP, PRESENT_YEAR } from './timeScale';
import type { TimelineEvent } from './types';

const DATA = join(process.cwd(), 'public', 'data');
const read = (p: string) => JSON.parse(readFileSync(join(DATA, p), 'utf8'));

/**
 * The headline tier is the FIRST file the globe loads. It is filled by a byte
 * budget (scripts/build-core-index.mjs, pickHeadline) — there is no row count and
 * no forced rows. That is safe because everything is reachable another way:
 *
 *  - search: search.json (every row) and search-top.json hold the curated rows, so
 *    typing "Eridu" works from the first keystroke whatever the headline holds;
 *  - the map: a curated row sits in its (cell, era) tile, which loads as soon as
 *    the view is zoomed in over it.
 *
 * So this test checks those two properties, the budget, and that the view the
 * globe opens on is drawn from the headline file.
 */
describe('headline tier — a byte budget, with curated rows reachable elsewhere', () => {
  const events: TimelineEvent[] = read('imported/events.json').events;
  const headline = read('core-index/headline.json');
  const headIds = new Set<string>(headline.id);
  const search = read('core-index/search.json');
  const searchIds = new Set<string>(search.id);
  const curated = events.filter((e) => String(e.id).startsWith('cur-'));

  it('stays inside its gzipped byte budget, with headroom', () => {
    const raw = readFileSync(join(DATA, 'core-index/headline.json'));
    const wire = gzipSync(raw, { level: 9 }).length;
    expect(wire, `headline tier is ${(wire / 1024).toFixed(1)} KB on the wire`).toBeLessThan(HEADLINE_BUDGET_BYTES);
    // The build stops at 95% of the budget, so Pages' own gzip level cannot tip it over.
    expect(wire).toBeLessThan(HEADLINE_BUDGET_BYTES * 0.97);
    // Belt and braces: parsing cost scales with the raw bytes, not the wire.
    expect(raw.length).toBeLessThan(300 * 1024);
    // The manifest reports the real row count.
    expect(read('core-index/manifest.json').headline).toBe(headline.id.length);
  });

  it('is the best-ranked rows that fit the budget, not an arbitrary count', () => {
    // Re-running the picker on today's data must give today's file. A fixed count
    // (the old HEADLINE_COUNT) would drift the moment the corpus grew.
    const picked = pickHeadline(events);
    expect(picked.headline.length).toBe(headline.id.length);
    expect(picked.bytes).toBeLessThanOrEqual(HEADLINE_BUDGET_BYTES * 0.95);
  });

  it('does not force curated rows in — they are findable in search and sit in their own tile', () => {
    expect(curated.length).toBeGreaterThan(50); // sanity: there are some
    const notInSearch = curated.filter((c) => !searchIds.has(c.id)).map((c) => c.name);
    expect(notInSearch, `curated rows missing from search.json: ${notInSearch.join(', ')}`).toEqual([]);
    // ...and in the (cell, era) tile the loader fetches for them.
    const missingTile: string[] = [];
    for (const c of curated) {
      const file = join('core-index', tileFileName(cellKeyFor(c.lat, c.lon), bucketFor(c.startYear)));
      const ids: string[] = existsSync(join(DATA, file)) ? read(file).id : [];
      if (!ids.includes(c.id)) missingTile.push(c.name);
    }
    expect(missingTile, `curated rows missing from their tile: ${missingTile.join(', ')}`).toEqual([]);
  });

  it('names the rows that were once unreachable, so they cannot slip again', () => {
    const searchNames = new Set<string>(search.name);
    for (const n of ['Eridu', 'Uruk', 'Nippur', 'Lagash', 'Harappa', 'Liangzhu', 'Gilgamesh', 'King Arthur', 'Beowulf', 'Chicxulub impact']) {
      expect(searchNames.has(n), `${n} must be findable in search.json`).toBe(true);
    }
  });

  it('opens at the oldest date, and the first view is drawn from the headline file', () => {
    // No ?time= in the URL means the oldest moment (src/lib/sceneState.ts).
    expect(readSceneState('').yearsBP).toBe(OLDEST_BP);
    expect(OPENING_YEAR).toBe(PRESENT_YEAR - OLDEST_BP);
    // Every row the globe could draw at that date must be in the headline tier.
    const drawnAtOpening = events.filter(
      (e) => Math.abs(e.startYear - OPENING_YEAR) <= EVENT_QUERY_SPAN && eventVisibleAt(e, OPENING_YEAR),
    );
    const missing = drawnAtOpening.filter((e) => !headIds.has(e.id)).map((e) => e.name);
    expect(missing).toEqual([]);
  });

  it('puts rows near the opening date first, whatever their notability', () => {
    // Synthetic corpus: 3,000 famous modern rows and one obscure row at the opening date.
    const modern = Array.from({ length: 3000 }, (_, i) => ({
      id: `q${i}`, name: `Famous ${i}`, startYear: 1000 + (i % 1000), lat: (i % 120) - 60, lon: (i % 300) - 150,
      category: 'event', notability: 300 + (i % 50),
    }));
    const dino = { id: 'cur-dino', name: 'Opening-date row', startYear: OPENING_YEAR + 100, lat: 10, lon: 10, category: 'discovery', notability: 1 };
    const picked = pickHeadline([...modern, dino], 6 * 1024);
    expect(picked.headline.some((e: { id: string }) => e.id === 'cur-dino')).toBe(true);
    expect(picked.headline.length).toBeLessThan(modern.length);
    expect(picked.opening).toBe(1);
  });

  it('keeps what the zoomed-out globe draws at sampled years in the headline', () => {
    // Globe.tsx at zoomTier 0 draws the best 10 per category (places by prominence).
    // Until a tile arrives it can only draw what the headline holds, so those rows
    // must be in it. (The old 4,300-row headline missed ~980 such pins across a
    // 272-year sweep; the new one misses ~200 — see the PR.)
    const places = new Set(['city', 'monument']);
    const missing: string[] = [];
    for (const year of [-60000, -20000, -10000, -5000, -3000, -1000, -500, 0, 300, 800, 1066, 1300, 1500, 1700, 1850, 1950, 2026]) {
      const visible = events.filter((e) => Math.abs(e.startYear - year) <= EVENT_QUERY_SPAN && eventVisibleAt(e, year));
      const byCat = new Map<string, TimelineEvent[]>();
      for (const e of visible) (byCat.get(e.category) ?? byCat.set(e.category, []).get(e.category)!).push(e);
      const rank = (e: TimelineEvent) => (places.has(e.category) ? cityProminence(e, year) : (e.notability ?? 0));
      const picked: TimelineEvent[] = [];
      for (const list of byCat.values()) picked.push(...[...list].sort((a, b) => rank(b) - rank(a)).slice(0, 10));
      // ...then the best 34 of those overall (EVENT_MAX_VISIBLE_BY_TIER[0]).
      picked.sort((a, b) => rank(b) - rank(a));
      for (const e of picked.slice(0, 34)) if (!headIds.has(e.id)) missing.push(`${e.name} (${e.category}, ${year})`);
    }
    // The globe also spreads places apart and breaks ties by list position, so allow a few.
    expect(missing.length, `zoomed-out picks missing from the headline: ${missing.slice(0, 12).join('; ')}`).toBeLessThanOrEqual(5);
  });

  it('keeps the build script’s copy of eventVisibleAt identical to the app’s', () => {
    for (const e of events) {
      for (const y of [-3000, -500, 0, 1066, 1800, 2026]) {
        if (Math.abs(e.startYear - y) > EVENT_QUERY_SPAN) continue;
        if (eventVisibleAtBuild(e, y) !== eventVisibleAt(e, y)) throw new Error(`eventVisibleAt differs for ${e.id} at ${y}`);
      }
    }
  });
});
