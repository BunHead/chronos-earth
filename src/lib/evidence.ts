/**
 * Evidence labels: how sure is what a pin or panel tells you? (master plan
 * P1, "Improve the evidence people see", docs/audit/master-plan-2026-12.md).
 *
 * Every record the panel shows gets ONE short label, a plain reason, how exact
 * its date and its map point are, and a source link. The label is worked out
 * from fields the data ALREADY carries; nothing is guessed:
 *
 *   Theory          a curated "precursor hypothesis" site (Atlantis and the
 *                   like): the panel also gives the mainstream view.
 *   Legend          attestation 'legendary': known from story.
 *   Debated         attestation 'traditional' (dated by tradition), or the
 *                   record's own note says sources disagree.
 *   Well supported  real, but its date or point is approximate: before 500 BCE,
 *                   a Pleiades gazetteer place, a hedged date note ("about",
 *                   "probably"...), a birthplace known only by region, or a
 *                   city whose founding year is before 1500 (many are
 *                   traditional or approximate).
 *   Fact            everything else: recorded history with a firm date.
 *
 * The rules are deliberately conservative: a doubt anywhere in the record
 * moves it DOWN the scale, never up. Lite-safe: a few string tests when a
 * panel opens, no fetch, no per-pin work.
 */
import type { AncientSite, Battle, TimelineEvent } from './types';

export type EvidenceLevel = 'fact' | 'supported' | 'debated' | 'theory' | 'legend';

export interface Evidence {
  level: EvidenceLevel;
  /** The short label: "Fact", "Well supported", "Debated", "Theory", "Legend". */
  label: string;
  /** One plain sentence: why this label. */
  why: string;
  /** How exact the date is, in words. */
  date: string;
  /** How exact the map point is, in words. */
  place: string;
  /** Where to check it. */
  source?: { label: string; url: string };
  /** Worked out before the record's detail (its notes) has loaded, so a
   * hedge in those notes could still lower it. The hover bubble skips
   * provisional Fact and Well supported labels; the panel rebuilds once the
   * detail lands. */
  provisional?: boolean;
}

export const EVIDENCE_LABEL: Record<EvidenceLevel, string> = {
  fact: 'Fact',
  supported: 'Well supported',
  debated: 'Debated',
  theory: 'Theory',
  legend: 'Legend',
};

/** A small shape for each level, so the label never relies on colour alone. */
export const EVIDENCE_MARK: Record<EvidenceLevel, string> = {
  fact: '●',
  supported: '◐',
  debated: '◇',
  theory: '?',
  legend: '✎',
};

/** Words in a record's own notes that say sources disagree. */
const DISPUTED = /\b(disputed|debated|contested|controvers\w*|scholars disagree|sources disagree|no consensus|uncertain whether|may never have)\b/i;
/** Words that say a date or point is approximate. */
const HEDGED = /\b(about|around|approximately|approximate|probably|possibly|perhaps|estimated|uncertain|unknown|traditionally|some sources|may have|circa|roughly|or later|or earlier|not known)\b|\bc\.\s?\d/i;

/** Before this year a date comes from archaeology or later writers, not a record of the time. */
const EARLY = -500;
/** City founding years before this are often traditional or approximate. */
const CITY_FIRM = 1500;

const wikiUrl = (title: string) => `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`;

