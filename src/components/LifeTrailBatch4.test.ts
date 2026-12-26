import { expect, test } from 'vitest';
import * as C from 'cesium';
import { people, trailCentre } from './LifeTrail';
import { vehicles } from './globeTrail';

// id, name, birth, death
const batch = [
  ['q1618', 'Charles Lindbergh', 1902, 1974],
  ['q1615', 'Neil Armstrong', 1930, 2012],
  ['q102527', 'Robert Falcon Scott', 1868, 1912],
  ['q230299', 'Nellie Bly', 1864, 1922],
  ['q7226', 'Joan of Arc', 1412, 1431],
  ['q1048', 'Julius Caesar', -100, -44],
  ['q517', 'Napoleon Bonaparte', 1769, 1821],
  ['q8027', 'Martin Luther King Jr.', 1929, 1968],
  ['cur-florence-nightingale', 'Florence Nightingale', 1820, 1910],
] as const;

test.each(batch)('%s: %s has a complete, cited life trail', (id, name, birth, death) => {
  const person = people.find(p => p.id === id)!;
  expect(person).toMatchObject({ name, start: birth });
  expect(vehicles).toHaveProperty(person.vehicle);
  const { stops } = person;
  expect([stops[0].year, stops[stops.length - 1].year]).toEqual([birth, death]);
  for (const stop of stops) {
    expect(Number.isInteger(stop.year) && stop.year !== 0).toBe(true);
    expect(Number.isFinite(stop.lat) && Number.isFinite(stop.lon)).toBe(true);
    expect(stop.label).toMatch(/[.”]$/);
    // Free to read: public encyclopaedia or public-domain text, never a paywall.
    expect(['en.wikipedia.org', 'www.gutenberg.org']).toContain(new URL(stop.url).hostname);
  }
});

test.each(batch)('%s: %s has legs the globe can draw', id => {
  const coords = people.find(p => p.id === id)!.stops.map(s => C.Cartographic.fromDegrees(s.lon, s.lat));
  coords.slice(1).forEach((end, i) => {
    // Covers the legs that end on the poles and those that cross the date line.
    const leg = new C.EllipsoidGeodesic(coords[i], end);
    expect(leg.surfaceDistance).toBeLessThan(20_100_000);
    if (!leg.surfaceDistance) return;
    const mid = leg.interpolateUsingFraction(0.5);
    expect(Number.isFinite(mid.longitude) && Number.isFinite(mid.latitude)).toBe(true);
  });
});

test('no person appears twice', () => {
  for (const key of ['id', 'name'] as const) {
    const values = people.map(p => p[key]);
    expect(new Set(values).size).toBe(values.length);
  }
});

test('trails around the world open at the birthplace', () => {
  const { stops } = people.find(p => p.id === 'q230299')!;
  expect(trailCentre(stops)).toEqual({ lat: stops[0].lat, lon: stops[0].lon });
});
