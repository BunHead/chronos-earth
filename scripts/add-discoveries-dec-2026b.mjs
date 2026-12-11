/**
 * add-discoveries-dec-2026b.mjs — new finds reported in the first week of
 * December 2026.
 *
 * Batch 8, in the same shape as add-discoveries-dec-2026.mjs (batch 7) and
 * add-discoveries-nov-2026d.mjs (batch 6, which also had a fauna note). One
 * new pin (Elivavan rock shelter), notes on three pins already on the globe
 * (Colosseum, Carthago Nova, Battle of New Carthage) and one note on an
 * animal already in fauna.json (Velociraptor).
 *
 * Every row carries the report it comes from in `sourceUrl`. Each claim comes
 * from a single study, so each is hedged as that study's reading, not as a
 * settled fact. The report pages were read on 11 Dec 2026 (sci.news and
 * archaeology.org; phys.org and the Stony Brook release could not be opened
 * from the job's sandbox).
 *
 * WHEN. The new pin is a `discovery` row dated to the year the find was
 * published (2026), as in batch 7; the age of the site is in the note.
 *
 * WHERE. No report gives a point for the rock shelter, so the Elivavan pin is
 * APPROXIMATE: it is Fordata Island's Wikidata point (Q24966003, about
 * 7.03 S 131.96 E), not the shelter itself. No Wikidata Q-id is set on the
 * row, because that Q-id is the island, not the site.
 *
 * NOT ADDED. A separate Pterolestes fenex animal: the reports give no find
 * spot or rock unit for its specimens, so its pin would be a guess. It is
 * named in the Velociraptor note instead. See the pull request.
 *
 * NOTES. A note sets its row's `sourceUrl` to the note's source, as in the
 * earlier batches. No start/end year of any existing row is changed.
 *
 * Idempotent. New pins are refreshed by id; a note is set on its row by id.
 * add-discoveries-oct-2026.mjs runs this batch's events too.
 *
 *   node scripts/add-discoveries-dec-2026b.mjs
 *   node scripts/add-discoveries-dec-2026b.mjs --check
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FILE = join(__dirname, '..', 'public', 'data', 'imported', 'events.json');
const FAUNA_FILE = join(__dirname, '..', 'public', 'data', 'fauna.json');
const CHECK_ONLY = process.argv.includes('--check');

export const NEW_PINS = [
  {
    id: 'cur-find-elivavan-rock-shelter',
    name: 'Elivavan rock shelter: evidence of possible wallaby transport',
    category: 'discovery',
    startYear: 2026,
    lat: -7.03,
    lon: 131.96,
    notability: 65,
    dateNote:
      'Bones of two kinds of wallaby, the agile wallaby and a pademelon, lie in the oldest layers of this rock ' +
      'shelter on Fordata Island in the Tanimbar Islands, Indonesia, about 42,000 years ago. The island was ' +
      'then about 100 km (62 miles) off the western edge of Sahul, the land that joined Australia and New ' +
      'Guinea. Wallabies swim poorly, so the team (Kaharudin and others, ANU, Science 2026) reads this as ' +
      'people deliberately carrying them across open sea. That is one study\'s reading of one site. There are ' +
      'no wallabies on the island today: they lasted until some time in the 17th-19th centuries. The pin is ' +
      'approximate: it is the island\'s point, not the rock shelter\'s.',
    // Paper: https://doi.org/10.1126/science.aeh5214 (Science 394: 1110-1114)
    sourceUrl: 'https://archaeology.org/news/2026/12/07/migrants-carried-wallabies-to-eastern-indonesia-42000-years-ago/',
  },
];

const CARTAGENA_SOURCE =
  'https://archaeology.org/news/2026/12/07/archaeologists-may-have-identified-mass-grave-dating-to-the-second-punic-war/';

/** One-line notes on pins already on the globe, by id. */
export const NOTES = [
  {
    id: 'cur-colosseum',
    note:
      'In 2026 a University of Warwick team led by Mark Williams laser-scanned the dowel holes left by the ' +
      'lost bronze letters of the Colosseum\'s inscription. Alison Cooley\'s tentative re-reading suggests it ' +
      'may have credited Domitian\'s remodelling (the passages, lifts and trapdoors under the arena), not only ' +
      'Vespasian and Titus. If so, that could explain why the letters were taken down after Domitian was ' +
      'murdered in AD 96. It is one team\'s reading (Journal of Roman Archaeology), not a settled one.',
    sourceUrl: 'https://archaeology.org/news/2026/12/08/laser-scans-offer-new-look-at-roman-colosseum-inscription/',
  },
  {
    id: 'pl265849', // Carthago Nova (Cartagena)
    note:
      'In 2026 the skulls of 390 young men and 22 horses were reported from a pit about 5 by 4 m beneath the ' +
      'Roman amphitheatre, piled in three layers. Pottery, coins and radiocarbon dates on the horse bones point ' +
      'to Scipio\'s capture of the city in 209 BC, in the Second Punic War, or possibly to the mutiny against ' +
      'him in 206 BC (José Miguel Noguera Celdrán, University of Murcia). This is not settled: radiocarbon ' +
      'dating and DNA work on the human remains are still under way.',
    sourceUrl: CARTAGENA_SOURCE,
  },
  {
    id: 'q1591145', // Battle of New Carthage
    note:
      'A mass grave found beneath Cartagena\'s Roman amphitheatre (reported in 2026), holding the skulls of ' +
      '390 young men and 22 horses, may hold men killed in this battle: pottery, coins and horse-bone ' +
      'radiocarbon dates point here. A mutiny against Scipio in 206 BC is the other possibility, and work on ' +
      'the human remains is still under way.',
    sourceUrl: CARTAGENA_SOURCE,
  },
];

