import * as Cesium from 'cesium';
import { afterEach, expect, it, vi } from 'vitest';
import { addAmbience } from './ambience';
import { stages } from './presentation';
import { intensity } from './sound';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('keeps all sound levels bounded and peaks at the renewed attack', () => {
  expect(intensity).toHaveLength(stages.length);
  expect(Math.min(...intensity)).toBe(0);
  expect(Math.max(...intensity)).toBe(1);
  expect(intensity[4]).toBe(1);
});

it('freezes the same sprites during pause, reduced motion and backgrounding, then removes them', () => {
  vi.useFakeTimers();
  vi.stubGlobal('window', globalThis);
  const canvas = { getContext: () => ({ drawImage() {}, stroke() {}, fill() {} }) };
  vi.stubGlobal('document', { hidden: false, createElement: () => canvas });
  vi.stubGlobal('Path2D', class {});
  const entities = new Cesium.EntityCollection();
  const scene = { requestRender: vi.fn() };
  let still = true;
  const effects = addAmbience({ entities, scene } as unknown as Cesium.Viewer,
    () => still, () => Cesium.Cartesian3.ZERO, () => canvas as unknown as HTMLCanvasElement);
  expect(entities.values).toHaveLength(15);
  vi.advanceTimersByTime(1000);
  expect(scene.requestRender).toHaveBeenCalledTimes(1);
  still = false;
  vi.advanceTimersByTime(1000);
  expect(scene.requestRender).toHaveBeenCalledTimes(11);
  effects.pause(true);
  vi.advanceTimersByTime(1000);
  effects.pause(false);
  Object.assign(document, { hidden: true });
  vi.advanceTimersByTime(1000);
  expect(scene.requestRender).toHaveBeenCalledTimes(11);
  effects.destroy();
  expect(entities.values).toHaveLength(0);
  expect(vi.getTimerCount()).toBe(0);
});
