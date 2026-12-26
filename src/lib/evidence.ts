/**
 * Evidence labels: how sure is what a pin or panel tells you? (master plan
 * P1, "Improve the evidence people see", docs/audit/master-plan-2026-12.md).
 *
 * THE RULE (Data's review of PR #235): a label says only what the record
 * ITSELF says. A missing note, or wording that matches nothing, is not
 * evidence of anything, so it gives "Not yet checked", never "Fact". And a
 * number's decimal places are not a location's accuracy.
 *
 *   Theory          a curated "precursor hypothesis" site (Atlantis and the
 *                   like): the panel also gives the mainstream view.
 *   Legend          attestation 'legendary': known from story.
 *   Debated         attestation 'traditional', or the record's own words say
 *                   sources disagree, or that it is not sure the thing was
 *                   real or where it was (the Hanging Gardens).
 *   Well supported  the record dates it, and says the date is approximate
 *                   ("about", "c. 600 BCE"), or it is a place from the
 *                   Pleiades gazetteer (dates there are periods).
 *   Fact            the record gives an exact date (a day, month and year),
 *                   or says it is recorded to the year or the day.
 *   Not yet checked anything else: the record does not say how certain it is.
 *
 * Until a record's detail (its notes) has loaded, there is NO label at all
 * (lib/detail.ts detailLoaded): the panel rebuilds when it lands. Lite-safe: a
 * few string tests when a panel opens, no fetch of its own, no per-pin work.
 */
import { detailLoaded } from './detail';
import type { AncientSite, Battle, TimelineEvent } from './types';

export type EvidenceLevel = 'fact' | 'supported' | 'debated' | 'theory' | 'legend' | 'unrated';

export interface Evidence {
  level: EvidenceLevel;
  /** The short label: "Fact", "Well supported", "Debated", "Theory", "Legend", "Not yet checked". */
  label: string;
  /** One plain sentence: why this label. */
  why: string;
  /** How exact the date is, in words, from the record. */
  date: string;
  /** Where the map point comes from and how accurate it is, from the record. */
  place: string;
  /** Where to check it. */
  source?: { label: string; url: string };
}

export const EVIDENCE_LABEL: Record<EvidenceLevel, string> = {
  fact: 'Fact',
  supported: 'Well supported',
  debated: 'Debated',
  theory: 'Theory',
  legend: 'Legend',
  unrated: 'Not yet checked',
};

/** A small shape for each level, so the label never relies on colour alone. */
export const EVIDENCE_MARK: Record<EvidenceLevel, string> = {
  fact: '●',
  supported: '◐',
  debated: '◇',
  theory: '?',
  legend: '✎',
  unrated: '○',
};

/** The record's own words saying sources disagree, or that it may not be real or where it is said to be. */
const DISPUTED =
  /\b(disputed|debated|contested|controvers\w*|scholars disagree|sources disagree|sources differ|some say|others say|no consensus|uncertain whether|may never have|nobody is sure|no one is sure|least certain|most uncertain|no trace has been found)\b|\b\d{3,4} or \d{3,4}\b/i;
/** The record's own words saying a date is approximate. */
const HEDGED =
  /\b(about|around|approximately|approximate|probably|possibly|perhaps|estimated|uncertain|unknown|traditionally|some sources|may have|circa|roughly|or later|or earlier|not known)\b|\bc\.\s?\d/i;
/** The record's own words saying the map point is approximate or not exact. */
const PLACE_APPROX =
  /\b(the pin is approximate|pin is only|approximate(ly)? (location|position|site|place)|exact (site|location|place|position|spot) (is |was )?(not known|unknown|uncertain|lost)|(site|location|position) is (uncertain|unknown|disputed)|somewhere (in|near))\b/i;
/** Hedge words that, placed just before the pin's year, say that year is approximate. */
const HEDGE_BEFORE = /\b(about|around|approximately|probably|possibly|perhaps|estimated|traditionally|roughly|circa|c\.|in or about)\s*$/i;
/** The note saying outright that the year it gives the pin is approximate. */
const YEAR_HEDGED = /\b(the|this) (year|date)( here| shown)? is (approximate|uncertain|a guess|not certain)\b/i;

/**
 * Does the record's own note say THE PIN'S YEAR is approximate? Only a hedge
 * tied to that year counts ("about 1250", "c. 2,700 BC", "the year here is
 * approximate"): an "about" for something else in the note (Troy: a flute
 * "about 2,800 years old") says nothing about the date shown (Data, PR #235).
 */
