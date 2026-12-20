import { describe, expect, it } from 'vitest';
import {
  NAPOLEONIC_DRESS,
  NAPOLEONIC_FORMATIONS,
  NAPOLEONIC_KINDS,
  formationLayout,
  isNapoleonicFormation,
  isNapoleonicKind,
  liteCount,
  napoleonicFigure,
} from './napoleonic';

const mean = (points: [number, number][], axis: 0 | 1) => points.reduce((s, p) => s + p[axis], 0) / points.length;

describe('Napoleonic troop kit', () => {
  it('draws every kind as foot, horse or gun in every dress', () => {
    for (const dress of Object.keys(NAPOLEONIC_DRESS) as (keyof typeof NAPOLEONIC_DRESS)[]) {
      for (const kind of NAPOLEONIC_KINDS) {
        const figure = napoleonicFigure(kind, dress);
        expect(['block', 'cavalry', 'gun']).toContain(figure.shape);
        expect(figure.label.length).toBeGreaterThan(3);
      }
    }
    expect(napoleonicFigure('heavy-cavalry', 'british').shape).toBe('cavalry');
    expect(napoleonicFigure('foot-artillery', 'french').shape).toBe('gun');
  });

  it('tells armies apart by headgear where the record supports it', () => {
    expect(napoleonicFigure('guard-infantry', 'french').helmet).toBe('bearskin');
    // British Foot Guards wore the shako on campaign, not the bearskin.
    expect(napoleonicFigure('guard-infantry', 'british').helmet).toBe('shako');
    expect(napoleonicFigure('militia-infantry', 'prussian').helmet).toBe('cap');
    expect(napoleonicFigure('line-infantry', 'prussian').helmet).toBe('shako');
    expect(napoleonicFigure('lancer-cavalry', 'french').helmet).toBe('czapka');
    expect(napoleonicFigure('heavy-cavalry', 'french').helmet).toBe('casque');
  });

  it('recognises its own kinds and formations only', () => {
    expect(isNapoleonicKind('line-infantry')).toBe(true);
    expect(isNapoleonicKind('housecarl-infantry')).toBe(false);
    expect(isNapoleonicFormation('square')).toBe(true);
    expect(isNapoleonicFormation('shield-wall')).toBe(false);
  });

  it('places exactly the requested figures, centred on the formation, the same every time', () => {
    for (const formation of NAPOLEONIC_FORMATIONS) {
      for (const count of [1, 5, 12, 48, 96]) {
        const layout = formationLayout(formation, count, { frontage: 600, facing: 'north' });
        expect(layout).toHaveLength(count);
        expect(Math.abs(mean(layout, 0))).toBeLessThan(1e-6);
        expect(Math.abs(mean(layout, 1))).toBeLessThan(1e-6);
        expect(layout.every(([x, y]) => Number.isFinite(x) && Number.isFinite(y))).toBe(true);
        expect(formationLayout(formation, count, { frontage: 600, facing: 'north' })).toEqual(layout);
      }
    }
  });

  it('puts the rear ranks behind the front, whichever way the formation faces', () => {
    const north = formationLayout('line', 40, { frontage: 400, facing: 'north' });
    const south = formationLayout('line', 40, { frontage: 400, facing: 'south' });
    const west = formationLayout('line', 40, { frontage: 400, facing: 'west' });
    // Front rank first: it is the more northerly when facing north.
    expect(north[0][1]).toBeLessThan(north[39][1]);
    expect(south[0][1]).toBeGreaterThan(south[39][1]);
    expect(west[0][0]).toBeLessThan(west[39][0]);
    // A line is far wider than it is deep.
    const width = Math.max(...north.map((p) => p[0])) - Math.min(...north.map((p) => p[0]));
    const depth = Math.max(...north.map((p) => p[1])) - Math.min(...north.map((p) => p[1]));
    expect(width).toBeGreaterThan(depth * 20);
  });

  it('draws columns deeper than a line and squares hollow', () => {
    const column = formationLayout('column', 48, { frontage: 400, facing: 'north' });
    const columnWidth = Math.max(...column.map((p) => p[0])) - Math.min(...column.map((p) => p[0]));
    expect(columnWidth).toBeLessThan(100);
    // One battalion square: every man on a face, nobody in the middle.
    const square = formationLayout('square', 12, { frontage: 100, facing: 'north' });
    const closest = Math.min(...square.map(([x, y]) => Math.hypot(x, y)));
    expect(closest).toBeGreaterThan(8);
  });

  it('keeps Lite formations readable but much lighter', () => {
    expect(liteCount(2)).toBe(4);
    expect(liteCount(100)).toBeLessThanOrEqual(30);
    expect(liteCount(100)).toBeGreaterThanOrEqual(20);
  });
});
