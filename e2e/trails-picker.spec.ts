import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const audit = async (page: Page) => (await new AxeBuilder({ page }).include('.life-trail')
  .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()).violations;

test('the full list loads only when the picker is used, and works by keyboard', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', request => {
    if (request.url().includes('/data/life-trails')) requests.push(new URL(request.url()).pathname);
  });
  await page.goto('/?text=1');
  const trail = page.getByRole('region', { name: 'Life Trails' });
  const picker = trail.getByRole('combobox', { name: /find a person/ });
  await expect(picker).toHaveAttribute('aria-expanded', 'false');
  expect(requests).toEqual([]);

  await picker.focus();
  await expect.poll(() => requests).toEqual(['/data/life-trails-index.json']);
  await picker.press('ArrowDown');
  await expect(picker).toHaveAttribute('aria-expanded', 'true');
  await expect(trail).toContainText(/\d{3} people, earliest first\./);
  const options = trail.getByRole('option');
  const total = Number(await options.first().getAttribute('aria-setsize'));
  expect(total).toBeGreaterThan(290);
  // Only a page of rows is drawn, and the rest follow as they are reached.
  expect(await options.count()).toBeLessThan(50);
  expect(await audit(page)).toEqual([]);
  for (let i = 0; i < 7; i++) await picker.press('PageDown');
  expect(await options.count()).toBeGreaterThan(60);
  const active = trail.getByRole('option', { selected: true });
  await expect(active).toBeInViewport();
  await expect(picker).toHaveAttribute('aria-activedescendant', (await active.getAttribute('id'))!);

  await picker.press('Escape');
  await expect(picker).toHaveAttribute('aria-expanded', 'false');
  await expect(picker).toBeFocused();

  await picker.fill('ARISTÓTLE');
  await expect(trail).toContainText('1 person found.');
  await picker.press('ArrowDown');
  expect(await audit(page)).toEqual([]);
  await picker.press('Enter');
  await expect(picker).toHaveValue('Aristotle');
  await expect(picker).toBeFocused();
  await expect(trail).toContainText('Stageira');
  expect(requests).toEqual(['/data/life-trails-index.json', '/data/life-trails/q868.json']);

  await picker.fill('zzzz');
  await expect(trail).toContainText('No Life Trails found for “zzzz”.');
  expect(await audit(page)).toEqual([]);
  await picker.press('Escape');
  await expect(picker).toHaveValue('Aristotle');
});

test('without the full list the curated trails still work and the list can be reloaded', async ({ page }) => {
  await page.route('**/data/life-trails-index.json', route => route.fulfill({ status: 503, body: 'Unavailable' }));
  await page.goto('/?text=1');
  const trail = page.getByRole('region', { name: 'Life Trails' });
  const picker = trail.getByRole('combobox');
  await picker.click();
  await expect(trail).toContainText('Could not load the full list. 40 people are available.');
  expect(await audit(page)).toEqual([]);
  await picker.fill('Marie Curie');
  await picker.press('Enter');
  await expect(trail).toContainText('Warsaw');
  await page.unroute('**/data/life-trails-index.json');
  await trail.getByRole('button', { name: 'Reload list' }).press('Enter');
  await expect(trail.getByRole('button', { name: 'Reload list' })).toHaveCount(0);
  await expect(picker).toBeFocused();
  await picker.fill('Aristotle');
  await expect(trail.getByRole('option')).toHaveCount(1);
});

test('the open picker fits a 320 pixel wide screen with large touch targets', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/?text=1');
  const trail = page.getByRole('region', { name: 'Life Trails' });
  await trail.getByRole('combobox').click();
  const option = trail.getByRole('option').first();
  await expect(option).toBeVisible();
  expect((await option.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('finding a person in the main search opens their generated trail on the globe', async ({ page }) => {
  test.slow();
  await page.route('https://**', route => route.abort());
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      const style = document.createElement('style');
      style.textContent = '.globe { width: 200px; height: 120px; }';
      document.head.append(style);
    });
    localStorage.setItem('chronos.perf', 'low');
    localStorage.setItem('ce_seen_intro_v3', '1');
    localStorage.setItem('ce_seen_welcome', '1');
  });
  const requests: string[] = [];
  page.on('request', request => {
    if (request.url().includes('/data/life-trails')) requests.push(new URL(request.url()).pathname);
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const search = page.locator('#chronos-search');
  await expect(search).toBeVisible();
  // Nothing about the generated trails is fetched while the globe starts.
  expect(requests).toEqual([]);
  await search.fill('Aristotle');
  // A discovery shares the name, so choose the row for the person.
  await page.locator('#chronos-search-results .search-row').filter({ hasText: 'Person' }).filter({ hasText: 'Aristotle' }).click();
  const trail = page.locator('.info-panel .life-trail');
  await expect(trail).toContainText('Stageira');
  await expect(trail.getByRole('combobox')).toHaveValue('Aristotle');
  expect(requests).toEqual(['/data/life-trails-index.json', '/data/life-trails/q868.json']);
  expect((await new AxeBuilder({ page }).include('.info-panel').analyze()).violations).toEqual([]);
});
