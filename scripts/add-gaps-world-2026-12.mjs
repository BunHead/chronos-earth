/**
 * add-gaps-world-2026-12.mjs — Gaps H1: famous places of antiquity and the
 * wider world that a name search found missing.
 *
 * Wave 2, PINS lane. Each row was checked against public/data/imported/events.json
 * on main 3f866ef5 before adding: by name, by Wikidata Q-id and by every
 * non-person row within 1 km. None was present.
 *
 * FALSE GAPS in the brief's list (already on the globe, so not added):
 *   - Dholavira (cur-city-dholavira), Harappa (cur-city-harappa), Uruk
 *     (cur-city-uruk, and pl912986): pinned as cities.
 *   - The theatre at Epidaurus: pl671846980 "Theater at the Sanctuary of
 *     Asklepios, Epidauros", 20 m from Wikidata's point.
 *   - Baalbek: its Temple of Bacchus (pl524305133), Temple of Jupiter
 *     Heliopolitanus (pl758001563) and the city Heliopolis (pl678179).
 *   - Djémila: Roman Cuicul (pl305068) and its theatre (pl697765430).
 *   - The Carnac stones: the Ménec alignments (pl242742173), 270 m away.
 * NOT ADDED THIS TIME (true gaps, fewer Wikidata sitelinks; listed as H1b in
 * the pull request): Khajuraho (Q167298) and Nijō Castle (Q1013399).
 * Nearby rows kept on purpose: the Registan stands in Samarkand (q5753, a
 * city); Osaka Castle carries the Siege of Osaka (q475780) on its point;
 * Matsumoto Castle is 270 m from the city of Matsumoto (q213324).
 *
 * WHEN. `startYear` is when the place as named began (the present building,
 * or the start of its use). Where sources give a range, a "probably" or two
 * dates, the note says so. No existing row is changed.
 *
 * WHERE. Each point is the item's Wikidata coordinate (P625), to four places.
 *
 * SOURCES. Facts are from the English Wikipedia article on each place (CC
 * BY-SA 4.0), read on 13 Dec 2026 through a page-fetch tool as short quotes
 * (Wikipedia's own API refused this sandbox with HTTP 429). Q-ids, points and
 * sitelinks from the Wikidata query service (CC0).
 *
 * `notability` is NOT a sitelink count. It is a hand-set weight, as in every
 * curated row: enough for the pin to hold its own in its region.
 *
 * 3D: the Summer Palace, Osaka Castle and Matsumoto Castle are suppressed in
 * NO_3D_NAMES (panel.ts and monument-archetype.mjs), as Himeji Castle and the
 * Potala Palace already are; the others match no archetype keyword.
 *
 * Idempotent: merges by id. Each row has its wikidataId, so a later harvest
 * dedups against it.
 *
 *   node scripts/add-gaps-world-2026-12.mjs
 *   node scripts/add-gaps-world-2026-12.mjs --check
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FILE = join(__dirname, '..', 'public', 'data', 'imported', 'events.json');
const CHECK_ONLY = process.argv.includes('--check');

const W = (title) => `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_')).replace(/%2C/g, ',')}`;
const WEIGHT = 100; // Hand-set weight: world-famous places, enough to hold their own in their region.

export const PLACES = [
  {
    id: 'cur-pantheon-rome',
    name: 'Pantheon, Rome',
    category: 'monument',
    // The present building: probably dedicated about AD 126 under Hadrian
    // (its building date is uncertain; one view has it begun in 114).
    startYear: 126,
    lat: 41.8986,
    lon: 12.4769,
    wikidataId: 'Q99309',
    wikiTitle: 'Pantheon, Rome',
    notability: WEIGHT,
    dateNote:
      'A Roman temple, now a church, in Rome. It stands on the site of an earlier temple built for Marcus Agrippa under ' +
      'Augustus (the complex dated 29-19 BC), which burned in AD 80 and again in 110. The present building was finished ' +
      'by the emperor Hadrian and probably dedicated about AD 126; its building date is uncertain (one view has work ' +
      'begun in 114, under Trajan). Repaired in 202. On 13 May 609 it was consecrated as a church, St Mary and the ' +
      'Martyrs, and it has been a church ever since.',
    sourceUrl: W('Pantheon, Rome'),
  },
  {
    id: 'cur-valley-of-the-kings',
    name: 'Valley of the Kings',
    category: 'monument',
    // Used for burials from about 1539 BC to 1075 BC.
    startYear: -1539,
    lat: 25.7403,
    lon: 32.6024,
    wikidataId: 'Q133423',
    wikiTitle: 'Valley of the Kings',
    notability: WEIGHT,
    dateNote:
      'A valley in Egypt used for the tombs of the New Kingdom, from about ' +
      '1539 BC to 1075 BC. Workers from the village of Deir el-Medina cut and decorated the tombs. The tomb of ' +
      'Tutankhamun was found here in 1922. Part of a UNESCO World Heritage Site (Theban Necropolis, 1979). Digging and ' +
      'conservation go on; occasional flash floods wash debris into open tombs.',
    sourceUrl: W('Valley of the Kings'),
  },
  {
    id: 'cur-hampi',
    name: 'Hampi',
    category: 'monument',
    // The Vijayanagara Empire arose in 1336; Hampi itself is older.
    startYear: 1336,
    lat: 15.3345,
    lon: 76.4622,
    wikidataId: 'Q26732',
    wikiTitle: 'Hampi',
    notability: WEIGHT,
    dateNote:
      'A ruined city of the Vijayanagara Empire at Hampi, India. Hampi is older: temples were ' +
      'built here between the 12th and 14th centuries. The empire arose in 1336 under Harihara I and Bukka I. The city ' +
      'was conquered, pillaged and destroyed in 1565 and has been in ruins since. Colin Mackenzie, an engineer, brought ' +
      'it to light in the 1800s. A UNESCO World Heritage Site (1986); on the danger list from 1999 to 2006.',
    sourceUrl: W('Hampi'),
  },
  {
    id: 'cur-derinkuyu-underground-city',
    name: 'Derinkuyu Underground City',
    category: 'monument',
    // Its tunnels may first have been cut by the Phrygians in the 8th-7th
    // century BC: uncertain, so the year is approximate.
    startYear: -700,
    lat: 38.3734,
    lon: 34.735,
    wikidataId: 'Q1328958',
    wikiTitle: 'Derinkuyu underground city',
    notability: WEIGHT,
    dateNote:
      'An underground city at Derinkuyu, Turkey. Its first tunnels may have been ' +
      'cut by the Phrygians in the 8th-7th century BC (uncertain; the year here is approximate). Christians later ' +
      'enlarged it as a refuge, especially from about 780 to 1180. It was left after the population exchange of 1923, ' +
      'and found again in 1963 when a resident broke through a basement wall. Open to visitors.',
    sourceUrl: W('Derinkuyu underground city'),
  },
  {
    id: 'cur-registan',
    name: 'Registan',
    category: 'monument',
    // The oldest of its three madrasas, Ulugh Beg's, was built 1417-20.
    startYear: 1417,
    lat: 39.6547,
    lon: 66.9756,
    wikidataId: 'Q1373583',
    wikiTitle: 'Registan',
    notability: WEIGHT,
    dateNote:
      'A group of three madrasas in Samarkand, Uzbekistan: Ulugh Beg\'s (1417-1420), built in the ' +
      'Timurid era; the Sherdar Madrasa (1619-1636), ordered by Yalangtoʻsh Bakhodir; and the Tillakori Madrasa ' +
      '(1646-1660). A UNESCO World Heritage Site (2001).',
    sourceUrl: W('Registan'),
  },
  {
    id: 'cur-potala-palace',
    name: 'Potala Palace',
    category: 'monument',
    // The present building: begun in 1645 for the 5th Dalai Lama, built until 1694.
    startYear: 1645,
    lat: 29.6578,
    lon: 91.1169,
    wikidataId: 'Q71229',
    wikiTitle: 'Potala Palace',
    notability: WEIGHT,
    dateNote:
      'A palace in Lhasa, Tibet. An earlier palace here is credited to Songtsen Gampo ' +
      '(traditionally dated to 637). The present building was begun in 1645 on the orders of the 5th Dalai Lama, and ' +
      'work went on until 1694. It was shelled in 1959. Now a museum; a UNESCO World Heritage Site (1994). A major ' +
      'restoration began in 2002.',
    sourceUrl: W('Potala Palace'),
  },
  {
    id: 'cur-summer-palace',
    name: 'Summer Palace',
    category: 'monument',
    // Begun around 1749 by the Qianlong Emperor; finished 1764.
    startYear: 1749,
    lat: 39.9975,
    lon: 116.2689,
    wikidataId: 'Q4132',
    wikiTitle: 'Summer Palace',
    notability: WEIGHT,
    dateNote:
      'An imperial palace and garden in Beijing, China. Around 1749 the Qianlong Emperor decided to build it, for his ' +
      'mother\'s 60th birthday; it was finished in 1764. British and French forces sacked and burned it in December ' +
      '1860. It was renamed Yiheyuan in 1888. Eight-Nation Alliance forces damaged it again in 1900, and it was ' +
      'restored two years later. Many restorations since 1953. A UNESCO World Heritage Site (1998); open to the public ' +
      'as a park.',
    sourceUrl: W('Summer Palace'),
  },
  {
    id: 'cur-gyeongbokgung',
    name: 'Gyeongbokgung',
    category: 'monument',
    // Established in 1395, the first royal palace of the Joseon dynasty.
    startYear: 1395,
    lat: 37.5799,
    lon: 126.9768,
    wikidataId: 'Q482485',
    wikiTitle: 'Gyeongbokgung',
    notability: WEIGHT,
    dateNote:
      'The first royal palace of the Joseon dynasty, in Seoul, South Korea, built in 1395 for King Taejo. It was ' +
      'burned down in 1592, in the Imjin War. Its rebuilding was finished in 1888, after fires in 1873 and 1876. It ' +
      'was heavily damaged and looted in the Korean War (1950-53). Restoration plans (1990-2010 and 2008-2045) have ' +
      'recreated dozens of its buildings. It holds the National Folk Museum and the National Palace Museum of Korea.',
    sourceUrl: W('Gyeongbokgung'),
  },
  {
    id: 'cur-hwaseong-fortress',
    name: 'Hwaseong Fortress',
    category: 'monument',
    // Built 1794-1796 by King Jeongjo.
    startYear: 1794,
    lat: 37.2807,
    lon: 127.0102,
    wikidataId: 'Q482423',
    wikiTitle: 'Hwaseong Fortress',
    notability: WEIGHT,
    dateNote:
      'A fortress in Suwon, South Korea, built from 1794 to 1796 by King Jeongjo of Joseon to house and honour ' +
      'the remains of his father, Crown Prince Sado; the architect was Chŏng Yagyong. It was severely damaged in the ' +
      'Korean War and restored from the 1970s, following the Hwaseong Seongyeok Uigwe, the record of its building. A ' +
      'UNESCO World Heritage Site (1997).',
    sourceUrl: W('Hwaseong Fortress'),
  },
  {
    id: 'cur-osaka-castle',
    name: 'Osaka Castle',
    category: 'monument',
    // Begun by Toyotomi Hideyoshi in 1583; the keep seen today is a 1931 reproduction.
    startYear: 1583,
    lat: 34.6872,
    lon: 135.5258,
    wikidataId: 'Q321242',
    wikiTitle: 'Osaka Castle',
    notability: WEIGHT,
    dateNote:
      'A castle in Osaka, Japan. Toyotomi Hideyoshi began it in 1583; it was finished in 1597. Its buildings burned in ' +
      '1615, when Tokugawa Ieyasu took it (see the Siege of Osaka). The Tokugawa shogunate rebuilt it by 1628; ' +
      'lightning burned its keep in 1665. The keep seen today is a concrete reproduction of 1931, damaged by bombing ' +
      'in 1945 and restored by 1997. It is a museum.',
    sourceUrl: W('Osaka Castle'),
  },
  {
    id: 'cur-matsumoto-castle',
    name: 'Matsumoto Castle',
    category: 'monument',
    // A first fortification in the Eishō era (1504-1520); the present keep 1593-94.
    startYear: 1504,
    lat: 36.2389,
    lon: 137.9692,
    wikidataId: 'Q739612',
    wikiTitle: 'Matsumoto Castle',
    notability: WEIGHT,
    dateNote:
      'A castle in Matsumoto, Japan, with its original keep. A first fortification was built here in the Eishō era ' +
      '(1504-1520; the year here is the era\'s first). The Takeda clan took it in 1550. Kazumasa and his son ' +
      'Yasunaga built the keep, mostly finished by 1593-94. Its buildings were taken down and rebuilt in a restoration ' +
      'of 1950-55. A National Treasure of Japan. An earthquake on 30 June 2011 caused about ten cracks in the keep\'s ' +
      'inner wall.',
    sourceUrl: W('Matsumoto Castle'),
  },
  {
    id: 'cur-kinkaku-ji',
    name: 'Kinkaku-ji',
    category: 'monument',
    // Its history dates to 1397 (the first Golden Pavilion is believed built in 1399).
    startYear: 1397,
    lat: 35.0395,
    lon: 135.7285,
    wikidataId: 'Q270983',
    wikiTitle: 'Kinkaku-ji',
    notability: WEIGHT,
    dateNote:
      'The Temple of the Golden Pavilion, a Zen temple in Kyoto, Japan. Its history dates to 1397, when the shōgun ' +
      'Ashikaga Yoshimitsu bought the estate; the first Golden Pavilion is believed to have been built in 1399. In the ' +
      'Ōnin War (1467-77) every building but the pavilion burned. On 2 July 1950 a young novice monk burned the ' +
      'pavilion down; the present one is a close copy, rebuilt in 1955. Part of a UNESCO World Heritage Site.',
    sourceUrl: W('Kinkaku-ji'),
  },
];

/** Add or refresh the places in `events` (in place). Never touches any other row. */
export function applyGapsWorld(events) {
  const byId = new Map(events.map((e) => [e.id, e]));
  let added = 0, refreshed = 0;
  for (const p of PLACES) {
    const own = byId.get(p.id);
    if (own) {
      for (const k of Object.keys(own)) if (!(k in p)) delete own[k];
      Object.assign(own, p);
      refreshed++;
    } else {
      events.push({ ...p });
      added++;
      console.log(`  + ${p.name} (${p.startYear})`);
    }
  }
  console.log(`gaps-world-2026-12: ${added} added, ${refreshed} refreshed`);
  return { added, refreshed };
}

async function main() {
  const doc = JSON.parse(await readFile(FILE, 'utf8'));
  applyGapsWorld(doc.events);
  if (CHECK_ONLY) { console.log('(--check: nothing written)'); return; }
  await writeFile(FILE, JSON.stringify(doc));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
