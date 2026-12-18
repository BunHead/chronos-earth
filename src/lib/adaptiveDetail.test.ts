import { expect, it } from 'vitest';
import { detailSampler } from './adaptiveDetail';

it('ignores idle and hidden time, steps down once and recovers to the device scale', () => {
  const sample = detailSampler(.75);
  let now = 1;
  function run(interval: number, visible = true) {
    const changes = [];
    for (let i = 0; i < 250; i++) {
      const scale = sample(now += interval, visible);
      if (scale !== undefined) changes.push(scale);
    }
    return changes;
  }
  expect(run(16)).toEqual([]);
  expect(run(500)).toEqual([]);
  expect(run(50, false)).toEqual([]);
  expect(run(50)).toEqual([.75 * .85]);
  expect(run(33)).toEqual([]);
  expect(run(16)).toEqual([.75]);
});
