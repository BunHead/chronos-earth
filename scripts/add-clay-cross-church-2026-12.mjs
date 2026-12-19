/**
 * add-clay-cross-church-2026-12.mjs — St Bartholomew's Church, Clay Cross.
 *
 * PINS lane, asked for on 18 Dec 2026 (a friend of Spencer's asked about
 * "Clay Cross church"). One researched pin, no 3D model.
 *
 * WHICH CHURCH. Clay Cross (North East Derbyshire) has several places of
 * worship: the Anglican parish church of St Bartholomew, a Methodist church
 * on High Street, the Roman Catholic church of St Patrick and St Bridget on
 * Thanet Street, an Assemblies of God church, Holmgate Evangelical Church,
 * and St Barnabas' (Anglican) at Danesmoor, whose old church building was
 * pulled down and which now meets in the St Barnabas Centre (Wikipedia,
 * Clay Cross; Wikidata Q137835925, Q105094442). St Bartholomew's is pinned:
 * it is the town's parish church, its only listed church (Grade II, NHLE
 * 1087812) and the building people usually mean by "Clay Cross church".
 *
 * CHECKED BEFORE ADDING (events.json on main f523274): no row by name
 * ("Clay Cross", "Bartholomew", "Barnabas", "Danesmoor" near Derbyshire), no
 * row with Q21008648, and no row of any kind within 1 km (or 5 km) of the
 * church. So this is a new pin, not a duplicate.
 *
 * WHEN. `startYear` 1849 is the year the foundation stone was laid. Sources
 * differ on the dates around it, so the note hedges them: the Historic England
 * listing (as summarised on Wikipedia) gives 1848-50, Wikipedia's Henry Isaac
 * Stevens article gives 1846-51, and the church was consecrated on
 * 25 January 1851.
 *
 * NO 3D MODEL. Its name contains "church", which would call up the generic
 * cathedral model (twin towers, rose window, flying buttresses). That would
 * misrepresent a modest parish church with one west tower and spire, so the
 * name is in NO_3D_NAMES (src/lib/panel.ts, mirrored in
 * scripts/monument-archetype.mjs): the panel shows the photo only.
 *
 * SOURCES (text CC BY-SA 4.0; Wikidata CC0):
 *   https://en.wikipedia.org/wiki/St_Bartholomew%27s_Church,_Clay_Cross
 *   https://en.wikipedia.org/wiki/Listed_buildings_in_Clay_Cross
 *     (summarises Historic England list entry 1087812 and Pevsner)
 *   https://en.wikipedia.org/wiki/Henry_Isaac_Stevens
 *   https://en.wikipedia.org/wiki/Clay_Cross
 *   https://en.wikipedia.org/wiki/Clay_Cross_Tunnel
 *   https://www.wikidata.org/wiki/Q21008648
 * The Historic England page itself could not be opened from the job's
 * sandbox (host blocked): https://historicengland.org.uk/listing/the-list/list-entry/1087812
 *
 * `notability` is NOT a sitelink count (Wikidata: 1 Wikipedia). It is a
 * hand-set weight, as on every curated row: enough for the pin to show when
 * you are looking at north-east Derbyshire.
 *
 * Idempotent: merges by id, and skips if another row already has its Q-id.
 *
 *   node scripts/add-clay-cross-church-2026-12.mjs
 *   node scripts/add-clay-cross-church-2026-12.mjs --check
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FILE = join(__dirname, '..', 'public', 'data', 'imported', 'events.json');
const CHECK_ONLY = process.argv.includes('--check');

export const PLACES = [
  {
    id: 'cur-clay-cross-church',
    name: "St Bartholomew's Church, Clay Cross",
    category: 'monument',
    // Foundation stone laid in August 1849 (see WHEN above).
    startYear: 1849,
    // Wikidata P625 53.165382, -1.416072, rounded to 3 decimals (about 100 m)
    // for the headline budget, as on the other cur- rows.
    lat: 53.165,
    lon: -1.416,
    wikidataId: 'Q21008648',
    wikiTitle: "St Bartholomew's Church, Clay Cross",
    notability: 60, // Hand-set weight: enough to hold its own in north-east Derbyshire.
    dateNote:
      'The Church of England parish church of Clay Cross, dedicated to St Bartholomew. ' +
      'Clay Cross grew into a coal and iron town after the digging of the Stephensons\' railway tunnel (1837-39) ' +
      'found coal and iron ore, and the church was built for its growing population. The foundation stone was laid in August 1849 and the church was consecrated by the ' +
      'Bishop of Lichfield on 25 January 1851 (the listing gives 1848-50; dates vary by source). ' +
      'Architect: Henry Isaac Stevens of Derby. It is in sandstone, in Early English Gothic style, with a nave and ' +
      'aisles, a chancel and a west tower with a broach spire; the spire was finished about 1856. ' +
      'G. E. Street added the north vestry in 1858-59. Wikipedia records a Morris & Co. memorial window to ' +
      'William Howe, inventor of the link motion for steam locomotives, and a ring of six bells cast in 1937. ' +
      'Grade II listed (Historic England 1087812). Still in use; part of a joint parish with North Wingfield, ' +
      'Danesmoor, Pilsley, Tupton and Woolley Moor, in the Diocese of Derby.',
    sourceUrl: 'https://en.wikipedia.org/wiki/St_Bartholomew%27s_Church,_Clay_Cross',
  },
];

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
  console.log(`clay-cross-church-2026-12: ${added} added, ${updated} refreshed`);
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
