/**
 * add-us-landmarks-ny-2026-12.mjs — American landmarks through time, part B:
 * New York.
 *
 * Seven new pins, each with a dated history in `dateNote`, and dated notes on
 * the two New York pins already on the globe (Statue of Liberty, Empire State
 * Building). Shape as scripts/add-curated-places.mjs.
 *
 * CHECKED BEFORE ADDING (11 Dec 2026): none of the seven is on the globe.
 * Searched events.json by name, by Wikidata Q-id and within 1 km of each
 * point. Near them are only city rows (New York City, Manhattan, New
 * Amsterdam), Trinity Church, events (fires, the Wall Street bombing) and the
 * Empire State Building, none of them the same place.
 *
 * WHEN. `startYear` is the year building began where an official source gives
 * it; otherwise the year it was finished, and the note says so (the Flatiron
 * Building). The Twin Towers row has endYear 2001: they were destroyed on 11
 * September 2001, and One World Trade Center (a separate pin) stands on the site.
 * The notes on the two existing pins change no year.
 *
 * WHERE. Each point is the item's Wikidata P625 coordinate (query.wikidata.org,
 * 11 Dec 2026), rounded to 5 decimals.
 *
 * SOURCES. `sourceUrl` is the page each note mainly rests on; other pages are
 * in the comments. NPS, NIST and 9/11 Commission pages are US federal works
 * (public domain). The Port Authority, NYC Landmarks Preservation Commission,
 * 9/11 Memorial & Museum, Skyscraper Museum and building owners' pages are
 * free to read; their facts are cited and no text is copied. The pages were
 * checked through search results; the hosts could not be opened directly
 * from the job's sandbox.
 *
 * 3D. No new model. Every new name resolves to "no 3D button" in
 * scripts/monument-archetype.mjs, so none borrows a generic archetype, and
 * nothing here animates or shows the destruction of the towers.
 *
 * Idempotent: new pins merge by id (a place whose Q-id is already on file is
 * skipped); a note is set on its existing row by id.
 *
 *   node scripts/add-us-landmarks-ny-2026-12.mjs
 *   node scripts/add-us-landmarks-ny-2026-12.mjs --check
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FILE = join(__dirname, '..', 'public', 'data', 'imported', 'events.json');
const CHECK_ONLY = process.argv.includes('--check');

export const NY_LANDMARKS = [
  {
    id: 'cur-world-trade-center-twin-towers',
    name: 'World Trade Center (Twin Towers)',
    category: 'monument',
    // Construction began 5 Aug 1966 (9/11 Memorial & Museum). Destroyed 11 Sep 2001.
    startYear: 1966,
    endYear: 2001,
    lat: 40.71139,
    lon: -74.0125,
    wikidataId: 'Q11235',
    wikiTitle: 'World Trade Center (1973–2001)',
    // Hand-set weight: world-famous; holds its own when you look at New York.
    notability: 400,
    dateNote:
      'Built: construction began on 5 August 1966 for the Port of New York Authority. ' +
      'The first tenants moved into the North Tower (1 WTC) in December 1970 and into the South Tower (2 WTC) about 13 months later, ' +
      'and the complex was dedicated on 4 April 1973. The North Tower was 1,368 feet (417 m) tall and the South Tower 1,362 feet (415 m). ' +
      'On 26 February 1993 a bomb exploded beneath the World Trade Center, killing six people. ' +
      'Destroyed: on 11 September 2001 terrorists flew two hijacked airliners into the towers, the North Tower at 8:46 a.m. ' +
      'and the South Tower at 9:03 a.m. The South Tower collapsed at 9:59 a.m. and the North Tower at 10:28 a.m. ' +
      'The attacks that day killed 2,977 people, 2,753 of them in New York. ' +
      'The National September 11 Memorial on the site was dedicated on 11 September 2011.',
    // Heights: https://www.skyscraper.org/tallest-towers/world-trade-center/
    // Dedication: https://www.911memorial.org/connect/blog/commemorating-anniversary-dedication-twin-towers
    // 1993: https://911memorial.org/connect/commemoration/February26-1993
    // 2001 times and toll: https://www.911memorial.org/911-faqs
    // Also: 9/11 Commission Report https://www.9-11commission.gov/report/ ; NIST https://www.nist.gov/world-trade-center-investigation
    sourceUrl: 'https://911memorial.org/learn/resources/world-trade-center-history',
  },
  {
    id: 'cur-one-world-trade-center',
    name: 'One World Trade Center',
    category: 'monument',
    // Construction began 27 Apr 2006 (wtc.com history timeline). Opened 3 Nov 2014.
    startYear: 2006,
    lat: 40.713,
    lon: -74.0135,
    wikidataId: 'Q11245',
    wikiTitle: 'One World Trade Center',
    // Hand-set weight: world-famous; holds its own when you look at New York.
    notability: 380,
    dateNote:
      'Built on the World Trade Center site after the Twin Towers were destroyed in 2001. ' +
      'Construction began on 27 April 2006, with the Port Authority in charge of the project from that year. ' +
      'It is 1,776 feet (541 m) tall to the top of its spire, a height chosen for 1776, the year of the Declaration of Independence, ' +
      'and is the tallest building in the Western Hemisphere. It opened on 3 November 2014, when the first Condé Nast staff moved in. ' +
      'The National September 11 Memorial next to it was dedicated on 11 September 2011, and the Memorial Museum was dedicated in May 2014.',
    // Start date: https://wtc.com/history-timeline/
    // Height ruling: https://www.ctbuh.org/history/one-world-trade-center-height
    // Museum: https://911memorial.org/visit/museum/about-museum
    sourceUrl: 'https://www.panynj.gov/port-authority/en/press-room/press-release-archives/2024-Press-Releases/port-authority--durst-organization-mark-10th-anniversary-of-open.html',
  },
  {
    id: 'cur-brooklyn-bridge',
    name: 'Brooklyn Bridge',
    category: 'monument',
    // NYC DOT: construction began 1869; Municipal Archives: Brooklyn tower
    // foundation begun 3 Jan 1870. Opened 24 May 1883.
    startYear: 1869,
    lat: 40.70567,
    lon: -73.99633,
    wikidataId: 'Q125006',
    wikiTitle: 'Brooklyn Bridge',
    // Hand-set weight, like the Golden Gate Bridge: world-famous.
    notability: 400,
    dateNote:
      'A suspension bridge over the East River, designed by John A. Roebling. He died of tetanus after an injury, on 22 July 1869, ' +
      'and his son Washington Roebling became chief engineer. Work began in 1869; ground was broken for the Brooklyn tower foundation ' +
      'on 3 January 1870 (NYC Municipal Archives). Washington Roebling was disabled by caisson disease ("the bends") and ' +
      'watched the work from a window; his wife Emily Warren Roebling carried his instructions to the engineers on site. ' +
      'It opened on 24 May 1883, and Emily Roebling rode across it with President Chester Arthur.',
    // Also: https://a860-collectionguides.nyc.gov/repositories/2/resources/38 (Municipal Archives)
    // Also: https://www.asce.org/about-civil-engineering/history-and-heritage/notable-civil-engineers/emily-warren-roebling
    sourceUrl: 'https://www.nyc.gov/html/dot/html/infrastructure/brooklyn-bridge.shtml',
  },
  {
    id: 'cur-ellis-island',
    name: 'Ellis Island',
    category: 'monument',
    // The federal immigration station opened 1 Jan 1892 (NPS chronology).
    startYear: 1892,
    lat: 40.69944,
    lon: -74.03972,
    wikidataId: 'Q202175',
    wikiTitle: 'Ellis Island',
    // Hand-set weight: very well known; holds its own in New York Harbor.
    notability: 350,
    dateNote:
      'The federal immigration station opened on 1 January 1892; Annie Moore from County Cork, Ireland, was the first immigrant processed. ' +
      'A fire destroyed the wooden main building on the night of 14-15 June 1897 (sources give both dates); no one was killed. ' +
      'The fireproof Main Building that stands today opened on 17 December 1900. About 12 million immigrants passed through. ' +
      'The station closed in November 1954. Ellis Island became part of the Statue of Liberty National Monument on 11 May 1965 ' +
      'and reopened in 1990 as a museum of immigration.',
    // Also: https://www.nps.gov/npnh/learn/news/fact-sheet-elis.htm (1965)
    // Also: https://www.statueofliberty.org/ellis-island/overview-history/
    sourceUrl: 'https://www.nps.gov/elis/learn/historyculture/ellis-island-chronology.htm',
  },
  {
    id: 'cur-grand-central-terminal',
    name: 'Grand Central Terminal',
    category: 'monument',
    // Work began about 1903 (secondary sources); opened 2 Feb 1913 (NPS; NYC LPC).
    startYear: 1903,
    lat: 40.75278,
    lon: -73.97722,
    wikidataId: 'Q11290',
    wikiTitle: 'Grand Central Terminal',
    // Hand-set weight: very well known; holds its own in Midtown.
    notability: 350,
    dateNote:
      'A railway terminal built by the New York Central railroad for electric trains, to replace an older station; designed by Reed & Stem with Warren & Wetmore. ' +
      'Work began in about 1903, and it opened on 2 February 1913. ' +
      'New York City made it a landmark, and in 1978 the US Supreme Court upheld the city\'s right to stop a tower being built ' +
      'over it (Penn Central Transportation Co. v. New York City). A long restoration was completed in 1998.',
    // Also: https://npgallery.nps.gov/NRHP/GetAsset/NHLS/75001206_text (NPS landmark form: opening, architects)
    // 1978 case: https://www.loc.gov/item/usrep438104/ (438 U.S. 104)
    sourceUrl: 'https://s-media.nyc.gov/agencies/lpc/lp/0266.pdf',
  },
  {
    id: 'cur-chrysler-building',
    name: 'Chrysler Building',
    category: 'monument',
    // Groundbreaking 19 Sep 1928 (Skyscraper Museum); the LPC report has
    // work starting 15 Oct 1928. Finished 1930.
    startYear: 1928,
    lat: 40.75143,
    lon: -73.97572,
    wikidataId: 'Q11274',
    wikiTitle: 'Chrysler Building',
    // Hand-set weight: world-famous Art Deco skyscraper.
    notability: 380,
    dateNote:
      'An Art Deco skyscraper designed by William Van Alen for Walter P. Chrysler. Work began in autumn 1928. ' +
      'A 185-foot steel spire, built in secret inside the top, was raised on 23 October 1929, taking it to 1,046 feet. ' +
      'It was finished in 1930 and was the tallest building in the world until the Empire State Building opened in 1931. ' +
      'New York City designated it a landmark on 12 September 1978.',
    // Spire: https://old.skyscraper.org/EXHIBITIONS/TEN_TOPS/chrysler.php
    // Also: https://www.skyscraper.org/tallest-towers/chrysler-building/
    sourceUrl: 'https://s-media.nyc.gov/agencies/lpc/lp/0992.pdf',
  },
  {
    id: 'cur-flatiron-building',
    name: 'Flatiron Building',
    category: 'monument',
    // Completed 1902 (NYC LPC report). The construction start was not in the
    // sources reached, so the completion year is used.
    startYear: 1902,
    lat: 40.74111,
    lon: -73.98972,
    wikidataId: 'Q220728',
    wikiTitle: 'Flatiron Building',
    // Hand-set weight: well known; a step below the tallest towers.
    notability: 300,
    dateNote:
      'A narrow, triangular steel-framed office building on a wedge of land where Broadway crosses Fifth Avenue, ' +
      "designed by Daniel Burnham's Chicago firm and completed in 1902. Its shape gave it its nickname. " +
      'It was one of the first skyscrapers New York City made a landmark, on 20 September 1966.',
    // Also: https://npgallery.nps.gov/AssetDetail/NRIS/79001603 (National Register)
    sourceUrl: 'https://s-media.nyc.gov/agencies/lpc/lp/0219.pdf',
  },
];

/** Dated notes for the two New York pins already on the globe. No year changes. */
export const NY_NOTES = [
  {
    id: 'cur-statue-liberty',
    dateNote:
      'Designed by Frédéric Auguste Bartholdi as a gift from the people of France. ' +
      "Gustave Eiffel designed its iron framework in 1879, after the first engineer, Viollet-le-Duc, died. " +
      'It was built in France from 1875, completed in Paris in July 1884, and shipped in 350 pieces, reaching New York in June 1885. ' +
      'Reassembled on its new pedestal, it was dedicated on 28 October 1886. ' +
      'It became a national monument on 15 October 1924 and a UNESCO World Heritage Site in 1984. ' +
      'A restoration began in 1984: the original torch was taken down and a copy fitted in November 1985. ' +
      'The statue reopened on 5 July 1986, after its centennial celebration on 4 July.',
    // Also: https://www.nps.gov/stli/learn/historyculture/places_restoring.htm (restoration, torch)
    // Also: https://whc.unesco.org/en/list/307/ (World Heritage, 1984)
    sourceUrl: 'https://www.nps.gov/stli/learn/statue-of-liberty-facts.htm',
  },
  {
    id: 'cur-empire-state',
    dateNote:
      'Construction began on 17 March 1930, and it opened on 1 May 1931, when President Herbert Hoover switched on its lights from Washington. ' +
      "It was the world's tallest building for about forty years, until the World Trade Center's North Tower passed it " +
      '(sources give 1970 to 1972). In July 1945 a B-25 bomber flew into it, killing 14 people. ' +
      'In 1950 a permanent television mast was built on top of its mooring mast.',
    // Also: https://www.esbnyc.com/blog/empire-state-building-95-years-iconic-moments
    // Also: https://www.skyscraper.org/tallest-towers/empire-state-building/
    sourceUrl: 'https://www.esbnyc.com/about/history',
  },
];

/** Add or refresh the pins and notes in `events` (in place). Returns the counts. */
export function applyBatch(events) {
  const byId = new Map(events.map((e) => [e.id, e]));
  const byQid = new Map(events.filter((e) => e.wikidataId).map((e) => [e.wikidataId, e]));
  let added = 0, updated = 0, skipped = 0, noted = 0;
  for (const p of NY_LANDMARKS) {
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
  for (const n of NY_NOTES) {
    const row = byId.get(n.id);
    if (!row) { console.log(`  ${n.id}: not on the globe — note skipped`); continue; }
    row.dateNote = n.dateNote;
    row.sourceUrl = n.sourceUrl;
    noted++;
  }
  console.log(`us-landmarks-ny: ${added} added, ${updated} refreshed, ${skipped} skipped, ${noted} notes set`);
  return { added, updated, skipped, noted };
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
