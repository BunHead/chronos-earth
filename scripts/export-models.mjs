// Chronos Earth — export the fleet to .glb for the globe (Stage E).
//
// Drives export-models.html headless over the marquee monuments and saves
// binary glTF files + a manifest of native footprints (for true-metre
// scaling on the globe). Zero-cost: the .glb files are committed and served
// as static data.
//
//   RENDER_BASE=http://localhost:5173 node scripts/export-models.mjs
import puppeteer from 'puppeteer';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { optimizeGlb } from './lib/optimizeGlb.mjs';

const BASE = (process.env.RENDER_BASE ?? 'http://localhost:5173') + '/export-models.html';
const OUT = 'public/models';

// The MVP fleet — model archetype + the title that unlocks its exact fit.
// Whole-site temples (scripts/build-meso-site.mjs) — each with a ruin variant.
const MESO = JSON.parse(readFileSync(new URL('../src/data/meso-temples.json', import.meta.url), 'utf8'));

const FLEET = [
  ...MESO.map((t) => [t.model, t.title]),
  ['giza', 'Giza Pyramids'],
  // The Giza pyramids one by one, in true metres (Monument3D buildGizaPart).
  ['giza-khufu', 'Pyramid of Khufu'],
  ['giza-khafre', 'Pyramid of Khafre'],
  ['giza-menkaure', 'Pyramid of Menkaure'],
  ['giza-queen', 'Pyramid G1-a'],
  ['giza-queen-step', 'Pyramid G3-b'],
  // Roman amphitheatres in true metres (components/amphitheatres.ts): the
  // earth-banked provincial kind (the generic form), Nîmes, El Jem.
  ['amphitheatre', 'Roman amphitheatre'],
  ['amphitheatre-masonry', 'Amphitheater of Nîmes'],
  ['amphitheatre-great', 'Amphitheatre of El Jem'],
  // The true-metre Colosseum (components/colosseum.ts): this is what the
  // Colosseum pin uses. 'amphitheatre' stays for other amphitheatres.
  ['colosseum', 'Colosseum'],
  ['greek-temple', 'Greek temple'],
  // Four world icons in true metres (lib/iconDims.ts); 'angkor' is below.
  ['parthenon', 'Parthenon'],
  ['taj-mahal', 'Taj Mahal'],
  ['khazneh', 'Al-Khazneh'],
  ['stonehenge', 'Stonehenge'],
  // Stonehenge as a whole site over time, true metres (stonehengeSite.ts).
  ['stonehenge-site', 'Stonehenge'],
  ['round-barrow', 'Round barrow'],
  // The Palace of Westminster over time (westminsterSite.ts).
  ['westminster-site', 'Palace of Westminster'],
  ['cathedral', 'Notre-Dame de Paris'],
  ['westminster', 'Palace of Westminster'],
  ['buckingham', 'Buckingham Palace'],
  // Tower Bridge on its OSM plan (towerBridgeSite.ts).
  ['tower-bridge-site', 'Tower Bridge'],
  // The Tower of London on its OSM plan (towerOfLondonSite.ts).
  ['tower-of-london-site', 'Tower of London'],
  // St Paul's: Old St Paul's, then Wren's on its OSM plan (stPaulsSite.ts).
  ['st-pauls-site', "St Paul's Cathedral"],
  // Buckingham Palace over time (buckinghamSite.ts).
  ['buckingham-site', 'Buckingham Palace'],
  ['london-eye', 'London Eye'],
  ['liberty', 'Statue of Liberty'],
  ['leaning-tower', 'Leaning Tower of Pisa'],
  ['aqueduct', 'Aqueduct'], // the generic two-tier form
  ['pont-du-gard', 'Pont du Gard'],
  ['rings', 'Atlantis'],
  // The generic archetypes — so ANY harvested site can stand on the globe.
  ['tpillars', 'Göbekli Tepe'],
  // Pyramids beyond Giza, true metres (components/pyramids.ts).
  ['pyramid', 'Pyramid'],
  ['pyramid-djoser', 'Pyramid of Djoser'],
  ['pyramid-bent', 'Bent Pyramid'],
  ['pyramid-red', 'Red Pyramid'],
  ['pyramid-cestius', 'Pyramid of Cestius'],
  ['pyramid-meroe', 'Pyramids of Meroe'],
  ['stepped-pyramid', 'Stepped Pyramid'],
  ['sphinx', 'Great Sphinx'],
  ['circle', 'Stone Circle'],
  // Mapped by two sites in panel.ts (Gunung Padang, Pumapunku) and listed in
  // the workshop — but never exported, so the globe asked for a megalith.glb
  // that had never existed and both sites came up empty. Added 2026-09-18.
  ['megalith', 'Newgrange'],
  ['settlement', 'Ancient Settlement'],
  // The castle family, true metres (components/castles.ts).
  ['castle', 'Castle'],
  ['hillfort', 'Hill fort'],
  ['roman-fort', 'Roman fort'],
  ['sacre-coeur', 'Sacré-Cœur'],
  ['mansion', 'Mansion'],
  ['temple-tower', 'Temple Tower'],
  ['ziggurat', 'Eridu'],
  ['angkor', 'Angkor Wat'],
  ['pagoda', 'Pagoda'],
  ['lighthouse', 'Lighthouse'],
  // (The impact crater is built by scripts/build-impact-crater.mjs.)
  ['hanging-gardens', 'Hanging Gardens of Babylon'],
  ['nineveh-garden', "Sennacherib's garden at Nineveh"],
  ['zeus-statue', 'Statue of Zeus at Olympia'],
  ['artemis-temple', 'Temple of Artemis'],
  ['mausoleum', 'Mausoleum at Halicarnassus'],
  ['colossus', 'Colossus of Rhodes'],
  ['pharos', 'Lighthouse of Alexandria'],
  // The Paris trio.
  ['eiffel', 'Eiffel Tower'],
  ['arc-triomphe', 'Arc de Triomphe'],
  ['louvre', 'Louvre'],
  // The London expansion.
  ['tower-bridge', 'Tower Bridge'],
  ['st-pauls', "St Paul's Cathedral"],
  ['tower-of-london', 'Tower of London'],
  ['shard', 'The Shard'],
  ['gherkin', '30 St Mary Axe (The Gherkin)'],
  ['opera-house-site', 'Sydney Opera House'],
  ['machu-picchu', 'Machu Picchu'],
  ['terracotta-army', 'Terracotta Army'],
  ['edinburgh-castle', 'Edinburgh Castle'],
  ['royal-mile', 'Royal Mile'],
  // Great Wall sections, west to east (components/greatWallSections.ts).
  ['great-wall-han', 'Han Great Wall near Yumen Pass'],
  ['great-wall-yumenguan', 'Yumen Pass (Jade Gate)'],
  ['great-wall-jiayuguan', 'Jiayu Pass'],
  ['great-wall-juyongguan', 'Juyong Pass'],
  ['great-wall-mutianyu', 'Mutianyu Great Wall'],
  ['great-wall-gubeikou', 'Gubeikou Great Wall'],
  ['great-wall-jinshanling', 'Jinshanling Great Wall'],
  ['great-wall-simatai', 'Simatai Great Wall'],
  ['great-wall-huangyaguan', 'Huangya Pass Great Wall'],
  ['great-wall-laolongtou', "Old Dragon's Head (Laolongtou)"],
  ['canongate', 'Canongate'],
  ['neuschwanstein', 'Neuschwanstein Castle'],
  ['nottingham-castle', 'Nottingham Castle'],
  ['bolsover-castle', 'Bolsover Castle'],
  ['crooked-spire', 'Chesterfield Crooked Spire'],
  ['chatsworth', 'Chatsworth House'],
  ['hardwick-hall', 'Hardwick Hall'],
  ['wollaton-hall', 'Wollaton Hall'],
  ['derby-cathedral', 'Derby Cathedral'],
  ['peveril-castle', 'Peveril Castle'],
  ['haddon-hall', 'Haddon Hall'],
  // Hadrian's Wall: '' the Wall in use, and its '-ruin' (below). Its other
  // stages are built in the browser on the globe's terrain (lib/gwDrape.ts).
  ['hadrians-wall', "Hadrian's Wall"],
  ['white-house', 'The White House'],
];

