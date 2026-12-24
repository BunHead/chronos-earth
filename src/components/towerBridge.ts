import * as THREE from 'three';
import { Kit } from './wonderKit';
import { arch, rect, slab, type Pt } from './iconParts';
import { bar, boxOn, frustum, wallRing } from './stoneParts';
import { TBRIDGE as T } from '../lib/remodelDims';
import { ICON_U } from '../lib/iconDims';

/**
 * towerBridge — the 'tower-bridge' model rebuilt: four pierced towers with the
 * road running through each, lifting roadways partly raised, open lattice
 * walkways with visible cross-bracing, and suspended side spans hung from
 * braced chains, carried on to both banks.
 *
 * The globe's own pin uses towerBridgeSite.ts, which also has the bridge's
 * paint through time. This one is what the Workshop opens as 'Tower Bridge'.
 *
 * Local +X runs along the road to the north bank, +Z is the downstream side
 * turned to the viewer. Towers, piers and bearing come from the OpenStreetMap
 * plan already in the repo (src/data/tower-bridge-plan.json, ODbL). Judged:
 * storey heights, windows, turrets, the lattice's spacing and the chains' curve.
 */

const STONE = '#d2c7af', STONE_DK = '#b5a98f', TRIM = '#e4dbc6', GRANITE = '#938e86', GRANITE_DK = '#7f7a73';
const SLATE = '#5b636c', LEAD = '#77818a', GLASS = '#2d343c', DARK = '#24262a', ROAD = '#4b4d51', PAVE = '#a39d92';
const BLUE = '#6fa3cd', BLUE_DK = '#4b7fae', WHITE = '#eef1f3', RED = '#b5382f', GOLD = '#c9a64b';

const at = (x: number, y: number, z: number, ry = 0) => new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
const on = (m: THREE.Matrix4, x: number, y: number, z: number, ry = 0) => m.clone().multiply(at(x, y, z, ry));
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** A mullioned Gothic window: pointed head, stone surround, `lights` across. */
function gothic(kit: Kit, m: THREE.Matrix4, x: number, y: number, z: number, w: number, h: number, lights = 2): void {
  const o = 0.3, spring = h - w * 0.55;
  const head = (cx: number, y0: number, ww: number, s: number, r: number) => arch(cx, y0, ww, s, r, 'pointed', 8);
  kit.add(slab(head(0, 0, w + o * 2, spring + o, w * 0.55 + o), 0.35, [head(0, o + 0.02, w, spring, w * 0.55)]), TRIM, 'matte', on(m, x, y, z + 0.28));
  kit.add(new THREE.ShapeGeometry(new THREE.Shape(head(0, o, w, spring, w * 0.55).map(([p, q]) => new THREE.Vector2(p, q)))), GLASS, 'matte', on(m, x, y, z + 0.07));
  for (let i = 1; i < lights; i++) boxOn(kit, m, 0.16, h, 0.2, x - w / 2 + (i * w) / lights, y + o + h / 2, z + 0.12, TRIM);
  boxOn(kit, m, w, 0.16, 0.2, x, y + o + spring * 0.55, z + 0.12, TRIM);
}

/** An eight-sided turret with string courses, slit windows and a stone spire. */
function turret(kit: Kit, x: number, z: number, r: number, y0: number, y1: number, spire: number, bands: number[]): void {
  kit.shaft(r, r, y0, y1, 8, x, z, STONE, 1.1, 'matte', Math.round(x + z));
  for (const y of bands) kit.shaft(r + 0.3, r + 0.3, y, y + 0.5, 8, x, z, TRIM);
  for (let i = 0; i < 4; i++) for (const y of bands) {
    kit.box(0.32, 1.9, 0.12, x + Math.cos((i * Math.PI) / 2) * (r * 0.925), y + 3, z + Math.sin((i * Math.PI) / 2) * (r * 0.925), GLASS, 'matte', (i * Math.PI) / 2 + Math.PI / 2);
  }
  // An open-looking belfry stage, then the spire and its gilt finial.
  kit.shaft(r + 0.4, r + 0.55, y1, y1 + 0.6, 8, x, z, TRIM);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    kit.box(0.4, 0.9, 0.4, x + Math.cos(a) * (r + 0.3), y1 + 1, z + Math.sin(a) * (r + 0.3), TRIM, 'matte', -a);
  }
  kit.shaft(r * 0.9, r * 0.12, y1 + 0.6, spire, 8, x, z, STONE_DK, 1.3, 'matte', 5);
  kit.shaft(r * 0.3, r * 0.3, spire - 0.3, spire + 0.2, 8, x, z, TRIM);
  kit.box(0.16, 1.9, 0.16, x, spire + 1.1, z, GOLD, 'gold');
  kit.box(0.8, 0.16, 0.16, x, spire + 1.3, z, GOLD, 'gold');
}

