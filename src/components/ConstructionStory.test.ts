import { expect, test } from 'vitest';
import { phaseAt, stories } from './ConstructionStory';

test('construction milestones hold between dates and clamp at both ends in either direction', () => {
  const phases = stories['cur-hoover-dam']!;
  const years = [1900, 1931, 1932, 1933, 1934, 1935, 1936, 2026];
  const indices = [0, 0, 1, 2, 2, 3, 4, 4];
  expect(years.map(year => phaseAt(phases, year))).toEqual(indices);
  expect(years.reverse().map(year => phaseAt(phases, year))).toEqual(indices.reverse());
});
