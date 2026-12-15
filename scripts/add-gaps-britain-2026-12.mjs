/**
 * add-gaps-britain-2026-12.mjs — Gaps H2: Britain, Derbyshire first.
 *
 * Wave 2, PINS lane. Each row was checked against public/data/imported/events.json
 * on main 3f866ef5 before adding: by name, by Wikidata Q-id and by coordinates
 * within 1 km. None was present. Already on the globe, so NOT added: Chatsworth,
 * Hardwick Hall, Cromford Mill (as an invention row), Creswell Crags, Arbor Low,
 * Eyam and the Derby Silk Mill. Left out on purpose: Old Sarum (shares its site
 * with the Roman Sorviodunum row) and Jorvik (Viking York is the York row).
 * Nearby rows of other kinds (Ness of Brodgar, a settlement) are kept.
 *
 * WHEN. `startYear` is when the place the note describes was begun or founded.
 * Where sources give only a range, the note says the year is an approximation.
 * No existing row's start or end year is changed.
 *
 * SOURCES. Facts are from the English Wikipedia article on each place (CC BY-SA
 * 4.0), which cites Historic England, Historic Environment Scotland, Cadw, the
 * National Trust and English Heritage. Those pages could not be opened from the
 * job's sandbox (hosts blocked), so `sourceUrl` is the Wikipedia article.
 *
 * HEADLINE BUDGET. Every cur- row rides in core-index/headline.json, whose gzip
 * size is capped (src/lib/headlineTier.test.ts), so ids are short and points
 * are rounded to 3 decimals (about 100 m).
 *
 * `notability` is NOT a sitelink count. It is a hand-set weight, as in every
 * curated row: enough for the pin to hold its own in its region.
 *
 * Idempotent: merges by id. Each row has its wikidataId, so a later harvest
 * dedups against it.
 *
 *   node scripts/add-gaps-britain-2026-12.mjs
 *   node scripts/add-gaps-britain-2026-12.mjs --check
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FILE = join(__dirname, '..', 'public', 'data', 'imported', 'events.json');
const CHECK_ONLY = process.argv.includes('--check');

const W = (title) => `https://en.wikipedia.org/wiki/${title.replace(/ /g, '_')}`;

export const PLACES = [
  {
    id: 'cur-kedleston',
    name: 'Kedleston Hall',
    category: 'monument',
    // Commissioned and begun in 1759; finished 1765 (Wikipedia infobox).
    startYear: 1759,
    lat: 52.959,
    lon: -1.536,
    wikidataId: 'Q2443707',
    wikiTitle: 'Kedleston Hall',
    notability: 90, // Hand-set weight: enough to hold its own in Derbyshire.
    dateNote:
      'A grand country house near Derby, seat of the Curzon family, who have been at Kedleston since at least 1297. ' +
      'Sir Nathaniel Curzon began it in 1759 (finished about 1765); he moved the old village to make room, and only ' +
      'its 12th-century church remains. James Paine and Matthew Brettingham started the work, then the young Robert ' +
      'Adam took over and designed the Neoclassical rooms, including the Marble Hall (1763). Lord Curzon, Viceroy of India ' +
      '1899-1905, later lived here, and his collection from Asia is on show. Intact; National Trust.',
    sourceUrl: W('Kedleston Hall'),
  },
  {
    id: 'cur-calke-abbey',
    name: 'Calke Abbey',
    category: 'monument',
    // The present house was built 1701-1704. (A priory stood here from about 1115-1120.)
    startYear: 1701,
    lat: 52.8,
    lon: -1.456,
    wikidataId: 'Q5021459',
    wikiTitle: 'Calke Abbey',
    notability: 90, // Hand-set weight: enough to hold its own in Derbyshire.
    dateNote:
      'Not an abbey at all: a Baroque country house near Ticknall, built in 1701-1704 and named "Calke Abbey" only in ' +
      '1808. An Augustinian priory stood on the site from about 1115-1120 until Henry VIII closed it. The Harpur family ' +
      'owned the house for nearly 300 years. The National Trust took it in 1985 and shows many rooms just as they were ' +
      'handed over, in a state of slow decline. Intact; National Trust.',
    sourceUrl: W('Calke Abbey'),
  },
  {
    id: 'cur-sudbury-hall',
    name: 'Sudbury Hall',
    category: 'monument',
    // Built between 1660 and 1680 by George Vernon.
    startYear: 1660,
    lat: 52.886,
    lon: -1.765,
    wikidataId: 'Q3502926',
    wikiTitle: 'Sudbury Hall',
    notability: 90, // Hand-set weight: enough to hold its own in Derbyshire.
    dateNote:
      'One of England\'s finest Restoration houses, built between 1660 and 1680 by George Vernon, whose family came ' +
      'from Haddon Hall. Queen Adelaide, widow of William IV, rented it from 1840. Its rooms were Pemberley\'s ' +
      'interiors in the BBC\'s Pride and Prejudice (1995). Given to the National Trust in 1967; the servants\' wing ' +
      'houses the National Trust Museum of Childhood. Intact.',
    sourceUrl: W('Sudbury Hall'),
  },
  {
    id: 'cur-melbourne-hall',
    name: 'Melbourne Hall',
    category: 'monument',
    // The house was partly rebuilt in 1629-31 for Sir John Coke, on a manor of
    // the bishops of Carlisle; it is now a Georgian house.
    startYear: 1629,
    lat: 52.82,
    lon: -1.424,
    wikidataId: 'Q6811787',
    wikiTitle: 'Melbourne Hall',
    notability: 80, // Hand-set weight: enough to hold its own in south Derbyshire.
    dateNote:
      'A country house in Melbourne, south Derbyshire. Once a manor of the bishops of Carlisle, it was partly rebuilt ' +
      'in 1629-31 for Sir John Coke and is now a Georgian house. Thomas Coke laid out the formal gardens that survive, ' +
      'about 1696-1706. Their wrought-iron "Birdcage" arbour is by Robert Bakewell. The house later belonged to ' +
      'Lord Melbourne, Prime Minister 1835-41. Intact; privately owned and open to visitors.',
    sourceUrl: W('Melbourne Hall'),
  },
  {
    id: 'cur-maeshowe',
    name: 'Maeshowe',
    category: 'monument',
    // "Probably built around 2800 BC" (Wikipedia).
    startYear: -2800,
    lat: 58.997,
    lon: -3.188,
    wikidataId: 'Q507076',
    wikiTitle: 'Maeshowe',
    notability: 100, // Hand-set weight: a UNESCO Neolithic site in Orkney.
    dateNote:
      'A Neolithic chambered cairn and passage grave on Mainland Orkney, probably built around 2800 BC: a mound about ' +
      '35 m across over a stone chamber, some slabs weighing up to 30 tons. It is lined up so that sunlight at the ' +
      'winter solstice shines down the 11 m passage to the back wall of the chamber. In the 12th century Norse ' +
      'visitors broke in and carved the largest single collection of runic inscriptions known from one place, ' +
      'including "Ingigerth is the most beautiful of women". Part of the Heart of Neolithic Orkney World Heritage ' +
      'Site (1999).',
    sourceUrl: W('Maeshowe'),
  },
  {
    id: 'cur-brodgar',
    name: 'Ring of Brodgar',
    category: 'monument',
    // Built "c. 2250 BC" (Wikipedia infobox).
    startYear: -2250,
    lat: 59.001,
    lon: -3.23,
    wikidataId: 'Q643631',
    wikiTitle: 'Ring of Brodgar',
    notability: 100, // Hand-set weight: a UNESCO Neolithic site in Orkney.
    dateNote:
      'A Neolithic henge and stone circle on a narrow strip of land between two lochs on Mainland Orkney, built about ' +
      '2250 BC (date approximate). At 104 m across it is the third largest stone circle in the British Isles. It ' +
      'once had up to 60 stones; 27 still stood at the end of the 20th century. A ditch up to 3 m deep and 9 m wide ' +
      'was cut round it into solid sandstone. The nearby Ness of Brodgar is a separate settlement site. Part of the ' +
      'Heart of Neolithic Orkney World Heritage Site (1999); in the care of Historic Environment Scotland.',
    sourceUrl: W('Ring of Brodgar'),
  },
  {
    id: 'cur-callanish',
    name: 'Callanish Stones',
    category: 'monument',
    // Built "around c. 2750 BC" (Wikipedia).
    startYear: -2750,
    lat: 58.198,
    lon: -6.745,
    wikidataId: 'Q3242938',
    wikiTitle: 'Callanish Stones',
    notability: 100, // Hand-set weight: the great stone circle of the Hebrides.
    dateNote:
      'A stone circle with long rows of standing stones on the Isle of Lewis, in the Outer Hebrides, built around ' +
      '2750 BC (date approximate). Thirteen stones of local gneiss ring a ' +
      'central monolith 4.8 m high, with five rows of stones running out in a rough cross. A small chambered tomb ' +
      'lies inside the circle. Some have called it a lunar observatory; others think the alignments may be chance. ' +
      'Also called Calanais. In the care of Historic Environment Scotland.',
    sourceUrl: W('Callanish Stones'),
  },
  {
    id: 'cur-whitby-abbey',
    name: 'Whitby Abbey',
    category: 'monument',
    // The first monastery was founded in 657; the ruined church is of the later
    // Benedictine abbey.
    startYear: 657,
    lat: 54.488,
    lon: -0.608,
    wikidataId: 'Q1469493',
    wikiTitle: 'Whitby Abbey',
    notability: 100, // Hand-set weight: a famous ruin on the Yorkshire coast.
    dateNote:
      'Ruins of an abbey on the East Cliff above Whitby. King Oswy founded the first monastery here in 657 with Hilda ' +
      'as abbess; the poet Cædmon lived here, and the Synod of Whitby met here in 664 to settle the date of Easter. ' +
      'The first monastery was abandoned by the 9th century, probably because of Viking raids; the exact date is ' +
      'not known. The church whose ruins stand today belonged to the later Benedictine ' +
      'abbey, closed by Henry VIII between 1536 and 1545. German warships shelled it in December 1914. Bram Stoker set ' +
      'part of Dracula (1897) here. A ruin, in the care of English Heritage.',
    sourceUrl: W('Whitby Abbey'),
  },
  {
    id: 'cur-rievaulx',
    name: 'Rievaulx Abbey',
    category: 'monument',
    // Founded in 1132.
    startYear: 1132,
    lat: 54.258,
    lon: -1.117,
    wikidataId: 'Q1247496',
    wikiTitle: 'Rievaulx Abbey',
    notability: 100, // Hand-set weight: a great Cistercian ruin of North Yorkshire.
    dateNote:
      'The first Cistercian monastery in the north of England, founded in 1132 by twelve monks from Clairvaux, in a ' +
      'wooded dale by the River Rye near Helmsley. The monks moved the river three times in the 12th century to make ' +
      'flat land to build on. Under Abbot Aelred it grew to about 140 monks and 500 lay brothers. It grew rich from ' +
      'wool, lead and iron, and owned an early blast furnace at Laskill. Henry VIII closed it in 1538. A ruin, in the ' +
      'care of English Heritage.',
    sourceUrl: W('Rievaulx Abbey'),
  },
  {
    id: 'cur-tintern',
    name: 'Tintern Abbey',
    category: 'monument',
    // Founded on 9 May 1131.
    startYear: 1131,
    lat: 51.697,
    lon: -2.677,
    wikidataId: 'Q1439379',
    wikiTitle: 'Tintern Abbey',
    notability: 100, // Hand-set weight: the great abbey ruin of the Wye valley.
    dateNote:
      'Ruins of an abbey on the Welsh bank of the River Wye, which here is the border with England. Walter de Clare, ' +
      'Lord of Chepstow, founded it on 9 May 1131: the first Cistercian house in Wales and the second in Britain. The ' +
      'great church that stands today was rebuilt in 1269-1301. It fell into ruin after Henry VIII closed the ' +
      'monasteries. From the 18th century its ruins drew painters and poets, J. M. W. Turner among them (1794). In ' +
      'the care of Cadw since 1984.',
    sourceUrl: W('Tintern Abbey'),
  },
  {
    id: 'cur-iron-bridge',
    name: 'The Iron Bridge',
    category: 'monument',
    // Begun November 1777; the iron ribs first spanned the river on 2 July 1779;
    // opened to traffic 1 January 1781. 1779 is the year the bridge was raised.
    startYear: 1779,
    lat: 52.627,
    lon: -2.485,
    wikidataId: 'Q99200',
    wikiTitle: 'The Iron Bridge',
    notability: 110, // Hand-set weight: a symbol of the Industrial Revolution.
    dateNote:
      'The first major bridge in the world made of cast iron, over the River Severn in the Ironbridge Gorge, ' +
      'Shropshire. Designed by Thomas Farnolls Pritchard and cast by Abraham Darby III. Work began in November 1777; ' +
      'the five iron ribs first spanned the river on 2 July 1779, and the bridge opened to traffic on 1 January 1781. ' +
      'Its single arch is about 100 ft (30.6 m) across and used about 378 tons of iron in almost 1,700 parts. Closed ' +
      'to vehicles in 1934. Part of the Ironbridge Gorge World Heritage Site (1986). Not to be confused with the ' +
      '"Battle of the Iron Bridge" (a different place).',
    sourceUrl: W('The Iron Bridge'),
  },
  {
    id: 'cur-westminster-abbey',
    name: 'Westminster Abbey',
    category: 'monument',
    // The present church was begun in 1245 under Henry III. Edward the
    // Confessor's earlier church was consecrated on 28 December 1065.
    startYear: 1245,
    lat: 51.499,
    lon: -0.127,
    wikidataId: 'Q5933',
    wikiTitle: 'Westminster Abbey',
    notability: 130, // Hand-set weight: a world landmark in London.
    dateNote:
      'The coronation church of England. Benedictine monks were here by the mid-10th century; Edward the Confessor\'s ' +
      'church was consecrated on 28 December 1065, a week before he died. Since 1066 it has seen the coronations of 40 ' +
      'English and British monarchs, starting with William the Conqueror on 25 December 1066, after the Battle of ' +
      'Hastings. The present Gothic church was begun in 1245 under Henry III; the two west towers were added in the ' +
      '1740s by Nicholas Hawksmoor and John James. More than 3,300 people are buried here, including the Unknown ' +
      'Warrior. Part of a UNESCO World Heritage Site with the Palace of Westminster (1987). Intact.',
    sourceUrl: W('Westminster Abbey'),
  },
];

/** Add or refresh the places in `events` (in place). */
export function applyBatch(events) {
  const byId = new Map(events.map((e) => [e.id, e]));
  let added = 0, updated = 0;
  for (const c of PLACES) {
    const own = byId.get(c.id);
    if (own) { Object.assign(own, c); updated++; continue; }
    const twin = events.find((e) => e.wikidataId === c.wikidataId);
    if (twin) { console.log(`  ${c.name}: already on the globe as ${twin.id} — skipped`); continue; }
    events.push({ ...c });
    added++;
    console.log(`  + ${c.name} (${c.startYear})`);
  }
  console.log(`gaps-britain-2026-12: ${added} added, ${updated} refreshed`);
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
