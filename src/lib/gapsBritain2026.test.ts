/**
 * Gaps H2: Britain, Derbyshire first (scripts/add-gaps-britain-2026-12.mjs).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PLACES } from '../../scripts/add-gaps-britain-2026-12.mjs';
import { monumentModelForName } from '../../scripts/monument-archetype.mjs';

interface Row {
  id: string;
  name: string;
  category: string;
  lat: number;
  lon: number;
  startYear: number;
  wikidataId?: string;
  notability?: number;
  dateNote?: string;
  sourceUrl?: string;
}

const events: Row[] = JSON.parse(
  readFileSync(join(__dirname, '..', '..', 'public', 'data', 'imported', 'events.json'), 'utf8'),
).events;
const rows = PLACES as Row[];

describe('gaps H2: Britain', () => {
  it('adds every place once, by id and by Wikidata Q-id', () => {
    expect(rows.length).toBeGreaterThanOrEqual(10);
    for (const p of rows) {
      expect(p.id).toMatch(/^cur-[a-z-]+$/);
      expect(events.filter((e) => e.id === p.id).length).toBe(1);
      expect(events.filter((e) => e.wikidataId === p.wikidataId).length).toBe(1);
    }
  });

  it('gives each a monument row in Britain with a note and a source', () => {
    for (const p of rows) {
      const e = events.find((r) => r.id === p.id)!;
      expect(e.category).toBe('monument');
      expect(e.lat).toBeGreaterThan(49.9);
      expect(e.lat).toBeLessThan(60.9);
      expect(e.lon).toBeGreaterThan(-8.7);
      expect(e.lon).toBeLessThan(1.8);
      expect(e.notability).toBeGreaterThan(0);
      expect((e.dateNote ?? '').length).toBeGreaterThan(120);
      expect(e.sourceUrl).toMatch(/^https:\/\/en\.wikipedia\.org\/wiki\//);
    }
  });

  it('puts Derbyshire first', () => {
    const derbys = ['cur-kedleston', 'cur-calke-abbey', 'cur-sudbury-hall', 'cur-melbourne-hall'];
    expect(rows.slice(0, 4).map((p) => p.id)).toEqual(derbys);
  });

  it('does not duplicate places already on the globe', () => {
    for (const q of ['Q1068289', 'Q2526406', 'Q2580424', 'Q630312', 'Q839047', 'Q1385667', 'Q2566525']) {
      expect(rows.some((p) => p.wikidataId === q)).toBe(false);
    }
  });

  it('shows no cathedral model for a house called an abbey or for roofless ruins', () => {
    for (const n of ['Calke Abbey', 'Whitby Abbey', 'Rievaulx Abbey', 'Tintern Abbey']) {
      expect(monumentModelForName(n)).toBeNull();
    }
    expect(monumentModelForName('Westminster Abbey')).toBe('cathedral');
  });
});