/** A gable in stone: stepped shoulders, a window and a finial. */
function gable(kit: Kit, m: THREE.Matrix4, w: number, h: number, depth: number): void {
  const pts: Pt[] = [[-w / 2, 0], [w / 2, 0], [w / 2, h * 0.36], [w * 0.36, h * 0.42], [w * 0.1, h * 0.93], [0, h], [-w * 0.1, h * 0.93], [-w * 0.36, h * 0.42], [-w / 2, h * 0.36]];
  kit.add(slab(pts, depth), STONE, 'matte', m);
  gothic(kit, m, 0, h * 0.1, 0, w * 0.34, h * 0.48);
  boxOn(kit, m, 0.24, 1.6, 0.24, 0, h + 0.7, -depth / 2, TRIM);
  for (const s of [-1, 1]) kit.add(new THREE.ConeGeometry(0.45, 2.2, 4), TRIM, 'matte', on(m, s * w * 0.46, h * 0.36 + 1.1, -depth / 2));
}

/** One river tower: the road goes through it under a pointed arch each side. */
function riverTower(kit: Kit, s: 1 | -1): void {
  const X = s * T.towerX, L = T.towerAlong + 4, W = T.towerAcross - 1.6, y0 = 7.4, top = 47;
  // The pier: a long granite island, rounded at both ends, on a wider footing.
  const pier = (r: number, half: number): Pt[] => {
    const out: Pt[] = [];
    for (let i = 0; i <= 10; i++) out.push([X + r * Math.cos((i / 10) * Math.PI), half + r * 0.85 * Math.sin((i / 10) * Math.PI)]);
    for (let i = 0; i <= 10; i++) out.push([X - r * Math.cos((i / 10) * Math.PI), -half - r * 0.85 * Math.sin((i / 10) * Math.PI)]);
    return out;
  };
  wallRing(kit, pier(11.4, 16.6), 0, 2.2, GRANITE_DK, 1.1, 3);
  wallRing(kit, pier(10.6, 16.2), 2.2, 6.6, GRANITE, 1.1, 5);
  wallRing(kit, pier(11, 16.4), 6.6, y0, TRIM, 0.8, 6, 0, PAVE);
  // The body: a wall with the road arch in it, facing up and down the road…
  const archW = 10.4, spring = 7.6, rise = 5.2, mouth = arch(0, 0.06, archW, spring, rise, 'pointed', 18);
  const body = at(X, y0, 0, Math.PI / 2);
  kit.add(slab(rect(0, 0, W, 17), L, [mouth]), STONE, 'matte', on(body, 0, 0, L / 2));
  for (const ry of [0, Math.PI]) {
    const f = on(body, 0, 0, 0, ry);
    for (const [o, z] of [[1.3, 0.35], [0.65, 0.6]] as const) { // two orders of moulding
      kit.add(slab(arch(0, 0.04, archW + o * 2, spring, rise + o, 'pointed', 18), 0.45, [arch(0, 0.09, archW + (o - 0.65) * 2, spring, rise + o - 0.65, 'pointed', 18)]), o > 1 ? TRIM : STONE_DK, 'matte', on(f, 0, 0, L / 2 + z - 0.1));
    }
    boxOn(kit, f, W + 0.6, 0.7, 0.7, 0, 14.6, L / 2 + 0.15, TRIM);
    boxOn(kit, f, 2.6, 2.6, 0.5, 0, 15.6 - 0.2, L / 2 + 0.2, TRIM); // a coat of arms over the arch
    boxOn(kit, f, 1.7, 1.8, 0.3, 0, 15.5, L / 2 + 0.45, RED);
  }
  // …and three storeys above, each a little set back behind its string course.
  const bands = [y0 + 17, y0 + 24.6, y0 + 32];
  kit.masonry(L, W, X, 0, y0 + 17, top, STONE, 1.1, 'matte', 9 + s);
  for (const y of [...bands, top - 0.6]) kit.box(L + 0.9, 0.7, W + 0.9, X, y + 0.1, 0, TRIM);
  for (const [ry, z, w] of [[0, W / 2, L], [Math.PI, W / 2, L], [Math.PI / 2, L / 2, W], [-Math.PI / 2, L / 2, W]] as const) {
    const f = at(X, 0, 0, ry), side = w === L;
    for (const [i, y] of bands.entries()) {
      gothic(kit, f, 0, y + 1.4, z, side ? 3 : 3.6, i === 1 ? 4.6 : 5, 3);
      for (const k of [-1, 1]) if (!side) gothic(kit, f, k * w * 0.27, y + 1.8, z, 1.7, 4, 2);
      if (side) for (const k of [-1, 1]) boxOn(kit, f, 0.6, 6.4, 0.5, k * 2.9, y + 3.7, z + 0.1, STONE_DK);
    }
    if (side) { // the flank beside the road: windows below too
      gothic(kit, f, 0, y0 + 1.6, z, 2.6, 5.4, 3);
      gothic(kit, f, 0, y0 + 9.4, z, 2.6, 4.6, 3);
      boxOn(kit, f, w, 0.6, 0.6, 0, y0 + 8.2, z + 0.1, TRIM);
    }
    // The parapet, and a gable rising through it.
    for (let i = 0; i < Math.round(w / 1.5); i++) boxOn(kit, f, 0.8, 1.1, 0.5, -w / 2 + (i + 0.5) * (w / Math.round(w / 1.5)), top + 0.55, z, TRIM);
    gable(kit, on(f, 0, top - 0.5, z + 0.35), side ? 6.4 : 7.4, 10.5, 1.1);
    kit.add(slab([[-2.7, 0], [2.7, 0], [0, 6.6]], 5), SLATE, 'matte', on(f, 0, top + 2.4, z - 0.7));
  }
  // The steep slate roof, its cresting and the lantern.
  kit.add(frustum(L - 1.2, W - 1.6, 2.2, 5, 13.4), SLATE, 'matte', at(X, top, 0));
  for (const z of [-2.6, 2.6]) for (const x of [-1.1, 1.1]) kit.box(0.2, 1.6, 0.2, X + x, top + 14.1, z, LEAD);
  kit.box(2.7, 0.4, 5.6, X, top + 13.4, 0, LEAD);
  kit.box(1.5, 2, 1.5, X, top + 14.4, 0, TRIM);
  kit.shaft(1.3, 0.05, top + 15.4, T.topM - 0.2, 4, X, 0, SLATE);
  kit.box(0.2, 2.2, 0.2, X, T.topM + 0.5, 0, GOLD, 'gold');
  for (const x of [-1, 1]) for (const z of [-1, 1]) turret(kit, X + (x * L) / 2, (z * W) / 2, 1.75, y0, 52, 60.4, [y0 + 8.2, ...bands]);
}