// Ruin variants — only for monuments that genuinely stand as ruins today,
// so the timeline can swap them at their historical ruin date.
const RUINS = [
  ...MESO.map((t) => [t.model, t.title]),
  ['giza', 'Giza Pyramids'],
  ['giza-khufu', 'Pyramid of Khufu'],
  ['giza-khafre', 'Pyramid of Khafre'],
  ['giza-menkaure', 'Pyramid of Menkaure'],
  // (No 'amphitheatre' ruin: the generic archetype is drawn as built, and no
  // curated placement uses it. Its -ruin and -b30/-b60/-b90 files retired
  // Dec 2026 with the remake, 28 pieces back to the fleet budget.)
  ['colosseum', 'Colosseum'],
  ['parthenon', 'Parthenon'],
  ['stonehenge', 'Stonehenge'],
  ['stonehenge-site', 'Stonehenge'],
  ['machu-picchu', 'Machu Picchu'],
  // The Colossus of Rhodes' fallen remains, weathered and in pieces
  // (components/colossus.ts builds them itself), c. 200 BCE to c. 654 CE.
  ['colossus', 'Colossus of Rhodes'],
  // The Lighthouse of Alexandria's broken shell after 1303 (pharos.ts).
  ['pharos', 'Lighthouse of Alexandria'],
  // The Mausoleum's ruined stump from 1402 (mausoleum.ts).
  ['mausoleum', 'Mausoleum at Halicarnassus'],
  // The Hanging Gardens as a ruined mound, c. 100 CE-1899 (a representation).
  ['hanging-gardens', 'Hanging Gardens of Babylon'],
  // Sennacherib's garden at Nineveh as a worn mound, from 612 BCE (a representation).
  ['nineveh-garden', "Sennacherib's garden at Nineveh"],
  // The Temple of Zeus at Olympia, its columns thrown down in 522/551 (zeus.ts).
  ['zeus-statue', 'Statue of Zeus at Olympia'],
  // The Great Wall sections' unkept walls (each builds its own aged form).
  ['great-wall-han', 'Han Great Wall near Yumen Pass'],
  ['great-wall-yumenguan', 'Yumen Pass (Jade Gate)'],
  ['great-wall-juyongguan', 'Juyong Pass'],
  ['great-wall-mutianyu', 'Mutianyu Great Wall'],
  ['great-wall-gubeikou', 'Gubeikou Great Wall'],
  ['great-wall-jinshanling', 'Jinshanling Great Wall'],
  ['great-wall-simatai', 'Simatai Great Wall'],
  ['great-wall-huangyaguan', 'Huangya Pass Great Wall'],
  ['great-wall-laolongtou', "Old Dragon's Head (Laolongtou)"],
  // Not a ruin but an EXCAVATION: the open pit as shown since 1974.
  ['terracotta-army', 'Terracotta Army'],
  // Hadrian's Wall today: consolidated remains, a farm of its stone (hadriansWall.ts).
  ['hadrians-wall', "Hadrian's Wall"],
];

