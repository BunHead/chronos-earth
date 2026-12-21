/**
 * build-core-index.mjs — the skeleton/flesh split (docs/data-architecture.md).
 *
 * Reads public/data/imported/events.json and emits:
 *   1. public/data/core-index.json — the SKELETON: one small columnar file
 *      (one array per field, rows sorted by year, spatial cell pre-stamped)
 *      that powers timeline/map/search queries. Columnar JSON kills the
 *      repeated key names and gzips well on GitHub Pages.
 *   2. public/data/detail/<cell>.json — the FLESH: everything else about an
 *      event (sides, partOf, deaths, wikidataId…), keyed by event id, one
 *      file per spatial cell. The app fetches a cell's detail only when a
 *      panel opens there (src/lib/detail.ts).
 *
 * Re-run after any events refresh:  npm run build:core
 * (refresh-data.mjs runs it automatically after the Wikidata fetch.)
 */
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { gzipSync } from 'node:zlib';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA = join(__dirname, '..', 'public', 'data');
const SOURCE = join(DATA, 'imported', 'events.json');
const CORE = join(DATA, 'core-index.json');
const DETAIL_DIR = join(DATA, 'detail');
const TILE_DIR = join(DATA, 'core-index');

// CELL GEOMETRY IS MIRRORED in src/lib/eventIndex.ts (cellKey) — change one,
// change both. Parity is unit-tested in src/lib/coreIndex.test.ts.
const CELL = 10; // degrees per spatial bucket
const CELLS = Math.round(360 / CELL);
export const cellKeyFor = (lat, lon) =>
  `${Math.floor(lat / CELL)}|${(((Math.floor(lon / CELL)) % CELLS) + CELLS) % CELLS}`;

/** '|' is illegal in Windows filenames, so cells become "-4_9.json" on disk. */
export const cellFileName = (cell) => `${cell.replace('|', '_')}.json`;

/* ------------------------------------------------------------------ *
 * TILED SKELETON (docs/plan-spatial-tiling.md) — behind a runtime flag.
 * The monolithic core-index.json above stays the default; these extra
 * files let the app load only the cells+eras the view needs at scale.
 * ------------------------------------------------------------------ */

/** "Now" for BP maths — MIRRORED from src/lib/timeScale.ts PRESENT_YEAR. */
export const PRESENT_YEAR = 2026;
/** Older edge (startBP) of each era, oldest→youngest — MIRRORED from the ERAS
 * table in src/lib/timeScale.ts. A tile's temporal bucket is the era index.
 * Parity with the app's getEra is unit-tested in src/lib/coreIndex.test.ts. */
export const ERA_START_BP = [
  538_800_000, 485_400_000, 443_800_000, 419_200_000, 358_900_000, 298_900_000,
  251_900_000, 201_400_000, 145_000_000, 66_000_000, 23_000_000, 2_580_000,
  12_000, 5_300, 3_200, 2_525, 1_526, 526, 226,
];
export const BUCKET_COUNT = ERA_START_BP.length;
const OLDEST_BP = 538_800_000; // mirrors src/lib/timeScale.ts

/** The era-bucket index (0..BUCKET_COUNT-1) a signed startYear falls in — the
 * temporal half of a tile key. Mirrors getEra(yearsBP): an era covers
 * (endBP, startBP], and the present (bp 0) folds into the youngest era. */
export const bucketFor = (startYear) => {
  const bp = Math.min(Math.max(PRESENT_YEAR - startYear, 0), OLDEST_BP);
  for (let i = 0; i < ERA_START_BP.length; i++) {
    const startBP = ERA_START_BP[i];
    const endBP = i + 1 < ERA_START_BP.length ? ERA_START_BP[i + 1] : 0;
    if (bp <= startBP && bp > endBP) return i;
  }
  return ERA_START_BP.length - 1;
};

/** A tile's on-disk name — cell (|→_ for Windows) plus its era bucket. */
export const tileFileName = (cell, bucket) => `${cell.replace('|', '_')}__b${bucket}.json`;

/* ------------------------------------------------------------------ *
 * IMPORTANCE LAYERS (faster loading, step B).
 *
 * Each (cell, era) tile is split in two:
 *   major — hand-added rows (cur-*), rows with notability >= MAJOR_NOTABILITY,
 *           and any row that is or was a capital (cities rank by prominence,
 *           +250 while a capital, so a quiet capital can still be drawn far out);
 *   rest  — everything else.
 * The major layer keeps the tile's old file name (<cell>__b<bucket>.json); the
 * rest layer is <cell>__b<bucket>r.json. A layer with no rows is not written. Zoom tiers 1 and 2 load major only,
 * tier 3 (below 1,200 km) loads rest as well. The manifest lists which layers
 * exist (manifest.rest), so the client never 404-probes.
 * ------------------------------------------------------------------ */
