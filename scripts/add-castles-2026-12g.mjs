/**
 * add-castles-2026-12g.mjs — Castles G: the Baltics, the Balkans, Cyprus,
 * Malta, Turkey and the Levant.
 *
 * Wave 2, PINS lane. Each row was checked against public/data/imported/events.json
 * on main 642ac59d before adding: by name, by Wikidata Q-id and by every
 * non-person row within 1 km. None was present. Nearby rows on purpose:
 *   - Belgrade Fortress stands on the site of Roman Singidunum (q1309687,
 *     pinned separately) and the 1717 and 1806 sieges of Belgrade are their
 *     own rows. Different event.
 *   - Rozafa Castle carries the sieges of Shkodra (q7510401, q7510403) on its
 *     point; Hermann Castle the sieges of Narva; Turaida the Battle of Turaida;
 *     Fort St Angelo the Siege of Malta (q58732). Battles stay battles.
 *   - Anadolu Hisarı is 0.96 km from Rumeli Hisarı (q90801), across the Bosphorus.
 * FALSE GAPS in the brief's list (already on the globe, so not added): the
 * Citadel of Aleppo (q206231) and Margat / Marqab (q906516).
 *
 * WHEN. `startYear` is the start of the castle as a castle (not a city or a
 * Roman fort that is pinned separately). Where sources give a range, a
 * "probably" or two dates, the note says so. No existing row is changed.
 *
 * WHERE. Each point is the item's Wikidata coordinate (P625), to four places.
 *
 * SOURCES. Facts are from the English Wikipedia article on each castle (CC
 * BY-SA 4.0), read on 11 Dec 2026 through a page-fetch tool (Wikipedia's own
 * API refused this sandbox with HTTP 429), as short quotes. Q-ids, points and
 * sitelinks from the Wikidata query service (CC0).
 *
 * `notability` is NOT a sitelink count. It is a hand-set weight, as in every
 * curated row: enough for the pin to hold its own in its region.
 *
 * 3D: most take the generic castle archetype. Fort St Angelo (a bastioned
 * fort) and Rozafa Castle (a ruined hilltop enclosure) are suppressed in
 * NO_3D_NAMES (panel.ts and monument-archetype.mjs); Belgrade Fortress, the
 * Fortifications of Kotor, Smederevo Fortress, Anadolu Hisarı and Yedikule
 * Fortress match no archetype keyword and get no 3D.
 *
 * Idempotent: merges by id. Each row has its wikidataId, so a later harvest
 * dedups against it.
 *
 *   node scripts/add-castles-2026-12g.mjs
 *   node scripts/add-castles-2026-12g.mjs --check
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FILE = join(__dirname, '..', 'public', 'data', 'imported', 'events.json');
const CHECK_ONLY = process.argv.includes('--check');

const W = (title) => `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_')).replace(/%2C/g, ',')}`;
const WEIGHT = 90; // Hand-set weight: enough to hold its own in its region.

export const CASTLES = [
  // ---------------------------------------------------------------- Baltics
  {
    id: 'cur-trakai-island-castle',
    name: 'Trakai Island Castle',
    category: 'monument',
    // Begun by Kęstutis in the second half of the 14th century: no exact year.
    startYear: 1350,
    lat: 54.6525,
    lon: 24.9331,
    wikidataId: 'Q1482013',
    wikiTitle: 'Trakai Island Castle',
    notability: WEIGHT,
    dateNote:
      'A brick castle on an island at Trakai, Lithuania. Grand Duke Kęstutis began the stone castle in the second ' +
      'half of the 14th century (no exact year is known); Vytautas the Great finished the main works around 1409. ' +
      'Teutonic Knights badly damaged it in 1377. Damaged again in the wars with Muscovy in the 17th century, it was ' +
      'left as a ruin. It was rebuilt between 1946 and 1961 and is now the Trakai History Museum.',
    sourceUrl: W('Trakai Island Castle'),
  },
  {
    id: 'cur-hermann-castle',
    name: 'Hermann Castle',
    category: 'monument',
    // First mentioned in writing in 1256, as a Danish border stronghold.
    startYear: 1256,
    lat: 59.3758,
    lon: 28.2014,
    wikidataId: 'Q660001',
    wikiTitle: 'Hermann Castle',
    notability: WEIGHT,
    dateNote:
      'A castle in Narva, Estonia. The Danes set up a border stronghold here, first of wood; it is ' +
      'first named in writing in 1256. In 1346 King Valdemar IV of Denmark sold northern Estonia, with Narva, to the ' +
      'Livonian Order. Its tall Hermann Tower was built after Muscovite Russia founded the Ivangorod fortress in 1492. ' +
      'The castle has mostly kept its original ground plan.',
    sourceUrl: W('Hermann Castle'),
  },
  {
    id: 'cur-turaida-castle',
    name: 'Turaida Castle',
    category: 'monument',
    // Begun in 1214 for Albert, Archbishop (bishop) of Riga.
    startYear: 1214,
    lat: 57.1822,
    lon: 24.8503,
    wikidataId: 'Q2075107',
    wikiTitle: 'Turaida Castle',
    notability: WEIGHT,
    dateNote:
      'A brick castle at Turaida, Latvia. Building began in 1214 on the orders of Albert of ' +
      'Riga, in the time of the Livonian Brothers of the Sword. After a fire in 1776 it was left and slowly became a ' +
      'ruin. Digs from 1976 were followed by restoration; part of it is restored, and its rebuilt buildings hold ' +
      'exhibitions on the castle and the Gauja Livonians.',
    sourceUrl: W('Turaida Castle'),
  },
  {
    id: 'cur-kuressaare-castle',
    name: 'Kuressaare Castle',
    category: 'monument',
    // First written record in the 1380s; possibly earlier (some say a first castle of wood).
    startYear: 1380,
    lat: 58.2469,
    lon: 22.4793,
    wikidataId: 'Q1768091',
    wikiTitle: 'Kuressaare Castle',
    notability: WEIGHT,
    dateNote:
      'A stone castle in Kuressaare, on the island of Saaremaa, Estonia, built by the Teutonic Order for the ' +
      'bishops of Ösel-Wiek. It is first named in writing in the 1380s (it may be older; some sources say the first ' +
      'castle was of wood). Denmark-Norway took it in 1559. Russian forces blew up much of the fortifications in 1711, ' +
      'later restoring some. In 1941 Soviet forces shot 90 civilians in the castle yard. Restored in 1904-12 and 1968; ' +
      'it now houses the Saaremaa Museum.',
    sourceUrl: W('Kuressaare Castle'),
  },
  // ---------------------------------------------------------------- Balkans
  {
    id: 'cur-belgrade-fortress',
    name: 'Belgrade Fortress',
    category: 'monument',
    // Justinian I rebuilt the fortress around 535; the Roman fort (Singidunum)
    // is pinned separately. Today's walls are mostly of 1723-36.
    startYear: 535,
    lat: 44.8236,
    lon: 20.4503,
    wikidataId: 'Q1409017',
    wikiTitle: 'Belgrade Fortress',
    notability: WEIGHT,
    dateNote:
      'The fortress of Belgrade, Serbia, on the site of Roman Singidunum. ' +
      'Emperor Justinian I rebuilt it around 535. Despot Stefan Lazarević made Belgrade his capital in 1402 and rebuilt ' +
      'it (1403). Janos Hunyadi held it against Sultan Mehmed II in 1456; the Ottomans took it in 1521. In the 1717 siege a ' +
      'shot blew up its powder magazine. It was rebuilt in 1723-36 to designs by Nicolas Doxat de Démoret. Damaged by ' +
      'bombing in 1914-15, 1941 and 1944; a Monument of Culture of Exceptional Importance (1979). Open to the public.',
    sourceUrl: W('Belgrade Fortress'),
  },
  {
    id: 'cur-fortifications-of-kotor',
    name: 'Fortifications of Kotor',
    category: 'monument',
    // The walls took their present form under Venice (Albania Veneta, from
    // 1420). The hill was fortified far earlier (Illyrian times; Justinian I).
    startYear: 1420,
    lat: 42.4249,
    lon: 18.771,
    wikidataId: 'Q12907852',
    wikiTitle: 'Fortifications of Kotor',
    notability: WEIGHT,
    dateNote:
      'Town walls that climb the mountain of St John above Kotor, Montenegro. The hilltop was fortified in Illyrian ' +
      'times and Justinian I rebuilt a fortress here in the 6th century; the walls took their present form under ' +
      'Venice, from 1420. They saw two Ottoman sieges, in 1538-71 and 1657-99. Earthquakes damaged them in 1563, ' +
      '1667 and on 15 April 1979. Part of a UNESCO World Heritage Site (1979; on the danger list until 2003) and of the ' +
      'Venetian Works of Defence (2017). Abandoned since 1918.',
    sourceUrl: W('Fortifications of Kotor'),
  },
  {
    id: 'cur-rozafa-castle',
    name: 'Rozafa Castle',
    category: 'monument',
    // The earliest walls found date to the 4th or early 3rd century BC: about.
    startYear: -300,
    lat: 42.0463,
    lon: 19.493,
    wikidataId: 'Q60491',
    wikiTitle: 'Rozafa Castle',
    notability: WEIGHT,
    dateNote:
      'A castle at Shkodër, Albania. Its earliest walls found date to the 4th or early 3rd century ' +
      'BC (Illyrian); the year here is approximate. The walls seen today are mostly Venetian. It was besieged in ' +
      '1478-79 and again in 1912-13. After the Ottomans took Shkodër, the castle\'s 13th-century church became the ' +
      'Fatih Sultan Mehmet Mosque. Now an archaeological park with a museum, open to visitors.',
    sourceUrl: W('Rozafa Castle'),
  },
  {
    id: 'cur-smederevo-fortress',
    name: 'Smederevo Fortress',
    category: 'monument',
    // Built 1427-30 (the article's lead; its infobox says begun 1428); the
    // fortified suburb by 1439.
    startYear: 1427,
    lat: 44.6686,
    lon: 20.9292,
    wikidataId: 'Q2588696',
    wikiTitle: 'Smederevo Fortress',
    notability: WEIGHT,
    dateNote:
      'A walled fortress at Smederevo, Serbia, built in 1427-30 (some sources say begun 1428) on the ' +
      'orders of Despot Đurađ Branković; its outer town followed by 1439. Hunger forced its surrender in 1439, and ' +
      'the Ottomans took it in 1459. Stored ammunition exploded on 5 June 1941, and Allied bombing in 1944 caused more ' +
      'damage. The inner town is partly restored; the outer town is in very bad condition. A city park; on Serbia\'s ' +
      'UNESCO tentative list (2010).',
    sourceUrl: W('Smederevo Fortress'),
  },
  // ---------------------------------------------------------------- Cyprus, Malta
  {
    id: 'cur-kyrenia-castle',
    name: 'Kyrenia Castle',
    category: 'monument',
    // The castle seen today is Venetian (enlarged 1540) over a Crusader one;
    // research suggests a first castle in the 7th century (Byzantine).
    startYear: 1540,
    lat: 35.3416,
    lon: 33.3224,
    wikidataId: 'Q1408931',
    wikiTitle: 'Kyrenia Castle',
    notability: WEIGHT,
    dateNote:
      'A 16th-century castle at Kyrenia, Cyprus, built by the Venetians over a Crusader fortress and ' +
      'enlarged by them in 1540. Research suggests the Byzantines built the first castle here in the 7th century. A ' +
      'Genoese attack in 1373 almost destroyed the earlier castle. Kyrenia surrendered to the Ottomans in 1570. Open ' +
      'to the public since 1960, with the Shipwreck Museum inside.',
    sourceUrl: W('Kyrenia Castle'),
  },
  {
    id: 'cur-fort-st-angelo',
    name: 'Fort St Angelo',
    category: 'monument',
    // A castle stood here by about the 13th century (first date unknown); the
    // Knights of St John rebuilt it as a bastioned fort from the 1530s.
    startYear: 1530,
    lat: 35.8924,
    lon: 14.5177,
    wikidataId: 'Q2207146',
    wikiTitle: 'Fort St. Angelo',
    notability: WEIGHT,
    dateNote:
      'A bastioned fort in Malta. A castle stood here by about the 13th century; when it ' +
      'was first built is not known. The Order of Saint John rebuilt it as a bastioned fort in the 1530s-1560s, and it ' +
      'was their headquarters in the Great Siege of Malta (1565). Redesigned in the 1690s. It took 69 direct hits in ' +
      '1940-43 and was later restored; the Royal Navy left it in 1979. Restoration was finished in 2015. On Malta\'s ' +
      'UNESCO tentative list since 1998.',
    sourceUrl: W('Fort St. Angelo'),
  },
  // ---------------------------------------------------------------- Turkey
  {
    id: 'cur-anadolu-hisari',
    name: 'Anadolu Hisarı',
    category: 'monument',
    // Built 1393-94 for Sultan Bayezid I.
    startYear: 1393,
    lat: 41.0821,
    lon: 29.067,
    wikidataId: 'Q81650',
    wikiTitle: 'Anadoluhisarı',
    notability: WEIGHT,
    dateNote:
      'An Ottoman fortress on the Bosphorus in Istanbul, built in 1393-94 for Sultan Bayezid I to ' +
      'prepare a siege of Byzantine Constantinople. In 1453 it worked with Rumeli Hisarı to cut all ' +
      'shipping on the Bosphorus. It later served as a customs house and a military prison. Restored in 1991-93, with ' +
      'more work begun in 2021; a historic site, not open to the public.',
    sourceUrl: W('Anadoluhisarı'),
  },
  {
    id: 'cur-yedikule-fortress',
    name: 'Yedikule Fortress',
    category: 'monument',
    // Built 1458 (the article also says "around the year 1457").
    startYear: 1458,
    lat: 40.9931,
    lon: 28.9233,
    wikidataId: 'Q632795',
    wikiTitle: 'Yedikule Fortress',
    notability: WEIGHT,
    dateNote:
      'A fortress in Istanbul, built in 1458 (some say about 1457) for Sultan Mehmed II as a ' +
      'treasury fort. It took in the older towers of the Golden Gate in the city walls of Theodosius. Sultan Osman II ' +
      'was imprisoned and killed here by the Janissaries in 1622. A museum since 1895.',
    sourceUrl: W('Yedikule Fortress'),
  },
  // ---------------------------------------------------------------- Levant
  {
    id: 'cur-ajloun-castle',
    name: 'Ajloun Castle',
    category: 'monument',
    // Rebuilt as a castle in 1184 on an earlier monastery site.
    startYear: 1184,
    lat: 32.3252,
    lon: 35.7273,
    wikidataId: 'Q1480575',
    wikiTitle: 'Ajloun Castle',
    notability: WEIGHT,
    dateNote:
      'A 12th-century castle at Ajloun, Jordan. Izz al-Din Usama, a general of Saladin, rebuilt the site ' +
      '(earlier a monastery) as a castle in 1184. It was enlarged in 1214-15. The Mongols destroyed parts of it in ' +
      '1260. Two strong earthquakes damaged it in 1837 and 1927. Now open to visitors, with a museum exhibition inside.',
    sourceUrl: W('Ajloun Castle'),
  },
];

/** Add or refresh the castles in `events` (in place). Never touches any other row. */
export function applyCastlesG(events) {
  const byId = new Map(events.map((e) => [e.id, e]));
  let added = 0, refreshed = 0;
  for (const c of CASTLES) {
    const own = byId.get(c.id);
    if (own) {
      for (const k of Object.keys(own)) if (!(k in c)) delete own[k];
      Object.assign(own, c);
      refreshed++;
    } else {
      events.push({ ...c });
      added++;
      console.log(`  + ${c.name} (${c.startYear})`);
    }
  }
  console.log(`castles-2026-12g: ${added} added, ${refreshed} refreshed`);
  return { added, refreshed };
}

async function main() {
  const doc = JSON.parse(await readFile(FILE, 'utf8'));
  applyCastlesG(doc.events);
  if (CHECK_ONLY) { console.log('(--check: nothing written)'); return; }
  await writeFile(FILE, JSON.stringify(doc));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
