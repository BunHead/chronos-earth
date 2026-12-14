import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { evidenceForEvent, evidenceForSite, evidenceForBattle, hoverEvidence, pointResolution, hedgedForYear, EVIDENCE_LABEL } from './evidence';
import { eventToPanel, siteToPanel, battleToPanel } from './panel';
import { hydrateEvent } from './detail';
import type { AncientSite, Battle, TimelineEvent } from './types';

const ev = (o: Partial<TimelineEvent>): TimelineEvent =>
  ({ id: 'q1', name: 'X', startYear: 1900, lat: 51.5, lon: -0.12, category: 'battle', wikidataId: 'Q1', ...o }) as TimelineEvent;
const sites = (JSON.parse(readFileSync('public/data/ancient-sites.json', 'utf8')) as { sites?: AncientSite[] } | AncientSite[]);
const SITES: AncientSite[] = Array.isArray(sites) ? sites : sites.sites!;
const battles = JSON.parse(readFileSync('public/data/battles.json', 'utf8')) as { battles?: Battle[] } | Battle[];
const BATTLES: Battle[] = Array.isArray(battles) ? battles : battles.battles!;

describe('evidence labels: a label says only what the record itself says', () => {
  it('a legend is a Legend, a traditional date is Debated', () => {
    expect(evidenceForEvent(ev({ attestation: 'legendary', category: 'person' }))!.label).toBe('Legend');
    expect(evidenceForEvent(ev({ attestation: 'traditional', category: 'person' }))!.label).toBe('Debated');
  });

  it('a record whose own note says sources disagree is Debated', () => {
    expect(evidenceForEvent(ev({ dateNote: 'The year is disputed between 1180 and 1184.' }))!.level).toBe('debated');
    expect(evidenceForEvent(ev({ placeNote: 'Scholars disagree on where it was fought.' }))!.level).toBe('debated');
  });

  it('Well supported needs the record to date it approximately, or to be a Pleiades place', () => {
    expect(evidenceForEvent(ev({ dateNote: 'Built in about 1250.', startYear: 1250 }))!.level).toBe('supported');
    expect(evidenceForEvent(ev({ dateNote: 'Founded c. 1200 by monks.', startYear: 1200 }))!.level).toBe('supported');
    expect(evidenceForEvent(ev({ id: 'pl123', startYear: 300, category: 'city' }))!.level).toBe('supported');
  });

  it('Fact needs an exact date in the record itself, for the pin\'s year', () => {
    expect(evidenceForEvent(ev({ dateNote: 'The cornerstone was laid on 13 October 1792.', startYear: 1792 }))!.label).toBe('Fact');
    expect(evidenceForEvent(ev({ category: 'person', startYear: 1854, born: '6 November 1854, Washington, D.C.' }))!.level).toBe('fact');
    expect(evidenceForEvent(ev({ startYear: 712, dateNote: '712 (Wikidata P585, recorded to the year).' }))!.date).toBe('Recorded to the year.');
    // "1 January" alone may be Wikidata's way of writing a year only: not exact.
    expect(evidenceForEvent(ev({ category: 'person', startYear: 1600, born: '1 January 1600, Celico' }))!.level).toBe('unrated');
    // An exact date for another year is not evidence for this one.
    expect(evidenceForEvent(ev({ dateNote: 'Rebuilt after 14 June 1850.', startYear: 1700 }))!.level).toBe('unrated');
  });

  it('no note, or wording that matches nothing, is "Not yet checked", never Fact (Data, PR #235)', () => {
    expect(evidenceForEvent(ev({}))!.label).toBe('Not yet checked');
    expect(evidenceForEvent(ev({ dateNote: 'A market town with a Norman church.' }))!.level).toBe('unrated');
    expect(evidenceForEvent(ev({ category: 'city', startYear: 1624 }))!.level).toBe('unrated');
    expect(evidenceForEvent(ev({ startYear: -1200 }))!.level).toBe('unrated');
    expect(evidenceForEvent(ev({}))!.why).toMatch(/does not say how certain/);
    // Doubt still wins over everything: a legend with an exact-looking date stays a Legend.
    expect(evidenceForEvent(ev({ attestation: 'legendary', dateNote: 'Said to be born 1 May 1500.', startYear: 1500 }))!.level).toBe('legend');
  });

  it('gives a source to check: its own sourceUrl first, then Pleiades, Wikipedia, Wikidata', () => {
    expect(evidenceForEvent(ev({ sourceUrl: 'https://en.wikipedia.org/wiki/White_House', wikiTitle: 'Other' }))!.source)
      .toEqual({ label: 'Wikipedia: White House', url: 'https://en.wikipedia.org/wiki/White_House' });
    expect(evidenceForEvent(ev({ id: 'pl579885', wikidataId: undefined }))!.source?.url).toBe('https://pleiades.stoa.org/places/579885');
    expect(evidenceForEvent(ev({ wikiTitle: 'Battle of Hastings' }))!.source?.label).toBe('Wikipedia: Battle of Hastings');
    expect(evidenceForEvent(ev({ wikidataId: 'Q42' }))!.source).toEqual({ label: 'Wikidata: Q42', url: 'https://www.wikidata.org/wiki/Q42' });
  });

  it('keeps a number\'s precision apart from a location\'s accuracy (Data, PR #235)', () => {
    expect(pointResolution(51.5, -0.12)).toBe('about 10 km');
    expect(pointResolution(38.89767, -77.03655)).toBe('about 100 m or finer');
    const plain = evidenceForEvent(ev({}))!.place;
    expect(plain).toMatch(/given to about 10 km/);
    expect(plain).toMatch(/does not say how accurate it is/);
    expect(evidenceForEvent(ev({ category: 'person', birthplaceApprox: 'Bavaria' }))!.place).toMatch(/somewhere in Bavaria/);
    expect(evidenceForEvent(ev({ placeNote: 'Pinned at Messina, where it arrived.' }))!.place).toMatch(/Why it is shown here/);
    expect(evidenceForEvent(ev({ dateNote: 'The exact site is unknown; it was near the river.' }))!.place).toMatch(/Approximate: its own note says so/);
    expect(evidenceForEvent(ev({ attestation: 'legendary', lat: 31.3224, lon: 45.6361 }))!.place).toMatch(/stories place it/);
  });
});

