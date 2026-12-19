// Chronos Earth — monument archetype classifier (shared, dependency-free).
//
// This MIRRORS the app's real logic in src/lib/panel.ts (monumentModelForName,
// MODEL_BY_ID, resolveMonumentModel). It is kept in plain ESM so BOTH a plain
// `node` script (the auditor) and the test suite can import it. A parity test
// (src/lib/audit.test.ts) asserts this file agrees with panel.ts on every name
// in the live data, so the two can never silently drift apart.
//
// The rule-tracked variants (classifyMonumentName / classifySite) return not
// just the chosen 3D model but WHICH branch chose it — that "how" is the whole
// point of the audit report.

/**
 * Monuments whose real form a generic archetype would MISREPRESENT — better to
 * show no 3D button (just the real photo in the panel) than a misleading model.
 * Policy: "prefer no 3D to a wrong one." Keys are lowercased full names.
 * Reviewed by scripts/verify-3d.mjs (a cheap-AI pass); MIRRORED in panel.ts
 * (the parity test enforces it).
 */
export const NO_3D_NAMES = new Set([
  // Seed: keyword false-friends.
  'elmina castle', // a low West African coastal trade fort, not a turreted keep
  'riber castle', // a Victorian Gothic folly, not a medieval castle
  // Gaps H2 Britain, Dec 2026 (scripts/add-gaps-britain-2026-12.mjs): "abbey"
  // calls up the intact-cathedral model, which suits none of these.
  'calke abbey', // a Baroque country house, never an abbey
  'whitby abbey', // a roofless ruin on a cliff
  'rievaulx abbey', // a roofless Cistercian ruin
  'tintern abbey', // a roofless Cistercian ruin
  'brimstone hill fortress national park', // a fortress park, not a single keep
  'forth bridge', // a railway bridge (snared by "forth" ⊃ "fort")
  // From the cheap-AI (Haiku) correctness review — the generic archetype would
  // misrepresent these distinctive real forms (palace≠keep, mosque/onion-dome/
  // rock-cut/Gaudí≠Gothic cathedral, non-European castles). Show the photo.
  'palace of versailles',
  'drottningholm palace',
  'blenheim palace',
  'linlithgow palace', // roofless 15th-century courtyard palace (Dec 2026), not a keep
  // Iberia and Italy (Dec 2026): palaces and a Roman rotunda, not a keep.
  'alcázar of seville',
  'pena palace',
  "doge's palace",
  "castel sant'angelo",
  'stoclet palace',
  'château de chambord',
  'alhambra',
  'potala palace',
  'agra fort',
  // US coastal forts (Dec 2026): low pentagonal masonry forts, not a square keep.
  'fort mchenry', // pentagonal star fort, Baltimore
  'fort sumter', // pentagonal sea fort, Charleston
  'himeji castle',
  // Castles D, Dec 2026 (scripts/add-castles-2026-12d.mjs): palaces and Renaissance
  // châteaux that a square keep would misdraw (Peyrepertuse has no castle
  // keyword, so it already shows none; Chenonceau keeps the castle model, as
  // panel.test.ts asks).
  'palais des papes', // a Gothic papal palace
  'palace of fontainebleau', // a royal palace
  'château of blois', // four wings in four styles round a courtyard
  "château d'amboise", // a royal residence on a rampart above the Loire
  'fort de loncin',
  'mosque-cathedral of cordoba',
  "saint basil's cathedral",
  'saint sophia cathedral',
  'church of the nativity',
  'sagrada família',
  'basilica and expiatory church of the holy family',
  'rock churches of lalibela',
  'church of saint george',
  'church of our lady mary of zion',
  'church of cristo obrero y nuestra señora de lourdes',
  // Castles E, Dec 2026 (scripts/add-castles-2026-12e.mjs): palaces, Romantic
  // rebuilds and tower clusters the square curtain-and-keep archetype would misdraw.
  'hohenzollern castle', // a many-towered Gothic Revival castle (1846-1867)
  'heidelberg castle', // a Renaissance palace, now a ruin
  'eltz castle', // a tall cluster of family towers, no single keep
  'lichtenstein castle', // a slender Gothic Revival castle on a cliff (1840-1842)
  'nuremberg castle', // a group of buildings along a ridge, with a round tower
  'colditz castle', // a Renaissance palace round courtyards
  'burghausen castle', // a chain of courtyards over a kilometre long
  'hluboká castle', // a Neo-Gothic chateau in the style of Windsor
  'bojnice castle', // a Romantic chateau in the style of the Loire
  // (Colosseum un-suppressed 2026-07-10: the amphitheatre model now has real
  // see-through arches and builds its own broken-ring ruin form.)
  // From the overnight cheap-AI (Haiku) verify pass, 2026-07-07 — WRONG-FAMILY
  // cases where the generic archetype badly misrepresents the real form (three
  // independent reviewers, high confidence). See AI-VERIFY-REPORT.md.
  'aachen cathedral', // Carolingian octagonal palatine chapel, not a twin-tower Gothic
  'speyer cathedral', // Romanesque — round arches & four towers, no Gothic spire
  'cusco cathedral', // Andean Baroque colonial, not Gothic
  'newstead abbey', // a ruined priory turned country house, not an intact cathedral
  'castel del monte', // a unique octagonal castle, not a square keep
  // Castles A, Dec 2026 (scripts/add-castles-2026-12a.mjs): forms the square
  // curtain-and-keep archetype would misdraw.
  'lewes castle', // two mottes with shell keeps
  'conisbrough castle', // a round keep with six buttresses
  'orford castle', // a round keep clasped by three square towers
  'framlingham castle', // a curtain wall with 13 towers and no keep
  'pontefract castle', // levelled in 1649; low ruins only
  // (Neuschwanstein un-suppressed Nov 2026: its own model now. Mirrors src/lib/panel.ts.)
  'cahokia', // great earthen mounds, not a stone stepped-pyramid
  'borobudur', // a Buddhist stupa-mandala, not a Mesoamerican stepped-pyramid
  'borobudur temple',
  // Judgment calls from AI-VERIFY-REPORT.md, greenlit 2026-07-08 — suppressed.
  'malbork castle', // the world's largest BRICK castle; a grey stone keep understates it
  'tournai cathedral', // Romanesque five-tower silhouette, not twin-tower Gothic
  'konark sun temple', // a stone chariot with wheels — too distinctive for a spired temple
  // Castles B, Dec 2026 (scripts/add-castles-2026-12b.mjs): forms the square
  // curtain-and-keep archetype would misdraw. Prefer no 3D to a wrong one.
  'warkworth castle', // a keep shaped like a cross, on a motte
  'tintagel castle', // scattered ruins on a cliff and an island, no keep
  'restormel castle', // a round shell keep
  'raglan castle', // a late fortified palace with a six-sided Great Tower
  'kidwelly castle', // concentric walls and a great gatehouse, no keep
  'criccieth castle', // a twin-towered gatehouse on a headland, no keep
  'dolbadarn castle', // a round Welsh tower
  // (Peveril Castle un-suppressed Dec 2026: its own model now, built as the
  // fragmentary ruin it is, peverilCastle.ts. Mirrors src/lib/panel.ts.)
  // Gaps H1 (Dec 2026, scripts/add-gaps-world-2026-12.mjs): the generic square
  // keep would misrepresent these (as it would Himeji Castle, above).
  'summer palace', // a park of lakes, halls and pavilions, not one keep
  'osaka castle', // a Japanese castle: a tiered tower on stone walls, not a European keep
  'matsumoto castle', // a Japanese castle: a tiered tower on stone walls, not a European keep
  // Castles G (Dec 2026, scripts/add-castles-2026-12g.mjs): the generic square
  // keep would misrepresent these two.
  'fort st angelo', // a low bastioned fort of the Knights on a harbour point, not a keep
  'rozafa castle', // a ruined hilltop enclosure, not an intact keep
  // Hastings 1066 sites, Dec 2026: both are ruins. The generic archetypes
  // would show an intact Gothic cathedral and an intact keep. Photo only
  // until an own model exists (scripts/add-hastings-1066-sites.mjs).
  'battle abbey', // the abbey church is gone; gatehouse and monks' ranges remain
  'hastings castle', // cliff-top fragments on West Hill; the keep is lost
  // Clay Cross church, Dec 2026 (scripts/add-clay-cross-church-2026-12.mjs):
  // "church" would call up the twin-towered Gothic cathedral, which a modest
  // parish church with one west tower and broach spire is not. Photo only.
  "st bartholomew's church, clay cross",
]);

