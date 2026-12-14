import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { BattleScene } from '../battleScene';
import { formationsFor, offsetsAt, stageOffsets, stages } from './presentation';

const record: BattleScene = JSON.parse(readFileSync('public/data/battle-scenes/hastings-1066.json', 'utf8'));
const groups = formationsFor(record);
const offsets = stageOffsets(record, groups);

describe('Hastings presentation', () => {
  it('matches the scenes in the catalogue and stays within the figure limits', () => {
    expect(stages.map((stage) => stage.id)).toEqual(record.stages.map((stage) => stage.stageId));
    expect(groups.reduce((total, group) => total + group.n, 0)).toBeLessThanOrEqual(1200);
    let lite = 0;
    for (const group of groups) {
      for (let i = 0; i < group.n; i++) {
        if ((i + Math.floor(i / group.columns)) % 4 === 0) lite++;
      }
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
