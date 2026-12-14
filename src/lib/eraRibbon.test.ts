import { describe, expect, it } from 'vitest';
import { eraRibbon } from './eraRibbon';
import { bpToWindowPos, ERAS, yearsBPToPos } from './timeScale';

describe('continuous age ribbon', () => {
  it('covers the entire overview, sharing every age boundary', () => {
    const { bands } = eraRibbon(yearsBPToPos);
    expect(bands.map((band) => band.name)).toEqual(ERAS.map((era) => era.name));
    expect(new Set(bands.map((band) => band.color)).size).toBe(ERAS.length);
    expect(bands[0].left).toBe(0);
    for (let i = 1; i < bands.length; i++) {
      expect(bands[i].left).toBe(bands[i - 1].right);
    }
    expect(bands[bands.length - 1].right).toBe(1);
  });

  it('clips a zoom window exactly at both sides and preserves the boundary', () => {
    const { bands, background } = eraRibbon((bp) => bpToWindowPos(bp, { centerBP: 526, span: 200 }));
    expect(bands.map(({ name, left, right }) => ({ name, left, right }))).toEqual([
      { name: 'Medieval', left: 0, right: .5 },
      { name: 'Early Modern', left: .5, right: 1 },
    ]);
    expect(background).toContain('48.8%');
    expect(background).toContain('51.2%');
  });
});
