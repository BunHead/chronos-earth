/**
 * add-us-landmarks-dc-2026-12.mjs — American landmarks through time, part A:
 * Washington, D.C. (and the Arlington side of the river).
 *
 * Ten pins, each with a dated construction-to-today history in `dateNote`, so
 * scrubbing the timeline shows when the building was started and what happened
 * to it since. Shape as scripts/add-curated-places.mjs.
 *
 * CHECKED BEFORE ADDING (11 Dec 2026): none of the ten is on the globe. Searched
 * events.json by name, by Wikidata Q-id and by position (a box round central
 * Washington and Arlington, well over 1 km round each point): the only place
 * pin there was q61, Washington, D.C. (city, 1790), which is untouched. The
 * White House is NOT in this batch (it has its own job).
 *
 * WHEN. `startYear` is the year building began, the cornerstone or
 * groundbreaking, so the pin appears when the work started and the note
 * carries the rest. No row has an endYear: all ten still stand. Where sources
 * differ on a date, the note says so or uses the firm one.
 *
 * WHERE. Each point is the item's Wikidata P625 coordinate (query.wikidata.org,
 * 11 Dec 2026), rounded to 5 decimals.
 *
 * SOURCES. `sourceUrl` is the official page each note mainly rests on
 * (Architect of the Capitol, National Park Service, Library of Congress,
 * Smithsonian, Supreme Court, Arlington National Cemetery, US Department of
 * Defense). These are US federal government works (public domain); facts
 * are cited, no text is copied. Other pages used are in the comments. The
 * pages were checked through search results; the hosts could not be opened
 * directly from the job's sandbox.
 *
 * 3D. None of these has a model, and none should borrow a generic archetype:
 * every name resolves to "no 3D button" in scripts/monument-archetype.mjs.
 * The Smithsonian building is named by its Wikipedia title, not "Smithsonian
 * Castle", because "castle" would give it the medieval keep model.
 *
 * Idempotent: merges by id, and skips a place whose Q-id is already on file.
 *
 *   node scripts/add-us-landmarks-dc-2026-12.mjs
 *   node scripts/add-us-landmarks-dc-2026-12.mjs --check
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FILE = join(__dirname, '..', 'public', 'data', 'imported', 'events.json');
const CHECK_ONLY = process.argv.includes('--check');

export const DC_LANDMARKS = [
  {
    id: 'cur-us-capitol',
    name: 'United States Capitol',
    category: 'monument',
    // Cornerstone laid 18 Sep 1793 (AOC key dates; Wikidata P571).
    startYear: 1793,
    lat: 38.88972,
    lon: -77.00917,
    wikidataId: 'Q54109',
    wikiTitle: 'United States Capitol',
    // Hand-set weight, like the Statue of Liberty and Big Ben: a world-famous
    // landmark that should hold its own when you look at Washington.
    notability: 400,
    dateNote:
      "George Washington laid the cornerstone on 18 September 1793, to William Thornton's design. " +
      'Congress first met here in 1800, in the north wing, the only part finished. ' +
      'British troops set fire to it on 24 August 1814, during the War of 1812; a rainstorm kept it from being destroyed. ' +
      'It was rebuilt, and Charles Bulfinch (architect from 1818) completed the centre and a first, lower dome in the 1820s. ' +
      'From 4 July 1851 Thomas U. Walter added the large House and Senate wings (their chambers first used in 1857 and 1859). ' +
      'Congress approved his cast-iron dome in 1855; it was built 1856-1866. ' +
      "Thomas Crawford's Statue of Freedom was placed on top on 2 December 1863. " +
      'On 6 January 2021 a crowd attacked and broke into the Capitol while Congress was counting the electoral votes ' +
      "of the 2020 presidential election (US Senate committees' report, 2021).",
    // Also: https://www.aoc.gov/explore-capitol-campus/buildings-grounds/capitol-building/capitol-dome
    // Also: https://www.senate.gov/artandhistory/history/common/generic/August_Burning_Washington.htm
    // Also: https://www.senate.gov/about/historic-buildings-spaces/capitol/capitol-extension-cornerstone.htm
    // 6 Jan 2021: https://www.hsgac.senate.gov/wp-content/uploads/imo/media/doc/HSGAC&RulesFullReport_ExaminingU.S.CapitolAttack.pdf
    sourceUrl: 'https://www.aoc.gov/explore-capitol-campus/buildings-grounds/capitol-building/key-dates',
  },
  {
    id: 'cur-washington-monument',
    name: 'Washington Monument',
    category: 'monument',
    // Cornerstone 4 Jul 1848 (NPS construction timeline).
    startYear: 1848,
    lat: 38.88948,
    lon: -77.03524,
    wikidataId: 'Q178114',
    wikiTitle: 'Washington Monument',
    // Hand-set weight: world-famous; holds its own when you look at Washington.
    notability: 400,
    dateNote:
      'The cornerstone was laid on 4 July 1848 for a memorial to George Washington, paid for by a private society. ' +
      'Work stopped in 1854 when the money ran out, and the unfinished stump stood for over twenty years. ' +
      'The federal government took over in 1876, and building restarted on 7 August 1880 at the 150-foot level. ' +
      'The new marble came from a different quarry, which is why the stone changes shade about 150 feet up. ' +
      'The capstone was set on 6 December 1884; it was dedicated on 21 February 1885 and opened to the public on 9 October 1888. ' +
      'A magnitude 5.8 earthquake on 23 August 2011 cracked it. It reopened on 12 May 2014 after repairs, ' +
      'closed again in August 2016 to replace the lift controls, and reopened on 19 September 2019.',
    // Also: https://www.nps.gov/wamo/faqs.htm (the two shades of stone)
    // Also: https://www.nps.gov/nama/learn/news/washington-monument-to-reopen-may-12.htm (2014)
    // Also: https://www.nps.gov/nama/learn/news/wamoreopen.htm (2019)
    sourceUrl: 'https://www.nps.gov/wamo/learn/historyculture/monumentconstruction.htm',
  },
  {
    id: 'cur-lincoln-memorial',
    name: 'Lincoln Memorial',
    category: 'monument',
    // Ground broken 12 Feb 1914 (NPS); dedicated 30 May 1922.
    startYear: 1914,
    lat: 38.88928,
    lon: -77.05014,
    wikidataId: 'Q213559',
    wikiTitle: 'Lincoln Memorial',
    // Hand-set weight: world-famous; holds its own when you look at Washington.
    notability: 400,
    dateNote:
      "Ground was broken on 12 February 1914, Abraham Lincoln's birthday, for Henry Bacon's design, modelled on a Greek temple. " +
      'Daniel Chester French designed the seated statue of Lincoln, carved in Georgia marble by the Piccirilli Brothers. ' +
      "President Warren G. Harding dedicated the memorial on 30 May 1922, with Lincoln's son Robert Todd Lincoln present. " +
      'On 28 August 1963 the March on Washington for Jobs and Freedom ended here, and Martin Luther King Jr. ' +
      'gave his "I Have a Dream" speech from its steps; the spot where he stood was engraved in 2003.',
    // Also: https://www.nps.gov/articles/march-on-washington.htm (1963)
    // Also: https://www.nps.gov/places/000/lincoln-memorial-i-have-a-dream-marker.htm (2003 marker)
    sourceUrl: 'https://www.nps.gov/linc/learn/historyculture/the-making-of-the-lincoln-memorial.htm',
  },
  {
    id: 'cur-jefferson-memorial',
    name: 'Thomas Jefferson Memorial',
    category: 'monument',
    // Ground broken 15 Dec 1938 (NPS); dedicated 13 Apr 1943.
    startYear: 1938,
    lat: 38.88139,
    lon: -77.03667,
    wikidataId: 'Q326183',
    wikiTitle: 'Jefferson Memorial',
    // Hand-set weight: well known, a step below the Capitol and Lincoln Memorial.
    notability: 300,
    dateNote:
      "A round, domed memorial designed by John Russell Pope. Ground was broken on 15 December 1938, and President Franklin D. Roosevelt " +
      'laid the cornerstone on 15 November 1939. Roosevelt dedicated it on 13 April 1943, the 200th anniversary of ' +
      "Thomas Jefferson's birth. Because of wartime metal shortages the first statue was plaster; " +
      "Rudulph Evans's bronze statue of Jefferson replaced it in 1947.",
    // Also: https://www.nps.gov/parkhistory/online_books/presidents/site5.htm (groundbreaking date)
    sourceUrl: 'https://www.nps.gov/thje/learn/historyculture/memorialconstruction.htm',
  },
  {
    id: 'cur-library-of-congress-jefferson',
    name: 'Library of Congress (Thomas Jefferson Building)',
    category: 'monument',
    // Cornerstone 28 Aug 1890; foundation work from 1888 (LOC). Opened 1897.
    startYear: 1890,
    lat: 38.88872,
    lon: -77.00553,
    wikidataId: 'Q2615945',
    wikiTitle: 'Thomas Jefferson Building',
    // Hand-set weight: a major national building; holds its own on Capitol Hill.
    notability: 300,
    dateNote:
      'The first building made for the Library of Congress, which until then was kept in the Capitol. ' +
      'Smithmeyer and Pelz won the design competition in 1873 with an Italian Renaissance design. ' +
      'Foundation work began in 1888 and the cornerstone was laid on 28 August 1890. ' +
      'After both architects were dismissed (1888 and 1892), Gen. Thomas L. Casey and Bernard Green ran the work, ' +
      'with Edward Pearce Casey in charge of the interiors. It opened to the public on 1 November 1897.',
    // Also: https://www.loc.gov/visit/online-tours/chronology/
    // Also: https://blogs.loc.gov/loc/2022/11/the-librarys-jefferson-building-125-years-old-and-loving-it/
    sourceUrl: 'https://guides.loc.gov/lc-buildings/thomas-jefferson',
  },
  {
    id: 'cur-us-supreme-court-building',
    name: 'United States Supreme Court Building',
    category: 'monument',
    // Cornerstone 13 Oct 1932 (AOC). The Court's own brochure says work began
    // in 1931; the cornerstone year is used as the firm date.
    startYear: 1932,
    lat: 38.8905,
    lon: -77.0045,
    wikidataId: 'Q1579670',
    wikiTitle: 'United States Supreme Court Building',
    // Hand-set weight: a major national building; holds its own on Capitol Hill.
    notability: 300,
    dateNote:
      "The Supreme Court's first building of its own; for most of its history before this it met in the Capitol. " +
      'Designed by Cass Gilbert in marble, as a classical temple. President Herbert Hoover laid the cornerstone on 13 October 1932 ' +
      '(some Court sources say work began in 1931). Gilbert died before it was finished; his son Cass Gilbert Jr. and ' +
      'John R. Rockart completed it in 1935 (the Architect of the Capitol gives 4 April 1935).',
    // Also: https://www.supremecourt.gov/about/buildinghistory.aspx
    // Also: https://www.supremecourt.gov/visiting/activities/meetingsites.aspx (earlier meeting places)
    sourceUrl: 'https://www.aoc.gov/explore-capitol-campus/buildings-grounds/supreme-court/supreme-court-building',
  },
  {
    id: 'cur-smithsonian-institution-building',
    // Not "Smithsonian Castle": "castle" would give it the medieval keep model.
    name: 'Smithsonian Institution Building',
    category: 'monument',
    // Cornerstone 1 May 1847 (Smithsonian Insider); design chosen 1846.
    startYear: 1847,
    lat: 38.88875,
    lon: -77.026,
    wikidataId: 'Q605937',
    wikiTitle: 'Smithsonian Institution Building',
    // Hand-set weight: well known on the Mall, a step below the memorials.
    notability: 250,
    dateNote:
      'The Smithsonian\'s first building, known as "the Castle". James Renwick Jr. won the design competition in 1846; ' +
      'the cornerstone was laid on 1 May 1847 and it was finished in 1855. A fire on 24 January 1865 destroyed the upper ' +
      'floor of the main block and the north and south towers, and Adolph Cluss led the rebuilding. ' +
      'It closed on 1 February 2023 for a renovation planned to take about five years, ' +
      'opening briefly from 22 May to 7 September 2026.',
    // Also: https://insider.si.edu/2015/08/the-castle-under-construction/ (cornerstone date)
    // Also: https://www.si.edu/newsdesk/releases/smithsonian-institution-building-begin-multiyear-renovation
    // Also: https://www.si.edu/castle (2026 reopening)
    sourceUrl: 'https://siarchives.si.edu/history/smithsonian-institution-building-castle',
  },
  {
    id: 'cur-arlington-house',
    name: 'Arlington House',
    category: 'monument',
    // Built 1802-1818 (Arlington National Cemetery; NPS).
    startYear: 1802,
    lat: 38.88117,
    lon: -77.07265,
    wikidataId: 'Q675702',
    wikiTitle: 'Arlington House, The Robert E. Lee Memorial',
    // Hand-set weight: known mainly with the cemetery round it.
    notability: 200,
    dateNote:
      'George Washington Parke Custis had the house built between 1802 and 1818 as a memorial to George Washington; ' +
      'enslaved people did the building work. His daughter Mary married Robert E. Lee in 1831, ' +
      'and she inherited the estate, with 196 enslaved people, in 1857. ' +
      'The Union Army occupied it in May 1861, and in 1864 the estate became Arlington National Cemetery. ' +
      'The National Park Service looks after it as Arlington House, The Robert E. Lee Memorial.',
    // Also: https://www.nps.gov/arho/learn/historyculture/index.htm
    sourceUrl: 'https://www.arlingtoncemetery.mil/Explore/History-of-Arlington-National-Cemetery/Arlington-House',
  },
  {
    id: 'cur-arlington-national-cemetery',
    name: 'Arlington National Cemetery',
    category: 'monument',
    // First military burial 13 May 1864; made a national cemetery 15 Jun 1864.
    // (Wikidata P571 says 1854, which does not match these sources.)
    startYear: 1864,
    lat: 38.87809,
    lon: -77.06877,
    wikidataId: 'Q216344',
    wikiTitle: 'Arlington National Cemetery',
    // Hand-set weight: the best-known US military cemetery.
    notability: 300,
    dateNote:
      "The Union Army occupied the Lee family's Arlington estate in May 1861, and the government acquired it in a tax sale in January 1864. " +
      'The first military burial, of Private William Christman, took place on 13 May 1864, and Arlington became ' +
      "a national cemetery on 15 June 1864. In 1882 the US Supreme Court ruled for Lee's son, Custis Lee, " +
      'who then sold the land to the government on 31 March 1883. It is run by the US Army.',
    // Also: https://www.nps.gov/arho/learn/historyculture/cemetery.htm
    sourceUrl: 'https://www.arlingtoncemetery.mil/Portals/0/Docs/Fact-Sheets/ANC-History-Fact-Sheet-2025.pdf',
  },
  {
    id: 'cur-pentagon',
    name: 'The Pentagon',
    category: 'monument',
    // Ground broken 11 Sep 1941; finished 15 Jan 1943 (DoD; USACE).
    startYear: 1941,
    lat: 38.87083,
    lon: -77.055,
    wikidataId: 'Q11208',
    wikiTitle: 'The Pentagon',
    // Hand-set weight: world-famous building; holds its own at this zoom.
    notability: 380,
    dateNote:
      'Built by the US Army Corps of Engineers as one headquarters for the War Department. ' +
      'Ground was broken on 11 September 1941 and it was finished on 15 January 1943, about 16 months later; ' +
      'staff moved into finished parts from April 1942. On 11 September 2001 hijackers crashed American Airlines Flight 77 ' +
      'into the building, killing 184 people: 125 in the building and 59 aboard the plane. ' +
      'The National 9/11 Pentagon Memorial, with one memorial unit for each of them, was dedicated on 11 September 2008.',
    // Also: https://www.usace.army.mil/Media/Fact-Sheets/Fact-Sheets-View/Article/4464599/034-the-corps-built-the-pentagon-in-16-months/
    // Also: https://pentagonmemorial.org/frequently-asked-questions/ (184 = 125 + 59, hijackers not counted)
    // Also: https://www.defense.gov/News/Feature-Stories/story/Article/1816282/the-national-911-pentagon-memorial-what-to-know-before-you-visit/
    sourceUrl: 'https://defense.gov/News/Feature-Stories/story/Article/1867440',
  },
];

/** Add or refresh the pins in `events` (in place). Returns the counts. */
export function applyBatch(events) {
  const byId = new Map(events.map((e) => [e.id, e]));
  const byQid = new Map(events.filter((e) => e.wikidataId).map((e) => [e.wikidataId, e]));
  let added = 0, updated = 0, skipped = 0;
  for (const p of DC_LANDMARKS) {
    const own = byId.get(p.id);
    if (own) { Object.assign(own, p); updated++; continue; }
    const twin = byQid.get(p.wikidataId);
    if (twin) {
      console.log(`  ${p.name}: already on the globe as ${twin.id} — not adding a second pin`);
      skipped++;
      continue;
    }
    events.push({ ...p });
    added++;
    console.log(`  + ${p.name} (${p.startYear})`);
  }
  console.log(`us-landmarks-dc: ${added} added, ${updated} refreshed, ${skipped} skipped`);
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
