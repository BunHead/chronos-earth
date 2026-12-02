/**
 * add-discoveries-dec-2026.mjs — new finds reported at the end of November
 * and in early December 2026.
 *
 * Batch 7, in the same shape as add-discoveries-nov-2026d.mjs (batch 6). One
 * new pin (Rajeh Plateau Site 1) and one-line notes on three pins already on
 * the globe (Terracotta Army, Heian-kyō, Perge). The one new animal of the
 * batch (the Malagasy dwarf hippos) is in HAND_PLACED in add-dinosaurs.mjs.
 *
 * Every row carries the report it comes from in `sourceUrl`, and its claims
 * are hedged as that report hedges them. The facts are those in the checked
 * discoveries list of 2 Dec 2026; the source pages themselves could not be
 * opened from the job's sandbox (no network to those hosts).
 *
 * WHEN. The new pin is a `discovery` row dated to the year the find was
 * published (2026); the age of the site itself is in the note.
 *
 * WHERE. No report gives a point, so the Rajeh pin is APPROXIMATE: it is
 * the point for Farafra Oasis town (about 27.06 N 27.97 E, set by hand from
 * memory of the Wikipedia point, not re-checked), NOT the site, which the
 * reports place only on the Rajeh plateau by old lake beds in the Farafra
 * Depression. Check it when a gazetteer can be reached. No Wikidata Q-id set.
 *
 * NOTES. A note sets its row's `sourceUrl` to the note's source, as in the
 * earlier batches, except where it says `keepSourceUrl`: then the row keeps
 * its earlier source and the note cites its own inline. No start/end year of any existing row is changed.
 *
 * NOT ADDED. See the pull request: the Early Cretaceous hadrosauroid of the
 * Erlian Basin (the paper could not be found, and no species name or
 * coordinate is published in the summary).
 *
 * Idempotent. New pins are refreshed by id; a note is set on its row by id.
 * add-discoveries-oct-2026.mjs runs this batch too.
 *
 *   node scripts/add-discoveries-dec-2026.mjs
 *   node scripts/add-discoveries-dec-2026.mjs --check
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FILE = join(__dirname, '..', 'public', 'data', 'imported', 'events.json');
const CHECK_ONLY = process.argv.includes('--check');

export const NEW_PINS = [
  {
    id: 'cur-find-rajeh-plateau-site-1',
    name: 'Rajeh Plateau Site 1: a prehistoric settlement',
    category: 'discovery',
    startYear: 2026,
    lat: 27.06,
    lon: 27.97,
    notability: 65,
    dateNote:
      'A large prehistoric settlement in the Farafra Depression, Egypt\'s Western Desert, beside old lake beds: ' +
      'about 200 stone structures, hearths and spreads of stone tools. Its age is only PROVISIONAL: about 8,500 ' +
      'years ago (about 6500 BC), by comparison with sites at Wadi el-Obeid, Dakhla and Kharga. It has not yet ' +
      'been radiocarbon dated. The pin is approximate: it is Farafra Oasis, not the site, whose own point the ' +
      'reports do not give.',
    // Also: https://archaeologymag.com/2026/11/8500-year-old-settlement-in-egypts-western-desert/
    sourceUrl: 'https://archaeology.org/news/2026/12/01/prehistoric-settlement-uncovered-in-egypts-western-desert/',
  },
];

/** One-line notes on pins already on the globe, by id. */
export const NOTES = [
  {
    id: 'cur-terracotta-army',
    note:
      'In 2026 Charlton and Du (Antiquity) reported a probable corselet of iron scale armour from Tomb M1, the ' +
      'richest and best-preserved Qin tomb yet dug in the First Emperor\'s mausoleum complex: roughly 800-1,200 ' +
      'perforated forged iron scales, perhaps about 10 kg, some keeping red colour and a black layer that may be ' +
      'lacquer. Iron is rare there beside tens of thousands of bronze weapons, so the authors read the occupant ' +
      'as probably a high-ranking general or official, possibly royal; that is their reading, not proof. ' +
      'https://www.antiquity.ac.uk/news/2026/rare-iron-armour-discovered-mausoleum-chinas-first-emperor',
    // Paper: https://www.cambridge.org/core/journals/antiquity/article/iron-scale-armour-from-the-mausoleum-of-chinas-first-emperor-and-its-wider-context/FEB1E75A295B0E9594F74367A462EDE7
    sourceUrl: 'https://www.antiquity.ac.uk/news/2026/rare-iron-armour-discovered-mausoleum-chinas-first-emperor',
    // The row's sourceUrl is the earlier fingerprint study (batch 2, checked by
    // discoveriesOct2026b.test.ts), so it is kept and this source is cited in
    // the note itself, as that earlier note does.
    keepSourceUrl: true,
  },
  {
    id: 'q751907', // Heian-kyō
    note:
      'A dig at the Heiankyu palace site has identified Anpukuden Hall, where court physicians lived inside the ' +
      'Dairi (the imperial residence). A stone-lined rain ditch is thought to date from the rebuild of AD 960 ' +
      '(Tamiki Kunishita, Ryukoku University).',
    sourceUrl: 'https://archaeology.org/news/2026/12/01/physicians-quarters-identified-in-japanese-imperial-palace/',
  },
  {
    id: 'q719815', // Perge
    note:
      'In late November 2026 Turkey\'s Culture and Tourism Ministry reported an intact life-size (174 cm) marble ' +
      'statue of a woman, of the 2nd century AD and in the Pudicitia style, found about 3 m down in the ' +
      'palaestra of the North Baths.',
    // Also: https://english.news.cn/20261201/ec5f9df48421447a8dfd5ca77a634a49/c.html
    sourceUrl: 'https://www.anatolianarchaeology.net/1800-year-old-life-size-marble-statue-of-a-woman-discovered-in-perge/',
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
    if (!n.keepSourceUrl) row.sourceUrl = n.sourceUrl;
    noted++;
  }
  console.log(`dec-2026: ${added} pins added, ${updated} refreshed, ${noted} notes set`);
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
