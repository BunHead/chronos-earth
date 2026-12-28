/**
 * atlantisPlayhead.ts: the one number behind the Atlantis deluge, and the rules
 * for moving it. No React and no globe here, so the rules can be tested.
 */
import { DELUGE_END, DELUGE_STAGES, restOf, stageAt } from './atlantisDeluge';

export type DelugeMode = 'rest' | 'playing' | 'paused' | 'ended';

export interface Playhead {
  p: number;
  mode: DelugeMode;
  /** Where p is heading when it is not playing (a stage's resting point). */
  target: number;
  /** Time spent on the present still, seconds (reduced motion only). */
  held: number;
}
export const START: Playhead = { p: 0, mode: 'rest', target: 0, held: 0 };

/** How long each still stands when motion is reduced: time to read the caption. */
export const STILL_SECONDS = 7;
/** Stages a second when the timeline is dragged: quick, but every one is seen. */
const SCRUB_RATE = 1.6;

/** One tick of `dt` seconds. `still` = reduced motion: jump from picture to picture. */
export function advance(s: Playhead, dt: number, still: boolean): Playhead {
  if (s.mode === 'playing') {
    const stage = stageAt(s.p);
    if (still) {
      const held = s.held + dt;
      if (held < STILL_SECONDS) return { ...s, held };
      if (stage >= DELUGE_END - 1) return { p: DELUGE_END, mode: 'ended', target: DELUGE_END, held: 0 };
      return { ...s, p: restOf(stage + 1), held: 0 };
    }
    const p = Math.min(DELUGE_END, s.p + dt / DELUGE_STAGES[stage].seconds);
    return p >= DELUGE_END ? { p, mode: 'ended', target: p, held: 0 } : { ...s, p };
  }
  if (s.mode === 'paused' || s.p === s.target) return s;
  if (still) return { ...s, p: s.target };
  const step = SCRUB_RATE * dt;
  const p = Math.abs(s.target - s.p) <= step ? s.target : s.p + Math.sign(s.target - s.p) * step;
  return { ...s, p };
}

/** Is there anything to animate? */
export const moving = (s: Playhead): boolean => s.mode === 'playing' || (s.mode !== 'paused' && s.p !== s.target);

/** Play, or play again from the start once it has ended. */
export function play(s: Playhead): Playhead {
  const p = s.mode === 'ended' || s.p >= DELUGE_END ? 0 : s.p;
  return { p, mode: 'playing', target: p, held: 0 };
}
export const pause = (s: Playhead): Playhead => ({ ...s, mode: 'paused', target: s.p });

/** A stage button: watch that one stage happen, then stop. A step back, or a
 * jump of more than one, starts from that stage's beginning. */
export function stepTo(s: Playhead, stage: number, still: boolean): Playhead {
  const target = restOf(stage);
  if (still) return { p: target, mode: 'rest', target, held: 0 };
  const next = stage === stageAt(s.p) + 1 && s.p <= stage;
  return { p: next ? s.p : Math.min(stage, target), mode: 'rest', target, held: 0 };
}
/** The timeline was moved: run through the stages to the one it now shows. */
export const scrubTo = (s: Playhead, stage: number): Playhead => ({ ...s, mode: 'rest', target: restOf(stage), held: 0 });
