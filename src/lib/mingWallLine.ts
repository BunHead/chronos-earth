import * as Cesium from 'cesium';

/**
 * THE MING GREAT WALL, END TO END (Dec 2026).
 *
 * The globe stands eleven surveyed stretches of the Great Wall as models
 * (components/greatWallSections.ts, draped by lib/gwDrape.ts), about 32 km in
 * all. Between them, this draws the Ming wall's whole line: Jiayu Pass in the
 * west to Old Dragon's Head on the Bohai Sea, through every Ming stretch the
 * globe stands, plus the few Liaodong stretches mapped east of it (Hushan, on
 * the Yalu, among them).
 *
 * WHERE IT COMES FROM: OpenStreetMap's Great Wall ways (© OpenStreetMap
 * contributors, ODbL), joined into one line by scripts/fetch-ming-great-wall.py
 * and written to public/data/ming-great-wall.json (about 40 KB, fetched only
 * when the timeline first reaches the Ming). About 2,300 km of the line is wall
 * OSM maps; where OSM maps none (about 760 km, the longest crossing ~107 km in
 * the Hexi corridor) the line crosses straight and is drawn FAINT AND DASHED:
 * that is not the wall's course. East of Old Dragon's Head OSM maps only
 * scattered stretches round the Liao plain; they are drawn as they are and never
 * joined. (The 8,850 km of the 2009 survey counts every branch, double wall,
 * trench and natural barrier; this is the single main line.)
 *
 * ON THE GROUND, as the surveyed stretches are (lib/gwDrape.ts): the globe's
 * own terrain is sampled under the line, once per terrain provider, and the
 * line hangs at that height plus the wall's height (HeightReference NONE, no
 * per-frame clamping). From afar the whole line is sampled at a coarse tile
 * level; when the camera comes down near a piece, that piece is sampled again,
 * finely, every FINE_STEP_M along the wall.
 *
 * WHEN: the Ming dynasty, 1368-1644. Before, the Ming wall was not built; after,
 * the globe's surveyed stretches carry the wall on.
 *
 * LIGHT: one PolylineCollection (one primitive) of ~350 short pieces and about
 * 3,900 vertices; Lite mode samples coarser and less often.
 */

/** The line's data (scripts/fetch-ming-great-wall.py). */
export const MING_WALL_URL = './data/ming-great-wall.json';
export const MING_FROM_YEAR = 1368;
export const MING_LAST_YEAR = 1644;

/** Is the Ming wall drawn in this (signed, possibly fractional) year? */
export function mingWallStands(year: number): boolean {
  return year >= MING_FROM_YEAR && year < MING_LAST_YEAR + 1;
}

export interface MingPiece {
  /** lon, lat pairs, delta-coded integers of 1e-5 degrees. */
  p: number[];
  /** OpenStreetMap maps no wall here: a straight crossing, not the wall's course. */
  gap?: 1;
  /** Lies inside this surveyed stretch's window (its globe model's name). */
  under?: string;
  /** A Liaodong stretch east of Old Dragon's Head, not joined to the line. */
  extra?: 1;
}
export interface MingWallDoc {
  km: { mapped: number; gaps: number; liaodong: number };
  pieces: MingPiece[];
}

/** A piece's points, [lon, lat] degrees. */
export function decodePiece(flat: readonly number[]): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  let x = 0, y = 0;
  for (let i = 0; i + 1 < flat.length; i += 2) {
    x += flat[i];
    y += flat[i + 1];
    out.push([x / 1e5, y / 1e5]);
  }
  return out;
}

const M_PER_DEG = 111_320;
/** Rough ground distance (m) between two [lon, lat] points. */
export function metresBetween(a: readonly [number, number], b: readonly [number, number]): number {
  const k = Math.cos((((a[1] + b[1]) / 2) * Math.PI) / 180);
  return Math.hypot((b[0] - a[0]) * M_PER_DEG * k, (b[1] - a[1]) * M_PER_DEG);
}

/** The points again, with extra ones so no step is longer than stepM. */
export function densify(pts: ReadonlyArray<[number, number]>, stepM: number): Array<[number, number]> {
  if (pts.length === 0) return [];
  const out: Array<[number, number]> = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const n = Math.max(1, Math.ceil(metresBetween(a, b) / stepM));
    for (let j = 1; j <= n; j++) out.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]);
  }
  return out;
}

