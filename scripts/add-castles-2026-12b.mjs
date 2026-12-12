/**
 * add-castles-2026-12b.mjs — Castles B: later castles of northern and western
 * England, Wales and Cornwall.
 *
 * Wave 2, PINS lane. Twelve castles, chosen from the brief's list of twenty as
 * the best documented (most are in the care of English Heritage or Cadw). The
 * other eight are listed as batch B2 in the pull request.
 *
 * CHECKED BEFORE ADDING (main 642ac59d, 11 Dec 2026): none of the twelve is on
 * the globe, by name, by Wikidata Q-id or within 1 km. Three share ground with
 * older rows on purpose (different era, different thing):
 *   - Scarborough Castle: the Roman signal station on the same headland
 *     (pl272290639, 0.14 km).
 *   - Tintagel Castle: the Artognou stone, found there in 1998 (q3903542).
 *   - Goodrich Castle: the Roman site Huntsham nearby (pl79521).
 * Castles A (scripts/add-castles-2026-12a.mjs, PR #223) is a separate batch
 * with no castle in common.
 *
 * WHEN. `startYear` is the start of the castle as a castle, not any older fort
 * or palace on the site; those are in the note. Where a source gives only a
 * decade or a "probably", the note says so. No existing row's year changes.
 *
 * WHERE. Each point is the castle's Wikidata P625 coordinate (query.wikidata.org,
 * 11 Dec 2026).
 *
 * SOURCES. Facts are from the English Wikipedia article on each castle (CC
 * BY-SA 4.0), which cites English Heritage, Cadw and Historic England, as in
 * Castles A; the official pages could not be opened from the job's sandbox.
 * Tintagel and Castell Coch were also checked against English Heritage and
 * Cadw through search results, and those pages are their `sourceUrl`. Facts
 * are cited and summarised in our own words; no text is copied.
 *
 * 3D. Seven castles whose real form the square curtain-and-keep archetype
 * would misdraw are added to NO_3D_NAMES (scripts/monument-archetype.mjs and
 * src/lib/panel.ts, in parity). Castell Coch and Castell y Bere have no
 * "castle" keyword, so they get no 3D button anyway. Bamburgh, Scarborough
 * and Goodrich keep the archetype: each has a square keep inside a curtain wall.
 *
 * `notability` is NOT a sitelink count. It is a hand-set weight, as in every
 * curated row: enough for the pin to hold its own in its region.
 *
 * Idempotent: merges by id, and skips a castle whose Q-id is already on file.
 *
 *   node scripts/add-castles-2026-12b.mjs
 *   node scripts/add-castles-2026-12b.mjs --check
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FILE = join(__dirname, '..', 'public', 'data', 'imported', 'events.json');
const CHECK_ONLY = process.argv.includes('--check');

const W = (title) => `https://en.wikipedia.org/wiki/${title.replace(/ /g, '_')}`;

export const CASTLES_B = [
  {
    id: 'cur-bamburgh-castle',
    name: 'Bamburgh Castle',
    category: 'monument',
    // The Norman castle stood by 1095, when William II besieged it. The older
    // British and Anglian fortress on the rock is in the note.
    startYear: 1095,
    lat: 55.60936,
    lon: -1.711,
    wikidataId: 'Q2026185',
    wikiTitle: 'Bamburgh Castle',
    // Hand-set weight: a famous castle, a little above the rest of the batch.
    notability: 100,
    dateNote:
      'The rock was a fortress long before the castle: a British stronghold called Din Guarie, perhaps the seat of the kings ' +
      'of Bernicia from the 5th century, taken by the Anglian king Ida in 547 (early dates are uncertain). ' +
      'The Normans built a new castle here, which is the core of the one standing today. William II besieged it in 1095, ' +
      'when its owner rebelled, and it then passed to the Crown; the keep was finished by 1164, probably under Henry II. ' +
      'In 1464, in the Wars of the Roses, it was besieged for nine months and became the first castle in Britain taken by gunfire. ' +
      'It decayed in the 1600s and was restored in the 1700s and 1800s, last by the industrialist William Armstrong. ' +
      'Privately owned and open to visitors.',
    sourceUrl: W('Bamburgh Castle'),
  },
  {
    id: 'cur-warkworth-castle',
    name: 'Warkworth Castle',
    category: 'monument',
    // First recorded in a charter of 1157-1164; its founding date is unknown.
    startYear: 1157,
    lat: 55.3452,
    lon: -1.61178,
    wikidataId: 'Q922422',
    wikiTitle: 'Warkworth Castle',
    notability: 90, // Hand-set weight: enough to hold its own in Northumberland.
    dateNote:
      'When it was founded is not known: perhaps by Prince Henry of Scotland in the mid-1100s, or by Henry II of England. ' +
      'It is first recorded in a charter of 1157-1164, when Henry II gave it to Roger fitz Richard; it was then a weak timber castle. ' +
      'The Scots besieged it twice in 1327 without taking it. The Percy family held it from 1345, and the 1st Earl of ' +
      'Northumberland added the great keep, shaped like a cross, in the late 1300s. It was damaged in the Civil War of the 1640s. ' +
      'In state care since 1922; English Heritage has looked after it since 1984.',
    sourceUrl: W('Warkworth Castle'),
  },
  {
    id: 'cur-scarborough-castle',
    name: 'Scarborough Castle',
    category: 'monument',
    // William le Gros built a timber castle after 1138; the stone castle is Henry II's, from the 1150s.
    startYear: 1138,
    lat: 54.2869,
    lon: -0.38803,
    wikidataId: 'Q1963850',
    wikiTitle: 'Scarborough Castle',
    notability: 90, // Hand-set weight: enough to hold its own on the Yorkshire coast.
    dateNote:
      'A royal fortress on a headland over the North Sea. The headland was used long before: there was an Iron Age settlement ' +
      'and a Roman signal station here. William le Gros, Earl of York from 1138, built a timber castle; Henry II replaced it ' +
      'with the stone castle from the 1150s. In the Civil War it held out for five months before surrendering on 25 July 1645, ' +
      'and was besieged again in 1648, and it has been a ruin since. German warships shelled the town and castle on 16 December 1914, ' +
      'damaging the keep and walls. In the care of English Heritage.',
    sourceUrl: W('Scarborough Castle'),
  },
  {
    id: 'cur-tintagel-castle',
    name: 'Tintagel Castle',
    category: 'monument',
    // Richard, Earl of Cornwall, bought the site in May 1233 and built the
    // castle (English Heritage). The older settlement is in the note.
    startYear: 1233,
    lat: 50.6683,
    lon: -4.7608,
    wikidataId: 'Q934922',
    wikiTitle: 'Tintagel Castle',
    // Hand-set weight: famous for its legend, a little above the rest of the batch.
    notability: 100,
    dateNote:
      'Long before the castle, from about AD 450 to 650, this was a rich, important site that traded with the Mediterranean, ' +
      'probably a stronghold of the rulers of Dumnonia (Devon and Cornwall); digs in 2016-2017 found the outlines of buildings ' +
      'from the 5th or 6th century. Around 1138 Geoffrey of Monmouth wrote that King Arthur was conceived here. ' +
      'That is legend, not history, but it made the place famous. Richard, Earl of Cornwall, bought the island in May 1233 ' +
      'and built the castle, perhaps to match the story. It was little used and was called ruinous by 1337. ' +
      'Owned by the Duchy of Cornwall and cared for by English Heritage.',
    // Also: https://en.wikipedia.org/wiki/Tintagel_Castle
    sourceUrl: 'https://www.english-heritage.org.uk/visit/places/tintagel-castle/history-and-legend/history/',
  },
  {
    id: 'cur-restormel-castle',
    name: 'Restormel Castle',
    category: 'monument',
    // Probably built around 1100 as a motte and bailey, by the sheriff Baldwin Fitz Turstin.
    startYear: 1100,
    lat: 50.4217,
    lon: -4.6704,
    wikidataId: 'Q1140030',
    wikiTitle: 'Restormel Castle',
    notability: 90, // Hand-set weight: enough to hold its own in Cornwall.
    dateNote:
      'Probably first built around 1100 as an earth and timber castle by Baldwin Fitz Turstin, the local sheriff; the date is approximate. ' +
      'Its perfectly round stone wall is the best preserved shell keep in England and Wales. Richard, Earl of Cornwall, was given it ' +
      'in 1270, and his son Edmund made it his main base, with fine rooms inside the ring. Edward the Black Prince stayed here in ' +
      '1354 and 1365. It was a ruin by the 1500s; in the Civil War it was stormed on 21 August 1644, and by 1649 it was beyond repair. ' +
      'In the care of English Heritage.',
    sourceUrl: W('Restormel Castle'),
  },
  {
    id: 'cur-goodrich-castle',
    name: 'Goodrich Castle',
    category: 'monument',
    // "Godric's Castle" existed by 1101.
    startYear: 1101,
    lat: 51.8767,
    lon: -2.6157,
    wikidataId: 'Q5583571',
    wikiTitle: 'Goodrich Castle',
    notability: 90, // Hand-set weight: enough to hold its own in Herefordshire.
    dateNote:
      'Probably begun after the Norman Conquest by Godric of Mappestone as an earth and timber castle; it was known as ' +
      "Godric's Castle by 1101. A square stone keep replaced it in the mid-1100s, and in the 1280s the castle was rebuilt round the keep " +
      'with walls and three great towers, as a comfortable home as well as a fortress. In the Civil War Colonel John Birch took it in 1646 ' +
      'with the help of a huge mortar called Roaring Meg, and it was then slighted (made useless as a fort). In the care of English Heritage.',
    sourceUrl: W('Goodrich Castle'),
  },
  {
    id: 'cur-raglan-castle',
    name: 'Raglan Castle',
    category: 'monument',
    // Sir William ap Thomas bought the manor in 1432 and began the present castle.
    startYear: 1432,
    lat: 51.7703,
    lon: -2.85006,
    wikidataId: 'Q2630723',
    wikiTitle: 'Raglan Castle',
    notability: 90, // Hand-set weight: enough to hold its own in Monmouthshire.
    dateNote:
      'A late castle, built as a grand home as much as a fortress. Sir William ap Thomas bought the manor in 1432 and began the ' +
      'present castle, including the six-sided Great Tower; his son William Herbert added much more in the 1460s, and the Somerset ' +
      'family made it grander still, with gardens, up to the early 1600s. In the Civil War it held out for the King until it was taken ' +
      'in 1646; its walls were then slighted, and it became a ruin. In the care of Cadw.',
    sourceUrl: W('Raglan Castle'),
  },
  {
    id: 'cur-kidwelly-castle',
    name: 'Kidwelly Castle',
    category: 'monument',
    // Roger, Bishop of Salisbury, became lord of Kidwelly in 1106 and built the first castle soon after.
    startYear: 1106,
    lat: 51.73941,
    lon: -4.30574,
    wikidataId: 'Q1585849',
    wikiTitle: 'Kidwelly Castle',
    notability: 90, // Hand-set weight: enough to hold its own in Carmarthenshire.
    dateNote:
      'Roger, Bishop of Salisbury, became lord of Kidwelly in 1106 and soon built an earth and timber castle here. ' +
      'The Welsh took it several times in the 1100s; in 1136 Princess Gwenllian was killed after a battle near the castle. ' +
      'The stone castle was probably begun in the 1270s by Payn de Chaworth, with a square inner ward and round towers, and outer ' +
      'walls were added in the 1300s. The great gatehouse was begun in 1388-89 and finished in 1422, after the castle held out in a siege ' +
      'during the Glyndŵr rising in 1403. It fell into ruin after 1531. In the care of Cadw.',
    sourceUrl: W('Kidwelly Castle'),
  },
  {
    id: 'cur-castell-coch',
    name: 'Castell Coch',
    category: 'monument',
    // The stone castle of Gilbert de Clare, 1267-1277; rebuilt 1875-1891. A
    // Norman earthwork castle came first, after 1081 (in the note).
    startYear: 1267,
    lat: 51.53583,
    lon: -3.25472,
    wikidataId: 'Q2704850',
    wikiTitle: 'Castell Coch',
    notability: 90, // Hand-set weight: enough to hold its own near Cardiff.
    dateNote:
      'Two castles in one. The Normans first built an earth castle here after 1081. Gilbert de Clare built a stone castle on it ' +
      'between 1267 and 1277; it may have been destroyed in a Welsh revolt in 1314, and it stood in ruins for centuries. ' +
      'What you see today is a Victorian rebuild on the medieval remains: the architect William Burges rebuilt it for the ' +
      '3rd Marquess of Bute, the outside from 1875 and the rich interiors after that. Burges died in 1881, and his team finished ' +
      'the work in 1891. In state care since 1950; looked after by Cadw.',
    // Also: https://en.wikipedia.org/wiki/Castell_Coch (1267-1277, 1314, 1950)
    sourceUrl: 'https://cadw.gov.wales/more-about-castell-coch',
  },
  {
    id: 'cur-criccieth-castle',
    name: 'Criccieth Castle',
    category: 'monument',
    // Begun in the 1230s by Llywelyn ap Iorwerth; 1230 marks the decade.
    startYear: 1230,
    lat: 52.91611,
    lon: -4.2325,
    wikidataId: 'Q1139896',
    wikiTitle: 'Criccieth Castle',
    notability: 90, // Hand-set weight: enough to hold its own in Gwynedd.
    dateNote:
      'Built on a rocky headland by the Welsh prince Llywelyn ap Iorwerth (Llywelyn the Great), begun in the 1230s; the exact year ' +
      'is not known. His grandson Llywelyn ap Gruffudd probably added the outer ward. Edward I took it in 1283 and strengthened it. ' +
      'It was besieged in 1294-95 and captured in 1404 during the revolt of Owain Glyndŵr, and was a ruin by the 1450s. ' +
      'The twin-towered gatehouse still stands almost to its full height. In the care of Cadw.',
    sourceUrl: W('Criccieth Castle'),
  },
  {
    id: 'cur-dolbadarn-castle',
    name: 'Dolbadarn Castle',
    category: 'monument',
    // Built in the 1220s or 1230s by Llywelyn the Great; 1220 marks the earlier decade.
    startYear: 1220,
    lat: 53.11658,
    lon: -4.1142,
    wikidataId: 'Q2078555',
    wikiTitle: 'Dolbadarn Castle',
    notability: 90, // Hand-set weight: enough to hold its own in Snowdonia.
    dateNote:
      'Built in the 1220s or 1230s by Llywelyn the Great at the foot of the Llanberis Pass; the exact date is not known. ' +
      'The historian Richard Avent calls its round stone tower the finest surviving Welsh round tower. Edward I took it in 1284 and reused some of its timber for ' +
      'his new castle at Caernarfon. It became a manor house and then a ruin, and in the 1700s and 1800s it was a favourite subject ' +
      'for painters. In the care of Cadw.',
    sourceUrl: W('Dolbadarn Castle'),
  },
  {
    id: 'cur-castell-y-bere',
    name: 'Castell y Bere',
    category: 'monument',
    // Llywelyn the Great took control of Meirionnydd in 1221 and then began the castle.
    startYear: 1221,
    lat: 52.65826,
    lon: -3.97107,
    wikidataId: 'Q1048693',
    wikiTitle: 'Castell y Bere',
    notability: 90, // Hand-set weight: enough to hold its own in Gwynedd.
    dateNote:
      'Built in the 1220s by Llywelyn the Great, after he took control of Meirionnydd in 1221, to guard the south-west of Gwynedd. ' +
      "English forces took it on 25 April 1283, after the death of Llywelyn's grandson Llywelyn ap Gruffudd, and Edward I enlarged it. " +
      "In 1294 it was besieged during Madog ap Llywelyn's revolt and apparently burnt; it was never repaired and fell into ruin. " +
      'In the care of Cadw.',
    sourceUrl: W('Castell y Bere'),
  },
];

/** Add or refresh the castles in `events` (in place). Returns the counts. */
export function applyBatch(events) {
  const byId = new Map(events.map((e) => [e.id, e]));
  const byQid = new Map(events.filter((e) => e.wikidataId).map((e) => [e.wikidataId, e]));
  let added = 0, updated = 0, skipped = 0;
  for (const c of CASTLES_B) {
    const own = byId.get(c.id);
    if (own) { Object.assign(own, c); updated++; continue; }
    const twin = byQid.get(c.wikidataId);
    if (twin) {
      console.log(`  ${c.name}: already on the globe as ${twin.id} — skipped`);
      skipped++;
      continue;
    }
    events.push({ ...c });
    added++;
    console.log(`  + ${c.name} (${c.startYear})`);
  }
  console.log(`castles-2026-12b: ${added} added, ${updated} refreshed, ${skipped} skipped`);
  return { added, updated, skipped };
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
