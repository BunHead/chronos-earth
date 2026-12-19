import * as Cesium from 'cesium';
import type * as THREE from 'three';

/**
 * THE GREAT WALL, DRAPED ON THE GLOBE'S OWN TERRAIN (Dec 2026).
 *
 * Each Great Wall section used to stand on the globe as one rigid .glb whose
 * ups and downs were baked from a 30 m SRTM DEM, planted at one pin and sunk by
 * one number (`sinkM`). The globe's hills are another surface (Esri World
 * Elevation, which changes detail as you fly), so away from the pin the wall
 * floated over the hills or cut through them. Badaling had no survey at all and
 * carried a made-up 55 m ridge of its own.
 *
 * Now, when the camera comes near a section, the globe's terrain is sampled
 * ONCE (Cesium.sampleTerrainMostDetailed) at the surveyed points: the wall's
 * line (every ~8 m), its towers and its building footprints. The section is
 * then built again by the same builder (components/greatWallSections.ts) with
 * every vertex lifted to the sampled ground plus its own height above ground,
 * written to a glb in memory, and stood on the globe at an absolute height
 * (HeightReference.NONE). The stock rigid .glb is not shown. The workshop's
 * Monument3D keeps the baked ground.
 *
 * Re-sampled when the terrain provider changes (resetDrapes, from reseatAll):
 * modern hills ↔ the deep-time ellipsoid, where the wall is not shown.
 * The pattern is lib/sitePlanRender.ts's groundSite, for a whole mesh.
 */

/** Models the globe drapes (kept equal to GW_GLOBE_MODELS by a test, so the
 * 342 KB survey is not pulled into the main bundle just to name them). */
export const GW_DRAPED_MODELS: readonly string[] = [
  'great-wall',
  'great-wall-han', 'great-wall-yumenguan', 'great-wall-jiayuguan', 'great-wall-juyongguan',
  'great-wall-mutianyu', 'great-wall-gubeikou', 'great-wall-jinshanling', 'great-wall-simatai',
  'great-wall-huangyaguan', 'great-wall-laolongtou',
];
/** Hadrian's Wall (components/hadriansWall.ts) is draped the same way: a
 * long wall over the Whin Sill crags cannot stand as one rigid mesh either. */
export const HW_DRAPED_MODEL = 'hadrians-wall';
export function isDrapedModel(model: string): boolean {
  return GW_DRAPED_MODELS.includes(model) || model === HW_DRAPED_MODEL;
}

type Status = 'sampling' | 'ready' | 'failed';
interface State {
  status: Status;
  terrain: Cesium.TerrainProvider;
  /** Where the section's own frame starts (its pin), degrees. */
  origin: { lat: number; lon: number } | null;
  /** The globe's ground (m) at gwDrapePoints(key), once sampled. */
  heights: Float64Array | null;
  /** Height (m) the model's y = 0 hangs at, known after the first build. */
  refM: number | null;
  /** The glb of each stage (blob: URL), by stage-table suffix. */
  uris: Map<string, string>;
  building: Set<string>;
}

const states = new Map<string, State>();
const M_PER_DEG = 111_320;

/** Position in the section's frame (x east, z south) → degrees. */
export function frameToDegrees(origin: { lat: number; lon: number }, x: number, z: number): { lat: number; lon: number } {
  return {
    lat: origin.lat - z / M_PER_DEG,
    lon: origin.lon + x / (M_PER_DEG * Math.cos((origin.lat * Math.PI) / 180)),
  };
}

export function drapeStatus(model: string): Status | 'idle' {
  return states.get(model)?.status ?? 'idle';
}

/** Where a ready section hangs: its origin (degrees) and the absolute height of its y = 0. */
export function drapePlacement(model: string): { lat: number; lon: number; refM: number } | null {
  const s = states.get(model);
  if (!s || s.status !== 'ready' || !s.origin || s.refM == null) return null;
  return { ...s.origin, refM: s.refM };
}

/** Forget every sample and glb (the terrain changed). */
export function resetDrapes(): void {
  for (const s of states.values()) for (const u of s.uris.values()) URL.revokeObjectURL(u);
  states.clear();
}

