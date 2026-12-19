/**
 * The shared Napoleonic troop set: smoothbore-flintlock armies of about
 * 1792–1830. Research input: docs/research/battles/era-troop-sets.md
 * ("Musket", the Napoleonic row) and the Waterloo dossier.
 *
 * A battle scene names each formation's `kind` from NAPOLEONIC_KINDS and its
 * side's dress from NAPOLEONIC_DRESS. The kit then decides the figure drawn
 * (foot, horse or gun), the headgear that tells armies apart at figure size,
 * and where the representative figures stand in each formation. Waterloo is
 * the first user; Ayacucho (1824) and other early-19th-century fields can
 * add a dress table and reuse everything else.
 *
 * Figure counts are a drawing budget, never troop strengths. Layouts are
 * schematic: they show the KIND of formation (line, column, square), not the
 * number or frontage of real battalions.
 */
import type { BattleUnit, Helmet } from '../types';

export const NAPOLEONIC_KINDS = [
  'line-infantry',
  'light-infantry',
  'rifle-infantry',
  'guard-infantry',
  'militia-infantry',
  'heavy-cavalry',
  'light-cavalry',
  'lancer-cavalry',
  'foot-artillery',
  'horse-artillery',
] as const;
export type NapoleonicKind = (typeof NAPOLEONIC_KINDS)[number];

export const NAPOLEONIC_FORMATIONS = [
  'line',
  'column',
  'square',
  'skirmish',
  'garrison',
  'battery',
  'cavalry-line',
  'cavalry-column',
] as const;
export type NapoleonicFormation = (typeof NAPOLEONIC_FORMATIONS)[number];

type Arm = 'foot' | 'horse' | 'guns';

interface KindSpec {
  /** Plain-English name for formation lists and screen readers. */
  label: string;
  arm: Arm;
  shape: NonNullable<BattleUnit['shape']>;
  /** Default headgear; a dress table may replace it. */
  helmet: Helmet;
  /** Formations this arm can take. */
  formations: readonly NapoleonicFormation[];
}

const FOOT = ['line', 'column', 'square', 'skirmish', 'garrison'] as const;
const HORSE = ['cavalry-line', 'cavalry-column'] as const;
const GUNS = ['battery'] as const;

export const NAPOLEONIC_KIT: Record<NapoleonicKind, KindSpec> = {
  'line-infantry': { label: 'Line infantry', arm: 'foot', shape: 'block', helmet: 'shako', formations: FOOT },
  'light-infantry': { label: 'Light infantry', arm: 'foot', shape: 'block', helmet: 'shako', formations: FOOT },
  'rifle-infantry': { label: 'Riflemen', arm: 'foot', shape: 'block', helmet: 'shako', formations: FOOT },
  'guard-infantry': { label: 'Guard infantry', arm: 'foot', shape: 'block', helmet: 'shako', formations: FOOT },
  'militia-infantry': { label: 'Militia (Landwehr) infantry', arm: 'foot', shape: 'block', helmet: 'shako', formations: FOOT },
  'heavy-cavalry': { label: 'Heavy cavalry', arm: 'horse', shape: 'cavalry', helmet: 'casque', formations: HORSE },
  'light-cavalry': { label: 'Light cavalry', arm: 'horse', shape: 'cavalry', helmet: 'shako', formations: HORSE },
  'lancer-cavalry': { label: 'Lancers', arm: 'horse', shape: 'cavalry', helmet: 'czapka', formations: HORSE },
  'foot-artillery': { label: 'Foot artillery', arm: 'guns', shape: 'gun', helmet: 'none', formations: GUNS },
  'horse-artillery': { label: 'Horse artillery', arm: 'guns', shape: 'gun', helmet: 'none', formations: GUNS },
};

/**
 * Regional dress over the shared kit: only headgear that differs from the
 * kit default and reads at figure size. Kept deliberately short; colours are
 * legend colours, not uniform colours.
 *
 * - French: Imperial Guard grenadiers and chasseurs in bearskins.
 * - British and allied: the Foot Guards wore the shako on campaign, so the
 *   kit default stands; heavy cavalry in crested helmets.
 * - Prussian: Landwehr in the peaked cloth cap.
 */
export const NAPOLEONIC_DRESS = {
  french: { 'guard-infantry': 'bearskin' },
  british: {},
  prussian: { 'militia-infantry': 'cap' },
} as const satisfies Record<string, Partial<Record<NapoleonicKind, Helmet>>>;
export type NapoleonicDress = keyof typeof NAPOLEONIC_DRESS;

export function isNapoleonicKind(kind: string): kind is NapoleonicKind {
  return (NAPOLEONIC_KINDS as readonly string[]).includes(kind);
}

export function isNapoleonicFormation(value: unknown): value is NapoleonicFormation {
  return typeof value === 'string' && (NAPOLEONIC_FORMATIONS as readonly string[]).includes(value);
}

/** The figure a formation of this kind is drawn with, in this army's dress. */
export function napoleonicFigure(kind: NapoleonicKind, dress: NapoleonicDress) {
  const spec = NAPOLEONIC_KIT[kind];
  const table: Partial<Record<NapoleonicKind, Helmet>> = NAPOLEONIC_DRESS[dress];
  return { shape: spec.shape, helmet: table[kind] ?? spec.helmet, arm: spec.arm, label: spec.label };
}

