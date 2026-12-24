/// <reference types="vitest" />
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import cesium from 'vite-plugin-cesium';
import { readFileSync } from 'node:fs';

// The build id + readable label the stamper wrote just before this runs
// (npm build: stamp-version → tsc → vite build). Baked into the bundle so the
// running code KNOWS its own version and can spot when it has gone stale.
let VERSION = { build: 0, label: 'dev' };
try {
  VERSION = JSON.parse(readFileSync('public/version.json', 'utf8'));
} catch {
  /* dev, or first build — fall back to the dev label */
}

// vite-plugin-cesium injects `<script src="cesium/Cesium.js">` into the <head>
// as a *blocking* classic script. Cesium is ~5.8 MB (1.7 MB gzipped), so the
// browser can't paint anything — not even our boot splash — until it finishes
// downloading. Adding `defer` lets the HTML (and splash) render immediately
// while Cesium streams in the background. Deferred scripts still run in document
// order before the app module, so `window.Cesium` is ready by the time the globe
// mounts — no behaviour change, just a far earlier first paint.
function deferCesiumScript(): Plugin {
  return {
    name: 'chronos-defer-cesium-script',
    enforce: 'post',
    transformIndexHtml(html) {
      return html.replace(
        /<script\s+([^>]*\bsrc="[^"]*Cesium\.js"[^>]*)><\/script>/,
        '<script defer $1></script>',
      );
    },
  };
}

/** Fails the build if a heavy library slips back into the app's first download
 * (index.html's entry and everything it imports statically). One stray import
 * is enough to do it, and nothing on screen would show it. */
function keepFirstLoadLight(): Plugin {
  const HEAVY = /node_modules[\\/](three|astronomy-engine)[\\/]/;
  return {
    name: 'chronos-light-first-load',
    generateBundle(_, bundle) {
      const seen = new Set<string>();
      const visit = (file: string) => {
        const chunk = bundle[file];
        if (seen.has(file) || chunk?.type !== 'chunk') return;
        seen.add(file);
        const heavy = Object.keys(chunk.modules).find((id) => HEAVY.test(id));
        if (heavy) this.error(`${heavy} is in the first download (via ${file}). Load it with import() instead.`);
        chunk.imports.forEach(visit);
      };
      for (const c of Object.values(bundle)) {
        if (c.type === 'chunk' && c.isEntry && c.name === 'main') visit(c.fileName);
      }
    },
  };
}

// `base: './'` makes all asset paths relative, which is what free hosts like
// GitHub Pages need when the site lives in a subfolder.
export default defineConfig(({ command }) => ({
  base: './',
  define: {
    __BUILD_ID__: JSON.stringify(VERSION.build),
    __BUILD_LABEL__: JSON.stringify(VERSION.label),
  },
  plugins: [react(), cesium(), deferCesiumScript(), keepFirstLoadLight()],
  // Strip console.* and debugger statements from production builds only — dev
  // keeps them for debugging. Trims the app bundle and avoids console noise on
  // the deployed site.
  esbuild: command === 'build' ? { drop: ['console', 'debugger'] } : {},
  build: {
    // Modern evergreen browsers only (the app needs WebGL2 for the globe
    // anyway), so skip legacy transpilation for smaller, faster output.
    target: 'es2020',
    // The lazily-loaded three.js and separately-served Cesium bundles are meant
    // to be large; raise the limit so the build log isn't cluttered with
    // warnings about chunks we already load on demand.
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      // Ship the app plus the standalone Model Workshop (workshop.html) — a
      // no-command-line previewer for every 3D archetype.
      input: { main: 'index.html', workshop: 'workshop.html' },
      output: {
        // Split React (+ its scheduler) into its own long-lived vendor chunk.
        // It rarely changes between deploys, so returning visitors keep it
        // cached while the app chunk updates — and it downloads in parallel with
        // the app code on a first visit.
        manualChunks(id) {
          if (/node_modules[\\/](react-dom|react|scheduler)[\\/]/.test(id)) {
            return 'react-vendor';
          }
          // The Model Workshop's survey data, out of its code chunk. Only list
          // files that import nothing: Rollup pulls a manual chunk's imports in
          // with it, which could drag shared code (and three.js) into the app.
          if (/[\\/](st-pauls-plan|tower-of-london-(plan|dates)|tower-bridge-plan|peverilGround|haddon(Plan|Ground)|machuPicchuSurvey)\.(json|ts)$/.test(id)) {
            return 'workshop-surveys';
          }
        },
      },
    },
  },
  test: {
    environment: 'node',
    globals: true,
    include: ['src/**/*.test.ts'],
  },
}));
