import { describe, expect, test } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
// @ts-expect-error The generator is a plain Node module.
import * as generator from '../../scripts/generate-life-trails.mjs';
import trailIndex from '../../public/data/life-trails-index.json';
import catalog from '../data/trails.json';
import report from '../../scripts/data/life-trails-report.json';
import { generatedPattern, parseTrailIndex, trailStyle } from './generatedTrails';
import { searchPeople } from './TrailPicker';
import { fold } from './SearchBox';
import { vehicles } from './globeTrail';
import type { Stop } from './LifeTrail';

const root = process.cwd();
const generatedPeople = parseTrailIndex(trailIndex);
// The 35 trails approved in the trial, which later waves must never drop.
const trialIds = ['q868', 'q9372', 'q8589', 'q8018', 'q42063', 'q8011', 'q37594', 'q43347', 'q9294', 'q1067', 'q5592', 'q8597',
  'q5676', 'q254', 'q8605', 'q214910', 'q37970', 'q6512', 'q215562', 'q5582', 'q7241', 'q1001', 'q8573', 'q905',
  'q7251', 'q8023', 'q892', 'q7071', 'q17892', 'q270632', 'q8581', 'q132805', 'q80871', 'q155845', 'q41178'];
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
    expect(generator.classify(birth, [{ ...at(500), evidence: 'Theory' }]).status).toBe('insufficient');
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

  test('waits before trusting a recent report of a death', () => {
    const { person, client } = fixture();
    const input = { id: 'q1', name: 'Test Person', startYear: 1940 };
    const now = new Date().getUTCFullYear();
    person.claims.P569 = [time(1940)];
    person.claims.P570 = [time(now)];
    expect(generator.buildTrail(input, person, null, [], client).status).toBe('skipped');
    person.claims.P570 = [time(now - 2)];
    expect(generator.buildTrail(input, person, null, [], client).status).toBe('created');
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

  test.each([
    ['a relative’s journey', 'Benjamin Franklin', 1706, 1790,
      'William Franklin passed the bar in London. When finally released in 1778, he moved to [[New York City]].', []],
    ['the person’s own journey later in a paragraph', 'Jimmy Carter', 1924, 2024,
      'President Carter wrote a book. He visited [[Cuba]] in 2002.', [['Cuba', 2002]]],
    ['a year from a later clause', 'Joseph Stalin', 1878, 1953,
      'In June, Stalin escaped to [[Saint Petersburg]], but was arrested again in March 1910.', [['Saint Petersburg', null]]],
    ['two journeys in one sentence', 'James Joyce', 1882, 1941,
      'After the war, Joyce briefly returned to [[Trieste]] and in 1920 moved to [[Paris]].', [['Trieste', null]]],
    ['an unlinked place followed by another journey', 'James Joyce', 1882, 1941,
      'After the war, Joyce briefly returned to Trieste and in 1920 moved to Paris.', [['Trieste', null]]],
    ['a year that names an event', 'Mikhail Bakunin', 1814, 1876,
      'Bakunin lived in [[Dresden]] and was influenced by the 1848 revolutions.', [['Dresden', null]]],
  ])('reads %s correctly', (_, name, birth, death, text, expected) => {
    expect(generator.extractWikipedia(text, { name }, birth, death).map((x: any) => [x.title, x.year])).toEqual(expected);
  });

  test('significant events and exhibitions are not treated as visits', () => {
    const { person, client } = fixture();
    const input = { id: 'q1', name: 'Test Person', startYear: 1800, endYear: 1870 };
    client.entities.set('Q5', { id: 'Q5', labels: { en: { value: 'Great Fire' } }, claims: { P276: [q('Q4')], P585: [time(1850)] } });
    client.entities.set('Q6', { id: 'Q6', labels: { en: { value: 'City Museum' } }, descriptions: { en: { value: 'museum in Oxford' } },
      claims: { P625: [claim({ latitude: 51.75, longitude: -1.25 })] } });
    person.claims.P793 = [q('Q5')];
    person.claims.P1344 = [q('Q5')];
    person.claims.P937 = [q('Q6')];
    const places = () => {
      const trail = generator.buildTrail(input, person, null, [], client);
      return [...trail.stops, ...trail.additionalPlaces].map((s: Stop) => s.place);
    };
    expect(places()).toEqual(['London', 'Paris']);
    // A location recorded for this person's own part in the event does count.
    person.claims.P793 = [{ ...q('Q5'), qualifiers: { P276: [q('Q4').mainsnak], P585: [time(1850).mainsnak] } }];
    expect(places()).toEqual(['London', 'Oxford', 'Paris']);
  });

  test('large areas count as broad, whatever they are called', () => {
    const area = (value: string, km2: number) => ({ descriptions: { en: { value } },
      claims: { P2046: [claim({ amount: '+' + km2, unit: 'http://www.wikidata.org/entity/Q712226' })] } });
    expect(generator.isBroad(area('island in the North Atlantic', 209331))).toBe(true);
    expect(generator.isBroad(area('island in the Aegean Sea', 30))).toBe(false);
    expect(generator.isBroad(area('capital of China', 16410))).toBe(false);
    expect(generator.isBroad({ descriptions: { en: { value: 'U.S. state' } } })).toBe(true);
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

test('the separately loaded list matches the trail files and the report', () => {
  const ids = generatedPeople.map(p => p.id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids).toHaveLength(trailIndex.people.length);
  const files = fs.readdirSync(path.join(root, 'public/data/life-trails')).map(f => f.replace(/\.json$/, ''));
  expect([...ids].sort()).toEqual(files.sort());
  expect(report.counts.created).toBe(ids.length);
  expect(report.counts.error).toBe(0);
  expect(ids.length).toBeGreaterThanOrEqual(250);
  expect(trialIds).toHaveLength(35);
  for (const id of trialIds) expect(ids).toContain(id);
  expect(Object.keys(catalog)).toHaveLength(40);
  const file = path.join(root, 'public/data/life-trails-index.json');
  expect(generator.trailIndexText(generator.readTrailIndex(file))).toBe(fs.readFileSync(file, 'utf8'));
});

test('the list and the generated trails stay out of the bundle', () => {
  for (const file of ['generatedTrails.ts', 'LifeTrail.tsx', 'TrailPicker.tsx', '../App.tsx']) {
    const source = fs.readFileSync(path.join(root, 'src/components', file), 'utf8');
    expect(source).not.toMatch(/(?:import|from)\s*\(?['"][^'"]*life-trails/);
  }
});

test('a damaged list is refused rather than shown', () => {
  expect(() => parseTrailIndex(null)).toThrow();
  expect(() => parseTrailIndex({ people: [] })).toThrow();
  expect(() => parseTrailIndex({ people: [['q1', 'No dates']] })).toThrow();
});

test('the picker search ignores accents and puts the closest names first', () => {
  const people = ['Hồ Chí Minh', 'Johann Sebastian Bach', 'Sebastian Cabot', 'Anna Bacharach', 'Offenbach']
    .map(name => ({ name, folded: fold(name) }));
  const names = (query: string) => searchPeople(people, query).map(p => p.name);
  expect(names('ho chi')).toEqual(['Hồ Chí Minh']);
  expect(names('sebastian')).toEqual(['Sebastian Cabot', 'Johann Sebastian Bach']);
  expect(names('bach johann')).toEqual(['Johann Sebastian Bach']);
  expect(names('bach')).toEqual(['Johann Sebastian Bach', 'Anna Bacharach', 'Offenbach']);
  expect(names('  ')).toHaveLength(5);
  expect(names('zzz')).toEqual([]);
  const many = Array.from({ length: 20000 }, (_, i) => ({ name: 'Person ' + i, folded: 'person ' + i }));
  expect(searchPeople(many, 'person 19999')).toHaveLength(1);
});

test('cached Wikidata records keep only what the generator reads', () => {
  const slim = generator.slimEntity({
    id: 'Q1', lastrevid: 2, labels: { en: { value: 'A' } }, sitelinks: { enwiki: { title: 'A', badges: [] } },
    claims: { P569: [time(1800)], P9999: [time(1900)] },
  });
  expect(Object.keys(slim.claims)).toEqual(['P569']);
  expect(generator.claims(slim, 'P569')).toHaveLength(1);
  expect(generator.slimEntity(slim)).toEqual(slim);
});

test('generated trails are separate, sourced, chronological and use the original red style', () => {
  const luminance = (hex: string) => {
    const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
    return .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2];
  };
  expect(trailStyle).toMatchObject({ color: '#961421', colorName: 'Red' });
  const contrast = (luminance('#ffffff') + .05) / (luminance(trailStyle.color) + .05);
  expect(contrast).toBeGreaterThanOrEqual(4.5);
  expect(generatedPattern(trailStyle).marker).toBe('crosses');
  const curatedNames = Object.values(catalog).map(p => p.name);
  for (const { id, ...person } of generatedPeople) {
    expect(Object.prototype.hasOwnProperty.call(catalog, id)).toBe(false);
    expect(curatedNames).not.toContain(person.name);
    expect(person.generatedStyle).toBe(trailStyle);
    expect(vehicles[person.vehicle]).toBeTruthy();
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