/** Every 3D archetype buildModel() in Monument3D.tsx can actually render. */
export const VALID_MODELS = [
  'tpillars', 'stonehenge', 'pyramid', 'stepped-pyramid', 'sphinx', 'circle',
  'settlement', 'castle', 'mansion', 'cathedral', 'greek-temple', 'temple-tower',
  'aqueduct', 'pagoda', 'lighthouse', 'leaning-tower', 'amphitheatre', 'impact', 'megalith', 'rings',
  // The true-metre Colosseum, kept alongside 'amphitheatre' for comparison (no keyword routes to it yet).
  'colosseum',
  // Seven Wonders of the Ancient World (+ the Giza plateau scene).
  'hanging-gardens', 'nineveh-garden', 'zeus-statue', 'artemis-temple', 'mausoleum', 'colossus', 'pharos', 'giza',
  // London landmarks.
  'buckingham', 'westminster', 'london-eye',
  'tower-bridge', 'st-pauls', 'tower-of-london', 'shard', 'gherkin',
  // Scotland.
  'edinburgh-castle', 'royal-mile', 'canongate',
  // England.
  'nottingham-castle', 'chatsworth', 'crooked-spire', 'bolsover-castle', 'hardwick-hall', 'wollaton-hall', 'derby-cathedral', 'peveril-castle', 'haddon-hall', 'hadrians-wall',
  // Bavaria.
  'neuschwanstein',
  // Sydney.
  'opera-house',
  // The Andes.
  'machu-picchu',
  // China.
  'terracotta-army',
  // New York.
  'liberty',
  // Washington, D.C.
  'white-house',
  // Paris.
  'eiffel', 'arc-triomphe', 'louvre',
  // Precursor claims, below the surface (lib/precursorMesh.ts).
  'ravne-tunnels', 'bimini-beachrock', 'yonaguni-rock',
  // 3D monuments batch 2, true metres (lib/landmarkMesh.ts).
  'temple-of-heaven', 'trajans-column', 'pompeys-pillar', 'great-wall', 'forbidden-city',
  // More Great Wall sections (src/components/greatWallSections.ts).
  'great-wall-han', 'great-wall-yumenguan', 'great-wall-jiayuguan', 'great-wall-juyongguan',
  'great-wall-mutianyu', 'great-wall-gubeikou', 'great-wall-jinshanling', 'great-wall-simatai',
  'great-wall-huangyaguan', 'great-wall-laolongtou',
];

