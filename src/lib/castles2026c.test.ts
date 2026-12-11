/**
 * Castles C: Scotland and Ireland (scripts/add-castles-2026-12c.mjs).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NEW_PINS } from '../../scripts/add-castles-2026-12c.mjs';
import { monumentModelForName } from './panel';

interface Row {
  id: string;
  name: string;
  category: string;
  lat: number;
  lon: number;
  startYear: number;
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

describe('Castles C: Scotland and Ireland (Dec 2026)', () => {
  it('adds twelve pins once each, in Scotland or Ireland, with a Q-id and a source', () => {
    expect(pins.length).toBe(12);
    for (const p of pins) {
      expect(events.filter((e) => e.id === p.id).length, p.id).toBe(1);
      expect(events.filter((e) => e.wikidataId === p.wikidataId).length, p.wikidataId).toBe(1);
      const row = byId.get(p.id)!;
      expect(row.category, p.id).toBe('monument');
      expect(row.wikiTitle, p.id).toBe(row.name);
      expect(row.sourceUrl, p.id).toMatch(/^https:\/\/en\.wikipedia\.org\/wiki\//);
      expect(row.lat > 51 && row.lat < 59 && row.lon > -8.5 && row.lon < -2, p.id).toBe(true);
    }
  });

  it('says plainly that Eilean Donan was blown up in 1719 and rebuilt', () => {
    const note = byId.get('cur-eilean-donan')!.dateNote!;
    expect(note).toMatch(/1719/);
    expect(note).toMatch(/REBUILD/);
    expect(note).toMatch(/1932/);
  });

  it('dates Kilkenny to the 1192 start both its accounts share, and names both stone-castle dates', () => {
    const row = byId.get('cur-kilkenny-castle')!;
    expect(row.startYear).toBe(1192);
    expect(row.dateNote).toMatch(/1195-1213/);
    expect(row.dateNote).toMatch(/1260/);
  });

  it('leaves the castles already on the globe alone', () => {
    for (const [id, year] of [['q212065', 1200], ['q746983', 1400], ['q1529151', 1372], ['q881739', 1446]] as const) {
      expect(byId.get(id)!.startYear, id).toBe(year);
    }
  });

  it('gives Linlithgow Palace no 3D model, and the castles the generic castle', () => {
    expect(monumentModelForName('Linlithgow Palace')).toBeNull();
    expect(monumentModelForName('Stirling Castle')).toBe('castle');
    expect(monumentModelForName('Eilean Donan')).toBeNull();
    expect(monumentModelForName('Rock of Cashel')).toBeNull();
  });
});
