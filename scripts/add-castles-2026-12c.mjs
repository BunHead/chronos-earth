/**
 * add-castles-2026-12c.mjs — Castles C: Scotland and Ireland.
 *
 * WHAT IT ADDS. Twelve pins, six in Scotland (Stirling, Eilean Donan,
 * Urquhart, Linlithgow Palace, Craigmillar, Threave) and six in Ireland
 * (Rock of Cashel, Trim, Kilkenny, Carrickfergus, Dunluce, Cahir). No existing
 * row is changed. Already on the globe and left alone: Edinburgh Castle,
 * Dunnottar, Glamis, Caerlaverock, Doune, Dunvegan, Tantallon, Blarney.
 *
 * WHERE. Every pin stands on its Wikidata P625 (read through the Wikidata API
 * on 11 Dec 2026) and carries that item's Q-id. Checked before adding: no row
 * has these Q-ids, and within 1 km of each point there are only people born
 * there and battles fought there (different subjects).
 *
 * WHEN. A pin's year is the first dated building fact Wikipedia gives. Where
 * Wikipedia gives only a century or a reign, the year is the start of the
 * documented span and the note says so in words; the comment on each row says
 * which.
 *
 * FACTS. From English Wikipedia (CC BY-SA 4.0), each pin's own article (its
 * `sourceUrl`), read on 11 Dec 2026. The carers named in the notes (Historic
 * Environment Scotland, the Office of Public Works, the Northern Ireland
 * Environment Agency) are as Wikipedia gives them; their own sites are not
 * reachable from the job's sandbox, so they were not opened.
 *
 * `notability` is a hand-set weight, not a sitelink count: 150, enough to hold
 * its own when you are looking at Scotland or Ireland.
 *
 * MODELS. The "... Castle" names take the generic castle model, as Tantallon
 * and Caerlaverock already do. Linlithgow Palace is in NO_3D_NAMES (panel.ts
 * and monument-archetype.mjs): a roofless courtyard palace, not a keep. Eilean
 * Donan and the Rock of Cashel match no model.
 *
 * Idempotent: merges by id.
 *
 *   node scripts/add-castles-2026-12c.mjs
 *   node scripts/add-castles-2026-12c.mjs --check
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FILE = join(__dirname, '..', 'public', 'data', 'imported', 'events.json');
const CHECK_ONLY = process.argv.includes('--check');

const wp = (title) => `https://en.wikipedia.org/wiki/${title.replace(/ /g, '_')}`;
const NOTABILITY = 150; // hand-set weight (see the header)

/** One pin: the name is the Wikipedia title, so the panel finds its article. */
const pin = (id, name, startYear, lat, lon, wikidataId, dateNote) => ({
  id, name, category: 'monument', startYear, lat, lon, wikidataId, wikiTitle: name,
  notability: NOTABILITY, dateNote, sourceUrl: wp(name),
});

