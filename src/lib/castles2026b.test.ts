/**
 * Castles B: later castles of northern and western England, Wales and Cornwall
 * (scripts/add-castles-2026-12b.mjs).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CASTLES_B } from '../../scripts/add-castles-2026-12b.mjs';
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
  notability?: number;
  dateNote?: string;
  sourceUrl?: string;
}

const events: Row[] = JSON.parse(
  readFileSync(join(__dirname, '..', '..', 'public', 'data', 'imported', 'events.json'), 'utf8'),
).events;
const byId = new Map(events.map((e) => [e.id, e]));
const castles = CASTLES_B as Row[];

describe('Castles B', () => {
  it('adds twelve castles, each exactly once, with a Q-id, a year and a sourced note', () => {
    expect(castles.length).toBe(12);
    for (const c of castles) {
      expect(c.id).toMatch(/^cur-/);
      expect(events.filter((e) => e.id === c.id).length).toBe(1);
      expect(events.filter((e) => e.wikidataId === c.wikidataId).length).toBe(1);
      const row = byId.get(c.id)!;
      expect(row.category).toBe('monument');
      expect(row.startYear).toBeGreaterThanOrEqual(1095);
      expect(row.startYear).toBeLessThanOrEqual(1432);
      expect(row.endYear).toBeUndefined();
      expect(row.sourceUrl).toMatch(/^https:\/\/(en\.wikipedia\.org|www\.english-heritage\.org\.uk|cadw\.gov\.wales)\//);
      expect(row.dateNote!.length).toBeGreaterThan(200);
    }
  });

  it('places them in Britain: England north and west, Wales and Cornwall', () => {
    for (const c of castles) {
      expect(c.lat).toBeGreaterThan(50.4);
      expect(c.lat).toBeLessThan(55.7);
      expect(c.lon).toBeGreaterThan(-4.8);
      expect(c.lon).toBeLessThan(-0.3);
    }
  });

  it('hedges Tintagel\'s legend and gives Castell Coch both its dates', () => {
    const tintagel = byId.get('cur-tintagel-castle')!;
    expect(tintagel.startYear).toBe(1233);
    expect(tintagel.dateNote).toMatch(/450 to 650/);
    expect(tintagel.dateNote).toMatch(/legend, not history/);
    const coch = byId.get('cur-castell-coch')!;
    expect(coch.startYear).toBe(1267);
    expect(coch.dateNote).toMatch(/1267 and 1277.*1875.*1891/s);
  });

  it('keeps the archetype only where the castle has a square keep in a curtain wall', () => {
    const keep = ['Bamburgh Castle', 'Scarborough Castle', 'Goodrich Castle'];
    for (const c of castles) {
      const want = keep.includes(c.name) ? 'castle' : null;
      // The script classifier and the app agree (audit.test.ts checks parity too).
      expect(classifyMonumentName(c.name).model).toBe(want);
      expect(monumentModelForName(c.name)).toBe(want);
    }
  });
});
