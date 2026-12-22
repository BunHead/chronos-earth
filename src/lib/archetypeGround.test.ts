import { expect, it } from 'vitest';
import { embedMetres, finishesWithin, footingHeight } from './archetypeGround';

it('seats a summit on the downhill edge without following an isolated pit', () => {
  expect(footingHeight(119, [60, 58, 62, 59, 10, 61, NaN])).toBe(58);
  expect(footingHeight(55, [60, 58, 62, 59, 61, 61])).toBe(55);
  expect(footingHeight(100, [60, NaN])).toBeUndefined();
  expect(embedMetres(121)).toBeCloseTo(1.21);
  expect(embedMetres(32)).toBeCloseTo(.32);
  expect(embedMetres(220)).toBe(1.5);
});

it('waits only so long for the ground, so a slow terrain server cannot hide a monument', async () => {
  const never = new Promise(() => {});
  const t0 = Date.now();
  expect(await finishesWithin(never, 20)).toBe(false);
  expect(Date.now() - t0).toBeLessThan(1000);
  expect(await finishesWithin(Promise.resolve('ground'), 1000)).toBe(true);
  expect(await finishesWithin(Promise.reject(new Error('no terrain')), 1000)).toBe(true);
});