describe('evidence labels: the records named in Data\'s review', () => {
  it('the Hanging Gardens: its own record says nobody is sure they were real, so Debated, not "a real site"', () => {
    const gardens = SITES.find((s) => s.id === 'hanging-gardens-babylon')!;
    const x = evidenceForSite(gardens);
    expect(x.label).toBe('Debated');
    expect(x.why).not.toMatch(/real site/);
    expect(x.why).toMatch(/not certain the place was real/);
    expect(x.place).toMatch(/Uncertain/);
    expect(siteToPanel(gardens).evidence?.label).toBe('Debated');
  });

  it('the Battle of the Coral Sea: its record says the pin is approximate, so the point is not "to about 1 km"', () => {
    const coral = BATTLES.find((b) => b.id === 'coral-sea')!;
    const x = evidenceForBattle(coral);
    expect(x.place).toMatch(/^Approximate: its own record says so/);
    expect(x.place).not.toMatch(/1 km/);
    expect(x.label).toBe('Fact'); // "4 – 8 May 1942": its record gives the days
  });

  it('a hypothesis is a Theory; other curated sites and battles go by their own date wording', () => {
    const site = (o: Partial<AncientSite>) =>
      ({ id: 's', name: 'S', category: 'monument', lat: 1, lon: 1, builtYear: 100, builtYearLabel: '100 CE', consensusSummary: '', significance: '', keyFacts: [], links: [], ...o }) as AncientSite;
    expect(evidenceForSite(site({ category: 'precursor-hypothesis' })).label).toBe('Theory');
    expect(evidenceForSite(site({ builtYearLabel: 'c. 3000 BCE' })).level).toBe('supported');
    expect(evidenceForSite(site({})).level).toBe('unrated');
    const battle = (dateLabel: string) =>
      ({ id: 'b', name: 'B', year: 1, dateLabel, lat: 1, lon: 1, belligerents: { side1: 'a', side2: 'b' }, victor: '', outcome: '', significance: '', casualties: '', links: [] }) as Battle;
    expect(evidenceForBattle(battle('c. 1274 BCE')).level).toBe('supported');
    expect(evidenceForBattle(battle('14 October 1066')).level).toBe('fact');
    expect(evidenceForBattle(battle('1415')).level).toBe('unrated');
  });
});

