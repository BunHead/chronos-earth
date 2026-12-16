/**
 * Castles D: France (scripts/add-castles-2026-12d.mjs).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CASTLES } from '../../scripts/add-castles-2026-12d.mjs';

interface Row {
  id: string;
  name: string;
  category: string;
  lat: number;
  lon: number;
  startYear: number;
  wikidataId?: string;
  wikiTitle?: string;
  notability?: number;
  dateNote?: string;
  sourceUrl?: string;
}

const events: Row[] = JSON.parse(
  readFileSync(join(__dirname, '..', '..', 'public', 'data', 'imported', 'events.json'), 'utf8'),
).events;
const rows = CASTLES as Row[];

describe('castles D (France)', () => {
  it('adds every castle once, by id and by Wikidata Q-id', () => {
    expect(rows.length).toBeGreaterThanOrEqual(10);
    expect(rows.some((c) => c.wikidataId === 'Q193215')).toBe(true); // Chenonceau keeps the castle model (panel.test.ts)
    for (const c of rows) {
      expect(c.id).toMatch(/^cur-[a-z-]+$/);
      expect(events.filter((e) => e.id === c.id).length).toBe(1);
      expect(events.filter((e) => e.wikidataId === c.wikidataId).length).toBe(1);
    }
  });

  it('gives each a monument row with a year, a point in Britain, a note and a source', () => {
    for (const c of rows) {
      const e = events.find((r) => r.id === c.id)!;
      expect(e.category).toBe('monument');
      expect(e.startYear).toBeGreaterThanOrEqual(800);
      expect(e.startYear).toBeLessThanOrEqual(1600);
      // Inside mainland France.
      expect(e.lat).toBeGreaterThan(42.3);
      expect(e.lat).toBeLessThan(51.1);
      expect(e.lon).toBeGreaterThan(-4.8);
      expect(e.lon).toBeLessThan(8.3);
      expect(e.wikidataId).toMatch(/^Q\d+$/);
      expect(e.notability).toBeGreaterThan(0);
      expect((e.dateNote ?? '').length).toBeGreaterThan(120);
      expect(e.sourceUrl).toMatch(/^https:\/\/en\.wikipedia\.org\/wiki\//);
    }
  });

  it('links Falaise to William the Conqueror and Hastings', () => {
    expect(rows.find((c) => c.id === 'cur-falaise')?.dateNote).toMatch(/William the Conqueror.*Hastings/s);
  });

  it('says what at Carcassonne is medieval and what is restoration', () => {
    const note = rows.find((c) => c.id === 'cur-carcassonne')?.dateNote ?? '';
    expect(note).toMatch(/WHAT IS MEDIEVAL/);
    expect(note).toMatch(/WHAT IS RESTORATION/);
    expect(note).toMatch(/Viollet-le-Duc/);
  });

  it('shows no castle model for the palaces, châteaux and walled towns', async () => {
    const { monumentModelForName } = await import('../../scripts/monument-archetype.mjs');
    for (const n of ['Palais des Papes', 'Palace of Fontainebleau', 'Château of Blois', "Château d'Amboise",
      'Peyrepertuse', 'Cité de Carcassonne', 'Ramparts of Aigues-Mortes']) {
      expect(monumentModelForName(n)).toBeNull();
    }
  });
});
