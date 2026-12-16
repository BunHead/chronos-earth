import { describe, it, expect } from 'vitest';
// The build script is plain Node ESM and exports its pure core for exactly
// this test: proving the emit (script) and the reconstruction (app) agree.
// @ts-expect-error — untyped .mjs module outside src/
import { buildCoreIndex, cellKeyFor, cellFileName, bucketFor as bucketForBuild, packColumns, tileFileName, restTileFileName, isMajorRow, MAJOR_NOTABILITY } from '../../scripts/build-core-index.mjs';
import { eventsFromColumns, type CoreColumns } from './coreIndex';
import { cellKey, cellsForRect } from './eventIndex';
import { bucketFor, bucketsForWindow, BUCKET_COUNT } from './buckets';
import { tilesToLoad, type TileManifest } from './coreTiles';
import { ERAS, getEra, yearToYearsBP, OLDEST_BP, PRESENT_YEAR, ZOOM_SPANS } from './timeScale';
import { eventVisibleAt, EVENT_QUERY_SPAN } from './eventVisibility';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import type { TimelineEvent } from './types';

/** A deliberately awkward sample: unsorted years, negative coords, a span,
 * battle enrichments, a wikiTitle that differs from the name, and one event
 * with no wikiTitle at all. */
const SAMPLE: TimelineEvent[] = [
  {
    id: 'q48435', name: 'Sagrada Família', startYear: 1882, endYear: 2026,
    lat: 41.403, lon: 2.174, category: 'monument', wikidataId: 'Q48435',
    wikiTitle: 'Sagrada Família', notability: 250,
  },
  {
    id: 'q83085', name: 'Battle of Hastings', startYear: 1066,
    lat: 50.911, lon: 0.487, category: 'battle', wikidataId: 'Q83085',
    wikiTitle: 'Battle of Hastings', notability: 190,
    sides: ['Normans', 'Anglo-Saxons'], partOf: 'Norman Conquest', deaths: 10000,
  },
  {
    id: 'cur-toba', name: 'Toba supereruption', startYear: -72000,
    lat: 2.684, lon: 98.876, category: 'disaster',
    wikiTitle: 'Youngest Toba eruption', notability: 380,
  },
  {
    id: 'q-af-q206484', name: 'Great Zimbabwe', startYear: 1100,
    lat: -20.267, lon: 30.933, category: 'monument', wikidataId: 'Q206484',
    wikiTitle: 'Great Zimbabwe', notability: 120,
  },
  // No wikiTitle, no wikidataId — the barest event we ship.
  { id: 'cur-plain', name: 'A plain event', startYear: 1500, lat: -33.9, lon: 151.2, category: 'event', notability: 15 },
];

const SKELETON_FIELDS = ['id', 'name', 'startYear', 'endYear', 'lat', 'lon', 'category', 'notability', 'wikiTitle'] as const;

