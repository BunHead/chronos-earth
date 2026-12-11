/**
 * American landmarks through time, part C (scripts/add-us-landmarks-west-2026-12.mjs):
 * fifteen pins and dated notes on seven pins already on the globe.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NEW_PINS, NOTES } from '../../scripts/add-us-landmarks-west-2026-12.mjs';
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

describe('US landmarks, part C (Dec 2026)', () => {
  it('adds each pin once, in the United States, with its Q-id and a source', () => {
    expect(pins.length).toBe(15);
    for (const p of pins) {
      expect(events.filter((e) => e.id === p.id).length, p.id).toBe(1);
      expect(events.filter((e) => e.wikidataId === p.wikidataId).length, p.wikidataId).toBe(1);
      const row = byId.get(p.id)!;
      expect(row.wikidataId, p.id).toMatch(/^Q\d+$/);
      expect(row.sourceUrl, p.id).toMatch(/^https:\/\/en\.wikipedia\.org\/wiki\//);
      expect(row.dateNote!.length, p.id).toBeGreaterThan(100);
      // The 50 states, Hawaii included.
      expect(row.lat > 18 && row.lat < 50 && row.lon > -160 && row.lon < -66, p.id).toBe(true);
    }
  });

  it('dates the founding sites as the sources do', () => {
    const year = (id: string) => byId.get(id)!.startYear;
    expect(year('cur-jamestown')).toBe(1607);
    expect(year('cur-plymouth-colony')).toBe(1620);
    expect(year('cur-liberty-bell')).toBe(1753);
    expect(year('cur-hoover-dam')).toBe(1936);
    expect(byId.get('cur-hoover-dam')!.dateNote).toMatch(/30 September 1935/);
    expect(year('cur-launch-complex-39a')).toBe(1967);
  });

  it('says plainly who worked Mount Vernon and Monticello, with the figure and whose it is', () => {
    expect(byId.get('cur-mount-vernon')!.dateNote).toMatch(/317 enslaved people.*Mount Vernon Ladies' Association/);
    expect(byId.get('cur-monticello')!.dateNote).toMatch(/About 600 enslaved people.*with Monticello/);
  });

  it('gives the forts no 3D model (a castle keep would misrepresent them), and none of the rest one', () => {
    for (const p of pins) expect(monumentModelForName(p.name), p.name).toBeNull();
  });

  it('adds notes to the existing pins without changing their years', () => {
    const years: Record<string, [number, number | undefined]> = {
      q390028: [1753, undefined],
      'cur-mount-rushmore': [1941, undefined],
      'cur-golden-gate': [1937, undefined],
      q2027162: [1965, undefined],
      q180376: [1923, undefined],
      'cur-cahokia': [1050, 1350],
      q52418: [1941, undefined],
    };
    for (const n of NOTES as { id: string; note: string }[]) {
      const row = byId.get(n.id)!;
      expect([row.startYear, row.endYear], n.id).toEqual(years[n.id]);
      // Set once, even when the script runs twice.
      expect(row.dateNote!.split(n.note).length - 1, n.id).toBe(1);
    }
    expect(byId.get('cur-mount-rushmore')!.dateNote).toMatch(/United States v\. Sioux Nation of Indians/);
  });
});
