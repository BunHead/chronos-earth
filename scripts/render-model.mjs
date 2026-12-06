/**
 * render-model.mjs — the AI modeller's RENDER STEP.
 *
 * Drives a headless Chromium (Puppeteer) over the standalone render harness and
 * screenshots one buildModel() archetype from three canonical angles — a 3/4
 * hero view, a top-down (for bullseye/plan shapes) and an eye-level side (which
 * catches floating / toppled elements). The PNGs feed the vision adversaries
 * (Historical, Legibility) — and let us verify a model WITHOUT the Cesium app.
 *
 * Optional CAM=bearing,elevation,distance (degrees, degrees, × model size):
 * look from that compass bearing, e.g. CAM=135,25,0.9 from the south-east.
 * Optional AT=x,z[,y] (scene units): centre the camera there, not on the model's
 * middle, e.g. AT=0,0 CAM=180,89,1.2 looks straight down on the pin.
 * AT=x,z,y also sets the height looked at (a tower top, not the middle).
 *
 * Needs the Vite dev server running (npm run dev). Then:
 *   node scripts/render-model.mjs <model> [outDir] [title]
 *   e.g. node scripts/render-model.mjs rings ./render-out "Richat"
 */
import puppeteer from 'puppeteer';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const model = process.argv[2] || 'rings';
const outDir = process.argv[3] || './render-out';
const title = process.argv[4] || '';
const sea = process.argv[5]; // optional sea-plane level (Atlantis drowning)
const build = process.env.BUILD_FRAC; // optional construction fraction (Giza steps)
const lat = process.env.LAT; // optional real latitude — plan-first orientation
const lon = process.env.LON; // optional real longitude
const spin = process.env.SPIN; // optional known rotation (AI-orientation quiz)
const ruin = process.env.RUIN; // optional RUIN=1 — preview the collapsed life-phase
const cam = process.env.CAM; // optional CAM=bearing,elevation,distance — an orbit view (see render-harness.ts)
const groundImg = process.env.GROUND_IMG; // optional GROUND_IMG=/url.png — a north-up picture draped on a model's own ground (see render-harness.ts)
const at = process.env.AT; // optional AT=x,z — centre the camera on that scene point, not the model's middle
const noViewer = process.env.NOVIEWER; // optional NOVIEWER=1 — hide viewer-only ground (see the real photo under it)
const BASE = `${process.env.RENDER_BASE || 'http://localhost:5173'}/render-harness.html`;
const ANGLES = (process.env.ANGLES || '3q,top,side').split(',');

await mkdir(outDir, { recursive: true });

const browser = await puppeteer.launch({
  headless: 'new',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox', '--disable-dev-shm-usage'],
});
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 960, height: 720, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.error('  [page error]', e.message));
  page.on('console', (m) => { if (m.type() === 'error') console.error('  [console]', m.text()); });

  for (const angle of ANGLES) {
    const url = `${BASE}?model=${encodeURIComponent(model)}&angle=${angle}&title=${encodeURIComponent(title)}${sea != null ? `&sea=${sea}` : ''}${build != null ? `&build=${build}` : ''}${lat != null && lon != null ? `&lat=${lat}&lon=${lon}` : ''}${spin != null ? `&spin=${spin}` : ''}${ruin != null ? `&ruin=${ruin}` : ''}${cam != null ? `&cam=${cam}` : ''}${at != null ? `&at=${at}` : ''}${groundImg != null ? `&groundimg=${encodeURIComponent(groundImg)}` : ''}${noViewer ? '&noviewer=1' : ''}`;
    await page.goto(url, { waitUntil: 'networkidle0', timeout: 30000 });
    await page.waitForFunction('window.__ready === true', { timeout: 25000 });
    const canvas = await page.$('canvas');
    const out = join(outDir, `${model}-${angle}.png`);
    await canvas.screenshot({ path: out });
    console.log('rendered', angle, '->', out);
  }
} finally {
  await browser.close();
}
console.log('done.');
