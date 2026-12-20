import { readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as Astronomy from 'astronomy-engine';
import type { BattleScene, BattleTerrainGrid } from '../battleScene';
import { validateBattleScene, validateBattleTerrain } from '../battleScene';
import { degreesToLocal, fieldHeight, localToDegrees } from '../battleField';
import { isNapoleonicFormation, isNapoleonicKind } from '../troops/napoleonic';
import {
  RIDGE_CREST,
  WATERLOO_CENTRE,
  WATERLOO_FIELD_M,
  WATERLOO_LANDMARKS,
  waterlooLayouts,
  waterlooStages,
  waterlooView,
} from './scene';

const dir = 'public/data/battle-scenes/';
const record = JSON.parse(readFileSync(`${dir}waterloo-1815.json`, 'utf8')) as BattleScene;
const terrain = JSON.parse(readFileSync(`${dir}waterloo-1815-terrain.json`, 'utf8')) as BattleTerrainGrid;
const catalogue = JSON.parse(readFileSync('public/data/battles.json', 'utf8')) as { battles: { id: string; lat: number; lon: number; year: number }[] };
const group = (stage: number, id: string) => record.stages[stage].groups.find((g) => g.id === id)!;
const at = (stage: number, id: string) => group(stage, id).position.value!;
const landmark = (id: string) => WATERLOO_LANDMARKS.find((entry) => entry.id === id)!;

describe('Waterloo scene record', () => {
  it('validates against the scene schema and the battle catalogue', () => {
    const ids = new Set(catalogue.battles.map((battle) => battle.id));
    const sizes = new Map([['waterloo-1815-terrain.json', statSync(`${dir}waterloo-1815-terrain.json`).size]]);
    expect(validateBattleScene(record, ids, sizes)).toEqual([]);
    expect(validateBattleTerrain(terrain)).toEqual([]);
    expect(record.battleId).toBe('waterloo');
  });

  it('plays the five requested stages in order, on 18 June 1815', () => {
    const stages = waterlooStages(record);
    expect(stages.map((stage) => stage.time)).toEqual(['11:30', '13:30', '16:00', '18:15', '19:30']);
    expect(stages.map((stage) => stage.name)).toEqual([
      'The attack on Hougoumont',
      "d'Erlon's attack",
      "Ney's cavalry charges",
      'La Haye Sainte falls',
      'The Guard is repulsed; the Prussians break through',
    ]);
    for (const stage of record.stages) {
      expect(stage.date.value).toEqual({ calendar: 'gregorian', precision: 'day', start: '1815-06-18' });
    }
  });

  it('labels each clock time honestly: sourced with a link, or a reconstruction', () => {
    const stages = record.stages;
    // Wellington's dispatch says about 10:00; the disagreement is on screen.
    expect(stages[0].localTime.note).toMatch(/ten o'clock|10:00/);
    // No source in hand gives a clock time for the fall of La Haye Sainte.
    expect(stages[3].localTime.evidence).toBe('hypothetical');
    for (const index of [0, 1, 2, 4]) {
      expect(stages[index].localTime.evidence).toBe('sourced');
      expect(stages[index].localTime.sourceUrl).toMatch(/^https:\/\//);
    }
  });

  it('records Sun positions that match the stage time as local mean time', () => {
    const observer = new Astronomy.Observer(WATERLOO_CENTRE.lat, WATERLOO_CENTRE.lon, 120);
    for (const stage of record.stages) {
      const [hour, minute] = stage.localTime.value!.split(':').map(Number);
      const utc = Date.UTC(1815, 5, 18) + (hour + minute / 60 - WATERLOO_CENTRE.lon / 15) * 3_600_000;
      const time = Astronomy.MakeTime(new Date(utc));
      const sky = Astronomy.Equator(Astronomy.Body.Sun, time, observer, true, true);
      const local = Astronomy.Horizon(time, observer, sky.ra, sky.dec, 'normal');
      expect(stage.sun.value!.azimuthDeg).toBeCloseTo(local.azimuth, 0);
      expect(stage.sun.value!.altitudeDeg).toBeCloseTo(local.altitude, 0);
      expect(stage.sun.evidence).toBe('hypothetical');
    }
    // The Guard attacks in low evening light, before sunset.
    expect(record.stages[4].sun.value!.altitudeDeg).toBeGreaterThan(0);
    expect(record.stages[4].sun.value!.altitudeDeg).toBeLessThan(10);
  });

  it('draws every formation with the shared Napoleonic kit', () => {
    for (const stage of record.stages) {
      for (const g of stage.groups) {
        expect(isNapoleonicKind(g.kind), g.kind).toBe(true);
        expect(isNapoleonicFormation(g.formation?.value.shape), `${g.id} ${g.formation?.value.shape}`).toBe(true);
      }
    }
  });
});

describe('Waterloo landmarks', () => {
  it('includes Hougoumont, La Haye Sainte, Papelotte and the Mont-Saint-Jean ridge', () => {
    for (const id of ['hougoumont', 'la-haye-sainte', 'papelotte', 'mont-saint-jean-ridge']) {
      expect(landmark(id).drawn).toBe(true);
      expect(landmark(id).evidence).toBe('sourced');
    }
  });

  it('puts the farms at their Wikidata coordinates, inside the terrain', () => {
    const wikidata: Record<string, [number, number]> = {
      hougoumont: [50.670555555, 4.394166666],
      'la-haye-sainte': [50.678057, 4.411853],
      papelotte: [50.6802, 4.43382],
      'la-belle-alliance': [50.668333333, 4.413611111],
      plancenoit: [50.6603, 4.4292],
    };
    for (const [id, [lat, lon]] of Object.entries(wikidata)) {
      const back = localToDegrees(WATERLOO_CENTRE, landmark(id).east, landmark(id).south);
      // Rounded to the metre: within about a metre of the source point.
      expect(Math.abs(back.lat - lat) * 111_000).toBeLessThan(1.5);
      expect(Math.abs(back.lon - lon) * 70_000).toBeLessThan(1.5);
      expect(Math.abs(landmark(id).east)).toBeLessThan(terrain.east);
      expect(Math.abs(landmark(id).south)).toBeLessThan(terrain.north);
    }
    // The map's centre is within the catalogue pin's field.
    const pin = catalogue.battles.find((battle) => battle.id === 'waterloo')!;
    const offset = degreesToLocal(WATERLOO_CENTRE, pin.lat, pin.lon);
    expect(Math.hypot(offset.east, offset.south)).toBeLessThan(600);
  });

  it('keeps the Lion’s Mound out of the 1815 ground', () => {
    const mound = landmark('lions-mound');
    expect(mound.drawn).toBe(false);
    const top = fieldHeight(terrain, mound.east, mound.south);
    const ring = [0, 1, 2, 3, 4, 5, 6, 7].map((k) =>
      fieldHeight(terrain, mound.east + 220 * Math.cos(k * Math.PI / 4), mound.south + 220 * Math.sin(k * Math.PI / 4)));
    // The 41 m mound would stand far above its surroundings; filled, it does not.
    expect(top - Math.max(...ring)).toBeLessThan(4);
  });

  it('has the allied ridge and the French ridge standing above the valley between them', () => {
    const valley = fieldHeight(terrain, -150, 150);
    const crest = Math.max(...RIDGE_CREST.slice(2, 5).map(([e, s]) => fieldHeight(terrain, e, s)));
    expect(crest - valley).toBeGreaterThan(5);
    const belleAlliance = landmark('la-belle-alliance');
    expect(fieldHeight(terrain, belleAlliance.east, belleAlliance.south) - valley).toBeGreaterThan(5);
  });
});

describe('Waterloo choreography', () => {
  it('garrisons the three farms at their buildings', () => {
    expect(at(0, 'allied-hougoumont')).toEqual({ eastMetres: landmark('hougoumont').east, southMetres: landmark('hougoumont').south });
    expect(at(0, 'allied-la-haye-sainte')).toEqual({ eastMetres: landmark('la-haye-sainte').east, southMetres: landmark('la-haye-sainte').south });
    expect(at(0, 'allied-papelotte')).toEqual({ eastMetres: landmark('papelotte').east, southMetres: landmark('papelotte').south });
  });

  it('follows the sources stage by stage', () => {
    // 11:30: Reille attacks Hougoumont from the south.
    expect(record.stages[0].arrows!.some((a) => a.side === 'french' && Math.abs(a.to.eastMetres - landmark('hougoumont').east) < 100)).toBe(true);
    // 13:30: d'Erlon advances north up the slope, then is thrown back by 16:00.
    expect(at(1, 'french-derlon').southMetres).toBeLessThan(at(0, 'french-derlon').southMetres - 600);
    expect(at(2, 'french-derlon').southMetres).toBeGreaterThan(at(1, 'french-derlon').southMetres + 600);
    // 16:00: the cavalry rides onto the plateau and the allied infantry forms squares.
    expect(at(2, 'french-cavalry').southMetres).toBeLessThan(-200);
    expect(group(2, 'allied-right').formation!.value.shape).toBe('square');
    expect(group(2, 'allied-centre').formation!.value.shape).toBe('square');
    // 18:15: the KGL leaves La Haye Sainte and the French take it.
    expect(at(3, 'allied-la-haye-sainte').southMetres).toBeLessThan(landmark('la-haye-sainte').south - 200);
    expect(Math.hypot(at(3, 'french-derlon').eastMetres - landmark('la-haye-sainte').east,
      at(3, 'french-derlon').southMetres - landmark('la-haye-sainte').south)).toBeLessThan(300);
    // 19:30: the Guard climbs the slope west of La Haye Sainte.
    expect(at(4, 'french-imperial-guard').southMetres).toBeLessThan(at(3, 'french-imperial-guard').southMetres - 1000);
    expect(at(4, 'french-imperial-guard').eastMetres).toBeLessThan(landmark('la-haye-sainte').east);
  });

  it('brings the Prussians on only when they arrived', () => {
    const view = waterlooView(record);
    const unit = (id: string) => view.units.find((u) => u.id === id)!;
    expect(unit('prussian-iv-corps').present).toEqual([false, false, true, true, true]);
    expect(unit('prussian-i-corps').present).toEqual([false, false, false, false, true]);
    // Bülow fights for Plancenoit by 18:15; Zieten joins at Papelotte by 19:30.
    expect(Math.hypot(at(3, 'prussian-iv-corps').eastMetres - landmark('plancenoit').east,
      at(3, 'prussian-iv-corps').southMetres - landmark('plancenoit').south)).toBeLessThan(400);
    expect(Math.hypot(at(4, 'prussian-i-corps').eastMetres - landmark('papelotte').east,
      at(4, 'prussian-i-corps').southMetres - landmark('papelotte').south)).toBeLessThan(400);
    // Absent forces wait where they will enter.
    expect(unit('prussian-iv-corps').pos[0]).toEqual(unit('prussian-iv-corps').pos[2]);
  });

  it('builds one battle view for the globe, the HUD and the 2D map', () => {
    const view = waterlooView(record);
    expect(view.phases).toHaveLength(5);
    expect(view.phases[0].name).toBe('11:30 · The attack on Hougoumont');
    expect(view.units.every((u) => u.pos.length === 5)).toBe(true);
    expect(view.units.find((u) => u.id === 'french-imperial-guard')!.helmet).toBe('bearskin');
    expect(view.units.find((u) => u.id === 'french-grand-battery')!.shape).toBe('gun');
    expect(view.units.find((u) => u.id === 'allied-heavy-cavalry')!.shape).toBe('cavalry');
    expect(view.terrain!.filter((t) => t.type === 'town').map((t) => t.label)).toEqual(
      expect.arrayContaining(['Hougoumont', 'La Haye Sainte', 'Papelotte']));
    expect(view.terrain!.some((t) => t.type === 'ridge' && t.label === 'Mont-Saint-Jean ridge')).toBe(true);
    expect(view.phases.every((phase) => (phase.arrows ?? []).length > 0)).toBe(true);
    // Grid units stay inside the shared 2D map's viewBox.
    for (const u of view.units) for (const [x, y] of u.pos) {
      expect(x).toBeGreaterThan(-11);
      expect(x).toBeLessThan(111);
      expect(y).toBeGreaterThan(-26);
      expect(y).toBeLessThan(96);
    }
  });

  it('stays within the figure budgets, with the same men in every stage', () => {
    for (const lite of [false, true]) {
      const layouts = waterlooLayouts(record, lite);
      let total = 0;
      for (const stages of layouts.values()) {
        expect(new Set(stages.map((stage) => stage.length)).size).toBe(1);
        total += stages[0].length;
      }
      expect(total).toBeLessThanOrEqual(lite ? 300 : 1200);
    }
    // Layouts are a pure function of the record: scrubbing lands on the same field.
    expect(waterlooLayouts(record, false)).toEqual(waterlooLayouts(record, false));
    expect(WATERLOO_FIELD_M).toBe(terrain.east - terrain.west);
  });
});