export function hedgedForYear(note: string | undefined, startYear: number): boolean {
  if (!note) return false;
  if (YEAR_HEDGED.test(note)) return true;
  const y = String(Math.abs(startYear));
  const forms = [y, y.length >= 4 ? Number(y).toLocaleString('en-GB') : y];
  for (const f of new Set(forms)) {
    const re = new RegExp(`(?<![\\d,])${f.replace(',', '\\,')}(?![\\d,])`, 'g');
    for (let m = re.exec(note); m; m = re.exec(note)) {
      if (HEDGE_BEFORE.test(note.slice(Math.max(0, m.index - 24), m.index))) return true;
    }
  }
  return false;
}

/** The record's own words saying the date is recorded firmly. */
const RECORDED = /\brecorded to the (day|year)\b/i;
const MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December';
/** An exact date: "14 October 1066" or "October 14, 1066". */
const FULL_DATE = new RegExp(`\\b(\\d{1,2} (${MONTHS}) (\\d{1,4})|(${MONTHS}) \\d{1,2},? (\\d{1,4}))\\b`);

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

/**
 * The year an exact date in `text` names, if any. "1 January" alone is NOT
 * taken as exact: Wikidata writes a year-only date that way, and it turns up
 * about twice as often as chance would give (0.48% of full birth dates, not
 * 0.27%), so a real New Year's Day birthday cannot be told from a year.
 */
function exactYear(text: string | undefined): number | null {
  const m = text ? FULL_DATE.exec(text) : null;
  if (!m) return null;
  if (/^1 January\b|^January 1\b/.test(m[0])) return null;
  return Number(m[3] ?? m[5]);
}

/** How many decimal places a coordinate was given to. */
function decimals(n: number): number {
  const s = String(n);
  const i = s.indexOf('.');
  return i < 0 ? 0 : s.length - i - 1;
}

/**
 * The map point's RESOLUTION: the size of the step its decimal places can
 * show. This is not how accurate the location is; the wording says so.
 */
export function pointResolution(lat: number, lon: number): string {
  const d = Math.min(decimals(lat), decimals(lon));
  if (d >= 3) return 'about 100 m or finer';
  if (d === 2) return 'about 1 km';
  if (d === 1) return 'about 10 km';
  return 'about 100 km';
}

/** The place line when the record says nothing about its location's accuracy. */
const unstatedPlace = (lat: number, lon: number, from: string) =>
  `${from}, given to ${pointResolution(lat, lon)}. The record does not say how accurate it is.`;

/**
 * The evidence for an imported or curated event row, or null while its detail
 * (its notes) has not loaded: no label is better than a wrong one.
 */
export function evidenceForEvent(e: TimelineEvent): Evidence | null {
  if (!detailLoaded(e)) return null;
  const pleiades = /^pl\d+$/.test(e.id);
  // A person's birth string can carry alternatives too ("1216 or 1217").
  const notes = [e.dateNote, e.placeNote, e.category === 'person' ? e.born : undefined].filter(Boolean).join(' ');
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
  // A hedge counts only when it is about the year the pin shows.
  const hedged = hedgedForYear(e.dateNote, e.startYear);
  // An exact date in the record itself, for the year the pin stands at.
  const exact = [e.dateNote, e.category === 'person' ? e.born : undefined].some((t) => exactYear(t) === e.startYear);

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
    why = 'Its own note says sources disagree.';
    date = 'Uncertain: see “About the date”.';
  } else if (pleiades) {
    level = 'supported';
    why = 'An ancient place from the Pleiades gazetteer, a scholarly record: its dates are periods.';
    date =
      e.dateApprox === 'description'
        ? 'Approximate: from its description, see “About the date”.'
        : e.dateApprox
          ? 'Approximate: a period, not an exact year. See “About the date”.'
          : 'A period, not an exact year.';
  } else if (hedged) {
    level = 'supported';
    why = 'Its own note dates it, and says the date is approximate.';
    date = 'Approximate: see “About the date”.';
  } else if (exact || RECORDED.test(e.dateNote ?? '')) {
    level = 'fact';
    why = 'Its own record gives the date exactly.';
    date = exact ? 'Exact: the record gives the day.' : `Recorded to the ${/recorded to the day/i.test(e.dateNote ?? '') ? 'day' : 'year'}.`;
  } else {
    level = 'unrated';
    why = 'The record does not say how certain it is yet. Check the source.';
    date = 'The record does not say how exact the date is.';
  }

  const place =
    level === 'legend'
      ? 'Where the stories place it: the point is not a finding.'
      : e.birthplaceApprox
        ? `Approximate: somewhere in ${e.birthplaceApprox}.`
        : e.placeNote
          ? 'Chosen to stand for it: see “Why it is shown here”.'
          : PLACE_APPROX.test(notes)
            ? 'Approximate: its own note says so.'
            : unstatedPlace(e.lat, e.lon, pleiades ? 'From the Pleiades gazetteer' : e.wikidataId ? 'From Wikidata' : 'Set for this record');

  return { level, label: EVIDENCE_LABEL[level], why, date, place, ...(source ? { source } : {}) };
}

