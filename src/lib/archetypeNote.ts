/**
 * archetypeNote.ts — the info panel's text for the remade archetypes (Dec
 * 2026, the Monument Model Audit's follow-up). A 3D model is non-text content
 * (WCAG 2.2, 1.1.1): its note says, in words, what the model shows, how sure
 * it is, and above all whether it is THIS monument or a generic stand-in for
 * its kind — which the audit found nothing told the visitor before.
 *
 * Shown in full-strength text (no opacity), as the Peveril and White House
 * notes are, so it keeps AA contrast in every skin.
 */
const GENERIC = 'A generic representation, not a model of this site:';

const NOTES: Record<string, string> = {
  pyramid:
    `${GENERIC} an Egyptian pyramid complex of the Fifth Dynasty kind — a cased true pyramid of Sahure's size and slope ` +
    '(78.75 m base, 47 m high, about 50°; Lehner 2008) in its enclosure, the mortuary temple on the east face and a small ' +
    'cult pyramid. Shown as built, in its white limestone casing; the temple and wall sizes are judged. Named pyramids ' +
    'of known size are scaled to their own base.',
  'pyramid-djoser':
    'The Step Pyramid of Djoser as built (Saqqara, c. 2640 BCE): six steps, 121 m east-west by 109 m north-south and ' +
    '62.5 m high (Verner 2001; Lehner 2008), in white limestone casing. The height of each step and its ledge are judged ' +
    '(only the totals are published). The enclosure wall and its courts are not shown.',
  'pyramid-bent':
    'The Bent Pyramid as built (Dahshur, c. 2600 BCE): a 189.43 m base rising at about 54° to the bend at 47 m, then at ' +
    'about 43° to 104.7 m (Verner 2001; Lehner 2008). Much of its white casing still survives. Its satellite pyramid is ' +
    'not shown.',
  'pyramid-red':
    'The Red Pyramid as built (Dahshur, c. 2590 BCE): a 220 m base, 105 m high, at an even 43°22′ (Lehner 2008), in its ' +
    'white limestone casing. Today the casing is gone and the reddish core stone that names it shows.',
  'pyramid-cestius':
    'The Pyramid of Cestius as built (Rome, c. 18-12 BCE): 29.6 m square and 37 m high (100 and 125 Roman feet), faced ' +
    'in white marble on a travertine footing. The Aurelian Walls that later took it in are not shown.',
  'pyramid-meroe':
    'A representative row, not a plan of the cemetery: the royal pyramids of Meroë are small and steep (about 70°, most ' +
    '6-30 m high), each with an offering chapel on its east side behind a small pylon. Their number, spacing and sizes ' +
    'here are judged.',
  castle:
    `${GENERIC} a 13th-century stone enclosure castle of the commonest English and French kind — a curtain wall with ` +
    'round corner towers, a twin-towered gatehouse with its drawbridge, a square great tower (keep), a hall range and a ' +
    'wet moat. Every size is typical of the class (about 120 m with the moat), judged, not this castle\'s survey.',
  hillfort:
    `${GENERIC} an Iron Age hill fort of the southern British kind — two ramparts, each with its ditch, round an oval ` +
    'of about 3.2 ha, a timber palisade on the inner crest, gates at the east and west ends, roundhouses and granaries ' +
    'inside. The ditches are drawn as dark bands at ground level, not dug. Sizes are typical, judged; a fort of known ' +
    'size is scaled to it.',
  'roman-fort':
    `${GENERIC} a Roman auxiliary fort on the "playing-card" plan — a stone wall with rounded corners and an earth ` +
    'rampart behind it, towers, four twin-portal gates, two ditches (drawn as dark bands), and inside the headquarters, ' +
    'the commander\'s house, two granaries and twelve barrack blocks. Sizes are typical of a cohort fort (about 1.4 ha), ' +
    'judged; a fort of known size is scaled to it.',
  amphitheatre:
    `${GENERIC} the commonest kind of Roman amphitheatre in the provinces — an earth bank revetted in stone, with ` +
    'timber seating, a stone arena wall, two main entrances on the long axis and boxes on the short axis (as at Caerleon ' +
    'or Silchester). About 82 × 70 m, the bank about 7 m high: typical of the class, judged. Shown as built.',
  'amphitheatre-masonry':
    'A two-storey stone amphitheatre after the Arena of Nîmes: 133 × 101 m, the arena 68 × 38 m, a 21 m facade of two ' +
    'storeys of 60 arches under an attic (Wikipedia, from the city of Nîmes). Other amphitheatres of this kind (Arles, ' +
    'Verona, Pula) are shown in Nîmes\'s form, at their own length where it is known. Shown as built.',
  'amphitheatre-great':
    'A three-storey stone amphitheatre after El Jem (Thysdrus): 148 × 122 m (Wikipedia), three arcaded storeys about ' +
    '36 m high. The arena\'s size and the number of bays are judged. Capua\'s amphitheatre is shown in this form, ' +
    'at its own length of 170 m. Shown as built.',
  'sacre-coeur':
    'The Basilica of the Sacré-Cœur (1875-1914), Montmartre: 85 m long and 35 m wide, the great ovoid dome 83 m high, ' +
    'four smaller domes, the three-arched portico facing south over Paris and the bell tower at the north end, all in ' +
    'white Château-Landon stone (Wikipedia). The drum, the small domes, the apse and the bell tower\'s stages are ' +
    'proportioned by eye from photographs.',
};

