/**
 * East Midlands video facts (scripts/add-east-midlands-2027-01.mjs).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PLACES } from '../../scripts/add-east-midlands-2027-01.mjs';
import { monumentModelForName } from '../../scripts/monument-archetype.mjs';

interface Row {
  id: string;
  name: string;
  category: string;
  lat: number;
  lon: number;
  startYear: number;
  endYear?: number;
  notability?: number;
  dateNote?: string;
  sourceUrl?: string;
}

const events: Row[] = JSON.parse(
  readFileSync(join(__dirname, '..', '..', 'public', 'data', 'imported', 'events.json'), 'utf8'),
).events;
const rows = PLACES as Row[];

describe('east midlands video facts', () => {
  it('adds every place once, with a unique id', () => {
    expect(rows.length).toBeGreaterThanOrEqual(20);
    for (const p of rows) {
      expect(p.id).toMatch(/^cur-[a-z0-9-]+$/);
      expect(events.filter((e) => e.id === p.id).length).toBe(1);
    }
  });

  it('gives each row a note, a weight and an https source', () => {
    for (const p of rows) {
      const e = events.find((r) => r.id === p.id)!;
      expect(e.notability).toBeGreaterThan(0);
      expect((e.dateNote ?? '').length).toBeGreaterThan(120);
      expect(e.dateNote).toMatch(/Sources?:/);
      expect(e.sourceUrl).toMatch(/^https:\/\//);
      if (e.endYear !== undefined) expect(e.endYear).toBeGreaterThanOrEqual(e.startYear);
    }
  });

  it('keeps the pins where the checked sources put them', () => {
    const at = (id: string) => events.find((r) => r.id === id)!;
    // Corrected against the video's points.
    expect(at('cur-high-cross').lat).toBeLessThan(52.52);
    expect(at('cur-holme-post').lon).toBeGreaterThan(-0.3);
    expect(at('cur-holme-post').lon).toBeLessThan(-0.2);
    expect(at('cur-slater-mill').lat).toBeLessThan(41.9);
    expect(at('cur-radar-daventry').lat).toBeGreaterThan(52.15);
    // All others are in the East Midlands area of England, except the US mill.
    for (const p of rows.filter((r) => r.id !== 'cur-slater-mill')) {
      const e = at(p.id);
      expect(e.lat).toBeGreaterThan(51.9);
      expect(e.lat).toBeLessThan(53.6);
      expect(e.lon).toBeGreaterThan(-2);
      expect(e.lon).toBeLessThan(0.5);
    }
  });

  it('leaves the rows that were already on the globe unchanged', () => {
    for (const id of ['cur-eyam', 'cur-creswell-crags', 'cur-blue-john', 'cur-major-oak', 'cur-cromford-mill']) {
      const e = events.find((r) => r.id === id)!;
      expect(e).toBeDefined();
      expect(e.dateNote).toBeUndefined();
    }
    expect(rows.some((p) => /eyam|creswell|blue john|major oak|cromford mill/i.test(p.name))).toBe(false);
  });

  it('adds nothing about the Derby submarine site', () => {
    for (const p of rows) {
      expect(`${p.name} ${p.dateNote}`).not.toMatch(/submarine|sinfin|reactor/i);
    }
  });

  it('shows the cathedral model only for the cathedral', () => {
    expect(monumentModelForName('Lincoln Cathedral')).toBe('cathedral');
    for (const p of rows.filter((r) => r.category === 'monument' && r.id !== 'cur-lincoln-cathedral')) {
      expect(monumentModelForName(p.name)).toBeNull();
    }
  });
});
