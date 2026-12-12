/**
 * American landmarks through time, part A: Washington, D.C.
 * (scripts/add-us-landmarks-dc-2026-12.mjs).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DC_LANDMARKS } from '../../scripts/add-us-landmarks-dc-2026-12.mjs';
import { classifyMonumentName } from '../../scripts/monument-archetype.mjs';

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
const pins = DC_LANDMARKS as Row[];

const EXPECTED: Record<string, [string, number]> = {
  'cur-us-capitol': ['Q54109', 1793],
  'cur-washington-monument': ['Q178114', 1848],
  'cur-lincoln-memorial': ['Q213559', 1914],
  'cur-jefferson-memorial': ['Q326183', 1938],
  'cur-library-of-congress-jefferson': ['Q2615945', 1890],
  'cur-us-supreme-court-building': ['Q1579670', 1932],
  'cur-smithsonian-institution-building': ['Q605937', 1847],
  'cur-arlington-house': ['Q675702', 1802],
  'cur-arlington-national-cemetery': ['Q216344', 1864],
  'cur-pentagon': ['Q11208', 1941],
};

describe('US landmarks A: Washington, D.C.', () => {
  it('adds each of the ten landmarks exactly once, with its Q-id and start year', () => {
    expect(pins.map((p) => p.id).sort()).toEqual(Object.keys(EXPECTED).sort());
    for (const [id, [qid, year]] of Object.entries(EXPECTED)) {
      expect(events.filter((e) => e.id === id).length).toBe(1);
      expect(events.filter((e) => e.wikidataId === qid).length).toBe(1);
      const row = byId.get(id)!;
      expect([row.wikidataId, row.startYear, row.category]).toEqual([qid, year, 'monument']);
      expect(row.endYear).toBeUndefined(); // all still standing
    }
  });

  it('places every pin in central Washington or Arlington', () => {
    for (const p of pins) {
      expect(p.lat).toBeGreaterThan(38.86);
      expect(p.lat).toBeLessThan(38.9);
      expect(p.lon).toBeGreaterThan(-77.08);
      expect(p.lon).toBeLessThan(-77.0);
    }
  });

  it('cites an official source and carries a dated history for each', () => {
    const official = /^https:\/\/(www\.|guides\.|siarchives\.)?(aoc\.gov|nps\.gov|loc\.gov|si\.edu|arlingtoncemetery\.mil|defense\.gov)\//;
    for (const p of pins) {
      expect(p.sourceUrl).toMatch(official);
      expect(p.dateNote!.length).toBeGreaterThan(150);
      expect(p.dateNote).toContain(String(p.startYear));
      expect(p.notability).toBeGreaterThan(0);
    }
    const note = (id: string) => byId.get(id)!.dateNote!;
    expect(note('cur-us-capitol')).toMatch(/18 September 1793.*24 August 1814.*1856-1866.*2 December 1863.*6 January 2021/s);
    expect(note('cur-washington-monument')).toMatch(/1854.*150 feet.*1884.*1888.*2011.*2014.*2019/s);
    expect(note('cur-lincoln-memorial')).toMatch(/30 May 1922.*28 August 1963/s);
    expect(note('cur-pentagon')).toMatch(/15 January 1943.*184 people/s);
  });

  it('gives none of them a borrowed archetype model', () => {
    for (const p of pins) expect(classifyMonumentName(p.name).model).toBeNull();
  });

  it('leaves the city pin as it was and adds no White House pin', () => {
    expect(byId.get('q61')?.startYear).toBe(1790);
    expect(pins.some((p) => /white house/i.test(p.name))).toBe(false);
  });
});
