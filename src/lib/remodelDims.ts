/**
 * remodelDims.ts — the true-metre figures behind the December 2026 remodels of
 * the Pont du Gard, the generic aqueduct, the Louvre, Tower Bridge (old model)
 * and the Tower of London (old model): ranks 12–15 of docs/remodel-queue.md.
 *
 * One place for the numbers, so the builders, the globe's fit table
 * (lib/monumentFit.ts), the notes (lib/iconNote.ts) and the tests agree.
 *
 * SOURCES
 *  - Published sizes: the English Wikipedia articles 'Pont du Gard' and 'Louvre
 *    Pyramid', read 24 Dec 2026. Tower Bridge's are widely published figures.
 *  - Plans and bearings: OpenStreetMap (ODbL), from the Overture Maps copy,
 *    release 2026-12-16.0, or the plans already in src/data.
 * "Judged" marks a size no source gave: it is proportioned by eye.
 *
 * `extentM` is each model's widest plan dimension, which the export measures as
 * its footprint, so it stands on the globe at scale 1. `facingDeg` follows
 * monumentFit: 180 − the bearing of the model's front (+Z).
 */

/** The Pont du Gard. Local +X runs SOUTH-EAST along it, +Z is the upstream face. */
export const PONT = {
  lat: 43.94726, lon: 4.53531, // middle of OSM way 143771287
  bearing: 131.5, // its long axis, from the same way
  heightM: 48.8,
  /** Row heights: judged (22 + 19.5 + 7.3), to meet the published 48.8 m in all. */
  lowH: 22, midH: 19.5, topH: 7.3,
  lowM: 142, midM: 242, topM: 275, // published lengths of the three rows
  lowArches: 6, midArches: 11, topArches: 35,
  /** Clear spans of the six lower arches: judged, the widest over the river. */
  spans: [15.5, 19.2, 21.5, 24.5, 21.5, 19.2],
  lowD: 6.4, midD: 4.5, topD: 3, // 6.4 m is the published greatest width; the rest judged
  /** The middle row reaches further north-west than south-east (OSM's outline). */
  midExtraNW: 3, midExtraSE: 2,
  roadD: 5.5, // Pitot's road bridge of 1743-47, on the downstream side (OSM way 708446365)
  extentM: 275,
  facingDeg: -41.5, // 90 − 131.5
} as const;

/** A generic two-tier Roman aqueduct bridge: every size is judged. */
export const AQUEDUCT = { extentM: 200, bays: 25, lowH: 17, topH: 9.5, depth: 3.2, facingDeg: 0 } as const;

/** The Louvre Palace on its OSM plan (relation 3262297). North-up, +X east. */
export const LOUVRE = {
  lat: 48.8606, lon: 2.3376, // the pin; the plan is laid out round it
  /** The palace's own axes are turned this far clockwise of the compass. */
  turnDeg: 20.9,
  pyramid: { u: -136, v: -2.6, side: 34, h: 21.6, divisions: 18 }, // OSM way 375076234; sizes published
  smallH: 5,
  extentM: 748.13, // the whole palace, corner to corner of its turned plan
  facingDeg: 0,
} as const;

/** Tower Bridge. Local +X runs along the road toward the NORTH bank. */
export const TBRIDGE = {
  bearing: 21.5, // the bridge's axis (src/data/tower-bridge-plan.json)
  towerX: 41.2, // half the distance between the towers' centres, from the same plan
  towerAlong: 10.4, towerAcross: 20, // the tower bodies, from the same plan
  deckY: 8.6, walkY: 42, topM: 65, // widely published heights above high water, rounded
  abutX: 127, endX: 147, // the shore towers and the ends of the approaches: judged
  bascule: 22, // degrees raised: the owner's review note asked for it partly open
  extentM: 294.4,
  facingDeg: 68.5, // 90 − 21.5
} as const;

/** The Tower of London on its OSM plan (src/data/tower-of-london-plan.json). */
export const TOWER_LONDON = {
  extentM: 282.7, // the Middle Tower's west side to Brass Mount's east
  facingDeg: 0, // authored north-up
} as const;