export const MAJOR_NOTABILITY = 60;
export const isMajorRow = (e) =>
  String(e.id).startsWith('cur-') ||
  (e.notability ?? 0) >= MAJOR_NOTABILITY ||
  (Array.isArray(e.capitalOf) && e.capitalOf.length > 0);
/** The rest layer's file name — MIRRORED in src/lib/coreTiles.ts. */
export const restTileFileName = (cell, bucket) => `${cell.replace('|', '_')}__b${bucket}r.json`;

/* ------------------------------------------------------------------ *
 * THE HEADLINE TIER — the first file, filled by SIZE not by a guessed count.
 *
 * It used to be HEADLINE_COUNT = 4300 rows plus every hand-curated row forced in,
 * and every few days the corpus grew until a test tripped and someone shaved the
 * count by 100 (Nov 2, Dec 11 ...). Now there is a byte budget and the build fills
 * it, best-ranked rows first, so the file can never go over and nobody chooses a
 * count. Nothing is lost by leaving a row out: every row lives in its (cell, era)
 * tile, in search.json / search-top.json and in detail/<cell>.json, and tiles load
 * as soon as the view is zoomed in.
 *
 * What goes in first, in order:
 *   1. rows the globe would draw at the date it OPENS on (OPENING_YEAR below) — so
 *      the first view is fully populated before any tile arrives;
 *   2. for every year the playhead can sit at, the rows the zoomed-out globe would
 *      pick (its top few per category — Globe.tsx EVENT_PER_CATEGORY_BY_TIER[0]) —
 *      so scrubbing the whole-globe view never shows a thinner map than before;
 *   3. everything else by rank: notability, plus a bonus for hand-added rows and for
 *      prehistory (the stretch of the timeline nearest the opening date).
 * ------------------------------------------------------------------ */
/** Gzipped size the test enforces (headlineTier.test.ts). It was 120 KB at 4,300 rows. */
export const HEADLINE_BUDGET_BYTES = 70 * 1024;
/** The build stops at this share of the budget: Pages gzips at its own level, so keep headroom. */
export const HEADLINE_FILL = 0.95;
/** Rank bonus for hand-added rows (a person chose them; many carry a low harvest score). */
export const CURATED_BONUS = 30;
/** Rank bonus for rows older than 12,000 years — the first part of the timeline, next to the opening date. */
export const PREHISTORY_BONUS = 40;
/** The year the globe opens on: no ?time= means OLDEST_BP (src/lib/sceneState.ts readSceneState). */
export const OPENING_YEAR = PRESENT_YEAR - OLDEST_BP;
/** Per sampled year: best rows kept per category (the globe draws 10) and overall (it draws 34), plus slack. */
const GUARANTEE_PER_CATEGORY = 12;
const GUARANTEE_PER_YEAR = 40;
const isPlaceCategory = (c) => c === 'city' || c === 'monument';
const EVENT_QUERY_SPAN = 5000; // MIRRORED from src/lib/eventVisibility.ts

/** MIRRORED from eventVisibleAt in src/lib/eventVisibility.ts (parity is unit-tested in coreIndex.test.ts). */
export function eventVisibleAt(ev, year) {
  const age = Math.min(30, Math.max(1, -ev.startYear / 300));
  const from = ev.startYear;
  if (ev.category === 'battle') {
    const linger = 3 + 9 * Math.min(1, (ev.notability ?? 0) / 350);
    return year >= from && year <= from + linger * age;
  }
  if (ev.category === 'disaster') {
    const until = ev.endYear !== undefined ? ev.endYear + 2 : from + 5 * age;
    return year >= from && year <= until;
  }
  if (ev.category === 'person') return year >= from && year <= (ev.endYear ?? from + 85 * age);
  if (ev.category === 'event') return year >= from && year <= from + 120 * age;
  if (ev.category === 'city' || ev.category === 'monument') {
    return year >= from && (ev.endYear === undefined || year <= ev.endYear);
  }
  return Math.abs(from - year) <= 150 * age || (ev.endYear !== undefined && year >= from && year <= ev.endYear);
}

