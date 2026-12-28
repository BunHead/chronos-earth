import { expect, test, vi } from 'vitest';
import * as C from 'cesium';
import type { Stop } from './LifeTrail';
import { drawTrail, vehicles } from './globeTrail';
import catalog from '../data/trails.json';

const data = import.meta.glob<Stop[]>('../data/trails/*.json', { eager: true, import: 'default' });

// id, name, birth, death, birth is approximate, death is approximate
const batch = [
  ['cur-genghis', 'Genghis Khan', 1162, 1227, true, false],
  ['cur-person-mansamusa', 'Mansa Musa', 1280, 1337, true, true],
  ['q9036', 'Nikola Tesla', 1856, 1943, false, false],
  ['q926', 'Roald Amundsen', 1872, 1928, false, false],
  ['q957543', 'Ernest Shackleton', 1874, 1922, false, false],
  ['cur-ada-lovelace', 'Ada Lovelace', 1815, 1852, false, false],
  ['q238960', 'Sacagawea', 1788, 1812, true, false],
  ['q5588', 'Frida Kahlo', 1907, 1954, false, false],
  ['q7327', 'Yuri Gagarin', 1934, 1968, false, false],
  ['q7207', 'Elizabeth I', 1533, 1603, false, false],
] as const;

test.each(batch)('%s: %s has a complete, cited life trail', (id, name, birth, death, roughBirth, roughDeath) => {
  const person = catalog[id];
  const stops = data[`../data/trails/${id}.json`];
  expect(person).toMatchObject({ name, start: birth });
  expect(vehicles).toHaveProperty(person.vehicle);

  const first = stops[0];
  const last = stops[stops.length - 1];
  expect([first.year, last.year]).toEqual([birth, death]);
  expect([!!first.approximate, !!last.approximate]).toEqual([roughBirth, roughDeath]);

  stops.forEach((stop, i) => {
    expect(Number.isInteger(stop.year)).toBe(true);
    expect(stop.year).toBeGreaterThanOrEqual(stops[i - 1]?.year ?? birth);
    expect(Number.isFinite(stop.lat) && Math.abs(stop.lat) <= 90).toBe(true);
    expect(Number.isFinite(stop.lon) && Math.abs(stop.lon) <= 180).toBe(true);
    expect(['Fact', 'Theory']).toContain(stop.evidence);
    for (const text of [stop.place, stop.label, stop.source]) expect(text.trim()).not.toBe('');
    expect(stop.label).toMatch(/^[A-Z].*\.$/);
    expect(new URL(stop.url).protocol).toBe('https:');
    if (stop.approximate !== undefined) expect(stop.approximate).toBe(true);
  });
});

test('every person on the globe has a vehicle to draw', () => {
  for (const person of Object.values(catalog)) expect(vehicles).toHaveProperty(person.vehicle);
});

// Amundsen's route ends legs exactly on both poles, where longitude is undefined.
test.each(batch)('%s: %s draws at finite positions along every leg', id => {
  // Materials need a canvas, which Node lacks; the geometry under test does not.
  vi.spyOn(C.Material, 'fromType').mockReturnValue({} as C.Material);
  const added: C.Entity[] = [];
  const polylines: C.Cartesian3[][] = [];
  const viewer = {
    entities: { add: (e: C.Entity) => (added.push(e), e) },
    scene: {
      primitives: { add: () => ({ add: (o: { positions?: C.Cartesian3[] }) => {
        if (o.positions) polylines.push(o.positions);
        return { ...o, show: true };
      } }) },
      requestRender() {},
    },
  } as unknown as C.Viewer;
  const stops = data[`../data/trails/${id}.json`];
  for (let at = 0; at <= stops.length - 1; at += 0.25) {
    drawTrail(viewer, { stops, vehicle: catalog[id].vehicle }, at);
    const p = added[added.length - 1].position!.getValue(C.JulianDate.now())!;
    expect([p.x, p.y, p.z].every(Number.isFinite)).toBe(true);
  }
  expect(polylines.flat().every(p => [p.x, p.y, p.z].every(Number.isFinite))).toBe(true);
});
