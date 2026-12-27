import { describe, expect, test } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
// @ts-expect-error The generator is a plain Node module.
import * as generator from '../../scripts/generate-life-trails.mjs';
import generated from '../data/generated-trails.json';
import catalog from '../data/trails.json';
import report from '../../scripts/data/life-trails-report.json';
import { generatedPeople, generatedPattern } from './generatedTrails';
import { vehicles } from './globeTrail';
import type { Stop } from './LifeTrail';

const root = process.cwd();
const claim = (value: unknown) => ({ rank: 'normal', mainsnak: { datavalue: { value } } });
const q = (id: string) => claim({ id });
const time = (year: number) => claim({ time: (year < 0 ? '-' : '+') + String(Math.abs(year)).padStart(4, '0') + '-00-00T00:00:00Z', precision: 9 });

function fixture() {
  const place = (id: string, name: string, latitude: number, longitude: number) => ({
    id, labels: { en: { value: name } }, descriptions: { en: { value: 'city' } },
    claims: { P625: [claim({ latitude, longitude })] },
  });
  const person: any = {
    id: 'Q1', lastrevid: 1, labels: { en: { value: 'Test Person' } },
    claims: { P31: [q('Q5')], P569: [time(1800)], P570: [time(1870)], P19: [q('Q2')], P20: [q('Q3')] },
  };
  const entities = new Map<string, any>([
    ['Q1', person],
    ['Q2', place('Q2', 'London', 51.507, -.128)],
    ['Q3', place('Q3', 'Paris', 48.857, 2.352)],
    ['Q4', place('Q4', 'Oxford', 51.752, -1.258)],
  ]);
  return { person, client: { entities } };
}

