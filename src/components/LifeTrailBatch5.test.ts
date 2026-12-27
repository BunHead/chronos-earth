import { expect, test } from 'vitest';
import { people } from './LifeTrail';
import { vehicles } from './globeTrail';
import catalogText from '../data/trails.json?raw';

// id, name, vehicle, birth, death, and landmark stops the trail must pass in this order
const batch = [
  ['q692', 'William Shakespeare', 'playhouse', 1564, 1616, ['Greenwich', 'Globe', 'Silver Street', 'Blackfriars Theatre']],
  ['q937', 'Albert Einstein', 'sailing-dinghy', 1879, 1955, ['Einsteinhaus', 'Dahlem', 'Tokyo', 'Institute for Advanced Study']],
  ['q4604', 'Confucius', 'ox-cart', -551, -479, ['Luoyang', 'Zhongdu', 'Wey', 'Chen', 'She,']],
  ['q935', 'Isaac Newton', 'apple', 1643, 1727, ['Grantham', 'Trinity', 'Woolsthorpe', 'Royal Mint', 'Kensington']],
  ['q535', 'Victor Hugo', 'quill', 1802, 1885, ['Madrid', 'Place des Vosges', 'St Helier', 'Saint Peter Port', 'Vianden']],
] as const;

test.each(batch)('%s: %s has a complete, cited life trail', (id, name, vehicle, birth, death, route) => {
  const matches = people.filter(p => p.name === name);
  expect(matches).toHaveLength(1);
  const [person] = matches;
  expect(person).toMatchObject({ id, vehicle, start: birth });
  expect(people.filter(p => vehicles[p.vehicle] === vehicles[vehicle])).toEqual([person]);
  const { stops } = person;
  expect(stops[0]).toMatchObject({ year: birth, label: expect.stringMatching(/^Born /) });
  expect(stops[stops.length - 1]).toMatchObject({ year: death, label: expect.stringMatching(/^Died /) });
  stops.forEach((stop, i) => {
    if (i) expect([stop.lat, stop.lon]).not.toEqual([stops[i - 1].lat, stops[i - 1].lon]);
    expect(stop.label).toMatch(/\.$/);
    // Free to read: public encyclopaedia or public-domain text, never a paywall.
    expect(['en.wikipedia.org', 'www.gutenberg.org']).toContain(new URL(stop.url).hostname);
  });
  let from = 0;
  for (const place of route) {
    const at = stops.findIndex((s, i) => i >= from && s.place.startsWith(place));
    expect(at, place).toBeGreaterThanOrEqual(from);
    from = at + 1;
  }
});

// JSON silently keeps only the last of two equal keys, so check the text itself.
test('no person is listed twice in the catalog', () => {
  const ids = [...catalogText.matchAll(/^ {2}"([^"]+)": \{/gm)].map(m => m[1]);
  expect(ids).toHaveLength(people.length);
  expect(new Set(ids).size).toBe(ids.length);
  expect(new Set(people.map(p => p.name)).size).toBe(ids.length);
});
