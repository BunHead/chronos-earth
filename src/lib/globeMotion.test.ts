import { describe, expect, it } from 'vitest';
import { modernPaleoBlend, paleoBlend } from '../components/paleo';
import { eventFlightSeconds, globeEase } from './motion';

describe('event journeys', () => {
  it('scales normal flights from nearby to antipodal', () => {
    expect(eventFlightSeconds(0, false, false)).toBe(0.8);
    expect(eventFlightSeconds(Math.PI / 2, false, false)).toBeCloseTo(1.65);
    expect(eventFlightSeconds(Math.PI, false, false)).toBe(2.5);
  });

  it('shortens lite flights and jumps directly with Reduce Motion', () => {
    expect(eventFlightSeconds(0, true, false)).toBe(0.5);
    expect(eventFlightSeconds(Math.PI, true, false)).toBe(1);
    expect(eventFlightSeconds(Math.PI, false, true)).toBe(0);
    expect(eventFlightSeconds(Math.PI, true, true)).toBe(0);
  });

  it('eases away and settles at the endpoints', () => {
    expect(globeEase(0)).toBe(0);
    expect(globeEase(0.1)).toBeLessThan(0.1);
    expect(globeEase(0.5)).toBe(0.5);
    expect(globeEase(0.9)).toBeGreaterThan(0.9);
    expect(globeEase(1)).toBe(1);
  });
});

describe('paleogeography timing', () => {
  it('widens the normal blend while keeping clear endpoints and a shorter lite blend', () => {
    expect(paleoBlend(0.2, false, false)).toBe(0);
    expect(paleoBlend(0.25, false, false)).toBeGreaterThan(0);
    expect(paleoBlend(0.25, true, false)).toBe(0);
    expect(paleoBlend(0.5, false, false)).toBeCloseTo(0.5);
    expect(paleoBlend(0.8, false, false)).toBe(1);
    expect(paleoBlend(0.25, false, false, true)).toBe(0);
  });

  it('blends modern imagery into the first deep-time map across 3–4 Ma', () => {
    expect(modernPaleoBlend(3, false)).toBe(0);
    expect(modernPaleoBlend(3.5, false)).toBe(0.5);
    expect(modernPaleoBlend(4, false)).toBe(1);
  });

  it('uses crisp map changes in reduced motion', () => {
    expect(paleoBlend(0.49, false, true)).toBe(0);
    expect(paleoBlend(0.5, true, true)).toBe(1);
    expect(modernPaleoBlend(3.99, true)).toBe(0);
    expect(modernPaleoBlend(4, true)).toBe(1);
  });
});
