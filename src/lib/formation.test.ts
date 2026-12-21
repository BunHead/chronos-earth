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
  const gradient = () => ({ addColorStop() {} });
  const context = {
    createRadialGradient: gradient, createLinearGradient: gradient,
    scale() {}, translate() {}, rotate() {}, save() {}, restore() {},
    beginPath() {}, moveTo() {}, lineTo() {}, fill() {}, fillRect() {},
  };
  vi.stubGlobal('document', {
    hidden: false, documentElement: { hasAttribute: () => false },
    createElement: () => ({ getContext: () => context }),
  });
  const globe = { show: true, showGroundAtmosphere: true, material: undefined };
  const skyAtmosphere = { show: true };
  const primitives = new C.PrimitiveCollection();
  const scene = { globe, skyAtmosphere, primitives, requestRender: vi.fn() };
  const entities = new C.EntityCollection();
  const camera = { flyTo: vi.fn(), cancelFlight: vi.fn() };
  const canvas = { animate: vi.fn() };
  const viewer = { camera, canvas, scene, entities, isDestroyed: () => false } as unknown as C.Viewer;
  const stages: number[] = [];
  const caps = [new C.Primitive(), new C.Primitive()];
  const seek = { current: null as ((seconds: number) => void) | null };
  const stop = formEarth(viewer, start, () => false, i => stages.push(i), vi.fn(), caps, undefined, seek);
  return {
    camera, canvas, caps, seek, stages, stop, entities, scene,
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
  expect(intro.camera.flyTo).toHaveBeenCalledWith(expect.objectContaining({ duration: 0 }));
  expect(intro.canvas.animate).not.toHaveBeenCalled();
  intro.advance(7);
  expect(intro.scene.requestRender).toHaveBeenCalledTimes(1);
  intro.advance(1);
  expect(intro.stages).toEqual([2, 3]);
  intro.stop();
});

it('reframes only on stage changes and stops the flight on skip', () => {
  const intro = play(0);
  intro.advance(7);
  expect(intro.camera.flyTo).toHaveBeenCalledTimes(1);
  intro.advance(1);
  expect(intro.camera.flyTo).toHaveBeenCalledTimes(2);
  expect(intro.camera.flyTo.mock.calls[1][0].duration).toBeGreaterThan(0);
  expect(intro.canvas.animate).toHaveBeenCalledTimes(2);
  intro.stop();
  expect(intro.camera.cancelFlight).toHaveBeenCalledOnce();
});

it('reuses one impact batch across seeks and releases it on exit', () => {
  const intro = play(19.35);
  const batch = intro.scene.primitives.get(1) as C.BillboardCollection;
  const count = batch.length;
  expect(count).toBeLessThan(64);
  expect(batch.show).toBe(true);
  intro.seek.current!(26);
  expect(batch.show).toBe(false);
  intro.seek.current!(19.35);
  expect(intro.scene.primitives.get(1)).toBe(batch);
  expect(batch.length).toBe(count);
  expect(batch.show).toBe(true);
  intro.stop();
  expect(batch.isDestroyed()).toBe(true);
  expect(intro.seek.current).toBeNull();
});

it('forms a quarter-width Moon outside the Roche limit, clear of the +X view of Earth', () => {
  const intro = play(24);
  const moon = intro.entities.values[2];
  const time = C.JulianDate.now();
  const centre = moon.position!.getValue(time)!;
  const earth = C.Ellipsoid.WGS84.maximumRadius;
  expect(C.Cartesian3.magnitude(centre) / earth).toBeCloseTo(3.49, 2);
  expect(centre.x).toBe(0);
  expect(moon.ellipsoid!.radii!.getValue(time).x / earth).toBeCloseTo(.2724, 4);
  intro.stop();
});