/** How the globe samples and lights the line, full or Lite. */
export function mingWallBudget(lite: boolean): { overviewLevel: number; fineStepM: number; fineLevel: number | null; nearM: number; jobs: number } {
  return lite
    // Lite: coarser tiles from afar, a sample every 250 m from a fixed level
    // (never the most detailed tiles), only right under the camera, one at a time.
    ? { overviewLevel: 7, fineStepM: 250, fineLevel: 12, nearM: 60_000, jobs: 1 }
    : { overviewLevel: 8, fineStepM: 100, fineLevel: null, nearM: 120_000, jobs: 2 };
}

/** The wall's walk above its footing (m): a typical Ming wall, 6-8 m. */
const LIFT_M = 7;
/** Nearer than this (m), a surveyed stretch's model takes over from the line. */
const HANDOVER_M = 4_000;
/** Gaps are drawn with a point every 2 km, so the long ones bow with the Earth. */
const GAP_STEP_M = 2_000;
/** Pale stone, outlined dark: apart from the borders' gold lines. */
const STONE = Cesium.Color.fromCssColorString('#f3ead6');
const SHADOW = Cesium.Color.fromCssColorString('#3a2a1c');

interface Piece {
  src: MingPiece;
  /** The points as stored (gaps with a point every GAP_STEP_M). */
  base: Array<[number, number]>;
  /** The points the line is hung on now: `base`, or denser once draped finely. */
  pts: Array<[number, number]>;
  line: Cesium.Polyline;
  /** Ground under pts (m) on the terrain sampled: coarse first. */
  ground: number[] | null;
  fine: 'no' | 'sampling' | 'yes';
  centre: Cesium.Cartesian3;
  radiusM: number;
}

let viewer: Cesium.Viewer | null = null;
let budget = mingWallBudget(false);
let loading: Promise<void> | null = null;
let lines: Cesium.PolylineCollection | null = null;
let pieces: Piece[] = [];
/** The terrain the line's heights were sampled on. */
let sampledOn: Cesium.TerrainProvider | null = null;
let sampling = false;
let fineJobs = 0;
let want = false;
let standing: (model: string) => boolean = () => false;

/** Hand the line its viewer (once, with the globe's other models). */
export function startMingWall(v: Cesium.Viewer, lite: boolean): void {
  viewer = v;
  budget = mingWallBudget(lite);
}

const exaggerate = (h: number): number => {
  const ex = viewer?.scene.verticalExaggeration ?? 1, exRef = viewer?.scene.verticalExaggerationRelativeHeight ?? 0;
  return exRef + (h - exRef) * ex;
};

function hang(p: Piece): void {
  if (!p.ground) return;
  const g = p.ground;
  p.line.positions = p.pts.map(([lon, lat], i) => Cesium.Cartesian3.fromDegrees(lon, lat, exaggerate(Number.isFinite(g[i]) ? g[i] : 0) + LIFT_M));
}

async function load(v: Cesium.Viewer): Promise<void> {
  const r = await fetch(MING_WALL_URL);
  if (!r.ok) throw new Error('ming-great-wall.json ' + r.status);
  const doc = (await r.json()) as MingWallDoc;
  if (v.isDestroyed()) return;
  lines = v.scene.primitives.add(new Cesium.PolylineCollection()) as Cesium.PolylineCollection;
  lines.show = false;
  const solid = Cesium.Material.fromType('PolylineOutline', { color: STONE, outlineColor: SHADOW.withAlpha(0.85), outlineWidth: 1 });
  const dashed = Cesium.Material.fromType('PolylineDash', { color: STONE.withAlpha(0.6), gapColor: Cesium.Color.TRANSPARENT, dashLength: 10 });
  pieces = doc.pieces.map((src) => {
    const raw = decodePiece(src.p);
    const pts = src.gap ? densify(raw, GAP_STEP_M) : raw;
    const cart = pts.map(([lon, lat]) => Cesium.Cartesian3.fromDegrees(lon, lat));
    const sphere = Cesium.BoundingSphere.fromPoints(cart);
    return {
      src,
      base: pts,
      pts,
      ground: null,
      fine: 'no' as const,
      centre: sphere.center,
      radiusM: sphere.radius,
      line: lines!.add({ positions: cart, width: src.gap ? 1.5 : 3.5, material: src.gap ? dashed : solid, show: false }),
    };
  });
}

