/**
 * add-castles-2026-12f.mjs — Castles F: Iberia and Italy.
 *
 * WHAT IT ADDS. Ten pins: in Spain the Alcázar of Toledo, Coca, Peñafiel and
 * La Mota; in Portugal Guimarães, São Jorge (Lisbon), Almourol and Pena Palace;
 * in Italy Castel Sant'Angelo and the Doge's Palace. Two of the brief's gaps
 * were already on the globe under other names (false gaps): Sforza Castle
 * (q23354) gets a dated note; the Alcázar of Seville
 * (q498261, "Reales Alcázares") already has the fact-check's note, so it is
 * left alone. No start or end year of any existing row is changed.
 *
 * NOT ADDED. Ponferrada (its Wikidata item, Q1049270, has no English Wikipedia
 * article to cite) and the Scaliger Castle at Sirmione (not found on Wikidata
 * under the names tried). The rest of the brief's list is left for another batch.
 *
 * WHERE. Every pin stands on its Wikidata P625 (read through the Wikidata API on
 * 11 Dec 2026) and carries that item's Q-id. Checked before adding: no row has
 * these Q-ids. Near some points there are rows of other subjects (the 1936 Siege
 * of the Alcázar, the 1147 Siege of Lisbon, the Castle of the Moors at Sintra,
 * people born nearby); none is the same building.
 *
 * WHEN. A pin's year is the dated building fact its comment names; where the
 * building now standing is much later than the first work on the site, the note
 * says so.
 *
 * FACTS. From English Wikipedia (CC BY-SA 4.0), each pin's own article (its
 * `sourceUrl`), read on 11 Dec 2026.
 *
 * `notability` is a hand-set weight, not a sitelink count: 150, enough to hold
 * its own when you are looking at the region.
 *
 * MODELS. The "... Castle" names take the generic castle model, as Castel del
 * Monte and Castel Nuovo already do. NO_3D_NAMES (panel.ts and
 * monument-archetype.mjs) gains the four the castle keep would misrepresent:
 * Pena Palace and the Doge's Palace (palaces), Castel Sant'Angelo (a round
 * Roman mausoleum) and the Alcázar of Seville (a palace and gardens; its row
 * is named otherwise today, but the rule guards a later rename).
 *
 * Idempotent. Pins are merged by id; a note is set on its row by id, replacing
 * its own earlier copy. The nightly harvest keeps existing rows (it skips a
 * Wikipedia title it already has), so the notes stay without a nightly step.
 *
 *   node scripts/add-castles-2026-12f.mjs
 *   node scripts/add-castles-2026-12f.mjs --check
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FILE = join(__dirname, '..', 'public', 'data', 'imported', 'events.json');
const CHECK_ONLY = process.argv.includes('--check');

const wp = (title) => `https://en.wikipedia.org/wiki/${title.replace(/ /g, '_')}`;
const NOTABILITY = 150; // hand-set weight (see the header)

/** One pin: the name is the Wikipedia title, so the panel finds its article. */
const pin = (id, name, startYear, lat, lon, wikidataId, dateNote) => ({
  id, name, category: 'monument', startYear, lat, lon, wikidataId, wikiTitle: name,
  notability: NOTABILITY, dateNote, sourceUrl: wp(name),
});