describe('core index — columnar round trip', () => {
  const { cols, detailByCell } = buildCoreIndex(SAMPLE) as {
    cols: CoreColumns;
    detailByCell: Map<string, Record<string, Partial<TimelineEvent>>>;
  };
  const rebuilt = eventsFromColumns(cols);

  it('column arrays all share one length (the row count)', () => {
    for (const key of ['id', 'name', 'lat', 'lon', 'year', 'endYear', 'category', 'notability', 'wiki', 'cell'] as const) {
      expect(cols[key].length, key).toBe(SAMPLE.length);
    }
  });

  it('rows are sorted ascending by year', () => {
    for (let i = 1; i < cols.year.length; i++) {
      expect(cols.year[i]).toBeGreaterThanOrEqual(cols.year[i - 1]);
    }
  });

  it('reconstruction restores every skeleton field exactly', () => {
    expect(rebuilt.length).toBe(SAMPLE.length);
    for (const rebuiltEvent of rebuilt) {
      const source = SAMPLE.find((e) => e.id === rebuiltEvent.id)!;
      expect(source, rebuiltEvent.id).toBeTruthy();
      for (const f of SKELETON_FIELDS) {
        expect(rebuiltEvent[f], `${rebuiltEvent.id}.${f}`).toEqual(source[f]);
      }
    }
  });

  it('reconstruction stamps the cell and derives the Q-id from the id', () => {
    for (const e of rebuilt) expect(e.cell).toBe(cellKeyFor(e.lat, e.lon));
    expect(rebuilt.find((e) => e.id === 'q48435')!.wikidataId).toBe('Q48435');
    expect(rebuilt.find((e) => e.id === 'q-af-q206484')!.wikidataId).toBe('Q206484');
    expect(rebuilt.find((e) => e.id === 'cur-plain')!.wikidataId).toBeUndefined();
  });

  it('detail files hold exactly the non-skeleton fields, keyed by cell then id', () => {
    const hastings = SAMPLE[1];
    const cell = cellKeyFor(hastings.lat, hastings.lon);
    const detail = detailByCell.get(cell)![hastings.id];
    expect(detail).toEqual({
      sides: hastings.sides,
      partOf: hastings.partOf,
      deaths: hastings.deaths,
      wikidataId: hastings.wikidataId,
    });
    // Skeleton + detail = the original event, whole.
    const skeleton = rebuilt.find((e) => e.id === hastings.id)!;
    const { cell: _cell, ...merged } = { ...skeleton, ...detail };
    expect(merged).toEqual(hastings);
    // An event with nothing beyond the skeleton gets no detail entry at all.
    const plainCell = cellKeyFor(SAMPLE[4].lat, SAMPLE[4].lon);
    expect(detailByCell.get(plainCell)?.['cur-plain']).toBeUndefined();
  });
});

describe('core index — cell formula parity with eventIndex', () => {
  it('the harvest-side cellKeyFor matches the runtime cellKey everywhere', () => {
    for (let lat = -90; lat <= 90; lat += 7) {
      for (let lon = -180; lon <= 180; lon += 11) {
        expect(cellKeyFor(lat, lon), `${lat},${lon}`).toBe(cellKey(lat, lon));
      }
    }
    // The awkward spots: dateline, poles, exact cell boundaries.
    for (const [lat, lon] of [[-90, -180], [90, 180], [0, 0], [10, -10], [-0.001, 179.999]]) {
      expect(cellKeyFor(lat, lon)).toBe(cellKey(lat, lon));
    }
  });

  it('cell keys map to Windows-safe filenames', () => {
    expect(cellFileName('-4|9')).toBe('-4_9.json');
    expect(cellFileName(cellKeyFor(50.911, 0.487))).not.toContain('|');
  });
});

describe('tiled skeleton — era buckets', () => {
  it('the harvest-side bucketFor matches the runtime bucketFor', () => {
    for (let year = -250_000; year <= 2026; year += 137) {
      expect(bucketForBuild(year), `${year}`).toBe(bucketFor(year));
    }
    // Deep time + the awkward edges: present, year zero, era boundaries.
    for (const y of [2026, 2025, 0, -2525, -3200, -5300, -12000, -250_000_000]) {
      expect(bucketForBuild(y), `${y}`).toBe(bucketFor(y));
    }
  });

  it('a bucket is the index of the ERA the event sits in', () => {
    // Ties the tiled cut points to the app's own timeline eras (the source of
    // truth) — so a tile never disagrees with getEra about which era it holds.
    for (const y of [2000, 1500, 500, 0, -200, -1000, -3000, -10000, -1_000_000]) {
      const era = getEra(yearToYearsBP(y));
      expect(bucketFor(y), `${y}`).toBe(ERAS.indexOf(era!));
    }
    expect(BUCKET_COUNT).toBe(ERAS.length);
  });
});