/** Sample the whole line coarsely on this terrain (once per provider). */
async function sampleCoarse(v: Cesium.Viewer, terrain: Cesium.TerrainProvider): Promise<void> {
  sampling = true;
  for (const p of pieces) p.pts = p.base;
  const cartos = pieces.flatMap((p) => p.pts.map(([lon, lat]) => Cesium.Cartographic.fromDegrees(lon, lat)));
  let heights: number[];
  try {
    const got = await Cesium.sampleTerrain(terrain, budget.overviewLevel, cartos);
    heights = got.map((c) => c.height);
  } catch {
    heights = cartos.map(() => 0); // no terrain heights: on the ellipsoid, still drawn
  }
  sampling = false;
  if (v.isDestroyed() || v.terrainProvider !== terrain) return; // the terrain changed meanwhile
  let i = 0;
  for (const p of pieces) {
    p.ground = heights.slice(i, i + p.pts.length);
    i += p.pts.length;
    p.fine = 'no';
    hang(p);
  }
  sampledOn = terrain;
  gateMingWall();
}

/** Sample one mapped piece again, finely, now the camera is near it. */
function sampleFine(v: Cesium.Viewer, p: Piece): void {
  const terrain = sampledOn!;
  p.fine = 'sampling';
  fineJobs++;
  const pts = densify(p.base, budget.fineStepM);
  const cartos = pts.map(([lon, lat]) => Cesium.Cartographic.fromDegrees(lon, lat));
  const job = budget.fineLevel == null
    ? Cesium.sampleTerrainMostDetailed(terrain, cartos)
    : Cesium.sampleTerrain(terrain, budget.fineLevel, cartos);
  void job
    .then((got) => {
      if (v.isDestroyed() || sampledOn !== terrain) return;
      p.pts = pts;
      p.ground = got.map((c) => c.height);
      p.fine = 'yes';
      hang(p);
      v.scene.requestRender();
    })
    .catch(() => {
      if (sampledOn === terrain) p.fine = 'yes'; // keep the coarse heights; don't ask again
    })
    .finally(() => {
      fineJobs--;
      gateMingWall();
    });
}

/**
 * Show or hide the line for the year, the Sites layer and the camera.
 * `isStanding(model)`: is that surveyed stretch's own model standing on the
 * globe now? The line's piece inside its window then gives way to it.
 */
export function updateMingWall(year: number, showSites: boolean, isStanding: (model: string) => boolean): void {
  want = showSites && mingWallStands(year);
  standing = isStanding;
  gateMingWall();
}

function gateMingWall(): void {
  const v = viewer;
  if (!v || v.isDestroyed()) return;
  const terrain = v.terrainProvider;
  const modern = !(terrain instanceof Cesium.EllipsoidTerrainProvider);
  if (!want || !modern) {
    if (lines?.show) {
      lines.show = false;
      v.scene.requestRender();
    }
    return;
  }
  if (!lines) {
    loading ??= load(v)
      .then(() => gateMingWall())
      .catch(() => { /* offline: the surveyed stretches still stand */ });
    return;
  }
  if (sampledOn !== terrain) {
    lines.show = false;
    if (!sampling) void sampleCoarse(v, terrain);
    return;
  }
  lines.show = true;
  const cam = v.camera;
  for (const p of pieces) {
    // Inside a surveyed stretch's window the line hands over to its model
    // once the camera is close enough for the model to read (it is only a few
    // metres wide: from farther off the line carries the wall on).
    const show = !p.src.under || !standing(p.src.under) || Cesium.Cartesian3.distance(cam.positionWC, p.centre) - p.radiusM > HANDOVER_M;
    if (p.line.show !== show) p.line.show = show;
  }
  // Down near the wall: drape the pieces close to the camera finely.
  if (cam.positionCartographic.height < budget.nearM) {
    for (const p of pieces) {
      if (fineJobs >= budget.jobs) break;
      if (p.fine !== 'no' || p.src.gap) continue;
      if (Cesium.Cartesian3.distance(cam.positionWC, p.centre) - p.radiusM < budget.nearM) sampleFine(v, p);
    }
  }
  v.scene.requestRender();
}

