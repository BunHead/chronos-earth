import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { chooseTrail } from './trailPicker';

for (const [name, first, last] of [
  ['Ibn Battuta', '1304 CE · Tangier', '1368 CE · Morocco'],
  ['Zheng He', '1371 CE · Kunyang', '1433 CE · Calicut'],
  ['Ferdinand Magellan', '1480 CE · Northern Portugal', '1521 CE · Mactan'],
  ['James Cook', '1728 CE · Marton', '1779 CE · Kealakekua Bay'],
]) {
  test(`${name}'s trail can be walked by keyboard from birth to death`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/?text=1');
    const trail = page.getByRole('region', { name: 'Life Trails' });
    await chooseTrail(trail, name);
    await expect(trail).toContainText(first);
    const status = trail.getByRole('status');
    const total = Number((await status.textContent())!.match(/Stop 1 of (\d+)/)![1]);
    const next = trail.getByRole('button', { name: 'Next' });
    for (let stop = 2; stop <= total; stop++) {
      await next.press('Enter');
      await expect(status).toContainText(`Stop ${stop} of ${total}`);
    }
    await expect(status).toContainText(last);
    await expect(next).toBeDisabled();
    const axe = new AxeBuilder({ page }).include('.life-trail')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']);
    expect((await axe.analyze()).violations).toEqual([]);
  });
}