/** Ancient-stone archetypes — believable only for genuinely ancient things.
 * A monument dated to the modern era wearing one of these is an anachronism. */
export const ANCIENT_STONE_MODELS = new Set([
  'tpillars', 'stonehenge', 'pyramid', 'stepped-pyramid', 'sphinx', 'circle',
  'megalith', 'impact',
]);

/** Curated ancient-site id → model, verbatim from panel.ts MODEL_BY_ID. */
export const MODEL_BY_ID = {
  'gobekli-tepe': 'tpillars',
  'karahan-tepe': 'tpillars',
  catalhoyuk: 'settlement',
  'nabta-playa': 'circle',
  stonehenge: 'stonehenge',
  'giza-pyramids': 'pyramid',
  'great-sphinx': 'sphinx',
  pumapunku: 'megalith',
  'gunung-padang': 'megalith',
  'younger-dryas-impact': 'impact',
  // Precursor claims with an honest model of what is really there (none is a
  // building): the claimed tunnels below ground, the beachrock on the seabed,
  // the natural stepped rock under the sea. lib/precursorMesh.ts builds them.
  'bosnian-pyramid-claims': 'ravne-tunnels',
  'bimini-road': 'bimini-beachrock',
  'yonaguni-monument': 'yonaguni-rock',
};

