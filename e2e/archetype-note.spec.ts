import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// The Monument Model Audit's redo (Dec 2026): a monument's 3D model is
// non-text content, so the info panel says in words what it shows and
// whether it is a generic stand-in (WCAG 2.2, 1.1.1), in text that keeps AA
// contrast (no opacity on the note).
test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('https://**', route => route.abort());
  await page.addInitScript(() => {
    localStorage.setItem('chronos.perf', 'low');
    localStorage.setItem('ce_seen_intro_v3', '1');
    localStorage.setItem('ce_seen_welcome', '1');
  });
  await page.goto('/');
  await page.addStyleTag({ content: '.globe { width: 200px; height: 120px; }' });
});

const open = async (page: import('@playwright/test').Page, query: string, row: RegExp) => {
  await page.getByRole('combobox', { name: /Search people/ }).fill(query);
  // The monument's own row, not the "look it up online" row that also names it.
  await page.locator('.search-results li').filter({ hasText: row }).filter({ hasText: /monument/i }).first().click();
};

test('the Sacré-Cœur panel describes its own model, and the note passes axe', async ({ page }) => {
  await open(page, 'Sacré-Cœur', /Sacré-Cœur/);
  const note = page.locator('.archetype-note');
  await expect(note).toContainText('Sacré-Cœur');
  await expect(note).toContainText('83 m');
  const audit = await new AxeBuilder({ page }).include('.archetype-note')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(audit.violations).toEqual([]);
});

test('a generic castle says it is a generic representation', async ({ page }) => {
  await open(page, 'Stirling Castle', /Stirling Castle/);
  await expect(page.locator('.archetype-note')).toContainText(/^A generic representation, not a model of this site/);
  const audit = await new AxeBuilder({ page }).include('.archetype-note')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(audit.violations).toEqual([]);
});

// Dec 2026: the card said 30 BCE and only flat satellite showed under the pin.
// The model's file must be asked for once the visitor goes there.
test('El Jem is dated 238 CE and its 3D amphitheatre loads on the globe', async ({ page }) => {
  await open(page, 'El Jem', /El Jem/);
  await expect(page.locator('.archetype-note')).toContainText('El Jem');
  const panel = page.getByRole('complementary').filter({ hasText: 'Amphitheatre of El Jem' }).first();
  await expect(panel).toContainText('238 CE');
  await expect(panel).toContainText('Built around AD 238');
  const model = page.waitForRequest(/amphitheatre-great[^/]*\.glb/, { timeout: 90_000 });
  await page.getByRole('button', { name: /Visit on the globe/ }).click();
  await model;
});

// Dec 2026: the remodelled Greek temple, on the Parthenon's plan.
test('the Greek temple model is described, passes axe, and loads on the globe', async ({ page }) => {
  await open(page, 'Parthenon', /Parthenon/);
  await expect(page.locator('.archetype-note')).toContainText('8 columns across each front');
  const audit = await new AxeBuilder({ page }).include('.archetype-note')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(audit.violations).toEqual([]);
  const model = page.waitForRequest(/greek-temple[^/]*\.glb/, { timeout: 90_000 });
  await page.getByRole('button', { name: /Visit on the globe/ }).click();
  await model;
});