/** Approximates cityProminence (src/lib/capitals.ts): a capital outranks a non-capital of similar fame. */
const prominenceAt = (e, year) =>
  (e.notability ?? 0) +
  (Array.isArray(e.capitalOf) && e.capitalOf.some((r) => (r.from == null || year >= r.from) && !(r.to != null && year > r.to)) ? 250 : 0);

/** Years the playhead can plausibly sit at, dense near the present and coarser further back
 * (every window is at least a few years wide, so a step of |distance|/400 never skips one). */
function sampleYears(rows) {
  const years = new Set([OPENING_YEAR]);
  for (let y = PRESENT_YEAR; y > -12_000; y -= Math.max(1, Math.floor((PRESENT_YEAR - y) / 400))) years.add(y);
  for (const r of rows) if (r.startYear <= -12_000) years.add(r.startYear); // prehistory: one stop per row
  return [...years];
}

/** The rows the zoomed-out globe could pick at some year (group 2 above). For every
 * sampled year this mirrors the globe's own choice at its widest zoom (Globe.tsx,
 * zoomTier 0): the best PER_CATEGORY visible rows of each category — places ranked
 * by prominence, so a capital outranks a non-capital — then the best OVERALL of
 * those. Both caps carry a little slack because the globe also spreads places apart.
 * Returns a Set of ids. */
export function guaranteedRows(rows) {
  const byCat = new Map();
  for (const r of rows.filter((r) => !isCapitalRow(r))) (byCat.get(r.category) ?? byCat.set(r.category, []).get(r.category)).push(r);
  for (const list of byCat.values()) list.sort((a, b) => (b.notability ?? 0) - (a.notability ?? 0));
  const capitals = rows.filter(isCapitalRow);
  const inQuery = (r, year) => r.startYear >= year - EVENT_QUERY_SPAN && r.startYear <= year + EVENT_QUERY_SPAN;
  const keep = new Set();
  for (const year of sampleYears(rows)) {
    const candidates = [];
    for (const [cat, list] of byCat) {
      const best = [];
      for (const r of list) {
        if (!inQuery(r, year) || !eventVisibleAt(r, year)) continue;
        best.push(r);
        if (best.length >= GUARANTEE_PER_CATEGORY) break;
      }
      if (isPlaceCategory(cat)) {
        for (const r of capitals) if (r.category === cat && inQuery(r, year) && eventVisibleAt(r, year)) best.push(r);
        best.sort((a, b) => prominenceAt(b, year) - prominenceAt(a, year));
      }
      candidates.push(...best.slice(0, GUARANTEE_PER_CATEGORY));
    }
    candidates.sort((a, b) => prominenceAt(b, year) - prominenceAt(a, year));
    for (const r of candidates.slice(0, GUARANTEE_PER_YEAR)) keep.add(r.id);
  }
  return keep;
}
const isCapitalRow = (r) => Array.isArray(r.capitalOf) && r.capitalOf.length > 0;

const gzipBytes = (rows) => gzipSync(JSON.stringify(packColumns(rows)), { level: 9 }).length;

/** Fill the headline tier to the byte budget. Returns the rows (year-sorted) and what decided them. */
export function pickHeadline(rows, budget = HEADLINE_BUDGET_BYTES * HEADLINE_FILL) {
  const opening = rows.filter(
    (r) => Math.abs(r.startYear - OPENING_YEAR) <= EVENT_QUERY_SPAN && eventVisibleAt(r, OPENING_YEAR),
  );
  const openingIds = new Set(opening.map((r) => r.id));
  const guaranteed = guaranteedRows(rows);
  const rank = (r) =>
    (r.notability ?? 0) +
    (String(r.id).startsWith('cur-') ? CURATED_BONUS : 0) +
    (r.startYear <= PRESENT_YEAR - 12_000 ? PREHISTORY_BONUS : 0);
  const byRank = (a, b) => rank(b) - rank(a) || a.startYear - b.startYear;
  const tier = (r) => (openingIds.has(r.id) ? 0 : guaranteed.has(r.id) ? 1 : 2);
  const ordered = [...rows].sort((a, b) => tier(a) - tier(b) || byRank(a, b));
  const sorted = (n) => ordered.slice(0, n).sort((a, b) => a.startYear - b.startYear);
  let lo = 0;
  let hi = ordered.length;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (gzipBytes(sorted(mid)) <= budget) lo = mid;
    else hi = mid - 1;
  }
  const headline = sorted(lo);
  return {
    headline,
    opening: opening.length,
    guaranteed: ordered.filter((r) => tier(r) <= 1).length,
    guaranteedKept: headline.filter((r) => tier(r) <= 1).length,
    bytes: gzipBytes(headline),
  };
}

