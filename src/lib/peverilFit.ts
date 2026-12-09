/**
 * Peveril Castle's fit width: the side of its ground block, in metres (the
 * terrain grid in data/peverilGround.ts spans 56 steps of 3 m). It is the same in
 * every stage. Shared by the model (components/peverilCastle.ts), the fit table
 * (monumentFit.ts) and the tests, so they cannot drift apart. Kept in its own
 * tiny module so the fit table does not pull in the model or its ground data.
 */
export const PEVERIL_FIT_WIDTH_M = 168;
