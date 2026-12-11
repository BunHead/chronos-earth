/**
 * add-hastings-1066-sites.mjs — two places tied to the Battle of Hastings.
 *
 * Neither was on the globe by name, by Wikidata Q-id or within 3 km by
 * coordinates (checked 11 Dec 2026 against main 8645a4ba). The research behind
 * them is in docs/research/battles/hastings-1066.md (section "Places").
 *
 * `notability` is NOT a sitelink count. Like every curated row it is a
 * hand-set weight, and the comment on each row says so.
 *
 * Both are ruins, so the generic archetypes would mislead (an intact Gothic
 * cathedral; an intact square keep). They are in NO_3D_NAMES in
 * src/lib/panel.ts and scripts/monument-archetype.mjs (kept in parity), so the
 * panel shows the photo and no 3D button until an own model exists.
 *
 * Idempotent: merges by id. Each row carries its wikidataId, so a later
 * harvest that finds the same place dedups against it.
 *
 *   node scripts/add-hastings-1066-sites.mjs
 *   node scripts/add-hastings-1066-sites.mjs --check
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FILE = join(__dirname, '..', 'public', 'data', 'imported', 'events.json');
const CHECK_ONLY = process.argv.includes('--check');

export const PLACES = [
  {
    id: 'cur-battle-abbey',
    name: 'Battle Abbey',
    category: 'monument',
    // The founding is usually put at about 1070 (papal legates' penance
    // after the Conquest). Wikidata gives 1067; 12th-century abbey tradition
    // says William vowed it before the battle. 1070 is the conservative pick.
    startYear: 1070,
    // Wikidata / Wikipedia point for the abbey precinct.
    lat: 50.915,
    lon: 0.4858,
    wikidataId: 'Q810981',
    wikiTitle: 'Battle Abbey',
    // Hand-set weight (Wikidata: 19 sitelinks): enough to hold its own beside
    // the Battle of Hastings pin when you are looking at East Sussex.
    notability: 120,
    dateNote:
      'A Benedictine abbey built on the battlefield of Hastings (14 October 1066) and dedicated to St Martin. ' +
      'It was probably founded about 1070: one view is that papal legates imposed it on William as a penance, ' +
      'while 12th-century abbey tradition says he vowed it before the battle. The church was finished and ' +
      'consecrated in about 1094. Tradition says the high altar stood where King Harold ' +
      'fell; that is a tradition, not a proven fact. Building the abbey levelled the top of the ridge and made ' +
      'the slope gentler than in 1066. The abbey closed in 1538 at the Dissolution; the gatehouse and parts of ' +
      'the monks\' buildings survive. English Heritage looks after the site.',
    sourceUrl: 'https://en.wikipedia.org/wiki/Battle_Abbey',
  },
  {
    id: 'cur-hastings-castle',
    name: 'Hastings Castle',
    category: 'monument',
    // William landed at Pevensey on 28 September 1066 and had a castle raised
    // at Hastings before the battle of 14 October: late Sept or early Oct.
    startYear: 1066,
    // Wikidata point (West Hill ruins).
    lat: 50.856,
    lon: 0.585,
    wikidataId: 'Q5680295',
    wikiTitle: 'Hastings Castle',
    // Hand-set weight (Wikidata: 11 sitelinks): enough to hold its own when
    // you are looking at the Sussex coast.
    notability: 100,
    dateNote:
      'After landing at Pevensey on 28 September 1066, William had a castle raised at Hastings before the battle ' +
      'of 14 October: an earth mound (motte) with a timber palisade. The Bayeux Tapestry shows it being dug, with ' +
      'the words "at Hestenga ceastra". The castle was rebuilt in stone from about 1070 and held by the Counts of Eu. Storms in 1287 sent ' +
      'parts of the cliff, and the castle, into the sea. Today only fragments survive on West Hill.',
    sourceUrl: 'https://en.wikipedia.org/wiki/Hastings_Castle',
  },
];

/** Add or refresh the places in `events` (in place). */
export function applyBatch(events) {
  const byId = new Map(events.map((e) => [e.id, e]));
  let added = 0, updated = 0;
  for (const p of PLACES) {
    const own = byId.get(p.id);
    if (own) { Object.assign(own, p); updated++; continue; }
    const twin = events.find((e) => e.wikidataId === p.wikidataId);
    if (twin) { console.log(`  ${p.name}: already on the globe as ${twin.id} — skipped`); continue; }
    events.push({ ...p });
    added++;
    console.log(`  + ${p.name} (${p.startYear})`);
  }
  console.log(`hastings-1066-sites: ${added} added, ${updated} refreshed`);
}

async function main() {
  const doc = JSON.parse(await readFile(FILE, 'utf8'));
  applyBatch(doc.events);
  if (CHECK_ONLY) { console.log('(--check: nothing written)'); return; }
  await writeFile(FILE, JSON.stringify(doc));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
