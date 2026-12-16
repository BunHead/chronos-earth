/**
 * Castles E: Germany, Switzerland, Austria, Czechia and Slovakia
 * (scripts/add-castles-2026-12e.mjs).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CASTLES_E } from '../../scripts/add-castles-2026-12e.mjs';
import { classifyMonumentName } from '../../scripts/monument-archetype.mjs';
import { monumentModelForName } from './panel';

interface Row {
  id: string;
  name: string;
  category: string;
  lat: number;
  lon: number;
  startYear: number;
  endYear?: number;
  wikidataId?: string;
  dateNote?: string;
  sourceUrl?: string;
}

const events: Row[] = JSON.parse(
  readFileSync(join(__dirname, '..', '..', 'public', 'data', 'imported', 'events.json'), 'utf8'),
).events;
const byId = new Map(events.map((e) => [e.id, e]));
const castles = CASTLES_E as Row[];
const note = (id: string) => byId.get(id)!.dateNote!;

describe('Castles E', () => {
  it('adds twelve castles, each exactly once, with a Q-id, a year and a sourced note', () => {
    expect(castles.length).toBe(12);
    for (const c of castles) {
      expect(c.id).toMatch(/^cur-/);
      expect(events.filter((e) => e.id === c.id).length).toBe(1);
      expect(events.filter((e) => e.wikidataId === c.wikidataId).length).toBe(1);
      const row = byId.get(c.id)!;
      expect(row.category).toBe('monument');
      expect(row.endYear).toBeUndefined();
      expect(row.sourceUrl).toMatch(/^https:\/\/en\.wikipedia\.org\/wiki\//);
      expect(row.dateNote!.length).toBeGreaterThan(200);
    }
  });

  it('places them in central Europe', () => {
    for (const c of castles) {
      expect(c.lat).toBeGreaterThan(46);
      expect(c.lat).toBeLessThan(51.5);
      expect(c.lon).toBeGreaterThan(6.5);
      expect(c.lon).toBeLessThan(19);
    }
  });

  it('gives the 19th-century rebuilds both their medieval and their rebuild dates', () => {
    expect(note('cur-hohenzollern-castle')).toMatch(/1267.*1423.*1454-1461.*1846-1867/s);
    expect(note('cur-lichtenstein-castle')).toMatch(/1100.*1390.*1802.*1840-1842/s);
    expect(note('cur-burg-kreuzenstein')).toMatch(/12th century.*1645.*1874.*1906/s);
    expect(note('cur-hluboka-castle')).toMatch(/13th century.*1841-1871/s);
    expect(note('cur-bojnice-castle')).toMatch(/1113.*1888-1910/s);
  });

  it('gives Colditz a factual note on its Second World War use', () => {
    expect(note('cur-colditz-castle')).toMatch(/Oflag IV-C.*16 April 1945/s);
  });

  it('keeps the archetype only for Chillon; the rest get no 3D button', () => {
    for (const c of castles) {
      const want = c.name === 'Chillon Castle' ? 'castle' : null;
      // The script classifier and the app agree (audit.test.ts checks parity too).
      expect(classifyMonumentName(c.name).model).toBe(want);
      expect(monumentModelForName(c.name)).toBe(want);
    }
  });
});