describe('evidence labels: the records named in Data\'s second review', () => {
  const { events } = JSON.parse(readFileSync('public/data/imported/events.json', 'utf8')) as { events: TimelineEvent[] };
  const row = (id: string) => events.find((e) => e.id === id)!;

  it('a date its own note says is disputed is never Fact (Isabella I of Armenia, Carlo Fontana)', () => {
    // "Born 25 January 1216 or 1217; sources differ."
    expect(evidenceForEvent(row('q4924'))!.level).toBe('debated');
    // "Born 22 April 1638 (some say 1634)."
    expect(evidenceForEvent(row('q704356'))!.level).toBe('debated');
    expect(evidenceForEvent(ev({ dateNote: 'Born 3 May 1500 or 1501.', startYear: 1500 }))!.level).toBe('debated');
    expect(evidenceForEvent(ev({ category: 'person', born: '3 May 1500 or 1501, Pisa', startYear: 1500 }))!.level).toBe('debated');
  });

  it('a hedge about something else in the note says nothing about the pin\'s date (Troy)', () => {
    // "... a bone flute about 2,800 years old ... an idol head about 4,500 years old": not the start, -3000.
    expect(evidenceForEvent(row('q22647'))!.level).toBe('unrated');
  });

  it('a hedge tied to the pin\'s year still counts', () => {
    expect(hedgedForYear('Built in about 1250.', 1250)).toBe(true);
    expect(hedgedForYear('Founded c. 2,700 BC by the king.', -2700)).toBe(true);
    expect(hedgedForYear('Its first tunnels may be Phrygian (8th-7th century BC; the year here is approximate).', -700)).toBe(true);
    expect(hedgedForYear('A flute about 2,800 years old was found.', -3000)).toBe(false);
    expect(hedgedForYear('Rebuilt in 1250, about a mile away.', 1250)).toBe(false);
  });
});

describe('evidence labels: before and after a record\'s detail loads (Data, PR #235)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('shows no label in the panel or the hover until the notes arrive, then the right one', async () => {
    const skeleton = ev({ id: 'q900001', cell: '9_9', startYear: 1250 } as Partial<TimelineEvent>);
    expect(evidenceForEvent(skeleton)).toBeNull();
    expect(eventToPanel(skeleton).evidence).toBeUndefined();
    expect(hoverEvidence(evidenceForEvent(skeleton))).toBeNull();
    // The cell's detail file carries a hedged date note for this row.
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ q900001: { dateNote: 'Built in about 1250.' } }) })));
    await hydrateEvent(skeleton);
    expect(eventToPanel(skeleton).evidence?.label).toBe('Well supported');
    expect(hoverEvidence(evidenceForEvent(skeleton))).toBe('◐ Well supported');
  });

  it('a row with no detail at all becomes "Not yet checked" once looked up, never Fact', async () => {
    const skeleton = ev({ id: 'q900002', cell: '9_8' } as Partial<TimelineEvent>);
    expect(eventToPanel(skeleton).evidence).toBeUndefined();
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, json: async () => ({}) })));
    await hydrateEvent(skeleton);
    expect(eventToPanel(skeleton).evidence?.label).toBe('Not yet checked');
    expect(hoverEvidence(evidenceForEvent(skeleton))).toBeNull(); // the hover only shows a supported label
  });
});

describe('evidence labels on the real data', () => {
  const { events } = JSON.parse(readFileSync('public/data/imported/events.json', 'utf8')) as { events: TimelineEvent[] };

  it('gives every whole row a label and, where it has any reference, a source link', () => {
    const counts: Record<string, number> = {};
    for (const e of events) {
      const x = evidenceForEvent(e)!;
      expect(Object.values(EVIDENCE_LABEL)).toContain(x.label);
      counts[x.label] = (counts[x.label] ?? 0) + 1;
      if (e.sourceUrl || e.wikiTitle || e.wikiArticle || e.wikidataId || /^pl\d+$/.test(e.id)) expect(x.source, e.id).toBeDefined();
    }
    for (const l of ['Fact', 'Well supported', 'Debated', 'Legend', 'Not yet checked']) expect(counts[l], l).toBeGreaterThan(0);
  });

  it('labels the legendary rows as legends, and the curated hypothesis sites as theories', () => {
    for (const e of events.filter((x) => x.attestation === 'legendary')) expect(evidenceForEvent(e)!.level).toBe('legend');
    for (const s of SITES.filter((x) => x.category === 'precursor-hypothesis')) expect(evidenceForSite(s).level).toBe('theory');
  });

  it('never calls a battle Fact when its own record says its pin is approximate, without saying so in the place line', () => {
    for (const b of BATTLES) {
      const x = evidenceForBattle(b);
      if (/the pin is approximate/i.test(b.outcome + b.significance)) expect(x.place, b.id).toMatch(/^Approximate/);
    }
  });
});
