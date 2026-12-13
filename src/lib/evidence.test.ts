import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { evidenceForEvent, evidenceForSite, evidenceForBattle, hoverEvidence, pointPrecision, EVIDENCE_LABEL } from './evidence';
import { eventToPanel, siteToPanel, battleToPanel } from './panel';
import type { AncientSite, Battle, TimelineEvent } from './types';

const ev = (o: Partial<TimelineEvent>): TimelineEvent =>
  ({ id: 'q1', name: 'X', startYear: 1900, lat: 51.5, lon: -0.12, category: 'battle', wikidataId: 'Q1', ...o }) as TimelineEvent;

describe('evidence labels: the rules', () => {
  it('a legend is a Legend, a traditional date is Debated', () => {
    expect(evidenceForEvent(ev({ attestation: 'legendary', category: 'person' })).label).toBe('Legend');
    expect(evidenceForEvent(ev({ attestation: 'traditional', category: 'person' })).label).toBe('Debated');
  });

  it("a record whose own note says sources disagree is Debated", () => {
    expect(evidenceForEvent(ev({ dateNote: 'The year is disputed between 1180 and 1184.' })).level).toBe('debated');
    expect(evidenceForEvent(ev({ placeNote: 'Scholars disagree on where it was fought.' })).level).toBe('debated');
  });

  it('early, Pleiades, hedged, approximate-birthplace and early-city records are Well supported', () => {
    expect(evidenceForEvent(ev({ startYear: -1200 })).level).toBe('supported');
    expect(evidenceForEvent(ev({ id: 'pl123', startYear: 300, category: 'city' })).level).toBe('supported');
    expect(evidenceForEvent(ev({ dateNote: 'Built in about 1250.' })).level).toBe('supported');
    expect(evidenceForEvent(ev({ dateNote: 'Founded c. 1200 by monks.' })).level).toBe('supported');
    expect(evidenceForEvent(ev({ category: 'person', birthplaceApprox: 'Bavaria' })).level).toBe('supported');
    expect(evidenceForEvent(ev({ category: 'city', startYear: 753 })).level).toBe('supported');
  });

  it('recorded history with a firm date is a Fact, and doubt only ever moves a record down', () => {
    expect(evidenceForEvent(ev({})).label).toBe('Fact');
    expect(evidenceForEvent(ev({ category: 'city', startYear: 1624 })).level).toBe('fact');
    // A legend with an early date is still a Legend (not lifted to Well supported).
    expect(evidenceForEvent(ev({ attestation: 'legendary', startYear: -2700 })).level).toBe('legend');
  });

  it('gives a source to check: its own sourceUrl first, then Pleiades, Wikipedia, Wikidata', () => {
    expect(evidenceForEvent(ev({ sourceUrl: 'https://en.wikipedia.org/wiki/White_House', wikiTitle: 'Other' })).source)
      .toEqual({ label: 'Wikipedia: White House', url: 'https://en.wikipedia.org/wiki/White_House' });
    expect(evidenceForEvent(ev({ id: 'pl579885', wikidataId: undefined })).source?.url).toBe('https://pleiades.stoa.org/places/579885');
    expect(evidenceForEvent(ev({ wikiTitle: 'Battle of Hastings' })).source?.label).toBe('Wikipedia: Battle of Hastings');
    expect(evidenceForEvent(ev({ wikidataId: 'Q42' })).source).toEqual({ label: 'Wikidata: Q42', url: 'https://www.wikidata.org/wiki/Q42' });
  });

  it('says how exact the date and the map point are', () => {
    expect(pointPrecision(51.5, -0.12)).toBe('to about 10 km');
    expect(pointPrecision(38.89767, -77.03655)).toBe('to about 100 m or better');
    expect(pointPrecision(30, 72)).toBe('rough: to about 100 km');
    expect(evidenceForEvent(ev({ category: 'person', birthplaceApprox: 'Bavaria' })).place).toMatch(/somewhere in Bavaria/);
    expect(evidenceForEvent(ev({ placeNote: 'Pinned at Messina, where it arrived.' })).place).toMatch(/Why it is shown here/);
    expect(evidenceForEvent(ev({ dateNote: 'Probably 1066.' })).date).toMatch(/Approximate/);
    // A legend's pin is where the story puts it, however many decimals it has.
    expect(evidenceForEvent(ev({ attestation: 'legendary', lat: 31.3224, lon: 45.6361 })).place).toMatch(/stories place it/);
  });

  it('a curated hypothesis is a Theory; curated sites and battles go by their date', () => {
    const site = (o: Partial<AncientSite>) =>
      ({ id: 's', name: 'S', category: 'monument', lat: 1, lon: 1, builtYear: 100, builtYearLabel: '100 CE', consensusSummary: '', significance: '', keyFacts: [], links: [{ label: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/S' }], ...o }) as AncientSite;
    expect(evidenceForSite(site({ category: 'precursor-hypothesis' })).label).toBe('Theory');
    expect(evidenceForSite(site({ builtYear: -3000 })).level).toBe('supported');
    expect(evidenceForSite(site({})).level).toBe('fact');
    const battle = (year: number) =>
      ({ id: 'b', name: 'B', year, dateLabel: '', lat: 1, lon: 1, belligerents: { side1: 'a', side2: 'b' }, victor: '', outcome: '', significance: '', casualties: '', links: [] }) as Battle;
    expect(evidenceForBattle(battle(-1274)).level).toBe('supported');
    expect(evidenceForBattle(battle(1415)).level).toBe('fact');
  });

  it('the hover bubble waits for the detail before saying Fact or Well supported', () => {
    const skeleton = evidenceForEvent(ev({ cell: '3_3' } as Partial<TimelineEvent>));
    expect(skeleton.provisional).toBe(true);
    expect(hoverEvidence(skeleton)).toBeNull();
    expect(hoverEvidence(evidenceForEvent(ev({ cell: '3_3', attestation: 'legendary' } as Partial<TimelineEvent>)))).toBe('✎ Legend');
    expect(hoverEvidence(evidenceForEvent(ev({})))).toBe('● Fact');
  });

  it('reaches the panel for events, curated sites and battles', () => {
    expect(eventToPanel(ev({})).evidence?.label).toBe('Fact');
    const s = { id: 's', name: 'Atlantis', category: 'precursor-hypothesis', lat: 1, lon: 1, builtYear: -9600, builtYearLabel: '', consensusSummary: '', significance: '', keyFacts: [], links: [] } as AncientSite;
    expect(siteToPanel(s).evidence?.label).toBe('Theory');
    const b = { id: 'b', name: 'B', year: 1415, dateLabel: '1415', lat: 1, lon: 1, belligerents: { side1: 'a', side2: 'b' }, victor: '', outcome: '', significance: '', casualties: '', links: [] } as Battle;
    expect(battleToPanel(b).evidence?.label).toBe('Fact');
  });
});

describe('evidence labels on the real data', () => {
  const { events } = JSON.parse(readFileSync('public/data/imported/events.json', 'utf8')) as { events: TimelineEvent[] };

  it('gives every row a label and, where it has any reference, a source link', () => {
    const counts: Record<string, number> = {};
    for (const e of events) {
      const x = evidenceForEvent(e);
      expect(Object.values(EVIDENCE_LABEL)).toContain(x.label);
      counts[x.label] = (counts[x.label] ?? 0) + 1;
      if (e.sourceUrl || e.wikiTitle || e.wikiArticle || e.wikidataId || /^pl\d+$/.test(e.id)) expect(x.source, e.id).toBeDefined();
    }
    // Every level the data can support is used.
    for (const l of ['Fact', 'Well supported', 'Debated', 'Legend']) expect(counts[l], l).toBeGreaterThan(0);
  });

  it('labels the legendary rows as legends', () => {
    for (const e of events.filter((x) => x.attestation === 'legendary')) expect(evidenceForEvent(e).level).toBe('legend');
  });
});