export const NEW_PINS = [
  // --- Scotland ---
  // About 1110: the first record (Alexander I dedicated a chapel there).
  pin('cur-stirling-castle', 'Stirling Castle', 1110, 56.12389, -3.94778, 'Q756268',
    'On a crag above what was for centuries the lowest crossing of the River Forth. First recorded about ' +
    '1110, when Alexander I dedicated a chapel there. Fought over in the Wars of Scottish Independence. ' +
    'Almost all of today\'s buildings date from 1490-1600, when the Stewart kings made it a main royal ' +
    'home: the Great Hall under James IV, and the Royal Palace under James V. Mary, Queen of Scots, was ' +
    'crowned in its chapel on 9 September 1543. The last of at least eight sieges came in 1746, when ' +
    'the Jacobites failed to take it. Cared for by Historic Environment Scotland.'),
  // Hedged: built "in the earlier thirteenth century, during the reign of Alexander II
  // (1214-1249)"; the year is the start of that reign.
  pin('cur-eilean-donan', 'Eilean Donan', 1214, 57.27417, -5.51611, 'Q79182',
    'A castle on a small tidal island where three sea lochs meet, in the western Highlands. The first ' +
    'castle, a curtain wall round much of the island, was built in the early 1200s, under Alexander II ' +
    '(1214-1249). It became a stronghold of the Mackenzies and the MacRaes. In 1719 Spanish soldiers ' +
    'backing a Jacobite rising held it; three Royal Navy frigates shelled it on 10 May 1719, and it was ' +
    'then blown up with gunpowder. It lay in ruins for about 200 years. WHAT YOU SEE TODAY IS A ' +
    'REBUILD: Lieutenant-Colonel John MacRae-Gilstrap rebuilt it, finishing in 1932 (Wikipedia gives ' +
    '1919-1932; some accounts start the work a few years earlier). Open to the public since 1955.'),
  // Hedged: Alexander II granted Urquhart to Thomas de Lundin in 1229, and the first
  // castle "is considered likely" to have been built soon after.
  pin('cur-urquhart-castle', 'Urquhart Castle', 1229, 57.324, -4.442, 'Q913981',
    'A ruined castle on a headland on Loch Ness. Alexander II granted Urquhart to Thomas de Lundin in ' +
    '1229, and the first castle was probably built soon after (hedged). It is first recorded in 1296, ' +
    'when Edward I of England took it, and changed hands several times in the Wars of Scottish ' +
    'Independence. The Clan Grant held it from 1509 and strengthened it. It was largely abandoned by ' +
    'the mid-1600s and partly destroyed in 1692. The ruins date from the 1200s to the 1500s. Cared for by ' +
    'Historic Environment Scotland.'),
  // 1424: after a fire that year, James I began rebuilding it as a palace.
  pin('cur-linlithgow-palace', 'Linlithgow Palace', 1424, 55.9785, -3.60097, 'Q564868',
    'A royal palace in Linlithgow, West Lothian. Edward I of England built a fort here, the Peel, in ' +
    '1302. After a great fire in the town in 1424, James I began rebuilding it as a palace rather than a ' +
    'castle. It was one of the main homes of the Scottish monarchs in the 1400s and 1500s, and Mary, ' +
    'Queen of Scots, was born here in December 1542. Little used after the monarchs left for England in ' +
    '1603, it was burned out by accident in January-February 1746 while the Duke of Cumberland\'s army ' +
    'was there, and has been roofless since. Cared for by Historic Environment Scotland.'),
  // Hedged: Robert II granted the lands to Sir Simon de Preston in 1374; the tower
  // house was begun by his son or grandson, in the late 1300s.
  pin('cur-craigmillar-castle', 'Craigmillar Castle', 1374, 55.9257, -3.14089, 'Q432422',
    'A ruined castle 3 miles south-east of Edinburgh city centre, one of the best preserved medieval ' +
    'castles in Scotland. Robert II granted the lands to Sir Simon de Preston in 1374; his son or grandson ' +
    'began the L-shaped tower house in the late 1300s (hedged), and the courtyard walls followed in the ' +
    '1400s and 1500s. English troops burned it on 8 May 1544. Mary, Queen of Scots, stayed here in ' +
    'November-December 1566, when the "Craigmillar Bond" against her husband Lord Darnley was made. It ' +
    'fell into ruin after the Gilmour family left in the 1700s. Cared for by Historic Environment Scotland.'),
  // Hedged: "built in the 1370s"; the year is the start of that decade.
  pin('cur-threave-castle', 'Threave Castle', 1370, 54.9392, -3.9697, 'Q607339',
    'A tower house on an island in the River Dee, Galloway. Built in the 1370s (hedged) by Archibald the ' +
    'Grim, it was the stronghold of the Black Douglases. William Douglas, 8th Earl, added an "artillery ' +
    'house" after 1449. When James II broke the Douglases in 1455, his men besieged and took it. In 1640 ' +
    'Covenanters besieged its royalist garrison, and it was partly dismantled. In state care since 1913; ' +
    'now Historic Environment Scotland.'),

  // --- Ireland ---
  // 1101: the King of Munster gave his fortress on the Rock to the Church.
  pin('cur-rock-of-cashel', 'Rock of Cashel', 1101, 52.52, -7.89, 'Q1255597',
    'A group of medieval church buildings on a rock above the plain at Cashel, County Tipperary. It was ' +
    'known as Cashel of the Kings: Brian Boru was crowned here in 977 and made it his capital. In 1101 King Muirchertach Ua ' +
    'Briain gave the fortress to the Church. The round tower (28 m) dates from about 1100; Cormac\'s ' +
    'Chapel was built 1127-1134 and the cathedral 1235-1270. English Parliamentarian troops sacked ' +
    'Cashel in 1647, and the cathedral roof was taken off some time after the mid-1730s.'),
  // 1173: the castle was rebuilt (or repaired) that year; the stone castle was
  // finished in the 1220s, most likely 1224.
  pin('cur-trim-castle', 'Trim Castle', 1173, 53.55434, -6.78976, 'Q2165568',
    'The largest Cambro-Norman castle in Ireland, in Trim, County Meath. Henry II granted Meath to Hugh ' +
    'de Lacy in 1172; the first castle was attacked, then repaired or rebuilt in 1173. Hugh de Lacy and his son ' +
    'Walter built the great stone castle over about 30 years, finishing in the 1220s, most likely 1224. ' +
    'A great hall and other buildings were added around 1300. Cared for by the Office of Public Works, ' +
    'which put a protective roof on the keep.'),
  // 1192: William Marshal's seneschal "began a major phase of development in Kilkenny,
  // including the development of Kilkenny Castle" (Wikipedia). The first stone castle is dated
  // differently by its sources: about 1195-1213 under Marshal in the castle's own history
  // (kilkennycastle.ie, as the review reported it; not reachable from the sandbox), and
  // "completed in 1260" in Wikipedia. The pin keeps to the 1192 start both accounts share.
  pin('cur-kilkenny-castle', 'Kilkenny Castle', 1192, 52.65028, -7.24917, 'Q2453267',
    'A castle by a ford on the River Nore in Kilkenny. Strongbow built the first castle here, probably of ' +
    'wood, in the 1100s. William Marshal, who married Strongbow\'s heir Isabel in 1189, began a major ' +
    'phase of building in Kilkenny in 1192, including the castle. Its sources date the first stone castle ' +
    'differently: the castle\'s own history puts it under Marshal, about 1195-1213; Wikipedia says it was ' +
    'finished in 1260. It was square, with four round corner towers; three still stand. The Butler ' +
    'family, Earls of Ormond, bought it in 1391 and lived here for almost 600 years, restoring it to a ' +
    'medieval look in the 1800s. In 1967 the 6th Marquess of Ormonde sold it for £50 to a local committee ' +
    'for the people of Kilkenny. Cared for by the Office of Public Works.'),
  // 1177: built by John de Courcy as his headquarters.
  pin('cur-carrickfergus-castle', 'Carrickfergus Castle', 1177, 54.7133, -5.80645, 'Q2368960',
    'A Norman castle on the shore of Belfast Lough, built by John de Courcy in 1177 after he took eastern ' +
    'Ulster. King John besieged and took it in 1210. William III first set foot in Ireland here on ' +
    '14 June 1690. French forces under François Thurot took it in 1760 (the battle has its own pin). It ' +
    'was garrisoned for about 750 years, until 1928, when it passed to the government of Northern ' +
    'Ireland as an ancient monument. One of the best preserved medieval buildings in Northern Ireland.'),
  // Hedged: Wikipedia gives only "the 13th century" for the first castle; the year
  // marks that century, not a recorded date.
  pin('cur-dunluce-castle', 'Dunluce Castle', 1250, 55.21139, -6.57917, 'Q1266167',
    'A ruined castle on the north coast of County Antrim. Richard Óg de Burgh, Earl of Ulster, built the first ' +
    'castle here in the 13th century (no exact year is known). It was the seat of the MacQuillans, Lords ' +
    'of the Route, until the MacDonnells displaced them in the 1500s. A town grew beside it from about 1608. The MacDonnells left it after 1690 and it fell into ' +
    'ruin. Cared for by the Northern Ireland Environment Agency.'),
  // 1142: "built from 1142 by Conchobar Ua Briain, King of Thomond".
  pin('cur-cahir-castle', 'Cahir Castle', 1142, 52.37455, -7.92719, 'Q764573',
    'A castle on the River Suir at Cahir, County Tipperary. Conchobar Ua Briain, King ' +
    'of Thomond, began it in 1142. It was granted to James Butler, Earl of Ormond, in 1375, and the ' +
    'Butlers enlarged it between the 1400s and the 1600s. The Earl of Essex took it after a three-day ' +
    'siege in 1599, and it surrendered to Oliver Cromwell in 1650 without a shot fired. The Irish state ' +
    'acquired it after 1961; the Office of Public Works restored it and opened it in 1971.'),
];

/** Add or refresh the pins in `events` (in place). */
export function applyBatch(events) {
  const byId = new Map(events.map((e) => [e.id, e]));
  const haveQid = new Map(events.filter((e) => e.wikidataId).map((e) => [e.wikidataId, e]));
  let added = 0, updated = 0;
  for (const p of NEW_PINS) {
    const own = byId.get(p.id);
    if (own) { Object.assign(own, p); updated++; continue; }
    const twin = haveQid.get(p.wikidataId);
    if (twin) { console.log(`  ${p.name}: already on the globe as ${twin.id} — not adding a second pin`); continue; }
    events.push({ ...p });
    added++;
    console.log(`  + ${p.name} (${p.startYear})`);
  }
  console.log(`castles-2026-12c: ${added} pins added, ${updated} refreshed`);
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