describe('tiled skeleton — columnar round trip per tile', () => {
  // Split the sample by (cell, bucket) exactly as the build does, pack each
  // tile columnar, decode, and prove no field or event is lost across tiles.
  const tiles = new Map<string, TimelineEvent[]>();
  for (const e of SAMPLE) {
    const key = `${cellKeyFor(e.lat, e.lon)}#${bucketForBuild(e.startYear)}`;
    (tiles.get(key) ?? tiles.set(key, []).get(key)!).push(e);
  }

  it('every event lands in exactly one tile and decodes back to itself', () => {
    const rebuilt: TimelineEvent[] = [];
    for (const [key, rows] of tiles) {
      const [cell, bucketStr] = key.split('#');
      // The tile filename is Windows-safe and carries the bucket.
      expect(tileFileName(cell, Number(bucketStr))).toBe(`${cell.replace('|', '_')}__b${bucketStr}.json`);
      for (const ev of eventsFromColumns(packColumns(rows) as CoreColumns)) {
        expect(ev.cell, ev.id).toBe(cell); // every event in the tile shares its cell
        rebuilt.push(ev);
      }
    }
    expect(rebuilt.length).toBe(SAMPLE.length);
    for (const src of SAMPLE) {
      const got = rebuilt.find((e) => e.id === src.id)!;
      for (const f of SKELETON_FIELDS) expect(got[f], `${src.id}.${f}`).toEqual(src[f]);
    }
  });
});

describe('tiled skeleton — view + window selection', () => {
  it('cellsForRect returns the cells a rect covers, cellKey-formatted', () => {
    const cells = cellsForRect({ w: -6, s: 50, e: 4, n: 56 }, 0, 0);
    expect(cells).toContain(cellKey(51, 0)); // London-ish
    for (const k of cells) expect(k).toMatch(/^-?\d+\|\d+$/);
  });

  it('bucketsForWindow covers the playhead and stays tight around it', () => {
    // A tight modern window still includes the modern bucket.
    const modern = bucketsForWindow({ centerBP: 100, span: 100 });
    expect(modern.has(bucketFor(2000))).toBe(true);
    // ...and no longer drags in half the timeline: the 6,000-year blanket margin
    // used to pull in the 12,000-5,300 BP era for a view of the present.
    expect(modern.has(bucketFor(-8000))).toBe(false);
    // The whole-timeline span is capped (PREFETCH_SPAN), so the default zoom no longer
    // asks for every era; it asks for the eras around the playhead.
    const all = bucketsForWindow({ centerBP: 100, span: OLDEST_BP });
    expect(all.size).toBeLessThan(BUCKET_COUNT);
    expect(all.has(bucketFor(2000))).toBe(true);
    // A playhead in deep time still gets its own era.
    expect(bucketsForWindow({ centerBP: 66_000_000, span: OLDEST_BP }).has(9)).toBe(true);
  });

  it('every marker the globe could draw sits in a bucket that is fetched', () => {
    // The starvation guard, proved on the real data. The globe draws a row only if it
    // started within EVENT_QUERY_SPAN of the playhead AND eventVisibleAt says so; its
    // bucket must be in bucketsForWindow for that playhead at EVERY timeline zoom.
    const events: TimelineEvent[] = JSON.parse(
      readFileSync(join(process.cwd(), 'public', 'data', 'imported', 'events.json'), 'utf8'),
    ).events;
    const years = [-3_000_000, -60_000, -12_001, -10_000, -8_000, -5_300, -5_000, -3_000, -1_000, -300, -1, 0, 1, 300, 526, 800, 1066, 1300, 1500, 1800, 1826, 1900, 2000, 2025, 2026];
    const starved: string[] = [];
    for (const year of years) {
      const centerBP = PRESENT_YEAR - year;
      const fetched = ZOOM_SPANS.map((span) => bucketsForWindow({ centerBP, span }));
      for (const e of events) {
        if (Math.abs(e.startYear - year) > EVENT_QUERY_SPAN || !eventVisibleAt(e, year)) continue;
        const b = bucketFor(e.startYear);
        fetched.forEach((set, z) => { if (!set.has(b)) starved.push(`${e.name} (bucket ${b}) at ${year}, zoom ${z}`); });
      }
    }
    expect(starved.slice(0, 10)).toEqual([]);
  });

  it('tilesToLoad honours the manifest and de-dupes against already-loaded', () => {
    const manifest: TileManifest = {
      v: 1, cell: 10, buckets: BUCKET_COUNT, headline: 0,
      tiles: { '5|18': [11, 12], '4|18': [12] },
    };
    const loaded = new Set<string>();
    const first = tilesToLoad(manifest, ['5|18', '4|18', '9|9'], new Set([12]), loaded);
    // Only bucket-12 tiles in cells that exist; unknown cell 9|9 is skipped.
    expect(first.map((t) => `${t.cell}#${t.bucket}`).sort()).toEqual(['4|18#12', '5|18#12']);
    // A second pass over the same view asks for nothing new.
    expect(tilesToLoad(manifest, ['5|18', '4|18'], new Set([12]), loaded)).toEqual([]);
    // Widening the window to bucket 11 now pulls the remaining tile.
    expect(tilesToLoad(manifest, ['5|18'], new Set([11, 12]), loaded)).toEqual([{ cell: '5|18', bucket: 11, layer: 'major' }]);
  });
});

