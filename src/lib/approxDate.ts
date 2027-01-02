/**
 * approxDate.ts: which dates are approximate, and how the card says so.
 *
 * Pleiades dates a place by period, not by year, so its "750 BCE" means "in the
 * Archaic period, which starts about then". Spencer's rule: a rounded or
 * century-only year is fine when the real one is unknown, as long as the card
 * says it is approximate. So the year gets a "c." and "About the date" says why.
 */
import { detailLoaded } from './detail';
import type { TimelineEvent } from './types';

type Dated = Pick<TimelineEvent, 'id' | 'cell' | 'startYear' | 'dateApprox' | 'dateBasis' | 'dateNote'>;

/**
 * Why this row's date is approximate, or undefined. The flag is in the lazy
 * detail, so until that lands a Pleiades row counts as period-dated: a "c." that
 * goes away is better than a false exact year.
 */
export function approxBasis(e: Dated): TimelineEvent['dateApprox'] {
  if (e.dateApprox) return e.dateApprox;
  return /^pl\d+$/.test(e.id) && !detailLoaded(e) ? 'period' : undefined;
}

/** A hand-written note that already says the year is not exact. */
const ALREADY_SAID = /not (precisely|exactly) dated|not an exact|\bnot known\b|\bapproximate|only the start of/i;

/** The "About the date" text: the row's own note, plus the approximate notice when it is needed. */
export function dateNoteFor(e: Dated): string | undefined {
  const basis = e.dateApprox;
  if (!basis || (e.dateNote && ALREADY_SAID.test(e.dateNote))) return e.dateNote;
  const why =
    basis === 'description' && e.dateBasis
      ? `This date is approximate. The exact year is not known. Pleiades describes this place with the words “${e.dateBasis}”, and the year shown is the closest fit to that.`
      : 'This date is approximate. The exact year is not known. The Pleiades gazetteer dates places by period, and the year shown is when the earliest period recorded here begins.';
  return e.dateNote ? `${why} ${e.dateNote}` : why;
}