describe('Life Trail generation', () => {
  test('uses a strict 100-mile threshold', () => {
    const birth = { lat: 0, lon: 0 };
    const at = (km: number) => ({ lat: km / 6371.0088 * 180 / Math.PI, lon: 0 });
    expect(generator.classify(birth, [at(160.9)]).status).toBe('within');
    expect(generator.classify(birth, [at(161)]).status).toBe('travelled');
    expect(generator.classify(null, [at(500)]).status).toBe('insufficient');
    expect(generator.classify(birth, []).status).toBe('insufficient');
  });

  test('creates sourced trails and separates local, missing and living people', () => {
    const { person, client } = fixture();
    const input = { id: 'q1', name: 'Test Person', startYear: 1800, endYear: 1870 };
    const created = generator.buildTrail(input, person, null, [], client);
    expect(created.status).toBe('created');
    expect(created.stops.map((s: Stop) => s.place)).toEqual(['London', 'Paris']);
    for (const stop of created.stops) expect(stop.url).toMatch(/^https:\/\/www\.wikidata\.org\//);

    person.claims.P20 = [q('Q4')];
    expect(generator.buildTrail(input, person, null, [], client).status).toBe('within');
    delete person.claims.P19;
    expect(generator.buildTrail(input, person, null, [], client).status).toBe('insufficient');
    delete person.claims.P570;
    expect(generator.buildTrail(input, person, null, [], client).status).toBe('skipped');
  });

  test('extracts explicit Wikipedia journeys without assigning other people’s travels', () => {
    const text = [
      "In 1850, Emily Dickinson moved to [[Boston]].",
      "Despite seeing him only twice (he moved to [[San Francisco]] in 1862), she wrote letters.",
      "She never travelled to [[Paris]].",
      "In 1850, she possibly visited [[Rome]].",
      "She returned to [[Amherst]] a year after the fire in 1860.",
      "== Legacy ==",
      "In 1865, she visited [[London]].",
    ].join('\n');
    const found = generator.extractWikipedia(text, { name: 'Emily Dickinson', gender: 'female' }, 1830, 1886);
    expect(found.map((x: any) => x.title)).toEqual(['Boston', 'Rome', 'Amherst']);
    expect(found[0].year).toBe(1850);
    expect(found[1].uncertain).toBe(true);
    expect(found[2].year).toBe(null);
  });

  test('recognises cities separately from broad areas and preserves existing identities', () => {
    expect(generator.isBroad({ descriptions: { en: { value: 'capital and largest city of England and the United Kingdom' } } })).toBe(false);
    expect(generator.isBroad({ descriptions: { en: { value: 'country in South Asia' } } })).toBe(true);
    const exists = generator.existingMatcher(
      { 'cur-person': { name: 'Existing Person' } }, {},
      [{ id: 'cur-person', wikidataId: 'Q42', wikiTitle: 'Existing Person' }], { qid: {} });
    expect(exists({ id: 'q42', name: 'Another name', wikidataId: 'Q42' })).toBeTruthy();
    expect(exists({ id: 'q43', name: 'New Person', wikidataId: 'Q43' })).toBeFalsy();
  });
});

test('generated trial trails are separate, sourced, chronological and distinguishable', () => {
  expect(generatedPeople.length).toBe(Object.keys(generated).length);
  expect(report.counts.selected).toBe(50);
  expect(report.counts.created).toBe(generatedPeople.length);
  const colours = new Set<string>();
  const luminance = (hex: string) => {
    const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
    return .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2];
  };
  for (const [id, person] of Object.entries(generated)) {
    expect(Object.prototype.hasOwnProperty.call(catalog, id)).toBe(false);
    expect(Object.values(catalog).map(p => p.name)).not.toContain(person.name);
    expect(vehicles[person.vehicle]).toBeTruthy();
    expect(colours.has(person.color)).toBe(false);
    colours.add(person.color);
    const contrast = (luminance(person.color) + .05) / (luminance('#102239') + .05);
    expect(contrast).toBeGreaterThanOrEqual(4.5);
    expect(generatedPattern(person).marker).toBeTruthy();

    const data = JSON.parse(fs.readFileSync(path.join(root, 'public/data/life-trails', id + '.json'), 'utf8'));
    const stops: Stop[] = data.stops;
    expect(stops.length).toBeGreaterThanOrEqual(2);
    expect(stops[0].year).toBe(person.start);
    expect(stops[0].label).toMatch(/^Born /);
    expect(stops[stops.length - 1].year).toBe(person.end);
    expect(stops[stops.length - 1].label).toMatch(/^Died /);
    stops.forEach((stop, i) => {
      expect(Number.isInteger(stop.year)).toBe(true);
      expect(stop.year).toBeGreaterThanOrEqual(person.start);
      expect(stop.year).toBeLessThanOrEqual(person.end);
      if (i) {
        expect(stop.year).toBeGreaterThanOrEqual(stops[i - 1].year);
        if (!(stops.length === 2 && data.additionalPlaces.length > 0)) {
          expect([stop.lat, stop.lon]).not.toEqual([stops[i - 1].lat, stops[i - 1].lon]);
        }
      }
      if (stop.dateUnknown) {
        expect(stop.approximate).toBe(true);
        expect(stop.evidence).toBe('Theory');
      }
    });
    for (const stop of [...stops, ...data.additionalPlaces]) {
      expect(Number.isFinite(stop.lat) && Math.abs(stop.lat) <= 90).toBe(true);
      expect(Number.isFinite(stop.lon) && Math.abs(stop.lon) <= 180).toBe(true);
      expect(['Fact', 'Theory']).toContain(stop.evidence);
      expect(stop.source.length).toBeGreaterThan(0);
      expect(['www.wikidata.org', 'en.wikipedia.org']).toContain(new URL(stop.url).hostname);
      expect(stop.url).toMatch(/^https:/);
    }
    expect([...stops.slice(1), ...data.additionalPlaces].some(stop =>
      generator.distanceKm(stops[0], stop) > generator.THRESHOLD_KM)).toBe(true);
  }
});
