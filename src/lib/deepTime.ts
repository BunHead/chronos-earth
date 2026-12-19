import { OLDEST_BP, posToYearsBP } from './timeScale';

export const stages = [
  [0, '4.6 Ga', 'Sun & dust disc'],
  [8, '4.54 Ga', 'Accretion'],
  [16, '4.5 Ga', 'Theia impact & Moon formation'],
  [24, '4.49 Ga', 'Molten Earth'],
  [32, '4.45 Ga', 'Bombardment'],
  [40, '4.4 Ga', 'Early oceans'],
  [49, '3.5 Ga', 'First life'],
] as const;

export const duration = 60;
export function stageAt(seconds: number) {
  return stages.filter(([start]) => seconds >= start).length - 1;
}

export const introSeenKey = 'ce_seen_intro_v3';

export function shouldPlayIntro(search: string, show: boolean, seen: boolean) {
  const params = new URLSearchParams(search);
  if (params.get('intro') === '1') return true;
  return !seen && !show && !params.has('time') && !params.has('cam');
}

export function hasSeenIntro() {
  try { return localStorage.getItem(introSeenKey) === '1'; }
  catch { return true; } // Avoid repeated autoplay if storage is blocked.
}

export function markIntroSeen() {
  try { localStorage.setItem(introSeenKey, '1'); }
  catch { /* Playback and skipping still work without storage. */ }
}

// Give each illustrated chapter equal room, then use the existing logarithmic
// scale from the Cambrian onward. Never feed formation ages to the paleo engine.
export const cambrianPosition = 0.5;
export function formationPosition(seconds: number) {
  const i = stageAt(seconds);
  const start = stages[i][0];
  const end = stages[i + 1]?.[0] ?? duration;
  return cambrianPosition * (i + (seconds - start) / (end - start)) / stages.length;
}

export function formationSeconds(position: number) {
  const chapter = position / cambrianPosition * stages.length;
  const i = Math.min(Math.floor(chapter), stages.length - 1);
  const start = stages[i][0];
  return start + (chapter - i) * ((stages[i + 1]?.[0] ?? duration) - start);
}

/** Resolve the shared slider without rounding the exact Cambrian date. */
export function timelineTarget(position: number, outer: boolean) {
  const boundary = outer ? cambrianPosition : 0;
  if (position < boundary) return { seconds: formationSeconds(position) };
  return { yearsBP: position === boundary ? OLDEST_BP : posToYearsBP((position - boundary) / (1 - boundary)) };
}
