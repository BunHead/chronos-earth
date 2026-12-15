/**
 * eventVisibility.ts — which events the globe may draw at a given year.
 *
 * Moved out of components/Globe.tsx unchanged so the loader (buckets.ts) and its
 * tests can prove that every marker the globe could draw sits in a bucket the app
 * has fetched. Globe.tsx imports it from here.
 */
import type { TimelineEvent } from './types';

/** A year slice this wide around the playhead safely contains every event that
 * eventVisibleAt could keep on screen — its widest window is ±150 years, and
 * the deep-time age-stretch multiplies that by at most 30 (= 4,500). We query a
 * touch beyond, then apply the exact test. So the index narrows without ever
 * dropping a visible event. */
export const EVENT_QUERY_SPAN = 5000;

/** Whether an event is "current" — visible for as long as its real effects
 * last, not a fixed window either side. A battle shows for its moment; a
 * disaster for its duration (or a short aftermath); a person for a lifetime
 * after their birth; cities and monuments are sparse milestones, so they keep
 * a generous window. Deep-past events get their windows stretched with age —
 * the snapshots of history are coarser back then, and the map would otherwise
 * be empty. */
export function eventVisibleAt(ev: TimelineEvent, year: number): boolean {
  // Records get sparser the further back we go: widen windows with age so a
  // 3000 BCE view still has something to show (×1 in modern times, up to ×30).
  const age = Math.min(30, Math.max(1, -ev.startYear / 300));
  const from = ev.startYear;
  if (ev.category === 'battle') {
    // Famous battles linger (Hastings stays findable); skirmishes pass quickly.
    const linger = 3 + 9 * Math.min(1, (ev.notability ?? 0) / 350);
    return year >= from && year <= from + linger * age;
  }
  if (ev.category === 'disaster') {
    const until = ev.endYear !== undefined ? ev.endYear + 2 : from + 5 * age;
    return year >= from && year <= until;
  }
  // People show only while alive: birth → death when known, else a lifetime.
  if (ev.category === 'person') {
    return year >= from && year <= (ev.endYear ?? from + 85 * age);
  }
  // Treaties & agreements: they take effect at signing and matter for
  // generations after — but never before.
  if (ev.category === 'event') return year >= from && year <= from + 120 * age;
  // A PLACE DOES NOT STOP EXISTING 150 YEARS AFTER IT WAS FOUNDED.
  //
  // Cities and monuments used to share the symmetric window below, and the
  // consequence was quietly absurd: Washington DC (founded 1790) vanished from
  // the globe in 1940, Melbourne in 1985, Perth in 1979. At 2026 only 2,763 of
  // 18,316 cities were visible — 15% — and 120 cities with 180+ sitelinks were
  // missing, Carthage and Timbuktu and Cusco and Tenochtitlan among them. The
  // Captain reported the symptom twice before the cause turned up: first that
  // Melbourne and Perth "took a while to even show", then that he could not
  // find Washington DC.
  //
  // The rule was right for a MOMENT and wrong for a THING. A discovery happens
  // and recedes; a city is founded and then it is there. So a place is visible
  // from its founding onward, and stops only when the record says it stopped —
  // which is what `endYear` already means.
  if (ev.category === 'city' || ev.category === 'monument') {
    return year >= from && (ev.endYear === undefined || year <= ev.endYear);
  }
  // Milestones that really are moments (discoveries, inventions…): wide
  // symmetric window, or their whole span when they have one.
  return (
    Math.abs(from - year) <= 150 * age ||
    (ev.endYear !== undefined && year >= from && year <= ev.endYear)
  );
}
