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
  const next = trail.getByRole('button', { name: 'Next' });
  await trail.getByText('Previous').press('Enter');
  await next.press('Space');
  await expect(next).toBeFocused();
  await expect(next).toBeDisabled();
  await page.keyboard.press('Enter');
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
  await trail.getByRole('combobox').selectOption({ label: 'Hannibal Barca' });
  await expect(trail).toContainText('c. 247 BCE · Carthage');
  await jump(-210);
  await expect(trail).toContainText('Last known stop by 210 BCE');
  await jump(-216);
  await expect(trail).toContainText('Capua');
  await trail.getByText('Previous').press('Enter');
  await expect(trail).toContainText('216 BCE · Cannae');
  expect((await new AxeBuilder({ page }).include('.life-trail').analyze()).violations).toEqual([]);
  await trail.getByRole('combobox').selectOption('q8409');
  await expect(trail).toContainText('356 BCE · Pella');
  await expect(trail).toContainText('Timeline 356 BCE');
  await jump(-323);
  await expect(trail).toContainText('323 BCE · Babylon');
  await jump(-322);
  await expect(trail).toContainText('Outside this lifetime');
});

test('globe follows timeline years, rewinds and dismisses without covering the rail', async ({ page }) => {
  test.slow();
  await page.route('https://**', route => route.abort());
  await page.route('https://en.wikipedia.org/api/rest_v1/page/summary/**', route =>
    route.fulfill({ json: { thumbnail: { source: 'https://upload.wikimedia.org/320px-portrait.png' } } }));
  await page.route('https://upload.wikimedia.org/960px-portrait.png', route =>
    route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="600"/>' }));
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
  const trail = page.locator('.info-panel .life-trail');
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
  const landfall = await marker();
  await trail.getByText('Previous').press('Enter');
  await expect(trail).toContainText('Cuba');
  await expect.poll(marker).not.toBe(landfall);
  await trail.getByText('Next').press('Space');
  await expect.poll(marker).toBe(landfall);
  await jump(1451);
  await expect.poll(marker).toBe(start);
  await jump(1000);
  await expect(trail).toContainText('Vinland');
  expect((await new AxeBuilder({ page }).include('.info-panel .life-trail').analyze()).violations).toEqual([]);
  await page.setViewportSize({ width: 360, height: 568 });
  await expect(trail.getByRole('img', { name: /Leif Erikson/ })).toBeVisible();
  expect(await page.locator('.info-panel').evaluate(el =>
    el.getBoundingClientRect().bottom <= document.querySelector('.timeline')!.getBoundingClientRect().top)).toBe(true);
  await trail.getByRole('combobox').selectOption('q7322');
  await expect(trail).toContainText('Genoa');
  await expect(trail.getByRole('img', { name: /Christopher Columbus/ })).toBeVisible();
  await page.getByRole('button', { name: 'Close Life Trails' }).press('Enter');
  await expect.poll(marker).toBeNull();
  const slider = page.getByRole('slider', { name: /Timeline —/ });
  await expect(slider).toBeFocused();
  await slider.press('End');
  await expect(trail).toHaveCount(0);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.getByRole('button', { name: 'Journeys' }).press('Enter');
  await page.getByRole('button', { name: 'Life Trails', exact: true }).press('Enter');
  await expect(trail.getByRole('combobox')).toBeFocused();
});

test('Scientists & Inventors can be explored by keyboard in text view', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?text=1');
  const trail = page.getByRole('region', { name: 'Life Trails' });
  for (const name of ['Galileo Galilei', 'Charles Darwin', 'Nikola Tesla', 'Marie Curie']) {
    await trail.getByRole('combobox').selectOption({ label: name });
    const status = trail.getByRole('status');
    await expect(status).toContainText('Born ');
    await expect(trail.getByRole('link', { name: 'Wikipedia · ' + name })).toHaveAttribute(
      'href', 'https://en.wikipedia.org/wiki/' + name.replaceAll(' ', '_'));
    await trail.getByRole('button', { name: 'Next' }).press('Enter');
    await expect(status).toContainText('Stop 2 of');
    await trail.getByRole('button', { name: 'Previous' }).press('Space');
    await expect(status).toContainText('Stop 1 of');
    expect((await new AxeBuilder({ page }).include('.life-trail').analyze()).violations).toEqual([]);
  }
});
