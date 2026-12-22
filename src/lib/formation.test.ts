import { afterEach, expect, it, vi } from 'vitest';
import * as C from 'cesium';
import { formEarth } from './formation';
import { ejecta, orbitCameraHeight } from './impact';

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

it('sweeps across the upper limb and reaches contact at 19 seconds', () => {
  const intro = play(18);
  const theia = intro.entities.values[1];
  const time = C.JulianDate.now();
  const earth = C.Ellipsoid.WGS84.maximumRadius;
  const before = theia.position!.getValue(time)!;
  expect(Math.atan2(before.y, before.x)).toBeCloseTo(1.50);
  intro.advance(1);
  const contact = theia.position!.getValue(time)!;
  expect(Math.atan2(contact.y, contact.x)).toBeCloseTo(1.15);
  expect(Math.hypot(contact.x, contact.y) / earth).toBeCloseTo(1.18);
  expect(contact.z / earth).toBeCloseTo(.53);
  expect(C.Cartesian3.magnitude(contact) / earth).toBeCloseTo(1 + 1900000 / earth);
  intro.stop();
});

it('orbits at constant scale and speed through playback, stage changes and rewinds', () => {
  const intro = play(24);
  const moon = intro.entities.values[2];
  const time = C.JulianDate.now();
  const earth = C.Ellipsoid.WGS84.maximumRadius;
  const position = () => moon.position!.getValue(time)!;
  const start = position();
  const angle = Math.atan2(start.z, start.y);
  expect(moon.ellipsoid!.radii!.getValue(time).x / earth).toBeCloseTo(.2724, 4);
  for (let i = 1; i <= 30; i++) {
    intro.advance(1);
    const p = position();
    expect(moon.show).toBe(true);
    expect(p.x).toBe(0);
    expect(p.y / earth).toBeCloseTo(3.2 * Math.cos(angle - .48*i), 6);
    expect(p.z / earth).toBeCloseTo(3.2 * Math.sin(angle - .48*i), 6);
  }
  intro.seek.current!(24);
  expect(position()).toEqual(start);
  intro.stop();
});

it('gathers every debris stream at the Moon after a scrub to 24 seconds', () => {
  const intro = play(19);
  intro.seek.current!(24);
  const moon = intro.entities.values[2].position!.getValue(C.JulianDate.now())!;
  for (const phase of [0, .5, 1]) {
    const end = ejecta(24, phase, 1, new C.Cartesian3());
    expect(C.Cartesian3.distance(end, moon)).toBeLessThan(.001);
  }
  intro.stop();
});

it.each([16/9, 1, 9/16])('fits the full orbit at aspect ratio %f', aspect => {
  const earth = C.Ellipsoid.WGS84.maximumRadius;
  const distance = orbitCameraHeight(aspect) + earth;
  const halfSpan = distance * Math.tan(Math.PI/6) * Math.min(aspect, 1/aspect);
  expect(halfSpan / earth).toBeGreaterThan(3.2 + .2724);
  expect(halfSpan / earth).toBeLessThan(4);
});
