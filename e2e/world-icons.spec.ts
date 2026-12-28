import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// The four world icons (Dec 2026): the info panel says in words what each 3D
// model shows (WCAG 2.2, 1.1.1), with its map credit as a link, and the panel
// passes axe at AA.
test('each world icon describes its model, credits the map and passes axe', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('https://**', route => route.abort());
  await page.addInitScript(() => {
    localStorage.setItem('chronos.perf', 'low');
    localStorage.setItem('ce_seen_intro_v3', '1');
    localStorage.setItem('ce_seen_welcome', '1');
  });
  await page.goto('/');
  await page.addStyleTag({ content: '.globe { width: 200px; height: 120px; }' });
  for (const [name, words] of [
    ['Parthenon', '8 by 17 fluted Doric columns'],
    ['Angkor Wat', 'five towers shaped like lotus buds'],
    ['Taj Mahal', '73 m high'],
    ['Al Khazneh', '25.3 m wide and 39.1 m high'],
    ['Pont du Gard', '48.8 m high'],
  ]) {
    await page.getByRole('combobox', { name: /Search people/ }).fill(name);
    await page.locator('.search-results li').filter({ hasText: name }).filter({ hasText: /monument/i }).first().click();
    const note = page.locator('.model-credit').filter({ hasText: words });
    await expect(note).toBeVisible();
    await expect(note.getByRole('link', { name: /OpenStreetMap contributors/ }))
      .toHaveAttribute('href', 'https://www.openstreetmap.org/copyright');
    const audit = await new AxeBuilder({ page }).include('.model-credit')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(audit.violations, name).toEqual([]);
  }
});
