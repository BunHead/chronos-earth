# Contact-sheet tools

These tools produced the contact sheets in `../contact-sheets/`. They are documentation
tools. They read `public/models/*.glb` and write images, and change nothing in the app.

They render the **exported `.glb` files**, which are what the globe shows, rather than
`buildModel()` through `render-harness.html`. That way third-party scans (which are
`.glb` only) and every in-house model are lit, framed and judged the same way. For
modelling work, keep using `scripts/render-model.mjs` as `MODELLER-CRAFT.md` describes.
It can show build stages, geo placement on the real site and viewer-only ground. These
sheets cannot.

## Steps

Run these from the repository root after `PUPPETEER_SKIP_DOWNLOAD=1 npm ci`.

1. Make a folder to serve, with links to three.js and the models:

   ```bash
   mkdir -p render-out/www && ln -sfn "$PWD/node_modules/three" render-out/www/three && ln -sfn "$PWD/public/models" render-out/www/models && cp docs/audit/monument-models/tools/glb-viewer.html render-out/www/index.html
   ```

2. Serve it (any static server works):

   ```bash
   python3 -m http.server 8765 --bind 127.0.0.1 -d render-out/www
   ```

3. Render every base model, or give a comma-separated list. In a cloud session, set
   `CHROMIUM=/opt/pw-browsers/chromium` if Playwright's own browser is missing:

   ```bash
   OUT=render-out/monument-audit node docs/audit/monument-models/tools/render-glb.mjs
   ```

4. Compose the sheets. This step needs Python 3 with Pillow and the DejaVu fonts:

   ```bash
   python3 docs/audit/monument-models/tools/compose_sheets.py render-out/monument-audit docs/audit/monument-models/contact-sheets
   ```

`render-out/` is already ignored by git.

## Files

| File | What it does |
| --- | --- |
| `glb-viewer.html` | A neutral three.js page. It loads one `.glb` (Draco and meshopt), frames its bounding sphere, and draws one of `3q`, `side` or `top`. North is −Z and east is +X, as in the craft book. |
| `render-glb.mjs` | Drives the viewer with Playwright and saves `<id>__<view>.png` and `stats.json` (meshes, triangles, materials, size). |
| `inventory_data.py` | The scored inventory: one row per base model, plus the ruin stages. Edit the scores here. |
| `compose_sheets.py` | Builds the contact sheets from the renders and the scores. |
| `make_tables.py` | Regenerates `../inventory.csv` and the inventory tables in `../README.md`. |

## Limits

- Long models (the ten surveyed Great Wall sections, Canongate and the Royal Mile) are
  kilometres long, so a whole-extent view shows only their line. The Great Wall sections
  are also draped on the globe's terrain at run time (`lib/gwDrape.ts`), which no headless
  render can reproduce. Judge these on the globe with terrain loaded, looking along the ridge.
- The renders use software WebGL (SwiftShader). Fine texture detail shows moiré, for
  example on the Giza casing. Colours are close to the globe's, but not identical, because
  the globe lights each model by the date on the timeline.
- Viewer-only ground is not in the `.glb`, so models that sit on their own landform show
  only the part that ships.
