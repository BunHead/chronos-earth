import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.beforeEach(async ({ page }) => {
  await page.route('https://**', route => route.abort());
  await page.addInitScript(() => {
    localStorage.setItem('ce_seen_welcome', '1');
    localStorage.setItem('chronos.perf', 'low');
    // Limit software WebGL work without changing the mobile controls' viewport.
    document.addEventListener('DOMContentLoaded', () => {
      const style = document.createElement('style');
      style.textContent = '.globe { width: 200px; height: 120px; }';
      document.head.append(style);
    });
  });
});

test('inspect and revisit deep time with the keyboard and text view', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/?intro=1');
  const bar = page.locator('.timeline');
  const slider = bar.getByRole('slider');
  await expect(bar.locator('.formation-strip span')).toHaveCount(7);
  await slider.focus();
  for (let i = 0; i < 6; i++) await slider.press('ArrowRight');
  await expect(slider).toHaveAttribute('aria-valuetext', /First life/);
  const audit = await new AxeBuilder({ page }).include('.timeline')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(audit.violations).toEqual([]);
  await slider.press('ArrowRight');
  await expect(slider).toHaveAttribute('aria-valuetext', /538.8 Mya/);
  await slider.press('ArrowLeft');
  await expect(slider).toHaveAttribute('aria-valuetext', /First life/);
  await bar.getByText('Skip').click();
  await expect(slider).toBeFocused();
  await page.getByRole('button', { name: 'Text view' }).click();
  await page.getByText(/Deep Time — before/).click();
  await expect(page.getByText(/4.4 Ga — Early oceans/)).toBeVisible();
});

test('zoom out and drag through the Cambrian in both directions', async ({ page }) => {
  await page.goto('/?time=538800000');
  const bar = page.locator('.timeline');
  await bar.getByRole('button', { name: 'Zoom out' }).click();
  await expect(bar.locator('.formation-strip span')).toHaveCount(7);
  const track = (await bar.locator('.minimap').boundingBox())!;
  const move = (p: number) => page.mouse.move(track.x + track.width * p, track.y + track.height / 2);
  await move(.52);
  await page.mouse.down();
  await move(.47);
  await expect(bar).toHaveAttribute('data-intro', 'true');
  await move(.53);
  await expect(bar).toHaveAttribute('data-intro', 'false');
  await move(.4);
  await expect(bar).toHaveAttribute('data-intro', 'true');
  await page.mouse.up();
});

test('fold and restore the resized timeline without losing keyboard focus', async ({ page }) => {
  await page.goto('/?time=538800000');
  const bar = page.locator('.timeline');
  await bar.getByRole('separator').press('ArrowUp');
  const height = await bar.evaluate(el => el.offsetHeight);
  const toggle = bar.locator('.timeline-toggle');
  await expect(toggle).toHaveAccessibleName('Collapse timeline');
  await toggle.press('Enter');
  await expect(toggle).toHaveAccessibleName('Expand timeline');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(toggle).toBeFocused();
  await expect(bar.getByRole('slider')).toHaveCount(0);
  expect(await bar.evaluate(el => el.offsetHeight)).toBeLessThan(60);
  const audit = await new AxeBuilder({ page }).include('.timeline')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(audit.violations).toEqual([]);
  await toggle.press('Space');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(toggle).toBeFocused();
  await expect(bar.getByRole('slider')).toBeVisible();
  expect(await bar.evaluate(el => el.offsetHeight)).toBe(height);
});