function sourceLabelOf(url: string): string {
  try {
    const u = new URL(url);
    const wiki = u.hostname.endsWith('wikipedia.org') && u.pathname.match(/^\/wiki\/(.+)$/);
    if (wiki) return `Wikipedia: ${decodeURIComponent(wiki[1]).replace(/_/g, ' ')}`;
    if (u.hostname.endsWith('pleiades.stoa.org')) return 'Pleiades gazetteer';
    if (u.hostname.endsWith('wikidata.org')) return `Wikidata: ${u.pathname.split('/').pop()}`;
    return u.hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}
const src = (url: string) => ({ label: sourceLabelOf(url), url });

/** How many decimal places a coordinate was given to. */
function decimals(n: number): number {
  const s = String(n);
  const i = s.indexOf('.');
  return i < 0 ? 0 : s.length - i - 1;
}

/** The map point's precision, from the decimals it was given to (the fewer of lat and lon). */
export function pointPrecision(lat: number, lon: number): string {
  const d = Math.min(decimals(lat), decimals(lon));
  if (d >= 3) return 'to about 100 m or better';
  if (d === 2) return 'to about 1 km';
  if (d === 1) return 'to about 10 km';
  return 'rough: to about 100 km';
}

/** The evidence for an imported or curated event row. */
export function evidenceForEvent(e: TimelineEvent): Evidence {
  const pleiades = /^pl\d+$/.test(e.id);
  const notes = [e.dateNote, e.placeNote].filter(Boolean).join(' ');
  // A skeleton row (from the core index) carries no notes until its detail loads.
  const provisional = !!e.cell && e.dateNote === undefined && e.placeNote === undefined && e.birthplaceApprox === undefined;
  const wikiTitle = e.wikiTitle ?? e.wikiArticle;
  const source = e.sourceUrl
    ? src(e.sourceUrl)
    : pleiades
      ? src(`https://pleiades.stoa.org/places/${e.id.slice(2)}`)
      : wikiTitle
        ? src(wikiUrl(wikiTitle))
        : e.wikidataId
          ? src(`https://www.wikidata.org/wiki/${e.wikidataId}`)
          : undefined;

  const span = e.endYear !== undefined;
  const hedged = HEDGED.test(e.dateNote ?? '');
  // Each rule sets its level, its reason and what it means for the date, together.
  let level: EvidenceLevel;
  let why: string;
  let date: string;
  if (e.attestation === 'legendary') {
    level = 'legend';
    why = 'Known from stories, not from records made at the time.';
    date = 'Uncertain: see the notes below.';
  } else if (e.attestation === 'traditional') {
    level = 'debated';
    why = 'Dated by tradition, not by records made at the time.';
    date = 'Uncertain: see the notes below.';
  } else if (DISPUTED.test(notes)) {
    level = 'debated';
    why = 'Sources disagree about this record: its own note says so.';
    date = hedged || DISPUTED.test(e.dateNote ?? '') ? 'Uncertain: see “About the date”.' : span ? 'A recorded span of years.' : 'A recorded year.';
  } else if (pleiades) {
    level = 'supported';
    why = 'An ancient place from the Pleiades gazetteer: its dates are periods, not exact years.';
    date = 'An approximate period.';
  } else if (e.startYear < EARLY) {
    level = 'supported';
    why = 'Dated by archaeology or by later writers, so the year is approximate.';
    date = span ? 'An approximate span.' : 'An approximate year.';
  } else if (hedged) {
    level = 'supported';
    why = 'Well recorded, but its date is approximate: see “About the date”.';
    date = 'Approximate: see “About the date”.';
  } else if (e.birthplaceApprox) {
    level = 'supported';
    why = 'Well recorded, but the pin is approximate: the exact birthplace is not recorded.';
    date = 'A recorded year.';
  } else if (e.category === 'city' && e.startYear < CITY_FIRM) {
    level = 'supported';
    why = 'A real place; founding years this early are often traditional or approximate.';
    date = 'Often approximate for a founding this early.';
  } else {
    level = 'fact';
    why = 'Recorded history with a firm date.';
    date = span ? 'A recorded span of years.' : 'A recorded year.';
  }

  const place = level === 'legend'
    ? 'Where the stories place it: the point is not a finding.'
    : e.birthplaceApprox
    ? `Approximate: somewhere in ${e.birthplaceApprox}.`
    : e.placeNote
      ? 'Chosen to stand for it: see “Why it is shown here”.'
      : `${pleiades ? 'From the Pleiades gazetteer' : e.wikidataId ? 'From Wikidata' : 'Set for this record'}, ${pointPrecision(e.lat, e.lon)}.`;

  return { level, label: EVIDENCE_LABEL[level], why, date, place, ...(source ? { source } : {}), ...(provisional ? { provisional } : {}) };
}

/** The evidence for a curated ancient site (lib/types AncientSite). */
export function evidenceForSite(site: AncientSite): Evidence {
  const link = site.links[0];
  const source = link ? { label: link.label, url: link.url } : undefined;
  if (site.category === 'precursor-hypothesis') {
    return {
      level: 'theory',
      label: EVIDENCE_LABEL.theory,
      why: 'An idea most experts do not accept: the panel gives the mainstream view.',
      date: 'The date is part of the idea, not a finding.',
      place: `Where the idea places it, ${pointPrecision(site.lat, site.lon)}.`,
      ...(source ? { source } : {}),
    };
  }
  const early = site.builtYear < EARLY;
  return {
    level: early ? 'supported' : 'fact',
    label: EVIDENCE_LABEL[early ? 'supported' : 'fact'],
    why: early
      ? 'A real site, dated by archaeology, so the date is approximate.'
      : 'A real site with a recorded date.',
    date: early ? 'Approximate (from archaeology).' : 'A recorded date.',
    place: `The site, ${pointPrecision(site.lat, site.lon)}.`,
    ...(source ? { source } : {}),
  };
}

/** The evidence for a curated battle (public/data/battles.json). */
export function evidenceForBattle(b: Battle): Evidence {
  const link = b.links[0];
  const source = link ? { label: link.label, url: link.url } : undefined;
  const early = b.year < EARLY;
  return {
    level: early ? 'supported' : 'fact',
    label: EVIDENCE_LABEL[early ? 'supported' : 'fact'],
    why: early
      ? 'Known from ancient accounts, so details and the year may be approximate.'
      : 'Recorded history. Casualty figures are estimates.',
    date: early ? 'Approximate (ancient accounts).' : 'A recorded date.',
    place: `The battlefield, ${pointPrecision(b.lat, b.lon)}.`,
    ...(source ? { source } : {}),
  };
}

/** The short text for the globe's hover bubble, or null when it should wait for the detail. */
export function hoverEvidence(ev: Evidence): string | null {
  if (ev.provisional && (ev.level === 'fact' || ev.level === 'supported')) return null;
  return `${EVIDENCE_MARK[ev.level]} ${ev.label}`;
}
