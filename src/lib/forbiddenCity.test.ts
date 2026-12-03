import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { landmarkMesh, landmarkBounds, LANDMARK_STAGES } from './landmarkMesh';
import { FC_WALL } from './forbiddenCity';
import { fitFor } from './monumentFit';

/**
 * The whole Forbidden City (Dec 2026): the palace inside its wall and moat,
 * the Hall of Supreme Harmony at the origin (the pin), x east, z SOUTH.
 */
const manifest = JSON.parse(readFileSync(join(process.cwd(), 'public/models/manifest.json'), 'utf8')) as Record<string, { footprint: number; kb: number }>;
const base = landmarkMesh('forbidden-city');

/** Highest point of the mesh inside a plan box. */
function topIn(m: ReturnType<typeof landmarkMesh>, x0: number, x1: number, z0: number, z1: number): number {
  let top = -Infinity;
  for (let i = 0; i < m.positions.length; i += 3) {
    const x = m.positions[i], y = m.positions[i + 1], z = m.positions[i + 2];
    if (x >= x0 && x <= x1 && z >= z0 && z <= z1) top = Math.max(top, y);
  }
  return top;
}

describe('the whole Forbidden City', () => {
  it('the wall encloses 961 m north-south by 753 m east-west', () => {
    expect(FC_WALL.s - FC_WALL.n).toBe(961);
    expect(FC_WALL.e - FC_WALL.w).toBe(753);
  });

  it('is fitted at true size: the fit width is its own span, and the shipped file matches', () => {
    const { span } = landmarkBounds(base);
    expect(fitFor('Forbidden City', 'forbidden-city').widthM).toBeCloseTo(span, 1);
    expect(manifest['forbidden-city'].footprint).toBeCloseTo(span, 1);
    // the moat's outer bank lies 72 m beyond the wall's foot on every side
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity;
    for (let i = 0; i < base.positions.length; i += 3) {
      x0 = Math.min(x0, base.positions[i]); x1 = Math.max(x1, base.positions[i]);
      z0 = Math.min(z0, base.positions[i + 2]);
    }
    expect(x1 - x0).toBeGreaterThan(753 + 2 * 70);
    expect(x1 - x0).toBeLessThan(753 + 2 * 82);
    expect(z0).toBeLessThan(FC_WALL.n - 70);
  });

  it('the great buildings stand where Wikidata puts them, and the Meridian Gate is the tallest', () => {
    expect(landmarkBounds(base).maxY).toBeCloseTo(37.95, 2);
    expect(topIn(base, -40, 40, -20, 20)).toBeCloseTo(35.05, 1); // Hall of Supreme Harmony, at the pin
    expect(topIn(base, -40, 40, 200, 226)).toBeCloseTo(23.8, 1); // Gate of Supreme Harmony, 213 m S
    expect(topIn(base, -30, 30, FC_WALL.s - 15, FC_WALL.s + 15)).toBeCloseTo(37.95, 2); // Meridian Gate on the south wall
    expect(topIn(base, -30, 30, FC_WALL.n - 12, FC_WALL.n + 12)).toBeCloseTo(31, 0); // Gate of Divine Might
    for (const x of [FC_WALL.w, FC_WALL.e]) {
      expect(topIn(base, x - 15, x + 15, 245, 270)).toBeCloseTo(30, 0); // the Glorious Gates
      for (const z of [FC_WALL.n, FC_WALL.s]) expect(topIn(base, x - 12, x + 12, z - 12, z + 12)).toBeCloseTo(27.5, 0); // corner towers
    }
    expect(topIn(base, -30, 30, -335, -307)).toBeGreaterThan(20); // Palace of Heavenly Purity, 321 m N
  });

  it('every stage is shipped in the same frame; the build stages leave out the Qianlong-era library and screen', () => {
    for (const s of LANDMARK_STAGES['forbidden-city'] ?? []) {
      const m = landmarkMesh('forbidden-city', s);
      expect(manifest[`forbidden-city${s}`].footprint).toBeGreaterThan(0);
      expect(landmarkBounds(m).span / landmarkBounds(base).span).toBeGreaterThan(0.99);
      expect(topIn(m, 186, 226, 70, 98)).toBeLessThan(2); // the Pavilion of Literary Profundity (1774-76) is not yet there
    }
    expect(topIn(base, 186, 226, 70, 98)).toBeGreaterThan(14);
  });

  it('stays light enough for the globe (one piece, a few hundred KB)', () => {
    expect(base.indices.length / 3).toBeLessThan(80_000);
    expect(manifest['forbidden-city'].kb).toBeLessThan(300);
  });
});