// Construction stages — building-over-time. Only monuments whose buildModel
// honours a build fraction (currently giza). Each → {model}-b30/-b60/-b90.
const BUILD_STAGES = [
  ['giza', 'Giza Pyramids', [30, 60, 90]],
  ['giza-khufu', 'Pyramid of Khufu', [30, 60, 90]],
  ['giza-khafre', 'Pyramid of Khafre', [30, 60, 90]],
  ['giza-menkaure', 'Pyramid of Menkaure', [30, 60, 90]],
  ['stonehenge', 'Stonehenge', [30, 60, 90]],
  // b15 ditch & bank · b35 bluestones in the Aubrey holes · b60 sarsens · b80 Heel Stone ditch (Avenue draped)
  ['stonehenge-site', 'Stonehenge', [15, 20, 35, 60, 80]],
  // b10 Rufus's Hall 1097 · b30 hammerbeam roof 1393 · b45 the 1834 fire · b60 Barry rising 1840
  // · b75 Lords 1847 / Commons 1852 · b90 Elizabeth Tower 1859 · '' Victoria Tower 1860, today
  ['westminster-site', 'Palace of Westminster', [10, 30, 45, 60, 75, 90]],
  // b10 Buckingham House 1703 · b35 Nash's palace 1837 · b60 Blore's East Front 1850
  // · b85 Victoria Memorial & gates 1911 · '' Webb's Portland-stone front 1913, today
  ['buckingham-site', 'Buckingham Palace', [10, 35, 60, 85]],
  // b30 brown 1894 · b70 Jubilee red, white and blue 1977 · '' blue and white 2010, today
  ['tower-bridge-site', 'Tower Bridge', [30, 70]],
  // b10 timber fort 1067 · b20 White Tower 1100 · b35 Henry III 1240 · b50 Edward I + moat 1285
  // · b65 Tudor 1540 · b80 1700 · b90 moat drained 1845 · b95 1900 · '' today
  ['tower-of-london-site', 'Tower of London', [10, 20, 35, 50, 65, 80, 90, 95]],
  // b10 Norman 1087 · b25 spire 1221 · b40 spire lost 1561 · b50 Jones portico 1634 · b60 Fire 1666
  // · b65 Wren's footings 1675 · b75 choir 1697 · '' dome 1710, today
  ['st-pauls-site', "St Paul's Cathedral", [10, 25, 40, 50, 60, 65, 75]],
  ['colosseum', 'Colosseum', [30, 60, 90]],
  // World icons: one stage each of the work going up (dates in STAGE_TABLE).
  ['parthenon', 'Parthenon', [40]],
  ['angkor', 'Angkor Wat', [40]],
  ['taj-mahal', 'Taj Mahal', [40]],
  // (The impact's five frames — b15/b30/b50/b72 + base — are built
  // procedurally by scripts/build-impact-crater.mjs, 16 Oct 2026.)
  // Eridu's temple levels — only those with a plan distinct enough to build:
  // b15 Levels XVIII–XVII (one room), b25 XVI (altar recess), b35 XI (first
  // platform), b48 VIII–VII (tripartite), b62 VI (finest Ubaid temple), b78 the
  // Uruk terrace; the base glb is Amar-Sin's ziggurat, c. 2050 BCE. The mound
  // grows through the sequence. Dates live in STAGE_TABLE (lib/stageTable.ts).
  ['ziggurat', 'Eridu', [15, 25, 35, 48, 62, 78]],
  // The Tower of London as dated fortress phases: b15 timber corner-fort,
  // b35 the White Tower alone, b55 the inner ward, b80 the concentric outer
  // ward + wet moat; the base glb is the modern drained-moat plan.
  ['tower-of-london', 'Tower of London', [15, 35, 55, 80]],
  // b50 the Roman bridge alone, AD 60 · '' with Pitot's road bridge, 1747, today
  ['pont-du-gard', 'Pont du Gard', [50]],
  // Edinburgh Castle on Castle Rock: b10 the hillfort (Din Eidyn) · b25 David I
  // 1130 · b40 David's Tower 1370 · b55 the Great Hall 1511 · b70 the Half Moon
  // Battery 1574 · b85 the Georgian garrison 1800 · '' today (gatehouse 1888,
  // War Memorial 1927). Dates live in STAGE_TABLE (lib/stageTable.ts).
  ['edinburgh-castle', 'Edinburgh Castle', [10, 25, 40, 55, 70, 85]],
  // The Royal Mile, Castlehill to the Netherbow: b10 David I's burgh 1130 ·
  // b25 the walled burgh 1513 · b45 1647 · b65 1765 · b85 the bridges 1834 ·
  // '' today (1893). Dates in STAGE_TABLE (lib/stageTable.ts).
  ['royal-mile', 'Royal Mile', [10, 25, 45, 65, 85]],
  // The Canongate, Netherbow to Holyrood: b10 the abbey founded 1128 · b25
  // 1513 · b40 1647 · b55 1691 · b70 1834 · b85 1880 · '' today (2004).
  // Dates in STAGE_TABLE (lib/stageTable.ts).
  ['canongate', 'Canongate', [10, 25, 40, 55, 70, 85]],
  // Neuschwanstein: b15 the medieval twin castles c. 1100 · b30 their ruins by
  // 1800 · b50 the Gatehouse and the Palas in scaffolding 1873 · b75 the Palas
  // 1884 · '' complete 1892, today. Dates in STAGE_TABLE (lib/stageTable.ts).
  ['neuschwanstein', 'Neuschwanstein Castle', [15, 30, 50, 75]],
  // Nottingham Castle on Castle Rock: b10 the timber castle 1068 · b20 Henry
  // II's stone castle c. 1172 · b30 the outer bailey and gatehouse 1255 · b40
  // at its height 1476 · b50 pulled down 1651 · b60 the ducal mansion 1679 ·
  // b70 the burnt shell 1831 · b85 the Castle Museum 1878 · '' today (2021).
  // Dates in STAGE_TABLE (lib/stageTable.ts).
  ['nottingham-castle', 'Nottingham Castle', [10, 20, 30, 40, 50, 60, 70, 85]],
  // Chesterfield's Crooked Spire: b10 building begins 1234 · b25 the great
  // rebuilding c. 1325 · b40 the straight spire c. 1362 · b55 lead on, the twist
  // under way c. 1700 · b70 twisted, surveyed 1817 · b85 the 1961 fire · ''
  // today. Dates in STAGE_TABLE (lib/stageTable.ts).
  ['crooked-spire', 'Chesterfield Crooked Spire', [10, 25, 40, 55, 70, 85]],
  // Chatsworth House: b10 the house going up 1553 · b20 the Elizabethan house
  // (1560s) · b35 half rebuilt 1696 · b50 the Baroque house 1707, with the
  // Canal Pond and the Cascade · b65 Brown's lawns and a service wing (1760s) ·
  // b80 the north wing 1840 and the Emperor Fountain (1844) · '' today.
  // Dates in STAGE_TABLE (lib/stageTable.ts).
  ['chatsworth', 'Chatsworth House', [10, 20, 35, 50, 65, 80]],
  // Hardwick Hall: b10 Bess rebuilds the Old Hall c. 1587 · b20 the New Hall
  // rising 1590 · b35 both halls 1597 · b50 the Old Hall in ruin (1700s, hedged)
  // · b70 the service wing 1860 · '' today (National Trust, 1959). Dates in
  // STAGE_TABLE (lib/stageTable.ts).
  ['hardwick-hall', 'Hardwick Hall', [10, 20, 35, 50, 70]],
  // Wollaton Hall: b10 building begins 1580 · b25 Smythson's house 1588 (and
  // again from 1687) · b40 empty after the 1642 fire · '' Wyatville's wing
  // 1823, the museum 1926, today. Dates in STAGE_TABLE (lib/stageTable.ts).
  ['wollaton-hall', 'Wollaton Hall', [10, 25, 40]],
  // Derby Cathedral: b10 the tower going up 1510 · b30 finished c. 1532 · b50
  // the old church pulled down 1723 · b70 Gibbs's church 1725 · b85 the
  // retrochoir going up 1967 · '' today. Dates in STAGE_TABLE (lib/stageTable.ts).
  ['derby-cathedral', 'Derby Cathedral', [10, 30, 50, 70, 85]],
  // Peveril Castle: b10 the Norman castle (by 1086) · b30 Henry II's keep 1176
  // · b50 complete by 1300 · b70 lead removal ordered 1374 (roofless: our
  // interpretation) · '' the ruin recorded in 1609, shown by today's remains. Dates in STAGE_TABLE (lib/stageTable.ts).
  ['peveril-castle', 'Peveril Castle', [10, 30, 50, 70]],
  // Haddon Hall: b20 the medieval house c. 1370 (reconstructed) · b45 the gate
  // tower and the ranges round both courtyards, late 1400s · '' the long gallery
  // and the terraces c. 1600, as today. Dates in STAGE_TABLE (lib/stageTable.ts).
  ['haddon-hall', 'Haddon Hall', [20, 45]],
  // The White House: b20 Hoban's house 1792-1800 (and rebuilt, 1817) · b30
  // burned 1814 · b50 the porticoes 1830 · b60 the wings 1902 · b90 the house
  // as rebuilt, 1948 · b95 the East Wing pulled down 2025 · '' the new wing's
  // frame, 2026. Seven files of ONE piece each (the fleet's 1,800-piece budget);
  // the builder's other stages are not exported. Dates in STAGE_TABLE.
  ['white-house', 'The White House', [20, 30, 50, 60, 90, 95]],
  // The Colossus of Rhodes (a representation): b30 being built c. 292 BCE ·
  // '' standing c. 280 BCE · b60 thrown down c. 226 BCE · -ruin (above) the
  // weathered remains. Dates in STAGE_TABLE (lib/stageTable.ts).
  ['colossus', 'Colossus of Rhodes', [30, 60]],
  // The Lighthouse of Alexandria (a representation): b30 being built c. 297
  // BCE · '' finished c. 280 BCE · b60 its top fallen 956 · -ruin (above) the
  // broken shell from 1303. Dates in STAGE_TABLE (lib/stageTable.ts).
  ['pharos', 'Lighthouse of Alexandria', [30, 60]],
  // The Mausoleum at Halicarnassus (a representation): b30 being built c. 355
  // BCE · '' finished c. 350 BCE · b60 broken by earthquakes (from the 1100s)
  // · -ruin (above) in ruins from 1402. Dates in STAGE_TABLE (lib/stageTable.ts).
  ['mausoleum', 'Mausoleum at Halicarnassus', [30, 60]],
  // The Hanging Gardens of Babylon (a REPRESENTATION): b30 being built 605 BCE
  // · '' the gardens c. 600 BCE · b60 neglected c. 275 BCE · -ruin (above) a
  // ruined mound from c. 100 CE. Dates in STAGE_TABLE (lib/stageTable.ts).
  ['hanging-gardens', 'Hanging Gardens of Babylon', [30, 60]],
  // Sennacherib's garden at Nineveh (a REPRESENTATION): b30 being built c. 705
  // BCE · '' the garden c. 700 BCE · b70 grown full c. 645 BCE · -ruin (above) a
  // worn mound from 612 BCE. Dates in STAGE_TABLE (lib/stageTable.ts).
  ['nineveh-garden', "Sennacherib's garden at Nineveh", [30, 70]],
  // The Statue of Zeus at Olympia and its temple (zeus.ts): b20 the temple being
  // built c. 472 BCE · b50 the temple finished 456 BCE, still empty · '' the
  // statue c. 435 BCE · b80 burned 426 CE · -ruin (above) the earthquakes of
  // 522 CE. Dates in STAGE_TABLE (lib/stageTable.ts).
  ['zeus-statue', 'Statue of Zeus at Olympia', [20, 50, 80]],
  // Bolsover Castle: b10 the Peverel castle c. 1100 · b20 stone keep 1173 ·
  // b30 four towers 1243 · b40 left to decay, granted to Shrewsbury 1553 · b50 the Little Castle rising
  // 1612 · b60 finished 1621 · b70 the Terrace Range 1634 · b75 slighted 1644 ·
  // b85 the Riding House 1660s · b92 the Terrace Range a ruin 1770s · '' today.
  // Dates in STAGE_TABLE (lib/stageTable.ts).
  ['bolsover-castle', 'Bolsover Castle', [10, 20, 30, 40, 50, 60, 70, 75, 85, 92]],
  // Great Wall sections' earlier walls. Dates in STAGE_TABLE (lib/stageTable.ts).
  ['great-wall-jiayuguan', 'Jiayu Pass', [30]],
  ['great-wall-juyongguan', 'Juyong Pass', [40]],
  ['great-wall-mutianyu', 'Mutianyu Great Wall', [20, 50]],
  ['great-wall-gubeikou', 'Gubeikou Great Wall', [30]],
  ['great-wall-jinshanling', 'Jinshanling Great Wall', [40]],
  ['great-wall-simatai', 'Simatai Great Wall', [20, 50]],
  ['great-wall-huangyaguan', 'Huangya Pass Great Wall', [30]],
];

