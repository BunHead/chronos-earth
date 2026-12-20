import { expect, test } from '@playwright/test';

test('keyboard copy restores the selected site without seeking to its original date', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.route('https://**', route => route.abort());
  await page.addInitScript(() => {
    localStorage.setItem('ce_seen_welcome', '1');
    localStorage.setItem('chronos.perf', 'low');
    document.addEventListener('DOMContentLoaded', () => {
      const style = document.createElement('style');
      style.textContent = '.globe { width: 200px; height: 120px; }';
      document.head.append(style);
    });
  });
  await page.goto('/?time=500&feature=site:gobekli-tepe&cam=12,45,2000000,30,-55');
  const title = page.locator('.info-title');
  await expect(title).toContainText('Göbekli Tepe');
  await page.getByRole('button', { name: 'Menu', exact: true }).press('Enter');
  const copy = page.getByRole('button', { name: 'Copy link' });
  await copy.press('Enter');
  await expect(page.locator('.copy-status')).toHaveText('Link copied');
  await expect(copy).toBeFocused();
  const url = new URL(await page.evaluate(() => navigator.clipboard.readText()));
  expect(url.searchParams.get('time')).toBe('500');
  expect(url.searchParams.get('feature')).toBe('site:gobekli-tepe');
  expect(url.searchParams.get('cam')?.split(',').map(Number)).toEqual([12, 45, 2000000, 30, -55]);
  await page.goto(url.href);
  await expect(title).toContainText('Göbekli Tepe');
});