/** The road surface with its kerbs, footways and painted iron parapets. */
function roadway(kit: Kit, m: THREE.Matrix4, x0: number, x1: number, w: number, deep: number): void {
  const L = x1 - x0, c = (x0 + x1) / 2, n = Math.max(1, Math.round(L / 3));
  boxOn(kit, m, L, 0.35, w * 0.62, c, -0.17, 0, ROAD);
  for (const s of [-1, 1]) {
    boxOn(kit, m, L, 0.5, w * 0.19, c, -0.09, s * w * 0.405, PAVE);
    boxOn(kit, m, L, deep, 0.5, c, -deep / 2 - 0.2, s * (w / 2 - 0.1), BLUE);
    boxOn(kit, m, L, 0.3, 0.7, c, -0.05, s * (w / 2), WHITE);
    boxOn(kit, m, L, 0.25, 0.7, c, -deep - 0.2, s * (w / 2 - 0.1), BLUE_DK);
    boxOn(kit, m, L, 0.18, 0.3, c, 1.35, s * (w / 2 - 0.05), WHITE); // the handrail
    boxOn(kit, m, L, 0.7, 0.1, c, 0.62, s * (w / 2 - 0.05), BLUE);
    for (let i = 0; i <= n; i++) {
      const x = x0 + (i * L) / n;
      boxOn(kit, m, 0.35, 1.5, 0.4, x, 0.7, s * (w / 2 - 0.05), i % 4 ? BLUE_DK : RED);
      boxOn(kit, m, 0.18, deep - 0.2, 0.62, x, -deep / 2 - 0.2, s * (w / 2 - 0.1), WHITE);
    }
  }
  for (let i = 0; i <= n; i++) boxOn(kit, m, 0.4, deep * 0.7, w - 0.8, x0 + (i * L) / n, -deep * 0.35 - 0.35, 0, BLUE_DK); // cross girders
  boxOn(kit, m, 0.01 + L, 0.02, 0.2, c, 0.03, 0, WHITE); // the centre line
}

