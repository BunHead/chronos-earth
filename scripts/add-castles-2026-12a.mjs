/**
 * add-castles-2026-12a.mjs — Castles A: Norman castles of England and Wales.
 *
 * Wave 2, PINS lane. Each row was checked against public/data/imported/events.json
 * on main 642ac59d before adding: by name, by Wikidata Q-id and by coordinates
 * within 1 km. None was present. Two share a site with older rows, on purpose:
 *   - Portchester Castle stands inside the Roman fort already pinned as
 *     pl79645 "Portus 'Adurni'?" (300-640). Different era, different event.
 *   - Colchester Castle stands on the podium of the Temple of Claudius
 *     (pl86419549). Different era, different event.
 * Hastings Castle is NOT here: it is cur-hastings-castle in
 * scripts/add-hastings-1066-sites.mjs (PR #220).
 *
 * WHEN. `startYear` is the start of the castle as a castle (not any earlier
 * Roman fort on the site). Where sources give a range or a "probably", the
 * note says so. No existing row's start or end year is changed.
 *
 * SOURCES. Facts are from the English Wikipedia article on each castle (CC
 * BY-SA 4.0), which cites Historic England, English Heritage and Cadw. The
 * official listing pages could not be opened from the job's sandbox (host
 * blocked), so `sourceUrl` is the Wikipedia article and the Historic England
 * list entry number (from Wikidata P1216) is kept in a comment.
 *
 * `notability` is NOT a sitelink count. It is a hand-set weight, as in every
 * curated row: enough for the pin to hold its own in its region.
 *
 * Idempotent: merges by id. Each row has its wikidataId, so a later harvest
 * dedups against it.
 *
 *   node scripts/add-castles-2026-12a.mjs
 *   node scripts/add-castles-2026-12a.mjs --check
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FILE = join(__dirname, '..', 'public', 'data', 'imported', 'events.json');
const CHECK_ONLY = process.argv.includes('--check');

const W = (title) => `https://en.wikipedia.org/wiki/${title.replace(/ /g, '_')}`;

export const CASTLES = [
  {
    // Historic England list entry 1013379. Wikidata point.
    id: 'cur-pevensey-castle',
    name: 'Pevensey Castle',
    category: 'monument',
    // The Normans took over the Roman fort in 1066 (the Roman walls are c. 290).
    startYear: 1066,
    lat: 50.8192,
    lon: 0.3331,
    wikidataId: 'Q2970215',
    wikiTitle: 'Pevensey Castle',
    // Hand-set weight: where the Conquest came ashore, so a little above the rest.
    notability: 100,
    dateNote:
      'William of Normandy landed at Pevensey on 28 September 1066, two weeks before the Battle of Hastings ' +
      '(14 October 1066), and his army took over the walls of a Roman fort here. That fort, Anderitum, was built ' +
      'about AD 290; its walls still stand up to 8 m high and are the largest of any surviving Roman fort of its ' +
      'period. The Normans built a castle inside it; the stone keep and inner bailey are later (the walls mainly ' +
      '13th and 14th century). Its garrison was twice starved into surrender, but it was never taken by storm. ' +
      'A ruin, in the care of English Heritage. Machine-gun posts from the Second World War are still set into the old walls.',
    sourceUrl: W('Pevensey Castle'),
  },
  {
    // Historic England list entries 1002217 (scheduled), 1123674 (listed).
    id: 'cur-colchester-castle',
    name: 'Colchester Castle',
    category: 'monument',
    // "Begun 1076" is from a late-13th-century chronicle that is not fully
    // reliable; Wikidata gives 1069. 1076 is the date the article gives.
    startYear: 1076,
    lat: 51.8906,
    lon: 0.903,
    wikidataId: 'Q198287',
    wikiTitle: 'Colchester Castle',
    notability: 90, // Hand-set weight: enough to hold its own in Essex.
    dateNote:
      'One of the first stone keeps the Normans built after the Conquest of 1066 (see the Battle of Hastings). ' +
      'Probably a royal castle; a later chronicle, not fully reliable, says building began in 1076. Its keep is the largest ' +
      'by floor area of any built in Britain or Europe, one and a half times the White Tower in London, because ' +
      'it was built on the base of the Roman Temple of Claudius (AD 49-60). The keep survives with two storeys; ' +
      'its upper parts and the curtain walls were pulled down in the 17th century. A museum since 1860.',
    sourceUrl: W('Colchester Castle'),
  },
  {
    // Historic England list entries 1004054 (scheduled), 1372724 (listed).
    id: 'cur-norwich-castle',
    name: 'Norwich Castle',
    category: 'monument',
    // Founded by William between 1066 and 1075, probably in 1067 (R. Allen Brown).
    startYear: 1067,
    lat: 52.6281,
    lon: 1.2968,
    wikidataId: 'Q1672292',
    wikiTitle: 'Norwich Castle',
    notability: 90, // Hand-set weight: enough to hold its own in Norfolk.
    dateNote:
      'Founded by William the Conqueror after the Conquest of 1066 (see the Battle of Hastings): some time between ' +
      '1066 and 1075, probably in 1067, as an earth motte and bailey. Between 17 and 113 houses were cleared to ' +
      'build it. The stone keep was built between 1094 and 1121. The castle was a prison from 1220 to 1887. The ' +
      'keep was refaced in Bath stone in the 1830s, and its inside was rebuilt to look as it did in the early 12th ' +
      'century, reopening in August 2025. Intact and roofed: a museum and art gallery.',
    sourceUrl: W('Norwich Castle'),
  },
  {
    // Historic England list entries 1010627 (scheduled), 1318398 (listed).
    id: 'cur-richmond-castle',
    name: 'Richmond Castle',
    category: 'monument',
    // Alan Rufus began it in 1071.
    startYear: 1071,
    lat: 54.4022,
    lon: -1.7375,
    wikidataId: 'Q6645746',
    wikiTitle: 'Richmond Castle',
    notability: 90, // Hand-set weight: enough to hold its own in North Yorkshire.
    dateNote:
      'Begun in 1071 by Alan Rufus (Alan the Red), who had led the Breton wing of William\'s army at the Battle ' +
      'of Hastings in 1066. It stands high above the River Swale. The 100-foot keep was added in the late 12th ' +
      'century. Partly ruined: the castle was derelict by 1540, but the keep stands and was repaired in the 19th ' +
      'century; it is described as the best-preserved early Norman castle in England. In the First World War ' +
      'conscientious objectors were held here, among them the "Richmond Sixteen". In the care of English Heritage.',
    sourceUrl: W('Richmond Castle'),
  },
  {
    // Historic England list entries 1013268 (scheduled), 1043894 (listed).
    id: 'cur-lewes-castle',
    name: 'Lewes Castle',
    category: 'monument',
    // The first motte was finished "shortly after" 1066; the exact year is
    // not known, so 1067 is an approximation, said so in the note.
    startYear: 1067,
    lat: 50.8728,
    lon: 0.0072,
    wikidataId: 'Q386703',
    wikiTitle: 'Lewes Castle',
    notability: 90, // Hand-set weight: enough to hold its own in Sussex.
    dateNote:
      'Built by William de Warenne, who took part in the Norman Conquest of 1066 (see the Battle of Hastings). ' +
      'The first mound, Brack Mount, was finished soon after 1066 (the exact year is not known; 1067 here is an ' +
      'approximation) and a second mound, the Keep, in the late 11th century. Lewes is unusual in having two ' +
      'mottes: the only other castle in England built that way is Lincoln. Stone shell keeps replaced the timber ' +
      'palisades in the early 12th century; a barbican gate was added in the 14th. In 1264 its soldiers went out ' +
      'to fight Simon de Montfort at the Battle of Lewes. Partly ruined; looked after by the Sussex Archaeological ' +
      'Society since 1850 (gifted to it in 1922).',
    sourceUrl: W('Lewes Castle'),
  },
  {
    // Cadw listed building 2475 (Wikidata P1459).
    id: 'cur-chepstow-castle',
    name: 'Chepstow Castle',
    category: 'monument',
    // William fitzOsbern began it in 1067 "or shortly afterwards".
    startYear: 1067,
    lat: 51.6439,
    lon: -2.6757,
    wikidataId: 'Q1070187',
    wikiTitle: 'Chepstow Castle',
    notability: 90, // Hand-set weight: enough to hold its own in south-east Wales.
    dateNote:
      'Begun in 1067 or soon after by William fitzOsbern, who had commanded the right wing of William\'s army at ' +
      'the Battle of Hastings in 1066. It stands on cliffs above the River Wye, on the border of England and Wales, ' +
      'and was first called Striguil. It is the oldest surviving post-Roman stone fortification in Britain: the ' +
      'Great Tower, probably finished by about 1090, was built of stone from the start, partly with Roman stone ' +
      'from Caerwent. The wooden doors of the gatehouse have been tree-ring dated to 1159-89. Four baileys show ' +
      'how it grew. Mostly intact as a ruin; in the care of Cadw.',
    sourceUrl: W('Chepstow Castle'),
  },
  {
    // Historic England list entries 1010828 (scheduled), 1192747 (listed).
    id: 'cur-conisbrough-castle',
    name: 'Conisbrough Castle',
    category: 'monument',
    // Founded by William de Warenne after 1066 and before 1088 (his son held
    // it from 1088). The sources give only "11th century": 1070 is an
    // approximation inside that range, said so in the note.
    startYear: 1070,
    lat: 53.4843,
    lon: -1.2261,
    wikidataId: 'Q3662579',
    wikiTitle: 'Conisbrough Castle',
    notability: 90, // Hand-set weight: enough to hold its own in South Yorkshire.
    dateNote:
      'Founded by William de Warenne, who took part in the Norman Conquest of 1066 (see the Battle of Hastings), on a ' +
      'manor that had belonged to King Harold. The first castle, of earth and timber, dates from the late 11th ' +
      'century (the exact year is not known; 1070 here is an approximation). Hamelin de Warenne and his son rebuilt ' +
      'it in stone in the late 12th century. Its 28 m keep, a round tower with six huge buttresses, is unique in ' +
      'England. Walter Scott used the castle in his novel Ivanhoe (1819). A ruin; the keep was re-roofed and ' +
      're-floored in the 1990s. In the care of English Heritage.',
    sourceUrl: W('Conisbrough Castle'),
  },
  {
    // Scheduled monument (no list entry number on Wikidata).
    id: 'cur-castle-rising-castle',
    name: 'Castle Rising Castle',
    category: 'monument',
    // Built "soon after 1138" by William d'Aubigny.
    startYear: 1138,
    lat: 52.793,
    lon: 0.469,
    wikidataId: 'Q1049485',
    wikiTitle: 'Castle Rising Castle',
    notability: 90, // Hand-set weight: enough to hold its own in Norfolk.
    dateNote:
      'Built soon after 1138 by William d\'Aubigny, who that year married Adeliza, widow of King Henry I, and became ' +
      'Earl of Arundel in 1139. Three baileys with huge earthworks surround a great keep, probably modelled on ' +
      'Norwich Castle and called "one of the finest of all Norman keeps". Queen Isabella, mother of Edward III, ' +
      'lived here after her fall from power in 1330. Ruined by the mid-16th century; the keep stands. Owned by ' +
      'Lord Howard of Rising and open to visitors.',
    sourceUrl: W('Castle Rising Castle'),
  },
  {
    // Historic England list entry 1030873.
    id: 'cur-orford-castle',
    name: 'Orford Castle',
    category: 'monument',
    // Built 1165-1173 by Henry II.
    startYear: 1165,
    lat: 52.0942,
    lon: 1.5307,
    wikidataId: 'Q1964047',
    wikiTitle: 'Orford Castle',
    notability: 90, // Hand-set weight: enough to hold its own in Suffolk.
    dateNote:
      'Built between 1165 and 1173 by King Henry II to strengthen royal power in Suffolk. The keep is unlike any ' +
      'other: a 90-foot round tower with three square towers clasping it, perhaps inspired by Byzantine buildings. ' +
      'The castle, with its ditch, palisade and stone bridge, cost £1,413. The curtain wall has gone; the keep is ' +
      'well preserved and stands within the earthworks. In the care of English Heritage.',
    sourceUrl: W('Orford Castle'),
  },
  {
    // Historic England list entry 1030383.
    id: 'cur-framlingham-castle',
    name: 'Framlingham Castle',
    category: 'monument',
    // First recorded in 1148; when the first castle was built is uncertain.
    startYear: 1148,
    lat: 52.2246,
    lon: 1.3466,
    wikidataId: 'Q2524183',
    wikiTitle: 'Framlingham Castle',
    notability: 90, // Hand-set weight: enough to hold its own in Suffolk.
    dateNote:
      'A castle here is first recorded in 1148; it may be older (late 11th century) or from the 1140s, and ' +
      'historians disagree. Henry II had that castle slighted after the revolt of 1173-74. Roger Bigod, Earl of ' +
      'Norfolk, then built the castle that stands today, unusual for its time: no keep, but a curtain wall with ' +
      'thirteen towers. Mary Tudor gathered her forces here and was proclaimed Queen on 19 July 1553. The walls ' +
      'are largely intact; the buildings inside have gone. In the care of English Heritage.',
    sourceUrl: W('Framlingham Castle'),
  },
  {
    // Historic England list entry 1010127.
    id: 'cur-pontefract-castle',
    name: 'Pontefract Castle',
    category: 'monument',
    // Built "in approximately 1070" by Ilbert de Lacy.
    startYear: 1070,
    lat: 53.6955,
    lon: -1.3039,
    wikidataId: 'Q1949590',
    wikiTitle: 'Pontefract Castle',
    notability: 90, // Hand-set weight: enough to hold its own in West Yorkshire.
    dateNote:
      'Built in about 1070 by Ilbert de Lacy on land William the Conqueror gave him for his support in the Norman ' +
      'Conquest of 1066 (see the Battle of Hastings). Domesday Book (1086) records "Ilbert\'s Castle", probably this ' +
      'one. First of timber, later stone. King Richard II is thought to have died here. It was besieged ' +
      'several times in the Civil War, and in 1649 Parliament ordered it "totally demolished & levelled to the ' +
      'ground". Only ruins remain. Owned by the Duchy of Lancaster; run by Wakefield Council.',
    sourceUrl: W('Pontefract Castle'),
  },
  {
    // Historic England list entries 1015698 (scheduled), 1229190 (listed).
    // Inside the Roman fort already pinned as pl79645 ("Portus 'Adurni'?").
    id: 'cur-portchester-castle',
    name: 'Portchester Castle',
    category: 'monument',
    // "Probably late 11th century": 1100 (as Wikidata) is an approximation,
    // said so in the note.
    startYear: 1100,
    lat: 50.8375,
    lon: -1.115,
    wikidataId: 'Q732249',
    wikiTitle: 'Portchester Castle',
    notability: 90, // Hand-set weight: enough to hold its own in Hampshire.
    dateNote:
      'A Norman castle built inside the walls of a Roman fort of about AD 285-290, the best preserved Roman fort ' +
      'north of the Alps. After the Norman Conquest of 1066 (see the Battle of Hastings) the manor went to William ' +
      'Mauduit, who probably built the keep in the late 11th century (the exact date is not known; 1100 here is an ' +
      'approximation). A royal castle from 1154, it was a favourite hunting lodge of King John and was taken by the ' +
      'French in 1216. The plot against Henry V that Shakespeare puts in his play Henry V was uncovered here. Later a ' +
      'prison. The keep and Roman walls stand; in the care of English Heritage.',
    sourceUrl: W('Portchester Castle'),
  },
];

/** Add or refresh the castles in `events` (in place). */
export function applyBatch(events) {
  const byId = new Map(events.map((e) => [e.id, e]));
  let added = 0, updated = 0;
  for (const c of CASTLES) {
    const own = byId.get(c.id);
    if (own) { Object.assign(own, c); updated++; continue; }
    const twin = events.find((e) => e.wikidataId === c.wikidataId);
    if (twin) { console.log(`  ${c.name}: already on the globe as ${twin.id} — skipped`); continue; }
    events.push({ ...c });
    added++;
    console.log(`  + ${c.name} (${c.startYear})`);
  }
  console.log(`castles-2026-12a: ${added} added, ${updated} refreshed`);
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
