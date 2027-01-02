import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import type { TimelineEvent } from './types';
import { phasesFor } from './monumentPhases';
// @ts-expect-error — plain .mjs script, no types
import { isModernOnly, MODERN_ONLY_FROM } from '../../scripts/fetch-pleiades.mjs';

// Fact-check sweep of 06/12/2026: eight wrong entries, the Pleiades
// "modern-only" years and the Bolsover 1553 stage. Checked against the shipped
// data; the q-rows' fixes also live in accuracy-fixes.json so the nightly
// harvest cannot put them back.
const read = (rel: string) => JSON.parse(readFileSync(join(process.cwd(), rel), 'utf8'));
const events = read('public/data/imported/events.json').events as TimelineEvent[];
const byId = new Map(events.map((e) => [e.id, e]));
const fixes = read('scripts/data/accuracy-fixes.json').fixes as Record<string, Record<string, unknown>>;
const exceptions = read('scripts/data/wikidata-coord-exceptions.json') as Record<string, string>;

describe('fact-check 06/12/2026 — corrected entries', () => {
  it('Palenque starts in 226 BCE, not 226 CE', () => {
    expect(byId.get('cur-palenque')?.startYear).toBe(-226);
  });

  it('the first jet is pinned at Heinkel’s Marienehe works, Rostock, not Wilhelmshaven', () => {
    const e = byId.get('cur-first-jet')!;
    expect(e.lat).toBeCloseTo(54.0833, 3);
    expect(e.lon).toBeCloseTo(12.1333, 3);
  });

  it('the siege of Trebizond starts in 1461', () => {
    expect(byId.get('q9366875')?.startYear).toBe(1461);
    expect(fixes.q9366875.startYear).toBe(1461);
  });

  const PINS: Array<[string, number, number]> = [
    ['q25247871', 41.0333, 28.9333], // Battle of Constantinople (922), was in the Black Sea
    ['q4872808', 45.5667, 25.3333], // Battle of Zernest, at Zărnești
    ['q4035016', -10.1169, -39.2614], // Bendegó meteorite, near Monte Santo, Bahia
    ['q427535', 54.9, 91.8], // Krasnojarsk meteorite, about 230 km south of Krasnoyarsk
  ];
  for (const [id, lat, lon] of PINS) {
    it(`${id} is on its real site, kept by accuracy-fixes.json, and is a recorded coordinate exception`, () => {
      const e = byId.get(id)!;
      expect(e.lat).toBeCloseTo(lat, 3);
      expect(e.lon).toBeCloseTo(lon, 3);
      expect(fixes[id].lat).toBe(lat);
      expect(fixes[id].lon).toBe(lon);
      expect(String(fixes[id].source)).toMatch(/^https:\/\//);
      expect(exceptions[id]).toBeTruthy();
    });
  }
});

describe('Pleiades modern-only years are not start years', () => {
  it('the importer treats a minDate of 1700 or later as undated', () => {
    expect(MODERN_ONLY_FROM).toBe(1700);
    for (const y of [1700, 1900, 2000]) expect(isModernOnly(y)).toBe(true);
    for (const y of [-2000, -30, 300, 1000, 1500, 1699]) expect(isModernOnly(y)).toBe(false);
    expect(isModernOnly(NaN)).toBe(false);
  });

  it('no Pleiades row on the globe sits at 1700, 1900 or 2000', () => {
    const bad = events.filter((e) => /^pl\d+$/.test(e.id) && [1700, 1900, 2000].includes(e.startYear));
    expect(bad.map((e) => `${e.id} ${e.name}`)).toEqual([]);
  });

  it('the removed rows are listed and return only with a real date, and the ones kept were re-dated from a source', () => {
    const doc = read('docs/pleiades-modern-only-removed-2026-12-06.json');
    expect(doc.count).toBe(doc.removed.length);
    for (const r of doc.removed) {
      // Back only with a date read from its own description, flagged approximate
      // (scripts/data/pleiades-dates-from-text.json), never with the modern year.
      const back = byId.get(r.id);
      if (back) expect(back.dateApprox, r.id).toBe('description');
      expect([1700, 1900, 2000]).toContain(r.wasStartYear);
    }
    expect(byId.get('pl493567306')?.startYear).toBe(-65000); // Shanidar Cave
    expect(byId.get('pl517771600')?.startYear).toBe(-5000); // Metsamor
    expect(byId.get('pl825268')?.startYear).toBe(-30); // Halieuma Theou
  });
});

describe('Bolsover Castle 1553 stage', () => {
  it('says 1553 is the grant to Shrewsbury, not the year the castle became a ruin', () => {
    const phases = phasesFor('Bolsover Castle')!;
    const p = phases.find((x) => x.fromYear === 1553)!;
    expect(p.label).not.toMatch(/in ruins/i);
    expect(p.note).toMatch(/granted it to the Earl of Shrewsbury/);
    expect(p.note).toMatch(/1590/);
  });
});
