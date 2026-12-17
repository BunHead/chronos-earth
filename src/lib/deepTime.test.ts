import { expect, it } from 'vitest';
import { duration, stageAt, stages } from './deepTime';
import { OLDEST_BP } from './timeScale';

it('keeps every illustrated stop older than the unchanged Cambrian boundary', () => {
  expect(OLDEST_BP).toBe(538_800_000);
  let previous = Infinity;
  for (const [, label] of stages) {
    const bp = parseFloat(label) * 1e9;
    expect(bp).toBeLessThan(previous);
    expect(bp).toBeGreaterThan(OLDEST_BP);
    previous = bp;
  }
});

it('plays all seven stops in order over one minute and supports direct entry', () => {
  expect(duration).toBe(60);
  expect(stages).toHaveLength(7);
  expect(stageAt(0)).toBe(0);
  stages.forEach(([start], i) => {
    expect(stageAt(start)).toBe(i);
    expect(stageAt((stages[i+1]?.[0] ?? duration) - .01)).toBe(i);
  });
});
