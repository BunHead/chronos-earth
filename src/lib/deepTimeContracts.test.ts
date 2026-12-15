import { describe, expect, it } from 'vitest';
import { buildSceneUrl, readSceneState, type SceneLayerKey } from './sceneState';
import { OLDEST_BP, PRESENT_YEAR, ZOOM_SPANS, parseYear, posToYearsBP, yearsBPToPos } from './timeScale';

describe('timeline scale contract', () => {
  it('round-trips ordered samples from the present through every decade to the oldest edge', () => {
    const samples = Array.from({ length: 257 }, (_, i) => OLDEST_BP * i / 256);
    for (let magnitude = 1; magnitude < OLDEST_BP; magnitude *= 10) {
      samples.push(magnitude / 10, magnitude, magnitude * 2);
    }
    samples.sort((a, b) => a - b);
    let priorPosition = 1;
    for (const bp of samples) {
      const position = yearsBPToPos(bp);
      expect(position).toBeLessThanOrEqual(priorPosition);
      expect(Math.abs(posToYearsBP(position) - bp)).toBeLessThanOrEqual(Math.max(1e-12, bp * 1e-13));
      priorPosition = position;
    }
  });

  it('clamps linear and logarithmic endpoints consistently', () => {
    expect(yearsBPToPos(-500)).toBe(1);
    expect(yearsBPToPos(OLDEST_BP * 2)).toBe(0);
    expect(posToYearsBP(-0.5)).toBeCloseTo(OLDEST_BP, 5);
    expect(posToYearsBP(1.5)).toBe(0);
  });

  it.each([
    ['44 B.C.E.', -44], ['  23rd August 1079 AD  ', 1079], ['1492-10-12', 1492],
    [String(PRESENT_YEAR), PRESENT_YEAR], [String(PRESENT_YEAR + 1), null],
    ['0 BCE', null], ['approximately 1066', null], ['a place called 1200', null],
  ])('extracts a bounded calendar year from %j', (query, expected) => {
    expect(parseYear(query)).toBe(expected);
  });

  it.fails('uses the year when day and year have the same digit count', () => {
    // Current parsing breaks the tie in favour of the first token (the day).
    expect(parseYear('23rd August 79 AD')).toBe(79);
  });
});

describe('shareable scene contract', () => {
  it('preserves time, zoom, layers and rounded camera across representative links', () => {
    const layers: SceneLayerKey[][] = [[], ['borders', 'people'], ['sites', 'flags', 'seas']];
    const times = [0, 1.25, 10_000, OLDEST_BP];
    const camera = { lon: -179.34567, lat: -72.12345, height: 456.7, heading: 222.24, pitch: -43.24 };
    for (const yearsBP of times) {
      for (const [index, selectedLayers] of layers.entries()) {
        const zoomIdx = ZOOM_SPANS.length - 1 - index;
        const url = new URL(buildSceneUrl('https://example.test/globe/?discard=1#old', {
          yearsBP, zoomIdx, layers: new Set(selectedLayers), camera,
        }));
        expect(url.pathname).toBe('/globe/');
        expect(readSceneState(url.search)).toEqual({
          yearsBP: Math.round(yearsBP), zoomIdx, layers: new Set(selectedLayers),
          camera: { lon: -179.3457, lat: -72.1235, height: 457, heading: 222.2, pitch: -43.2 },
        });
      }
    }
  });

  it('distinguishes layers absent from layers explicitly turned off', () => {
    expect(readSceneState('?time=960').layers).toBeNull();
    expect(readSceneState('?time=960&layers=').layers).toEqual(new Set());
  });
});
