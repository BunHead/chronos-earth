import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { TimelineEvent } from './types';

const file = new URL('../../public/data/imported/events.json', import.meta.url);
const { events } = JSON.parse(readFileSync(file, 'utf8')) as { events: TimelineEvent[] };

function duplicates(keys: Iterable<string>): string[] {
  const seen = new Set<string>();
  const repeated = new Set<string>();
  for (const key of keys) {
    if (seen.has(key)) repeated.add(key);
    seen.add(key);
  }
  return [...repeated].sort();
}

function distanceM(a: TimelineEvent, b: TimelineEvent): number {
  const radians = Math.PI / 180;
  const h = Math.sin((b.lat - a.lat) * radians / 2) ** 2 +
    Math.cos(a.lat * radians) * Math.cos(b.lat * radians) *
    Math.sin((b.lon - a.lon) * radians / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(Math.min(1, h)));
}

function nearbyNames() {
  const byName = new Map<string, TimelineEvent[]>();
  const pairs: string[] = [];
  for (const row of events) {
    const name = row.name.trim().toLowerCase();
    const prior = byName.get(name) ?? [];
    for (const other of prior) {
      if (distanceM(row, other) <= 100) pairs.push([row.id, other.id].sort().join(' / '));
    }
    prior.push(row);
    byName.set(name, prior);
  }
  return pairs.sort();
}

describe('shipped events', () => {
  it('has nonempty unique record IDs and unique explicit Wikidata IDs', () => {
    expect(events.length).toBeGreaterThan(0);
    const ids = events.map(({ id }) => id);
    expect(ids.filter((id) => !id?.trim())).toEqual([]);
    expect(duplicates(ids)).toEqual([]);
    expect(duplicates(events.flatMap(({ wikidataId }) =>
      wikidataId ? [wikidataId.trim().toUpperCase()] : []))).toEqual([]);
  });

  it('has finite, in-range coordinates and finite years in chronological order', () => {
    expect(events.filter(({ lat, lon }) =>
      !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180
    ).map(({ id }) => id)).toEqual([]);
    expect(events.filter(({ startYear, endYear }) =>
      !Number.isFinite(startYear) || (endYear != null && (!Number.isFinite(endYear) || startYear > endYear))
    ).map(({ id }) => id)).toEqual([]);
  });

  // Established counts at 8645a4ba. Lower counts pass, along with existing
  // records that need individual historical review before editing or merging.
  it('does not grow the backlog of curated pins missing both sourceUrl and dateNote', () => {
    const missing = events.filter(({ id, sourceUrl, dateNote }) =>
      id.startsWith('cur-') && !sourceUrl?.trim() && !dateNote?.trim()).map(({ id }) => id).sort();
    if (process.env.CHRONOS_REPORT_EVENT_DEBT === '1') console.log('Missing evidence:', missing.join(', '));
    expect(missing.length, `Review these curated IDs: ${missing.join(', ')}`).toBeLessThanOrEqual(244);
  });

  it('does not grow the backlog of same-name pairs within 100 metres', () => {
    const pairs = nearbyNames();
    if (process.env.CHRONOS_REPORT_EVENT_DEBT === '1') console.log('Nearby pairs:', pairs.join(', '));
    expect(pairs.length, `Review these pairs before treating them as duplicates: ${pairs.join(', ')}`)
      .toBeLessThanOrEqual(323);
  });
});
