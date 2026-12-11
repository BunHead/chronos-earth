/**
 * add-white-house.mjs — the White House, Washington, D.C., as its own pin.
 *
 * There was no White House pin (checked 11 Dec 2026 by name, by Wikidata
 * Q-id and by every row within 1.5 km): the only "White House" on the globe
 * is the town in Tennessee (q2787872, 36.4653, -86.6628), which this script
 * leaves alone, and the only nearby rows are the city of Washington, D.C.
 * (q61), people born there, and the Zimmermann Telegram. The pin carries its
 * own 3D model through its history (components/whiteHouse.ts).
 *
 * WHERE. The main block's centroid in OpenStreetMap (relation 19761182, via
 * the Overture Maps 2026-11-18.0 copy; © OpenStreetMap contributors, ODbL):
 * 38.897674, -77.036553, given here to five places. Wikidata's point
 * (38.897778, -77.036667) lies about 14 m to the north-west of it.
 *
 * WHEN. startYear 1792: the cornerstone was laid on 13 October 1792
 * (Wikipedia "White House"; the White House Historical Association, as quoted
 * in search results). No end year: it stands.
 *
 * SOURCES. Wikipedia "White House" and "White House State Ballroom" (read as
 * their PDFs on 11 Dec 2026, the primary sites could not be reached from the
 * job's sandbox) and the reports they cite; the last steel beam (4 Nov 2026)
 * and the first columns (early Dec 2026) from news reports found by search
 * (CBS News, Dezeen, FOX 5 DC). Wikidata Q35525 checked: label "White House",
 * the English Wikipedia article "White House", 143 sitelinks.
 *
 * Idempotent: merges by id. Run `npm run build:core` afterwards.
 *
 *   node scripts/add-white-house.mjs
 *   node scripts/add-white-house.mjs --check
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FILE = join(__dirname, '..', 'public', 'data', 'imported', 'events.json');
const CHECK_ONLY = process.argv.includes('--check');

export const PIN = {
  id: 'cur-white-house',
  name: 'The White House',
  category: 'monument',
  startYear: 1792,
  lat: 38.89767,
  lon: -77.03655,
  wikidataId: 'Q35525',
  wikiTitle: 'White House',
  // Hand-set weight: the same as its Wikidata sitelink count on 11 Dec 2026
  // (143), the scale the harvested rows use, so it holds its own in Washington.
  notability: 143,
  dateNote:
    'The home and office of the president of the United States, designed by James Hoban. The cornerstone ' +
    'was laid on 13 October 1792 and John Adams moved in on 1 November 1800. The sandstone walls (most ' +
    'likely from Aquia Creek, Virginia) were whitewashed in 1798. British forces burned it on 24 August ' +
    '1814; it was rebuilt by 1817. The South Portico followed in 1824 and the North Portico in 1829-30. ' +
    'The West Wing and an east entrance were added in 1902, the Truman Balcony in 1948, and in 1949-52 ' +
    'the inside was rebuilt on a steel frame within the old walls. The East Wing was pulled down from ' +
    '20 October 2025 for a new, larger East Wing with a ballroom.',
  placeNote:
    'Under construction as of 11 December 2026: the new East Wing and State Ballroom. Reported facts, ' +
    'with dates: announced by the White House on 31 July 2025; the National Capital Planning Commission ' +
    'approved the design on 2 April 2026 (about 89,000-90,000 sq ft on two levels, a ballroom of about ' +
    '22,000 sq ft, as tall as the house); the last steel beam went in on 4 November 2026 and the first ' +
    'columns in early December 2026; a new underground complex is being built beneath it; a target ' +
    'opening of September 2028 was announced on 15 May 2026. Seating was first given as 650, then 900 ' +
    '(September 2025), then 999 (October 2025). Cost: US$200 million at the announcement; about US$400 ' +
    'million by December 2025 (the White House, which says donors are paying); a contractor estimate of ' +
    'US$600 million (March 2026, reported by the Washington Post). Architect: James McCrery II (hired July ' +
    '2025, left in late 2025), then Shalom Baranes; builder: a Clark Construction-led group. The ' +
    'National Trust for Historic Preservation sued in December 2025; on 31 August 2026 the Supreme Court ' +
    'let construction continue, saying the Trust lacked standing, without ruling on whether the project ' +
    'is lawful.',
  sourceUrl: 'https://en.wikipedia.org/wiki/White_House',
};

/** Add or refresh the pin in `events` (in place). Never touches any other row. */
export function applyWhiteHouse(events) {
  const own = events.find((e) => e.id === PIN.id);
  if (own) {
    for (const k of Object.keys(own)) if (!(k in PIN)) delete own[k];
    Object.assign(own, PIN);
    console.log(`white-house: ${PIN.name} refreshed`);
    return 'refreshed';
  }
  events.push({ ...PIN });
  console.log(`white-house: + ${PIN.name} (${PIN.startYear})`);
  return 'added';
}

async function main() {
  const doc = JSON.parse(await readFile(FILE, 'utf8'));
  applyWhiteHouse(doc.events);
  if (CHECK_ONLY) { console.log('(--check: nothing written)'); return; }
  await writeFile(FILE, JSON.stringify(doc));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
