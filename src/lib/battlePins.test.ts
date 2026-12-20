import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BATTLE_LABEL_MAX_M, STAGED_PIN_HIDE_M, battlePinRange, battlePinShown } from './battlePins';
import { BATTLE_FLY_ALTITUDE } from './panel';
import { presetView } from './battleDirector';
import type { BattleScene } from './battleScene';

const waterloo = { year: 1815 };
const record = JSON.parse(readFileSync('public/data/battle-scenes/waterloo-1815.json', 'utf8')) as BattleScene;

describe('battle pins', () => {
  it('show Waterloo from 1815 to 1818 on the timeline, scrubbing either way', () => {
    const shown = [1814, 1815, 1816, 1818, 1819].map((year) => battlePinShown(waterloo, year, true));
    expect(shown).toEqual([false, true, true, true, false]);
    // Backward through the same years gives the same answers.
    expect([1819, 1818, 1816, 1815, 1814].map((year) => battlePinShown(waterloo, year, true)))
      .toEqual([false, true, true, true, false]);
    expect(battlePinShown(waterloo, 1815, false)).toBe(false);
  });

  it('are findable from a continent-wide view down to the battle panel’s view', () => {
    expect(BATTLE_LABEL_MAX_M).toBeGreaterThanOrEqual(5_000_000);
    expect(BATTLE_LABEL_MAX_M).toBeGreaterThan(BATTLE_FLY_ALTITUDE);
    expect(battlePinRange('waterloo')).toEqual([0, Number.MAX_VALUE]);
  });

  it('step aside inside a staged reconstruction, and only there', () => {
    const [near] = battlePinRange('waterloo', 'waterloo');
    expect(near).toBe(STAGED_PIN_HIDE_M);
    expect(battlePinRange('hastings', 'waterloo')).toEqual([0, Number.MAX_VALUE]);
    // Hidden at every Waterloo camera preset, even on an ultra-wide screen
    // (focusField stands back by aspect / 1.65), and at the opening flight
    // (flyToMonument: 5 x 700 m, slant x 1.17); visible again from the panel's fly-to height.
    for (const preset of record.stages[0].cameraPresets) {
      expect(presetView(preset).range * (3.2 / 1.65)).toBeLessThan(STAGED_PIN_HIDE_M);
    }
    expect(700 * 5 * Math.hypot(0.9, 0.75)).toBeLessThan(STAGED_PIN_HIDE_M);
    expect(STAGED_PIN_HIDE_M).toBeLessThan(BATTLE_FLY_ALTITUDE);
  });
});