/** Which way the formation's front faces; its ranks stand behind it. */
export type Facing = 'north' | 'south' | 'east' | 'west';

export interface LayoutOptions {
  /** Width of the front in metres (squares and garrisons: the block's side). */
  frontage: number;
  facing: Facing;
}

/** Deterministic jitter in [-0.5, 0.5), so a scene is identical on every visit. */
function jitter(i: number, salt: number): number {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x) - 0.5;
}

/** Spread `n` points evenly across `width`, centred on zero. */
function spread(n: number, width: number): number[] {
  if (n <= 1) return [0];
  return Array.from({ length: n }, (_, i) => -width / 2 + (i * width) / (n - 1));
}

/**
 * Where `count` representative figures stand, as [east, south] metres from
 * the formation's centre. The front faces `facing`; ranks fall in behind.
 */
export function formationLayout(
  formation: NapoleonicFormation,
  count: number,
  { frontage, facing }: LayoutOptions,
): [number, number][] {
  const n = Math.max(1, Math.round(count));
  // Built facing north (front at negative south), then turned.
  let points: [number, number][];
  switch (formation) {
    case 'line':
    case 'cavalry-line': {
      // Two ranks: the British line; French lines were three deep, which
      // reads the same at this scale.
      const ranks = n >= 4 ? 2 : 1;
      const files = Math.ceil(n / ranks);
      const depth = formation === 'line' ? 6 : 14;
      const xs = spread(files, frontage);
      points = Array.from({ length: n }, (_, i) => [xs[i % files], Math.floor(i / files) * depth]);
      break;
    }
    case 'column':
    case 'cavalry-column': {
      // Deeper than wide: a column of companies or squadrons.
      const files = Math.max(2, Math.round(Math.sqrt(n / 2.2)));
      const step = formation === 'column' ? 5 : 12;
      const xs = spread(files, Math.min(frontage, files * step * 1.6));
      points = Array.from({ length: n }, (_, i) => [xs[i % files], Math.floor(i / files) * step]);
      break;
    }
    case 'square': {
      // Several hollow squares in a chequerboard across the frontage. Each
      // face is lined with figures; the middle stays empty.
      const perSquare = 12;
      const squares = Math.max(1, Math.round(n / perSquare));
      const across = Math.ceil(squares / 2);
      const side = Math.min(40, Math.max(18, frontage / (across * 3)));
      const columns = spread(across, Math.max(0, frontage - side));
      points = [];
      for (let i = 0; i < n; i++) {
        const sq = i % squares;
        const k = Math.floor(i / squares);
        const own = Math.ceil((n - sq) / squares);
        const t = (k / own) * 4;
        const face = Math.floor(t);
        const f = t - face;
        const half = side / 2;
        const edge: [number, number] =
          face === 0 ? [-half + f * side, -half]
            : face === 1 ? [half, -half + f * side]
              : face === 2 ? [half - f * side, half]
                : [-half, half - f * side];
        const row = sq < across ? 0 : 1;
        const col = sq < across ? sq : sq - across;
        // The second row sits behind the gaps of the first: a chequerboard.
        const x = (columns[col] ?? 0) + (row ? (columns.length > 1 ? (columns[1] - columns[0]) / 2 : side * 1.5) : 0);
        points.push([x + edge[0], row * side * 2.4 + edge[1]]);
      }
      break;
    }
    case 'skirmish': {
      // Open order: a loose chain in pairs, with irregular spacing.
      const xs = spread(n, frontage);
      points = xs.map((x, i) => [x + jitter(i, 1) * 8, (i % 2) * 7 + jitter(i, 2) * 10]);
      break;
    }
    case 'garrison': {
      // Defenders lining the walls of a farm compound.
      const side = frontage;
      points = Array.from({ length: n }, (_, i) => {
        const t = (i / n) * 4;
        const face = Math.floor(t);
        const f = t - face;
        const half = side / 2;
        return face === 0 ? [-half + f * side, -half]
          : face === 1 ? [half, -half + f * side]
            : face === 2 ? [half - f * side, half]
              : [-half, half - f * side];
      });
      break;
    }
    case 'battery': {
      // One line of guns at wide intervals, with a second line of limbers.
      const front = Math.ceil(n * 0.75);
      const xs = spread(front, frontage);
      const back = spread(n - front, frontage);
      points = Array.from({ length: n }, (_, i) => (i < front ? [xs[i], 0] : [back[i - front], 22]));
      break;
    }
  }
  // Centre on the formation's position, then turn to the facing.
  const cx = points.reduce((s, p) => s + p[0], 0) / points.length;
  const cy = points.reduce((s, p) => s + p[1], 0) / points.length;
  return points.map(([x, y]) => {
    const dx = x - cx;
    const dy = y - cy;
    switch (facing) {
      case 'north': return [dx, dy];
      case 'south': return [-dx, -dy];
      case 'west': return [dy, -dx];
      case 'east': return [-dy, dx];
    }
  });
}

/** Lite draws fewer figures but never drops a formation below a readable few. */
export function liteCount(count: number): number {
  return Math.max(4, Math.ceil(count * 0.28));
}