/** Sample the globe's terrain along one section (once per terrain provider). */
export function requestDrape(viewer: Cesium.Viewer, model: string, onChange: () => void): void {
  const terrain = viewer.terrainProvider;
  const have = states.get(model);
  if (have && have.terrain === terrain) return;
  if (terrain instanceof Cesium.EllipsoidTerrainProvider) return;
  const state: State = { status: 'sampling', terrain, origin: null, heights: null, refM: null, uris: new Map(), building: new Set() };
  states.set(model, state);
  void (async () => {
    try {
      let origin: { lat: number; lon: number };
      let pts: Array<[number, number]>;
      if (model === HW_DRAPED_MODEL) {
        const { hwDrapePoints } = await import('../components/hadriansWall');
        const { HW_DATA } = await import('../data/hadriansWall');
        origin = { ...HW_DATA.origin };
        pts = hwDrapePoints();
      } else {
        const { GW_GLOBE_MODELS, gwDrapePoints } = await import('../components/greatWallSections');
        const { GW_SECTIONS } = await import('../data/greatWallSections');
        const key = GW_GLOBE_MODELS[model];
        const pin = GW_SECTIONS[key].pin;
        origin = { lat: pin.lat, lon: pin.lon };
        pts = gwDrapePoints(key);
      }
      const cartos = pts.map(([x, z]) => {
        const ll = frameToDegrees(origin, x, z);
        return Cesium.Cartographic.fromDegrees(ll.lon, ll.lat);
      });
      const sampled = await Cesium.sampleTerrainMostDetailed(terrain, cartos);
      if (viewer.isDestroyed() || states.get(model) !== state) return; // the terrain changed meanwhile
      // The globe may exaggerate its relief (none today): lift the way it draws.
      const ex = viewer.scene.verticalExaggeration ?? 1, exRef = viewer.scene.verticalExaggerationRelativeHeight ?? 0;
      state.heights = Float64Array.from(sampled, (c) => (Number.isFinite(c.height) ? exRef + (c.height - exRef) * ex : NaN));
      state.origin = origin;
      state.status = 'ready';
    } catch {
      if (states.get(model) === state) state.status = 'failed';
    }
    onChange();
  })();
}

async function toGlb(group: THREE.Object3D): Promise<Blob> {
  const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js');
  return new Promise((resolve, reject) => {
    new GLTFExporter().parse(
      group,
      (r) => resolve(new Blob([r as ArrayBuffer], { type: 'model/gltf-binary' })),
      (e) => reject(e),
      { binary: true },
    );
  });
}

/**
 * The blob: URL of a ready section's glb for a stage (stage-table suffix),
 * or null while it is still being built (onChange fires when it is).
 */
export function drapeUri(model: string, suffix: string, onChange: () => void): string | null {
  const s = states.get(model);
  if (!s || s.status !== 'ready' || !s.heights) return null;
  const hit = s.uris.get(suffix);
  if (hit) return hit;
  if (s.building.has(suffix)) return null;
  s.building.add(suffix);
  void (async () => {
    try {
      const THREE = await import('three');
      const group = new THREE.Group();
      let built: { refM: number } | null;
      if (model === HW_DRAPED_MODEL) {
        const { buildHadriansWallDraped, hwKindForSuffix } = await import('../components/hadriansWall');
        built = buildHadriansWallDraped(group, hwKindForSuffix(suffix), s.heights!);
      } else {
        const { GW_GLOBE_MODELS, buildGreatWallDraped, gwKindForSuffix } = await import('../components/greatWallSections');
        const key = GW_GLOBE_MODELS[model];
        built = buildGreatWallDraped(group, key, gwKindForSuffix(key, suffix), s.heights!);
      }
      if (!built) throw new Error('too few heights');
      const blob = await toGlb(group);
      if (states.get(model) !== s) return; // reset while building
      s.refM = built.refM;
      s.uris.set(suffix, URL.createObjectURL(blob));
    } catch {
      if (states.get(model) === s) s.status = 'failed';
    } finally {
      s.building.delete(suffix);
    }
    onChange();
  })();
  return null;
}
