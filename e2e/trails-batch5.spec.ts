import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { chooseTrail } from './trailPicker';

for (const [name, first, last] of [
  ['William Shakespeare', '1564 CE · Stratford-upon-Avon', '1616 CE · New Place'],
  ['Albert Einstein', '1879 CE · Ulm', '1955 CE · Princeton Hospital'],
  ['Confucius', 'c. 551 BCE · Zou', '479 BCE · Qufu'],
  ['Isaac Newton', '1643 CE · Woolsthorpe Manor', '1727 CE · Kensington'],
  ['Victor Hugo', '1802 CE · Besançon', '1885 CE · Avenue Victor-Hugo'],
]) {
  test(`${name}'s trail can be walked by keyboard from birth to death`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/?text=1');
    const trail = page.getByRole('region', { name: 'Life Trails' });
    await chooseTrail(trail, name);
    const status = trail.getByRole('status');
    await expect(status).toContainText(first);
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