/** The app derives wikidataId from the id ("q243", "q-af-Q182059") so the
 * skeleton needn't ship the column. Where that fails — curated rows such as
 * cur-city-lothal — the real Q-id rides along in a small `qid` map, or the
 * runtime de-dup against region chunks misses it: Lothal and the Tunguska
 * event were drawn twice (26 Sept 2026). */
const qidFromId = (id) => /(?:^|-)(q\d+)$/i.exec(id)?.[1]?.toUpperCase();
function noteQid(cols, e) {
  if (e.wikidataId && qidFromId(e.id) !== e.wikidataId) (cols.qid ??= {})[e.id] = e.wikidataId;
}

/** Pack a list of already-year-sorted events into the columnar shape the app's
 * eventsFromColumns() reconstructs — identical schema to core-index.json.
 * Exported so the unit tests can prove tiled round-trip parity. */
export function packColumns(rows) {
  const cols = {
    v: 1, id: [], name: [], lat: [], lon: [], year: [], endYear: [],
    category: [], notability: [], wiki: [], cell: [], attest: [], cap: [],
  };
  for (const e of rows) {
    cols.id.push(e.id);
    cols.name.push(e.name);
    cols.lat.push(e.lat);
    cols.lon.push(e.lon);
    cols.year.push(e.startYear);
    cols.endYear.push(e.endYear ?? null);
    cols.category.push(e.category);
    cols.notability.push(e.notability ?? 0);
    cols.wiki.push(e.wikiTitle === undefined ? null : e.wikiTitle === e.name ? '' : e.wikiTitle);
    cols.cell.push(cellKeyFor(e.lat, e.lon));
    // Rides in the SKELETON, not the flesh: a legendary or traditional figure
    // must be distinguishable on the globe itself, before any panel is opened.
    cols.attest.push(e.attestation ?? null);
    cols.cap.push(packCapital(e));
    noteQid(cols, e);
  }
  return cols;
}

/**
 * A coordinate for the search index. A result opened from search, or from a
 * shared ?feature= link, is built from this row alone, and "Visit on the globe"
 * stands the 3D model on it: at 2 decimals the amphitheatre of El Jem stood
 * 490 m from its ruins (Dec 2026). So the categories that can carry a model
 * (eventToPanel: monument, event) keep 4 decimals, ~10 m; +23 KB gzipped. The
 * rest only fly the camera, and 2 decimals (~1 km) is ample.
 */
export function searchCoord(e, deg) {
  return +deg.toFixed(e.category === 'monument' || e.category === 'event' ? 4 : 2);
}

/** The fields the skeleton carries — everything else is flesh. */
const SKELETON_KEYS = new Set([
  'id', 'name', 'lat', 'lon', 'startYear', 'endYear', 'category', 'notability', 'wikiTitle',
  'attestation',
]);
// NOTE `capitalOf` is deliberately NOT in that set. It rides in BOTH places and
// they carry different things: the skeleton gets the compact `cap` column (bare
// years, for the badge and the pulse) and the detail keeps the full list WITH
// the polity names, because "capital of the Empire of Japan, 1868-1947" is what
// the panel has to be able to say.

/**
 * Capital roles, packed down to the years alone: [[from, to], …] or null.
 *
 * The globe needs to know THAT a city holds the role now and WHEN that last
 * changed — enough to pick the gold badge, lift it up the marker ranking and
 * pulse it through a handover. It does not need the polity's name for any of
 * that; the name is a panel concern and the panel loads the full `capitalOf`
 * from the cell detail anyway.
 *
 * Dropping the names is what makes this affordable in the skeleton, which is on
 * the critical path. Carrying them would have put roughly 116 KB of
 * "United States", "Kingdom of Great Britain" into a file that is budgeted in
 * tens of kilobytes.
 */
function packCapital(e) {
  const roles = e.capitalOf;
  if (!Array.isArray(roles) || roles.length === 0) return null;
  return roles.map((r) => [r.from ?? null, r.to ?? null]);
}

/**
 * Split events into columnar skeleton + per-cell detail maps.
 * Exported so the unit tests can prove round-trip parity with the app's
 * reconstruction (src/lib/coreIndex.ts).
 */
