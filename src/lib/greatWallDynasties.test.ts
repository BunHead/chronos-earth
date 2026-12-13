/**
 * The Great Wall dynasty by dynasty (scripts/add-great-wall-dynasties-2026-12.mjs):
 * eight new wall pins and the "was it ever finished?" notes.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NEW_PINS, NOTES } from '../../scripts/add-great-wall-dynasties-2026-12.mjs';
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

describe('Great Wall dynasties (Dec 2026)', () => {
  it('adds each wall pin once, as a sourced monument with a working link', () => {
    expect(pins.map((p) => p.id)).toEqual([
      'cur-great-wall-qi', 'cur-great-wall-wei', 'cur-great-wall-yan', 'cur-great-wall-qin-lintao',
      'cur-great-wall-qin-yinshan', 'cur-great-wall-northern-qi', 'cur-great-wall-jin', 'cur-great-wall-hushan',
    ]);
    for (const p of pins) {
      expect(events.filter((e) => e.id === p.id).length, p.id).toBe(1);
      const row = byId.get(p.id)!;
      expect(row.category, p.id).toBe('monument');
      expect(row.startYear, p.id).toBe(p.startYear);
      expect([row.lat, row.lon], p.id).toEqual([p.lat, p.lon]);
      expect(row.sourceUrl, p.id).toMatch(/^https:\/\//);
      // The panel links to Wikipedia, or else to Wikidata: one must be set.
      expect(Boolean(row.wikiTitle || row.wikidataId), p.id).toBe(true);
      // Inside China's northern half, where these walls are.
      expect(row.lat > 30 && row.lat < 46 && row.lon > 100 && row.lon < 126, p.id).toBe(true);
    }
  });

  it('dates each wall to its dynasty', () => {
    const year = (id: string) => byId.get(id)!.startYear;
    expect(year('cur-great-wall-qi')).toBe(-441);
    expect(year('cur-great-wall-wei')).toBe(-361);
    expect(year('cur-great-wall-qin-lintao')).toBe(-214);
    expect(year('cur-great-wall-northern-qi')).toBe(555);
    expect(year('cur-great-wall-jin')).toBe(1138);
    expect(year('cur-great-wall-hushan')).toBe(1479);
  });

  it('gives none of them a 3D model (the Ming brick model must not stand on them)', () => {
    for (const p of pins) expect(monumentModelForName(p.name), p.name).toBeNull();
  });

  it('says plainly that the wall was never finished, and keeps the old pins\' years', () => {
    const early = byId.get('cur-great-wall-earliest')!;
    const badaling = byId.get('cur-great-wall-badaling')!;
    expect(early.startYear).toBe(-700);
    expect(badaling.startYear).toBe(1505);
    expect(early.dateNote).toMatch(/WAS IT EVER FINISHED\? No\./);
    expect(early.dateNote).toMatch(/21,196\.18 km/);
    expect(early.dateNote).toMatch(/8,850 km/);
    expect(badaling.dateNote).toMatch(/ever finished\? No/);
    for (const n of NOTES as { id: string; note: string }[]) {
      // Set once, even when the script runs twice.
      expect(byId.get(n.id)!.dateNote!.split(n.note).length - 1, n.id).toBe(1);
    }
  });
});