describe('attestation survives the build → skeleton → app round trip', () => {
  // The honesty guarantee. If this flag is ever silently dropped in the
  // columnar packing, the globe presents Robin Hood and Gilgamesh as documented
  // history — exactly the quiet false precision the app exists to avoid.
  const rows = [
    { id: 'cur-legend-robinhood', name: 'Robin Hood', startYear: 1193, lat: 53.2063, lon: -1.0715,
      category: 'person', attestation: 'legendary', dateNote: 'First appears in ballads from the 1300s.' },
    { id: 'q9077', name: 'Moses', startYear: -2000, lat: 30, lon: 31,
      category: 'person', attestation: 'traditional', dateNote: 'A traditional date.' },
    { id: 'q36359', name: 'Hammurabi', startYear: -1810, lat: 32.5, lon: 44.4, category: 'person' },
  ];

  it('carries the flag in the skeleton, so the globe can mark them unopened', () => {
    const back = eventsFromColumns(packColumns(rows) as CoreColumns);
    const by = Object.fromEntries(back.map((e) => [e.name, e]));
    expect(by['Robin Hood'].attestation).toBe('legendary');
    expect(by['Moses'].attestation).toBe('traditional');
    // A documented person carries no flag at all — absence is the default.
    expect(by['Hammurabi'].attestation).toBeUndefined();
  });

  it('keeps the reason for the date in the detail files', () => {
    const { detailByCell } = buildCoreIndex(rows);
    const all = Object.assign({}, ...[...detailByCell.values()]);
    expect(all['cur-legend-robinhood'].dateNote).toMatch(/ballads/);
    expect(all['q9077'].dateNote).toMatch(/traditional/i);
    expect(all['q36359']).toBeUndefined(); // nothing to explain
  });

  it('still loads an index built before the column existed', () => {
    const cols = packColumns(rows) as CoreColumns;
    delete cols.attest; // an older core-index.json
    expect(() => eventsFromColumns(cols)).not.toThrow();
    expect(eventsFromColumns(cols).every((e) => e.attestation === undefined)).toBe(true);
  });
});

describe('a curated row keeps its Wikidata id through the skeleton', () => {
  // cur-city-lothal carries Q9443 but its id does not say so; without the qid
  // map the runtime de-dup missed it and a region chunk drew Lothal twice.
  const rows = [
    { id: 'cur-city-lothal', name: 'Lothal', lat: 22.5, lon: 72.2, startYear: -2200, category: 'city', wikidataId: 'Q9443' },
    { id: 'q243', name: 'Eiffel Tower', lat: 48.9, lon: 2.3, startYear: 1889, category: 'monument', wikidataId: 'Q243' },
  ];
  it('in the full index and in a tile', () => {
    for (const cols of [buildCoreIndex(rows).cols, packColumns(rows)]) {
      const byId = new Map(eventsFromColumns(cols as CoreColumns).map((e) => [e.id, e]));
      expect(byId.get('cur-city-lothal')?.wikidataId).toBe('Q9443');
      expect(byId.get('q243')?.wikidataId).toBe('Q243');
      expect(Object.keys((cols as CoreColumns).qid ?? {})).toEqual(['cur-city-lothal']);
    }
  });
});

