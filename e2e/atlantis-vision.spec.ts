import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Plato's Atlantis, imagined: an opt-in vision on the Richat. The label that
// says it is no evidence must stand before AND while the city is shown, and
// both states must pass WCAG 2.2 AA (the "on" button once failed contrast).
// Atlas is the one light skin: the "off" button was unreadable on it.
for (const skin of ['chart', 'atlas']) test(`the Atlantis vision keeps its disclaimer, works by keyboard and passes axe (${skin})`, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('https://**', route => route.abort());
  await page.addInitScript(skin => {
    localStorage.setItem('ce_skin', skin);
    localStorage.setItem('chronos.perf', 'low');
    localStorage.setItem('ce_seen_intro_v3', '1');
    localStorage.setItem('ce_seen_welcome', '1');
  }, skin);
  await page.goto('/');
  await page.addStyleTag({ content: '.globe { width: 200px; height: 120px; }' });
  await page.getByRole('combobox', { name: /Search people/ }).fill('Richat');
  await page.locator('.search-results li').filter({ hasText: /Richat Structure/ }).first().click();

  const vision = page.locator('.atlantis-vision');
  const audit = async () => (await new AxeBuilder({ page }).include('.info-panel')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()).violations;
  await expect(vision).toContainText('A representation, not evidence.');
  await expect(vision).toContainText('no trace of a city has ever been found here');
  expect(await audit()).toEqual([]);

  // One toggle whose name never changes: aria-pressed alone says which is shown.
  const toggle = vision.getByRole('button', { name: "Plato's Atlantis, imagined", exact: true });
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(toggle).toHaveAccessibleDescription('A representation, not evidence.');
  await toggle.hover();
  await page.waitForTimeout(300); // the hover colour fades in
  expect(await audit()).toEqual([]);
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(vision).toContainText('Press the button again for the real Richat.');
  await expect(vision).toContainText('A representation, not evidence.');
  await expect(vision).toContainText('drawn larger than life');
  const box = (await toggle.boundingBox())!;
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24);
  expect(await audit()).toEqual([]);

  await page.keyboard.press('Space');
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');

  // The panel closes by keyboard too.
  const close = page.getByRole('button', { name: 'Close panel' });
  await close.focus();
  await page.keyboard.press('Enter');
  await expect(vision).toHaveCount(0);
});
