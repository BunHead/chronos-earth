/**
 * Hadrian's Wall's dated stages, by stage-table suffix (components/hadriansWall.ts
 * builds each one). Kept in its own tiny module so the globe (lib/globeModels.ts,
 * lib/gwDrape.ts) and the fit table can name them without pulling the model and
 * its survey into the main bundle.
 *
 * Only '' and '-ruin' are files on disk (public/models): the fleet budget in
 * modelFiles.test.ts had two pieces left. On the globe every stage is built in
 * the browser on the globe's own terrain (lib/gwDrape.ts), like the Great Wall
 * sections; the stock files are the fallback when the terrain cannot be sampled.
 */
export type HwKind =
  | 'build'      // c. 122: being built — turrets and milecastles first, the curtain in stretches
  | 'wall'       // c. 128 on, and again from c. 162: the Wall finished and manned
  | 'antonine'   // c. 142–c. 162: the frontier moved north; turrets robbed of stone
  | 'late'       // c. 200: the turrets here demolished; new buildings in Milecastle 35
  | 'abandoned'  // after c. 410: no garrison; roofs gone, the Wall still tall
  | 'medieval'   // c. 1400: stone taken; longhouses in Milecastle 35; Sewingshields tower
  | 'farm'       // c. 1820: the farmhouse of Roman stone; the Wall a low bank
  | 'today';     // consolidated remains, the trees at Milecastle 34

/** Stage-table suffix → what stands. */
export const HW_STAGES: Array<[string, HwKind]> = [
  ['-b20', 'build'],
  ['', 'wall'],
  ['-b40', 'antonine'],
  ['-b55', 'late'],
  ['-b70', 'abandoned'],
  ['-b85', 'medieval'],
  ['-b90', 'farm'],
  ['-ruin', 'today'],
];

export function hwKindForSuffix(suffix: string): HwKind {
  return (HW_STAGES.find(([s]) => s === suffix) ?? ['', 'wall'])[1];
}

/** The stock file on disk ('' or '-ruin') standing in for a stage when the globe cannot drape. */
export function hwStockSuffix(suffix: string): '' | '-ruin' {
  const k = hwKindForSuffix(suffix);
  return k === 'medieval' || k === 'farm' || k === 'today' ? '-ruin' : '';
}

/** Which kind stands for a build fraction (the '-bNN' stage nearest it), or the ruin. */
export function hwStageKind(buildFrac?: number, ruined = false): HwKind {
  if (ruined) return 'today';
  if (buildFrac == null || buildFrac >= 0.999) return 'wall';
  let best: HwKind = 'wall', d = Infinity;
  for (const [s, k] of HW_STAGES) {
    if (!s.startsWith('-b')) continue;
    const f = +s.slice(2) / 100;
    if (Math.abs(f - buildFrac) < d) { d = Math.abs(f - buildFrac); best = k; }
  }
  return best;
}

/** The model's fit width (m): its ground square (2 × HW_DATA.half; a test keeps them equal). */
export const HW_FIT_WIDTH_M = 2200;
