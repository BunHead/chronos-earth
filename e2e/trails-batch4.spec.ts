import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { chooseTrail } from './trailPicker';

const batch = [
  ['q1618', '1902 CE · Detroit', '1974 CE · Kipahulu'],
  ['q1615', '1930 CE · Near Wapakoneta', '2012 CE · Cincinnati'],
  ['q102527', '1868 CE · Stoke Damerel', '1912 CE · Last camp'],
  ['q230299', '1864 CE · Cochran’s Mills', '1922 CE · New York City'],
  ['q7226', 'c. 1412 CE · Domrémy', '1431 CE · Old Marketplace'],
  ['q1048', '100 BCE · Rome', '44 BCE · Theatre of Pompey'],
  ['q517', '1769 CE · Ajaccio', '1821 CE · Longwood House'],
  ['q8027', '1929 CE · Auburn Avenue', '1968 CE · Lorraine Motel'],
  ['cur-florence-nightingale', '1820 CE · Florence', '1910 CE · South Street'],
];

test('Batch 4 trails step from birth to death with no accessibility violations', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?text=1');
  const trail = page.getByRole('region', { name: 'Life Trails' });
  for (const [id, birth, death] of batch) {
    await chooseTrail(trail, id);
    await expect(trail.getByRole('status')).toContainText(birth);
    const axe = new AxeBuilder({ page }).include('.life-trail')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']);
    expect((await axe.analyze()).violations).toEqual([]);
    const next = trail.getByRole('button', { name: 'Next' });
    const stops = Number((await trail.getByRole('status').innerText()).match(/of (\d+)/)![1]);
    for (let i = 1; i < stops; i++) {
      await next.press('Enter');
      await expect(trail.getByRole('status')).toContainText(`Stop ${i + 1} of ${stops}`);
    }
    await expect(trail.getByRole('status')).toContainText(death);
    await expect(next).toBeDisabled();
  }
});

test('the globe keeps Batch 4 controls in the side panel, under the portrait', async ({ page }) => {
  test.slow();
  await page.route('https://**', route => route.abort());
  await page.route('https://en.wikipedia.org/api/rest_v1/page/summary/**', route =>
    route.fulfill({ json: { thumbnail: { source: 'https://upload.wikimedia.org/320px-portrait.png' } } }));
  await page.route('https://upload.wikimedia.org/960px-portrait.png', route =>
    route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="600"/>' }));
  await page.addInitScript(() => {
    // A small globe keeps software rendering quick. The panel is full size.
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
  await page.locator('#chronos-search').fill('-100');
  await page.getByText('Jump the timeline to this year').click();
  const trail = page.locator('.info-panel .life-trail');
  await expect(trail).toContainText('100 BCE · Rome');
  // One controls component serves everyone, so a BCE, a polar and a world trail are enough.
  for (const [id, birth] of batch.filter(([id]) => ['q102527', 'q230299', 'q1048'].includes(id))) {
    await chooseTrail(trail, id);
    await expect(trail).toContainText(birth);
    const portrait = (await trail.getByRole('img').boundingBox())!;
    const picker = (await trail.getByRole('combobox').boundingBox())!;
    expect(picker.y).toBeGreaterThanOrEqual(portrait.y + portrait.height);
  }
  await expect(page.locator('.life-trail')).toHaveCount(1);
});
