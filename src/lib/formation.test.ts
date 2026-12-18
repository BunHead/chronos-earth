import { afterEach, expect, it, vi } from 'vitest';
import * as C from 'cesium';
import { formEarth } from './formation';

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

function play(start: number, reduced = false) {
  let now = 0;
  let tick: FrameRequestCallback;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => { tick = callback; return 1; });
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  vi.stubGlobal('window', { matchMedia: () => ({ matches: reduced }) });
  vi.stubGlobal('document', { hidden: false, documentElement: { hasAttribute: () => false } });
  const globe = { show: true, showGroundAtmosphere: true, material: undefined };
  const skyAtmosphere = { show: true };
  const primitives = new C.PrimitiveCollection();
  const scene = { globe, skyAtmosphere, primitives, requestRender: vi.fn() };
  const entities = new C.EntityCollection();
  const viewer = { scene, entities, isDestroyed: () => false } as unknown as C.Viewer;
  const stages: number[] = [];
  const caps = [new C.Primitive(), new C.Primitive()];
  const stop = formEarth(viewer, start, () => false, i => stages.push(i), vi.fn(), caps);
  return {
    caps, stages, stop, entities, scene,
    visibility: () => [globe.show, globe.showGroundAtmosphere, skyAtmosphere.show],
    advance(seconds: number) {
      for (let i = 0; i < seconds; i++) tick(now += 1000);
    },
  };
}

it('suppresses Earth through the Sun stage and restores it on early skip', () => {
  const intro = play(0);
  intro.advance(7);
  expect(intro.caps.every(cap => !cap.show)).toBe(true);
  expect(intro.visibility()).toEqual([false, false, false]);
  expect(intro.entities.values.map(e => e.show)).toEqual([true, false, false]);
  intro.stop();
  expect(intro.caps.every(cap => cap.show)).toBe(true);
  expect(intro.visibility()).toEqual([true, true, true]);
  expect(intro.entities.values).toHaveLength(0);
  expect(intro.scene.primitives.length).toBe(0);
});

it('hands off from Sun to accretion, glancing impact and Moon in order', () => {
  const intro = play(7);
  intro.advance(1);
  expect(intro.visibility()).toEqual([true, true, true]);
  const bodies = () => intro.entities.values.map(e => e.show);
  expect(bodies()).toEqual([false, false, false]);
  intro.advance(8);
  expect(bodies()).toEqual([false, true, false]);
  intro.advance(4);
  expect(bodies()).toEqual([false, false, false]);
  intro.advance(4);
  expect(bodies()).toEqual([false, false, true]);
  expect(intro.stages).toEqual([0, 1, 2, 3]);
  intro.stop();
});

it('holds a single still per stage for reduced motion on direct entry', () => {
  const intro = play(16, true);
  intro.advance(7);
  expect(intro.scene.requestRender).toHaveBeenCalledTimes(1);
  intro.advance(1);
  expect(intro.stages).toEqual([2, 3]);
  intro.stop();
});
