/**
 * American landmarks through time, part B: New York
 * (scripts/add-us-landmarks-ny-2026-12.mjs).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NY_LANDMARKS, NY_NOTES } from '../../scripts/add-us-landmarks-ny-2026-12.mjs';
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
const pins = NY_LANDMARKS as Row[];
const note = (id: string) => byId.get(id)!.dateNote!;

const EXPECTED: Record<string, [string, number]> = {
  'cur-world-trade-center-twin-towers': ['Q11235', 1966],
  'cur-one-world-trade-center': ['Q11245', 2006],
  'cur-brooklyn-bridge': ['Q125006', 1869],
  'cur-ellis-island': ['Q202175', 1892],
  'cur-grand-central-terminal': ['Q11290', 1903],
  'cur-chrysler-building': ['Q11274', 1928],
  'cur-flatiron-building': ['Q220728', 1902],
};

describe('US landmarks B: New York', () => {
  it('adds each of the seven landmarks exactly once, with its Q-id and start year', () => {
    expect(pins.map((p) => p.id).sort()).toEqual(Object.keys(EXPECTED).sort());
    for (const [id, [qid, year]] of Object.entries(EXPECTED)) {
      expect(events.filter((e) => e.id === id).length).toBe(1);
      expect(events.filter((e) => e.wikidataId === qid).length).toBe(1);
      const row = byId.get(id)!;
      expect([row.wikidataId, row.startYear, row.category]).toEqual([qid, year, 'monument']);
      expect(row.sourceUrl).toMatch(/^https:\/\//);
      expect(row.dateNote!.length).toBeGreaterThan(150);
    }
  });

  it('places every pin in New York Harbor or Manhattan', () => {
    for (const p of pins) {
      expect(p.lat).toBeGreaterThan(40.69);
      expect(p.lat).toBeLessThan(40.76);
      expect(p.lon).toBeGreaterThan(-74.05);
      expect(p.lon).toBeLessThan(-73.97);
    }
  });

  it('gives the Twin Towers both facts: when they were built and what happened', () => {
    const row = byId.get('cur-world-trade-center-twin-towers')!;
    expect([row.startYear, row.endYear]).toEqual([1966, 2001]);
    expect(row.dateNote).toMatch(/^Built: construction began on 5 August 1966/);
    expect(row.dateNote).toMatch(/dedicated on 4 April 1973/);
    expect(row.dateNote).toMatch(/1,368 feet.*1,362 feet/s);
    expect(row.dateNote).toMatch(/26 February 1993/);
    expect(row.dateNote).toMatch(/Destroyed: on 11 September 2001/);
    // The tower that replaced them has no end year.
    expect(byId.get('cur-one-world-trade-center')!.endYear).toBeUndefined();
    expect(note('cur-one-world-trade-center')).toMatch(/1,776 feet.*3 November 2014/s);
  });

  it('dates the Brooklyn Bridge opening and the Ellis Island station years', () => {
    expect(note('cur-brooklyn-bridge')).toMatch(/24 May 1883/);
    expect(note('cur-ellis-island')).toMatch(/1 January 1892.*1954/s);
  });

  it('adds dated notes to the existing pins without changing their years', () => {
    expect(NY_NOTES.map((n) => n.id).sort()).toEqual(['cur-empire-state', 'cur-statue-liberty']);
    const liberty = byId.get('cur-statue-liberty')!;
    expect([liberty.startYear, liberty.endYear]).toEqual([1886, undefined]);
    expect(liberty.dateNote).toMatch(/Eiffel.*1884.*28 October 1886.*15 October 1924.*1984.*1986/s);
    const esb = byId.get('cur-empire-state')!;
    expect([esb.startYear, esb.endYear]).toEqual([1931, undefined]);
    expect(esb.dateNote).toMatch(/17 March 1930.*1 May 1931.*1945.*1950/s);
  });

  it('gives none of the new pins a borrowed archetype model; Liberty keeps its own', () => {
    for (const p of pins) expect(classifyMonumentName(p.name).model).toBeNull();
    expect(classifyMonumentName('Statue of Liberty').model).toBe('liberty');
  });
});
