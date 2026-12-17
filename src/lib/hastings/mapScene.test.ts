import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { BattleScene, BattleTerrainGrid } from '../battleScene';
import { hastingsHeight, hastingsView, reliefPixel } from './mapScene';

const record = JSON.parse(readFileSync('public/data/battle-scenes/hastings-1066.json', 'utf8')) as BattleScene;
const ground = JSON.parse(readFileSync('public/data/battle-scenes/hastings-1066-terrain.json', 'utf8')) as BattleTerrainGrid;

describe('Hastings on the globe', () => {
  it('keeps six stage positions and moves cavalry uphill, back downhill and uphill again', () => {
    const view = hastingsView(record);
    expect(view.phases).toHaveLength(6);
    expect(view.units).toHaveLength(6);
    const horseback = view.units.find((unit) => unit.id === 'norman-knight')!;
    expect(horseback.pos[2][1]).toBeLessThan(horseback.pos[1][1]);
    expect(horseback.pos[3][1]).toBeGreaterThan(horseback.pos[2][1]);
    expect(horseback.pos[4][1]).toBeLessThan(horseback.pos[3][1]);
    expect(view.phases[1].arrows?.length).toBeGreaterThan(0);
  });

  it('reads and interpolates the modern OS elevations around the grid origin', () => {
    const centre = 20 * 41 + 20;
    expect(hastingsHeight(ground, 0, 0)).toBe(ground.heightsDm[centre] / 10);
    expect(hastingsHeight(ground, 10, 0)).toBeCloseTo((ground.heightsDm[centre] + ground.heightsDm[centre + 1]) / 20);
    expect(hastingsHeight(ground, -400, -400)).toBe(ground.heightsDm[0] / 10);
    expect(hastingsHeight(ground, 400, 400)).toBe(ground.heightsDm[1680] / 10);
  });
});

it('distinguishes the surveyed ridge from the valley and shades opposing slopes', () => {
  const crest = hastingsHeight(ground, 0, 0);
  const valley = hastingsHeight(ground, 0, 360);
  expect(reliefPixel(crest, 0, 0, 0)[0] - reliefPixel(valley, 0, 0, 0)[0]).toBeGreaterThan(90);
  expect(reliefPixel(crest, .1, 0, 0)[1]).toBeGreaterThan(reliefPixel(crest, -.1, 0, 0)[1]);
});
