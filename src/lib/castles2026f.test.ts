/**
 * Castles F: Iberia and Italy (scripts/add-castles-2026-12f.mjs).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NEW_PINS, NOTES } from '../../scripts/add-castles-2026-12f.mjs';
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
  wikiTitle?: string;
  dateNote?: string;
  sourceUrl?: string;
}

const events: Row[] = JSON.parse(
  readFileSync(join(__dirname, '..', '..', 'public', 'data', 'imported', 'events.json'), 'utf8'),
).events;
const byId = new Map(events.map((e) => [e.id, e]));
const pins = NEW_PINS as Row[];

describe('Castles F: Iberia and Italy (Dec 2026)', () => {
  it('adds ten pins once each, with a Q-id, a source and a point in Iberia or Italy', () => {
    expect(pins.length).toBe(10);
    for (const p of pins) {
      expect(events.filter((e) => e.id === p.id).length, p.id).toBe(1);
      expect(events.filter((e) => e.wikidataId === p.wikidataId).length, p.wikidataId).toBe(1);
      const row = byId.get(p.id)!;
      expect(row.category, p.id).toBe('monument');
      expect(row.wikiTitle, p.id).toBe(row.name);
      expect(row.sourceUrl, p.id).toMatch(/^https:\/\/en\.wikipedia\.org\/wiki\//);
      expect(row.lat > 36 && row.lat < 46 && row.lon > -10 && row.lon < 13, p.id).toBe(true);
    }
  });

  it('does not pin the Alcázar of Seville or Sforza Castle twice', () => {
    expect(pins.some((p) => /seville|sforza/i.test(p.name))).toBe(false);
    // Sforza Castle gets a dated note, once; its year is unchanged.
    const sforza = byId.get('q23354')!;
    expect(sforza.startYear).toBe(1360);
    const note = (NOTES as { id: string; note: string }[]).find((n) => n.id === 'q23354')!.note;
    expect(sforza.dateNote!.split(note).length - 1).toBe(1);
    // Seville keeps the places fact-check's own note (placesFactcheckBatch47.test.ts).
    expect((NOTES as { id: string }[]).some((n) => n.id === 'q498261')).toBe(false);
    expect(byId.get('q498261')!.startYear).toBe(913);
  });

  it('keeps the castle model off the palaces and the Roman rotunda', () => {
    for (const n of ['Alcázar of Seville', 'Pena Palace', "Doge's Palace", "Castel Sant'Angelo"]) {
      expect(monumentModelForName(n), n).toBeNull();
    }
    expect(monumentModelForName('Alcázar of Toledo')).toBe('castle');
  });
});
