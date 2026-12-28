import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { BattleScene } from '../battleScene';
import { formationsFor, rankOffsets, offsetsAt, stageOffsets, stageAtHour, stageHours, stages } from './presentation';

const record: BattleScene = JSON.parse(readFileSync('public/data/battle-scenes/hastings-1066.json', 'utf8'));
const groups = formationsFor(record);
const offsets = stageOffsets(record, groups);

describe('Hastings presentation', () => {
  it('holds the scene until the next start in either direction', () => {
    expect(stageHours).toEqual([8, 9, 10.5, 12, 14.5, 16.5]);
    expect([0, 9, 10.49, 10.5, 23, 14.5, 8].map(hour => stageAtHour(hour))).toEqual([0, 1, 1, 2, 5, 4, 0]);
    expect([0, 13.5, 23].map(hour => stageAtHour(hour, [11.5, 13.5, 16]))).toEqual([0, 1, 2]);
  });

  it('matches the scenes in the catalogue and stays within the figure limits', () => {
    expect(stages.map((stage) => stage.id)).toEqual(record.stages.map((stage) => stage.stageId));
    expect(groups.reduce((total, group) => total + group.n, 0)).toBeLessThanOrEqual(1200);
    let lite = 0;
    for (const group of groups) {
      const full = rankOffsets(group, false);
      const sparse = rankOffsets(group, true);
      expect(sparse.length).toBeLessThan(full.length);
      expect(Math.hypot(...sparse[0])).toBe(0);
      expect(sparse.at(-1)?.[0]).toBeCloseTo(full.at(-1)![0]);
      expect(sparse.at(-1)?.[1]).toBeCloseTo(full.at(-1)![1]);
      lite += sparse.length;
    }
    expect(lite).toBeLessThanOrEqual(300);
  });

  it('moves the forces from their previous position to each stage’s position', () => {
    expect(offsetsAt(offsets, 2, 0)).toEqual(offsets[1]);
    expect(offsetsAt(offsets, 2, 1)).toEqual(offsets[2]);
    expect(offsetsAt(offsets, 3, .5).horse).toBeGreaterThan(offsets[2].horse);
    expect(offsetsAt(offsets, 3, .5).horse).toBeLessThan(offsets[3].horse);
    expect(offsetsAt(offsets, 5, 1).english).toBe(-12);
  });
});