/** The evidence for a curated ancient site (lib/types AncientSite). */
export function evidenceForSite(site: AncientSite): Evidence {
  const link = site.links[0];
  const source = link ? { label: link.label, url: link.url } : undefined;
  const text = [site.consensusSummary, site.significance, ...site.keyFacts].join(' ');
  const placeApprox = PLACE_APPROX.test(text);
  const place = placeApprox
    ? 'Approximate: its own record says so.'
    : `The site, given to ${pointResolution(site.lat, site.lon)}. The record does not say how accurate it is.`;
  const base = { ...(source ? { source } : {}) };
  if (site.category === 'precursor-hypothesis') {
    return {
      level: 'theory', label: EVIDENCE_LABEL.theory,
      why: 'An idea most experts do not accept: the panel gives the mainstream view.',
      date: 'The date is part of the idea, not a finding.',
      place: 'Where the idea places it: the point is not a finding.',
      ...base,
    };
  }
  if (DISPUTED.test(text)) {
    return {
      level: 'debated', label: EVIDENCE_LABEL.debated,
      why: 'Its own record says it is not certain the place was real, or where it stood.',
      date: `${site.builtYearLabel}: uncertain, see the notes.`,
      place: 'Uncertain: its own record says so.',
      ...base,
    };
  }
  if (HEDGED.test(site.builtYearLabel)) {
    return {
      level: 'supported', label: EVIDENCE_LABEL.supported,
      why: 'Its own record dates it, and says the date is approximate.',
      date: `Approximate: ${site.builtYearLabel}.`,
      place,
      ...base,
    };
  }
  return {
    level: 'unrated', label: EVIDENCE_LABEL.unrated,
    why: 'The record does not say how certain it is yet. Check the source.',
    date: 'The record does not say how exact the date is.',
    place,
    ...base,
  };
}

/** The evidence for a curated battle (public/data/battles.json). */
export function evidenceForBattle(b: Battle): Evidence {
  const link = b.links[0];
  const source = link ? { label: link.label, url: link.url } : undefined;
  const text = [b.outcome, b.significance].join(' ');
  const place = PLACE_APPROX.test(text)
    ? 'Approximate: its own record says so (see the outcome).'
    : `The battlefield, given to ${pointResolution(b.lat, b.lon)}. The record does not say how accurate it is.`;
  const base = { place, ...(source ? { source } : {}) };
  if (DISPUTED.test(text)) {
    return {
      level: 'debated', label: EVIDENCE_LABEL.debated,
      why: 'Its own record says sources disagree.', date: `${b.dateLabel}: see the notes.`, ...base,
    };
  }
  if (HEDGED.test(b.dateLabel)) {
    return {
      level: 'supported', label: EVIDENCE_LABEL.supported,
      why: 'Its own record dates it, and says the date is approximate.', date: `Approximate: ${b.dateLabel}.`, ...base,
    };
  }
  // A day in the date label ("14 October 1066", "4 – 8 May 1942") is an exact date.
  if (new RegExp(`\\b\\d{1,2}\\b[^,;]*\\b(${MONTHS})\\b`).test(b.dateLabel)) {
    return {
      level: 'fact', label: EVIDENCE_LABEL.fact,
      why: 'Its own record gives the dates exactly. Casualty figures are estimates.', date: `Exact: ${b.dateLabel}.`, ...base,
    };
  }
  return {
    level: 'unrated', label: EVIDENCE_LABEL.unrated,
    why: 'The record does not say how certain it is yet. Check the source.',
    date: `${b.dateLabel}: the record does not say how exact.`, ...base,
  };
}

/** The short text for the globe's hover bubble, or null: only a label the record supports. */
export function hoverEvidence(ev: Evidence | null): string | null {
  if (!ev || ev.level === 'unrated') return null;
  return `${EVIDENCE_MARK[ev.level]} ${ev.label}`;
}
