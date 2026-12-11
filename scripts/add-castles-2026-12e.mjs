/**
 * add-castles-2026-12e.mjs — Castles E: Germany, Switzerland, Austria, Czechia
 * and Slovakia.
 *
 * Wave 2, PINS lane. Twelve castles, chosen from the brief's list of twenty-four
 * as the best documented, across all five countries. The other twelve are
 * listed as batch E2 in the pull request.
 *
 * CHECKED BEFORE ADDING (main 642ac59d, 11 Dec 2026): none of the twelve is on
 * the globe, by name, by Wikidata Q-id or within 1 km. Two share ground with
 * older rows on purpose (different era, different thing):
 *   - Castles of Bellinzona: Bilitio (pl187317), the Roman-era place, 0.33 km.
 *   - Nuremberg Castle: the city of Nuremberg (q2090) and nearby churches and
 *     battles, none of them the castle.
 * Castles already on the globe (Neuschwanstein, Wartburg, Marksburg,
 * Hohensalzburg, Prague Castle and the others in the brief) are untouched.
 *
 * WHEN. `startYear` is the start of the castle as a castle, or its first
 * written record where the founding is not known; the note says which. Many
 * of these were rebuilt in the 19th century: the note gives BOTH the medieval
 * and the rebuild dates. No existing row's year changes.
 *
 * WHERE. Each point is the castle's Wikidata P625 coordinate (query.wikidata.org,
 * 11 Dec 2026).
 *
 * SOURCES. Facts are from the English Wikipedia article on each castle (CC
 * BY-SA 4.0), as in Castles A and B; the official castle and heritage pages
 * could not be opened from the job's sandbox. Facts are summarised in our own
 * words; no text is copied.
 *
 * 3D. Nine castles whose real form the square curtain-and-keep archetype would
 * misdraw (palaces, Romantic rebuilds, clusters of towers) are added to
 * NO_3D_NAMES (scripts/monument-archetype.mjs and src/lib/panel.ts, in parity).
 * "Castles of Bellinzona" and "Burg Kreuzenstein" have no "castle" keyword, so
 * they get no 3D button anyway. Chillon keeps the archetype: a square keep
 * inside a ring of walls.
 *
 * `notability` is NOT a sitelink count. It is a hand-set weight, as in every
 * curated row: enough for the pin to hold its own in its region.
 *
 * Idempotent: merges by id, and skips a castle whose Q-id is already on file.
 *
 *   node scripts/add-castles-2026-12e.mjs
 *   node scripts/add-castles-2026-12e.mjs --check
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FILE = join(__dirname, '..', 'public', 'data', 'imported', 'events.json');
const CHECK_ONLY = process.argv.includes('--check');

const W = (title) => `https://en.wikipedia.org/wiki/${encodeURI(title.replace(/ /g, '_'))}`;

export const CASTLES_E = [
  {
    id: 'cur-hohenzollern-castle',
    name: 'Hohenzollern Castle',
    category: 'monument',
    // First recorded as "Castro Zolre" in 1267; the first castle is older
    // (11th century, date unknown). The present castle is 1846-1867.
    startYear: 1267,
    lat: 48.32356,
    lon: 8.9674,
    wikidataId: 'Q156457',
    wikiTitle: 'Hohenzollern Castle',
    // Hand-set weight: a famous castle, a little above the rest of the batch.
    notability: 100,
    dateNote:
      'Three castles have stood on this hilltop. The first, of the Counts of Zollern, was probably built in the 11th century; ' +
      'it is first recorded in 1267. It was destroyed in 1423 after a long siege by the Swabian cities. ' +
      'A second, stronger castle was built in 1454-1461 and later fell into disrepair. ' +
      'What stands today is a 19th-century rebuild: King Frederick William IV of Prussia had it built in 1846-1867 ' +
      'as a family memorial, in Gothic Revival style, designed by Friedrich August Stüler. Still owned by the Hohenzollern family.',
    sourceUrl: W('Hohenzollern Castle'),
  },
  {
    id: 'cur-heidelberg-castle',
    name: 'Heidelberg Castle',
    category: 'monument',
    // First mentioned in 1214.
    startYear: 1214,
    lat: 49.41056,
    lon: 8.71583,
    wikidataId: 'Q327265',
    wikiTitle: 'Heidelberg Castle',
    // Hand-set weight: a famous ruin, a little above the rest of the batch.
    notability: 100,
    dateNote:
      'A castle at Heidelberg is first mentioned in 1214; by 1303 there were two, and the upper one was destroyed by lightning in 1537. ' +
      'The lower castle, on this site, grew into one of the finest Renaissance palaces north of the Alps, the seat of the Electors Palatine. ' +
      'French troops set fire to it in 1689 and wrecked it again in 1693, and lightning set fire to rebuilt parts in 1764. ' +
      'It has been a ruin since then, only partly rebuilt.',
    sourceUrl: W('Heidelberg Castle'),
  },
  {
    id: 'cur-eltz-castle',
    name: 'Eltz Castle',
    category: 'monument',
    // The castle stood by 1157; its founding date is not known.
    startYear: 1157,
    lat: 50.205,
    lon: 7.33667,
    wikidataId: 'Q153426',
    wikiTitle: 'Eltz Castle',
    notability: 90, // Hand-set weight: enough to hold its own in the Moselle valley.
    dateNote:
      'A castle in a valley above the Moselle, owned by the same family, the House of Eltz, since the 12th century. ' +
      'Its oldest part is a Romanesque keep; the castle stood by 1157 (the exact founding date is not known). ' +
      'Its only serious war was the Eltz Feud of 1331-1336 against the Archbishop of Trier. ' +
      'Three branches of the family each built their own tall houses within the one castle; ' +
      'the Rübenach wing was finished in 1472 and the Rodendorf houses about 1520-1540. It has never been destroyed.',
    sourceUrl: W('Eltz Castle'),
  },
  {
    id: 'cur-lichtenstein-castle',
    name: 'Lichtenstein Castle',
    category: 'monument',
    // A castle was built on this spot in 1390 (the older one, about 1100, was
    // a few hundred metres away). The present castle is 1840-1842.
    startYear: 1390,
    lat: 48.40664,
    lon: 9.25825,
    wikidataId: 'Q155693',
    wikiTitle: 'Lichtenstein Castle (Württemberg)',
    notability: 90, // Hand-set weight: enough to hold its own in the Swabian Jura.
    dateNote:
      'The first Lichtenstein castle, from about 1100, stood a few hundred metres away; it was destroyed twice in the 1300s. ' +
      'A new castle was built on this spot in 1390. It fell into disrepair after 1567, and in 1802 it was pulled down and replaced by a hunting lodge. ' +
      'What stands today is a 19th-century Gothic Revival castle, built in 1840-1842 for Count Wilhelm of Württemberg, who shaped its design, with ' +
      "the architect Carl Alexander Heideloff; it was inspired by Wilhelm Hauff's 1826 novel Lichtenstein. Privately owned.",
    sourceUrl: W('Lichtenstein Castle (Württemberg)'),
  },
  {
    id: 'cur-nuremberg-castle',
    name: 'Nuremberg Castle',
    category: 'monument',
    // First written record 1050; walls of about 1000 have been found.
    startYear: 1050,
    lat: 49.4579,
    lon: 11.0759,
    wikidataId: 'Q707396',
    wikiTitle: 'Nuremberg Castle',
    notability: 90, // Hand-set weight: enough to hold its own in Franconia.
    dateNote:
      'A group of fortified buildings on a sandstone ridge over Nuremberg: the Imperial Castle, the Burgraves\' castle and the city\'s own buildings. ' +
      'Walls from about 1000 have been found; the first written record is from 1050. It was built up under the Salian emperors (1027-1125) ' +
      'and rebuilt under the Hohenstaufen (1138-1254), and every German king and emperor of the Middle Ages stayed here. ' +
      'It lost its importance after the Thirty Years\' War. Much of it was ruined by bombing in 1944-1945, and rebuilding took about thirty years.',
    sourceUrl: W('Nuremberg Castle'),
  },
  {
    id: 'cur-colditz-castle',
    name: 'Colditz Castle',
    category: 'monument',
    // Emperor Frederick Barbarossa made Thimo I Lord of Colditz in 1158, and
    // major building began. An earlier castle site is recorded from 1083.
    startYear: 1158,
    lat: 51.13078,
    lon: 12.80748,
    wikidataId: 'Q679115',
    wikiTitle: 'Colditz Castle',
    notability: 90, // Hand-set weight: enough to hold its own in Saxony.
    dateNote:
      'A castle above the River Mulde in Saxony. Major building began in 1158 under Thimo I, Lord of Colditz (a castle site is recorded from 1083). ' +
      'It was rebuilt as a Renaissance palace in 1577-1591. It was a workhouse from 1803 and a mental hospital from 1829 to 1924. ' +
      'After the Nazis took power in 1933 it was used as a prison for communists, homosexuals, Jews and others the regime persecuted. ' +
      'In the Second World War it was Oflag IV-C, a high-security camp for Allied officers who had tried to escape from other camps; ' +
      'US troops took the castle on 16 April 1945. In East German times it was a prison, then a care home and hospital. ' +
      'Restored in 2006-2007; now a museum.',
    sourceUrl: W('Colditz Castle'),
  },
  {
    id: 'cur-burghausen-castle',
    name: 'Burghausen Castle',
    category: 'monument',
    // Founded before 1025; 1025 is the latest possible founding year, used as an anchor.
    startYear: 1025,
    lat: 48.15611,
    lon: 12.82889,
    wikidataId: 'Q258217',
    wikiTitle: 'Burghausen Castle',
    notability: 90, // Hand-set weight: enough to hold its own in Upper Bavaria.
    dateNote:
      'Founded before 1025 (the exact year is not known). The Wittelsbach dukes of Bavaria took it over in 1168, and the main castle was ' +
      'begun in 1255. Under the dukes of Bavaria-Landshut (1392-1503) the walls were extended over the whole hill, and Duke Georg finished ' +
      'the work. At 1,051 m it is the longest castle complex in the world (Guinness World Records). It was damaged in the Napoleonic Wars; ' +
      'part of it is now a museum.',
    sourceUrl: W('Burghausen Castle'),
  },
  {
    id: 'cur-chillon-castle',
    name: 'Chillon Castle',
    category: 'monument',
    // A charter of 1150 shows the castle under the House of Savoy. Its square
    // keep is older (11th century, date unknown).
    startYear: 1150,
    lat: 46.41417,
    lon: 6.9275,
    wikidataId: 'Q372647',
    wikiTitle: 'Chillon Castle',
    // Hand-set weight: a famous castle, a little above the rest of the batch.
    notability: 100,
    dateNote:
      'A castle on a rock island in Lake Geneva. A square keep was built in the 11th century (the exact date is not known); ' +
      'a charter of 1150 shows the castle belonged to the House of Savoy, whose summer home it became. Count Peter II greatly enlarged it ' +
      'in 1248 and 1266-1267. François Bonivard was held prisoner here from 1530 until a Bernese army took the castle in 1536; ' +
      "Bern held it until 1798. Lord Byron's poem The Prisoner of Chillon (1816) made it famous. Owned by the canton of Vaud.",
    sourceUrl: W('Chillon Castle'),
  },
  {
    id: 'cur-castles-of-bellinzona',
    name: 'Castles of Bellinzona',
    category: 'monument',
    // One pin for the three castles and the walls. Castelgrande is recorded in
    // 1002, when the bishop of Como's ownership was confirmed; the rock had a
    // Roman fort before that (in the note).
    startYear: 1002,
    lat: 46.19278,
    lon: 9.02222,
    wikidataId: 'Q510279',
    wikiTitle: 'Castles of Bellinzona',
    notability: 90, // Hand-set weight: enough to hold its own in Ticino.
    dateNote:
      'Three castles and the walls joining them, guarding the Alpine passes: Castelgrande, Montebello and Sasso Corbaro. ' +
      'A Roman fort stood on the Castelgrande rock from the late 1st century BC, and a large castle in the 4th century AD. ' +
      'In 1002 the bishop of Como\'s ownership of Castelgrande was confirmed. Montebello was built before 1313; ' +
      'Sasso Corbaro began as a tower built in the early 1400s. Under the Visconti of Milan, Castelgrande was enlarged. ' +
      'Bellinzona joined the Swiss Confederation in April 1500. A UNESCO World Heritage Site since 2000. One pin covers all three.',
    sourceUrl: W('Castles of Bellinzona'),
  },
  {
    id: 'cur-burg-kreuzenstein',
    name: 'Burg Kreuzenstein',
    category: 'monument',
    // The medieval castle dates back to the 12th century (exact year unknown;
    // 1100 is an approximation). Rebuilt 1874-1906.
    startYear: 1100,
    lat: 48.3792,
    lon: 16.3089,
    wikidataId: 'Q669642',
    wikiTitle: 'Burg Kreuzenstein',
    notability: 90, // Hand-set weight: enough to hold its own north of Vienna.
    dateNote:
      'The medieval castle goes back to the 12th century (the exact year is not known; 1100 here is approximate). ' +
      'The Habsburgs held it from 1278. Swedish troops blew up much of it when they left in 1645, in the Thirty Years\' War, ' +
      'and it lay in ruins. What stands today is a 19th-century rebuild: Count Johann Nepomuk Wilczek began it in 1874 on the old ruins, ' +
      'using medieval parts bought from all over Europe, and it reopened on 6 June 1906. Lightning set fire to part of it in 1915.',
    sourceUrl: W('Burg Kreuzenstein'),
  },
  {
    id: 'cur-hluboka-castle',
    name: 'Hluboká Castle',
    category: 'monument',
    // A Gothic castle was built in the second half of the 13th century; 1250
    // marks that half-century. Rebuilt in Neo-Gothic style 1841-1871.
    startYear: 1250,
    lat: 49.05083,
    lon: 14.44194,
    wikidataId: 'Q2142483',
    wikiTitle: 'Hluboká Castle',
    notability: 90, // Hand-set weight: enough to hold its own in South Bohemia.
    dateNote:
      'A Gothic castle was built here in the second half of the 13th century (1250 here marks that half-century). ' +
      'It was rebuilt in the Renaissance at the end of the 1500s and as a Baroque castle in the early 1700s. The Schwarzenberg family ' +
      'bought it in 1661, and in 1841-1871 had it rebuilt in Romantic Neo-Gothic style, modelled on Windsor Castle. ' +
      'It was seized in 1940, and after the Second World War it passed to the Czechoslovak state. Open to the public.',
    sourceUrl: W('Hluboká Castle'),
  },
  {
    id: 'cur-bojnice-castle',
    name: 'Bojnice Castle',
    category: 'monument',
    // First mentioned in a document of 1113.
    startYear: 1113,
    lat: 48.77996,
    lon: 18.57769,
    wikidataId: 'Q1520849',
    wikiTitle: 'Bojnice Castle',
    notability: 90, // Hand-set weight: enough to hold its own in Slovakia.
    dateNote:
      'First mentioned in 1113. It began as a wooden fort and was rebuilt in stone. King Matthias Corvinus of Hungary owned it in the 1400s. ' +
      'The Thurzó family bought it in 1528 and made it a Renaissance castle, and the Pálffy family held it from 1646. ' +
      "Count János Pálffy rebuilt it in 1888-1910 as a Romantic castle in the style of the Loire valley; that is the castle seen today. " +
      'Now a museum.',
    sourceUrl: W('Bojnice Castle'),
  },
];

/** Add or refresh the castles in `events` (in place). Returns the counts. */
export function applyBatch(events) {
  const byId = new Map(events.map((e) => [e.id, e]));
  const byQid = new Map(events.filter((e) => e.wikidataId).map((e) => [e.wikidataId, e]));
  let added = 0, updated = 0, skipped = 0;
  for (const c of CASTLES_E) {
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
  console.log(`castles-2026-12e: ${added} added, ${updated} refreshed, ${skipped} skipped`);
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
