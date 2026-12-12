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
 * HEADLINE BUDGET. Every cur- row rides in core-index/headline.json, whose gzip
 * size is capped (src/lib/headlineTier.test.ts). To keep this batch inside it, ids
 * are short, points are rounded to 3 decimals (about 100 m), names match the
 * Wikipedia title where they can, and Fougeres (thinnest source) was left out.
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
    id: 'cur-carcassonne',
    name: 'Cité de Carcassonne',
    category: 'monument',
    // 1130: Bernard Aton V began his palace and rebuilt the old walls, and the
    // Cite was "surrounded by a complete fortification for the first time".
    // The Roman town on the hill is already pinned (Pleiades "Carcas(s)o").
    startYear: 1130,
    lat: 43.206,
    lon: 2.364,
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
    id: 'cur-chinon',
    name: 'Château de Chinon',
    category: 'monument',
    // Theobald I, Count of Blois, built the first known castle here in the 10th
    // century; 950 is an approximation inside that century, said so in the note.
    startYear: 950,
    lat: 47.168,
    lon: 0.236,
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
    id: 'cur-angers',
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
    id: 'cur-amboise',
    name: "Château d'Amboise",
    category: 'monument',
    // A castle stood here long before; 1434 is when the crown took it and it
    // became a royal residence, rebuilt in the following decades.
    startYear: 1434,
    lat: 47.414,
    lon: 0.986,
    wikidataId: 'Q389908',
    wikiTitle: "Château d'Amboise",
    notability: 90, // Hand-set weight: enough to hold its own in the Loire valley.
    dateNote:
      'A royal château on a spur above the Loire, on a site fortified since a Gallic oppidum. The crown seized the ' +
      'older castle on 4 September 1434, and it became a favourite royal home and was largely rebuilt in Gothic and ' +
      'early Renaissance style. Charles VIII died here in 1498 after hitting his head on a door lintel. Leonardo da ' +
      'Vinci came to Amboise as the guest of Francis I in 1516 (the Wikipedia article says December 1515), lived at ' +
      'the nearby Clos Lucé, and is believed to be buried in the château\'s Chapel of Saint Hubert. ' +
      'Most of the inner buildings were pulled down after the 16th century; what survives, with the outer walls and ' +
      'towers, has been restored. A monument historique since 1840.',
    sourceUrl: W("Château d'Amboise"),
  },
  {
    // Merimee PA00097654 (and related entries).
    id: 'cur-chenonceau',
    name: 'Château de Chenonceau',
    category: 'monument',
    // The present château: built 1514-1522 (Bohier's residence 1515-1521).
    startYear: 1514,
    lat: 47.325,
    lon: 1.071,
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
    id: 'cur-falaise',
    name: 'Château de Falaise',
    category: 'monument',
    // The castle seen today was begun in 1123 by Henry I on the site of an
    // earlier castle, where William the Conqueror was born in about 1028.
    startYear: 1123,
    lat: 48.893,
    lon: -0.204,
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
    // Merimee PA00081941. UNESCO World Heritage Site 228 (1995).
    id: 'cur-papes',
    name: 'Palais des Papes',
    category: 'monument',
    // Rebuilt "in earnest" under Benedict XII (pope 1334-42) on the old
    // bishops' palace; 1334 is the start of his reign, said so in the note.
    startYear: 1334,
    lat: 43.951,
    lon: 4.808,
    wikidataId: 'Q143463',
    wikiTitle: 'Palais des Papes',
    notability: 120, // Hand-set weight (Wikidata: 46 sitelinks): a UNESCO landmark of Avignon.
    dateNote:
      'The Palace of the Popes in Avignon, where the popes lived in the 14th century. Pope Benedict XII (1334-42) ' +
      'pulled down the old bishops\' palace on the rock of Doms and began a fortified palace (the Old Palace); ' +
      'Clement VI and his successors added the New Palace, up to 1364. Together they form the largest Gothic ' +
      'building of the Middle Ages, about 11,000 m2. Six conclaves were held here. Later a barracks and prison; ' +
      'it became a museum in 1906 and has been under restoration ever since. Intact. A UNESCO World Heritage Site ' +
      '(Historic Centre of Avignon) since 1995. A palace, not a castle, so no castle model is shown.',
    sourceUrl: W('Palais des Papes'),
  },
  {
    // Merimee PA00086975. UNESCO World Heritage Site 160 (1981).
    id: 'cur-fontainebleau',
    name: 'Palace of Fontainebleau',
    category: 'monument',
    // First recorded as a royal residence in 1137 (Louis VII); probably older.
    startYear: 1137,
    lat: 48.402,
    lon: 2.701,
    wikidataId: 'Q201428',
    wikiTitle: 'Palace of Fontainebleau',
    notability: 120, // Hand-set weight (Wikidata: 56 sitelinks): a major royal palace near Paris.
    dateNote:
      'A royal residence is first recorded here in 1137, under Louis VII, though it was probably built earlier: a ' +
      'square keep inside a wall, used as a hunting lodge. Its old tower, rebuilt in later styles, still stands. From ' +
      '1528 Francis I turned the castle into a Renaissance palace, and later kings added to it. Napoleon signed his ' +
      'abdication here on 4 April 1814 and said farewell to his Old Guard in the courtyard on 20 April. Intact; a ' +
      'national museum since 1927 and a UNESCO World Heritage Site since 1981. A palace, so no castle model is shown.',
    sourceUrl: W('Palace of Fontainebleau'),
  },
  {
    // Merimee PA00102942 (ramparts and Tour de Constance).
    id: 'cur-aigues-mortes',
    name: 'Ramparts of Aigues-Mortes',
    category: 'monument',
    // Philip III ordered the full circuit of walls in 1272; finished about 30
    // years later. Louis IX's Tour de Constance came first.
    startYear: 1272,
    lat: 43.569,
    lon: 4.19,
    wikidataId: 'Q3424607',
    wikiTitle: 'Ramparts of Aigues-Mortes',
    notability: 90, // Hand-set weight: enough to hold its own in the Camargue.
    dateNote:
      'A town still ringed by its medieval walls, in the salt marshes of the Camargue. From 1240 King Louis IX built ' +
      'a port here, so his crusaders need not rely on Italian ships, and the round Tour de Constance. He ' +
      'sailed from here on crusade in 1248 and again in 1270. In 1272 his son Philip III ordered walls right round ' +
      'the town; they took about 30 years to finish. The walls are well preserved. From 1686 the Tour de Constance ' +
      'was a prison for Huguenots: Marie Durand, held there for 38 years, carved "résister" (resist) by the well.',
    // Facts from the town's article (the walls' own article was not read).
    sourceUrl: W('Aigues-Mortes'),
  },
  {
    // Merimee PA00098337.
    id: 'cur-blois',
    name: 'Château of Blois',
    category: 'monument',
    // The buildings seen today were begun in the 13th century (the Estates
    // General Room, early 13th century); 1200 is an approximation, said so.
    startYear: 1200,
    lat: 47.586,
    lon: 1.331,
    wikidataId: 'Q4055',
    wikiTitle: 'Château of Blois',
    notability: 100, // Hand-set weight: a royal château of the Loire valley.
    dateNote:
      'A royal château in the centre of Blois. The counts of Blois had a fortress here long before (Vikings attacked ' +
      'it in 854). The buildings seen today were begun in the 13th century (1200 here is an approximation) and ' +
      'finished in the 17th, in four styles: the 13th-century Estates General Room (the largest surviving Gothic hall ' +
      'in France that is not a military or church building), the Gothic wing of Louis XII, the Renaissance wing of ' +
      'Francis I with its famous open spiral staircase, and the Classical wing of Gaston of Orléans. On 23 December ' +
      '1588 Henry III had the Duke of Guise killed here. Listed in 1840 and restored by Félix Duban. Intact; owned by ' +
      'the town and a museum.',
    sourceUrl: W('Château of Blois'),
  },
  {
    // Merimee PA00102673.
    id: 'cur-peyrepertuse',
    name: 'Peyrepertuse',
    category: 'monument',
    // The castle is first recorded in 806.
    startYear: 806,
    lat: 42.871,
    lon: 2.555,
    wikidataId: 'Q944597',
    wikiTitle: 'Peyrepertuse',
    notability: 90, // Hand-set weight: enough to hold its own in the Corbières.
    dateNote:
      'A ruined fortress along a limestone ridge about 800 m high in the Corbières, above a 30-40 m cliff. The castle ' +
      'is first recorded in 806, when the area was Catalan. It is one of the so-called "Cathar castles" and one of the ' +
      '"Five Sons of Carcassonne"; it is nicknamed "Celestial Carcassonne" because it is the biggest of the five. Its ' +
      'lord submitted in 1240 and it became French. Louis IX strengthened it and built the upper keep of Sant Jordi in ' +
      '1250-51. The Treaty of Corbeil (1258) put the French-Catalan border just south of it. A ruin.',
    sourceUrl: W('Peyrepertuse'),
  },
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
