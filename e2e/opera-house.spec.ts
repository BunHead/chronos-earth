import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// The Opera House model is non-text content: the info panel says in words what
// it shows (WCAG 2.2, 1.1.1), in text that keeps AA contrast.
test('the Sydney Opera House panel describes its model, credits its plan and passes axe', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('https://**', (route) => route.abort());
  await page.addInitScript(() => {
    localStorage.setItem('chronos.perf', 'low');
    localStorage.setItem('ce_seen_intro_v3', '1');
    localStorage.setItem('ce_seen_welcome', '1');
  });
  await page.goto('/');
  await page.addStyleTag({ content: '.globe { width: 200px; height: 120px; }' });
  await page.getByRole('combobox', { name: /Search people/ }).fill('Sydney Opera House');
  await page.locator('.search-results li').filter({ hasText: /Sydney Opera House/ }).filter({ hasText: /monument/i }).first().click();
  const note = page.locator('.model-credit').filter({ hasText: '3D Sydney Opera House' });
  await expect(note).toContainText('75.2 m sphere');
  await expect(note.getByRole('link', { name: /OpenStreetMap contributors/ })).toHaveAttribute('href', 'https://www.openstreetmap.org/copyright');
  const audit = await new AxeBuilder({ page }).include('.peveril-note')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(audit.violations).toEqual([]);
});
