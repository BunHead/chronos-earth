import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// The six-stage destruction of the imagined Atlantis: played or stepped from the
// panel, kept in step with the timeline and Sky & Weather, and handed back whole.
const DISCLAIMER = 'A representation, not evidence.';

async function openVision(page: Page, reducedMotion: 'reduce' | 'no-preference') {
  await page.emulateMedia({ reducedMotion });
  await page.route('https://**', route => route.abort());
  await page.addInitScript(() => {
    localStorage.setItem('chronos.perf', 'low');
    localStorage.setItem('ce_seen_intro_v3', '1');
    localStorage.setItem('ce_seen_welcome', '1');
  });
  await page.goto('/');
  await page.addStyleTag({ content: '.globe { width: 200px; height: 120px; }' });
  await page.getByRole('combobox', { name: /Search people/ }).fill('Richat');
  await page.locator('.search-results li').filter({ hasText: /Richat Structure/ }).first().click();
}
const year = (page: Page) => page.locator('.timeline');

test('stages can be stepped by keyboard, move the timeline and the sky, and pass axe', async ({ page }) => {
  await openVision(page, 'reduce');
  const vision = page.locator('.atlantis-vision');
  // Not offered until the vision is on: the real Richat is the default.
  await expect(vision.getByRole('button', { name: 'Play the destruction' })).toHaveCount(0);

  await vision.getByRole('button', { name: /Plato's Atlantis, imagined/ }).click();
  await expect(vision.getByRole('button', { name: 'Play the destruction' })).toBeVisible();
  const audit = async () => (await new AxeBuilder({ page }).include('.atlantis-vision')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()).violations;

  const stages: Array<[RegExp, string, string]> = [
    [/^Stage 1: Height of Atlantis/, '9600 BCE', 'Clear daylight'],
    [/^Stage 2: Quake and northern lake breach/, '9599 BCE', 'rain and lightning'],
    [/^Stage 3: Wall of water/, '9599 BCE', 'heavy rain'],
    [/^Stage 4: Direct hit/, '9599 BCE', 'Peak of the storm'],
    [/^Stage 5: Outwash surge/, '9599 BCE', 'Storm easing'],
    [/^Stage 6: Mud shoal/, '9598 BCE', 'overcast'],
  ];
  for (const [name, when, sky] of stages) {
    const button = vision.getByRole('button', { name });
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(button).toHaveAttribute('aria-current', 'step');
    await expect(button).toBeFocused();
    await expect(vision.getByRole('status')).toContainText(when);
    await expect(vision.getByRole('status')).toContainText(sky);
    await expect(year(page)).toContainText(when);
    await expect(vision).toContainText(DISCLAIMER);
    const box = (await button.boundingBox())!;
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24);
    // Reduced motion: no shaking.
    await expect(page.locator('.atlantis-quake')).toHaveCount(0);
  }
  expect(await audit()).toEqual([]);
  await vision.getByRole('button', { name: /^Stage 4/ }).click();
  expect(await audit()).toEqual([]);

  // The storm lies under the controls and lets clicks through.
  const storm = page.locator('.atlantis-storm');
  await expect(storm).toHaveCSS('pointer-events', 'none');
  await expect(storm).toHaveAttribute('aria-hidden', 'true');

  await vision.getByRole('button', { name: /Back to the real Richat/ }).click();
  await expect(vision.getByRole('button', { name: 'Play the destruction' })).toHaveCount(0);
  await expect(storm).toHaveCount(0);
  await expect(page.locator('.weather-overlay')).toHaveCount(0);
});

test('Sky & Weather is borrowed by the stages and given back', async ({ page }) => {
  await openVision(page, 'reduce');
  const vision = page.locator('.atlantis-vision');
  await page.locator('.app-menu-btn').click();
  await page.getByRole('button', { name: /Sky and Weather/ }).click();
  const dial = page.locator('.app-sky');
  const sky = async () => (await dial.locator('svg title').allTextContents()).join(' ').match(/Cloud \d+%/)?.[0];
  await expect.poll(sky).toBe('Cloud 15%');
  await vision.getByRole('button', { name: /Plato's Atlantis, imagined/ }).click();
  await vision.getByRole('button', { name: /^Stage 3/ }).click();
  await expect.poll(sky).toBe('Cloud 95%');
  await vision.getByRole('button', { name: /Back to the real Richat/ }).click();
  await expect.poll(sky).toBe('Cloud 15%');
});

test('Play runs the stages, pauses, and yields to the timeline', async ({ page }) => {
  await openVision(page, 'no-preference');
  const vision = page.locator('.atlantis-vision');
  await vision.getByRole('button', { name: /Plato's Atlantis, imagined/ }).click();
  await vision.getByRole('button', { name: 'Play the destruction' }).click();
  await expect(vision.getByRole('status')).toContainText('2 of 6', { timeout: 60_000 });
  await vision.getByRole('button', { name: 'Pause the destruction' }).click();
  const go = vision.getByRole('button', { name: 'Continue the destruction' });
  await expect(go).toBeFocused();
  await expect(year(page)).toContainText('9599 BCE');
  await page.waitForTimeout(1500);
  await expect(vision.getByRole('status')).toContainText('2 of 6');

  // The rain can be held still by itself (WCAG 2.2.2).
  const hold = vision.getByRole('button', { name: 'Hold rain and lightning still' });
  await hold.click();
  await expect(hold).toHaveAttribute('aria-pressed', 'true');

  // End takes the timeline to today: the flood runs on to its last stage.
  await page.getByRole('slider', { name: /^Timeline/ }).focus();
  await page.keyboard.press('End');
  await expect(vision.getByRole('status')).toContainText('6 of 6', { timeout: 60_000 });
  await expect(vision).toContainText(DISCLAIMER);
});