export const NEW_PINS = [
  // --- Spain ---
  // Hedged: the building's present form dates from the restoration under Charles V
  // "in the 1540s"; the year is the start of that decade.
  pin('cur-alcazar-of-toledo', 'Alcázar of Toledo', 1540, 39.85806, -4.02056, 'Q1326589',
    'A square stone fortress with four corner towers on the highest point of Toledo. The site was a ' +
    'Roman palace in the 3rd century and a fortress from the 10th century, under the Caliph of Córdoba. ' +
    'Charles V and his son Philip II restored and rebuilt it in the 1540s (hedged). In 1936, in the ' +
    'Spanish Civil War, Nationalist troops under Colonel Moscardó held it through a long siege (the siege ' +
    'has its own pin), and it was badly damaged. Most of it was rebuilt between 1939 and 1957. It now ' +
    'holds the Army Museum.'),
  // 1453: building began as soon as Juan II ratified the exchange of Coca to the Fonseca family.
  pin('cur-castillo-de-coca', 'Castillo de Coca', 1453, 41.21528, -4.52556, 'Q11845',
    'A brick castle at Coca, in Segovia province, built in the 15th century for the Fonseca family, one of the ' +
    'best examples of Spanish Mudéjar brickwork, which mixes Moorish and Gothic building. Work began after ' +
    '1453, when King Juan II approved an exchange that gave Coca to the Fonsecas. Unlike most Spanish ' +
    'castles it stands at the edge of a plain, not on a hill. A Duke of Medina Sidonia was imprisoned here ' +
    'in 1645. The House of Alba owned it until the mid-1900s; it is a Spanish National Monument.'),
  // 947: Fernán González began building on the site (Wikipedia); the castle now standing is later.
  pin('cur-penafiel-castle', 'Peñafiel Castle', 947, 41.59667, -4.11431, 'Q1013495',
    'A long, narrow castle at Peñafiel, Valladolid: more than 200 m long and about 35 m ' +
    'wide, with a 34 m keep in the middle. Fernán González began building here in 947, as a frontier post ' +
    'against the Moors, and Sancho García built a castle in 1013. Later lords, among them Juan Manuel and ' +
    'Pedro Girón, added to it, so most of what stands is later than those dates. Charles, Prince of Viana, ' +
    'was born in the keep in 1421. It now houses a wine museum.'),
  // 1080: "a fortress on the site, starting in 1080".
  pin('cur-la-mota-castle', 'La Mota Castle (Medina del Campo)', 1080, 41.3089, -4.90833, 'Q2969574',
    'A fortress on a hill (a "mota") above Medina del Campo, Valladolid. A fortress was begun here ' +
    'in 1080, after the town was resettled. It was fought over in the 1400s, between Isabella of Castile ' +
    'and her rival Juana la Beltraneja among others. In 1475 the crown of Castile took it back and added ' +
    'an artillery bastion with the arms of Ferdinand and Isabella. Later a state prison: Cesare Borgia was ' +
    'held here. Protected as a national monument since 1904.'),

  // --- Portugal ---
  // 968: a codicil of 4 December 968 calls the castle "just constructed".
  pin('cur-castle-of-guimaraes', 'Castle of Guimarães', 968, 41.44783, -8.2903, 'Q2658498',
    'The main medieval castle of Guimarães, in northern Portugal. Countess Mumadona Dias had it built to ' +
    'protect the town\'s monastery from Moors and Norsemen; a document of 4 December 968 calls it newly ' +
    'built. Much of what stands was rebuilt in the second half of the 1200s. It is traditionally said to ' +
    'be where Afonso Henriques, the first king of Portugal, was born (Wikipedia gives 1111). Restored from ' +
    '1937 and reopened on 4 June 1940.'),
  // 1147: the conquest of Lisbon, from when the castle was Portuguese; the Moorish walls
  // are 10th century (no exact year given).
  pin('cur-sao-jorge-castle', 'São Jorge Castle', 1147, 38.71389, -9.13333, 'Q636780',
    'The castle on the hill above Lisbon. People lived on the hill from at least the 8th century BC, and ' +
    'it was fortified long before the Moors built walls here in the 10th century. Afonso ' +
    'Henriques and crusaders took it in the Siege of Lisbon in 1147 (the siege has its own pin). When ' +
    'Lisbon became the capital in 1255 it was a royal residence, rebuilt as a palace around 1300 by King ' +
    'Denis. The 1755 earthquake badly damaged it. In the 20th century Salazar\'s government restored it ' +
    'heavily for national commemorations, clearing away later buildings.'),
  // 1171: rebuilding started that year, from an inscription over the main gate.
  pin('cur-castle-of-almourol', 'Castle of Almourol', 1171, 39.46194, -8.38383, 'Q2599326',
    'A castle on a small island in the middle of the River Tagus. Roman remains have been found here. ' +
    'Taken from the Moors in 1129, it was given to Gualdim Pais, master of the Knights Templar in ' +
    'Portugal, who rebuilt it; an inscription over the main gate dates the work to 1171. It was part of ' +
    'the Templars\' defensive line during the Reconquista, and was restored in later centuries.'),
  // 1842: built 1842-1854 (almost complete in 1847).
  pin('cur-pena-palace', 'Pena Palace', 1842, 38.78778, -9.39056, 'Q69513',
    'A Romantic palace on a hilltop above Sintra. A monastery stood here from the time ' +
    'of Manuel I; the 1755 earthquake left it in ruins. King consort Ferdinand II bought the site in 1838, ' +
    'and the palace was built for him in 1842-1854 to designs by Wilhelm Ludwig von Eschwege, as a summer ' +
    'home for the royal family. The state bought it in 1889, and after 1910 it became a museum. Part of ' +
    'the Cultural Landscape of Sintra World Heritage Site, 1995.'),

  // --- Italy ---
  // 134: Hadrian's tomb was built between 134 and 139 AD.
  pin('cur-castel-santangelo', "Castel Sant'Angelo", 134, 41.90304, 12.46631, 'Q486382',
    'A great round building by the River Tiber in Rome, built in 134-139 AD as the tomb of the Emperor ' +
    'Hadrian and his family. It was turned into a fortress in 401 and made part of the city walls. Goths ' +
    'besieged it in 537. Later the popes used it as a fortress and castle and dedicated it to the ' +
    'Archangel Michael. It is now a museum. Once the tallest building ' +
    'in Rome.'),
  // 1340: the Gothic palace that stands today was begun about 1340; the first palace (810) is gone.
  pin('cur-doges-palace', "Doge's Palace", 1340, 45.43367, 12.34042, 'Q189883',
    'The Gothic palace of the Doges of Venice: the seat of the Republic\'s government, ' +
    'its courts, a prison and the Doge\'s home. A first palace was built here from 810, but nothing of it ' +
    'remains. The present palace was begun about 1340 on the lagoon side; the wing on the Piazzetta was ' +
    'added from 1424. Fires in 1483 and 1574 damaged it. A museum since 1923.'),
];

