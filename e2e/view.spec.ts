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
  test.setTimeout(600_000); // Software WebGL can take several minutes on shared runners.
  await page.emulateMedia({ reducedMotion: 'reduce' });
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
  const sky = page.getByRole('button', {name:'Sky & Weather'});
  const dial = page.getByRole('slider', { name: /Time of day/ });
  await expect(sky).toHaveAttribute('aria-expanded', 'true');
  await expect(dial).toBeVisible();
  const box = (await dial.boundingBox())!;
  // Click just outside the track to avoid grabbing the moon handle.
  for (const [x, y, hour] of [[12,80,6], [80,12,12], [148,80,18], [80,148,0]]) {
    await page.mouse.click(box.x + x * box.width / 160, box.y + y * box.height / 160);
    await expect.poll(async () => Math.round(Number(await dial.getAttribute('aria-valuenow'))) % 24).toBe(hour);
    const sun = dial.locator('.ring-sun');
    for (const [axis, coordinate] of [['cx', x], ['cy', y]] as const) {
      const expected = 80 + (coordinate - 80) * 58 / 68;
      expect(Math.abs(Number(await sun.getAttribute(axis)) - expected)).toBeLessThan(2);
    }
  }
  await sky.press('Space');
  await expect(dial).toBeHidden();
  await expect(sky).toHaveAttribute('aria-expanded', 'false');
  await page.getByRole('button', {name:'Exit fullscreen'}).click();
  await expect(page.locator('.battle-hud')).toBeVisible();
  await expect(search).toBeHidden();
  await page.getByRole('button', {name:'Show top bars'}).click();
  await expect(search).toBeVisible();
});

test('idle intro wakes on focus and respects reduced motion', async ({page}) => {
  await page.goto('/?intro=1');
  const bar = page.locator('.timeline');
  await expect(bar).toHaveCSS('opacity','0');
  await bar.hover();
  await expect(bar).toHaveCSS('opacity','1');
  await page.mouse.move(0, 0);
  await expect(bar).toHaveCSS('opacity','0');
  await page.getByRole('button', { name: 'Text view' }).focus();
  await page.keyboard.press('Tab');
  await expect(bar.getByRole('separator')).toBeFocused();
  await bar.getByRole('button', { name: 'Pause' }).focus();
  await expect(bar).toHaveCSS('opacity','1');
  await page.keyboard.press('Enter');
  await expect(bar).toHaveAttribute('data-playing','false');
  await page.emulateMedia({reducedMotion:'reduce'});
  await bar.getByRole('button', { name: 'Play' }).click();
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
  await expect(page.getByRole('button', {name:'Sky & Weather'})).toHaveAttribute('aria-expanded', 'false');
  await page.getByRole('button', {name: /Restore controls/}).click();
  await expect(header).toBeVisible();
  await display(false);
  await expect(page.getByRole('button', {name:'Enter fullscreen'})).toBeVisible();
});

test('White House rewinds to the original house and disappears before 1792', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(async () => {
    const globe = await import('/src/lib/globeModels.ts');
    const viewer = globe.getViewer();
    if (!viewer) return false;
    const destination = viewer.camera.positionWC.constructor.fromDegrees(-77.036553, 38.897674, 500);
    viewer.camera.setView({ destination });
    globe.updateGlobeModelVisibility(0, true);
    return viewer.entities.values.some((e: { id: string }) => e.id.startsWith('mon3d-white-house-'));
  });

  const visit = (year: number) => page.evaluate(async year => {
    const globe = await import('/src/lib/globeModels.ts');
    const { yearToYearsBP } = await import('/src/lib/timeScale.ts');
    globe.updateGlobeModelVisibility(yearToYearsBP(year), true);
    const viewer = globe.getViewer();
    return viewer.entities.values
      .filter((e: { id: string, isShowing: boolean }) => e.id.startsWith('mon3d-white-house-') && e.isShowing)
      .map((e: any) => ({ id: e.id, uri: e.model.uri.getValue(viewer.clock.currentTime) }));
  }, year);

  expect(await visit(1680)).toEqual([]);
  const modern = await visit(2026);
  expect(modern.map(m => m.uri)).toEqual(['./models/white-house.glb']);
  const original = await visit(1800);
  expect(original.map(m => m.uri)).toEqual(['./models/white-house-b20.glb']);
  // A pending modern GLB must never be able to attach to the older phase.
  expect(original[0].id).not.toBe(modern[0].id);
  expect(await visit(1680)).toEqual([]);
  expect((await visit(1902)).map(m => m.uri)).toEqual(['./models/white-house-b60.glb']);
});

