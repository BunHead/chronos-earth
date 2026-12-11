/**
 * add-great-wall-dynasties-2026-12.mjs — the Great Wall of China, dynasty by
 * dynasty, and the plain answer to "was it ever finished?".
 *
 * WHAT IT ADDS. Eight pins for walls of dynasties and states the globe did not
 * show yet (Qi, Wei, Yan, the Qin dynasty twice, Northern Qi, Jin and the Ming
 * east end at Hushan), and two notes on pins already there:
 *   - cur-great-wall-earliest (the Chu wall, the start of the story): a dated,
 *     dynasty-by-dynasty summary and the answer. Its year (-700) is NOT changed.
 *   - cur-great-wall-badaling (the pin most people open): one line pointing to
 *     that summary. Its year (1505) is NOT changed.
 *
 * NOT PINNED (no point that could be sourced; they are in the summary note):
 * Zhao, Zhongshan, the Qin state wall of the 3rd century BC, Northern Wei and
 * Sui. Wikidata's Zhao wall item (Q10540874) has no coordinates, and the
 * OpenStreetMap copy read for this batch names none of these walls.
 *
 * WHERE EACH POINT COMES FROM (said again in each row's comment):
 *   - Wikidata P625 where the wall has an item with coordinates (Qi Q522867,
 *     Wei Q1523575, Hushan Q1190340). Read through the Wikidata API on
 *     11 Dec 2026.
 *   - A point on a wall way OpenStreetMap names for that dynasty (Qin, Northern
 *     Qi, Jin): the middle vertex of the way, read from the Overture Maps copy
 *     of OpenStreetMap, release 2026-11-18.0 (the source of
 *     scripts/fetch-ming-great-wall.py). OpenStreetMap data (c) OpenStreetMap
 *     contributors, ODbL 1.0. The OSM way id is in the row's comment.
 *   - A county centre from English Wikipedia where only a county is known
 *     (Yan: Jianping; the Qin start: Lintao). Those pins say so in the note.
 *
 * FACTS. From English Wikipedia (CC BY-SA 4.0): "Great Wall of China",
 * "History of the Great Wall of China", "Great Wall of Qi", "Hushan Great
 * Wall" and "Lintao County", read on 11 Dec 2026, and the sources they cite
 * (the National Cultural Heritage Administration's survey; BBC News,
 * 20 April 2009). The NCHA, UNESCO and the two secondary length sites named in
 * the brief could not be opened from the job's sandbox (no network to those
 * hosts), so their figures are given only as Wikipedia reports them, rounded.
 * No figure was taken from memory.
 *
 * `notability` is a hand-set weight, not a sitelink count: 120, a little below
 * the Ming sections (150), which carry 3D models.
 *
 * MODELS. None. The names are chosen so no 3D model claims them (the Ming
 * brick model answers only "Great Wall of China ..." and "Badaling"); the
 * test (greatWallDynasties.test.ts) checks that each gets no model at all.
 *
 * Idempotent. Pins are merged by id; a note is set on its row by id, replacing
 * its own earlier copy. The nightly harvest runs this AFTER
 * add-curated-places.mjs, which re-writes the two notes' rows from scratch.
 *
 *   node scripts/add-great-wall-dynasties-2026-12.mjs
 *   node scripts/add-great-wall-dynasties-2026-12.mjs --check
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FILE = join(__dirname, '..', 'public', 'data', 'imported', 'events.json');
const CHECK_ONLY = process.argv.includes('--check');

const WP_GWC = 'https://en.wikipedia.org/wiki/Great_Wall_of_China';
const WP_HISTORY = 'https://en.wikipedia.org/wiki/History_of_the_Great_Wall_of_China';
const OSM = 'OpenStreetMap (c) OpenStreetMap contributors, ODbL 1.0';

export const NEW_PINS = [
  {
    id: 'cur-great-wall-qi',
    name: 'Great Wall of Qi',
    category: 'monument',
    // 441 BC: the Tsinghua bamboo strips (Xinian) say Qi built the wall "for
    // the first time" then (Pines 2018, via Wikipedia).
    startYear: -441,
    // Wikidata P625 of Q522867, in the hills of Huangdao, Qingdao, near the
    // wall's east end on the Yellow Sea.
    lat: 35.97007,
    lon: 120.0761,
    wikidataId: 'Q522867',
    wikiTitle: 'Great Wall of Qi',
    notability: 120, // hand-set weight (see the header)
    dateNote:
      'The oldest Great Wall that still stands in China. The state of Qi built it, by the best written ' +
      'date in 441 BC, against attacks from Jin and Yue. A dig at Guangli in 2024 suggested the oldest parts ' +
      'may be older still, from the Western Zhou (1046-771 BC); that is one report, not settled. It runs for ' +
      'about 600 km (an estimate) over the hills of central Shandong, from Jinan to the Yellow Sea at ' +
      'Qingdao. Large parts can still be seen. The pin is Wikidata\'s point for the wall, near its east end.',
    sourceUrl: 'https://en.wikipedia.org/wiki/Great_Wall_of_Qi',
  },
  {
    id: 'cur-great-wall-wei',
    name: 'Great Wall of Wei (Hexi Wall)',
    category: 'monument',
    // Wikipedia: the Hexi Wall was "completed in 361 BC".
    startYear: -361,
    // Wikidata P625 of Q1523575 (the Wei Great Wall site, a protected site in
    // eastern Shaanxi).
    lat: 34.55741,
    lon: 110.07288,
    wikidataId: 'Q1523575',
    wikiTitle: 'History of the Great Wall of China',
    notability: 120, // hand-set weight (see the header)
    dateNote:
      'The state of Wei built two walls. The Hexi Wall, on its north-west border facing Qin, was finished ' +
      'in 361 BC; a southern wall facing Han followed in 356 BC (dates as Wikipedia gives them). Qin drove ' +
      'Wei out of the land west of the Yellow River in 340 BC and later took the Wei walls into its own. ' +
      'Ruins of the western wall can be seen at Hancheng, Shaanxi. The pin is Wikidata\'s point for the Wei ' +
      'Great Wall site, not a surveyed point on the wall.',
    sourceUrl: WP_HISTORY,
  },
  {
    id: 'cur-great-wall-yan',
    name: 'Yan Great Wall (Jianping)',
    category: 'monument',
    // Hedged: built under King Zhao of Yan (r. 311-279 BC), after Qin Kai
    // drove back the Donghu; no single year is given, so "about 300 BC".
    startYear: -300,
    // The centre of Jianping County, Liaoning (English Wikipedia: 41°24'N
    // 119°39'E). A county centre, not a point on the wall.
    lat: 41.4,
    lon: 119.65,
    wikiTitle: 'History of the Great Wall of China',
    notability: 120, // hand-set weight (see the header)
    dateNote:
      'The state of Yan, the furthest east of the three northern states, built its wall after its general ' +
      'Qin Kai drove the Donghu people back, under King Zhao of Yan (r. 311-279 BC); about 300 BC, hedged. ' +
      'It ran from the Liaodong peninsula through Chifeng into northern Hebei. Its best surviving stretch is ' +
      'in Jianping County, Chaoyang; Yan ruins have also been found near Badaling. In 214 BC the Qin joined ' +
      'it to the walls of Zhao and Qin. The pin is approximate: it is the county centre, not the wall.',
    sourceUrl: WP_HISTORY,
  },
  {
    id: 'cur-great-wall-qin-lintao',
    name: 'Qin Great Wall start, Lintao',
    category: 'monument',
    // Hedged: Meng Tian was sent north in 215 BC; new walls were built in
    // 214 BC and probably finished by 212 BC (Wikipedia).
    startYear: -214,
    // English Wikipedia point for Lintao County, Gansu (35°22'45.92"N
    // 103°51'23.04"E): the county seat, not a point on the wall.
    lat: 35.37942,
    lon: 103.8564,
    wikiTitle: 'History of the Great Wall of China',
    notability: 120, // hand-set weight (see the header)
    dateNote:
      'Where the Qin Great Wall began. After the First Emperor united China in 221 BC, his general Meng Tian ' +
      'was sent north in 215 BC. He linked the old northern walls of Qin, Zhao and Yan, and walls inside ' +
      'China were pulled down. The work went on in 214 BC and was probably done by 212 BC (hedged). Before ' +
      'he was forced to kill himself in 210 BC, Meng Tian said he had built walls "beginning at Lintao and ' +
      'reaching to Liaodong". Most Qin walls were rammed earth and few sections remain; no record gives ' +
      'their exact length or course. Scholars have asked where Qin-era Lintao lay; the pin is the modern ' +
      'county seat. Survey total for Qin, Han and earlier walls: about 3,080 km (NCHA, via Wikipedia).',
    sourceUrl: WP_HISTORY,
  },
  {
    id: 'cur-great-wall-qin-yinshan',
    name: 'Qin Great Wall in the Yin Mountains',
    category: 'monument',
    // Hedged: Meng Tian's walls beyond the northern loop of the Yellow River,
    // 215-212 BC (Wikipedia). The pin's year is the main building year.
    startYear: -214,
    // Middle vertex of OSM way 1557434433, "Xiao Shetai Qin Great Wall"
    // (stone), one of the ways OSM tags "Qin dynasty Great Wall" north of
    // Baotou, Inner Mongolia. Overture 2026-11-18.0.
    lat: 41.20745,
    lon: 109.5967,
    wikiTitle: 'History of the Great Wall of China',
    notability: 120, // hand-set weight (see the header)
    dateNote:
      'Meng Tian\'s Qin wall beyond the great northern loop of the Yellow River, built about 215-212 BC ' +
      '(hedged) when the Qin took the Ordos from the Xiongnu. OpenStreetMap maps it as stone here, on the ' +
      'hills north of Baotou. OpenStreetMap labels this stretch the Qin dynasty Great Wall; parts of the line along the Yin ' +
      'Mountains may reuse an older wall of the state of Zhao (about 300 BC), as Qin joined the northern ' +
      'walls together. The pin is on the wall as OpenStreetMap maps it (' + OSM + ').',
    sourceUrl: 'https://www.openstreetmap.org/way/1557434433',
  },
  {
    id: 'cur-great-wall-northern-qi',
    name: 'Northern Qi Great Wall at Shixia',
    category: 'monument',
    // 555: the year 1.8 million men were put to work on the Juyong Pass wall
    // (Wikipedia); the Qi walls were built 552-557.
    startYear: 555,
    // Middle vertex of OSM way 89505712, "八达岭镇石峡段北齐长城" (Northern Qi
    // Great Wall, Shixia section, Badaling town), Yanqing, Beijing.
    lat: 40.29717,
    lon: 115.93788,
    wikiTitle: 'History of the Great Wall of China',
    notability: 120, // hand-set weight (see the header)
    dateNote:
      'The Northern Qi (550-577) faced the Göktürks to the north. From 552 to 556 they built up to about ' +
      '1,600 km of wall from Shanxi to the sea at Shanhai Pass. In 555 alone, 1.8 million men were put to ' +
      'work on the Juyong Pass and its wall; a second, inner wall followed in 557 (figures as Wikipedia gives ' +
      'them). These walls were built fast, of local earth and stone. The Northern Zhou repaired them in 580, ' +
      'and the later Ming wall west of Gubeikou mostly follows their route. OpenStreetMap names this ' +
      'stretch near Badaling the Northern Qi wall (' + OSM + ').',
    sourceUrl: 'https://www.openstreetmap.org/way/89505712',
  },
  {
    id: 'cur-great-wall-jin',
    name: 'Jin border trench (Jin Great Wall)',
    category: 'monument',
    // Hedged: Wikipedia says extensive work had begun BEFORE 1138, with more in
    // 1165, 1181 and 1192-1203. The pin's year is the earliest firm date.
    startYear: 1138,
    // Middle vertex of OSM way 1232513774, "金界壕" (Jin border trench), noted
    // in OSM as the stretch near Sonid Left Banner, Inner Mongolia.
    lat: 43.60388,
    lon: 113.42727,
    wikiTitle: 'History of the Great Wall of China',
    notability: 120, // hand-set weight (see the header)
    dateNote:
      'The Jurchen Jin dynasty (1115-1234) built border trenches and earth walls: an outer line of about ' +
      '700 km from Heilongjiang into Mongolia, and about 1,000 km of inner walls north and north-east of ' +
      'Beijing. Work was under way before 1138, and more was built in 1165, 1181 and ' +
      '1192-1203 (hedged). Some stretches have an inner moat 10-60 m wide, beacon towers and platforms ' +
      'jutting out from the wall. A Jin official warned that the work was "already being flattened by ' +
      'sandstorms". The 2012 survey counts about 4,010 km of Jin works (NCHA, via Wikipedia). The pin is ' +
      'on the trench as OpenStreetMap maps it, in Inner Mongolia (' + OSM + ').',
    sourceUrl: WP_GWC,
  },
  {
    id: 'cur-great-wall-hushan',
    name: 'Hushan Great Wall',
    category: 'monument',
    // 1479: the Ming Shilu dates the "border wall" to the Yalu to the 15th year
    // of Chenghua (Wikipedia, Hushan Great Wall).
    startYear: 1479,
    // Wikidata P625 of Q1190340 (as English Wikipedia: 40°13'18"N 124°30'55"E).
    lat: 40.22167,
    lon: 124.51528,
    wikidataId: 'Q1190340',
    wikiTitle: 'Hushan Great Wall',
    notability: 120, // hand-set weight (see the header)
    dateNote:
      'Hushan ("Tiger Mountain"), by the Yalu River 15 km north-east of Dandong, on the border with North ' +
      'Korea. Chinese surveys of the late 1980s and early 1990s identified it as the eastern end of the Ming ' +
      'Great Wall; the Ming Shilu dates the border wall here to 1479. It was part of the Ming Liaodong Wall, ' +
      'begun about 1442 and extended in 1467-68 against the Jurchens. About 1.25 km was rebuilt in 1992. ' +
      'Some Korean historians doubt that a Ming Great Wall stood here and see the claim as political; the ' +
      'dispute is not settled. In 2009 the Ming line was given as about 8,850 km, counting walls, trenches ' +
      'and natural barriers (BBC News, via Wikipedia).',
    sourceUrl: 'https://en.wikipedia.org/wiki/Hushan_Great_Wall',
  },
];

/** Notes on pins already on the globe, by id. Years are never touched. */
export const NOTES = [
  {
    id: 'cur-great-wall-earliest',
    note:
      'WAS IT EVER FINISHED? No. There was never one Great Wall, and never a finished one. Over about 2,300 ' +
      'years, from the 7th century BC to 1644, states and dynasties built, linked and rebuilt separate walls, ' +
      'trenches and beacon lines, mostly to guard the northern frontier. The brick-and-stone Ming wall most ' +
      'people picture is only the last layer. DYNASTY BY DYNASTY (dates hedged; see each pin): Chu, 7th ' +
      'century BC. Qi, from 441 BC. Zhongshan, 369 BC. Wei, finished 361 BC. Zhao, about 300 BC (King ' +
      'Wuling, r. 325-299 BC). Yan, about 300 BC. The state of Qin, after it took the Ordos in the 3rd ' +
      'century BC. The Qin dynasty, 215-212 BC: Meng Tian joined the northern walls "from Lintao to ' +
      'Liaodong". Han, about 127-101 BC, out to the Jade Gate. Northern Wei, 423 and 446. Northern Qi, ' +
      '552-557, repaired by the Northern Zhou in 580. Sui, 581-608. The Tang and Song built little. Jin, ' +
      'before 1138 to 1203. Ming, 1368 to 1644. HOW LONG? In 2012 China\'s National Cultural Heritage ' +
      'Administration (NCHA) gave, after a survey, a total of 21,196.18 km for all dynasties, counting ' +
      'walls, trenches and natural barriers. About 3,080 km of that is Qin, Han and earlier, and about ' +
      '4,010 km is Jin. In 2009 the Ming line was given as about 8,850 km: about 6,259 km of built wall, ' +
      '359 km of trenches and 2,232 km of natural barriers such as hills and rivers. Building ended with the ' +
      'Ming in 1644. In 2012 the NCHA reported that about 22% of the Ming wall (about 1,961 km) has ' +
      'disappeared. Sources: Wikipedia, "Great Wall of China" and "History of the Great Wall of China" ' +
      '(CC BY-SA 4.0), citing the NCHA and BBC News (20 April 2009).',
  },
  {
    id: 'cur-great-wall-badaling',
    note:
      'Was the Great Wall ever finished? No: it was many walls of many dynasties over about 2,300 years, ' +
      'and the Ming wall here is only the last layer. The dynasty-by-dynasty story is on the pin "Chu ' +
      'Square Wall, Fangcheng (earliest Great Wall)".',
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
    const twin = p.wikidataId && haveQid.get(p.wikidataId);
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
    noted++;
  }
  console.log(`great-wall-dynasties: ${added} pins added, ${updated} refreshed, ${noted} notes set`);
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