/** One lifting leaf, turned up about its pivot on the pier. */
function bascule(kit: Kit, s: 1 | -1): void {
  const pivot = T.towerX - 9.6, len = pivot, up = (T.bascule * Math.PI) / 180;
  // The leaf's own +X runs from the pivot out over the river.
  const m = at(s * pivot, T.deckY, 0, s > 0 ? Math.PI : 0).multiply(new THREE.Matrix4().makeRotationZ(up));
  roadway(kit, m, 0, len - 0.15, 15.2, 1.1);
  // Four girders under it, deep at the pivot and curving up to the tip.
  for (const z of [-6.4, -2.2, 2.2, 6.4]) {
    const n = 9, soffit = (t: number) => -1.2 - 4.2 * (1 - t) ** 2;
    for (let i = 0; i < n; i++) {
      const p = (k: number, y: number) => v3((k / n) * (len - 0.4), y, z).applyMatrix4(m);
      bar(kit, p(i, soffit(i / n)), p(i + 1, soffit((i + 1) / n)), 0.55, 0.45, BLUE_DK);
      if (i) bar(kit, p(i, -0.9), p(i, soffit(i / n)), 0.3, 0.3, BLUE);
      bar(kit, p(i, soffit(i / n)), p(i + 1, -0.9), 0.26, 0.26, WHITE);
    }
  }
  // The painted nose, red and white, where the two leaves meet.
  boxOn(kit, m, 0.3, 1.5, 15.4, len - 0.2, -0.75, 0, RED);
}

/** One high-level walkway: an open box of lattice girders, glazed within. */
function walkway(kit: Kit, z: number): void {
  const x0 = -T.towerX + 6.6, x1 = -x0, y0 = T.walkY - 2.4, y1 = T.walkY + 2.6, w = 3.7, n = 14, bay = (x1 - x0) / n;
  kit.box(x1 - x0, 0.35, w, 0, y0 + 0.5, z, PAVE);
  for (const s of [-1, 1]) {
    const Z = z + (s * w) / 2;
    kit.box(x1 - x0, 0.6, 0.6, 0, y0 + 0.1, Z, BLUE); // the chords
    kit.box(x1 - x0, 0.6, 0.6, 0, y1, Z, BLUE);
    kit.box(x1 - x0, 0.22, 0.8, 0, y1 + 0.42, Z, WHITE);
    kit.box(x1 - x0, 0.2, 0.3, 0, y0 + 1.9, Z, WHITE);
    for (let i = 0; i <= n; i++) {
      const x = x0 + i * bay;
      kit.box(0.42, y1 - y0, 0.42, x, (y0 + y1) / 2, Z, BLUE_DK);
      if (i === n) continue;
      // The cross-bracing: daylight shows between its bars.
      bar(kit, v3(x, y0 + 0.3, Z + s * 0.12), v3(x + bay, y1 - 0.3, Z + s * 0.12), 0.26, 0.3, WHITE);
      bar(kit, v3(x, y1 - 0.3, Z + s * 0.12), v3(x + bay, y0 + 0.3, Z + s * 0.12), 0.26, 0.3, WHITE);
      kit.box(0.7, 0.7, 0.3, x + bay / 2, (y0 + y1) / 2, Z + s * 0.2, i % 2 ? RED : BLUE);
    }
  }
  for (let i = 0; i <= n; i++) kit.box(0.3, 0.35, w, x0 + i * bay, y1, z, BLUE_DK);
  for (let i = 0; i < n; i++) { // the roof's own bracing, seen from above
    const x = x0 + i * bay, a = i % 2 ? -1 : 1;
    bar(kit, v3(x, y1 + 0.2, z - (a * w) / 2), v3(x + bay, y1 + 0.2, z + (a * w) / 2), 0.24, 0.24, BLUE);
  }
  // The curved brackets that carry each end off its tower.
  for (const s of [-1, 1]) for (const k of [-1, 1]) for (let i = 0; i < 5; i++) {
    const q = (j: number) => v3(s * (x1 - 7 * (1 - Math.cos((j / 5) * Math.PI / 2)) + 0), y0 - 6 * (1 - Math.sin((j / 5) * Math.PI / 2)), z + (k * w) / 2);
    bar(kit, q(i), q(i + 1), 0.4, 0.4, BLUE_DK);
  }
}

