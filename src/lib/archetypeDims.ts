/**
 * archetypeDims.ts — the true-metre figures behind the remade generic
 * archetypes (Dec 2026: the Monument Model Audit's top three — pyramid,
 * castle, amphitheatre — plus Sacré-Cœur, which the audit found routed to a
 * ziggurat).
 *
 * One place for the numbers, so the builders (src/components/pyramids.ts,
 * castles.ts, amphitheatres.ts, sacreCoeur.ts), the globe's fit table
 * (lib/monumentFit.ts) and the tests can never disagree. Every model is built
 * in metres about its centre (x = east, z = south, y = up) and scaled by
 * ARCH_U into model units, as the Seven Wonders are (pharos.ts U = 0.1).
 *
 * `extentM` is each model's widest plan dimension: what the export measures
 * as its footprint, so the fit's widthM for a site of the model's own size.
 */

/** Metres → model units, as the Seven Wonders use. */
export const ARCH_U = 0.1;

// ---------------------------------------------------------------- pyramids
// Sources: Verner, The Pyramids (2001), and Lehner, The Complete Pyramids
// (1997/2008), as given in the Wikipedia infoboxes read in December 2026
// ('Pyramid of Djoser', 'Bent Pyramid', 'Red Pyramid', 'Pyramid of Sahure',
// 'Pyramid of Senusret III', 'Pyramid of Cestius').

/** The Step Pyramid of Djoser: six steps, 121 m E-W by 109 m N-S, 62.5 m (Verner). */
export const DJOSER = { baseEW: 121, baseNS: 109, heightM: 62.5, steps: 6, extentM: 121 } as const;
/** The Bent Pyramid: 189.43 m base, 54°27′44″ to the bend at 47.04 m (123.58 m wide there), 43°22′ above, 104.71 m. */
export const BENT = { baseM: 189.43, bendY: 47.04, bendBaseM: 123.58, heightM: 104.71, extentM: 189.43 } as const;
/** The Red Pyramid: 220 m base, 43°22′, 105 m (Lehner). */
export const RED = { baseM: 220, heightM: 105, slopeDeg: 43 + 22 / 60, extentM: 220 } as const;
/** The Pyramid of Cestius: 100 Roman feet (29.6 m) square, 125 Roman feet (37 m) high, on a travertine footing. */
export const CESTIUS = { baseM: 29.6, heightM: 37, footM: 1.2, footH: 0.8, extentM: 29.6 + 2 * 1.2 } as const;
/**
 * The generic Egyptian pyramid complex: a cased true pyramid of the Fifth
 * Dynasty kind — Sahure's 78.75 m base, 47 m high, about 50° (Lehner) — in its
 * enclosure wall, with the mortuary temple against the east face and a small
 * cult pyramid in the south-east corner. The enclosure is ENCL × the base.
 */
export const PYRAMID_GENERIC = { baseM: 78.75, heightM: 47, encl: 1.5, extentM: 78.75 * 1.5 } as const;
/** Fit width for a named pyramid drawn with the generic complex: its base × the enclosure ratio. */
export const genericPyramidWidth = (baseM: number): number => +(baseM * PYRAMID_GENERIC.encl).toFixed(2);
/**
 * The Nubian pyramids at Meroë: a REPRESENTATIVE ROW, not a plan — small and
 * steep (about 70°, most 6-30 m high), each with a pylon-fronted offering
 * chapel on its east side. The row spans extentM.
 */
export const MEROE = { slopeDeg: 70, extentM: 150 } as const;

// ------------------------------------------------------------ amphitheatres
/**
 * The generic provincial amphitheatre: an earth bank revetted in stone, the
 * kind most of the Empire's ~400 amphitheatres were (Caerleon, Silchester,
 * Cirencester, Carnuntum). Arena and overall size (82 × 70 m with the
 * buttresses) are typical of the British
 * and Gallic examples, judged, not one site's survey; the bank stands 7 m.
 */
export const AMPH_EARTH = { outerA: 41, outerB: 34, arenaA: 28, arenaB: 21, bankH: 7, extentM: 82 } as const;
/** The Arena of Nîmes: 133 × 101 m, arena 68 × 38 m, a 21 m facade of two storeys of 60 arches (Wikipedia). */
export const AMPH_NIMES = { outerA: 66.5, outerB: 50.5, arenaA: 34, arenaB: 19, heightM: 21, bays: 60, storeys: 2, extentM: 133 } as const;
/** The amphitheatre of El Jem (Thysdrus): 148 × 122 m (Wikipedia); three arcaded storeys, about 36 m. */
export const AMPH_ELJEM = { outerA: 74, outerB: 61, arenaA: 32.5, arenaB: 19.5, heightM: 36, bays: 64, storeys: 3, extentM: 148 } as const;

// ------------------------------------------------------------------ castles
/**
 * The generic stone castle: a 13th-century enclosure castle of the commonest
 * English and French kind — a rectangular curtain with round corner towers,
 * D-shaped towers on the long sides, a twin-towered gatehouse, a square great
 * tower (keep) and a hall range — inside a wet moat. Sizes are typical
 * (curtain 64 × 52 m, walls 11 m, towers 12 m across and 17 m high, keep 20 m
 * square and 25 m high), judged from the class, not one castle's survey.
 */
export const CASTLE = { wardX: 64, wardZ: 52, wallH: 11, wallT: 2.6, towerR: 6, towerH: 17, keepW: 20, keepH: 25, moatW: 12, extentM: 120 } as const;
/**
 * The generic Iron Age hill fort: two ramparts with a ditch before each,
 * round an oval interior of about 3.2 ha (230 × 176 m), entrances at the east
 * and west ends, roundhouses inside. Typical of the southern British class
 * (Barbury, Maesbury), judged, not one fort's survey.
 */
export const HILLFORT = { innerA: 115, innerB: 88, rampartH: 4.5, extentM: 300 } as const;
/**
 * The generic Roman auxiliary fort: the "playing-card" plan — a rectangle
 * with rounded corners (100 × 140 m inside the wall, the long axis
 * north-south, about 1.4 ha, a cohort
 * fort), a stone wall with corner and interval towers, four twin-towered
 * gates, two ditches, and inside the headquarters (principia), the commander's
 * house, granaries and barracks. Typical of the class, not one fort's survey.
 */
export const ROMAN_FORT = { fortX: 100, fortZ: 140, wallH: 4.6, cornerR: 14, extentM: 166 } as const;

// ------------------------------------------------------------- Sacré-Cœur
/** Sacré-Cœur, Paris: 85 m long, 35 m wide, the great dome 83 m (Wikipedia); the bell tower at the north end. */
export const SACRE_COEUR = { lengthM: 85, widthM: 35, domeTopM: 83.33, extentM: 85 } as const;
