/**
 * panel.ts — convert domain objects (sites, polities, battles) into the generic
 * PanelContent shape the InfoPanel renders.
 */
import { faunaMidMa, trackPos } from './faunaTrack';
import type { AncientSite, Battle, EventCategory, Fauna, PanelContent, PanelSection, TimelineEvent } from './types';
import { approxBasis, dateNoteFor } from './approxDate';
import { evidenceForBattle, evidenceForEvent, evidenceForSite } from './evidence';
import { isBattleRejected, isModelRejected } from './review';

const SITE_KICKER: Record<AncientSite['category'], string> = {
  monument: 'Ancient monument',
  settlement: 'Early settlement',
  'precursor-hypothesis': 'Precursor-civilization hypothesis',
};

/** Map a site to a 3D model type for the monument viewer. */
const MODEL_BY_ID: Record<string, string> = {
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

/**
 * Monuments a generic archetype would MISREPRESENT — we'd rather show no 3D
 * (the real photo carries it) than a misleading model. MIRRORS NO_3D_NAMES in
 * scripts/monument-archetype.mjs; the parity test (audit.test.ts) enforces it.
 */
const NO_3D_NAMES = new Set([
  'elmina castle',
  'riber castle',
  // Gaps H2 Britain, Dec 2026 (scripts/add-gaps-britain-2026-12.mjs): "abbey"
  // calls up the intact-cathedral model, which suits none of these.
  'calke abbey', // a Baroque country house, never an abbey
  'whitby abbey', // a roofless ruin on a cliff
  'rievaulx abbey', // a roofless Cistercian ruin
  'tintern abbey', // a roofless Cistercian ruin
  'brimstone hill fortress national park',
  'forth bridge',
  'palace of versailles',
  'drottningholm palace',
  'blenheim palace',
  'linlithgow palace', // roofless courtyard palace (Dec 2026), not a keep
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
  'fort mchenry',
  'fort sumter',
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
  // rebuilds and tower clusters. Mirrors scripts/monument-archetype.mjs.
  'hohenzollern castle',
  'heidelberg castle',
  'eltz castle',
  'lichtenstein castle',
  'nuremberg castle',
  'colditz castle',
  'burghausen castle',
  'hluboká castle',
  'bojnice castle',
  // (Colosseum un-suppressed 2026-07-10: the amphitheatre model now has real
  // see-through arches and builds its own broken-ring ruin form.)
  // Overnight cheap-AI (Haiku) verify pass, 2026-07-07 — wrong-family cases.
  'aachen cathedral',
  'speyer cathedral',
  'cusco cathedral',
  'newstead abbey',
  'castel del monte',
  // Castles A, Dec 2026 (scripts/add-castles-2026-12a.mjs): forms the square
  // curtain-and-keep archetype would misdraw.
  'lewes castle', // two mottes with shell keeps
  'conisbrough castle', // a round keep with six buttresses
  'orford castle', // a round keep clasped by three square towers
  'framlingham castle', // a curtain wall with 13 towers and no keep
  'pontefract castle', // levelled in 1649; low ruins only
  // (Neuschwanstein un-suppressed Nov 2026: it has its own model now, neuschwanstein.ts.)
  'cahokia',
  'borobudur',
  'borobudur temple',
  // Judgment calls greenlit 2026-07-08.
  'malbork castle',
  'tournai cathedral',
  'konark sun temple',
  // Castles B, Dec 2026 (scripts/add-castles-2026-12b.mjs): forms the square
  // curtain-and-keep archetype would misdraw. Mirrors scripts/monument-archetype.mjs.
  'warkworth castle',
  'tintagel castle',
  'restormel castle',
  'raglan castle',
  'kidwelly castle',
  'criccieth castle',
  'dolbadarn castle',
  // (Peveril Castle un-suppressed Dec 2026: it has its own model now, built as
  // the fragmentary ruin it is, peverilCastle.ts. Mirrors scripts/monument-archetype.mjs.)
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
  // Monument Model Audit follow-up, Dec 2026 (docs/audit/monument-models,
  // finding 7.1): rows the keyword cascade sent to a model that misdraws them.
  'eragiza', // a Syrian town: "giza" matched inside its name
  'etruscan pyramid of bomarzo', // a stepped altar cut in a boulder, not a pyramid
  'great pyramid of cholula', // a stepped platform buried under a hill, a church on top
  'roman amphitheater at guildhall, london', // footings under the Guildhall yard, not a standing building
  'erroneous duplicate: corinth roman amphitheater', // a data error, not a monument
  'basilica aemilia', // a Roman civic hall, footings in the Forum
  'bir ftouha basilica', // excavated footings of an early Christian church
  'knowlton church and earth works', // a roofless Norman church inside a henge
  'woodhenge', // rings of timber posts, not stone
  'castle dykes', // a henge, not a castle
  'ladle hill iron age fort', // an UNFINISHED hill fort: its ramparts were never completed
  'maen castle', // a cliff castle: one rampart across a headland, not an oval hill fort
  'italic temple of castel di ieri', // a temple
  'château-bas (roman temple)', // a temple
  'castle acre priory', // a ruined priory
  'cape coast castle', // a whitewashed coastal trade fort, like Elmina
  'osu castle', // a whitewashed coastal trade fort, like Elmina
  'fort ross', // a timber stockade
]);

/** Pick a 3D model for an imported monument event from its name, so every
 * monument on the map is zoomable into SOME reconstruction. */
export function monumentModelForName(name: string): string | null {
  const n = name.toLowerCase();
  if (NO_3D_NAMES.has(n.trim())) return null; // suppressed — would misrepresent it
  // Before the Mesoamerican row, which used to swallow Angkor and turn a Khmer
  // temple-mountain into a Maya platform — which is why it was suppressed.
  if (/angkor/.test(n)) return 'angkor';
  // Named icons with their own model: exact names only, so the Taj Mahal
  // Palace Hotel or another town's acropolis never borrows one.
  if (/^(the )?parthenon$|^acropolis of athens$/.test(n.trim())) return 'parthenon';
  if (/^(the )?taj mahal$/.test(n.trim())) return 'taj-mahal';
  if (/^al[- ]?khazneh/.test(n.trim())) return 'khazneh';
  // Mesopotamian temple-mountains, before the Mesoamerican row below claims
  // them: a ziggurat is buttressed mud brick with a triple stair, not a Maya
  // platform. Eridu, Ur, Uruk, Nippur, Lagash all resolve here.
  // The Sacré-Cœur, Paris: its own domed basilica (sacreCoeur.ts). Before the
  // ziggurat row, whose "ur" once matched inside "cœur" (audit finding 7.1).
  if (/sacr[eé][- ]c(œ|oe)ur|basilique du sacr|sacred heart basilica,? (of )?(paris|montmartre)/.test(n)) return 'sacre-coeur';
  // "ur" and "uruk" as whole WORDS in any script: JavaScript's \b takes "œ"
  // (and every non-ASCII letter) for a non-word character, so \bur\b matched
  // "Cœur" (Sacré-Cœur, Cœur Défense). Letter-aware look-arounds do not.
  if (/ziggurat|eridu|nippur|lagash|(?<![\p{L}\p{N}])(uruk|ur)(?![\p{L}\p{N}])|babylon|etemenanki/u.test(n)) return 'ziggurat';
  // The Step Pyramid of Djoser, before the Mesoamerican row's "step pyramid".
  if (/djoser|zoser|step pyramid of saqqara/.test(n)) return 'pyramid-djoser';
  // "monte alb" alone also caught Sant'Egidio del Monte ALBino's aqueduct.
  if (/teotihuac|tikal|chich[eé]n|taj[ií]n|monte alb[aá]n|borobudur|ziggurat|uxmal|cop[aá]n|caracol|cahokia|templo mayor|step pyramid/.test(n))
    return 'stepped-pyramid';
  if (/sphinx/.test(n)) return 'sphinx'; // before pyramid — "Sphinx of Giza"
  // Pyramids with their own true-metre models (pyramids.ts), then the
  // generic Egyptian pyramid complex. "giza" only as a word: "Eragiza" is a town.
  if (/bent pyramid/.test(n)) return 'pyramid-bent';
  if (/red pyramid/.test(n)) return 'pyramid-red';
  if (/pyramid of (gaius )?cestius|piramide cestia/.test(n)) return 'pyramid-cestius';
  if (/pyramids? (of|at) mero[eë]|mero[eë] pyramids?/.test(n)) return 'pyramid-meroe';
  if (/pyramid|\bgiza\b/.test(n)) return 'pyramid';
  if (/stonehenge/.test(n)) return 'stonehenge';
  if (/henge|stone circle|carnac|avebury/.test(n)) return 'circle';
  if (/aqueduct|pont du gard/.test(n)) return 'aqueduct';
  if (/pagoda/.test(n)) return 'pagoda';
  if (/lighthouse|pharos/.test(n)) return 'lighthouse';
  if (/leaning tower|torre di pisa/.test(n)) return 'leaning-tower';
  // Amphitheatres in true metres (amphitheatres.ts): Nîmes's two arcaded
  // storeys (Arles and Verona are its kind), El Jem's three (Capua's too),
  // and the earth-banked provincial kind for every other, French and Italian
  // names included ("Amphithéâtre Gallo-Romain", "Anfiteatro di Bleso").
  if (/^(?=.*(amphithea|arena|ar[eè]nes))(?=.*(n[iî]mes|\barles\b|verona|\bpula\b))/.test(n)) return 'amphitheatre-masonry';
  if (/^(?=.*(amphithea|colise))(?=.*(el d?jem|thysdrus|capua))/.test(n)) return 'amphitheatre-great';
  if (/colosseum|colise|amphith[eé][aâ]t(re|er)|\banfiteatro\b|ar[eè]nes de cimiez/.test(n)) return 'amphitheatre';
  // London landmarks — matched BEFORE the generic castle/palace bucket below, so
  // "Buckingham Palace" and "Palace of Westminster" get their own facades.
  if (/london eye|millennium wheel/.test(n)) return 'london-eye';
  if (/buckingham/.test(n)) return 'buckingham';
  if (/palace of westminster|houses of parliament|big ben|elizabeth tower/.test(n)) return 'westminster';
  // More London landmarks — matched before the generic castle/cathedral buckets
  // (so "St Paul's Cathedral" gets the dome, not the twin-tower Gothic model, and
  // "Tower of London" gets the keep, not swept up as a generic "tower"). Placed
  // so "Tower Bridge" can't collide with "Tower of London" or "London Bridge".
  if (/tower bridge/.test(n)) return 'tower-bridge';
  // Macau's "Ruins of St. Paul's" (1602, 22.20°N 113.54°E) is the surviving
  // stone FAÇADE of a Jesuit church — a single wall with a stair. Wren's domed
  // cathedral misrepresents it completely, and nothing in the fleet resembles
  // it, so it gets no 3D at all: prefer none to a wrong one. Matched on the
  // name rather than added to NO_3D_NAMES so the apostrophe can't defeat it.
  if (/ruins? of st\.? paul/.test(n)) return null;
  // London's St Paul's only: "St Paul" alone sent Mdina's cathedral, two
  // churches and a Roman villa to Wren's dome (audit finding 7.1).
  if (/^(st\.?|saint) paul'?s cathedral(,? london)?$/.test(n.trim())) return 'st-pauls';
  if (/tower of london|white tower/.test(n)) return 'tower-of-london';
  // Edinburgh Castle on Castle Rock, through its history (edinburghCastle.ts) —
  // before the generic castle bucket, which gave it a square fort on flat grass.
  if (/edinburgh castle/.test(n)) return 'edinburgh-castle';
  // The Royal Mile, Castlehill to the Netherbow, through its history
  // (royalMile.ts). Only the street's own name: St Giles' and the rest keep theirs.
  if (/^(the )?royal mile(,? edinburgh)?$/.test(n)) return 'royal-mile';
  // The Canongate, the lower Royal Mile from the Netherbow to Holyrood
  // (canongate.ts). Only the street's own name.
  if (/^(the )?canongate(,? edinburgh)?$/.test(n)) return 'canongate';
  // Nottingham Castle on Castle Rock, through its history (nottinghamCastle.ts) —
  // what stands there today is a ducal mansion turned museum, not a castle box.
  if (/nottingham castle/.test(n)) return 'nottingham-castle';
  // Bolsover Castle, through its history (bolsoverCastle.ts): the Little Castle,
  // the roofless Terrace Range and the Riding House, not a generic castle box.
  if (/bolsover castle/.test(n)) return 'bolsover-castle';
  // Chesterfield's Crooked Spire: the parish church and its twisted, leaning
  // spire, through its history (crookedSpire.ts). It had no 3D at all before.
  if (/crooked spire|chesterfield parish church|st mary and all saints,? chesterfield/.test(n)) return 'crooked-spire';
  // Chatsworth House, through its history (chatsworth.ts): a courtyard house
  // rebuilt one side at a time, then a long north wing. It had no 3D before.
  if (/chatsworth house/.test(n)) return 'chatsworth';
  // Hardwick Hall, Derbyshire, and the Old Hall beside it, through their
  // history (hardwickHall.ts). Not County Durham's country park.
  if (/hardwick (old |new )?hall(?! country park)/.test(n)) return 'hardwick-hall';
  // Wollaton Hall, through its history (wollatonHall.ts): Smythson's square
  // prospect house with its corner towers. It had no 3D before.
  if (/wollaton hall/.test(n)) return 'wollaton-hall';
  // Derby Cathedral (All Saints), through its history (derbyCathedral.ts): the
  // Perpendicular tower on James Gibbs's classical church, not a generic church box.
  if (/derby cathedral|cathedral church of all saints,? derby|all saints'? (church|cathedral),? derby/.test(n)) return 'derby-cathedral';
  // Peveril Castle at Castleton, on its crag, through its history to today's
  // fragmentary ruin (peverilCastle.ts). It was suppressed until it had one:
  // the generic intact keep overstated it.
  if (/peveril castle|castleton castle/.test(n)) return 'peveril-castle';
  // Haddon Hall near Bakewell: a medieval and Tudor manor house round two
  // courtyards, not a castle (haddonHall.ts). Only its own name routes here.
  if (/haddon hall/.test(n)) return 'haddon-hall';
  // Hadrian's Wall: one real stretch at Sewingshields through its history
  // (hadriansWall.ts). Only the Wall's own name: its forts, milecastles and
  // turrets (their own pins) keep what they had.
  if (/^(the )?hadrian['’]?s wall$/.test(n.trim())) return 'hadrians-wall';
  // The White House, Washington, D.C., through its history (whiteHouse.ts).
  // Narrow on purpose: the town of White House, Tennessee (q2787872), is named
  // plain "White House" and must never borrow it.
  if (/^\s*the white house\s*$|white house,? washington|white house state ballroom/.test(n)) return 'white-house';
  // Neuschwanstein on its ridge, through its history (neuschwanstein.ts) —
  // before the generic castle bucket, which could only give it a square fort.
  if (/neuschwanstein/.test(n)) return 'neuschwanstein';
  if (/the shard|shard london/.test(n)) return 'shard';
  if (/gherkin|30 st mary axe/.test(n)) return 'gherkin';
  // Sydney Opera House — SYDNEY-specific: the sails are unmistakably Sydney's, so
  // a bare "opera house" (London's neoclassical Royal Opera House, Vienna's, …)
  // must NOT be dressed in them — it gets no 3D, per "prefer none to a wrong one".
  if (/sydney opera/.test(n)) return 'opera-house-site';
  // Machu Picchu — the citadel ITSELF (its model is surveyed in true metres on
  // the ridge). The 'Historic Sanctuary of Machu Picchu' pin sits 6.7 km away
  // and must not wear the citadel.
  if (/^(the )?machu picchu$|(citadel|ciudadela) (of|de) machu picchu/.test(n)) return 'machu-picchu';
  // The Terracotta Army — Pit 1 of Qin Shi Huang's mausoleum, in true metres.
  if (/terracotta (army|warriors)/.test(n)) return 'terracotta-army';
  // 3D monuments batch 2 (lib/landmarkMesh.ts): three whose shape is well
  // documented, each in true metres. The Temple of Heaven pin wears its Hall
  // of Prayer for Good Harvests; the two columns are matched by their names.
  if (/temple of heaven|hall of prayer for good harvests|^tiantan$/.test(n)) return 'temple-of-heaven';
  if (/trajan'?s column|column of trajan/.test(n)) return 'trajans-column';
  if (/pompey'?s pillar/.test(n)) return 'pompeys-pillar';
  // More Great Wall sections (components/greatWallSections.ts), matched
  // BEFORE Badaling's rule so "... Great Wall" names get their own section.
  if (/old dragon'?s head|laolongtou/.test(n)) return 'great-wall-laolongtou';
  if (/^(the )?jiayu (pass|guan)$|^jiayuguan( pass| fort)?$/.test(n)) return 'great-wall-jiayuguan';
  if (/^(the )?juyong (pass|guan)$|^juyongguan( pass)?$/.test(n)) return 'great-wall-juyongguan';
  if (/^(the )?yumen pass|^yumenguan$|jade gate|xiaofangpan/.test(n)) return 'great-wall-yumenguan';
  if (/^han (dynasty )?great wall/.test(n)) return 'great-wall-han';
  if (/\bmutianyu\b/.test(n)) return 'great-wall-mutianyu';
  if (/\bjinshanling\b/.test(n)) return 'great-wall-jinshanling';
  if (/\bsimatai\b/.test(n)) return 'great-wall-simatai';
  if (/\bgubeikou great wall\b/.test(n)) return 'great-wall-gubeikou';
  if (/huangya (pass|guan)|\bhuangyaguan\b/.test(n)) return 'great-wall-huangyaguan';
  // The Great Wall's Badaling section, and the whole Forbidden City
  // (lib/landmarkMesh.ts, lib/forbiddenCity.ts). Not the other
  // "great walls" (Gorgan, Hadrian's) — only China's, by name.
  if (/^(the )?great wall of china\b|\bbadaling\b/.test(n)) return 'great-wall';
  if (/^(the )?forbidden city$|hall of supreme harmony/.test(n)) return 'forbidden-city';
  if (/statue of liberty/.test(n)) return 'liberty';
  // Paris landmarks — the tower is matched EXACTLY (an "Eiffel Tower
  // restaurant" replica must stay 3D-less), and the Louvre is matched before
  // the generic palace bucket claims "Louvre Palace" for the castle model.
  if (/^(the )?(eiffel tower|tour eiffel)$/.test(n)) return 'eiffel';
  if (/arc de triomphe(?! du carrousel)/.test(n)) return 'arc-triomphe';
  if (/palais du louvre|louvre palace|louvre museum|mus[eé]e du louvre|^(the )?louvre$/.test(n)) return 'louvre';
  // Word-boundaried so bridges/parks aren't dragged in: "Forth Bridge" no longer
  // matches "fort", "Brimstone Hill Fortress National Park" no longer matches
  // "fort". Real castles/forts/palaces get the dedicated castle model.
  // Forts that are not castles get their own forms (castles.ts), and those
  // with no honest model get none, BEFORE the castle bucket: a fortlet is too
  // small for the fort plan; Gorgan's forts are Sasanian, not Roman.
  if (/\bfortlet\b|great wall of gorgan/.test(n)) return null;
  if (/\bhill ?fort\b|^(maiden|barbury|maesbury|ch[uû]n) castle$/.test(n.trim())) return 'hillfort';
  if (/\broman (auxiliary )?fort\b|\bauxiliary fort\b|^saalburg\b|^rough castle$|^unnamed fort\b|^castra of\b/.test(n.trim())) return 'roman-fort';
  // Palaces are not castles (audit finding 7.1): a palace has no keep and no
  // curtain, so "palace"/"palais" no longer call the castle up.
  if (/\b(castle|castel|fort|citadel|alc[aá]zar|ch[aâ]teau|kremlin)\b|alhambra/.test(n))
    return 'castle';
  if (/cathedral|basilica|minster|abbey|church|notre-dame|sagrada|duomo/.test(n)) return 'cathedral';
  if (/parthenon|acropolis|greek temple|temple of (zeus|apollo|artemis|athena|poseidon|hera)/.test(n))
    return 'greek-temple';
  // South & South-East Asian temples — a spired candi/shikhara, not a stone pile.
  if (/prambanan|preah vihear|konark|khajuraho|brihadeeswara|kailasa|virupaksha|candi /.test(n))
    return 'temple-tower';
  // NO generic "temple" bucket: a plain "Temple of X" (Egyptian rock-cut,
  // Roman, unknown) rendered as random standing stones misleads more than it
  // helps — the Captain caught the Temple of Ellesyia wearing exactly that. It
  // shows the real photo instead. (Genuinely megalithic sites reach 'megalith'
  // through their curated id map, not this name rule.)
  // Anything we can't honestly represent gets NO 3D button — a university
  // rendered as a ziggurat helps nobody.
  return null;
}

export function resolveMonumentModel(site: AncientSite): string | null {
  if (site.model) return site.model;
  if (MODEL_BY_ID[site.id]) return MODEL_BY_ID[site.id];
  if (site.category === 'settlement') return 'settlement';
  // A precursor HYPOTHESIS is a claim, not a building. Handing every one the
  // impact crater put a dark crater "donut" on Yonaguni's natural rock, on a
  // 1513 map in Istanbul, on a Bosnian hill. Only the ones with an honest
  // model of their own (Richat's rings, the Younger Dryas impact, and the
  // below-surface three in MODEL_BY_ID) get one; the rest — the maps — get
  // NO 3D button: prefer none to a wrong one.
  if (site.category === 'precursor-hypothesis') return null;
  // NO DEFAULT MODEL (Monument Model Audit, finding 7.1). The old fallback
  // stood seven generic stones on any curated site with no rule: the Kalambo
  // Falls wooden structure, the Nazca Lines, Bruniquel Cave's stalagmite
  // rings. Truly megalithic sites reach 'megalith' through MODEL_BY_ID.
  return null;
}

export function siteToPanel(site: AncientSite): PanelContent {
  return {
    feature: `site:${site.id}`,
    kicker: SITE_KICKER[site.category],
    title: site.name,
    date: site.builtYearLabel,
    evidence: evidenceForSite(site),
    summary: site.consensusSummary,
    sections: [
      { heading: 'Why it matters', body: site.significance },
      { heading: 'Key facts', bullets: site.keyFacts },
    ],
    links: site.links,
    alternative: site.alternative,
    fly: {
      lon: site.lon,
      lat: site.lat,
      altitude: site.category === 'precursor-hypothesis' ? 3_000_000 : 1_200_000,
    },
    // Sites with no honest model (a map, a natural hill) show the real
    // picture instead — fetched live, with its licence noted.
    ...(site.realImage ? { realImage: site.realImage } : {}),
    ...(() => {
      const model = resolveMonumentModel(site);
      return !model || isModelRejected(model)
        ? {}
        : { monument3d: { model, title: site.name, lat: site.lat, lon: site.lon, builtYear: site.builtYear } };
    })(),
  };
}

/** Format a signed year as a readable label, e.g. -323 -> "323 BCE". */
/** "44 BCE" / "1066 CE" — the one year label, shared with the search box. */
export function yearLabel(year: number): string {
  return year < 0 ? `${-year} BCE` : `${year} CE`;
}

/** An event's start year for a label: "c. 750 BCE" when it is approximate. */
export function startYearLabel(e: TimelineEvent): string {
  return `${approxBasis(e) ? 'c. ' : ''}${yearLabel(e.startYear)}`;
}

/** The camera altitude (m) used when flying to a battle on the globe. */
export const BATTLE_FLY_ALTITUDE = 350_000;

const BATTLE_KICKER: Record<NonNullable<Battle['kind']>, string> = {
  battle: 'Battle',
  siege: 'Siege',
  campaign: 'Campaign',
  war: 'War',
};

export function battleToPanel(battle: Battle): PanelContent {
  return {
    feature: `battle:${battle.id}`,
    kicker: BATTLE_KICKER[battle.kind ?? 'battle'],
    title: battle.name,
    date: battle.dateLabel,
    evidence: evidenceForBattle(battle),
    summary: battle.significance,
    commanders: battle.commanders,
    sideNames: [battle.belligerents.side1, battle.belligerents.side2],
    sections: [
      { heading: 'Who fought', body: `${battle.belligerents.side1}  vs  ${battle.belligerents.side2}` },
      { heading: 'Outcome', body: `${battle.victor} — ${battle.outcome}` },
      { heading: 'Casualties (estimated)', body: battle.casualties },
    ],
    links: battle.links,
    fly: { lon: battle.lon, lat: battle.lat, altitude: BATTLE_FLY_ALTITUDE },
    // Every battle opens a battlefield now — hand-crafted where we have one,
    // auto-generated otherwise (see lib/synthBattle.ts) — unless the Captain
    // has Rejected this battle's choreography in the Workshop.
    ...(isBattleRejected(battle.id) ? {} : { battleId: battle.id }),
  };
}

const EVENT_KICKER: Record<EventCategory, string> = {
  monument: 'Monument',
  city: 'City founding',
  battle: 'Battle',
  disaster: 'Disaster',
  invention: 'Invention',
  discovery: 'Discovery',
  person: 'Person',
  event: 'Event',
};

/** A readable name for a source link: "Wikipedia: Battle of Mohács", else the site. */
export function sourceLabel(url: string): string {
  try {
    const u = new URL(url);
    const wiki = u.hostname.endsWith('wikipedia.org') && u.pathname.match(/^\/wiki\/(.+)$/);
    if (wiki) return `Wikipedia: ${decodeURIComponent(wiki[1]).replace(/_/g, ' ')}`;
    return u.hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

/** Convert a bulk-imported Wikidata event into panel content. */
export function eventToPanel(e: TimelineEvent): PanelContent {
  // A Pleiades row's article comes from Wikidata's link to its Pleiades id
  // (wikiArticle); it reads exactly like a Wikipedia title here.
  const wikiTitle = e.wikiTitle ?? e.wikiArticle;
  // A Pleiades place's own page: its text and position are Pleiades', CC-BY 3.0.
  const pleiades = /^pl\d+$/.test(e.id) ? `https://pleiades.stoa.org/places/${e.id.slice(2)}` : null;
  const wiki = wikiTitle
    ? `https://en.wikipedia.org/wiki/${encodeURIComponent(wikiTitle.replace(/ /g, '_'))}`
    : pleiades ?? (e.wikidataId ? `https://www.wikidata.org/wiki/${e.wikidataId}` : undefined);
  const date =
    e.endYear !== undefined
      ? `${startYearLabel(e)} – ${approxBasis(e) ? 'c. ' : ''}${yearLabel(e.endYear)}`
      : startYearLabel(e);
  // Battles enriched from Wikidata get the full who-fought treatment.
  const sections: PanelSection[] = [];
  if (e.sides && e.sides.length > 0)
    sections.push({
      heading: 'Who fought',
      body: e.sides.length === 2 ? e.sides.join('  vs  ') : e.sides.join(' · '),
    });
  if (e.result) sections.push({ heading: 'Result', body: e.result });
  if (e.partOf) sections.push({ heading: 'Part of', body: e.partOf });
  if (e.deaths) sections.push({ heading: 'Deaths (recorded)', body: e.deaths.toLocaleString('en-GB') });
  // A figure the record does not establish the way it establishes a king with
  // a charter says so, right next to the date it is being given — the same
  // doctrine that flags the Atlantis hypothesis rather than burying it.
  // A catastrophe that had no single location — a pandemic, a famine — has been
  // pinned somewhere by choice. Say where, and why, rather than let the marker
  // imply the Black Death happened at a point in Sicily.
  if (e.placeNote) sections.push({ heading: 'Why it is shown here', body: e.placeNote });
  // A person's pin is their birthplace — say it in words, so nobody has to
  // guess the town from the map (Malcolm X was read as Atlanta, Oct 2026).
  if (e.born) sections.push({ heading: 'Born', body: e.born });
  // Wikidata gives only a region, so the pin is a guess: say so (Oct 2026).
  if (e.birthplaceApprox)
    sections.push({
      heading: 'Birthplace not exact',
      body: `Born somewhere in ${e.birthplaceApprox}. The exact town is not recorded, so the pin is in the middle of ${e.birthplaceApprox}.`,
    });
  if (e.died) sections.push({ heading: 'Died', body: e.died });
  // A gold marker has to be able to explain itself. The years matter as much as
  // the fact — "capital of Japan, 794 to 1869" is the whole story of Kyoto, and
  // an undated role says so rather than implying it held forever.
  const roles = (e as TimelineEvent & { capitalOf?: Array<{ of: string; from: number | null; to: number | null }> }).capitalOf;
  if (roles && roles.length > 0 && roles.some((r) => r.of)) {
    const span = (r: { from: number | null; to: number | null }) => {
      if (r.from === null && r.to === null) return 'dates not recorded';
      if (r.from === null) return `until ${yearLabel(r.to!)}`;
      if (r.to === null) return `from ${yearLabel(r.from)}`;
      return `${yearLabel(r.from)} – ${yearLabel(r.to)}`;
    };
    sections.push({
      heading: roles.length > 1 ? 'Capital of' : 'A capital',
      // What it is capital of NOW leads: Paris listed the Fourth Republic,
      // Vichy and two empires before "France · from 481".
      bullets: roles
        .filter((r) => r.of)
        .slice()
        .sort((a, b) => Number(a.to !== null) - Number(b.to !== null) || (b.from ?? -1e9) - (a.from ?? -1e9))
        .map((r) => `${r.of} · ${span(r)}`),
    });
  }
  if (e.attestation) {
    sections.push({
      heading: e.attestation === 'legendary' ? 'A figure of legend' : 'Traditionally dated',
      body:
        e.dateNote ??
        (e.attestation === 'legendary'
          ? 'Known from story rather than from records made at the time.'
          : 'Known from scripture and later tradition rather than from records made at the time.'),
    });
  } else if (dateNoteFor(e)) {
    // A date can be uncertain without the subject being legendary — Chicxulub
    // is dated by an iridium layer, not a chronicle. Say so on its own.
    // So can a place dated only by period or century (lib/approxDate.ts).
    sections.push({ heading: 'About the date', body: dateNoteFor(e)! });
  }
  return {
    feature: `event:${e.id}`,
    kicker: e.attestation === 'legendary' ? 'Legend' : EVENT_KICKER[e.category],
    title: e.name,
    date,
    // How sure the record is: no label until its notes have loaded (lib/evidence.ts).
    ...(() => {
      const evidence = evidenceForEvent(e);
      return evidence ? { evidence } : {};
    })(),
    // With a Wikipedia title we fetch the real summary + photo live on click;
    // otherwise fall back to a one-line note.
    ...(wikiTitle ? { wikiTitle } : { summary: `${EVENT_KICKER[e.category]} · ${date}.` }),
    // A hand-checked summary (famous battles) leads, and says where it is from.
    // So does a Pleiades place's own description: the Wikipedia article, when
    // there is one, still supplies the photo and the link.
    ...(e.summary ? { summary: e.summary, summaryChecked: true } : e.description ? { summary: e.description, summaryChecked: true } : {}),
    ...(e.sourceUrl ? { sourceUrl: e.sourceUrl } : {}),
    // The licence condition, as a small credit line rather than the panel's body.
    ...(pleiades ? { credit: { label: 'Pleiades gazetteer', url: pleiades, licence: 'CC-BY 3.0' } } : {}),
    ...(sections.length > 0 ? { sections } : {}),
    links: wiki ? [{ label: wikiTitle ? `Read about ${e.name} on Wikipedia` : pleiades ? `${e.name} on Pleiades` : 'View on Wikidata', url: wiki }] : [],
    fly: { lon: e.lon, lat: e.lat, altitude: 600_000 },
    event: e,
    ...(e.merged && e.merged.length ? { records: e.merged } : {}),
    // Skeleton-loaded events carry a grid cell — InfoPanel lazy-fetches the
    // rest (sides, deaths, war…) and rebuilds this content when it lands.
    ...(e.cell ? { hydrate: e } : {}),
    // Monuments we can plausibly reconstruct get a 3D button (stylised by name).
    // Also the generic 'event' bucket — a live-fetched building (e.g. the
    // Leaning Tower) lands there when Wikidata's type-map misses it, but its
    // name still maps to an archetype.
    ...((e.category === 'monument' || e.category === 'event') &&
    monumentModelForName(e.name) &&
    !isModelRejected(monumentModelForName(e.name))
      ? { monument3d: { model: monumentModelForName(e.name)!, title: e.name, lat: e.lat, lon: e.lon, builtYear: e.startYear } }
      : {}),
  };
}

/** Convert a prehistoric creature into panel content (live Wikipedia photo + text). */
/**
 * `ma` is the moment shown (millions of years ago): "Fly here" goes to where
 * the find site lay THEN, where the globe marker stands, not to the modern
 * spot on a planet whose continents have since moved. Defaults to the middle
 * of the animal's range, where a search pick sets the timeline.
 */
export function faunaToPanel(f: Fauna, ma: number = faunaMidMa(f)): PanelContent {
  const wiki = `https://en.wikipedia.org/wiki/${encodeURIComponent(f.wiki.replace(/ /g, '_'))}`;
  const [lon, lat] = trackPos(f, Math.min(f.fromMa, Math.max(f.toMa, ma)));
  return {
    feature: `fauna:${f.id}`,
    kicker: 'Prehistoric life',
    title: f.name,
    date: `${f.fromMa}–${f.toMa} million years ago · ${f.region}`,
    wikiTitle: f.wiki,
    summary: f.blurb,
    links: [{ label: `Read about ${f.name} on Wikipedia`, url: wiki }],
    fly: { lon, lat, altitude: 6_000_000 },
  };
}

function fmtCoord(lat: number, lon: number): string {
  return `${Math.abs(lat).toFixed(1)}°${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lon).toFixed(1)}°${lon >= 0 ? 'E' : 'W'}`;
}

/**
 * Territories drawn as Natural Earth draws them — the Captain's choice, 24 Sept
 * 2026 — whose status is contested. "(disputed)" in the name says so in one
 * word; this says what the dispute IS, without taking a side. Keyed by the
 * exact border name (scripts/add-missing-countries.mjs).
 */
export const DISPUTED_NOTES: Record<string, { from: number; note: string }> = {
  'Kosovo (disputed)': {
    from: 2008,
    note:
      "Kosovo declared independence from Serbia in 2008. About half of the UN's member states " +
      'recognise it; Serbia, and others including Russia, China and Spain, do not, and Serbia ' +
      'regards it as its own province. It is not a UN member.',
  },
  'Palestine (disputed)': {
    from: 1988,
    note:
      'The State of Palestine is recognised by most UN member states and has been a UN ' +
      'non-member observer state since 2012; Israel and several others do not recognise it. ' +
      'Its borders are not settled, and much of the West Bank and Gaza is under Israeli control ' +
      'or occupation.',
  },
  // Contested territories the historical border data names without "(disputed)".
  // `from`: the note is only true from then — Taiwan is on the map from 1500.
  'Turkish Cypriot-administered area': {
    from: 1974,
    note:
      'Northern Cyprus has been under Turkish Cypriot administration since the island was divided ' +
      'in 1974, and declared itself the Turkish Republic of Northern Cyprus in 1983. Only Turkey ' +
      'recognises it; the UN regards the area as part of the Republic of Cyprus.',
  },
  'Western Sahara': {
    from: 1975,
    note:
      'A former Spanish colony. Morocco has controlled and claimed most of it since 1975–76; the ' +
      'Polisario Front claims it as the Sahrawi Arab Democratic Republic and holds the east. The UN ' +
      'lists it as a non-self-governing territory whose status is unresolved.',
  },
  Taiwan: {
    from: 1949,
    note:
      "Governed by the Republic of China since 1949. The People's Republic of China claims it; " +
      'few states formally recognise Taiwan as a country, though many keep unofficial ties. It is ' +
      'not a UN member.',
  },
};

/**
 * Assemble an on-the-fly "what's here, at this time" dossier purely from local
 * data — the ruling polity (from the borders layer) plus the most notable
 * events nearby in the same era, each clickable to dive in. No network calls.
 */
export function placeDossierPanel(
  lat: number,
  lon: number,
  year: number,
  polityName: string | undefined,
  nearby: TimelineEvent[],
  onOpenEvent: (e: TimelineEvent) => void,
): PanelContent {
  const when = yearLabel(year);
  // "(disputed)" belongs in the title; mid-sentence it reads "Kosovo (disputed)'s".
  const inText = polityName?.replace(/ \(disputed\)$/, '');
  const ruler = inText
    ? `Around ${when}, this spot lay within ${inText}.`
    : `No state is recorded for this spot on our map of ${when}.`;
  return {
    feature: `place:${lat},${lon}`,
    kicker: `On the map · ${when}`,
    title: polityName ?? 'This place',
    date: fmtCoord(lat, lon),
    ...(polityName ? { flag: { name: polityName, year } } : {}),
    ...(polityName && DISPUTED_NOTES[polityName] && year >= DISPUTED_NOTES[polityName].from
      ? { sections: [{ heading: 'Disputed territory', body: DISPUTED_NOTES[polityName].note }] }
      : {}),
    summary:
      nearby.length > 0
        ? `${ruler} ${inText ? `${inText}'s` : 'Nearby'} history nearest to then:`
        : polityName
          ? `${ruler} We haven't imported ${inText}'s own events yet.`
          : ruler,
    related: nearby.map((e) => ({
      label: e.name,
      sublabel: `${EVENT_KICKER[e.category]}${e.id.startsWith('live-') ? ' · fetched live' : ''} · ${startYearLabel(e)}`,
      onClick: () => onOpenEvent(e),
    })),
    fly: { lon, lat, altitude: 1_500_000 },
  };
}
