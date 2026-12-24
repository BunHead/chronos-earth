import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import bank from '../src/data/eraQuiz.json' with { type: 'json' };

const picture = '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200"/>';
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'];

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('https://**', route => route.abort());
  await page.route('https://en.wikipedia.org/api/rest_v1/page/summary/**', route =>
    route.fulfill({ json: { extract: 'Text.', thumbnail: { source: 'https://upload.wikimedia.org/320px-a.svg' } } }));
  await page.route('https://upload.wikimedia.org/**', route => route.fulfill({ contentType: 'image/svg+xml', body: picture }));
  await page.addInitScript(() => {
    localStorage.setItem('chronos.perf', 'low');
    localStorage.setItem('ce_seen_intro_v3', '1');
    localStorage.setItem('ce_seen_welcome', '1');
    // Count audio contexts, to prove none exists until the visitor asks.
    const Real = window.AudioContext;
    const made: AudioContext[] = ((window as never as { made: AudioContext[] }).made = []);
    window.AudioContext = class extends Real { constructor() { super(); made.push(this); } };
  });
  await page.goto('/');
  await page.addStyleTag({ content: '.globe { width: 200px; height: 120px; }' });
  await page.getByRole('combobox', { name: /Search people/ }).fill('Stirling Castle');
  await page.locator('.search-results li').filter({ hasText: /Stirling Castle/ }).filter({ hasText: /monument/i }).first().click();
});

const audit = async (page: Page) =>
  expect((await new AxeBuilder({ page }).include('.era-explore').withTags(WCAG).analyze()).violations).toEqual([]);

test('the quiz plays by keyboard alone, under the picture in the side panel', async ({ page }) => {
  const box = page.locator('.info-panel').getByRole('region', { name: 'Discover this era' });
  const start = box.getByRole('button', { name: /^Start the .* quiz$/ });
  const image = page.locator('.info-panel .info-thumb');
  await expect(image).toBeVisible();
  expect(await box.evaluate(el => getComputedStyle(el).position)).toBe('static');
  expect((await box.boundingBox())!.y).toBeGreaterThan((await image.boundingBox())!.y);
  await audit(page);

  const era = (await start.innerText()).replace(/^Start the | quiz$/g, '') as keyof typeof bank;
  await start.press('Enter');
  for (let i = 0; i < 4; i++) {
    const heading = box.getByRole('heading', { level: 4 });
    await expect(heading).toBeFocused();
    const asked = await heading.innerText();
    const q = bank[era].find(entry => entry.question === asked)!;
    await box.getByRole('button', { name: i ? q.answer : q.wrong[0], exact: true }).press('Space');
    await expect(box).toContainText(i ? 'Yes, that’s right!' : `Not quite. The answer is: ${q.answer}.`);
    if (i < 2) await audit(page);
    await box.getByRole('button', { name: i < 3 ? 'Next question' : 'See my score' }).press('Enter');
  }
  await expect(box.getByRole('heading', { level: 4 })).toHaveText('You got 3 out of 4');
  await expect(box.getByRole('heading', { level: 4 })).toBeFocused();
  await audit(page);
  await box.getByRole('button', { name: 'Close quiz' }).press('Enter');
  await expect(start).toBeFocused();
});

test('era sounds are off until switched on, and stop with the panel', async ({ page }) => {
  const states = () => page.evaluate(() => (window as never as { made: AudioContext[] }).made.map(c => c.state));
  const toggle = page.getByRole('button', { name: 'Era sounds' });
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  expect(await states()).toEqual([]);
  await toggle.press('Space');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(states).toEqual(['running']);
  await expect(page.locator('.era-explore')).toContainText('Imagined, not a recording');
  await audit(page);
  await toggle.press('Enter');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(states).toEqual(['closed']);
  await toggle.press('Enter');
  await page.getByRole('button', { name: 'Close panel' }).press('Enter');
  await expect.poll(states).toEqual(['closed', 'closed']);
});
