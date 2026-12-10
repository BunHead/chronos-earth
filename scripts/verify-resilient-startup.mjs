/** Production smoke: npm run build; npm run preview; node scripts/verify-resilient-startup.mjs */
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer';
const base = process.env.VERIFY_BASE || 'http://127.0.0.1:4173/';
const browser = await puppeteer.launch({
  headless: true,
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
try {
  const page = await browser.newPage();
  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('ce_seen_welcome', '1');
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (String(type).startsWith('webgl') || type === 'experimental-webgl') return null;
      return original.call(this, type, ...args);
    };
  });
  // No globe context: the app must not crash, and date navigation must work.
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.text-history');
  await page.waitForFunction(() => document.querySelector('[role=status]')?.textContent.includes("3D globe can't start"));
  assert.equal(await page.$('.globe'), null);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  // A controlled warm visit caches the production shell, startup bundles and data.
  const warm = base + '?text=1&time=960';
  await page.goto(warm, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.text-history li');
  // Request the headline through the controlling worker rather than relying on
  // Chromium's speculative preload cache (which can reuse the first visit's read).
  const warmRead = await page.evaluate(async () => {
    const response = await fetch(new URL('data/core-index/headline.json', location.href).href, { cache: 'reload' });
    return response.ok;
  });
  assert.equal(warmRead, true);
  // The worker writes in the background, so fetching can finish first.
  await page.waitForFunction(async () => {
    for (const name of await caches.keys()) {
      if (!name.startsWith('chronos-data-')) continue;
      const urls = await (await caches.open(name)).keys();
      if (urls.some(request => request.url.endsWith('/data/core-index/headline.json'))) return true;
    }
    return false;
  });
  const cached = await page.evaluate(async () => {
    const result = {};
    for (const name of await caches.keys()) {
      result[name] = (await (await caches.open(name)).keys()).map(r => r.url);
    }
    return result;
  });
  console.log('Warm cache entries:', JSON.stringify(cached));
  assert.ok(Object.entries(cached).some(([name, urls]) =>
    name.startsWith('chronos-data-') && urls.some(url => url.endsWith('/data/core-index/headline.json'))));
  console.log('Warm visit cached; testing offline reload.');
  await page.setOfflineMode(true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.text-history li');
  await page.waitForFunction(() => document.querySelector('[role=status]')?.textContent.includes("You're offline"));
  await page.focus('#text-year');
  await page.keyboard.type('1066');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => [...document.querySelectorAll('h2')].some(h => h.textContent.includes('1066 CE')));
  await page.setOfflineMode(false);
  // Bypass the warm cache; make a real data load fail and check it is announced.
  await page.setBypassServiceWorker(true);
  await page.setRequestInterception(true);
  let failures = 0;
  page.on('request', req => {
    if (req.url().endsWith('/data/videos.json')) {
      failures++;
      void req.respond({ status: 503, contentType: 'text/plain', body: 'Unavailable' });
    } else void req.continue();
  });
  await page.goto(warm, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.querySelector('[role=status]')?.textContent.includes("Some history data couldn't load"));
  assert.equal(failures, 3);
  await page.waitForSelector('.text-history li');
  console.log('WebGL failure, warm offline navigation, keyboard date entry and bounded failed read passed.');
} finally {
  await browser.close();
}
