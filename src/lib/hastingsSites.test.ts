/**
 * Battle Abbey and Hastings Castle (scripts/add-hastings-1066-sites.mjs).
 * Research: docs/research/battles/hastings-1066.md.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PLACES } from '../../scripts/add-hastings-1066-sites.mjs';
import { monumentModelForName } from '../../scripts/monument-archetype.mjs';

interface Row {
  id: string;
  name: string;
  category: string;
  lat: number;
  lon: number;
  startYear: number;
  wikidataId?: string;
  dateNote?: string;
  sourceUrl?: string;
}

const events: Row[] = JSON.parse(
  readFileSync(join(__dirname, '..', '..', 'public', 'data', 'imported', 'events.json'), 'utf8'),
).events;

describe('Hastings 1066 sites', () => {
  it('adds each place once, by id and by Wikidata Q-id', () => {
    expect((PLACES as Row[]).map((p) => p.id)).toEqual(['cur-battle-abbey', 'cur-hastings-castle']);
    for (const p of PLACES as Row[]) {
      expect(events.filter((e) => e.id === p.id).length).toBe(1);
      expect(events.filter((e) => e.wikidataId === p.wikidataId).length).toBe(1);
    }
  });

  it('keeps the sourced years, places and hedges', () => {
    const abbey = events.find((e) => e.id === 'cur-battle-abbey')!;
    const castle = events.find((e) => e.id === 'cur-hastings-castle')!;
    expect([abbey.category, abbey.startYear, abbey.wikidataId]).toEqual(['monument', 1070, 'Q810981']);
    expect([castle.category, castle.startYear, castle.wikidataId]).toEqual(['monument', 1066, 'Q5680295']);
    // Both within 1 km of their Wikidata points.
    expect(Math.abs(abbey.lat - 50.915)).toBeLessThan(0.01);
    expect(Math.abs(abbey.lon - 0.4858)).toBeLessThan(0.015);
    expect(Math.abs(castle.lat - 50.856)).toBeLessThan(0.01);
    expect(Math.abs(castle.lon - 0.585)).toBeLessThan(0.015);
    // The high-altar story is a tradition, and is called one.
    expect(abbey.dateNote).toMatch(/[Tt]radition says the high altar/);
    expect(abbey.dateNote).toMatch(/probably founded about 1070/);
    expect(castle.dateNote).toMatch(/before the battle/);
    for (const r of [abbey, castle]) expect(r.sourceUrl).toMatch(/^https:\/\/en\.wikipedia\.org\//);
  });

  it('shows no generic 3D model for either ruin', () => {
    expect(monumentModelForName('Battle Abbey')).toBeNull();
    expect(monumentModelForName('Hastings Castle')).toBeNull();
  });
});