/** One-line notes on animals already in fauna.json, by id (added to `blurb`). */
export const FAUNA_NOTES = [
  {
    id: 'velociraptor',
    note:
      'A 2026 study (Napoli and others, PNAS) proposes that the Gobi fossils long filed as Velociraptor ' +
      'mongoliensis are really four kinds: V. mongoliensis, two new species (V. galtuul and V. djadokhtari) ' +
      'and a new genus and species, Pterolestes fenex. It rests on a few small skull features and a new ' +
      'statistical method, so it is one study\'s proposal, not yet a settled split.',
    // Also: https://phys.org/news/2026-12-gobi-fossils-reveal-multiple-velociraptor.html and
    // https://news.stonybrook.edu/newsroom/press-release/medical/multiple-species-of-the-fearsome-velociraptor-existed/
    sourceUrl: 'https://www.sci.news/paleontology/velociraptors-15249.html',
    paperUrl: 'https://doi.org/10.1073/pnas.2614968123',
  },
];

/** Add or refresh the pins and notes in `events` (in place). */
export function applyBatch(events) {
  const byId = new Map(events.map((e) => [e.id, e]));
  let added = 0, updated = 0, noted = 0;
  for (const p of NEW_PINS) {
    const own = byId.get(p.id);
    if (own) { Object.assign(own, p); updated++; }
    else { events.push({ ...p }); added++; console.log(`  + ${p.name} (${p.startYear})`); }
  }
  for (const n of NOTES) {
    const row = byId.get(n.id);
    if (!row) { console.log(`  ${n.id}: not on the globe — note skipped`); continue; }
    const base = (row.dateNote ?? '').replace(n.note, '').trim();
    row.dateNote = base ? `${base} ${n.note}` : n.note;
    row.sourceUrl = n.sourceUrl;
    noted++;
  }
  console.log(`dec-2026b: ${added} pins added, ${updated} refreshed, ${noted} notes set`);
}

/** Add the fauna lines to `fauna` (in place). */
export function applyFaunaNotes(fauna) {
  let noted = 0;
  for (const n of FAUNA_NOTES) {
    const row = fauna.find((f) => f.id === n.id);
    if (!row) { console.log(`  ${n.id}: not in fauna.json — note skipped`); continue; }
    const base = (row.blurb ?? '').replace(n.note, '').trim();
    row.blurb = base ? `${base} ${n.note}` : n.note;
    row.sourceUrl = n.sourceUrl;
    row.paperUrl = n.paperUrl;
    noted++;
  }
  console.log(`dec-2026b: ${noted} fauna notes set`);
}

async function main() {
  const doc = JSON.parse(await readFile(FILE, 'utf8'));
  applyBatch(doc.events);
  const fauna = JSON.parse(await readFile(FAUNA_FILE, 'utf8'));
  applyFaunaNotes(fauna.fauna);
  if (CHECK_ONLY) { console.log('(--check: nothing written)'); return; }
  await writeFile(FILE, JSON.stringify(doc));
  await writeFile(FAUNA_FILE, JSON.stringify(fauna, null, 2) + '\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
