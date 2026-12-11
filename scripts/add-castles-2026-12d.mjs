/**
 * add-castles-2026-12d.mjs — Castles D: France.
 *
 * Wave 2, PINS lane. Each row was checked against public/data/imported/events.json
 * on main 642ac59d before adding: by name, by Wikidata Q-id and by coordinates
 * within 1 km. None was present. Nearby rows are older places of a different
 * era (Roman towns from Pleiades) or later battles (Siege of Carcassonne 1209,
 * Falaise Pocket 1944, Battle of Fougeres 1793): different events, kept.
 *
 * WHEN. `startYear` is the first castle (or walls, or palace) the note
 * describes. Where sources give only a century or a range, the note says the
 * year is an approximation. No existing row's start or end year is changed.
 *
 * SOURCES. Facts are from the English Wikipedia article on each place (CC BY-SA
 * 4.0). The French Ministry of Culture's Merimee records and the owners' pages
 * could not be opened from the job's sandbox (hosts blocked), so `sourceUrl` is
 * the Wikipedia article and the Merimee reference (from Wikidata P380, CC0) is
 * kept in a comment on each row.
 *
 * `notability` is NOT a sitelink count. It is a hand-set weight, as in every
 * curated row: enough for the pin to hold its own in its region.
 *
 * Idempotent: merges by id. Each row has its wikidataId, so a later harvest
 * dedups against it.
 *
 *   node scripts/add-castles-2026-12d.mjs
 *   node scripts/add-castles-2026-12d.mjs --check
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
    // Merimee PA00102588. UNESCO World Heritage Site 345 (1997).
    id: 'cur-cite-de-carcassonne',
    name: 'Cité de Carcassonne',
    category: 'monument',
    // 1130: Bernard Aton V began his palace and rebuilt the old walls, and the
    // Cite was "surrounded by a complete fortification for the first time".
    // The Roman town on the hill is already pinned (Pleiades "Carcas(s)o").
    startYear: 1130,
    lat: 43.2064,
    lon: 2.3638,
    wikidataId: 'Q389269',
    wikiTitle: 'Cité de Carcassonne',
    // Hand-set weight (Wikidata: 38 sitelinks): a UNESCO walled town that
    // should hold its own in southern France.
    notability: 120,
    dateNote:
      'A walled medieval town on a hill above the River Aude: 3 km of double walls with 52 towers. The hill was ' +
      'walled by the Romans by AD 333. From 1130 the Trencavel viscounts rebuilt the walls and the castle (Château ' +
      'Comtal), and the town was fully walled for the first time. Crusaders besieged it in 1209 (see the Siege of ' +
      'Carcassonne). WHAT IS MEDIEVAL: most of the walls and towers seen today were built or rebuilt by the French ' +
      'kings after 1226 and into the early 14th century, including the outer ring of walls. WHAT IS RESTORATION: in ' +
      '1849 the state planned to pull the walls down; after a campaign it changed its mind, and from 1853 Eugène ' +
      'Viollet-le-Duc restored them. His pointed slate roofs were criticised even then as suiting northern France, ' +
      'not this region of terracotta tiles. UNESCO World Heritage Site since 1997.',
    sourceUrl: W('Cité de Carcassonne'),
  },
  {
    // Merimee PA00097661.
    id: 'cur-chateau-de-chinon',
    name: 'Château de Chinon',
    category: 'monument',
    // Theobald I, Count of Blois, built the first known castle here in the 10th
    // century; 950 is an approximation inside that century, said so in the note.
    startYear: 950,
    lat: 47.1681,
    lon: 0.2361,
    wikidataId: 'Q912447',
    wikiTitle: 'Château de Chinon',
    notability: 90, // Hand-set weight: enough to hold its own in the Loire valley.
    dateNote:
      'A castle above the River Vienne. Theobald I, Count of Blois, built the first known castle here in the 10th ' +
      'century (the year is not known; 950 here is an approximation). Henry II of England took it in 1156 and built ' +
      'most of what stands; he died here in 1189. Philip II of France captured it in 1205. Leaders of the Knights ' +
      'Templar were held here in 1308, and their graffiti is still on the walls. On 6 March 1429 Joan of Arc came here ' +
      'to see the future Charles VII. Later a prison, then left to decay; a monument historique since 1840 and ' +
      'restored in the early 21st century. Partly ruined; a museum.',
    sourceUrl: W('Château de Chinon'),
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
  console.log(`castles-2026-12d: ${added} added, ${updated} refreshed`);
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