describe('tiled skeleton — step B importance layers', () => {
  const dir = join(process.cwd(), 'public', 'data', 'core-index');
  const manifest = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8')) as TileManifest;
  const ids = (f: string) => (JSON.parse(readFileSync(join(dir, f), 'utf8')) as { id: string[] }).id;

  it('the manifest lists exactly the layer files that exist, and nothing 404s', () => {
    expect(manifest.v).toBe(2);
    expect(manifest.major).toBeDefined();
    expect(manifest.rest).toBeDefined();
    const listed = new Set<string>();
    for (const [cell, buckets] of Object.entries(manifest.tiles)) {
      for (const b of buckets) {
        const hasMajor = manifest.major![cell]?.includes(b) ?? false;
        const hasRest = manifest.rest![cell]?.includes(b) ?? false;
        expect(hasMajor || hasRest, `${cell} b${b} has a layer`).toBe(true);
        expect(existsSync(join(dir, tileFileName(cell, b))), tileFileName(cell, b)).toBe(hasMajor);
        expect(existsSync(join(dir, restTileFileName(cell, b))), restTileFileName(cell, b)).toBe(hasRest);
        if (hasMajor) listed.add(tileFileName(cell, b));
        if (hasRest) listed.add(restTileFileName(cell, b));
      }
    }
    const onDisk = readdirSync(dir).filter((f) => f.includes('__b'));
    expect(onDisk.filter((f) => !listed.has(f))).toEqual([]);
  });

  it('major + rest together hold every event exactly once, split by the major rule', () => {
    const events: (TimelineEvent & { capitalOf?: unknown[] })[] = JSON.parse(
      readFileSync(join(process.cwd(), 'public', 'data', 'imported', 'events.json'), 'utf8'),
    ).events;
    const major = new Set<string>();
    const rest = new Set<string>();
    for (const f of readdirSync(dir).filter((x) => x.includes('__b'))) {
      for (const id of ids(f)) (/r\.json$/.test(f) ? rest : major).add(id);
    }
    expect(major.size + rest.size).toBe(events.length);
    const wrong = events.filter((e) => (isMajorRow(e) ? !major.has(e.id) || rest.has(e.id) : !rest.has(e.id) || major.has(e.id)));
    expect(wrong.slice(0, 5).map((e) => e.id)).toEqual([]);
    // Every hand-added pin (Hoover Dam, the White House, ...) is in a major layer.
    const curated = events.filter((e) => e.id.startsWith('cur-'));
    expect(curated.length).toBeGreaterThan(500);
    expect(curated.filter((e) => !major.has(e.id)).map((e) => e.id)).toEqual([]);
    expect(MAJOR_NOTABILITY).toBe(60);
  });

  it('tiers 1-2 ask for major layers only; tier 3 adds the rest layers', () => {
    const cells = Object.keys(manifest.tiles);
    const all = new Set(Array.from({ length: BUCKET_COUNT }, (_, i) => i));
    const far = tilesToLoad(manifest, cells, all, new Set(), false);
    expect(far.every((t) => t.layer === 'major')).toBe(true);
    const loaded = new Set<string>();
    const first = tilesToLoad(manifest, cells, all, loaded, false);
    // Zooming closer to tier 3 then asks only for the rest layers.
    const closer = tilesToLoad(manifest, cells, all, loaded, true);
    expect(closer.length).toBeGreaterThan(0);
    expect(closer.every((t) => t.layer === 'rest')).toBe(true);
    const restCount = Object.values(manifest.rest!).reduce((a, l) => a + l.length, 0);
    expect(closer.length).toBe(restCount);
    expect(first.length).toBe(Object.values(manifest.major!).reduce((a, l) => a + l.length, 0));
    // Opening straight at tier 3 asks for both.
    const direct = tilesToLoad(manifest, cells, all, new Set(), true);
    expect(direct.length).toBe(first.length + restCount);
  });
});
