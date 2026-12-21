/**
 * add-palaeozoic-life.mjs — life before the dinosaurs, Cambrian to Permian.
 *
 * WHY. The timeline reaches back to the start of the Cambrian (538.8 Ma), but
 * the Prehistoric life layer had only 21 animals older than the Triassic (four in the
 * whole Ordovician), and
 * no plants at all: no first land plants, no first forests, no coal-forest
 * trees, no Glossopteris. This batch fills each period of the Palaeozoic so
 * the globe is never empty between the Cambrian explosion and the Great Dying.
 * (The turning points themselves — the Cambrian explosion, the extinctions —
 * are in src/lib/palaeozoicLife.ts.)
 *
 * WHAT. Each row is one genus with its Wikidata Q-id, pinned at its find site:
 * the type locality or the classic quarry, using that place's own Wikidata
 * P625 point (`locality` names the item). Where Wikidata has no point for the
 * rock unit itself, the pin is the nearest named place Wikidata does have, and
 * `region` says so.
 *
 * WHEN. `fromMa`/`toMa` are the genus's age range as English Wikipedia's
 * taxobox gives it (checked 20 Dec 2026), with the stage converted to numbers
 * by the ICS chart the timeline already uses. Where the taxobox gives one
 * number ("about 480 Ma"), the range is that number ± the dating uncertainty
 * named beside the row.
 *
 * DRIFT. A row needs a `track` (where its site lay on the moving plates):
 * scripts/fetch-fauna-paleo.mjs fills it from the GPlates Web Service with the
 * PALEOMAP model of the drawn relief maps. As in add-prehistoric-animals.mjs,
 * rows GPlates could not place are taken back out, so a run without the
 * service leaves the file valid.
 *
 * Idempotent: an id already in fauna.json is left alone.
 *
 *   node scripts/add-palaeozoic-life.mjs [--check]
 */
import { readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FILE = join(__dirname, '..', 'public', 'data', 'fauna.json');
const CHECK_ONLY = process.argv.includes('--check');

const a = (id, name, emoji, wikidata, locality, lat, lon, fromMa, toMa, region, wiki, blurb) => ({
  id, name, emoji, wikidata, locality, lat, lon, fromMa, toMa, region, wiki, blurb,
});

export const PALAEOZOIC_LIFE = [
  // --- Cambrian -----------------------------------------------------------
  // Burgess Shale, Walcott Quarry (Q7961353). Taxobox: 510–505 Ma.
  a('marrella', 'Marrella', '🦐', 'Q12015622', 'Q7961353', 51.4388, -116.471, 510, 505,
    'Burgess Shale (Walcott Quarry), British Columbia, Canada', 'Marrella',
    'The "lace crab": a small arthropod with sweeping head spines, and the commonest animal in the Burgess Shale. It was the first fossil Charles Walcott collected there, in 1909.'),
  // Same quarry; taxobox "Middle Cambrian, 505 Ma" — given the Burgess Shale's span.
  a('pikaia', 'Pikaia', '🐟', 'Q132401', 'Q7961353', 51.4388, -116.471, 510, 505,
    'Burgess Shale (Walcott Quarry), British Columbia, Canada', 'Pikaia',
    'A finger-length swimmer with a stiff rod along its back: one of the earliest known chordates, the group that includes fish and us.'),
  // Sirius Passet (Q427909). Taxobox: Cambrian Stage 3; the Lagerstätte is about 518 Ma.
  a('kerygmachela', 'Kerygmachela', '🐛', 'Q138450', 'Q427909', 82.79333333, -42.245, 519, 516,
    'Sirius Passet, Peary Land, North Greenland', 'Kerygmachela',
    'A gilled swimmer with stubby lobed legs and two long spiny claws, from Greenland\'s far north. It is a cousin of Anomalocaris and of the arthropods.'),

  // --- Ordovician ---------------------------------------------------------
  // Fezouata Formation; Wikidata has no point for the formation, so the pin is
  // the commune of Fezouata (Q20408445). Taxobox: late Tremadocian, 480 Ma
  // (Van Roy et al. 2015, Nature 522:77, doi:10.1038/nature14256).
  a('aegirocassis', 'Aegirocassis', '🦐', 'Q19652298', 'Q20408445', 30.218055555, -5.606111111, 481, 478,
    'Fezouata Formation, near Zagora, Morocco (pinned at Fezouata)', 'Aegirocassis',
    'A two-metre cousin of Anomalocaris that sieved plankton from the water with comb-like limbs: the earliest giant filter-feeder known.'),
  // Anzaldo Formation at Sacabamba (Q940796). Taxobox: about 468–453 Ma.
  a('sacabambaspis', 'Sacabambaspis', '🐟', 'Q7396551', 'Q940796', -17.8175, -65.778611111, 468, 453,
    'Anzaldo Formation, Sacabamba, Bolivia', 'Sacabambaspis',
    'A jawless fish with an armoured head, a tiny tail fin and eyes at the very front, like headlamps. It lived in shallow seas off the southern supercontinent Gondwana.'),
  // Harding Sandstone; Wikidata has no point for it, so the pin is Cañon City
  // (Q1003240), by its classic outcrops. Taxobox: 467–443 Ma.
  a('astraspis', 'Astraspis', '🐟', 'Q3014818', 'Q1003240', 38.4467, -105.228, 467, 443,
    'Harding Sandstone, near Cañon City, Colorado, USA', 'Astraspis',
    'A jawless fish in armour studded with star-shaped bumps: its name means "star shield". Charles Walcott named it in 1892, among the oldest fish fossils then known.'),
  // Soom Shale (Q2302560). Taxobox: Upper Ordovician; the Soom Shale is Hirnantian (445.2–443.8 Ma).
  a('promissum', 'Promissum', '🐟', 'Q3004909', 'Q2302560', -32.16666667, 18.86666667, 445.2, 443.8,
    'Soom Shale, Cederberg, South Africa', 'Promissum',
    'An eel-like conodont about 40 cm long, from the cold seas at the end of the Ordovician ice age. Rare fossils from the 1990s show its soft body around the tiny teeth.'),

  // --- Silurian -----------------------------------------------------------
  // Perton (Q3783949), where Lang named C. pertoni in 1937. Taxobox: Wenlock
  // (base 433.4 Ma) to the end of the Early Devonian (393.3 Ma).
  a('cooksonia', 'Cooksonia', '🌿', 'Q131986', 'Q3783949', 52.0614, -2.58923, 433.4, 393.3,
    'Perton, Herefordshire, England', 'Cooksonia',
    'A plant a few centimetres tall: forked stems tipped with spore cases, and no leaves or roots. It is the oldest known plant with a stem that carries water.'),
  // Cowie Formation at Cowie (Q5179718). Taxobox: Přídolí–Lochkovian (423.0–410.8 Ma).
  a('pneumodesmus', 'Pneumodesmus', '🐛', 'Q24521381', 'Q5179718', 56.971361111, -2.2025, 423, 410.8,
    'Cowie, near Stonehaven, Scotland', 'Pneumodesmus',
    'A small millipede with breathing holes for air: one of the oldest animals known to have lived on land. A bus driver and amateur fossil hunter, Mike Newman, found it in 2004.'),
  // Kuanti Formation near Qujing; Wikidata has no point for the formation, so
  // the pin is Qujing (Q496405). Taxobox: late Ludlow, 426.5–424.8 Ma
  // (Zhao et al. 2021, Science China Earth Sciences 64:1784).
  a('guiyu', 'Guiyu', '🐟', 'Q18642893', 'Q496405', 25.51018, 103.80287, 426.5, 424.8,
    'Kuanti Formation, Qujing, Yunnan, China (pinned at Qujing)', 'Guiyu oneiros',
    'The oldest bony fish known from a nearly complete skeleton, with a mix of features from lobe-finned and ray-finned fish. Its name means "ghost fish".'),

  // --- Devonian -----------------------------------------------------------
  // Rhynie chert (Q1633601). Taxobox: Early Devonian, Pragian (410.8–407.6 Ma).
  a('aglaophyton', 'Aglaophyton', '🌿', 'Q18642916', 'Q1633601', 57.3367, -2.84139, 410.8, 407.6,
    'Rhynie chert, Aberdeenshire, Scotland', 'Aglaophyton',
    'A leafless land plant about 20 cm tall, preserved cell by cell in the hot-spring rock of Rhynie. Fungi lived in its stems and helped it feed, a partnership most plants still rely on.'),
  // Gilboa Fossil Forest (Q5561461). Taxobox: Middle Devonian, about 385 Ma (Givetian 387.7–382.7 Ma).
  a('wattieza', 'Wattieza', '🌲', 'Q2712762', 'Q5561461', 42.396938888, -74.452177777, 387.7, 382.7,
    'Gilboa, New York State, USA', 'Wattieza',
    'One of the first trees: about 8 metres tall, with a crown of fern-like branches and no true leaves. Its stumps, the "Gilboa forest", had been known since 1870 before its crown was found.'),
  // Escuminac Formation, Miguasha (Q18124654). Taxobox: 383.7–372.2 Ma.
  a('eusthenopteron', 'Eusthenopteron', '🐟', 'Q133383', 'Q18124654', 48.110556, -66.369444, 383.7, 372.2,
    'Miguasha, Quebec, Canada', 'Eusthenopteron',
    'A lobe-finned fish whose fin bones match the bones of our own arm: one upper-arm bone, then two forearm bones. Miguasha has yielded thousands of them.'),
  // Gogo Formation (Q952545). Taxobox: Frasnian, about 380 Ma; the Gogo reef is mid-Frasnian.
  a('materpiscis', 'Materpiscis', '🐟', 'Q131787', 'Q952545', -18.3, 126.5, 382, 378,
    'Gogo Formation, Kimberley, Western Australia', 'Materpiscis',
    'The "mother fish": an armoured fish found in 2005 with an unborn baby still joined to it by an umbilical cord. It is the oldest known animal to give birth to live young.'),
  // Cleveland Shale (Q17509967). Taxobox: Famennian (372.2–358.9 Ma).
  a('cladoselache', 'Cladoselache', '🦈', 'Q139096', 'Q17509967', 39.4, -83.6, 372.2, 358.9,
    'Cleveland Shale, Ohio, USA', 'Cladoselache',
    'One of the earliest shark-like fish, with a streamlined body like a modern mako. Some fossils still hold their last meal, swallowed tail first.'),

  // --- Carboniferous ------------------------------------------------------
  // East Kirkton Quarry (Q5328735). Taxobox: Viséan (346.7–330.9 Ma).
  a('pulmonoscorpius', 'Pulmonoscorpius', '🦂', 'Q19888319', 'Q5328735', 55.903975, -3.616536, 346.7, 330.9,
    'East Kirkton Quarry, West Lothian, Scotland', 'Pulmonoscorpius',
    'One of the largest scorpions ever, over 70 cm long, hunting on land beside a volcanic lake. Like scorpions today, it breathed with book lungs.'),
  // Fossil Grove, Glasgow (Q14995567). Taxobox: Early Carboniferous to Late Permian.
  a('lepidodendron', 'Lepidodendron', '🌲', 'Q25539017', 'Q14995567', 55.8767, -4.3382, 358.9, 251.9,
    'Fossil Grove, Victoria Park, Glasgow, Scotland', 'Lepidodendron',
    'A "scale tree" of the coal forests, its bark covered in diamond-shaped leaf scars. At Glasgow\'s Fossil Grove, eleven stumps still stand where they grew about 330 million years ago.'),
  // Mazon Creek (Q2564342). Taxobox: Moscovian to Kasimovian (315.2–303.7 Ma), about 310 Ma.
  a('tullimonstrum', 'Tully monster', '🐛', 'Q134944', 'Q2564342', 41.321, -88.346, 315.2, 303.7,
    'Mazon Creek, Illinois, USA', 'Tullimonstrum',
    'A soft-bodied sea animal with eyes on a crossbar and a long snout ending in a toothed claw. Francis Tully found it in 1955; scientists still argue over what kind of animal it was.'),
  // Garnett quarry, Kansas (Q1925104). Taxobox: Gzhelian, about 302 Ma.
  a('petrolacosaurus', 'Petrolacosaurus', '🦎', 'Q132525', 'Q1925104', 38.2828, -95.2408, 303, 301,
    'Garnett, Kansas, USA', 'Petrolacosaurus',
    'A lizard-sized reptile, and one of the first with two openings behind each eye: the skull plan later shared by dinosaurs, crocodiles, lizards and birds.'),

  // --- Permian ------------------------------------------------------------
  // Irati Formation (Q6068329). Taxobox: Kungurian (283.5–273.0 Ma), about 275 Ma.
  a('mesosaurus', 'Mesosaurus', '🦎', 'Q132822', 'Q6068329', -25.5, -50.7, 283.5, 273,
    'Irati Formation, southern Brazil', 'Mesosaurus',
    'A slender swimming reptile with needle-like teeth, found in both Brazil and southern Africa. Alfred Wegener used it as evidence that the two continents were once joined.'),
  // Mount Buckley (Q15256714), where Scott's polar party collected it in 1912.
  // Taxobox: Cisuralian to Changhsingian (298.9–251.9 Ma).
  a('glossopteris', 'Glossopteris', '🌿', 'Q1801472', 'Q15256714', -84.96666667, 163.93333333, 298.9, 251.9,
    'Mount Buckley, Beardmore Glacier, Antarctica', 'Glossopteris',
    'A seed-bearing tree with tongue-shaped leaves that covered the southern supercontinent Gondwana. Captain Scott\'s polar party carried its fossils from Mount Buckley in 1912: proof that Antarctica was once green.'),
  // Abrahamskraal Formation, Karoo; Wikidata has no point for it, so the pin is
  // Beaufort West (Q813395), in the Tapinocephalus Zone outcrop. Taxobox: 264.4–260 Ma.
  a('moschops', 'Moschops', '🦎', 'Q130737', 'Q813395', -32.35, 22.583333333, 264.4, 260,
    'Karoo Basin near Beaufort West, South Africa', 'Moschops',
    'A stocky plant-eater with a very thick skull, perhaps for head-butting rivals. It was a therapsid, part of the group that later gave rise to mammals.'),
  // Teekloof Formation (Q65078035). Taxobox: 260–256.8 Ma.
  a('gorgonops', 'Gorgonops', '🦎', 'Q131690', 'Q65078035', -32.949, 25.816, 260, 256.8,
    'Teekloof Formation, Karoo Basin, South Africa', 'Gorgonops',
    'The first gorgonopsian ever named: a sabre-toothed hunter of the Permian Karoo, distant kin of the mammals. Gorgonopsians vanished in the Great Dying.'),
];

async function main() {
  const doc = JSON.parse(await readFile(FILE, 'utf8'));
  const have = new Set(doc.fauna.map((x) => x.id));
  const added = [];
  for (const life of PALAEOZOIC_LIFE) {
    if (have.has(life.id)) continue;
    const { locality, ...row } = life;
    doc.fauna.push(row);
    added.push(row.id);
    console.log(`  + ${row.name.padEnd(16)} ${row.fromMa}–${row.toMa} Ma  ${row.region}  (${row.wikidata}, site ${locality})`);
  }
  console.log(`${added.length} added; ${doc.fauna.length} in all`);
  if (CHECK_ONLY) { console.log('(--check: nothing written)'); return; }
  if (!added.length) return;
  await writeFile(FILE, JSON.stringify(doc, null, 2) + '\n');

  // Drift tracks; then take out any row GPlates could not place.
  try {
    execFileSync(process.execPath, [join(__dirname, 'fetch-fauna-paleo.mjs')], { stdio: 'inherit' });
  } catch (err) {
    console.log(`fetch-fauna-paleo failed: ${err.message}`);
  }
  const after = JSON.parse(await readFile(FILE, 'utf8'));
  const missing = after.fauna.filter((x) => added.includes(x.id) && !(x.track?.length));
  if (missing.length) {
    after.fauna = after.fauna.filter((x) => !missing.includes(x));
    await writeFile(FILE, JSON.stringify(after, null, 2) + '\n');
    console.log(`No drift track yet (GPlates did not answer), taken back out: ${missing.map((x) => x.name).join(', ')}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => { console.error(err); process.exit(1); });
}