await mkdir(OUT, { recursive: true });
const browser = await puppeteer.launch({
  headless: 'new',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox', '--disable-dev-shm-usage'],
});
// Seed from the existing manifest so a partial (ONLY=…) run keeps every other
// model's footprint instead of blanking it.
const manifest = await readFile(join(OUT, 'manifest.json'), 'utf8').then(JSON.parse).catch(() => ({}));
const ALL_JOBS = [
  ...FLEET.map(([model, title]) => [model, title, model, '']),
  ...RUINS.map(([model, title]) => [model, title, `${model}-ruin`, '&ruin=1']),
  // Plato's Atlantis, imagined: a light build for phones / no-GPU machines.
  ['rings', 'Atlantis', 'rings-lite', '&lite=1'],
  // …and the waterfalls of its northern rivers, stood on the same spot.
  ['atlantis-falls', 'Atlantis', 'atlantis-falls', ''],
  ...BUILD_STAGES.flatMap(([model, title, stages]) =>
    stages.map((s) => [model, title, `${model}-b${s}`, `&frac=${s / 100}`]),
  ),
];
// ONLY=london-eye,giza re-exports just those archetypes (all their stages/ruins);
// omit to export the whole fleet. Manifest merges with the existing one so a
// partial run doesn't drop other models' footprints.
const ONLY = (process.env.ONLY ?? '').split(',').map((s) => s.trim()).filter(Boolean);
const JOBS = ONLY.length ? ALL_JOBS.filter(([model]) => ONLY.includes(model)) : ALL_JOBS;

