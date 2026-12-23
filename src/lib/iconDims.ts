/**
 * iconDims.ts — the true-metre figures behind four world icons (Dec 2026):
 * the Parthenon, Angkor Wat, the Taj Mahal and Petra's Al-Khazneh.
 *
 * One place for the numbers, so the builders (src/components/parthenon.ts,
 * angkorWat.ts, tajMahal.ts, khazneh.ts), the globe's fit table
 * (lib/monumentFit.ts), the notes and the tests can never disagree.
 *
 * SOURCES
 *  - Published sizes: the English Wikipedia articles 'Parthenon', 'Angkor
 *    Wat', 'Taj Mahal' and 'Al-Khazneh', read 23 Dec 2026.
 *  - Bearings and plan positions: OpenStreetMap building outlines (ODbL), read
 *    from the Overture Maps copy, release 2026-12-16.0. The way and relation
 *    numbers are beside each figure.
 * "Judged" marks a size no source gave: it is proportioned by eye.
 *
 * `extentM` is each model's widest plan dimension at every stage: what the
 * export measures as its footprint, so it stands on the globe at scale 1.
 * `facingDeg` follows monumentFit: 180 − the bearing of the model's front (+Z).
 */

/** Metres → model units (as ARCH_U and the Seven Wonders). */
export const ICON_U = 0.1;

/** The Parthenon. Local +X is the EAST front, +Z the south flank. */
export const PARTHENON = {
  lat: 37.9715, lon: 23.72662, // centre of OSM way 910010406
  /** Its long axis points to bearing 77.1° (OSM way 910010406), not due east. */
  axisBearing: 77.1,
  stylX: 69.5, stylZ: 30.9, // the stylobate
  steps: 3, stepH: 0.55, tread: 0.7, // three steps; their size is judged
  colsX: 17, colsZ: 8, // octastyle, 8 × 17
  colH: 10.43, colR: 0.95, // column 10.4 m high, about 1.9 m thick at the foot
  /** Column axes, from the corner: the corner bay is contracted. */
  axial: 4.296, corner: 3.69,
  orderH: 13.72, // column + entablature (Wikipedia's 'height')
  pedimentH: 3.45, // the pediments' greatest height
  metopesX: 32, metopesZ: 14, // 92 in all
  extentM: 73.7, // the lowest step
  facingDeg: 12.9, // 90 − 77.1: turns the long axis onto its bearing
} as const;

/** Angkor Wat, the temple proper. Local +Z is WEST (its front), +X south. */
export const ANGKOR = {
  lat: 13.41246, lon: 103.86684, // centre of the outer gallery (OSM relation 1535019)
  outerEW: 215, outerNS: 187, // the third (outer) gallery
  secondEW: 115, secondNS: 100,
  bakanM: 60, // the inner gallery, square
  /** The enclosures are set back to the EAST of the outer gallery's centre. */
  secondSetBack: 7, bakanSetBack: 8.3, // OSM relations 12094941, 1648455
  topM: 65, bakanFloorM: 22, // the central tower rises 43 m, to 65 m
  extentM: 281.5, // the east gopura to the cruciform terrace's west steps
  facingDeg: 270,
} as const;

/** The Taj Mahal with its mosque and guest house. Local +Z is SOUTH. */
export const TAJ = {
  lat: 27.17501, lon: 78.04209, // centre of OSM way 375257537
  plinthM: 95.5, plinthH: 6,
  tombM: 57.3, chamfer: 8, // the chamfer's cut is judged
  roofH: 22.4, // above the plinth: what the published heights leave (73 in all)
  pishtaqTopM: 33, // read as a height above the ground
  drumH: 12, domeH: 23, finialH: 9.6,
  topM: 73,
  minaretTopM: 47, // "more than 40 m" tall on the plinth: 41 m, judged
  /** The mosque (west) and its twin, the jawab (east): OSM ways 376367510, 376367511. */
  flankX: 139, flankLenM: 55.6, flankDepthM: 23,
  extentM: 301.8, // the back of the mosque to the back of the jawab
  facingDeg: 0,
} as const;

/** Al-Khazneh, "the Treasury", at Petra. Local +Z is its front. */
export const KHAZNEH = {
  lat: 30.32208, lon: 35.45155, // the front of OSM way 488848937
  widthM: 25.3, heightM: 39.1,
  /** Faces ENE down the open court, at right angles to the outline's long side. */
  frontBearing: 69,
  extentM: 46, // with the cut cliff round it (judged)
  facingDeg: 111,
} as const;

/** A point `x` m along the Khazneh's front (local +X) and `z` m out from it
 * (local +Z), as [lat, lon]. */
const khaznehAt = (x: number, z: number): [number, number] => {
  const b = (KHAZNEH.frontBearing * Math.PI) / 180;
  const east = z * Math.sin(b) - x * Math.cos(b), north = z * Math.cos(b) + x * Math.sin(b);
  return [KHAZNEH.lat + north / 111_320, KHAZNEH.lon + east / (111_320 * Math.cos((KHAZNEH.lat * Math.PI) / 180))];
};
/** The open court before the front, on the canyon's floor: its ground is the
 * model's. (The terrain's own grid is too coarse for a 60 m cliff: at the front
 * itself it reads halfway up, about 45 m too high.) */
export const KHAZNEH_COURT = khaznehAt(0, 22);
/** The smeared slope to cut away: the court's inner end and the vestibule. */
export const KHAZNEH_CLIP: Array<[number, number]> = ([
  [-22.8, 21], [22.8, 21], [22.8, -1], [7.7, -1], [7.7, -6.6], [-7.7, -6.6], [-7.7, -1], [-22.8, -1],
] as const).map(([x, z]) => khaznehAt(x, z));