test.describe('touch intro', () => {
  test.use({ hasTouch: true, viewport: { width: 375, height: 667 } });
  test('first bottom tap reveals controls without seeking', async ({ page }) => {
    await page.goto('/?intro=1');
    const bar = page.locator('.timeline');
    await expect(bar).toHaveCSS('opacity', '0');
    await page.touchscreen.tap(185, 654);
    await expect(bar).toHaveCSS('opacity', '1');
    await bar.getByRole('button', { name: 'Pause' }).tap();
    await expect(bar).toHaveAttribute('data-playing', 'false');
    await bar.getByRole('button', { name: 'Skip' }).tap();
    await expect(bar).toHaveAttribute('data-intro', 'false');
  });
});

test('Sydney retains daylight colour under soft relief and dims with the solar dial', async ({ page }) => {
  await page.goto('/');
  await expect.poll(() => page.evaluate(async () => {
    const globe = await import('/src/lib/globeModels.ts');
    const viewer = globe.getViewer();
    if (!viewer) return null;
    viewer.camera.setView({ destination: viewer.camera.positionWC.constructor.fromDegrees(151.2153, -33.8568, 500) });
    globe.updateGlobeModelVisibility(0, true);
    const opera = viewer.entities.values.find((e: { id: string }) => e.id.startsWith('mon3d-opera-house-'));
    if (!opera) return null;
    const time = viewer.clock.currentTime.constructor.fromDate(new Date('2026-06-20T14:00:00Z'));
    viewer.clock.currentTime = time;
    viewer.scene.globe.enableLighting = true;
    const brightness = () => opera.model.color.getValue(time).red;
    const daylight = brightness();
    globe.setModelSolarLighting(viewer, true);
    const night = brightness();
    globe.setModelSolarLighting(viewer, false);
    return [daylight, night, brightness(), !!opera.model.customShader.getValue(time)];
  })).toEqual([1, 0.12, 1, true]);
});

test('Hoover Dam construction follows the timeline in both directions', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('combobox', { name: /Search people/ }).fill('Hoover Dam');
  await page.locator('.search-results li').filter({ hasText: /Hoover Dam/i }).filter({ hasText: /1936/ }).first().click();
  const story = page.getByRole('region', { name: 'Construction timeline' });
  const slider = story.getByRole('slider');
  await expect(slider).toHaveValue('1936');
  await slider.press('Home');
  for (const label of ['Tunnels', 'Cofferdams', 'Concrete', 'Concrete', 'Dam crest', 'Lake Mead']) {
    await expect(story.locator('[aria-current]')).toContainText(label);
    await slider.press('ArrowRight');
  }
  await slider.press('ArrowLeft');
  await expect(story.getByRole('img')).toHaveAccessibleName(/curved concrete wall/);
  await story.getByRole('button', { name: /1932/ }).press('Enter');
  await expect(slider).toHaveValue('1932');
  await page.getByRole('slider', { name: /Timeline —/ }).press('End');
  await expect(story.locator('[aria-current]')).toContainText('Lake Mead');
  const audit = await new AxeBuilder({ page }).include('.construction')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(audit.violations).toEqual([]);
});
