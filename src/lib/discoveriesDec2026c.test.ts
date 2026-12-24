/**
 * October to late December 2026 discoveries, batch 9
 * (scripts/add-discoveries-dec-2026c.mjs).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { eventToPanel } from './panel';
import type { TimelineEvent } from './types';
import { NEW_PINS } from '../../scripts/add-discoveries-dec-2026c.mjs';

type Row = TimelineEvent & { dateNote?: string; sourceUrl?: string; wikidataId?: string };
const events: Row[] = JSON.parse(
  readFileSync(join(__dirname, '..', '..', 'public', 'data', 'imported', 'events.json'), 'utf8'),
).events;

// [id, lat, lon, the age of the find, the hedge its note must keep]
const WANT: Array<[string, number, number, RegExp, RegExp]> = [
  ['cur-find-mieza-mosaic', 40.645, 22.123, /mid-4th century BC/, /excavators' reading/],
  ['cur-find-saqqara-khaemwaset-shaft', 29.86, 31.216, /1279-1213 BC/, /not yet published in a journal/],
  ['cur-find-dhofar-nubian-tools', 17.667, 54.033, /109,000-95,000 years ago/, /one study's reading/],
  ['cur-find-malta-cart-ruts', 35.852, 14.397, /700 BC.*AD 870/, /one study's reading/],
];

describe('late 2026 discoveries (batch 9)', () => {
  it('holds exactly the four finds', () => {
    expect((NEW_PINS as Row[]).map((p) => p.id)).toEqual(WANT.map(([id]) => id));
  });

  for (const [id, lat, lon, age, hedge] of WANT) {
    it(`${id}: pinned once, dated, hedged and sourced`, () => {
      const rows = events.filter((e) => e.id === id);
      expect(rows.length).toBe(1);
      const row = rows[0];
      expect([row.category, row.startYear]).toEqual(['discovery', 2026]);
      expect(Math.abs(row.lat - lat)).toBeLessThan(0.01);
      expect(Math.abs(row.lon - lon)).toBeLessThan(0.01);
      expect(row.dateNote).toMatch(age);
      expect(row.dateNote).toMatch(hedge);
      expect(row.dateNote).toMatch(/The pin is approximate/);
      expect(row.wikidataId).toBeUndefined();
      expect(row.sourceUrl).toMatch(/^https:\/\/archaeology\.org\/news\/2026\//);
      expect(eventToPanel(row).sourceUrl).toBe(row.sourceUrl);
    });
  }
});
