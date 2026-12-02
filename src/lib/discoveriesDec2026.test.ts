/**
 * Early December 2026 discoveries, batch 7 (scripts/add-discoveries-dec-2026.mjs
 * and the Malagasy dwarf hippos in HAND_PLACED in scripts/add-dinosaurs.mjs).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NEW_PINS, NOTES } from '../../scripts/add-discoveries-dec-2026.mjs';
import { HAND_PLACED } from '../../scripts/add-dinosaurs.mjs';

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
}
type Note = { id: string; note: string; sourceUrl: string; keepSourceUrl?: boolean };

const data = join(__dirname, '..', '..', 'public', 'data');
const events: Row[] = JSON.parse(readFileSync(join(data, 'imported', 'events.json'), 'utf8')).events;
const fauna: { id: string; fromMa: number; toMa: number; sourceUrl?: string; paperUrl?: string; track: { ma: number }[] }[] =
  JSON.parse(readFileSync(join(data, 'fauna.json'), 'utf8')).fauna;
const byId = new Map(events.map((e) => [e.id, e]));

describe('early December 2026 discoveries (batch 7)', () => {
  it('pins Rajeh Plateau Site 1 once, approximate, provisional and sourced', () => {
    expect((NEW_PINS as Row[]).map((p) => p.id)).toEqual(['cur-find-rajeh-plateau-site-1']);
    expect(events.filter((e) => e.id === 'cur-find-rajeh-plateau-site-1').length).toBe(1);
    const row = byId.get('cur-find-rajeh-plateau-site-1')!;
    expect([row.category, row.startYear]).toEqual(['discovery', 2026]);
    expect(Math.abs(row.lat - 27.06)).toBeLessThan(0.5);
    expect(Math.abs(row.lon - 27.97)).toBeLessThan(0.5);
    expect(row.sourceUrl).toMatch(/^https:\/\//);
    expect(row.dateNote).toMatch(/approximate/);
    expect(row.dateNote).toMatch(/PROVISIONAL/);
    expect(row.dateNote).toMatch(/not yet\s+been radiocarbon dated/);
  });

  it('adds each note once, on the right pin, with its source, without moving its years', () => {
    const want: Record<string, [string, number, number | undefined]> = {
      'cur-terracotta-army': ['Terracotta Army', -210, undefined],
      q751907: ['Heian-kyō', 794, undefined],
      q719815: ['Perge', -1000, undefined],
    };
    expect((NOTES as Note[]).map((n) => n.id).sort()).toEqual(Object.keys(want).sort());
    for (const n of NOTES as Note[]) {
      const row = byId.get(n.id)!;
      expect(row, n.id).toBeDefined();
      const [name, start, end] = want[n.id];
      expect([row.name, row.startYear, row.endYear], n.id).toEqual([name, start, end]);
      expect(row.dateNote!.split(n.note).length - 1, n.id).toBe(1);
      if (n.keepSourceUrl) expect(n.note, n.id).toContain(n.sourceUrl);
      else expect(row.sourceUrl, n.id).toBe(n.sourceUrl);
    }
  });

  it('keeps the Terracotta Army armour hedged', () => {
    const note = (NOTES as Note[]).find((n) => n.id === 'cur-terracotta-army')!.note;
    expect(note).toMatch(/probable corselet/);
    expect(note).toMatch(/possibly royal/);
    expect(note).toMatch(/not proof/);
  });

  it('puts the Malagasy dwarf hippos on the globe once, sourced, with a sorted track', () => {
    expect((HAND_PLACED as { id: string }[]).map((a) => a.id)).toContain('malagasy-dwarf-hippos');
    const rows = fauna.filter((f) => f.id === 'malagasy-dwarf-hippos');
    expect(rows.length).toBe(1);
    const h = rows[0];
    expect(h.fromMa).toBeGreaterThan(h.toMa);
    expect(h.sourceUrl).toMatch(/^https:\/\//);
    expect(h.paperUrl).toBe('https://doi.org/10.1016/j.isci.2026.118394');
    expect(h.track.map((p) => p.ma)).toEqual([...h.track.map((p) => p.ma)].sort((a, b) => a - b));
  });
});
