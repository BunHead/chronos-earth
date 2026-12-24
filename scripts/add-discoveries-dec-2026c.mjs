/**
 * add-discoveries-dec-2026c.mjs — finds reported between October and late
 * December 2026: the Mieza mosaic, the Khaemwaset shaft at Saqqara, buried
 * stone tools in southern Oman, and a new study of Malta's cart ruts.
 *
 * Batch 9, in the same shape as add-discoveries-dec-2026b.mjs (batch 8), pins
 * only. Every row carries the report it comes from in `sourceUrl`; those four
 * archaeology.org pages (and phys.org for Saqqara and Oman, sci.news for Oman)
 * were read on 24 Dec 2026. Single-study claims are hedged as such.
 *
 * WHEN. Each pin is a `discovery` row dated to the year of the report (2026);
 * the age of the thing found is in the note.
 *
 * WHERE. No report gives a surveyed point, so every pin is APPROXIMATE and its
 * note says what it stands on:
 *   Mieza    the ancient town (Pleiades 491664; Wikidata Q132472 agrees)
 *   Saqqara  Tabbet al-Guesh, midway between the pyramids of Sekhemkhet and
 *            Pepi I, which bound it north and south (IFAO)
 *   Oman     Thumrait, the main town of the Nejd (Wikidata Q1001917)
 *   Malta    Misrah Ghar il-Kbir, the best-known cluster (Wikidata Q1760477)
 * No Q-id is set on a row, because those Q-ids are the places, not the finds.
 *
 * Idempotent: pins are refreshed by id. add-discoveries-oct-2026.mjs runs it.
 *
 *   node scripts/add-discoveries-dec-2026c.mjs
 *   node scripts/add-discoveries-dec-2026c.mjs --check
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FILE = join(__dirname, '..', 'public', 'data', 'imported', 'events.json');
const CHECK_ONLY = process.argv.includes('--check');

export const NEW_PINS = [
  {
    id: 'cur-find-mieza-mosaic',
    name: 'Mieza: pebble mosaic in the royal gymnasium',
    category: 'discovery',
    startYear: 2026,
    lat: 40.6448,
    lon: 22.1226,
    notability: 75,
    dateNote:
      'A pebble mosaic floor in the banquet hall of the royal gymnasium at Mieza, near Naoussa in northern ' +
      'Greece, found by a team led by Angeliki Kottaridi and announced in December 2026. It covers more than ' +
      '1,600 square feet (about 150 square metres), and about half had been uncovered when it was announced. ' +
      'The complex dates to the mid-4th century BC. King Philip II is thought to have held feasts in the ' +
      'hall. Ancient writers say Aristotle taught the young Alexander the Great at Mieza; that this building ' +
      'was the school is the excavators\' reading. The pin is approximate: it is the ancient town\'s point, ' +
      'not the gymnasium\'s.',
    sourceUrl: 'https://archaeology.org/news/2026/12/22/pebble-mosaic-floor-unearthed-in-northern-greece/',
  },
  {
    id: 'cur-find-saqqara-khaemwaset-shaft',
    name: 'Saqqara: burial shaft naming Prince Khaemwaset',
    category: 'discovery',
    startYear: 2026,
    lat: 29.86,
    lon: 31.216,
    notability: 75,
    dateNote:
      'An 11 m (36 ft) deep burial shaft in the Tabbet al-Guesh (Tabbet al-Geish) area of South Saqqara, ' +
      'Egypt, announced in December 2026. Its main chamber held pink granite sarcophagi naming Queen ' +
      'Isetnofret I and Prince Khaemwaset, wife and son of Ramesses II (reigned about 1279-1213 BC), with ' +
      'alabaster vessels and amulets. Khaemwaset was high priest of Ptah at Memphis and restored older ' +
      'monuments. Another sarcophagus and human remains lay in a separate section. The finds are still being ' +
      'examined and are not yet published in a journal. The pin is approximate: it is the Tabbet al-Guesh ' +
      'area, not the shaft.',
    // Depth, area and separate burial: https://phys.org/news/2026-12-archaeologists-egypt-burial-shaft-linked.html
    sourceUrl: 'https://archaeology.org/news/2026/12/22/sarcophagi-naming-son-of-ramesses-ii-found-in-saqqara/',
  },
  {
    id: 'cur-find-dhofar-nubian-tools',
    name: 'Southern Oman: buried stone tools about 100,000 years old',
    category: 'discovery',
    startYear: 2026,
    lat: 17.6669,
    lon: 54.0328,
    notability: 75,
    dateNote:
      'Stone tools made by the Nubian Levallois method, known earlier from the Nile Valley, from three sites ' +
      'on the Nejd plateau of Dhofar, southern Oman. The sediments holding them were dated by optically ' +
      'stimulated luminescence to about 109,000-95,000 years ago. Jeffrey Rose (University of Algarve), Roman ' +
      'Garba (Czech Academy of Sciences) and colleagues (Science, 2026) read them as an early movement of ' +
      'people out of Africa that probably died out as the climate dried. That is one study\'s reading, from ' +
      'tools rather than human bones. The pin is approximate: it is the town of Thumrait, not the sites, ' +
      'whose own points the reports do not give.',
    // Paper: https://doi.org/10.1126/science.aeg9511
    sourceUrl: 'https://archaeology.org/news/2026/12/22/study-tracks-early-humans-out-of-africa/',
  },
  {
    id: 'cur-find-malta-cart-ruts',
    name: "Malta's cart ruts: a new study of their age",
    category: 'discovery',
    startYear: 2026,
    lat: 35.8522,
    lon: 14.3969,
    notability: 65,
    dateNote:
      'More than 2,600 grooves, over 30 miles (about 50 km) in all, are worn into the bedrock of the Maltese ' +
      'islands. They have long been known and were often dated to between 5200 and 750 BC. In 2026 Joel Grima ' +
      '(University of Malta, Journal of Archaeological Science: Reports) compared digital models of them with ' +
      'the structures around them, and suggests that many date from the Phoenician settlement, around 700 BC, ' +
      'to the end of the Byzantine period, around AD 870. It is one study\'s reading, and the ruts probably ' +
      'span several periods. The pin is approximate: it is Misraħ Għar il-Kbir near Dingli, one well-known ' +
      'cluster of many.',
    // Paper: https://doi.org/10.1016/j.jasrep.2026.106134
    sourceUrl: 'https://archaeology.org/news/2026/10/22/wheel-ruts-in-malta-analyzed/',
  },
];

/** Add or refresh the pins in `events` (in place). */
export function applyBatch(events) {
  const byId = new Map(events.map((e) => [e.id, e]));
  let added = 0, updated = 0;
  for (const p of NEW_PINS) {
    const own = byId.get(p.id);
    if (own) { Object.assign(own, p); updated++; }
    else { events.push({ ...p }); added++; console.log(`  + ${p.name} (${p.startYear})`); }
  }
  console.log(`dec-2026c: ${added} pins added, ${updated} refreshed`);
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
