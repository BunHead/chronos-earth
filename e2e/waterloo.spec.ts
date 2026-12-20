import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

type Locations = Record<string, { lon: number; lat: number; height: number; shown: boolean } | undefined>;

test('Waterloo Battle Director: keyboard stages, clock scrubbing both ways and landmarks', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('https://**', route => route.abort());
  await page.addInitScript(() => {
    localStorage.setItem('chronos.perf', 'low');
    localStorage.setItem('ce_seen_intro_v3', '1');
    localStorage.setItem('ce_seen_welcome', '1');
  });
  await page.goto('/');
  // Match the existing E2E software WebGL budget without shrinking the HUD.
  await page.addStyleTag({ content: '.globe { width: 200px; height: 120px; }' });
  await page.getByRole('combobox', { name: /Search people/ }).fill('Waterloo');
  await page.locator('.search-results li').filter({ hasText: /Battle.*Waterloo/i }).first().click();
  await page.getByText('Zoom to battle').click();

  const hud = page.locator('.waterloo-map-hud');
  await expect(hud).toBeVisible();
  await expect(page.locator('#waterloo-map-title')).toBeFocused();
  // The year timeline gives way to the battle clock while the field is staged.
  await expect(page.locator('.timeline')).toHaveCount(0);
  const button = (name: string) => hud.getByRole('button', { name, exact: true });
  const stageName = hud.locator('.bh-phase-name');
  await expect(stageName).toContainText('1/5 · 11:30 · The attack on Hougoumont');
  await expect(button('Play the battle through')).toBeDisabled();
  await expect(hud.getByRole('list', { name: 'Armies' })).toContainText("Blücher's Prussian army");

  for (const [name, caption] of [['Battlefield overview orbit', '0°'], ['Battlefield overview orbit', '45°'],
    ['From the allied ridge', 'behind the crest'], ['From La Belle Alliance', 'French ridge'],
    ['Hougoumont', 'château'], ['Plancenoit', 'village']]) {
    await button(name).press('Enter');
    await expect(hud.getByRole('status')).toContainText(caption);
  }

  const locations = () => page.evaluate(() => (window as unknown as { __gb: { locations: () => Locations } }).__gb.locations());
  const start = await locations();
  expect(start['prussian-iv-corps']?.shown).toBe(false);

  // Scrub the battle clock forward with the keyboard…
  const clock = hud.getByRole('slider', { name: 'Battle clock' });
  await clock.focus();
  await page.keyboard.press('ArrowRight');
  await expect(stageName).toContainText("2/5 · 13:30 · d'Erlon's attack");
  await page.keyboard.press('ArrowRight');
  await expect(stageName).toContainText("3/5 · 16:00 · Ney's cavalry charges");
  await expect(clock).toHaveAttribute('aria-valuetext', /16:00, stage 3 of 5/);
  await expect.poll(async () => (await locations())['prussian-iv-corps']?.shown).toBe(true);
  await page.keyboard.press('End');
  await expect(stageName).toContainText('5/5 · 19:30');
  await expect(hud.locator('.bh-narration')).toContainText('Imperial Guard');
  await expect.poll(async () => (await locations())['prussian-i-corps']?.shown).toBe(true);
  const guardAttack = (await locations())['french-imperial-guard']!;
  // …and back: each stage is rebuilt from the record, so the field returns exactly.
  await page.keyboard.press('ArrowLeft');
  await expect(stageName).toContainText('4/5 · 18:15 · La Haye Sainte falls');
  await expect(hud.locator('.bh-clock-note')).toContainText('reconstruction');
  await expect.poll(async () => (await locations())['french-imperial-guard']?.lat).not.toBe(guardAttack.lat);
  await page.keyboard.press('Home');
  await expect(stageName).toContainText('1/5 · 11:30');
  await expect.poll(locations).toEqual(start);
  // Previous / Next agree with the clock.
  await button('Next phase').press('Space');
  await expect(clock).toHaveValue('1');
  await button('Previous phase').press('Enter');
  await expect(clock).toHaveValue('0');

  const landmarks = hud.locator('.bh-landmarks');
  await landmarks.locator('summary').press('Enter');
  for (const name of ['Hougoumont', 'La Haye Sainte', 'Papelotte', 'Mont-Saint-Jean ridge']) {
    await expect(landmarks.getByRole('button', { name: `Look at ${name}`, exact: true })).toBeVisible();
  }
  await expect(landmarks).toContainText("Lion's Mound (built 1823–1826)");
  await landmarks.getByRole('button', { name: 'Look at Hougoumont', exact: true }).press('Enter');

  const audit = await new AxeBuilder({ page }).include('.waterloo-map-hud')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(audit.violations).toEqual([]);

  // Leaving restores the year timeline at 1815.
  await hud.getByRole('button', { name: 'Leave the battlefield' }).click();
  await expect(hud).toHaveCount(0);
  await expect(page.locator('.timeline')).toBeVisible();
});