/**
 * Remodelled archetypes that get a note but NOT the remade models' own grounding
 * on the globe (isRemadeArchetype), which their placements were never set for.
 */
const REMODELLED: Record<string, string> = {
  mansion:
    `${GENERIC} an English country house in the Palladian style of the mid 1700s — a seven-bay main block with a rusticated ` +
    'basement, a flight of steps up to a four-column Ionic portico with a triangular pediment, low links, and a pavilion at ' +
    'each end. Every size is judged from the type, not taken from this house.',
  'greek-temple':
    'A Doric temple on the Parthenon\'s plan: 69.5 × 30.9 m on three steps, 8 columns across each front and 17 down each ' +
    'side, 10.4 m high, with an inner building whose doors stand deep behind a second row of columns. Any other temple shown ' +
    'with this model is a generic stand-in. The sculptures, colours and inner walls are judged. In its ruined form the roof ' +
    'is gone, one long side is broken, and only parts of the inner walls stand.',
  'artemis-temple':
    'A representation, not a survey: the great marble temple begun about 550 BCE, 115 × 46 m, with a double row of Ionic ' +
    'columns about 13 m high all round and carved figures round the feet of the front ones. Its full plan has never been ' +
    'recovered, so the number and spacing of the columns, the roof and the openings in the gable are judged. The later ' +
    'temple, rebuilt from 323 BCE, was larger; the same model stands for both. As a ruin: scattered footings, a pool, and ' +
    'the one column put back up at the site.',
};

/** The note for a model shown in the info panel, or null if it has none here. */
export function archetypeNote(monument: { model: string; title?: string } | null | undefined): string | null {
  if (!monument) return null;
  if (isRemadeArchetype(monument)) return NOTES[monument.model];
  return Object.prototype.hasOwnProperty.call(REMODELLED, monument.model) ? REMODELLED[monument.model] : null;
}

export function isRemadeArchetype(monument: { model: string; title?: string }): boolean {
  // The Giza pyramids' own pins carry their own note (InfoPanel), and on the
  // globe their curated true-metre models stand in place of the generic one.
  if (monument.model === 'pyramid' && /\bgiza\b|khufu|khafre|menkaure/i.test(monument.title ?? '')) return false;
  return Object.prototype.hasOwnProperty.call(NOTES, monument.model);
}

/** The models this note covers (for the tests). */
export const ARCHETYPE_NOTE_MODELS = Object.keys(NOTES);
