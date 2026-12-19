/**
 * St Bartholomew's Church, Clay Cross (scripts/add-clay-cross-church-2026-12.mjs).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PLACES } from '../../scripts/add-clay-cross-church-2026-12.mjs';
import { monumentModelForName as auditModelForName } from '../../scripts/monument-archetype.mjs';
import { monumentModelForName } from './panel';

interface Row {
  id: string;
  name: string;
  category: string;
  lat: number;
  lon: number;
  startYear: number;
  wikidataId?: string;
  dateNote?: string;
  sourceUrl?: string;
}

const events: Row[] = JSON.parse(
  readFileSync(join(__dirname, '..', '..', 'public', 'data', 'imported', 'events.json'), 'utf8'),
).events;

describe('Clay Cross church pin', () => {
  const p = (PLACES as Row[])[0];

  it('is on the globe once, by id and by Wikidata Q-id', () => {
    expect(p.id).toBe('cur-clay-cross-church');
    expect(events.filter((e) => e.id === p.id).length).toBe(1);
    expect(events.filter((e) => e.wikidataId === 'Q21008648').length).toBe(1);
  });

  it('sits in Clay Cross with a hedged note and a source', () => {
    const e = events.find((r) => r.id === p.id)!;
    expect(e.category).toBe('monument');
    expect(Math.abs(e.lat - 53.1654)).toBeLessThan(0.002);
    expect(Math.abs(e.lon - -1.4161)).toBeLessThan(0.002);
    expect(e.startYear).toBe(1849);
    expect(e.dateNote).toMatch(/Henry Isaac Stevens/);
    expect(e.dateNote).toMatch(/Grade II/);
    expect(e.dateNote).toMatch(/dates vary by source/);
    expect(e.sourceUrl).toMatch(/^https:\/\/en\.wikipedia\.org\/wiki\//);
  });

  it('gets no generic cathedral model, in the app and in the audit mirror', () => {
    expect(monumentModelForName(p.name)).toBeNull();
    expect(auditModelForName(p.name)).toBeNull();
    // Other churches keep the generic model: only this name is suppressed.
    expect(monumentModelForName('Westminster Abbey')).toBe('cathedral');
  });
});
