import { expect, test } from 'vitest';
import catalog from '../data/trails.json';
import { trailStyle } from './trailStyle';

function luminance(hex: string) {
  const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
  return .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2];
}

test('each person has a distinct, stable trail colour', () => {
  const ids = Object.keys(catalog);
  const colours = ids.map(id => trailStyle(id).color);
  expect(new Set(colours).size).toBe(ids.length);
  for (const id of ids) {
    expect(trailStyle(id)).toEqual(trailStyle(id));
    expect(trailStyle(id).name).not.toBe('Custom colour');
    for (const bg of ['#101820', '#102239']) {
      expect((luminance(trailStyle(id).color) + .05) / (luminance(bg) + .05)).toBeGreaterThanOrEqual(4.5);
    }
  }
});

test('new people get a stable fallback style', () => {
  expect(trailStyle('new-person')).toEqual(trailStyle('new-person'));
  expect(trailStyle('new-person').color).toMatch(/^#[0-9a-f]{6}$/);
});
