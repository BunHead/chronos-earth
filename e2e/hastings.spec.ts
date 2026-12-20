import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('Hastings camera and manual playback with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('https://**', route => route.abort());
  await page.addInitScript(() => {
    localStorage.setItem('chronos.perf', 'low');
    localStorage.setItem('ce_seen_intro_v3', '1');
    localStorage.setItem('ce_seen_welcome', '1');
  });
  await page.goto('/');
  // Match the existing E2E software WebGL budget without shrinking the HUD.
  await page.addStyleTag({ content: ".globe { width: 200px; height: 120px; }" });
  await page.getByRole('combobox', { name: /Search people/ }).fill('Hastings');
  await page.locator('.search-results li').filter({ hasText: /Battle.*Hastings/i }).first().click();
  await page.getByText('Zoom to battle').click();
  const hud = page.locator('.hastings-map-hud');
  const button = (name: string) => hud.getByRole('button', { name });
  const sound = button("Battle sound");
  await expect(sound).toHaveAttribute("aria-pressed", "false");
  await expect(button("Pause scenery")).toHaveCount(0);
  await sound.press("Enter");
  await expect(sound).toHaveAttribute("aria-pressed", "true");
  await expect(button('Play the battle through')).toBeDisabled();
  for (const [name, caption] of [['Overview orbit', '0°'], ['Overview orbit', '45°'],
    ['English line', 'downhill'], ['Norman charge', 'uphill']]) {
    await button(name).press('Enter');
    await expect(hud.getByRole('status')).toContainText(caption);
  }
  await button('Next phase').press('Space');
  await expect(hud.locator('.bh-phase-name')).toContainText('2/6');
  await sound.press("Space");
  await expect(sound).toHaveAttribute("aria-pressed", "false");
  await button('Previous phase').press('Enter');
  await expect(hud.locator('.bh-phase-name')).toContainText('1/6');
  await button('Sky & Weather').click();
  const dial = page.getByRole('slider', { name: /Time of day/ });
  await dial.press('ArrowUp');
  await expect(hud.locator('.bh-phase-name')).toContainText('2/6');
  await dial.press('ArrowDown');
  await expect(hud.locator('.bh-phase-name')).toContainText('1/6');
  await dial.press('Escape');
  await expect(dial).toBeHidden();
  const pinsVisible = () => page.evaluate(async () => {
    const { getViewer } = await import('/src/lib/globeModels.ts');
    const { globePinLayer } = await import('/src/lib/globeBattles.ts');
    return globePinLayer(getViewer()).show;
  });
  await expect.poll(pinsVisible).toBe(false);
  const audit = await new AxeBuilder({ page }).include('.hastings-map-hud')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(audit.violations).toEqual([]);
  await button('Leave the battlefield').click();
  await expect.poll(pinsVisible).toBe(true);
});
