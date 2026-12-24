import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Entering fullscreen opens Sky & Weather once, whatever is on the globe; a
// visitor who closes it keeps it closed until they leave fullscreen and return.
test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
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
  await page.goto('/');
});

const parts = (page: Page) => ({
  toggle: page.locator('.view-controls').getByRole('button', { name: 'Sky & Weather' }),
  dial: page.getByRole('slider', { name: /Time of day/ }),
  enter: () => page.getByRole('button', { name: 'Enter fullscreen' }).click(),
  exit: () => page.getByRole('button', { name: 'Exit fullscreen' }).click(),
});
const find = async (page: Page, query: string, row: RegExp) => {
  await page.getByRole('combobox', { name: /Search people/ }).fill(query);
  await page.locator('.search-results li').filter({ hasText: row }).first().click();
};

test('opens once per entry, and ×, Escape and the button each keep it closed', async ({ page }) => {
  const { toggle, dial, enter, exit } = parts(page);
  await expect(dial).toBeHidden();
  const closers: Array<() => Promise<void>> = [
    () => page.getByRole('button', { name: 'Close sky and weather' }).press('Enter'),
    () => dial.press('Escape'),
    () => toggle.press('Space'),
  ];
  for (const [i, close] of closers.entries()) {
    await enter();
    await expect(dial).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    if (i === 0) {
      const audit = await new AxeBuilder({ page }).include('.view-controls').include('.app-sky')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      expect(audit.violations).toEqual([]);
    }
    await close();
    await expect(dial).toBeHidden();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toBeFocused(); // never dropped on <body>
    await exit();
    await expect(dial).toBeHidden();
  }
});

test('opens over a monument, the Atlantis vision, a tour and Compare', async ({ page }) => {
  const { dial, enter, exit } = parts(page);
  const visit = async () => {
    await enter();
    await expect(dial).toBeVisible();
    await dial.press('Escape');
    await expect(dial).toBeHidden();
    await exit();
  };
  await find(page, 'Atlantis', /Richat/);
  await expect(page.locator('.atlantis-vision.on')).toBeVisible();
  await visit();
  await expect(page.locator('.atlantis-vision.on')).toBeVisible();
  await find(page, 'Stonehenge', /Stonehenge/);
  await page.getByRole('button', { name: /Visit on the globe/ }).click();
  await visit();
  await page.locator('.info-panel').getByRole('button', { name: /Close/ }).first().click();
  await page.getByRole('button', { name: 'Compare' }).click();
  await expect(page.locator('.compare-mode')).toBeVisible();
  await visit();
  await page.getByRole('button', { name: 'Close Time Rift' }).click();
  await page.getByRole('button', { name: /Journeys/ }).click();
  await page.locator('.app-menu-item.tour').first().click();
  await expect(page.locator('.tour-card')).toBeVisible();
  await visit();
});

test('Waterloo: the HUD button works, the dial turns the clock and fullscreen opens it', async ({ page }) => {
  const { dial, enter, exit } = parts(page);
  await find(page, 'Waterloo', /Battle.*Waterloo/i);
  await page.getByText('Zoom to battle').click();
  const hud = page.locator('.waterloo-map-hud');
  const button = hud.getByRole('button', { name: 'Sky & Weather' });
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await button.press('Enter');
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await dial.press('ArrowUp'); // 11:30, 12:30…
  await dial.press('ArrowUp'); // …13:30, d'Erlon's attack
  await expect(hud.locator('.bh-phase-name')).toContainText('2/5');
  await dial.press('Escape');
  await expect(dial).toBeHidden();
  await expect(button).toBeFocused();
  await enter();
  await expect(dial).toBeVisible();
  await exit();
});

test('F11: opening a directed battle leaves the panel as the visitor had it', async ({ page }) => {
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
  await page.reload();
  const { dial } = parts(page);
  await page.evaluate(() => window.dispatchEvent(new CustomEvent('test-display', { detail: true })));
  await expect(dial).toBeVisible();
  await page.getByRole('button', { name: /Restore controls/ }).click();
  await find(page, 'Waterloo', /Battle.*Waterloo/i);
  await page.getByText('Zoom to battle').click();
  const hud = page.locator('.waterloo-map-hud');
  await expect(hud).toBeVisible();
  await expect(dial).toBeVisible();
  await expect(hud.locator('.bh-phase-name')).toContainText('1/5');
  // Closed by hand, it stays closed: hiding the controls is not a new entry.
  await dial.press('Escape');
  await expect(dial).toBeHidden();
  await page.getByRole('button', { name: 'Hide controls' }).click();
  await expect(hud).toBeHidden();
  await expect(dial).toBeHidden();
});
