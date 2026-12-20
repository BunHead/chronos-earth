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

test('globe follows timeline years, rewinds and dismisses without covering the rail', async ({ page }) => {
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
  const jump = async (year: number) => {
    const search = page.locator('#chronos-search');
    await search.fill(String(year));
    await page.getByText('Jump the timeline to this year').click();
  };
  const trail = page.locator('.trail-caption');
  const marker = () => page.evaluate(async () => {
    const { getViewer } = await import('/src/lib/globeModels.ts');
    const viewer = getViewer();
    const ship = viewer.entities.getById('life-trail-location');
    return ship?.position.getValue(viewer.clock.currentTime).x ?? null;
  });
  await jump(1451);
  await expect(trail).toContainText('Genoa');
  await expect.poll(marker).not.toBeNull();
  const start = await marker();
  await jump(1492);
  await expect(trail).toContainText('Hispaniola');
  await expect.poll(marker).not.toBe(start);
  await jump(1451);
  await expect.poll(marker).toBe(start);
  await jump(1000);
  await expect(trail).toContainText('Vinland');
  expect((await new AxeBuilder({ page }).include('.trail-caption').analyze()).violations).toEqual([]);
  await page.setViewportSize({ width: 360, height: 568 });
  await expect(trail).toBeInViewport({ ratio: 1 });
  expect(await trail.evaluate(el => el.getBoundingClientRect().bottom <
    document.querySelector('.timeline')!.getBoundingClientRect().top)).toBe(true);
  await trail.getByRole('button').press('Enter');
  await expect.poll(marker).toBeNull();
  const slider = page.getByRole('slider', { name: /Timeline —/ });
  await expect(slider).toBeFocused();
  await slider.press('End');
  await expect(trail).toHaveCount(0);
});