/** Height of a side span's chain (its lower and upper lines) at f along it, tower to shore. */
export function chainY(f: number): { lo: number; hi: number } {
  const low = 0.62, yTower = 40, yLow = T.deckY + 3.2, yShore = 24.5;
  const g = f < low ? (low - f) / low : (f - low) / (1 - low), top = f < low ? yTower : yShore;
  const hi = yLow + 0.9 + (top - yLow - 0.9) * (0.62 * g + 0.38 * g * g);
  // Each half is a braced crescent: deepest in the middle, a pin at both ends.
  const belly = Math.sin(Math.PI * g) * (f < low ? 3.6 : 1.9);
  return { lo: hi - 0.9 - belly, hi };
}

function sideSpan(kit: Kit, s: 1 | -1): void {
  const xa = T.towerX + 5.5, xb = T.abutX - 4, flip = at(0, 0, 0, s > 0 ? 0 : Math.PI);
  roadway(kit, on(flip, 0, T.deckY, 0), T.towerX - 9.8, T.endX, 17.6, 1.6);
  for (const side of [-1, 1]) {
    const z = side * 8.9, n = 26, p = (i: number, w: 'lo' | 'hi') => v3(xa + ((xb - xa) * i) / n, chainY(i / n)[w], z).applyMatrix4(flip);
    for (let i = 0; i < n; i++) {
      bar(kit, p(i, 'hi'), p(i + 1, 'hi'), 0.75, 0.7, BLUE);
      bar(kit, p(i, 'lo'), p(i + 1, 'lo'), 0.75, 0.6, BLUE);
      if (i % 2) bar(kit, p(i, 'lo'), p(i + 1, 'hi'), 0.32, 0.32, WHITE); else bar(kit, p(i, 'hi'), p(i + 1, 'lo'), 0.32, 0.32, WHITE);
      if (i) { // the braces, and the rods that hold the road up
        bar(kit, p(i, 'lo'), p(i, 'hi'), 0.36, 0.36, BLUE_DK);
        const lo = p(i, 'lo');
        if (lo.y > T.deckY + 1.6) bar(kit, v3(lo.x, T.deckY + 0.2, lo.z), lo, 0.22, 0.22, WHITE);
      }
    }
    const pin = p(Math.round(n * 0.62), 'hi');
    kit.put(new THREE.CylinderGeometry(1, 1, 1.2, 14), RED, 'matte', pin.x, pin.y - 0.4, pin.z, Math.PI / 2);
  }
}