export function buildCoreIndex(events) {
  // Stable sort by year — the app's eventIndex can then skip its own sort.
  const rows = [...events].sort((a, b) => a.startYear - b.startYear);
  const cols = {
    v: 1, // format version
    id: [], name: [], lat: [], lon: [], year: [], endYear: [],
    category: [], notability: [], wiki: [], cell: [], attest: [], cap: [],
  };
  const detailByCell = new Map();
  for (const e of rows) {
    const cell = cellKeyFor(e.lat, e.lon);
    cols.id.push(e.id);
    cols.name.push(e.name);
    cols.lat.push(e.lat);
    cols.lon.push(e.lon);
    cols.year.push(e.startYear);
    cols.endYear.push(e.endYear ?? null);
    cols.category.push(e.category);
    cols.notability.push(e.notability ?? 0);
    // wikiTitle usually equals the name — '' means "same as name", null "none".
    // (The timeline mural needs titles for its photo thumbnails, so this one
    // detail field rides along in the skeleton, cheaply.)
    cols.wiki.push(e.wikiTitle === undefined ? null : e.wikiTitle === e.name ? '' : e.wikiTitle);
    cols.cell.push(cell);
    // Rides in the SKELETON: a legendary or traditional figure must be
    // distinguishable on the globe before any panel is opened.
    cols.attest.push(e.attestation ?? null);
    cols.cap.push(packCapital(e));
    noteQid(cols, e);
    const detail = {};
    for (const [k, v] of Object.entries(e)) {
      if (SKELETON_KEYS.has(k)) continue;
      // An EMPTY capitalOf is fetch-capitals' bookkeeping — "checked; not a
      // country's capital" — so it is not asked again every night. It means
      // nothing to a visitor and costs bytes in every cell, so it stays home.
      if (k === 'capitalOf' && Array.isArray(v) && v.length === 0) continue;
      detail[k] = v;
    }
    // Emit an empty detail file for occupied cells with only skeleton fields.
    if (!detailByCell.has(cell)) detailByCell.set(cell, {});
    if (Object.keys(detail).length > 0) {
      detailByCell.get(cell)[e.id] = detail;
    }
  }
  return { cols, detailByCell };
}

