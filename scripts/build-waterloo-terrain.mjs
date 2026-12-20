/**
 * Builds public/data/battle-scenes/waterloo-1815-terrain.json from the free
 * Copernicus DEM GLO-30 Public tile N50 E004 (AWS Open Data, no account).
 *
 *   node scripts/build-waterloo-terrain.mjs [path/to/tile.tif]
 *
 * With no path the tile is downloaded into memory; nothing is written except
 * the terrain asset. Node built-ins only: the Cloud Optimized GeoTIFF is
 * DEFLATE-compressed with the floating-point predictor, decoded here.
 *
 * The grid is a local east/north lattice on WGS 84 about WATERLOO_CENTRE,
 * using the ellipsoid's radii of curvature at the centre latitude. The app
 * maps metres back to degrees with the same formula (src/lib/waterloo/scene.ts),
 * so troops, landmarks and the relief mesh agree to well under a metre.
 *
 * The Lion's Mound (1823–1826) did not exist in 1815. Its cells are replaced
 * by a smooth fill from the surrounding ring (labelled hypothetical in the
 * scene record). The 1815 crest there was higher, by an unrecorded amount,
 * because the mound was dug from the ridge; that is not reconstructed.
 */
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { inflateSync } from 'node:zlib';

const TILE = 'Copernicus_DSM_COG_10_N50_00_E004_00_DEM';
const URL_ = `https://copernicus-dem-30m.s3.amazonaws.com/${TILE}/${TILE}.tif`;
const SHA256 = 'c1ea345ce533ddb8a52269c32e71b7528481cae0b01d6648dd0665e52866be08';
const CENTRE = { lat: 50.676, lon: 4.414 };
const HALF_M = 2000;
const SPACING_M = 25;
const MOUND = { lat: 50.6781, lon: 4.4054 }; // Wikidata Q31985
const MOUND_RADIUS_M = 130; // base radius is about 83 m (520 m circumference)
const FILL_RING_M = 45;

// Radii of curvature of WGS 84 at the centre latitude.
const A = 6378137;
const E2 = 0.00669437999014;
const phi = (CENTRE.lat * Math.PI) / 180;
const W = Math.sqrt(1 - E2 * Math.sin(phi) ** 2);
const N = A / W;
const M = (A * (1 - E2)) / W ** 3;
const metresPerDegEast = (N * Math.cos(phi) * Math.PI) / 180;
const metresPerDegNorth = (M * Math.PI) / 180;
export const toDegrees = (east, north) => ({
  lon: CENTRE.lon + east / metresPerDegEast,
  lat: CENTRE.lat + north / metresPerDegNorth,
});

function readTiff(buffer) {
  const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  if (view.getUint16(0) !== 0x4949 || view.getUint16(2, true) !== 42) throw new Error('Expected a little-endian classic TIFF');
  const ifd = view.getUint32(4, true);
  const count = view.getUint16(ifd, true);
  const tags = new Map();
  const size = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 11: 4, 12: 8, 16: 8 };
  for (let i = 0; i < count; i++) {
    const at = ifd + 2 + i * 12;
    const tag = view.getUint16(at, true);
    const type = view.getUint16(at + 2, true);
    const n = view.getUint32(at + 4, true);
    const bytes = size[type] * n;
    const offset = bytes <= 4 ? at + 8 : view.getUint32(at + 8, true);
    const values = [];
    for (let k = 0; k < n; k++) {
      const p = offset + k * size[type];
      values.push(type === 3 ? view.getUint16(p, true) : type === 4 ? view.getUint32(p, true)
        : type === 12 ? view.getFloat64(p, true) : type === 16 ? Number(view.getBigUint64(p, true)) : view.getUint8(p));
    }
    tags.set(tag, values);
  }
  const one = (tag) => tags.get(tag)?.[0];
  const width = one(256);
  const height = one(257);
  if (one(259) !== 8 || one(317) !== 3 || one(339) !== 3 || one(258) !== 32) {
    throw new Error('Expected DEFLATE, floating-point predictor, 32-bit float samples');
  }
  const tileW = one(322);
  const tileH = one(323);
  const offsets = tags.get(324);
  const counts = tags.get(325);
  const [, , , originLon, originLat] = tags.get(33922);
  const [scaleLon, scaleLat] = tags.get(33550);
  const across = Math.ceil(width / tileW);
  const cache = new Map();
  const tile = (index) => {
    if (cache.has(index)) return cache.get(index);
    const raw = inflateSync(buffer.subarray(offsets[index], offsets[index] + counts[index]));
    const out = new Float32Array(tileW * tileH);
    const bytes = new Uint8Array(4);
    const asFloat = new DataView(bytes.buffer);
    const rowBytes = tileW * 4;
    for (let y = 0; y < tileH; y++) {
      const row = raw.subarray(y * rowBytes, (y + 1) * rowBytes);
      for (let i = 1; i < rowBytes; i++) row[i] = (row[i] + row[i - 1]) & 0xff;
      for (let x = 0; x < tileW; x++) {
        // Byte planes run most significant first; reassemble little-endian.
        for (let b = 0; b < 4; b++) bytes[b] = row[(3 - b) * tileW + x];
        out[y * tileW + x] = asFloat.getFloat32(0, true);
      }
    }
    cache.set(index, out);
    return out;
  };
  // PixelIsArea: the tie point is the outer corner of the first pixel.
  const pixel = (px, py) => {
    const t = tile(Math.floor(py / tileH) * across + Math.floor(px / tileW));
    return t[(py % tileH) * tileW + (px % tileW)];
  };
  return {
    sample(lon, lat) {
      const x = (lon - originLon) / scaleLon - 0.5;
      const y = (originLat - lat) / scaleLat - 0.5;
      const i = Math.floor(x);
      const j = Math.floor(y);
      const fx = x - i;
      const fy = y - j;
      const top = pixel(i, j) * (1 - fx) + pixel(i + 1, j) * fx;
      const bottom = pixel(i, j + 1) * (1 - fx) + pixel(i + 1, j + 1) * fx;
      return top * (1 - fy) + bottom * fy;
    },
  };
}

