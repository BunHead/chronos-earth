/**
 * The pre-dinosaur life batch (scripts/add-palaeozoic-life.mjs): 23 genera
 * from the Cambrian to the Permian, each in fauna.json exactly as the script
 * lists it, at its find site, with a drift track across its whole range, so
 * the marker stands on the right continent whichever way the timeline moves.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PALAEOZOIC_LIFE } from '../../scripts/add-palaeozoic-life.mjs';
import { ERAS, OLDEST_BP } from './timeScale';
import { trackPos } from './faunaTrack';
import { faunaToPanel } from './panel';
import type { Fauna } from './types';

interface Row {
  id: string; name: string; emoji: string; wikidata: string; locality: string;
  lat: number; lon: number; fromMa: number; toMa: number; region: string; wiki: string; blurb: string;
}
const rows = PALAEOZOIC_LIFE as Row[];
const fauna: (Fauna & { wikidata?: string })[] = JSON.parse(
  readFileSync(join(__dirname, '..', '..', 'public', 'data', 'fauna.json'), 'utf8'),
).fauna;
const byId = new Map(fauna.map((f) => [f.id, f]));
const PERIODS = ['Cambrian', 'Ordovician', 'Silurian', 'Devonian', 'Carboniferous', 'Permian'];
const TRIASSIC_MA = 251.9;

describe('pre-dinosaur life batch', () => {
  it('is in fauna.json exactly as the script lists it', () => {
    expect(rows.length).toBe(23);
    for (const { locality, ...row } of rows) {
      expect(locality, row.id).toMatch(/^Q\d+$/);
      const f = byId.get(row.id);
      expect(f, row.id).toBeTruthy();
      const { track, ...stored } = f!;
      expect(stored, row.id).toEqual(row);
      expect(track?.length, row.id).toBeGreaterThan(0);
    }
  });

  it('Q-ids are unique across the whole prehistoric layer', () => {
    for (const r of rows) {
      expect(r.wikidata, r.id).toMatch(/^Q\d+$/);
      expect(fauna.filter((f) => f.wikidata === r.wikidata).map((f) => f.id), r.id).toEqual([r.id]);
    }
  });

  it('lives before the dinosaurs and inside the timeline', () => {
    for (const r of rows) {
      expect(r.fromMa, r.id).toBeGreaterThan(r.toMa);
      expect(r.fromMa, r.id).toBeLessThanOrEqual(OLDEST_BP / 1e6);
      expect(r.toMa, r.id).toBeGreaterThanOrEqual(TRIASSIC_MA);
      expect(Math.abs(r.lat), r.id).toBeLessThanOrEqual(90);
      expect(Math.abs(r.lon), r.id).toBeLessThanOrEqual(180);
      expect(r.blurb.length, r.id).toBeLessThan(260);
    }
  });

  it('fills every Palaeozoic period with at least five kinds of life', () => {
    for (const name of PERIODS) {
      const era = ERAS.find((e) => e.name === name)!;
      const alive = fauna.filter((f) => f.fromMa * 1e6 > era.endBP && f.toMa * 1e6 < era.startBP);
      expect(alive.length, name).toBeGreaterThanOrEqual(5);
    }
  });

  it('includes plants as well as animals: first land plants, first trees, coal forests, Gondwana', () => {
    for (const id of ['cooksonia', 'aglaophyton', 'wattieza', 'lepidodendron', 'glossopteris']) {
      expect(byId.has(id), id).toBe(true);
    }
  });

  it('tracks each row across its whole range, on the planet', () => {
    for (const r of rows) {
      const track = byId.get(r.id)!.track;
      const times = track.map((p) => p.ma);
      expect(Math.min(...times), r.id).toBe(r.toMa);
      expect(Math.max(...times), r.id).toBe(r.fromMa);
      for (const p of track) {
        expect(Math.abs(p.lon), r.id).toBeLessThanOrEqual(180);
        expect(Math.abs(p.lat), r.id).toBeLessThanOrEqual(90);
      }
    }
  });

  it('stands on the drifted plates, not the modern map', () => {
    // A track that only repeats today's point would be a stub. Every site has
    // moved by more than a degree; most by tens of degrees. (Gogo, Australia,
    // really did sit within a few degrees of today's point at 380 Ma.)
    const moved = rows.map((r) => {
      const [lon, lat] = trackPos(byId.get(r.id)!, (r.fromMa + r.toMa) / 2);
      return Math.abs(lon - r.lon) + Math.abs(lat - r.lat);
    });
    rows.forEach((r, i) => expect(moved[i], r.id).toBeGreaterThan(1));
    expect(moved.filter((d) => d > 10).length).toBeGreaterThanOrEqual(rows.length - 2);
  });

  it('shares one track per quarry: the Burgess Shale animals stand together', () => {
    const ids = ['marrella', 'pikaia', 'anomalocaris', 'hallucigenia', 'opabinia'];
    const at = ids.map((id) => trackPos(byId.get(id)!, 507));
    for (const [lon, lat] of at) {
      expect(Math.abs(lon - at[0][0]), String([lon, lat])).toBeLessThan(1);
      expect(Math.abs(lat - at[0][1]), String([lon, lat])).toBeLessThan(1);
    }
  });

  it('flies the panel to where the marker stands at the moment shown', () => {
    const dimetrodon = byId.get('dimetrodon')!;
    const fly = faunaToPanel(dimetrodon, 285).fly!;
    expect([fly.lon, fly.lat]).toEqual(trackPos(dimetrodon, 285));
    // Outside its range it clamps to the range, never the modern spot.
    expect(faunaToPanel(dimetrodon, 10).fly).toMatchObject({ lon: trackPos(dimetrodon, dimetrodon.toMa)[0] });
    // With no moment given, the middle of its range (where a search pick lands).
    const mid = (dimetrodon.fromMa + dimetrodon.toMa) / 2;
    expect([faunaToPanel(dimetrodon).fly!.lon, faunaToPanel(dimetrodon).fly!.lat]).toEqual(trackPos(dimetrodon, mid));
  });
});

describe('trackPos', () => {
  const f = { lon: 10, lat: 10, fromMa: 30, toMa: 10, track: [
    { ma: 10, lon: 170, lat: 0 }, { ma: 30, lon: -170, lat: 20 },
  ] };
  it('interpolates, clamps at the ends, and takes the short way over the dateline', () => {
    expect(trackPos(f, 5)).toEqual([170, 0]);
    expect(trackPos(f, 40)).toEqual([-170, 20]);
    const [lon, lat] = trackPos(f, 25);
    expect(lat).toBeCloseTo(15);
    expect(lon).toBeCloseTo(-175); // 170 -> 185 -> wrapped
  });
  it('uses the modern point without a track', () => {
    expect(trackPos({ lon: 1, lat: 2, fromMa: 3, toMa: 1 }, 2)).toEqual([1, 2]);
  });
});
