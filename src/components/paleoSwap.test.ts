import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as Cesium from 'cesium';
import * as renderLease from '../lib/renderLease';

vi.mock('../lib/renderTier', async (original) => ({
  ...await original<typeof import('../lib/renderTier')>(),
  mayWorkAhead: () => true,
}));
import { PaleoController } from './paleo';

// The modern-Earth / deep-time swap (satellite imagery off, ocean base colour
// on) should happen once each time the playhead crosses 4 Mya — not on every
// playback tick.

function fakeViewer() {
  let baseColorWrites = 0;
  const globe = {
    set baseColor(_c: unknown) {
      baseColorWrites++;
    },
  };
  const viewer = {
    isDestroyed: () => false,
    scene: { globe },
    imageryLayers: new Cesium.ImageryLayerCollection(),
  } as unknown as Cesium.Viewer;
  return { viewer, writes: () => baseColorWrites };
}

/** A modern layer that counts how often its `show` is written. */
function countingLayer() {
  let shown = true;
  let writes = 0;
  return {
    get show() {
      return shown;
    },
    set show(v: boolean) {
      shown = v;
      writes++;
    },
    writes: () => writes,
  };
}

const flush = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};

describe('deep-time imagery swap', () => {
  beforeEach(() => {
    vi.stubGlobal('window', {
      location: { search: '?livingGlobe=0' },
      setTimeout: () => 1,
      clearTimeout: () => {},
    });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: true, json: async () => ({ frames: [{ timeMa: 5, file: 'x.webp' }] }) })),
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('swaps only when the 4 Mya threshold is crossed', async () => {
    const frames = vi.spyOn(renderLease, 'requestFrame');
    const { viewer, writes } = fakeViewer();
    const paleo = new PaleoController(viewer, '/', false);
    await flush();
    const layer = countingLayer();
    const modern = [layer] as unknown as Cesium.ImageryLayer[];

    // Playing forward through modern time: one swap at the first tick only.
    for (let ma = 3.0; ma > 0.01; ma -= 0.01) paleo.update(ma, modern);
    expect(writes()).toBe(1);
    expect(layer.writes()).toBe(1);
    expect(frames).toHaveBeenCalledTimes(1);
    expect(layer.show).toBe(true);

    // Scrub back into deep time and play there: one more swap.
    for (let ma = 6; ma > 4.5; ma -= 0.01) paleo.update(ma, modern);
    expect(writes()).toBe(2);
    expect(layer.show).toBe(false);

    // And back out again: one more.
    paleo.update(2.6, modern);
    paleo.update(2.5, modern);
    expect(writes()).toBe(3);
    expect(layer.show).toBe(true);
    expect(frames).toHaveBeenCalledTimes(3);
  });

  it('keeps modern satellite visible while the first paleo map loads', async () => {
    window.location.search = '';
    vi.stubGlobal('document', { documentElement: { hasAttribute: () => false } });
    const { viewer, writes } = fakeViewer();
    const paleo = new PaleoController(viewer, '/', false);
    await flush();
    const satellite = countingLayer();
    const modern = [countingLayer(), satellite] as unknown as Cesium.ImageryLayer[];
    paleo.update(2, modern);
    paleo.update(5, modern);
    expect(satellite.show).toBe(true);
    expect(writes()).toBe(1);
  });

  it('primes the startup pair and warms one younger Lite map without showing it', async () => {
    window.location.search = '';
    vi.stubGlobal('document', { documentElement: { hasAttribute: () => false } });
    const pendingTimers: Array<() => void> = [];
    window.setTimeout = (fn: () => void) => pendingTimers.push(fn);
    window.setInterval = () => 1;
    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      json: async () => ({
        frames: [5, 10, 15, 20].map((timeMa) => ({ timeMa, file: `${timeMa}.webp` })),
      }),
    })));
    const provider = () => new Cesium.SingleTileImageryProvider({ url: 'test', tileWidth: 1, tileHeight: 1 });
    const load = vi.spyOn(Cesium.SingleTileImageryProvider, 'fromUrl').mockImplementation(async () => provider());
    const { viewer } = fakeViewer();
    const paleo = new PaleoController(viewer, '/', true);
    paleo.update(19, []);
    await flush();

    expect(load.mock.calls.map(([url]) => url)).toEqual([
      '/data/paleo-relief/15.webp', '/data/paleo-relief/20.webp',
    ]);
    expect(viewer.imageryLayers.length).toBe(2);
    expect(viewer.imageryLayers.get(1).alpha).toBe(1 - Number.EPSILON);
    expect(pendingTimers).toHaveLength(1);
    pendingTimers.shift()?.();
    await flush();
    expect(load.mock.calls[2]?.[0]).toBe('/data/paleo-relief/10.webp');
    expect(viewer.imageryLayers.length).toBe(3);
    expect(viewer.imageryLayers.get(0).show).toBe(true);
    expect(viewer.imageryLayers.get(0).alpha).toBe(0);

    paleo.setPlaying(true);
    paleo.update(12.5, []);
    expect(viewer.imageryLayers.get(2).alpha).toBeCloseTo(0.5);
    expect(load).toHaveBeenCalledTimes(3);
    pendingTimers.shift()?.();
    await flush();
    expect(load.mock.calls[3]?.[0]).toBe('/data/paleo-relief/5.webp');
    expect(viewer.imageryLayers.length).toBe(3);
    paleo.dispose();
  });

  it('re-applies when a new modern layer joins (the late-loading ice caps)', async () => {
    const { viewer } = fakeViewer();
    const paleo = new PaleoController(viewer, '/', false);
    await flush();
    const first = countingLayer();
    const modern = [first] as unknown as Cesium.ImageryLayer[];
    paleo.update(10, modern);
    const cap = countingLayer();
    modern.push(cap as unknown as Cesium.ImageryLayer);
    paleo.update(10, modern);
    expect(cap.show).toBe(false);
  });
});
