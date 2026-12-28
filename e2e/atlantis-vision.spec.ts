import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Plato's Atlantis, imagined: an opt-in vision on the Richat. The label that
// says it is no evidence must stand before AND while the city is shown, and
// both states must pass WCAG 2.2 AA (the "on" button once failed contrast).
test('the Atlantis vision keeps its disclaimer, works by keyboard and passes axe', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('https://**', route => route.abort());
  await page.addInitScript(() => {
    localStorage.setItem('chronos.perf', 'low');
    localStorage.setItem('ce_seen_intro_v3', '1');
    localStorage.setItem('ce_seen_welcome', '1');
  });
  await page.goto('/');
  await page.addStyleTag({ content: '.globe { width: 200px; height: 120px; }' });
  await page.getByRole('combobox', { name: /Search people/ }).fill('Richat');
  await page.locator('.search-results li').filter({ hasText: /Richat Structure/ }).first().click();

  const vision = page.locator('.atlantis-vision');
  const audit = async () => (await new AxeBuilder({ page }).include('.atlantis-vision')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()).violations;
  await expect(vision).toContainText('A representation, not evidence.');
  await expect(vision).toContainText('no trace of a city has ever been found here');
  expect(await audit()).toEqual([]);

  await vision.getByRole('button', { name: /Plato's Atlantis, imagined/ }).focus();
  await page.keyboard.press('Enter');
  const back = vision.getByRole('button', { name: /Back to the real Richat/ });
  await expect(back).toBeFocused();
  await expect(vision).toContainText('A representation, not evidence.');
  await expect(vision).toContainText('drawn larger than life');
  const box = (await back.boundingBox())!;
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24);
  expect(await audit()).toEqual([]);

  await page.keyboard.press('Enter');
  await expect(vision.getByRole('button', { name: /Plato's Atlantis, imagined/ })).toBeFocused();
});

test('searching "Atlantis" says why the Richat matched and opens on the vision', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('https://**', route => route.abort());
  await page.addInitScript(() => {
    localStorage.setItem('chronos.perf', 'low');
    localStorage.setItem('ce_seen_intro_v3', '1');
    localStorage.setItem('ce_seen_welcome', '1');
  });
  await page.goto('/');
  await page.addStyleTag({ content: '.globe { width: 200px; height: 120px; }' });
  const search = page.getByRole('combobox', { name: /Search people/ });
  const richat = page.locator('.search-results li').filter({ hasText: /Richat Structure/ });
  const why = "Plato's Atlantis (imagined) · c. 9600 BCE";

  // By its own name: no Plato in the row, and the real landform on arrival.
  await search.fill('Richat');
  await expect(richat).not.toContainText('Plato');
  await search.press('Enter');
  const vision = page.locator('.atlantis-vision');
  await expect(vision.getByRole('button', { name: /Plato's Atlantis, imagined/ })).toBeVisible();

  await search.fill('Atlantis');
  await expect(richat).toContainText(why);
  await expect(page.locator('.search-results li').first()).toContainText('Richat');
  const rows = await new AxeBuilder({ page }).include('.search-results')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(rows.violations).toEqual([]);
  await search.press('Enter');
  await expect(vision.getByRole('button', { name: /Back to the real Richat/ })).toBeInViewport();
  await expect(vision.getByText('A representation, not evidence.')).toBeInViewport();

  const words = vision.locator('.plato-words');
  await words.locator('summary').press('Enter');
  await expect(words).toContainText('a single day and night of misfortune');
  await expect(words.getByRole('link', { name: /Timaeus/ })).toHaveAttribute('href', 'https://classics.mit.edu/Plato/timaeus.html');
  await expect(words.getByRole('link', { name: /Critias/ })).toHaveAttribute('href', 'https://classics.mit.edu/Plato/critias.html');
  const audit = await new AxeBuilder({ page }).include('.atlantis-vision')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(audit.violations).toEqual([]);
});