const source = process.argv[2]
  ? await readFile(process.argv[2])
  : Buffer.from(await (await fetch(URL_)).arrayBuffer());
const digest = createHash('sha256').update(source).digest('hex');
if (digest !== SHA256) throw new Error(`Unexpected source checksum ${digest}`);
const dem = readTiff(source);

const columns = (2 * HALF_M) / SPACING_M + 1;
const rows = columns;
const heights = new Float64Array(columns * rows);
for (let r = 0; r < rows; r++) {
  const north = HALF_M - r * SPACING_M;
  for (let c = 0; c < columns; c++) {
    const east = -HALF_M + c * SPACING_M;
    const { lon, lat } = toDegrees(east, north);
    heights[r * columns + c] = dem.sample(lon, lat);
  }
}

// Remove the Lion's Mound: inverse-distance fill from the ring outside it.
const moundEast = (MOUND.lon - CENTRE.lon) * metresPerDegEast;
const moundNorth = (MOUND.lat - CENTRE.lat) * metresPerDegNorth;
const ring = [];
const inside = [];
for (let r = 0; r < rows; r++) {
  for (let c = 0; c < columns; c++) {
    const d = Math.hypot(-HALF_M + c * SPACING_M - moundEast, HALF_M - r * SPACING_M - moundNorth);
    if (d <= MOUND_RADIUS_M) inside.push(r * columns + c);
    else if (d <= MOUND_RADIUS_M + FILL_RING_M) ring.push(r * columns + c);
  }
}
const at = (index) => [-HALF_M + (index % columns) * SPACING_M, HALF_M - Math.floor(index / columns) * SPACING_M];
const peak = Math.max(...inside.map((i) => heights[i]));
for (const index of inside) {
  const [x, y] = at(index);
  let sum = 0;
  let weights = 0;
  for (const other of ring) {
    const [ox, oy] = at(other);
    const w = 1 / Math.hypot(x - ox, y - oy) ** 2;
    sum += w * heights[other];
    weights += w;
  }
  heights[index] = sum / weights;
}
const filled = Math.max(...inside.map((i) => heights[i]));

// The DSM measures modern roofs and tree crowns. A grey-scale opening (a
// minimum then a maximum over OPEN_CELLS) removes bumps narrower than about
// 125 m while keeping broad landforms, then a 3 x 3 mean softens the steps.
// The result approximates bare ground; it is not a surveyed terrain model.
const OPEN_CELLS = 2; // half-width: a 5 x 5 window
function windowed(input, pick) {
  const out = new Float64Array(input.length);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      let v = pick === 'min' ? Infinity : pick === 'max' ? -Infinity : 0;
      let n = 0;
      const half = pick === 'mean' ? 1 : OPEN_CELLS;
      for (let dr = -half; dr <= half; dr++) {
        for (let dc = -half; dc <= half; dc++) {
          const rr = Math.min(rows - 1, Math.max(0, r + dr));
          const cc = Math.min(columns - 1, Math.max(0, c + dc));
          const h = input[rr * columns + cc];
          if (pick === 'min') v = Math.min(v, h);
          else if (pick === 'max') v = Math.max(v, h);
          else { v += h; n++; }
        }
      }
      out[r * columns + c] = pick === 'mean' ? v / n : v;
    }
  }
  return out;
}
heights.set(windowed(windowed(windowed(heights, 'min'), 'max'), 'mean'));

const grid = {
  schemaVersion: 1,
  crs: `Local east/north metres on WGS 84 about ${CENTRE.lat} N, ${CENTRE.lon} E (radii of curvature at the centre)`,
  west: -HALF_M,
  south: -HALF_M,
  east: HALF_M,
  north: HALF_M,
  spacingMetres: SPACING_M,
  columns,
  rows,
  heightsDm: Array.from(heights, (h) => Math.round(h * 10)),
};
const file = new URL('../public/data/battle-scenes/waterloo-1815-terrain.json', import.meta.url);
await writeFile(file, `${JSON.stringify(grid)}\n`);
console.log(`Wrote ${columns}x${rows} grid. Lion's Mound cells: ${inside.length}, peak ${peak.toFixed(1)} m -> ${filled.toFixed(1)} m.`);
