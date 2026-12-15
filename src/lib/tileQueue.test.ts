import { describe, expect, it } from 'vitest';
import { MAX_TILE_FETCHES, cellCentre, createTileScheduler, sortTilesByDistance, type TileRef } from './tileQueue';
import type { TimelineEvent } from './types';

const ev = (id: string) => ({ id }) as unknown as TimelineEvent;

/** A loader whose requests stay open until the test settles them. */
function manualLoader() {
  const open = new Map<string, () => void>();
  let running = 0;
  let peak = 0;
  const started: string[] = [];
  const load = (t: TileRef) => {
    const key = `${t.cell}#${t.bucket}`;
    started.push(key);
    running++;
    peak = Math.max(peak, running);
    return new Promise<TimelineEvent[]>((resolve) => {
      open.set(key, () => { running--; resolve([ev(key)]); });
    });
  };
  const settle = async (key: string) => { open.get(key)?.(); open.delete(key); await Promise.resolve(); await Promise.resolve(); };
  return { load, started, settle, open, peak: () => peak };
}

const tiles = (n: number): TileRef[] => Array.from({ length: n }, (_, i) => ({ cell: `${i}|0`, bucket: 18 }));

describe('tile scheduler', () => {
  it('never runs more than MAX_TILE_FETCHES at once and drains the queue', async () => {
    expect(MAX_TILE_FETCHES).toBe(6);
    const m = manualLoader();
    const got: string[] = [];
    const s = createTileScheduler(m.load, (evs) => got.push(...evs.map((e) => e.id)));
    s.enqueue(tiles(20));
    expect(s.stats()).toEqual({ pending: 14, inFlight: 6 });
    for (let i = 0; i < 20; i++) await m.settle(m.started[i] ?? '');
    for (let i = 0; i < 20; i++) await m.settle(m.started[i] ?? '');
    expect(m.peak()).toBe(6);
    expect(got.length).toBe(20);
    expect(s.stats()).toEqual({ pending: 0, inFlight: 0 });
  });

  it('starts tiles in the order given and drops the ones not started when the view changes', async () => {
    const m = manualLoader();
    const s = createTileScheduler(m.load, () => undefined);
    s.enqueue(tiles(10));
    expect(m.started).toEqual(tiles(6).map((t) => `${t.cell}#${t.bucket}`));
    const dropped = s.dropPending();
    expect(dropped.map((t) => t.cell)).toEqual(['6|0', '7|0', '8|0', '9|0']); // never started: un-marked by the caller
    for (const k of [...m.open.keys()]) await m.settle(k);
    expect(m.started.length).toBe(6); // nothing stale was fetched after the drop
  });

  it('keeps a failing load from wedging the queue', async () => {
    let calls = 0;
    const s = createTileScheduler(
      () => { calls++; return Promise.reject(new Error('boom')); },
      () => undefined,
      2,
    );
    s.enqueue(tiles(5));
    await new Promise((r) => setTimeout(r, 10));
    expect(calls).toBe(5);
  });
});

describe('tile ordering', () => {
  it('reads a cell key back to its centre (mirrors cellKey)', () => {
    expect(cellCentre('5|0')).toEqual({ lat: 55, lon: 5 }); // 50-60N, 0-10E
    expect(cellCentre('5|35')).toEqual({ lat: 55, lon: -5 }); // 10W-0
    expect(cellCentre('-1|18')).toEqual({ lat: -5, lon: -175 });
  });

  it('puts the cells nearest the view centre first, and the era nearest the playhead within a cell', () => {
    const t: TileRef[] = [
      { cell: '-3|20', bucket: 18 }, // far (Southern hemisphere)
      { cell: '5|0', bucket: 14 }, // London cell, older era
      { cell: '5|0', bucket: 18 }, // London cell, nearest era
      { cell: '4|0', bucket: 18 }, // next door
    ];
    const order = sortTilesByDistance(t, { lat: 55, lon: 5 }, 18).map((x) => `${x.cell}#${x.bucket}`);
    expect(order).toEqual(['5|0#18', '5|0#14', '4|0#18', '-3|20#18']);
  });

  it('measures across the date line the short way', () => {
    const order = sortTilesByDistance(
      [{ cell: '0|1', bucket: 1 }, { cell: '0|17', bucket: 1 }],
      { lat: 5, lon: 179 },
      1,
    );
    expect(order[0].cell).toBe('0|17'); // 170-180E is nearer 179E than 10-20E
  });
});
