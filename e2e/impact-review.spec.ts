import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('review all four concepts and keep a local favourite', async ({ page }) => {
  await page.goto('/?impact=review');
  const next = page.getByRole('button', { name: /Next/ });
  const favourite = page.getByRole('button', { name: /Favourite/ });
  await next.focus();
  for (const title of ['Golden arc', 'Magma tide', 'Ice and fire', 'Ember crown']) {
    await expect(page.getByRole('heading', { level: 2 })).toHaveText(title);
    await page.getByRole('img').evaluate((image: HTMLImageElement) => image.decode());
    const result = await new AxeBuilder({ page }).withTags([
      'wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa',
    ]).analyze();
    expect(result.violations).toEqual([]);
    await next.press('Enter');
  }
  await expect(page.getByRole('heading', { level: 2 })).toHaveText('Golden arc');
  await page.getByRole('button', { name: /Previous/ }).click();
  await favourite.press('Space');
  await page.reload();
  await expect(page.getByRole('status')).toContainText('Ember crown');
  await page.setViewportSize({ width: 320, height: 568 });
  expect(await page.locator('main').evaluate(el => el.scrollWidth)).toBeLessThanOrEqual(320);
  await next.click();
  await expect(page.getByRole('heading', { level: 2 })).toHaveText('Magma tide');
});