// The keyword cascade, expressed as ordered {rule, re, model} rows so the
// auditor can report which row fired. The order and patterns are identical to
// panel.ts monumentModelForName — keep them in lock-step (the parity test will
// shout if they diverge).
const KEYWORD_RULES = [
  // Before the Mesoamerican row, which used to swallow Angkor and turn a Khmer
  // temple-mountain into a Maya platform — which is why it was suppressed.
  { rule: '"angkor" keyword', model: 'angkor', re: /angkor/ },
  // Mesopotamian temple-mountains, before the Mesoamerican row below claims
  // them: a ziggurat is buttressed mud brick with a triple stair, not a Maya
  // platform. Eridu, Ur, Uruk, Nippur, Lagash all resolve here.
  { rule: 'mesopotamian ziggurat keyword', model: 'ziggurat', re: /ziggurat|eridu|nippur|lagash|\buruk\b|\bur\b|babylon|etemenanki/ },
  { rule: 'mesoamerican/temple-mountain keyword', model: 'stepped-pyramid', re: /teotihuac|tikal|chich[eé]n|taj[ií]n|monte alb|borobudur|ziggurat|uxmal|cop[aá]n|caracol|cahokia|templo mayor|step pyramid/ },
  { rule: '"sphinx" keyword', model: 'sphinx', re: /sphinx/ },
  { rule: '"pyramid"/"giza" keyword', model: 'pyramid', re: /pyramid|giza/ },
  { rule: '"stonehenge" keyword', model: 'stonehenge', re: /stonehenge/ },
  { rule: 'stone-circle keyword', model: 'circle', re: /henge|stone circle|carnac|avebury/ },
  { rule: '"aqueduct" keyword', model: 'aqueduct', re: /aqueduct|pont du gard/ },
  { rule: '"pagoda" keyword', model: 'pagoda', re: /pagoda/ },
  { rule: 'lighthouse keyword', model: 'lighthouse', re: /lighthouse|pharos/ },
  { rule: 'leaning tower keyword', model: 'leaning-tower', re: /leaning tower|torre di pisa/ },
  { rule: 'amphitheatre keyword', model: 'amphitheatre', re: /colosseum|colise|amphitheatre|amphitheater/ },
  { rule: 'London Eye keyword', model: 'london-eye', re: /london eye|millennium wheel/ },
  { rule: 'Buckingham Palace keyword', model: 'buckingham', re: /buckingham/ },
  { rule: 'Palace of Westminster / Big Ben keyword', model: 'westminster', re: /palace of westminster|houses of parliament|big ben|elizabeth tower/ },
  { rule: 'Tower Bridge keyword', model: 'tower-bridge', re: /tower bridge/ },
  // Macau's 'Ruins of St. Paul's' is a lone Jesuit baroque facade, not Wren's
  // domed cathedral -- no model in the fleet resembles it, so it gets none.
  // MUST stay ahead of the st-pauls rule below. Mirrors src/lib/panel.ts.
  { rule: 'Ruins of St Paul, Macau -- a bare facade, no honest model', model: null, re: /ruins? of st\.? paul/ },
  { rule: "St Paul's Cathedral keyword (before the cathedral bucket)", model: 'st-pauls', re: /st\.? paul/ },
  { rule: 'Tower of London / White Tower keyword', model: 'tower-of-london', re: /tower of london|white tower/ },
  { rule: 'Edinburgh Castle keyword (Castle Rock, before the castle bucket)', model: 'edinburgh-castle', re: /edinburgh castle/ },
  { rule: 'Royal Mile keyword (the street itself, Castlehill to the Netherbow)', model: 'royal-mile', re: /^(the )?royal mile(,? edinburgh)?$/ },
  { rule: 'Canongate keyword (the lower Royal Mile, Netherbow to Holyrood)', model: 'canongate', re: /^(the )?canongate(,? edinburgh)?$/ },
  { rule: 'Nottingham Castle keyword (Castle Rock and the ducal mansion, before the castle bucket)', model: 'nottingham-castle', re: /nottingham castle/ },
  { rule: 'Bolsover Castle keyword (the Little Castle, Terrace Range and Riding House, before the castle bucket)', model: 'bolsover-castle', re: /bolsover castle/ },
  { rule: "Chesterfield's Crooked Spire keyword (the parish church and its twisted spire)", model: 'crooked-spire', re: /crooked spire|chesterfield parish church|st mary and all saints,? chesterfield/ },
  { rule: 'Chatsworth House keyword (the courtyard house and its north wing)', model: 'chatsworth', re: /chatsworth house/ },
  { rule: 'Hardwick Hall keyword (the New Hall and the Old Hall, not the Durham country park)', model: 'hardwick-hall', re: /hardwick (old |new )?hall(?! country park)/ },
  { rule: 'Wollaton Hall keyword (Smythson\'s prospect house and its corner towers)', model: 'wollaton-hall', re: /wollaton hall/ },
  { rule: "Derby Cathedral keyword (All Saints: the 16th-century tower and Gibbs's church)", model: 'derby-cathedral', re: /derby cathedral|cathedral church of all saints,? derby|all saints'? (church|cathedral),? derby/ },
  { rule: 'Peveril Castle keyword (the crag at Castleton and its fragmentary ruin, not an intact keep)', model: 'peveril-castle', re: /peveril castle|castleton castle/ },
  { rule: 'Haddon Hall keyword (the medieval and Tudor manor house near Bakewell, not a castle)', model: 'haddon-hall', re: /haddon hall/ },
  { rule: "Hadrian's Wall, the Wall's own name only (one stretch at Sewingshields through time)", model: 'hadrians-wall', re: /^(the )?hadrian['’]?s wall$/ },
  { rule: 'White House keyword (Washington, D.C.; never the Tennessee town named plain "White House")', model: 'white-house', re: /^\s*the white house\s*$|white house,? washington|white house state ballroom/ },
  { rule: 'Neuschwanstein keyword (its ridge and the Palas, before the castle bucket)', model: 'neuschwanstein', re: /neuschwanstein/ },
  { rule: 'The Shard keyword', model: 'shard', re: /the shard|shard london/ },
  { rule: 'Gherkin / 30 St Mary Axe keyword', model: 'gherkin', re: /gherkin|30 st mary axe/ },
  { rule: 'Machu Picchu keyword (the citadel itself — not the wider Historic Sanctuary pin 6.7 km off)', model: 'machu-picchu', re: /^(the )?machu picchu$|(citadel|ciudadela) (of|de) machu picchu/ },
  { rule: 'Terracotta Army keyword (Pit 1 of the First Emperor’s mausoleum)', model: 'terracotta-army', re: /terracotta (army|warriors)/ },
  // 3D monuments batch 2 (src/lib/landmarkMesh.ts) — mirrors panel.ts.
  { rule: 'Temple of Heaven keyword (its Hall of Prayer for Good Harvests)', model: 'temple-of-heaven', re: /temple of heaven|hall of prayer for good harvests|^tiantan$/ },
  { rule: "Trajan's Column keyword", model: 'trajans-column', re: /trajan'?s column|column of trajan/ },
  { rule: "Pompey's Pillar keyword", model: 'pompeys-pillar', re: /pompey'?s pillar/ },
  // More Great Wall sections (src/components/greatWallSections.ts) — mirrors panel.ts.
  { rule: 'Old Dragon\'s Head / Laolongtou keyword (the Great Wall\'s sea end; not Shanhai Pass 4 km inland)', model: 'great-wall-laolongtou', re: /old dragon'?s head|laolongtou/ },
  { rule: 'Jiayu Pass keyword (the fort; not Jiayuguan City)', model: 'great-wall-jiayuguan', re: /^(the )?jiayu (pass|guan)$|^jiayuguan( pass| fort)?$/ },
  { rule: 'Juyong Pass keyword', model: 'great-wall-juyongguan', re: /^(the )?juyong (pass|guan)$|^juyongguan( pass)?$/ },
  { rule: 'Yumen Pass / Jade Gate keyword', model: 'great-wall-yumenguan', re: /^(the )?yumen pass|^yumenguan$|jade gate|xiaofangpan/ },
  { rule: 'Han Great Wall keyword', model: 'great-wall-han', re: /^han (dynasty )?great wall/ },
  { rule: 'Mutianyu keyword', model: 'great-wall-mutianyu', re: /\bmutianyu\b/ },
  { rule: 'Jinshanling keyword', model: 'great-wall-jinshanling', re: /\bjinshanling\b/ },
  { rule: 'Simatai keyword', model: 'great-wall-simatai', re: /\bsimatai\b/ },
  { rule: 'Gubeikou Great Wall keyword (the wall, not the town)', model: 'great-wall-gubeikou', re: /\bgubeikou great wall\b/ },
  { rule: 'Huangya Pass keyword', model: 'great-wall-huangyaguan', re: /huangya (pass|guan)|\bhuangyaguan\b/ },
  { rule: 'Great Wall of China / Badaling keyword (not Gorgan or Hadrian\'s)', model: 'great-wall', re: /^(the )?great wall of china\b|\bbadaling\b/ },
  { rule: 'Forbidden City keyword (its Meridian Gate and Hall of Supreme Harmony)', model: 'forbidden-city', re: /^(the )?forbidden city$|hall of supreme harmony/ },
  { rule: 'Sydney Opera House keyword (Sydney-specific — not a generic opera house)', model: 'opera-house', re: /sydney opera/ },
  { rule: 'Statue of Liberty keyword', model: 'liberty', re: /statue of liberty/ },
  { rule: 'Eiffel Tower exact-name keyword', model: 'eiffel', re: /^(the )?(eiffel tower|tour eiffel)$/ },
  { rule: 'Arc de Triomphe keyword (not the Carrousel arch)', model: 'arc-triomphe', re: /arc de triomphe(?! du carrousel)/ },
  { rule: 'Louvre keyword (before the palace/castle bucket)', model: 'louvre', re: /palais du louvre|louvre palace|louvre museum|mus[eé]e du louvre|^(the )?louvre$/ },
  { rule: 'castle/fort/palace keyword (word-boundaried)', model: 'castle', re: /\b(castle|castel|fort|citadel|palace|palais|alc[aá]zar|ch[aâ]teau|kremlin)\b|alhambra/ },
  { rule: 'cathedral/church keyword', model: 'cathedral', re: /cathedral|basilica|minster|abbey|church|notre-dame|sagrada|duomo/ },
  { rule: 'greek-temple keyword', model: 'greek-temple', re: /parthenon|acropolis|greek temple|temple of (zeus|apollo|artemis|athena|poseidon|hera)/ },
  { rule: 'South/SE-Asian temple keyword → spired temple', model: 'temple-tower', re: /prambanan|preah vihear|konark|khajuraho|brihadeeswara|kailasa|virupaksha|candi / },
  // No generic "temple"/"wat" → megalith rule: a plain "Temple of X" rendered as
  // random standing stones misleads (see the Temple of Ellesyia). It shows the
  // photo instead. Truly megalithic sites reach 'megalith' via their id map.
];

/**
 * Pick a 3D model for an imported monument event from its name, tracking which
 * rule fired. `model` is null when nothing matched (no 3D button in the app).
 * @param {string} name
 * @returns {{ model: string|null, rule: string }}
 */
export function classifyMonumentName(name) {
  const n = String(name).toLowerCase();
  if (NO_3D_NAMES.has(n.trim())) return { model: null, rule: 'suppressed — a generic model would misrepresent it' };
  for (const row of KEYWORD_RULES) {
    if (row.re.test(n)) return { model: row.model, rule: row.rule };
  }
  return { model: null, rule: 'no keyword matched → no 3D button' };
}

/** Plain form matching panel.ts monumentModelForName exactly (for parity test). */
export function monumentModelForName(name) {
  return classifyMonumentName(name).model;
}

/**
 * Resolve a curated ancient-site to a model, tracking how, matching panel.ts
 * resolveMonumentModel (explicit .model → id map → category → megalith default).
 * @param {{id?:string, model?:string, category?:string}} site
 * @returns {{ model: string | null, rule: string }}
 */
export function classifySite(site) {
  if (site.model) return { model: site.model, rule: 'explicit .model field' };
  if (MODEL_BY_ID[site.id]) return { model: MODEL_BY_ID[site.id], rule: `hand-mapped by id (${site.id})` };
  if (site.category === 'settlement') return { model: 'settlement', rule: 'category = settlement' };
  // A precursor hypothesis is a claim, not a building: no model unless it has
  // an honest one of its own (explicit .model or the id map above).
  if (site.category === 'precursor-hypothesis') return { model: null, rule: 'category = precursor-hypothesis (no 3D)' };
  return { model: 'megalith', rule: 'DEFAULT — no rule matched, generic megalith' };
}

/** Plain form matching panel.ts resolveMonumentModel exactly (for parity test). */
export function resolveMonumentModel(site) {
  return classifySite(site).model;
}
