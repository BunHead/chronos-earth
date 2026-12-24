import { describe, expect, it } from 'vitest';
import { QUIZ, newQuiz, panelEra, resultLine } from './eraQuiz';
import { ERAS, getEra, yearToYearsBP } from './timeScale';
import type { PanelContent } from './types';

describe('the question bank', () => {
  it('covers every era on the timeline, and no others', () => {
    expect(Object.keys(QUIZ).sort()).toEqual(ERAS.map((e) => e.name).sort());
  });

  it.each(ERAS.map((e) => e.name))('%s has four complete questions from its own time', (era) => {
    expect(QUIZ[era]).toHaveLength(4);
    for (const q of QUIZ[era]) {
      expect(getEra(yearToYearsBP(q.year))?.name, q.question).toBe(era);
      expect(new Set([q.answer, ...q.wrong]).size, q.question).toBe(3);
      expect(q.question).toMatch(/\?$/);
      expect(q.why && q.source, q.question).toBeTruthy();
    }
  });

  it('asks nothing twice', () => {
    const all = Object.values(QUIZ).flat().map((q) => q.question);
    expect(new Set(all).size).toBe(all.length);
  });
});

describe('a round', () => {
  it('keeps every question and option, always including the answer', () => {
    const round = newQuiz('Jurassic');
    expect(round.map((q) => q.question).sort()).toEqual(QUIZ.Jurassic.map((q) => q.question).sort());
    for (const q of round) expect([...q.options].sort()).toEqual([q.answer, ...q.wrong].sort());
  });

  it('moves the right answer around and leaves the bank alone', () => {
    const before = JSON.stringify(QUIZ);
    const places = [0, 0.4, 0.99].map((n) => {
      const q = newQuiz('Modern', () => n).find((r) => r.answer === 'Neil Armstrong')!;
      return q.options.indexOf(q.answer);
    });
    expect(new Set(places).size).toBeGreaterThan(1);
    expect(JSON.stringify(QUIZ)).toBe(before);
  });

  it('is kind whatever the score', () => {
    expect(resultLine(4, 4)).toContain('Every one right');
    expect(resultLine(2, 4)).toContain('Great');
    expect(resultLine(0, 4)).toContain('Good try');
  });
});

describe('which era a panel belongs to', () => {
  const panel = (extra: Partial<PanelContent>) => ({ kicker: '', title: 'T', ...extra });

  it('uses the record’s own date, not where the timeline stands', () => {
    expect(panelEra(panel({ event: { startYear: 1066 } as never }), 2026)).toBe('Medieval');
    expect(panelEra(panel({ monument3d: { model: 'm', title: 'T', lat: 0, lon: 0, builtYear: -2560 } }), 2026)).toBe('Bronze Age');
  });

  it('falls back to the timeline, from deep time to today', () => {
    expect(panelEra(panel({}), -150_000_000)).toBe('Jurassic');
    expect(panelEra(null, 2026)).toBe('Modern');
  });
});
