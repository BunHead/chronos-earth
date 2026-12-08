/** Browser regression checks. Run against Vite dev or preview with a Chromium
 * installation available to Puppeteer (PUPPETEER_EXECUTABLE_PATH if needed).
 * Usage: node scripts/verify-modal-focus.mjs http://localhost:5173
 */
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer';

const base = process.argv[2] ?? 'http://localhost:5173';
const browser = await puppeteer.launch({
  headless: true,
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: Number(process.argv[3] ?? 800), height: 650 });
  const cdp = await page.createCDPSession();
  await cdp.send('Network.enable');
  await cdp.send('Network.setBlockedURLs', { urls: ['https://*'] });

  const focused = (selector) => page.waitForFunction(
    (sel) => document.activeElement?.matches(sel), { polling: 100 }, selector,
  );
  const shiftTab = async () => {
    await page.keyboard.down('Shift');
    await page.keyboard.press('Tab');
    await page.keyboard.up('Shift');
  };

  await page.goto(base + '/?time=250000000&layers=&perf=low', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('dialog.welcome-scrim:modal .welcome-tour');
  await focused('.welcome-go');
  await shiftTab();
  await focused('.welcome-tour');
  assert.ok(await page.$eval('.welcome-tour', (button) => {
    const rect = button.getBoundingClientRect();
    return getComputedStyle(button).outlineStyle !== 'none' && rect.top >= 0 && rect.bottom <= innerHeight;
  }), 'Keyboard focus is visible within the viewport');
  await page.keyboard.press('Tab');
  await focused('.welcome-go');
  await page.$eval('#chronos-search', (element) => element.focus());
  await focused('.welcome-go');

  // Native inertness excludes background controls from the accessibility tree.
  const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  assert.ok(nodes.some((node) => !node.ignored && node.role?.value === 'dialog' &&
    node.name?.value === 'Welcome to Chronos Earth'));
  assert.ok(!nodes.some((node) => !node.ignored && node.role?.value === 'combobox' &&
    /Search people/.test(node.name?.value ?? '')));

  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog.welcome-scrim', { hidden: true });
  await focused('#chronos-search');

  await page.click('.app-menu-btn');
  await page.$eval('.app-menu-drop', (menu) =>
    [...menu.querySelectorAll('button')].find((button) => button.textContent.includes('About & Sources')).click());
  await focused('dialog:modal [aria-label="Close about"]');

  // Replay and Manifest stack above About. Each Escape closes just one layer.
  await page.click('dialog:modal .welcome-tour');
  await focused('dialog.welcome-scrim:modal .welcome-go');
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog.welcome-scrim', { hidden: true });
  await focused('dialog:modal .welcome-tour');

  await page.click('dialog:modal .manifest-open');
  await focused('dialog:modal [aria-label="Close the manifest"]');
  await page.keyboard.press('Escape');
  await focused('dialog:modal .manifest-open');
  assert.equal(await page.$$eval('dialog:modal', (dialogs) => dialogs.length), 1);
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog:modal', { hidden: true });
  await focused('.app-menu-btn');
  console.log('Welcome and help: Tab wraps both ways, background is inert, Escape order and focus return passed.');

  await page.goto(base + '/workshop.html', { waitUntil: 'domcontentloaded' });
  await page.$eval('#galleryBtn', (el) => el.closest('details').querySelector('summary').focus());
  await page.keyboard.press('Enter');
  await page.waitForSelector('#galleryBtn', { visible: true });
  await page.focus('#galleryBtn');
  await page.keyboard.press('Enter');
  await page.waitForSelector('#gallery:modal .gcard');
  await focused('#galleryClose');
  await shiftTab();
  await focused('#gallery:modal .gcard');
  await page.$eval('#model', (element) => element.focus());
  await focused('#gallery:modal .gcard');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#gallery:modal', { hidden: true });
  await focused('#galleryBtn');
  await page.keyboard.press('Enter');
  await page.waitForSelector('#gallery:modal .gcard');
  const model = await page.$eval('#model', (element) => element.value);
  await page.focus('#gallery:modal .gcard');
  await page.keyboard.press('Enter');
  await page.waitForSelector('#gallery:modal', { hidden: true });
  await focused('#galleryBtn');
  const selected = await page.$eval('#model', (element) => element.value);
  assert.ok(selected, 'A keyboard-selected card opens a model');
  assert.notEqual(selected, model);
  console.log('Workshop 3D gallery: keyboard selection, inert background and focus return passed.');
} finally {
  await browser.close();
}
