import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('Text view rewinds, steps within a year and hides stops outside the lifespan', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?text=1');
  const trail = page.getByRole('region', { name: 'Life Trails' });
  await trail.getByRole('combobox').selectOption('q7322');
  await expect(trail).toContainText('Genoa');
  const jump = async (year: number) => {
    await page.locator('#text-year').fill(String(year));
    await page.locator('#text-year').press('Enter');
  };
  await jump(1506);
  await expect(trail).toContainText('Valladolid');
  await jump(1492);
  await expect(trail).toContainText('Hispaniola');
  await trail.getByText('Previous').press('Enter');
  await expect(trail).toContainText('Cuba');
  await trail.getByText('Next').press('Space');
  await expect(trail).toContainText('Hispaniola');
  expect((await new AxeBuilder({ page }).include('.life-trail').analyze()).violations).toEqual([]);
  for (const year of [1449, 1507]) {
    await jump(year);
    await expect(trail).toContainText('Outside this lifetime');
  }
  await trail.getByRole('combobox').selectOption('q42838');
  await jump(1000);
  await expect(trail).toContainText('Vinland');
  await jump(999);
  await expect(trail).toContainText('Norway');
  await trail.getByText('Play trail').click();
  await expect(trail).toContainText('Helluland');
  await trail.getByText('Pause trail').click();
});

test('globe timeline arrows advance, rewind and hide the route', async ({ page }) => {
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
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Journeys' }).click();
  await page.getByRole('button', { name: 'Life Trails', exact: true }).click();
  const trail = page.getByRole('region', { name: 'Life Trails' });
  await trail.getByRole('combobox').selectOption('q7322');
  await expect(trail).toContainText('Genoa');
  const entities = () => page.evaluate(async () => {
    const { getViewer } = await import('/src/lib/globeModels.ts');
    const viewer = getViewer();
    const route = viewer.entities.getById('life-trail-route');
    const marker = viewer.entities.getById('life-trail-location');
    return [route?.polyline.positions.getValue(viewer.clock.currentTime).length ?? 0, !!marker];
  });
  const slider = page.getByRole('slider', { name: /Timeline —/ });
  for (let i = 0; i < 3; i++) await slider.press('ArrowRight');
  await expect(trail).toContainText('Lisbon');
  await expect.poll(entities).toEqual([2, true]);
  await slider.press('ArrowLeft');
  await expect(trail).toContainText('Genoa');
  await expect.poll(entities).toEqual([0, true]);
  await slider.press('End');
  await expect(trail).toContainText('Outside this lifetime');
  await expect.poll(entities).toEqual([0, false]);
});
