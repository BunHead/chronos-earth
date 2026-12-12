/**
 * Castles A: Norman castles of England and Wales (scripts/add-castles-2026-12a.mjs).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CASTLES } from '../../scripts/add-castles-2026-12a.mjs';

interface Row {
  id: string;
  name: string;
  category: string;
  lat: number;
  lon: number;
  startYear: number;
  wikidataId?: string;
  wikiTitle?: string;
  notability?: number;
  dateNote?: string;
  sourceUrl?: string;
}

const events: Row[] = JSON.parse(
  readFileSync(join(__dirname, '..', '..', 'public', 'data', 'imported', 'events.json'), 'utf8'),
).events;
const rows = CASTLES as Row[];

describe('castles A (Norman castles of England and Wales)', () => {
  it('adds every castle once, by id and by Wikidata Q-id', () => {
    expect(rows.length).toBeGreaterThanOrEqual(10);
    for (const c of rows) {
      expect(c.id).toMatch(/^cur-[a-z-]+$/);
      expect(events.filter((e) => e.id === c.id).length).toBe(1);
      expect(events.filter((e) => e.wikidataId === c.wikidataId).length).toBe(1);
    }
  });

  it('gives each a monument row with a year, a point in Britain, a note and a source', () => {
    for (const c of rows) {
      const e = events.find((r) => r.id === c.id)!;
      expect(e.category).toBe('monument');
      expect(e.startYear).toBeGreaterThanOrEqual(1066);
      expect(e.startYear).toBeLessThanOrEqual(1200);
      expect(e.lat).toBeGreaterThan(50);
      expect(e.lat).toBeLessThan(55);
      expect(e.lon).toBeGreaterThan(-5.5);
      expect(e.lon).toBeLessThan(2);
      expect(e.wikidataId).toMatch(/^Q\d+$/);
      expect(e.notability).toBeGreaterThan(0);
      expect((e.dateNote ?? '').length).toBeGreaterThan(120);
      expect(e.sourceUrl).toMatch(/^https:\/\/en\.wikipedia\.org\/wiki\//);
    }
  });

  it('links the Conquest castles to Hastings 1066', () => {
    for (const id of ['cur-pevensey-castle', 'cur-norwich-castle', 'cur-richmond-castle']) {
      expect(rows.find((c) => c.id === id)?.dateNote).toMatch(/Hastings/);
    }
  });

  it('does not duplicate Hastings Castle (it is in add-hastings-1066-sites.mjs)', () => {
    expect(rows.some((c) => c.wikidataId === 'Q5680295')).toBe(false);
  });
});
