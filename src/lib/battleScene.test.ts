import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  MAX_BATTLE_TERRAIN_BYTES, validateBattleScene, validateBattleTerrain,
  type BattleScene, type BattleTerrainGrid,
} from './battleScene.ts';

const path = (name: string) => new URL(`../../public/data/${name}`, import.meta.url);
const fixture: BattleScene = JSON.parse(readFileSync(path('battle-scenes/hastings-1066.json'), 'utf8'));
const gridBytes = readFileSync(path(`battle-scenes/${fixture.terrain.file}`));
const grid: BattleTerrainGrid = JSON.parse(gridBytes.toString());
const catalogue = JSON.parse(readFileSync(path('battles.json'), 'utf8')) as { battles: { id: string }[] };
const ids = new Set(catalogue.battles.map(battle => battle.id));
const sizes = new Map([[fixture.terrain.file, gridBytes.byteLength]]);

describe('battle scene records', () => {
  it('validates Hastings without turning missing evidence into historical claims', () => {
    expect(validateBattleScene(fixture, ids, sizes)).toEqual([]);
    expect(fixture.stages).toHaveLength(6);
    for (const stage of fixture.stages) {
      expect(stage.localTime.value).toBeNull();
      expect(stage.weather.value).toBeNull();
      expect(stage.sun.value).toBeNull();
      expect(stage.groups.every(group => group.strength.value === null)).toBe(true);
      expect(stage.groups.reduce((count, group) => count + group.representatives.value.count, 0)).toBe(1196);
    }
  });

  it('rejects a missing label and a stage claim without either source or note', () => {
    const scene = structuredClone(fixture);
    Reflect.deleteProperty(scene.stages[0].groups[0].position, 'evidence');
    Reflect.deleteProperty(scene.stages[0].summary, 'sourceUrl');
    Reflect.deleteProperty(scene.stages[0].summary, 'note');
    expect(validateBattleScene(scene, ids, sizes)).toEqual(expect.arrayContaining([
      expect.stringContaining('stages[0].groups[0].position.evidence'),
      expect.stringContaining('stages[0].summary: expected a source URL or editorial note'),
    ]));
  });

  it('accepts optional kit formations and stage arrows, and rejects malformed ones', () => {
    const scene = structuredClone(fixture);
    scene.stages[0].groups[0].formation = {
      value: { shape: 'line', facing: 'south', frontageMetres: 120 }, evidence: 'schematic', note: 'Drawing choice.',
    };
    scene.stages[0].arrows = [{ side: 'norman', from: { eastMetres: 0, southMetres: 60 }, to: { eastMetres: 0, southMetres: 0 } }];
    expect(validateBattleScene(scene, ids, sizes)).toEqual([]);
    scene.stages[0].groups[0].formation!.value = { shape: 'line', facing: 'up' as 'north', frontageMetres: -1 };
    scene.stages[0].arrows = [{ side: 'Norman side', from: { eastMetres: 0, southMetres: 60 } } as never];
    expect(validateBattleScene(scene, ids, sizes)).toEqual(expect.arrayContaining([
      expect.stringContaining('stages[0].groups[0].formation.value: invalid value'),
      expect.stringContaining('stages[0].arrows[0]: expected a side key and from/to metres'),
    ]));
  });

  it('rejects an unknown catalogue ID and duplicate stage IDs', () => {
    const scene = structuredClone(fixture);
    scene.battleId = 'misspelt-hastings';
    scene.stages[1].stageId = scene.stages[0].stageId;
    expect(validateBattleScene(scene, ids, sizes)).toEqual(expect.arrayContaining([
      expect.stringContaining('battleId'),
      expect.stringContaining('stages[1].stageId'),
    ]));
  });

  it('rejects invalid dates, reversed ranges and stages out of order across calendars', () => {
    const scene = structuredClone(fixture);
    scene.stages[0].date.value = { calendar: 'julian', precision: 'day', start: '1066-10-14' };
    scene.stages[1].date.value = { calendar: 'gregorian', precision: 'day', start: '1066-10-19' };
    scene.stages[2].date.value = { calendar: 'julian', precision: 'day', start: '1066-02-29' };
    scene.stages[3].date.value = { calendar: 'julian', precision: 'month', start: '1066-11', end: '1066-10' };
    expect(validateBattleScene(scene, ids, sizes)).toEqual(expect.arrayContaining([
      expect.stringContaining('stages[1].date: stages are out of chronological order'),
      expect.stringContaining('stages[2].date: invalid date or date range'),
      expect.stringContaining('stages[3].date: invalid date or date range'),
    ]));
  });

  it('requires a local terrain asset within budget and a licence', () => {
    const scene = structuredClone(fixture);
    scene.terrain.licence = '';
    expect(validateBattleScene(scene, ids, new Map([[fixture.terrain.file, MAX_BATTLE_TERRAIN_BYTES + 1]])))
      .toEqual(expect.arrayContaining([expect.stringContaining('licence'), expect.stringContaining('exceeds 200000 bytes')]));
    expect(validateBattleScene(fixture, ids, new Map())).toContain('terrain.file: asset is missing or empty');
  });

  it('preserves the approved modern crop, layout and elevation samples', () => {
    expect(validateBattleTerrain(grid)).toEqual([]);
    expect(grid.east - grid.west).toBe(800);
    expect(grid.north - grid.south).toBe(800);
    expect((grid.east + grid.west) / 2).toBe(574850);
    expect((grid.north + grid.south) / 2).toBe(115700);
    expect(grid.spacingMetres).toBe(20);
    expect(grid.heightsDm).toHaveLength(1681);
    expect(grid.heightsDm[0]).toBe(845);
    expect(validateBattleTerrain({ ...grid, heightsDm: [] })).not.toEqual([]);
  });
});
