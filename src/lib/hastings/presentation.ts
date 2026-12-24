import type { BattleScene } from '../battleScene';

export const cameras = {
  general: 'Ridge overview',
  shield: 'English shield wall',
  knight: 'Norman knight',
  archers: 'Norman archers',
  follow: 'Cavalry approach',
  orbit: 'Free orbit',
} as const;

export type Camera = keyof typeof cameras;
export type Quality = 'full' | 'lite';
type Lane = 'english' | 'missile' | 'foot' | 'horse';
export type Offsets = Record<Lane, number>;
export type Lighting = { altitude: number; bearing: number; mist: number; clouds: number };
export type Layers = { arrows: boolean; dust: boolean };

const figures = [
  { id: 'english-housecarl', role: 'housecarl', lane: 'english' },
  { id: 'english-fyrd', role: 'fyrd', lane: 'english' },
  { id: 'norman-archer', role: 'archer', lane: 'missile' },
  { id: 'norman-crossbow', role: 'crossbow', lane: 'missile' },
  { id: 'norman-infantry', role: 'infantry', lane: 'foot' },
  { id: 'norman-knight', role: 'knight', lane: 'horse' },
] as const;

// v7’s editorial clock uses local mean time. Angles come from the v7 solar
// table for Battle, Sussex, 20 October 1066 proleptic Gregorian.
export const stages = [
  { id: 'hastings-1066-s01', name: 'The armies form up', part: 'Morning', time: '08:00', altitude: 11.9, bearing: 123, mist: .86, clouds: .26, caption: 'Formations assemble. Low mist in the valley.', frequency: 70 },
  { id: 'hastings-1066-s02', name: 'The opening volleys', part: 'Morning', time: '09:00', altitude: 19.1, bearing: 137, mist: .53, clouds: .4, caption: 'Arrow volleys arc uphill. The English shields hold.', frequency: 410 },
  { id: 'hastings-1066-s03', name: 'The uphill charge', part: 'Late morning', time: '10:30', altitude: 26.6, bearing: 159, mist: .18, clouds: .32, caption: 'Cavalry advances uphill. Dust rises behind the horses.', frequency: 64 },
  { id: 'hastings-1066-s04', name: 'Retreat and pursuit', part: 'Midday', time: '12:00', altitude: 28.6, bearing: 184, mist: .1, clouds: .64, caption: 'The cavalry wheels downhill. Whether the retreat was a feint is disputed.', frequency: 56 },
  { id: 'hastings-1066-s05', name: 'The attack is renewed', part: 'Afternoon', time: '14:30', altitude: 19.1, bearing: 223, mist: .25, clouds: .77, caption: 'A renewed charge and volleys head toward the ridge.', frequency: 90 },
  { id: 'hastings-1066-s06', name: 'The English line breaks', part: 'Late afternoon', time: '16:30', altitude: 3.6, bearing: 249, mist: .43, clouds: .58, caption: 'The English line withdraws. The Sun is low in the west.', frequency: 47 },
] as const;

export function formationsFor(record: BattleScene) {
  return figures.map(({ id, role, lane }) => {
    const group = record.stages[0].groups.find((item) => item.id === id);
    if (!group?.position.value) throw new Error(`Missing Hastings formation: ${id}`);
    const { count, columns, fileSpacingMetres, rankSpacingMetres } = group.representatives.value;
    return { id, role, lane, n: count, columns, x: group.position.value.eastMetres,
      z: group.position.value.southMetres, spread: fileSpacingMetres,
      rows: rankSpacingMetres, side: group.side };
  });
}

export type Formation = ReturnType<typeof formationsFor>[number];

export function stageOffsets(record: BattleScene, formations: Formation[]): Offsets[] {
  return stages.map(({ id }) => {
    const stage = record.stages.find((entry) => entry.stageId === id);
    if (!stage) throw new Error(`Missing Hastings stage: ${id}`);
    const offsets: Offsets = { english: 0, missile: 0, foot: 0, horse: 0 };
    for (const group of formations) {
      const position = stage.groups.find((item) => item.id === group.id)?.position.value;
      if (!position) throw new Error(`Missing Hastings stage position: ${group.id}`);
      offsets[group.lane] = position.southMetres - group.z;
    }
    return offsets;
  });
}

export function offsetsAt(poses: Offsets[], stage: number, progress: number): Offsets {
  const from = poses[Math.max(0, stage - 1)];
  const to = poses[stage];
  const fraction = stage < 2 ? 1 : progress * progress * (3 - 2 * progress);
  const mix = (lane: Lane) => from[lane] + (to[lane] - from[lane]) * fraction;
  return { english: mix('english'), missile: mix('missile'), foot: mix('foot'), horse: mix('horse') };
}

// Preserve each group's front corners and rear rank even on Lite. Keep the
// shield wall continuous and leave wider intervals between mounted files.
export function rankOffsets(group: Formation, lite: boolean): [number, number][] {
  const { columns, n, spread, rows, lane } = group;
  const files = Math.ceil(columns / (lane === 'english' ? (lite ? 2 : 1) : (lite ? 4 : 2)));
  const depth = Math.ceil(n / columns);
  const ranks = Math.min(depth, lite ? 2 : lane === 'missile' ? 2 : 3);
  return Array.from({ length: files * ranks }, (_, i) => [
    (i % files) * (columns - 1) * spread / Math.max(1, files - 1) / 8,
    Math.floor(i / files) * (depth - 1) * rows / Math.max(1, ranks - 1) / 8,
  ]);
}

export const stageHours = stages.map(({ time }) => {
  const [hour, minute] = time.split(':').map(Number);
  return hour + minute / 60;
});

/** Hold each scene until the next recorded start, including the day's ends.
 * Any directed battle can pass its own stage starts. */
export function stageAtHour(hour: number, hours: readonly number[] = stageHours): number {
  const next = hours.findIndex(start => start > hour);
  return next < 0 ? hours.length - 1 : Math.max(0, next - 1);
}
