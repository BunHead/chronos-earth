import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { eventToPanel, startYearLabel } from './panel';
import { evidenceForEvent } from './evidence';
import { approxBasis, dateNoteFor } from './approxDate';
import type { TimelineEvent } from './types';
// @ts-expect-error — plain .mjs script, no types
import { categoryFor, categoryForTextDate, dumpYear, endYearFor, flagApproxDate, foldedArticle } from '../../scripts/fetch-pleiades.mjs';

// Spencer's rule (Dec 2026): a rounded or century-only year is fine when the
// exact one is unknown, as long as the card says it is approximate.
const read = (f: string) => JSON.parse(readFileSync(join(process.cwd(), f), 'utf8'));
const base = { id: 'pl1', name: 'X', startYear: -750, endYear: 640, lat: 1, lon: 1, category: 'city' } as TimelineEvent;
const about = (e: TimelineEvent) => eventToPanel(e).sections?.find((s) => s.heading === 'About the date')?.body;

describe('the card for an approximate date', () => {
  it('a period date: "c." on both years, and a plain sentence saying so', () => {
    const e = { ...base, dateApprox: 'period' } as TimelineEvent;
    expect(eventToPanel(e).date).toBe('c. 750 BCE – c. 640 CE');
    expect(about(e)).toMatch(/^This date is approximate\. .*by period/);
    expect(evidenceForEvent(e)?.date).toMatch(/^Approximate/);
  });

  it('a date read from the description quotes the words it came from', () => {
    const e = { ...base, dateApprox: 'description', dateBasis: 'fifth century BCE' } as TimelineEvent;
    expect(about(e)).toMatch(/^This date is approximate\. .*“fifth century BCE”/);
  });

  it('a hand-written note is kept, and is not told twice that the date is approximate', () => {
    const find = { ...base, dateApprox: 'period', dateNote: 'In 2026 a dig found a wall.' } as TimelineEvent;
    expect(about(find)).toMatch(/approximate.*In 2026 a dig found a wall\.$/);
    const said = 'Not precisely dated. 30 BC is the start of the Roman period.';
    expect(dateNoteFor({ ...find, dateNote: said })).toBe(said);
  });

  it('before its detail lands a Pleiades row already shows "c."; an exact row never does', () => {
    expect(startYearLabel({ ...base, id: 'pl999999999', cell: '0|0' })).toBe('c. 750 BCE');
    expect(approxBasis({ ...base, id: 'q1', cell: '0|0' })).toBeUndefined();
    expect(eventToPanel({ ...base, id: 'q1' }).date).toBe('750 BCE – 640 CE');
  });
});

describe('the importer', () => {
  it('flags a period start, a date from the text, and leaves a curator\'s own year alone', () => {
    const row = (o = {}) => ({ startYear: -30, ...o }) as Partial<TimelineEvent>;
    const a = row(); flagApproxDate(a, -30); expect(a.dateApprox).toBe('period');
    const b = row({ startYear: -500 }); flagApproxDate(b, null, { startYear: -500, quote: 'fifth century BCE' });
    expect([b.dateApprox, b.dateBasis]).toEqual(['description', 'fifth century BCE']);
    const c = row({ startYear: 40, dateNote: 'Built about AD 40.' }); flagApproxDate(c, -30); expect(c.dateApprox).toBeUndefined();
  });

  it('knows Pleiades\' newer names for forts, churches and tombs, and still leaves out parts of a town', () => {
    for (const t of ['fort-2', 'church-2', 'tomb', 'hillfort', 'nuraghe']) expect(categoryFor(t), t).toBe('monument');
    for (const t of ['river', 'label', 'people', 'townhouse', 'city-gate']) expect(categoryFor(t), t).toBeNull();
    expect(categoryForTextDate('villa, settlement-modern')).toBe('monument');
  });
});

