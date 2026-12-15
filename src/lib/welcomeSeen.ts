const SEEN_KEY = 'ce_seen_welcome';

export function hasSeenWelcome(): boolean {
  try {
    return localStorage.getItem(SEEN_KEY) === '1';
  } catch {
    // Storage blocked: treat as seen, so a private-mode visitor is not shown
    // the same card on every single navigation.
    return true;
  }
}

export function markWelcomeSeen(): void {
  try {
    localStorage.setItem(SEEN_KEY, '1');
  } catch {
    /* storage blocked — it simply won't be remembered */
  }
}
