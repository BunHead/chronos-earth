import { describe, expect, it } from 'vitest';
import { fold } from '../components/SearchBox';
import { buildEventIndex, cellsForRect } from './eventIndex';
import { curatedCovers, fitFor } from './monumentFit';
import { eventToPanel } from './panel';
import type { TimelineEvent } from './types';

const pin = (id: string, startYear: number, lat: number, lon: number): TimelineEvent =>
  ({ id, name: id, category: 'event', startYear, lat, lon });

describe('event index retrieval edges', () => {
  it('keeps tied-year records at both boundaries without reordering its input', () => {
    const rows = [pin('c', 50, 0, 0), pin('a', -44, 0, 0), pin('b', -44, 0, 0)];
    const index = buildEventIndex(rows);
    expect(index.window(-44, -44).map(({ id }) => id)).toEqual(['a', 'b']);
    expect(index.window(-43, 50).map(({ id }) => id)).toEqual(['c']);
    expect(rows.map(({ id }) => id)).toEqual(['c', 'a', 'b']);
  });

  it('keeps dateline tile requests and in-memory grid candidates in agreement', () => {
    const rows = [pin('west', 1, 0, 179.9), pin('east', 2, 0, -179.9), pin('far', 3, 0, 20)];
    const rect = { w: 178, s: -3, e: -178, n: 3 };
    expect(cellsForRect(rect, 1, 1)).toEqual(['-1|17', '-1|18', '0|17', '0|18']);
    expect(buildEventIndex(rows).inView(rect, 1, 1)).toEqual(new Set(rows.slice(0, 2)));
  });
});

describe('record presentation contracts', () => {
  it('treats composed and decomposed spelling the same while retaining non-Latin text', () => {
    expect(fold('A\u030angstro\u0308m')).toBe(fold('Ångström'));
    expect(fold('東京')).toBe('東京');
    expect(fold(fold('ÞÓRÐUR Œuvre'))).toBe('thordur oeuvre');
  });

  it('keeps place and date qualifications visible as separate panel sections', () => {
    const record = {
      ...pin('cur-example', -44, 4, 5),
      cell: '0|0',
      placeNote: 'The exact location is uncertain.',
      dateNote: 'This date is approximate.',
      sourceUrl: 'https://example.org/evidence',
    };
    const panel = eventToPanel(record);
    expect(panel.date).toBe('44 BCE');
    expect(panel.sourceUrl).toBe(record.sourceUrl);
    expect(panel.hydrate).toBe(record);
    expect(panel.sections).toEqual([
      { heading: 'Why it is shown here', body: record.placeNote },
      { heading: 'About the date', body: record.dateNote },
    ]);
  });

  it('keeps a Pleiades attribution with the record even when a Wikipedia article is also available', () => {
    const panel = eventToPanel({ ...pin('pl12345', 1, 4, 5), wikiArticle: 'Some place' });
    expect(panel.credit).toEqual({
      label: 'Pleiades gazetteer', url: 'https://pleiades.stoa.org/places/12345', licence: 'CC-BY 3.0',
    });
    expect(panel.links?.[0].url).toBe('https://en.wikipedia.org/wiki/Some_place');
  });
});

describe('monument fit and duplicate suppression', () => {
  it('honours an exact north-up site fit independent of a nearby stylised name rule', () => {
    expect(fitFor('Tower Bridge', 'tower-bridge-site')).toEqual(fitFor('Unnamed', 'tower-bridge-site'));
  });

  it('keeps a distinct small landmark beyond the curated model ground', () => {
    const curated = { model: 'colosseum', title: 'Colosseum', lat: 0, lon: 0 };
    const landmark = { model: 'lighthouse', title: 'An independently named lighthouse', lat: 0, lon: 0.005 };
    expect(fitFor(landmark.title, landmark.model).widthM).toBeLessThanOrEqual(30);
    expect(curatedCovers(curated, landmark)).toBe(false);
    expect(curatedCovers(curated, { ...landmark, lon: 0.0001 })).toBe(true);
    expect(curatedCovers(curated, { ...landmark, title: 'Colosseum' })).toBe(true);
  });
});