/**
 * Dated notes on rows already on the globe (false gaps in the brief). Years are never touched.
 * The Alcázar of Seville (q498261) is also a false gap, but it gets no note here: its dateNote
 * belongs to the places fact-check (scripts/data/accuracy-fixes.json, batch 47) and already
 * explains 913 and the 1364 palace.
 */
export const NOTES = [
  {
    id: 'q23354', // Sforza Castle
    note:
      'Galeazzo II Visconti built the first castle here in 1358-about 1370. Francesco Sforza began rebuilding ' +
      'it as his palace in 1450; Leonardo da Vinci painted the Sala delle Asse ceiling around 1498. In the ' +
      '1500s and 1600s it was one of the largest citadels in Europe. Luca Beltrami rebuilt much of it in ' +
      '1891-1905, and it now holds several of Milan\'s museums.',
    sourceUrl: wp('Sforza Castle'),
  },
];

/** Add or refresh the pins and notes in `events` (in place). */
export function applyBatch(events) {
  const byId = new Map(events.map((e) => [e.id, e]));
  const haveQid = new Map(events.filter((e) => e.wikidataId).map((e) => [e.wikidataId, e]));
  let added = 0, updated = 0, noted = 0;
  for (const p of NEW_PINS) {
    const own = byId.get(p.id);
    if (own) { Object.assign(own, p); updated++; continue; }
    const twin = haveQid.get(p.wikidataId);
    if (twin) { console.log(`  ${p.name}: already on the globe as ${twin.id} — not adding a second pin`); continue; }
    events.push({ ...p });
    added++;
    console.log(`  + ${p.name} (${p.startYear})`);
  }
  for (const n of NOTES) {
    const row = byId.get(n.id);
    if (!row) { console.log(`  ${n.id}: not on the globe — note skipped`); continue; }
    const base = (row.dateNote ?? '').replace(n.note, '').trim();
    row.dateNote = base ? `${base} ${n.note}` : n.note;
    if (!row.sourceUrl) row.sourceUrl = n.sourceUrl;
    noted++;
  }
  console.log(`castles-2026-12f: ${added} pins added, ${updated} refreshed, ${noted} notes set`);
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
