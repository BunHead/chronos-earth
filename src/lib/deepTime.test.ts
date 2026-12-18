import { expect, it } from 'vitest';
import { timelineTarget, cambrianPosition, formationPosition, formationSeconds, duration, stageAt, stages, shouldPlayIntro, introSeenKey } from './deepTime';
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

it('gives returning visitors one v3 viewing and honours explicit replay', () => {
  expect(introSeenKey).toBe('ce_seen_intro_v3');
  expect(shouldPlayIntro('', false, false)).toBe(true);
  expect(shouldPlayIntro('', false, true)).toBe(false);
  expect(shouldPlayIntro('?time=960', false, false)).toBe(false);
  expect(shouldPlayIntro('?cam=1', false, false)).toBe(false);
  expect(shouldPlayIntro('?intro=1&time=960&cam=1', true, true)).toBe(true);
});

it('maps the seven pictures continuously up to the Cambrian seam', () => {
  stages.forEach(([start], i) => {
    expect(formationPosition(start)).toBeCloseTo(i * cambrianPosition / stages.length);
  });
  for (let seconds = 0; seconds <= duration; seconds += .25) {
    expect(formationSeconds(formationPosition(seconds))).toBeCloseTo(seconds);
  }
  expect(formationPosition(duration)).toBe(cambrianPosition);
});

it('extends only the outer zoom and crosses the same Cambrian date in either direction', () => {
  expect(timelineTarget(0, false)).toEqual({ yearsBP: OLDEST_BP });
  expect(timelineTarget(0, true)).toEqual({ seconds: 0 });
  expect(timelineTarget(1, true)).toEqual({ yearsBP: 0 });
  for (const direction of [1, -1]) {
    const positions = [-.01, 0, .01].map(offset => cambrianPosition + direction * offset);
    const targets = positions.map(p => timelineTarget(p, true));
    expect(targets[1]).toEqual({ yearsBP: OLDEST_BP });
    expect(targets[1 - direction].seconds).toBeLessThan(duration);
    expect(targets[1 + direction].yearsBP).toBeLessThan(OLDEST_BP);
  }
});
