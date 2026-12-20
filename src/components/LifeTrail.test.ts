import { expect, test } from 'vitest';
import { routeProgress, stopAt, type Stop } from './LifeTrail';
import catalog from '../data/trails.json';

const data = import.meta.glob<Stop[]>('../data/trails/*.json', { eager: true, import: 'default' });

for (const [id, person] of Object.entries(catalog)) {
  const stops = data[`../data/trails/${id}.json`];
  test(person.name + ' has ordered, sourced stops and a reversible timeline', () => {
    expect(stops[0].year).toBe(person.start);
    stops.forEach((s, i) => {
      expect(s.year).toBeGreaterThanOrEqual(stops[i - 1]?.year ?? person.start);
      expect(Math.abs(s.lat)).toBeLessThanOrEqual(90);
      expect(Math.abs(s.lon)).toBeLessThanOrEqual(180);
      expect(['Theory', 'Fact']).toContain(s.evidence);
      expect(s.source && s.place && s.label).toBeTruthy();
      expect(new URL(s.url).protocol).toBe('https:');
      expect(stopAt(stops, s.year, i)).toBe(i);
    });
    const end = stops[stops.length - 1].year;
    const years = Array.from({ length: end - person.start + 3 }, (_, i) => person.start + i - 1);
    for (const year of years.concat([...years].reverse())) {
      expect(stopAt(stops, year)).toBe(year > end ? -1 : stops.filter(s => s.year <= year).length - 1);
    }
  });
}

test('fractional scrubbing traverses same-year landfalls in both directions', () => {
  const stops = data['../data/trails/q42838.json'];
  const years = [978, 999, 999.5, 1000, 1020];
  const positions = [0.5, 2, 3.5, 5, 7];
  expect(years.map(y => routeProgress(stops, y))).toEqual(positions);
  expect(years.reverse().map(y => routeProgress(stops, y))).toEqual(positions.reverse());
});