describe('the shipped data', () => {
  const pl = (read('public/data/imported/events.json').events as TimelineEvent[]).filter((e) => /^pl\d+$/.test(e.id));
  const table = read('scripts/data/pleiades-dates-from-text.json').places as Record<string, { startYear: number; quote?: string; period?: string }>;

  it('every Pleiades row is flagged approximate, or carries a curator\'s own date note', () => {
    expect(pl.length).toBeGreaterThan(19_000);
    expect(pl.filter((e) => !e.dateApprox && !e.dateNote).map((e) => e.id)).toEqual([]);
  });

  it('a city that took its date from a Pleiades period is flagged too', () => {
    const all = read('public/data/imported/events.json').events as TimelineEvent[];
    const noted = all.filter((e) => /is a period from the Pleiades gazetteer/.test(e.dateNote ?? ''));
    expect(noted.length).toBeGreaterThan(10);
    expect(noted.filter((e) => !e.dateApprox).map((e) => e.id)).toEqual([]);
  });

  it('every flagged card says "approximate" or that the year is not known', () => {
    const silent = pl.filter((e) => e.dateApprox && !/approximate|not (precisely|exactly) dated|not an exact|not known|only the start of/i.test(about(e) ?? ''));
    expect(silent.map((e) => e.id)).toEqual([]);
  });

  it('a year read from the text matches the reviewed table, and every table entry says where it came from', () => {
    const fromText = pl.filter((e) => e.dateApprox === 'description');
    expect(fromText.length).toBeGreaterThan(300);
    for (const e of fromText) {
      expect(table[e.id]?.startYear, e.id).toBe(e.startYear);
      expect(e.dateBasis, e.id).toBe(table[e.id].quote);
    }
    for (const [id, t] of Object.entries(table)) expect(!!t.quote !== !!t.period, id).toBe(true);
  });
});

// PR review, Dec 2026: Number('') is 0, so 21 sites with no end date said "c. 0 CE".
describe('a blank bound in the Pleiades dump is absent, not year 0', () => {
  it('dumpYear reads a blank cell as null and keeps BCE years', () => {
    expect(['', '  ', undefined, 'x'].map(dumpYear)).toEqual([null, null, null, null]);
    expect(dumpYear('-330')).toBe(-330);
  });

  it('a BCE site with a blank maxDate has no end year, and its card shows none', () => {
    const endYear = endYearFor('', -7000, { startYear: -7000 });
    expect(endYear).toBeUndefined();
    expect(eventToPanel({ ...base, startYear: -7000, endYear, dateApprox: 'period' }).date).not.toMatch(/\b0 B?CE/);
  });

  it('real end dates still count; "still there", modern and backwards ones do not', () => {
    expect(endYearFor('-30', -330)).toBe(-30);
    expect(endYearFor('2100', -330)).toBeUndefined();
    expect(endYearFor('1899', -330)).toBeUndefined();
    expect(endYearFor('-400', -330)).toBeUndefined();
    expect(endYearFor('', 1000, { startYear: 1000, endYear: 1850 })).toBe(1850);
  });

  it('no Pleiades row on the globe starts or ends in year 0', () => {
    const rows = read('public/data/imported/events.json').events as TimelineEvent[];
    expect(rows.filter((e) => /^pl/.test(e.id) && (e.startYear === 0 || e.endYear === 0)).map((e) => e.id)).toEqual([]);
  });
});

describe('Tatev and Coaña are one pin each, and keep both Pleiades ids', () => {
  const rows = read('public/data/imported/events.json').events as TimelineEvent[];
  it.each([['pl71701517', 'pl874798111'], ['pl565617320', 'pl236435']])('%s absorbs %s', (keep, drop) => {
    expect(rows.some((e) => e.id === drop)).toBe(false);
    const pin = rows.find((e) => e.id === keep);
    expect(pin?.source).toMatch(/^Pleiades/);
    expect(pin?.merged).toContainEqual(expect.objectContaining({ id: drop, source: 'Pleiades' }));
  });

  it('Tatev keeps its article, and the nightly refresh can find it again', () => {
    const tatev = rows.find((e) => e.id === 'pl71701517');
    expect(tatev?.wikiArticle).toBe('Tatev Monastery');
    expect(foldedArticle(tatev)).toBe('Tatev Monastery');
  });
});
