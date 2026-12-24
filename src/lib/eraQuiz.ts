/**
 * eraQuiz.ts — the Era Discovery Quiz: a few short questions for each era on
 * the timeline, for schools and younger readers. Bundled with the site, so it
 * needs no network, account or score-keeping. Nothing about a player is stored.
 *
 * The questions live in src/data/eraQuiz.json, keyed by the era names in
 * timeScale.ts. Each one names the Wikipedia article that backs its answer.
 */
import bank from '../data/eraQuiz.json';
import { getEra, yearToYearsBP } from './timeScale';
import type { PanelContent } from './types';

export interface QuizQuestion {
  /** Signed calendar year the question is about; always inside its era. */
  year: number;
  question: string;
  answer: string;
  wrong: string[];
  /** Shown after answering, right or wrong. */
  why: string;
  /** English Wikipedia article title. */
  source: string;
}

export interface QuizRound extends QuizQuestion {
  options: string[];
}

export const QUIZ: Record<string, QuizQuestion[]> = bank;

/** The era a panel belongs to: its own record's date, else the timeline's. */
export function panelEra(content: PanelContent | null, timelineYear: number): string {
  const year = content?.event?.startYear ?? content?.hydrate?.startYear
    ?? content?.monument3d?.builtYear ?? timelineYear;
  return getEra(yearToYearsBP(year))!.name;
}

function shuffled<T>(items: T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** One go at an era's quiz: questions and options in a fresh order. */
export function newQuiz(era: string, random: () => number = Math.random): QuizRound[] {
  return shuffled(QUIZ[era] ?? [], random)
    .map((q) => ({ ...q, options: shuffled([q.answer, ...q.wrong], random) }));
}

export function resultLine(score: number, total: number): string {
  if (score === total) return 'Every one right. Brilliant exploring!';
  if (score >= total / 2) return 'Great exploring! Want to try for them all?';
  return 'Good try! Now you know the answers, have another go.';
}