test('pre-dinosaur life: the Great Dying, scrubbed both ways and in the text view', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?time=251941000');
  const bar = page.locator('.timeline');
  const slider = bar.getByRole('slider', { name: /Timeline —/ });
  const chip = bar.getByRole('button', { name: /Life milestone: The Great Dying/ });
  await expect(chip).toBeVisible();
  await expect(slider).toHaveAttribute('aria-valuetext', /Permian era, The Great Dying/);
  // The readout row the life chip joins. (The minimap's battle pins predate
  // this and crowd the recent end of the bar below the WCAG 2.2 target size;
  // they are left for their own change.)
  const wcag = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'];
  const audit = await new AxeBuilder({ page }).include('.timeline-top').withTags(wcag).analyze();
  expect(audit.violations).toEqual([]);

  // Back into the Carboniferous and forward again: the milestone leaves and returns.
  await slider.focus();
  await slider.press('ArrowLeft');
  await expect(slider).not.toHaveAttribute('aria-valuetext', /Great Dying/);
  await expect(chip).toBeHidden();
  await slider.press('ArrowRight');
  await expect(slider).toHaveAttribute('aria-valuetext', /The Great Dying/);

  await chip.click();
  await expect(page.getByRole('heading', { name: /The Great Dying/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Burgess, Bowring & Shen 2014/ }).first()).toBeVisible();
  const panelAudit = await new AxeBuilder({ page }).include('.info-panel').withTags(wcag).analyze();
  expect(panelAudit.violations).toEqual([]);

  await page.getByRole('button', { name: 'Text view' }).click();
  await expect(page.getByRole('heading', { name: 'Turning points of life in the Permian' })).toBeVisible();
  await expect(page.getByText(/Glossopteris — Mount Buckley/)).toBeVisible();
  await page.getByRole('button', { name: 'Go to The Great Dying' }).click();
  await expect(page.getByRole('listitem').filter({ hasText: 'The Great Dying' })).toContainText('(now)');
  await expect(page.getByText("Timeline: 252 Mya")).toBeVisible();
});

test('Theia grazes Earth and the Moon keeps orbiting after formation', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?intro=1');
  const bar = page.locator('.timeline');
  const slider = bar.getByRole('slider');
  async function sample(body: string) {
    return page.evaluate(async id => {
      const { getViewer } = await import('/src/lib/globeModels.ts');
      const viewer = getViewer();
      const entity = viewer?.entities.getById('formation-' + id);
      if (!entity?.show) return null;
      const time = viewer.clock.currentTime;
      const { x, y, z } = entity.position.getValue(time);
      const earth = viewer.scene.globe.ellipsoid.maximumRadius;
      return { x: x/earth, y: y/earth, z: z/earth,
        radius: entity.ellipsoid.radii.getValue(time).x/earth };
    }, body);
  }
  await slider.press('ArrowRight');
  await slider.press('ArrowRight');
  await expect.poll(() => sample('theia')).toMatchObject({ z: expect.closeTo(.53) });
  // Cesium supplies the sky. Even the widest impact effect (the flare)
  // should span only four Earth radii.
  const widths = await page.evaluate(async () => {
    const { getViewer } = await import('/src/lib/globeModels.ts');
    const { primitives, globe } = getViewer().scene;
    const widths: number[] = [];
    for (let i = 0; i < primitives.length; i++) {
      const batch = primitives.get(i);
      if (!batch.get) continue;
      for (let j = 0; j < batch.length; j++) {
        const item = batch.get(j);
        if (item.image?.startsWith?.('impact-')) {
          widths.push(item.width * item.scale / globe.ellipsoid.maximumRadius);
        }
      }
    }
    return widths;
  });
  expect(Math.max(...widths)).toBeCloseTo(4);
  const approach = (await sample('theia'))!;
  expect(approach.x).toBeLessThan(0);
  // Step from 16s to contact at 19s so a slow renderer can't skip the crossing.
  await page.clock.pauseAt(new Date('2026-01-01T00:05:00Z'));
  await bar.getByRole('button', { name: 'Play' }).click();
  await page.clock.fastForward(2000);
  await page.clock.fastForward(1000);
  expect((await sample('theia'))?.x).toBeGreaterThan(0);
  await page.clock.resume();
  await slider.press('ArrowRight');
  await expect.poll(() => sample('moon')).toMatchObject({ radius: expect.closeTo(.2724, 4) });
  const moon = (await sample('moon'))!;
  expect(Math.hypot(moon.y, moon.z)).toBeCloseTo(3.2);
  await bar.getByRole('button', { name: 'Play' }).click();
  await expect.poll(async () => {
    const p = await sample('moon');
    return p && Math.hypot(p.y - moon.y, p.z - moon.z);
  }).toBeGreaterThan(.3);
  await slider.press('ArrowLeft');
  await slider.press('ArrowRight');
  await expect.poll(() => sample('moon')).toEqual(moon);
});
