import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.beforeEach(async ({ page }) => {
  await page.route('https://**', route => route.abort());
  await page.addInitScript(() => {
    // Bound software WebGL cost while exercising the real UI at desktop widths.
    document.addEventListener('DOMContentLoaded', () => {
      const style = document.createElement('style');
      style.textContent = '.globe { width: 200px; height: 120px; }';
      document.head.append(style);
    });
    localStorage.setItem('chronos.perf', 'low');
    localStorage.setItem('ce_seen_intro_v3', '1');
    localStorage.setItem('ce_seen_welcome', '1');
  });
});

test('Hastings header, keyboard controls and fullscreen restoration', async ({ page }) => {
  await page.goto('/');
  const search = page.getByRole('combobox', { name: /Search people/ });
  await search.fill('Hastings');
  await page.locator('.search-results li').filter({hasText: /Battle.*Hastings/i}).first().click();
  await page.getByText('Zoom to battle', {exact:false}).click();
  await expect(page.locator('.hastings-map-hud')).toBeVisible();
  for (const width of [1024, 1280, 1440, 1920]) {
    await page.setViewportSize({width, height: 900});
    await expect.poll(() => page.evaluate(() => {
      const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
      return box('.brand').right <= box('.search-box').left || box('.brand').bottom <= box('.search-box').top;
    })).toBe(true);
  }
  const audit = await new AxeBuilder({page}).include('.view-controls')
    .withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
  expect(audit.violations).toEqual([]);
  const bars = page.getByRole('button', {name:'Hide top bars'});
  await bars.focus();
  await page.keyboard.press('Space');
  await expect(search).toBeHidden();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.locator('.battle-hud')).toBeHidden();
  await expect(page.locator('.border-legend')).toBeHidden();
  await page.getByRole('button', {name:'Exit fullscreen'}).click();
  await expect(page.locator('.battle-hud')).toBeVisible();
  await expect(search).toBeHidden();
  await page.getByRole('button', {name:'Show top bars'}).click();
  await expect(search).toBeVisible();
});

test('idle intro wakes on focus and respects reduced motion', async ({page}) => {
  await page.goto('/?intro=1');
  const bar = page.locator('.formation-controls');
  await expect(bar).toHaveCSS('opacity','0.1');
  await bar.hover();
  await expect(bar).toHaveCSS('opacity','1');
  await page.mouse.move(0, 0);
  await expect(bar).toHaveCSS('opacity','0.1');
  await bar.getByText('Pause').focus();
  await expect(bar).toHaveCSS('opacity','1');
  await page.keyboard.press('Enter');
  await expect(bar).toHaveAttribute('data-playing','false');
  await page.emulateMedia({reducedMotion:'reduce'});
  await bar.getByText('Play').click();
  await page.mouse.move(0,0);
  await bar.getByText('Pause').blur();
  expect(await bar.evaluate(el => parseFloat(getComputedStyle(el).transitionDuration))).toBeLessThan(.001);
  await expect(bar).toHaveCSS('opacity','1');
});

test('browser fullscreen follows display mode and permits restoring the UI', async ({page}) => {
  // Headless Chromium cannot toggle browser chrome with a synthetic F11.
  await page.addInitScript(() => {
    const match = window.matchMedia.bind(window);
    const query = '(display-mode: fullscreen)';
    const media = match(query);
    window.matchMedia = value => value === query ? media : match(value);
    window.addEventListener('test-display', event => {
      Object.defineProperty(media, 'matches', { configurable: true, value: (event as CustomEvent).detail });
      media.dispatchEvent(new Event('change'));
    });
  });
  const display = (fullscreen: boolean) => page.evaluate(detail => {
    window.dispatchEvent(new CustomEvent('test-display', { detail }));
  }, fullscreen);
  await page.goto('/');
  const header = page.getByRole('banner');
  await expect(header).toBeVisible();
  await display(true);
  await expect(header).toBeHidden();
  await page.getByRole('button', {name: /Restore controls/}).click();
  await expect(header).toBeVisible();
  await display(false);
  await expect(page.getByRole('button', {name:'Enter fullscreen'})).toBeVisible();
});
