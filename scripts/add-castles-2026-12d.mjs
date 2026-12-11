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
  {
    // Merimee PA00108871.
    id: 'cur-chateau-d-angers',
    name: "Château d'Angers",
    category: 'monument',
    // The castle seen today: Louis IX's rebuild, begun in 1234. An earlier
    // castle of the counts of Anjou stood here (begun under Fulk III).
    startYear: 1234,
    lat: 47.47,
    lon: -0.56,
    wikidataId: 'Q1048155',
    wikiTitle: "Château d'Angers",
    notability: 90, // Hand-set weight: enough to hold its own in Anjou.
    dateNote:
      'The counts of Anjou had a castle here above the River Maine from about the 10th-11th century (the first was ' +
      'begun under Count Fulk III). The fortress seen today was rebuilt from 1234 for the young Louis IX, in white ' +
      'stone and black slate: a wall 660 m long and 3 m thick with seventeen huge round towers. In the 16th century ' +
      'Henry III had the towers cut down and their battlements removed. Home of the Apocalypse Tapestry (commissioned ' +
      '1373), in the oldest and largest collection of medieval tapestries in the world. A monument historique since 1875; owned by the city.',
    sourceUrl: W("Château d'Angers"),
  },
  {
    // Merimee PA00097503.
    id: 'cur-chateau-d-amboise',
    name: "Château d'Amboise",
    category: 'monument',
    // A castle stood here long before; 1434 is when the crown took it and it
    // became a royal residence, rebuilt in the following decades.
    startYear: 1434,
    lat: 47.4137,
    lon: 0.986,
    wikidataId: 'Q389908',
    wikiTitle: "Château d'Amboise",
    notability: 90, // Hand-set weight: enough to hold its own in the Loire valley.
    dateNote:
      'A royal château on a spur above the Loire, on a site fortified since a Gallic oppidum. The crown seized the ' +
      'older castle on 4 September 1434, and it became a favourite royal home and was largely rebuilt in Gothic and ' +
      'early Renaissance style. Charles VIII died here in 1498 after hitting his head on a door lintel. Leonardo da ' +
      'Vinci came here as the guest of Francis I in 1515 and is believed to be buried in its Chapel of Saint Hubert. ' +
      'Most of the inner buildings were pulled down after the 16th century; what survives, with the outer walls and ' +
      'towers, has been restored. A monument historique since 1840.',
    sourceUrl: W("Château d'Amboise"),
  },
  {
    // Merimee PA00097654 (and related entries).
    id: 'cur-chateau-de-chenonceau',
    name: 'Château de Chenonceau',
    category: 'monument',
    // The present château: built 1514-1522 (Bohier's residence 1515-1521).
    startYear: 1514,
    lat: 47.325,
    lon: 1.0706,
    wikidataId: 'Q193215',
    wikiTitle: 'Château de Chenonceau',
    notability: 110, // Hand-set weight: one of the most visited châteaux in France.
    dateNote:
      'A Renaissance château that spans the River Cher. The present house was built in 1514-1522 on the foundations ' +
      'of an old mill; the 15th-century keep of the earlier castle still stands in the forecourt. The bridge (1556-59, ' +
      'Philibert de l\'Orme) and the long gallery on it (1570-76, Jean Bullant) came later. Diane de Poitiers held it, ' +
      'then Catherine de\' Medici forced her to give it up after Henry II died in 1559. In the First World War the ' +
      'gallery was a hospital ward; in the Second, the château gave a way out of the German-occupied zone across the ' +
      'river. Intact and privately owned; a monument historique since 1840.',
    sourceUrl: W('Château de Chenonceau'),
  },
  {
    // Merimee PA00111309.
    id: 'cur-chateau-de-falaise',
    name: 'Château de Falaise',
    category: 'monument',
    // The castle seen today was begun in 1123 by Henry I on the site of an
    // earlier castle, where William the Conqueror was born in about 1028.
    startYear: 1123,
    lat: 48.8932,
    lon: -0.2039,
    wikidataId: 'Q1011692',
    wikiTitle: 'Château de Falaise',
    notability: 100, // Hand-set weight: William the Conqueror's birthplace.
    dateNote:
      'William the Conqueror, who won the Battle of Hastings in 1066 and became King of England, was born in about ' +
      '1028 at an earlier castle on this crag; his mother Herleva was from the town. The castle seen today was begun ' +
      'in 1123 by his son Henry I of England (the "large keep"); a small keep and, from about 1207, the tall round ' +
      'Talbot Tower of Philip II were added. Arthur of Brittany was imprisoned here in 1202-03. Abandoned in the 17th ' +
      'century; restored in 1870-74; a monument historique since 1840. Partly ruined.',
    sourceUrl: W('Château de Falaise'),
  },
  {
    // Merimee PA00090557.
    id: 'cur-chateau-de-fougeres',
    name: 'Château de Fougères',
    category: 'monument',
    // The castle was rebuilt from 1166 after Henry II of England destroyed the
    // 11th-century wooden fort; Wikidata gives 1200.
    startYear: 1166,
    lat: 48.3536,
    lon: -1.2094,
    wikidataId: 'Q724929',
    wikiTitle: 'Château de Fougères',
    notability: 90, // Hand-set weight: enough to hold its own in Brittany.
    dateNote:
      'A castle on a rock in a marsh, wrapped in a loop of the River Nançon that served as a moat. The first, wooden ' +
      'fort was built in the 11th century. King Henry II of England besieged and destroyed it in 1166, and Raoul II, ' +
      'Baron of Fougères, rebuilt it straight away (the stone castle seen today grew over the following centuries; ' +
      'exact dates are not in the sources used). It has three enclosures and 13 towers, and is counted among the ' +
      'largest medieval fortresses in Europe. An English mercenary took it by surprise in 1449; French troops won it ' +
      'back after a siege in 1488. Owned by the town.',
    sourceUrl: W('Château de Fougères'),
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