/** A shore tower: smaller, with its own pointed road arch, and the bank beyond. */
function shoreTower(kit: Kit, s: 1 | -1): void {
  const X = s * T.abutX, L = 8.4, W = 21, top = 25, arc = 11.6, y0 = T.deckY - 0.6, H = top - y0;
  kit.masonry(L + 3, W + 3, X, 0, 0, y0 - 0.9, GRANITE, 1.1, 'matte', 40 + s);
  kit.box(L + 3.5, 0.6, W + 3.5, X, y0 - 0.6, 0, TRIM);
  const body = at(X, y0, 0, Math.PI / 2);
  kit.add(slab(rect(0, 0, W, H), L, [arch(0, 0.06, arc, 6, 5, 'pointed', 18)]), STONE, 'matte', on(body, 0, 0, L / 2));
  for (const ry of [0, Math.PI]) {
    const f = on(body, 0, 0, 0, ry);
    kit.add(slab(arch(0, 0.04, arc + 1.6, 6, 5.8, 'pointed', 18), 0.5, [arch(0, 0.09, arc, 6, 5, 'pointed', 18)]), TRIM, 'matte', on(f, 0, 0, L / 2 + 0.35));
    for (const k of [-1, 1]) { gothic(kit, f, k * 8.1, 2, L / 2, 1.6, 4, 2); gothic(kit, f, k * 5, 11.6, L / 2, 1.8, 3.2, 2); }
    boxOn(kit, f, W + 0.6, 0.6, 0.6, 0, H - 5.6, L / 2 + 0.1, TRIM);
    for (let i = 0; i < 14; i++) boxOn(kit, f, 0.85, 1.1, 0.5, -W / 2 + (i + 0.5) * (W / 14), H + 0.7, L / 2 + 0.1, TRIM);
  }
  for (const z of [-1, 1]) {
    const f = at(X, y0, 0, z > 0 ? 0 : Math.PI);
    gothic(kit, f, 0, 2.4, W / 2, 2, 4.6, 2); gothic(kit, f, 0, 10.4, W / 2, 2, 3.8, 2);
    boxOn(kit, f, L + 0.6, 0.6, 0.6, 0, H - 5.6, W / 2 + 0.1, TRIM);
  }
  kit.box(L + 0.8, 0.5, W + 0.8, X, top + 0.1, 0, TRIM);
  kit.add(frustum(L - 1, W - 1.6, 1.6, W * 0.52, 7), SLATE, 'matte', at(X, top + 0.2, 0));
  kit.box(1.9, 0.3, W * 0.52 + 0.4, X, top + 7.2, 0, LEAD);
  for (const x of [-1, 1]) for (const z of [-1, 1]) turret(kit, X + (x * L) / 2, (z * W) / 2, 1.2, T.deckY - 0.6, 28, 33.4, [T.deckY + 6, T.deckY + 12]);
  // The road carried on to the bank, over three brick-lined arches.
  const x0 = T.abutX + L / 2 + 1.4, len = T.endX - x0;
  for (const z of [-1, 1]) kit.add(slab(rect(0, 0, len, T.deckY - 0.7), 2.4, [-1, 0, 1].map((i) => arch(i * (len / 3), 0.06, len / 3 - 1.5, 3.4, (len / 3 - 1.5) / 2, 'round', 10))), GRANITE, 'matte', at(s * (x0 + len / 2), 0, z * 7.8 + 1.2));
  kit.box(1.2, T.deckY - 0.7, 17.4, s * (T.endX - 0.6), (T.deckY - 0.7) / 2, 0, GRANITE_DK);
}

export function buildTowerBridge(group: THREE.Group): string {
  const kit = new Kit();
  for (const s of [-1, 1] as const) { riverTower(kit, s); bascule(kit, s); sideSpan(kit, s); shoreTower(kit, s); }
  walkway(kit, -4.4); walkway(kit, 4.4);
  // Four red-and-white signal lamps on the pier heads.
  for (const s of [-1, 1]) for (const z of [-1, 1]) { kit.box(0.3, 3, 0.3, s * (T.towerX - 8.6), 8.6, z * 15, DARK); kit.box(0.7, 0.8, 0.7, s * (T.towerX - 8.6), 10.4, z * 15, z > 0 ? RED : WHITE); }
  const root = new THREE.Group();
  root.scale.setScalar(ICON_U);
  kit.flush(root, { matte: { side: THREE.DoubleSide } });
  // The river is the viewer's only: on the globe the photo has its own.
  const river = new THREE.Mesh(new THREE.BoxGeometry(236, 0.2, 90), new THREE.MeshStandardMaterial({ color: '#4c6f74', roughness: 0.35 }));
  river.position.y = 0.1;
  river.userData.viewerOnly = true;
  root.add(river);
  group.add(root);
  return '#6d7563';
}
