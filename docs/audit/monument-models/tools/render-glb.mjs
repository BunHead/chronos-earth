/**
 * render-glb.mjs: contact-sheet renders for the monument model audit.
 *
 * Renders each exported .glb in public/models from three fixed views (3/4 from
 * the south-east, side from the south, plan with north up) under one neutral
 * light, so every model is judged on the same footing as the globe shows it.
 * This is a docs tool: it reads public/models and writes PNGs, and changes
 * nothing in the app. See README.md beside it for the steps.
 *
 *   BASE=http://127.0.0.1:8765 OUT=/tmp/renders node docs/audit/monument-models/tools/render-glb.mjs [id,id,...]
 *
 * Uses the project's Playwright. CHROMIUM=/path/to/chrome picks a browser
 * other than Playwright's own.
 */
import { createRequire } from 'node:module';
import { readdirSync, writeFileSync, mkdirSync, existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(new URL('../../../../', import.meta.url).pathname);
const { chromium } = createRequire(join(ROOT, 'package.json'))('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8765';
const OUT = process.env.OUT || join(ROOT, 'render-out', 'monument-audit');
// Framing overrides for models whose extent is mostly landscape or water.
const EXTRA = { giza: '&zoom=0.2&c=-6,4', chatsworth: '&zoom=0.5&c=0,-8' };
mkdirSync(OUT, { recursive: true });

const all = readdirSync(join(ROOT, 'public/models')).filter((f) => f.endsWith('.glb')).map((f) => f.slice(0, -4));
const list = process.argv[2] ? process.argv[2].split(',') : all.filter((m) => !/-b\d+$|-lite$|-ruin$/.test(m));
const browser = await chromium.launch({
  ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}),
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const statsFile = join(OUT, 'stats.json');
const stats = existsSync(statsFile) ? JSON.parse(readFileSync(statsFile, 'utf8')) : {};
try {
  for (const m of list) {
    // A fresh page per model: Draco's WebAssembly memory is not reclaimed
    // between loads, and a long run on one page runs out of memory.
    const page = await browser.newPage({ viewport: { width: 480, height: 360 }, deviceScaleFactor: 1 });
    page.on('pageerror', (e) => console.error('  [page error]', m, e.message));
    for (const a of ['3q', 'side', 'top']) {
      await page.goto(`${BASE}/index.html?model=${m}&angle=${a}${EXTRA[m] ?? ''}`);
      await page.waitForFunction('window.__ready === true', null, { timeout: 60000 });
      const err = await page.evaluate('window.__error');
      if (err) { console.error(m, err); break; }
      await page.locator('canvas').screenshot({ path: join(OUT, `${m}__${a}.png`) });
      if (a === '3q') stats[m] = await page.evaluate('window.__stats');
    }
    console.log(m, JSON.stringify(stats[m]));
    await page.close();
    writeFileSync(statsFile, JSON.stringify(stats, null, 1));
  }
} finally {
  await browser.close();
}
