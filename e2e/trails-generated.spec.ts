import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { chooseTrail } from './trailPicker';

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

  await chooseTrail(trail, 'q868');
  await expect(trail).toContainText('Stageira');
  expect(requests).toHaveLength(1);
  expect(requests[0]).toContain('/q868.json');
  await expect(trail).toContainText('Aristotle');
  await trail.getByText('All stops and sources').click();
  await expect(trail.getByRole('link', { name: /Wikidata · Aristotle/ }).first()).toBeVisible();
  await trail.getByRole('button', { name: /Assos/ }).press('Enter');
  await expect(trail.getByRole('status').first()).toContainText('Assos');
  expect((await new AxeBuilder({ page }).include('.life-trail').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()).violations).toEqual([]);

  await chooseTrail(trail, 'q7186');
  await expect(trail).toContainText('Warsaw');
  await chooseTrail(trail, 'q868');
  await expect(trail).toContainText('Stageira');
  expect(requests).toHaveLength(1);
});

test('a failed generated trail can be retried', async ({ page }) => {
  await page.goto('/?text=1');
  const trail = page.getByRole('region', { name: 'Life Trails' });
  await page.route('**/data/life-trails/q1001.json', route => route.fulfill({ status: 503, body: 'Unavailable' }));
  await chooseTrail(trail, 'q1001');
  await expect(trail).toContainText('Could not load the Life Trail for Mahatma Gandhi');
  await page.unroute('**/data/life-trails/q1001.json');
  await trail.getByRole('button', { name: 'Try again' }).click();
  await expect(trail).toContainText('Porbandar');
});