async function main() {
  const { events } = JSON.parse(await readFile(SOURCE, 'utf8'));
  const { cols, detailByCell } = buildCoreIndex(events);

  await writeFile(CORE, JSON.stringify(cols));

  // Rebuild the detail directory from scratch — stale cells must not linger.
  await rm(DETAIL_DIR, { recursive: true, force: true });
  await mkdir(DETAIL_DIR, { recursive: true });
  let detailCount = 0;
  for (const [cell, byId] of detailByCell) {
    await writeFile(join(DETAIL_DIR, cellFileName(cell)), JSON.stringify(byId));
    detailCount += Object.keys(byId).length;
  }

  // --- Tiled skeleton (behind the runtime flag; see coreTiles.ts) ---------
  // Re-derive year-sorted rows exactly as buildCoreIndex did, then split them
  // by (cell, era bucket) and skim off a headline LOD tier.
  const rows = [...events].sort((a, b) => a.startYear - b.startYear);
  await rm(TILE_DIR, { recursive: true, force: true });
  await mkdir(TILE_DIR, { recursive: true });

  const tileRows = new Map(); // "cell|bucket" → event[]  (year-sorted, since rows is)
  const availByCell = {}; // cell → sorted unique bucket indices present
  const restByCell = {}; // cell → sorted bucket indices that have a rest layer (step B)
  const majorByCell = {}; // cell → sorted bucket indices whose major layer has rows (step B)
  for (const e of rows) {
    const cell = cellKeyFor(e.lat, e.lon);
    const bucket = bucketFor(e.startYear);
    const key = `${cell}#${bucket}`;
    let list = tileRows.get(key);
    if (!list) tileRows.set(key, (list = { major: [], rest: [] }));
    list[isMajorRow(e) ? 'major' : 'rest'].push(e);
  }
  for (const [key, list] of tileRows) {
    const [cell, bucketStr] = key.split('#');
    const bucket = Number(bucketStr);
    // Major keeps the old name. A tile with no major rows gets no major file
    // (238 of 778 tiles), so it costs no request; manifest.major says which exist.
    if (list.major.length) {
      await writeFile(join(TILE_DIR, tileFileName(cell, bucket)), JSON.stringify(packColumns(list.major)));
      (majorByCell[cell] ??= []).push(bucket);
    }
    if (list.rest.length) {
      await writeFile(join(TILE_DIR, restTileFileName(cell, bucket)), JSON.stringify(packColumns(list.rest)));
      (restByCell[cell] ??= []).push(bucket);
    }
    (availByCell[cell] ??= []).push(bucket);
  }
  for (const cell of Object.keys(restByCell)) restByCell[cell].sort((a, b) => a - b);
  for (const cell of Object.keys(majorByCell)) majorByCell[cell].sort((a, b) => a - b);
  for (const cell of Object.keys(availByCell)) availByCell[cell].sort((a, b) => a - b);

  // Headline tier: what is loaded before any cell streams in. Filled by byte budget
  // (see pickHeadline above) — no row count, no forced rows. Curated rows are
  // findable in search.json / search-top.json and sit in their tile like any other.
  const picked = pickHeadline(rows);
  const headline = picked.headline;
  await writeFile(join(TILE_DIR, 'headline.json'), JSON.stringify(packColumns(headline)));

  // THE SEARCH INDEX — every row, so search can find ANYTHING, not just what
  // the headline tier had room for.
  //
  // This is the exit ramp the headline comment describes, taken. That tier was
  // doing two jobs at once: drawing the globe before cells stream, and being
  // the only thing search could reach. The first needs full rows but never
  // draws more than 130 markers; the second needs EVERY row but only enough to
  // list a result and fly to it. Tied together, every time the dataset grew
  // something famous quietly stopped being findable — three times in a week.
  //
  // Split, the cap stops being a rationing decision. This file is deliberately
  // lean (no notability, wiki title, cell or attestation: 367 KB gzipped against
  // 470 KB if it reused the skeleton shape) and is NOT on the critical path —
  // the app fetches it when the visitor first focuses the search box, so anyone
  // who never searches never pays for it. Coordinates go to 2 decimals (~1 km)
  // except where a 3D model may stand on them: see searchCoord.
  const searchRows = [...events].sort((a, b) => a.startYear - b.startYear);
  const search = { v: 1, id: [], name: [], lat: [], lon: [], year: [], category: [] };
  for (const e of searchRows) {
    search.id.push(e.id);
    search.name.push(e.name);
    search.lat.push(searchCoord(e, e.lat));
    search.lon.push(searchCoord(e, e.lon));
    search.year.push(e.startYear);
    search.category.push(e.category);
  }
  await writeFile(join(TILE_DIR, 'search.json'), JSON.stringify(search));

  // THE FIRST BITE (roadmap 14, 6 Oct 2026). The full index is 2.7 MB and on a
  // phone's first visit it queues behind everything else, so search sat on
  // "still fetching" for >10 s. The best-known rows go in a small file that
  // arrives in a moment; the full index widens the results when it lands.
  const TOP_N = 6000;
  const top = [...events]
    .sort((a, b) => (b.notability ?? 0) - (a.notability ?? 0) || a.startYear - b.startYear)
    .slice(0, TOP_N);
  const searchTop = { v: 1, id: [], name: [], lat: [], lon: [], year: [], category: [] };
  for (const e of top) {
    searchTop.id.push(e.id);
    searchTop.name.push(e.name);
    searchTop.lat.push(searchCoord(e, e.lat));
    searchTop.lon.push(searchCoord(e, e.lon));
    searchTop.year.push(e.startYear);
    searchTop.category.push(e.category);
  }
  await writeFile(join(TILE_DIR, 'search-top.json'), JSON.stringify(searchTop));

  // Manifest so the client never 404-probes: which era buckets each cell holds.
  const manifest = { v: 2, cell: CELL, buckets: BUCKET_COUNT, headline: headline.length, tiles: availByCell, majorNotability: MAJOR_NOTABILITY, major: majorByCell, rest: restByCell };
  await writeFile(join(TILE_DIR, 'manifest.json'), JSON.stringify(manifest));

  const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
  const coreSize = Buffer.byteLength(JSON.stringify(cols));
  console.log(
    `core-index.json: ${cols.id.length} events, ${kb(coreSize)} · ` +
      `detail: ${detailCount} entries across ${detailByCell.size} cell files`,
  );
  console.log(
    `tiled skeleton: ${tileRows.size} tiles across ${Object.keys(availByCell).length} cells · ` +
      `headline ${headline.length} events, ${(picked.bytes / 1024).toFixed(1)} KB gz of ${HEADLINE_BUDGET_BYTES / 1024} KB budget ` +
      `(${picked.opening} drawn at the opening date, ${picked.guaranteedKept}/${picked.guaranteed} zoomed-out picks kept)`,
  );
}

// Run only when invoked directly (the unit tests import this module).
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
