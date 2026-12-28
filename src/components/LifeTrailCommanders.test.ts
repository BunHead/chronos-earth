import { describe, expect, test } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import trailIndex from '../../public/data/life-trails-index.json';
import { parseTrailIndex, trailStyle } from './generatedTrails';
import { searchPeople } from './TrailPicker';
import { fold } from './SearchBox';

describe('Battle commander Life Trails', () => {
  const people = parseTrailIndex(trailIndex).map(p => ({ ...p, folded: fold(p.name) }));
  test.each([
    ['armstrong custer', 'q188205', 'George Armstrong Custer'],
    ['sitting bull', 'q43527', 'Sitting Bull'],
    ['crazy horse', 'q44555', 'Crazy Horse'],
  ])('finds %s and loads a sourced red trail', (query, id, name) => {
    const found = searchPeople(people, query).find(p => p.id === id);
    expect(found?.name).toBe(name);
    expect(found?.generatedStyle.color).toBe('#961421');
    expect(trailStyle.color).toBe('#961421');
    const data = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public/data/life-trails', id + '.json'), 'utf8'));
    expect(data.stops.length).toBeGreaterThanOrEqual(2);
    expect(data.stops.some((s: { place: string }) => /Little Bighorn/i.test(s.place))).toBe(true);
  });
});
