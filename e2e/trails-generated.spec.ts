import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('generated Life Trails load only when opened and remain accessible', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const requests: string[] = [];
  page.on('request', request => {
    if (request.url().includes('/data/life-trails/')) requests.push(new URL(request.url()).pathname);
  });
  await page.goto('/?text=1');
  const trail = page.getByRole('region', { name: 'Life Trails' });
  const picker = trail.getByRole('combobox');
  await expect(picker).toBeVisible();
  expect(requests).toEqual([]);

  await picker.selectOption('q868');
  await expect(trail).toContainText('Stageira');
  expect(requests).toHaveLength(1);
  expect(requests[0]).toContain('/q868.json');
  await expect(trail).toContainText('Aristotle');
  await trail.getByText('All stops and sources').click();
  await expect(trail.getByRole('link', { name: /Wikidata · Aristotle/ }).first()).toBeVisible();
  await trail.getByRole('button', { name: /Assos/ }).press('Enter');
  await expect(trail.getByRole('status').first()).toContainText('Assos');
  expect((await new AxeBuilder({ page }).include('.life-trail').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()).violations).toEqual([]);

  await picker.selectOption('q7186');
  await expect(trail).toContainText('Warsaw');
  await picker.selectOption('q868');
  await expect(trail).toContainText('Stageira');
  expect(requests).toHaveLength(1);
});

test('a failed generated trail can be retried', async ({ page }) => {
  await page.goto('/?text=1');
  const trail = page.getByRole('region', { name: 'Life Trails' });
  await page.route('**/data/life-trails/q1001.json', route => route.fulfill({ status: 503, body: 'Unavailable' }));
  await trail.getByRole('combobox').selectOption('q1001');
  await expect(trail).toContainText('Could not load the Life Trail for Mahatma Gandhi');
  await page.unroute('**/data/life-trails/q1001.json');
  await trail.getByRole('button', { name: 'Try again' }).click();
  await expect(trail).toContainText('Porbandar');
});

test('a generated trail beside the timeline passes axe in the globe view', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('https://**', route => route.abort());
  await page.addInitScript(() => {
    localStorage.setItem('chronos.perf', 'low');
    localStorage.setItem('ce_seen_intro_v3', '1');
    localStorage.setItem('ce_seen_welcome', '1');
  });
  await page.goto('/');
  await page.addStyleTag({ content: '.globe { width: 200px; height: 120px; }' });
  await page.getByRole('button', { name: 'Journeys' }).press('Enter');
  await page.getByRole('button', { name: 'Life Trails', exact: true }).press('Enter');
  const trail = page.locator('.info-panel .life-trail');
  await trail.getByRole('combobox').selectOption('q868');
  await expect(trail).toContainText('Stageira');
  // A long timeline title must keep its full words inside the button's name.
  await expect(page.getByRole('button', { name: 'Hippocratic medicine' })).toHaveText(/Hippocratic medicine$/);
  expect((await new AxeBuilder({ page }).include('.info-panel').include('.timeline')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()).violations).toEqual([]);
});
