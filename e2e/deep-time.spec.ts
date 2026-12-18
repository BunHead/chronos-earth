import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('inspect, replay and revisit deep time with the keyboard', async ({ page }) => {
  await page.route('https://**', route => route.abort());
  await page.addInitScript(() => {
    localStorage.setItem('chronos.perf', 'low');
    // Limit software WebGL work without changing the mobile controls' viewport.
    document.addEventListener('DOMContentLoaded', () => {
      const style = document.createElement('style');
      style.textContent = '.globe { width: 200px; height: 120px; }';
      document.head.append(style);
    });
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/?intro=1');
  const player = page.locator('.formation-controls');
  const buttons = player.locator('.deep-stages button');
  await expect(buttons).toHaveCount(7);
  await expect(player.getByText('Play', { exact: true })).toBeVisible();
  await buttons.first().focus();
  await page.keyboard.press('End');
  await expect(buttons.last()).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(buttons.last()).toHaveAttribute('aria-current', 'step');
  await expect(player.getByRole('status')).toContainText('First life');
  await player.getByText('Restart stage').click();
  await expect(player.getByText('Pause')).toBeVisible();
  await buttons.first().click();
  await expect(player.getByText('Play', { exact: true })).toBeVisible();
  await expect(page.locator('.view-controls')).toBeHidden();
  for (const button of await player.getByRole('button').all()) {
    const box = await button.boundingBox();
    expect(Math.min(box!.width, box!.height)).toBeGreaterThanOrEqual(44);
  }
  const audit = async (selector: string) => {
    const result = await new AxeBuilder({ page }).include(selector)
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(result.violations).toEqual([]);
  };
  await audit('.formation-controls');
  await page.keyboard.press('Escape');
  const toggle = page.locator('.deep-toggle');
  await expect(toggle).toBeFocused();
  await page.keyboard.press('Enter');
  const chooser = page.getByRole('dialog', { name: 'Deep time' });
  await expect(chooser).toBeVisible();
  await audit('#deep-time');
  await page.keyboard.press('Escape');
  await expect(toggle).toBeFocused();
  await toggle.click();
  await chooser.getByRole('button', { name: /Early oceans/ }).click();
  await expect(player.getByRole('status')).toContainText('Early oceans');
});