// ── SITE PLANS (queue item 11) ────────────────────────────────────────────────
// The Captain's own traced surveys, baked into masonry by lib/siteBake.ts. The
// keys come straight from the review file, so a site he traces tomorrow is
// exported tomorrow with no list to maintain here. The OUTPUT FILENAME is NOT
// derived here: the page reports it via window.__siteName, from the same
// siteGlbName() the globe uses to look the file up — one slug function, so the
// exporter and the globe can never drift apart over a punctuation rule.
// ONLY=sites runs just these.
const SITE_KEYS = await readFile('public/data/model-review.json', 'utf8')
  .then((t) => Object.keys(JSON.parse(t)).filter((k) => k.startsWith('siteplan:')))
  .catch(() => []);
const SITE_JOBS = ONLY.length && !ONLY.includes('sites') ? [] : SITE_KEYS;
// Real scans are built from photogrammetry (gltf-transform), not the workshop:
// never re-export over them (the workshop 'sphinx' would clobber sphinx.glb).
const SKIP = new Set(['sphinx', 'sphinx-lite', 'gobekli-scan', 'gobekli-scan-lite', 'pumapunku-scan', 'pumapunku-scan-lite', 'karahan-scan', 'karahan-scan-lite', 'nazca-hummingbird-scan', 'nazca-hummingbird-scan-lite', 'giza-menkaure-ruin', 'giza-menkaure-ruin-lite']);
try {
  for (const [model, title, outName, extra] of JOBS) {
    if (SKIP.has(outName) || SKIP.has(model)) { console.log(`${outName}: skipped (real scan)`); continue; }
    const page = await browser.newPage();
    await page.goto(`${BASE}?model=${encodeURIComponent(model)}&title=${encodeURIComponent(title)}${extra}`, {
      waitUntil: 'networkidle0',
    });
    await page.waitForFunction('window.__glb || window.__glbError', { timeout: 60_000 });
    const err = await page.evaluate('window.__glbError');
    if (err) {
      console.error(`${model}: FAILED — ${err}`);
      await page.close();
      continue;
    }
    const b64 = await page.evaluate('window.__glb');
    const footprint = await page.evaluate('window.__footprint');
    const raw = Buffer.from(b64, 'base64');
    // Merge the parts into one piece per material, then Draco-compress —
    // Cesium decodes Draco natively (its bundled decoder, no CDN), but one
    // worker job PER PIECE, so a model left in hundreds of pieces took tens of
    // seconds to appear on the globe (lib/optimizeGlb). 16-bit positions, so
    // even Atlantis (24 km of plain, a 20 m column) keeps its detail.
    // Fall back to the raw glb if compression ever throws, so a model is never lost.
    let out = raw;
    try {
      out = await optimizeGlb(raw);
    } catch (e) {
      console.error(`${outName}: Draco failed (${e.message}) — writing uncompressed`);
    }
    await writeFile(join(OUT, `${outName}.glb`), out);
    manifest[outName] = { footprint: +(+footprint).toFixed(3), kb: Math.round(out.length / 1024) };
    console.log(`${outName.padEnd(20)} ${String(Math.round(raw.length / 1024)).padStart(5)}→${String(Math.round(out.length / 1024)).padStart(5)} KB  footprint ${(+footprint).toFixed(1)}u`);
    await page.close();
  }

  for (const key of SITE_JOBS) {
    const page = await browser.newPage();
    await page.goto(`${BASE}?siteplan=${encodeURIComponent(key)}`, { waitUntil: 'networkidle0' });
    await page.waitForFunction('window.__glb || window.__glbError', { timeout: 60_000 });
    const err = await page.evaluate('window.__glbError');
    if (err) {
      // A site with nothing bakeable is a normal outcome, not a failure: the
      // mason has one recipe so far, and a plan of towers and moat simply has
      // no work for him. Say so plainly and move on.
      console.error(`${key}: not baked — ${err}`);
      await page.close();
      continue;
    }
    const outName = await page.evaluate('window.__siteName');
    const meta = await page.evaluate('window.__siteMeta');
    const raw = Buffer.from(await page.evaluate('window.__glb'), 'base64');
    let out = raw;
    try {
      out = await optimizeGlb(raw);
    } catch (e) {
      console.error(`${outName}: Draco failed (${e.message}) — writing uncompressed`);
    }
    await writeFile(join(OUT, `${outName}.glb`), out);
    // A site bake stands at scale 1 (it is authored in true metres), so the
    // globe never divides by this footprint — it is recorded for eyeballing a
    // size regression. `parts` is what the renderer stands down.
    manifest[outName] = {
      footprint: +(+(await page.evaluate('window.__footprint'))).toFixed(3),
      kb: Math.round(out.length / 1024),
      site: key,
      parts: meta?.partIndices ?? [],
      ...(meta?.fromYear != null ? { fromYear: meta.fromYear } : {}),
      ...(meta?.toYear != null ? { toYear: meta.toYear } : {}),
    };
    console.log(`${String(outName).padEnd(20)} ${String(Math.round(raw.length / 1024)).padStart(5)}→${String(Math.round(out.length / 1024)).padStart(5)} KB  site ${key} (${meta?.partIndices?.length ?? 0} parts)`);
    await page.close();
  }
} finally {
  await browser.close();
}
await writeFile(join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`manifest.json written (${Object.keys(manifest).length} models). done.`);
