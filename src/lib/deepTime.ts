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
