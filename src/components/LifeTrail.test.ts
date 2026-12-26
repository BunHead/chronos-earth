import { expect, test } from 'vitest';
import { EllipsoidGeodesic, Cartographic } from 'cesium';
import { people, routeProgress, stopAt, trailCentre, type Stop } from './LifeTrail';
import { vehicles } from './globeTrail';
import { wikiPageUrl } from '../lib/wikiImage';
import catalog from '../data/trails.json';

const data = import.meta.glob<Stop[]>('../data/trails/*.json', { eager: true, import: 'default' });

for (const [id, person] of Object.entries(catalog)) {
  const stops = data[`../data/trails/${id}.json`];
  test(person.name + ' has a marker and legs the globe can draw', () => {
    expect(vehicles[person.vehicle]).toBeTruthy();
    stops.slice(1).forEach((s, i) => {
      const [a, b] = [stops[i], s].map(p => Cartographic.fromDegrees(p.lon, p.lat));
      const metres = new EllipsoidGeodesic(a, b).surfaceDistance;
      const cos = Math.sin(a.latitude) * Math.sin(b.latitude)
        + Math.cos(a.latitude) * Math.cos(b.latitude) * Math.cos(a.longitude - b.longitude);
      const great = 6371000 * Math.acos(Math.min(1, cos));
      // Dateline crossings must take the short way round.
      expect(Math.abs(metres - great), `${stops[i].place} to ${s.place}`).toBeLessThan(great * .01 + 1);
    });
  });
  test(person.name + ' has ordered, sourced stops and a reversible timeline', () => {
    expect(stops[0].year).toBe(person.start);
    stops.forEach((s, i) => {
      expect(Number.isInteger(s.year) && s.year !== 0).toBe(true);
      expect([true, undefined]).toContain(s.approximate);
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

test('the picker lists people by birth, so overlapping lives open in a fixed order', () => {
  const starts = people.map(p => p.start);
  expect(starts).toEqual([...starts].sort((a, b) => a - b));
});

test('the camera centres a regional trail and opens a world voyage at its birthplace', () => {
  const trail = (id: string) => data[`../data/trails/${id}.json`];
  expect(trailCentre(trail('q7324'))).toEqual({ lat: 54.54, lon: -1.21 });
  expect(trailCentre(trail('q3355'))).toEqual({ lat: 39.56, lon: -95.12 });
  expect(trailCentre(trail('q7322')).lon).toBeLessThan(-20);
});

const scientists = [
  ['q307', 'Galileo Galilei', 'telescope', 1564, 1642, 1610, 'Florence'],
  ['q1035', 'Charles Darwin', 'brig', 1809, 1882, 1835, 'Bay of Islands, New Zealand'],
  ['q9036', 'Nikola Tesla', 'tesla-coil', 1856, 1943, 1899, 'Colorado Springs'],
  ['q7186', 'Marie Curie', 'x-ray-car', 1867, 1934, 1911, 'Stockholm'],
] as const;

for (const [id, name, vehicle, birth, death, year, place] of scientists) {
  test(name + ' has a distinct marker, biography and complete lifetime', () => {
    const matches = people.filter(p => p.name === name);
    expect(matches).toHaveLength(1);
    const [person] = matches;
    expect(person).toMatchObject({ id, vehicle, start: birth });
    expect(people.filter(p => vehicles[p.vehicle] === vehicles[vehicle])).toEqual([person]);
    const { stops } = person;
    const biography = wikiPageUrl(name);
    expect(stops[0]).toMatchObject({ year: birth, url: biography, label: expect.stringMatching(/^Born /) });
    expect(stops[stops.length - 1]).toMatchObject({ year: death, url: biography, label: expect.stringMatching(/^Died /) });
    expect(stops[stopAt(stops, year)].place).toBe(place);
    for (const [i, stop] of stops.entries()) {
      if (i) expect([stop.lat, stop.lon]).not.toEqual([stops[i - 1].lat, stops[i - 1].lon]);
      if (stop.source.startsWith('Wikipedia · ')) {
        expect(stop.url).toBe(wikiPageUrl(stop.source.slice('Wikipedia · '.length)));
      }
    }
  });
}
