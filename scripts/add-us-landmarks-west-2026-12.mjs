/**
 * add-us-landmarks-west-2026-12.mjs — American landmarks through time, part C:
 * founding, the West and space.
 *
 * WHAT IT ADDS. Fifteen pins for places the globe did not show yet (the Alamo
 * mission, the Liberty Bell, Mount Vernon, Monticello, Hoover Dam, Fort
 * McHenry, Fort Sumter, Historic Jamestowne, Plymouth, Taos Pueblo, Monks
 * Mound, the USS Arizona Memorial, the Space Needle, Launch Complex 39A and
 * Biltmore), and dated notes on seven pins already there (Independence Hall,
 * Mount Rushmore, Golden Gate Bridge, Gateway Arch, Hollywood Sign, Cahokia and
 * the Attack on Pearl Harbor). No start or end year of any existing row is
 * changed.
 *
 * WHERE. Every new pin stands on its Wikidata P625 (read through the Wikidata
 * API on 11 Dec 2026), and carries that item's Q-id. Several stand on or near
 * an existing pin of a DIFFERENT subject: the Alamo mission and the Battle of
 * the Alamo (q235344), Fort Sumter and its battles, the USS Arizona Memorial and
 * the Attack on Pearl Harbor (q52418), Monks Mound and the Cahokia city pin, the
 * Liberty Bell 70 m from Independence Hall, and Fort McHenry and the Battle of
 * Baltimore. Each is a building or object, not the event, so each keeps its pin.
 *
 * FACTS. From English Wikipedia (CC BY-SA 4.0), read on 11 Dec 2026: each
 * pin's own article (its `sourceUrl`), plus "Thomas Jefferson and slavery" and
 * "United States v. Sioux Nation of Indians". The estates' and the National
 * Park Service's own sites could not be opened from the job's sandbox (no
 * network to those hosts), so their figures are given as Wikipedia cites them,
 * and the note names whose figure it is.
 *
 * `notability` is a hand-set weight, not a sitelink count: 150, enough to hold
 * its own when you are looking at the region (the curated US pins Mount
 * Rushmore and Golden Gate carry 400).
 *
 * MODELS. None. Fort McHenry and Fort Sumter are in NO_3D_NAMES (panel.ts and
 * monument-archetype.mjs), because the generic castle model would misrepresent
 * a low pentagonal fort; the other names match no model.
 *
 * Idempotent. Pins are merged by id; a note is set on its row by id, replacing
 * its own earlier copy. A row's sourceUrl is only set if it has none.
 *
 *   node scripts/add-us-landmarks-west-2026-12.mjs
 *   node scripts/add-us-landmarks-west-2026-12.mjs --check
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FILE = join(__dirname, '..', 'public', 'data', 'imported', 'events.json');
const CHECK_ONLY = process.argv.includes('--check');

const wp = (title) => `https://en.wikipedia.org/wiki/${title.replace(/ /g, '_')}`;
const NOTABILITY = 150; // hand-set weight (see the header)

export const NEW_PINS = [
  {
    id: 'cur-alamo-mission',
    name: 'Alamo Mission (Misión San Antonio de Valero)',
    category: 'monument',
    // Founded 1718 (Wikipedia infobox: built 1718); moved to this site in 1724.
    startYear: 1718,
    lat: 29.42583,
    lon: -98.48611,
    wikidataId: 'Q2636724',
    wikiTitle: 'Alamo Mission',
    notability: NOTABILITY,
    dateNote:
      'A Spanish mission, Misión San Antonio de Valero, founded in 1718 to convert local Native people to ' +
      'Christianity. A hurricane wrecked it in 1724 and it moved to this site. Stone church begun 1744; it ' +
      'fell in the late 1750s and was rebuilt from 1758, and was never finished. The mission was closed in ' +
      '1793, and became a fort about ten years later. On 6 March 1836 Mexican troops took it at the Battle of the Alamo (its own ' +
      'pin). Later a US Army depot (1849-1876). The state of Texas bought the rest of the buildings in 1905. ' +
      'Part of the San Antonio Missions World Heritage Site since 2015.',
    sourceUrl: wp('Alamo Mission'),
  },
  {
    id: 'cur-liberty-bell',
    name: 'Liberty Bell',
    category: 'monument',
    // The bell that hangs today is the one recast by Pass and Stow, ready by March 1753.
    startYear: 1753,
    lat: 39.9495,
    lon: -75.1503,
    wikidataId: 'Q390306',
    wikiTitle: 'Liberty Bell',
    notability: NOTABILITY,
    dateNote:
      'Ordered in 1752 from a London foundry for the Pennsylvania State House (now Independence Hall). It ' +
      'cracked when first rung, and two local workmen, John Pass and John Stow, recast it; the new bell was ' +
      'ready by March 1753. It probably rang when the Declaration of Independence was first read in public ' +
      'on 8 July 1776, but no account from the time says so. Abolitionists named it the "Liberty Bell" in ' +
      'the 1830s. Its large crack came some time in the first half of the 1800s. Moved out of Independence ' +
      'Hall in 1976, and to the Liberty Bell Center, across the street, in 2003.',
    sourceUrl: wp('Liberty Bell'),
  },
  {
    id: 'cur-mount-vernon',
    name: "Mount Vernon (George Washington's estate)",
    category: 'monument',
    // Hedged: the first house was built "in about 1734" by Augustine Washington.
    startYear: 1734,
    lat: 38.70778,
    lon: -77.08611,
    wikidataId: 'Q731635',
    wikiTitle: 'Mount Vernon',
    notability: NOTABILITY,
    dateNote:
      'The home and plantation of George Washington on the Potomac River, Virginia. His father Augustine ' +
      'built the first house in about 1734 (hedged). George Washington leased the estate from 1754, owned ' +
      'it from 1761, and enlarged the house in the late 1750s and the 1770s. The work of the estate was done ' +
      'mostly by enslaved African Americans. In 1799 there were 317 enslaved people at Mount Vernon; 123 ' +
      'of them belonged to Washington, and his will freed them after Martha Washington\'s death (figures ' +
      'from the estate\'s own Mount Vernon Ladies\' Association, via Wikipedia). The Association has owned ' +
      'and run the estate since 1858. National Historic Landmark, 1960.',
    sourceUrl: wp('Mount Vernon'),
  },
  {
    id: 'cur-monticello',
    name: "Monticello (Thomas Jefferson's house)",
    category: 'monument',
    // Work on "the first Monticello" began in 1768 (Wikipedia).
    startYear: 1768,
    lat: 38.01031,
    lon: -78.45233,
    wikidataId: 'Q199618',
    wikiTitle: 'Monticello',
    notability: NOTABILITY,
    dateNote:
      'Thomas Jefferson\'s house and plantation near Charlottesville, Virginia, which he designed himself. ' +
      'Work began in 1768; he moved into a small outbuilding in 1770. He began rebuilding it in 1794, and ' +
      'it was largely done by 1809, though work went on until his death in 1826. The plantation was worked ' +
      'by enslaved people. About 600 enslaved people lived at Monticello over the decades (the figure of the ' +
      '2012 exhibition made by the Smithsonian with Monticello). After Jefferson died in debt, 130 of them ' +
      'were sold at auction in 1827 (Stanton 1993; both via Wikipedia). Owned and run by the Thomas ' +
      'Jefferson Foundation since 1923. UNESCO World Heritage Site, with the University of Virginia, 1987.',
    sourceUrl: wp('Monticello'),
  },
  {
    id: 'cur-hoover-dam',
    name: 'Hoover Dam',
    category: 'monument',
    // Built 1931-1936; dedicated 30 Sept 1935; handed to the government 1 March 1936.
    startYear: 1936,
    lat: 36.01583,
    lon: -114.73778,
    wikidataId: 'Q172822',
    wikiTitle: 'Hoover Dam',
    notability: NOTABILITY,
    dateNote:
      'A concrete arch-gravity dam on the Colorado River, between Nevada and Arizona. Congress approved it ' +
      'in 1928. Six Companies, Inc. began work in early 1931, during the Great Depression; at the peak, in ' +
      'July 1934, 5,251 people worked on it, and more than 96 died. President Franklin D. Roosevelt ' +
      'dedicated it on 30 September 1935, and it was handed over to the government on 1 March 1936, more ' +
      'than two years early. It was called Boulder Dam for a time; Congress restored the name Hoover Dam in ' +
      '1947. It holds back Lake Mead.',
    sourceUrl: wp('Hoover Dam'),
  },
  {
    id: 'cur-fort-mchenry',
    name: 'Fort McHenry',
    category: 'monument',
    // Built 1798-1800 (Wikipedia).
    startYear: 1798,
    lat: 39.26333,
    lon: -76.58,
    wikidataId: 'Q1438634',
    wikiTitle: 'Fort McHenry',
    notability: NOTABILITY,
    dateNote:
      'A five-sided star fort guarding Baltimore harbour, built 1798-1800. On 13-14 September 1814, in the ' +
      'War of 1812, British warships shelled it for about 25 hours and then withdrew (the Battle of ' +
      'Baltimore). The big flag flying over the fort the next morning led Francis Scott Key to write the ' +
      'poem that became "The Star-Spangled Banner". Used by the armed forces until the Second World War; a ' +
      'national park from 1925 and a National Monument since 1939.',
    sourceUrl: wp('Fort McHenry'),
  },
  {
    id: 'cur-fort-sumter',
    name: 'Fort Sumter',
    category: 'monument',
    // Work started in 1829 (Wikipedia infobox: built 1829).
    startYear: 1829,
    lat: 32.7525,
    lon: -79.87444,
    wikidataId: 'Q737517',
    wikiTitle: 'Fort Sumter',
    notability: NOTABILITY,
    dateNote:
      'A sea fort on a man-made island at the mouth of Charleston Harbor, South Carolina. Work began in ' +
      '1829, and it was still unfinished on 12 April 1861, when Confederate forces fired on it: the start of ' +
      'the American Civil War (the battle has its own pin). The same flag was raised over the ruined fort ' +
      'again on 14 April 1865. It was never rebuilt to its first plan. A National Monument run by the ' +
      'National Park Service since 1948.',
    sourceUrl: wp('Fort Sumter'),
  },
  {
    id: 'cur-jamestown',
    name: 'Historic Jamestowne',
    category: 'monument',
    // James Fort, founded 13 May 1607 (Wikipedia).
    startYear: 1607,
    lat: 37.20972,
    lon: -76.77889,
    wikidataId: 'Q12060842',
    wikiTitle: 'Historic Jamestown',
    notability: NOTABILITY,
    dateNote:
      'Jamestown, Virginia, founded on 13 May 1607: the first permanent English settlement in North ' +
      'America. It began as James Fort, a wooden fort on Jamestown Island in the James River, and grew into ' +
      'the capital of the Virginia Colony. After a second fire in 1698 the capital moved to Middle ' +
      'Plantation (Williamsburg) in 1699. The Jamestown Rediscovery dig, begun in 1994, found James Fort by ' +
      '1996; the river had taken only one corner of it. Now run by Preservation Virginia with the National ' +
      'Park Service.',
    sourceUrl: wp('Historic Jamestown'),
  },
  {
    id: 'cur-plymouth-colony',
    name: 'Plymouth, Massachusetts (Plymouth Colony)',
    category: 'city',
    // Plymouth Colony was founded in 1620 (Wikipedia).
    startYear: 1620,
    lat: 41.95861,
    lon: -70.66778,
    wikidataId: 'Q326295',
    wikiTitle: 'Plymouth Colony',
    notability: NOTABILITY,
    dateNote:
      'The Mayflower left Plymouth, England, on 6 September 1620 with 102 passengers. They sighted Cape Cod ' +
      'on 9 November and settled here in December 1620, founding Plymouth Colony, the first permanent ' +
      'English colony in New England. It joined the Massachusetts Bay Colony in 1691. Plymouth Rock, on the ' +
      'shore here, is said to be where they landed, but the Pilgrims never mention it; the claim was first ' +
      'written down in 1741. The pin is the town of Plymouth.',
    sourceUrl: wp('Plymouth Colony'),
  },
  {
    id: 'cur-taos-pueblo',
    name: 'Taos Pueblo',
    category: 'monument',
    // Hedged: the oldest building still standing was built "around 1000" (Wikipedia).
    startYear: 1000,
    lat: 36.43889,
    lon: -105.54167,
    wikidataId: 'Q252814',
    wikiTitle: 'Taos Pueblo',
    notability: NOTABILITY,
    dateNote:
      'A Tiwa pueblo in northern New Mexico, built as many-storey homes of reddish-brown adobe and lived in ' +
      'for about 1,000 years. ' +
      'Tiwa people moved into the Taos valley about 900. The oldest building still standing was built ' +
      'around 1000, with more in the late 1200s and early 1300s (dates hedged, as Wikipedia gives them). ' +
      'It is the oldest continuously inhabited community in the United States. Taos took part in the ' +
      'Pueblo Revolt of 1680. The US government returned Blue Lake, in the nearby mountains, in 1970. UNESCO World ' +
      'Heritage Site, 1992.',
    sourceUrl: wp('Taos Pueblo'),
  },
  {
    id: 'cur-monks-mound',
    name: 'Monks Mound',
    category: 'monument',
    // Hedged: building began between about 900 and 955 (Wikipedia).
    startYear: 900,
    lat: 38.6607,
    lon: -90.062,
    wikidataId: 'Q280444',
    wikiTitle: 'Monks Mound',
    notability: NOTABILITY,
    dateNote:
      'The largest earthwork built before Columbus in the Americas, at Cahokia (the city has its own pin). ' +
      'Building began between about 900 and 955 (hedged), in layers of earth and clay carried in baskets. ' +
      'It is about 30 m (100 ft) high and about as big at its base as the Great Pyramid of Giza. A wooden ' +
      'building stood on top. Its last part, the low south terrace, was added before about 1200. French ' +
      'Trappist monks lived on a smaller mound nearby from 1809 to 1813 and farmed its terraces; the writer ' +
      'Henry Brackenridge, who visited them, named it Monks Mound. Part of the Cahokia ' +
      'Mounds World Heritage Site.',
    sourceUrl: wp('Monks Mound'),
  },
  {
    id: 'cur-uss-arizona-memorial',
    name: 'USS Arizona Memorial',
    category: 'monument',
    // Built in 1962 (established 30 May 1962).
    startYear: 1962,
    lat: 21.3649,
    lon: -157.95,
    wikidataId: 'Q2004262',
    wikiTitle: 'USS Arizona Memorial',
    notability: NOTABILITY,
    dateNote:
      'The memorial at Pearl Harbor, Hawaii, over the sunken battleship USS Arizona. It marks the resting ' +
      'place of 1,102 of the 1,177 sailors and Marines killed on the Arizona in the attack of 7 December ' +
      '1941 (the attack has its own pin). Built in 1962; it spans the hull without touching it and is ' +
      'reached only by boat. The visitor centre opened in 1980, and the wreck became a National Historic ' +
      'Landmark in 1989. Part of the Pearl Harbor National Memorial.',
    sourceUrl: wp('USS Arizona Memorial'),
  },
  {
    id: 'cur-space-needle',
    name: 'Space Needle',
    category: 'monument',
    // Built April-December 1961 for the 1962 World's Fair.
    startYear: 1962,
    lat: 47.6204,
    lon: -122.3491,
    wikidataId: 'Q5317',
    wikiTitle: 'Space Needle',
    notability: NOTABILITY,
    dateNote:
      'An observation tower in Seattle, built for the 1962 World\'s Fair, which drew more than 2.3 million ' +
      'visitors. Building began on 17 April 1961 and was finished on 8 December 1961. It is 605 ft (184 m) ' +
      'tall, with an observation deck at 520 ft (158 m). Seattle made it a city landmark in 1999.',
    sourceUrl: wp('Space Needle'),
  },
  {
    id: 'cur-launch-complex-39a',
    name: 'Launch Complex 39A, Kennedy Space Center',
    category: 'monument',
    // First launch from the pad: Apollo 4, 1967 (built 1964-1968).
    startYear: 1967,
    lat: 28.60839,
    lon: -80.60433,
    wikidataId: 'Q24256513',
    wikiTitle: 'Kennedy Space Center Launch Complex 39A',
    notability: NOTABILITY,
    dateNote:
      'NASA\'s launch pad on Merritt Island, Florida, built 1964-1968 for the Saturn V Moon rocket. The ' +
      'first launch was Apollo 4 in 1967. Apollo 11 left from here for the first Moon landing (that event ' +
      'has its own pin). From 1967 to 2011 it hosted 94 launches: 12 Saturn V rockets and 82 Space ' +
      'Shuttles, the last on 8 July 2011. SpaceX has leased it since 2014 for its Falcon rockets.',
    sourceUrl: wp('Kennedy Space Center Launch Complex 39A'),
  },
  {
    id: 'cur-biltmore',
    name: 'Biltmore Estate',
    category: 'monument',
    // Built 1889-1895 (Wikipedia).
    startYear: 1895,
    lat: 35.54,
    lon: -82.55194,
    wikidataId: 'Q585521',
    wikiTitle: 'Biltmore Estate',
    notability: NOTABILITY,
    dateNote:
      'A French château-style mansion in Asheville, North Carolina, built 1889-1895 for George Washington ' +
      'Vanderbilt II; house by Richard Morris Hunt, grounds by Frederick Law Olmsted. It is the largest ' +
      'privately owned house in the United States, still owned by Vanderbilt\'s descendants and open as a ' +
      'museum. National Historic Landmark, 1963.',
    sourceUrl: wp('Biltmore Estate'),
  },
];

/** Dated notes on pins already on the globe, by id. Years are never touched. */
export const NOTES = [
  {
    id: 'q390028', // Independence Hall
    note:
      'Built 1732-1753 as the Pennsylvania State House (Edmund Woolley and Andrew Hamilton). The Second ' +
      'Continental Congress met here: it founded the Continental Army on 14 June 1775 and adopted the ' +
      'Declaration of Independence on 4 July 1776. The Constitutional Convention met here from 25 May to ' +
      '17 September 1787, when the Constitution was signed. UNESCO World Heritage Site, 1979. The Liberty ' +
      'Bell, once in its steeple, has its own pin across the street.',
    sourceUrl: wp('Independence Hall'),
  },
  {
    id: 'cur-mount-rushmore',
    note:
      'Carved between 4 October 1927 and 31 October 1941 by Gutzon Borglum and about 400 workers; his son ' +
      'Lincoln Borglum led the last months after Gutzon died in March 1941. The figures were planned down to ' +
      'the waist, but lack of money ended the work. The Lakota name for the mountain is Six Grandfathers, ' +
      'and the Lakota regard the Black Hills as sacred. The 1868 Treaty of Fort Laramie set the Black Hills ' +
      'apart for the Sioux; the United States took them in 1877. In 1980 the US Supreme Court ruled in ' +
      'United States v. Sioux Nation of Indians that the taking required just compensation, with interest. ' +
      'The Sioux have not accepted the money and seek the return of the land.',
    sourceUrl: wp('Mount Rushmore'),
  },
  {
    id: 'cur-golden-gate',
    note:
      'Building began on 5 January 1933, with Joseph Strauss as chief engineer. Eleven men died in falls, ' +
      'ten of them on 17 February 1937. It opened to the public on 27 May 1937. On opening it was the ' +
      'longest and the tallest suspension bridge in the world: its 4,200 ft main span was the longest until ' +
      '1964.',
    sourceUrl: wp('Golden Gate Bridge'),
  },
  {
    id: 'q2027162', // Gateway Arch
    note:
      'Designed by Eero Saarinen. Building began on 12 February 1963 and the arch was completed on ' +
      '28 October 1965; it opened to the public on 10 June 1967. It is 630 ft (192 m) tall and as wide, ' +
      'the tallest arch in the world.',
    sourceUrl: wp('Gateway Arch'),
  },
  {
    id: 'q180376', // Hollywood Sign
    note:
      'Put up in 1923 (dedicated 13 July 1923) as a short-term advertisement for a housing development, ' +
      'reading "HOLLYWOODLAND" in 50 ft letters. It was left standing; the last four letters were removed in ' +
      '1949. The whole sign was replaced in 1978 with 45 ft steel letters.',
    sourceUrl: wp('Hollywood Sign'),
  },
  {
    id: 'cur-cahokia',
    note: 'Its largest earthwork, Monks Mound (begun about 900-955), has its own pin.',
    sourceUrl: wp('Monks Mound'),
  },
  {
    id: 'q52418', // Attack on Pearl Harbor
    note: 'The USS Arizona Memorial (1962), over the sunken battleship, has its own pin.',
    sourceUrl: wp('USS Arizona Memorial'),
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
  console.log(`us-landmarks-west: ${added} pins added, ${updated} refreshed, ${noted} notes set`);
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
