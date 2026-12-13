/**
 * Haddon Hall's fit width: the east-west side of its ground block, in metres
 * (the terrain grid in data/haddonGround.ts spans 55 steps of 3 m east to west
 * and 45 north to south). It is the same in every stage. Shared by the model
 * (components/haddonHall.ts), the fit table (monumentFit.ts) and the tests, so
 * they cannot drift apart. Kept in its own tiny module so the fit table does
 * not pull in the model or its data.
 */
export const HADDON_FIT_WIDTH_M = 165;
