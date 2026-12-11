/**
 * add-castles-2026-12a.mjs — Castles A: Norman castles of England and Wales.
 *
 * Wave 2, PINS lane. Each row was checked against public/data/imported/events.json
 * on main 642ac59d before adding: by name, by Wikidata Q-id and by coordinates
 * within 1 km. None was present. Two share a site with older rows, on purpose:
 *   - Portchester Castle stands inside the Roman fort already pinned as
 *     pl79645 "Portus 'Adurni'?" (300-640). Different era, different event.
 *   - Colchester Castle stands on the podium of the Temple of Claudius
 *     (pl86419549). Different era, different event.
 * Hastings Castle is NOT here: it is cur-hastings-castle in
 * scripts/add-hastings-1066-sites.mjs (PR #220).
 *
 * WHEN. `startYear` is the start of the castle as a castle (not any earlier
 * Roman fort on the site). Where sources give a range or a "probably", the
 * note says so. No existing row's start or end year is changed.
 *
 * SOURCES. Facts are from the English Wikipedia article on each castle (CC
 * BY-SA 4.0), which cites Historic England, English Heritage and Cadw. The
 * official listing pages could not be opened from the job's sandbox (host
 * blocked), so `sourceUrl` is the Wikipedia article and the Historic England
 * list entry number (from Wikidata P1216) is kept in a comment.
 *
 * `notability` is NOT a sitelink count. It is a hand-set weight, as in every
 * curated row: enough for the pin to hold its own in its region.
 *
 * Idempotent: merges by id. Each row has its wikidataId, so a later harvest
 * dedups against it.
 *
 *   node scripts/add-castles-2026-12a.mjs
 *   node scripts/add-castles-2026-12a.mjs --check
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FILE = join(__dirname, '..', 'public', 'data', 'imported', 'events.json');
const CHECK_ONLY = process.argv.includes('--check');

const W = (title) => `https://en.wikipedia.org/wiki/${title.replace(/ /g, '_')}`;

export const CASTLES = [
  {
    // Historic England list entry 1013379. Wikidata point.
    id: 'cur-pevensey-castle',
    name: 'Pevensey Castle',
    category: 'monument',
    // The Normans took over the Roman fort in 1066 (the Roman walls are c. 290).
    startYear: 1066,
    lat: 50.8192,
    lon: 0.3331,
    wikidataId: 'Q2970215',
    wikiTitle: 'Pevensey Castle',
    // Hand-set weight: where the Conquest came ashore, so a little above the rest.
    notability: 100,
    dateNote:
      'William of Normandy landed at Pevensey on 28 September 1066, two weeks before the Battle of Hastings ' +
      '(14 October 1066), and his army took over the walls of a Roman fort here. That fort, Anderitum, was built ' +
      'about AD 290; its walls still stand up to 8 m high and are the largest of any surviving Roman fort of its ' +
      'period. The Normans built a castle inside it; the stone keep and inner bailey are later (the walls mainly ' +
      '13th and 14th century). Its garrison was twice starved into surrender, but it was never taken by storm. ' +
      'A ruin, in the care of English Heritage. Machine-gun posts from the Second World War are still set into the old walls.',
    sourceUrl: W('Pevensey Castle'),
  },
  {
    // Historic England list entries 1002217 (scheduled), 1123674 (listed).
    id: 'cur-colchester-castle',
    name: 'Colchester Castle',
    category: 'monument',
    // "Begun 1076" is from a late-13th-century chronicle that is not fully
    // reliable; Wikidata gives 1069. 1076 is the date the article gives.
    startYear: 1076,
    lat: 51.8906,
    lon: 0.903,
    wikidataId: 'Q198287',
    wikiTitle: 'Colchester Castle',
    notability: 90, // Hand-set weight: enough to hold its own in Essex.
    dateNote:
      'One of the first stone keeps the Normans built after the Conquest of 1066 (see the Battle of Hastings). ' +
      'Probably a royal castle; a later chronicle, not fully reliable, says building began in 1076. Its keep is the largest ' +
      'by floor area of any built in Britain or Europe, one and a half times the White Tower in London, because ' +
      'it was built on the base of the Roman Temple of Claudius (AD 49-60). The keep survives with two storeys; ' +
      'its upper parts and the curtain walls were pulled down in the 17th century. A museum since 1860.',
    sourceUrl: W('Colchester Castle'),
  },
  {
    // Historic England list entries 1004054 (scheduled), 1372724 (listed).
    id: 'cur-norwich-castle',
    name: 'Norwich Castle',
    category: 'monument',
    // Founded by William between 1066 and 1075, probably in 1067 (R. Allen Brown).
    startYear: 1067,
    lat: 52.6281,
    lon: 1.2968,
    wikidataId: 'Q1672292',
    wikiTitle: 'Norwich Castle',
    notability: 90, // Hand-set weight: enough to hold its own in Norfolk.
    dateNote:
      'Founded by William the Conqueror after the Conquest of 1066 (see the Battle of Hastings): some time between ' +
      '1066 and 1075, probably in 1067, as an earth motte and bailey. Between 17 and 113 houses were cleared to ' +
      'build it. The stone keep was built between 1094 and 1121. The castle was a prison from 1220 to 1887. The ' +
      'keep was refaced in Bath stone in the 1830s, and its inside was rebuilt to look as it did in the early 12th ' +
      'century, reopening in August 2025. Intact and roofed: a museum and art gallery.',
    sourceUrl: W('Norwich Castle'),
  },
  {
    // Historic England list entries 1010627 (scheduled), 1318398 (listed).
    id: 'cur-richmond-castle',
    name: 'Richmond Castle',
    category: 'monument',
    // Alan Rufus began it in 1071.
    startYear: 1071,
    lat: 54.4022,
    lon: -1.7375,
    wikidataId: 'Q6645746',
    wikiTitle: 'Richmond Castle',
    notability: 90, // Hand-set weight: enough to hold its own in North Yorkshire.
    dateNote:
      'Begun in 1071 by Alan Rufus (Alan the Red), who had led the Breton wing of William\'s army at the Battle ' +
      'of Hastings in 1066. It stands high above the River Swale. The 100-foot keep was added in the late 12th ' +
      'century. Partly ruined: the castle was derelict by 1540, but the keep stands and was repaired in the 19th ' +
      'century; it is described as the best-preserved early Norman castle in England. In the First World War ' +
      'conscientious objectors were held here, among them the "Richmond Sixteen". In the care of English Heritage.',
    sourceUrl: W('Richmond Castle'),
  },
  // CASTLES_START
];

/** Add or refresh the castles in `events` (in place). */
export function applyBatch(events) {
  const byId = new Map(events.map((e) => [e.id, e]));
  let added = 0, updated = 0;
  for (const c of CASTLES) {
    const own = byId.get(c.id);
    if (own) { Object.assign(own, c); updated++; continue; }
    const twin = events.find((e) => e.wikidataId === c.wikidataId);
    if (twin) { console.log(`  ${c.name}: already on the globe as ${twin.id} — skipped`); continue; }
    events.push({ ...c });
    added++;
    console.log(`  + ${c.name} (${c.startYear})`);
  }
  console.log(`castles-2026-12a: ${added} added, ${updated} refreshed`);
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
