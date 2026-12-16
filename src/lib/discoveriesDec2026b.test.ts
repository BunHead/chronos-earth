/**
 * First week of December 2026 discoveries, batch 8
 * (scripts/add-discoveries-dec-2026b.mjs).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { eventToPanel } from './panel';
import type { TimelineEvent } from './types';
import { NEW_PINS, NOTES, FAUNA_NOTES } from '../../scripts/add-discoveries-dec-2026b.mjs';

interface Row {
  id: string;
  name: string;
  category: string;
  lat: number;
  lon: number;
  startYear: number;
  endYear?: number;
  dateNote?: string;
  sourceUrl?: string;
  wikidataId?: string;
}
type Note = { id: string; note: string; sourceUrl: string; paperUrl?: string };

const data = join(__dirname, '..', '..', 'public', 'data');
const events: Row[] = JSON.parse(readFileSync(join(data, 'imported', 'events.json'), 'utf8')).events;
const fauna: { id: string; blurb: string; fromMa: number; toMa: number; sourceUrl?: string; paperUrl?: string }[] =
  JSON.parse(readFileSync(join(data, 'fauna.json'), 'utf8')).fauna;
const byId = new Map(events.map((e) => [e.id, e]));

describe('first week of December 2026 discoveries (batch 8)', () => {
  it('pins the Elivavan rock shelter once, approximate, hedged and sourced', () => {
    expect((NEW_PINS as Row[]).map((p) => p.id)).toEqual(['cur-find-elivavan-rock-shelter']);
    expect(events.filter((e) => e.id === 'cur-find-elivavan-rock-shelter').length).toBe(1);
    const row = byId.get('cur-find-elivavan-rock-shelter')!;
    expect([row.category, row.startYear]).toEqual(['discovery', 2026]);
    // Fordata Island, Tanimbar Islands (Wikidata Q24966003).
    expect(Math.abs(row.lat - -7.03)).toBeLessThan(0.2);
    expect(Math.abs(row.lon - 131.96)).toBeLessThan(0.2);
    expect(row.name).toContain('possible wallaby transport');
    expect(row.wikidataId).toBeUndefined();
    const panel = eventToPanel(row as TimelineEvent);
    expect(panel.sourceUrl).toBe(row.sourceUrl);
    expect(panel.links).toEqual([]);
    expect(row.sourceUrl).toMatch(/^https:\/\/archaeology\.org\//);
    expect(row.dateNote).toMatch(/approximate/);
    expect(row.dateNote).toMatch(/one study's reading/);
    expect(row.dateNote).toMatch(/42,000 years ago/);
  });

  it('adds each note once, on the right pin, with its source, without moving its years', () => {
    const want: Record<string, [string, number, number | undefined]> = {
      'cur-colosseum': ['Colosseum', 80, undefined],
      pl265849: ['Carthago Nova/Col. Urbs Iulia', -330, 1999],
      q1591145: ['Battle of New Carthage', -209, undefined],
    };
    expect((NOTES as Note[]).map((n) => n.id).sort()).toEqual(Object.keys(want).sort());
    for (const n of NOTES as Note[]) {
      const row = byId.get(n.id)!;
      expect(row, n.id).toBeDefined();
      const [name, start, end] = want[n.id];
      expect([row.name, row.startYear, row.endYear], n.id).toEqual([name, start, end]);
      expect(row.dateNote!.split(n.note).length - 1, n.id).toBe(1);
      expect(row.sourceUrl, n.id).toBe(n.sourceUrl);
    }
  });

  it('keeps the Colosseum and Cartagena readings hedged', () => {
    const note = (id: string) => (NOTES as Note[]).find((n) => n.id === id)!.note;
    expect(note('cur-colosseum')).toMatch(/tentative/);
    expect(note('cur-colosseum')).toMatch(/may have credited/);
    expect(note('pl265849')).toMatch(/not settled/);
    expect(note('pl265849')).toMatch(/206 BC/);
    expect(note('q1591145')).toMatch(/may hold/);
  });

  it('adds the hedged species split to Velociraptor without changing its range', () => {
    const v = fauna.find((f) => f.id === 'velociraptor')!;
    const n = (FAUNA_NOTES as Note[])[0];
    expect(n.id).toBe('velociraptor');
    expect(v.blurb.split(n.note).length - 1).toBe(1);
    expect(n.note).toMatch(/proposes/);
    expect(n.note).toMatch(/not yet a settled split/);
    expect(v.sourceUrl).toBe(n.sourceUrl);
    expect(v.paperUrl).toBe('https://doi.org/10.1073/pnas.2614968123');
    expect([v.fromMa, v.toMa]).toEqual([75, 71]);
    // Pterolestes is named in the note, not added as its own animal (no find spot published).
    expect(fauna.some((f) => /pterolestes/i.test(f.id))).toBe(false);
  });
});
