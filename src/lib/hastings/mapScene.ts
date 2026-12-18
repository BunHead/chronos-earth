import * as Cesium from 'cesium';
import { fetchData } from '../fetchData';
import type { BattleScene, BattleTerrainGrid } from '../battleScene';
import type { BattleView, BattleUnit, BattleArrow } from '../types';
import { stages, formationsFor } from './presentation';

const base = `${import.meta.env.BASE_URL}data/battle-scenes/`;
export const HASTINGS_MAP_ID = 'hastings-on-map';
// OSGB36 grid centre and basis transformed to WGS84 with PROJ (EPSG:27700 → 4326).
export const HASTINGS_CENTRE = { lon: 0.48595490, lat: 50.91427874 };
export const HASTINGS_FIELD_M = 800;

async function read<T>(file: string): Promise<T> {
  const response = await fetchData(base + file);
  if (!response.ok) throw new Error(`Hastings asset unavailable: ${file}`);
  return response.json() as Promise<T>;
}

export async function loadHastingsMap() {
  const [record, terrain] = await Promise.all([
    read<BattleScene>('hastings-1066.json'),
    read<BattleTerrainGrid>('hastings-1066-terrain.json'),
  ]);
  return { record, terrain, view: hastingsView(record) };
}

const grid = (east: number, south: number): [number, number] =>
  [50 + east / 8, 35 + south / 8];

export function hastingsView(record: BattleScene): BattleView {
  const rows = stages.map(({ id }) => {
    const row = record.stages.find((entry) => entry.stageId === id);
    if (!row) throw new Error(`Missing Hastings stage: ${id}`);
    return row;
  });
  const units: BattleUnit[] = formationsFor(record).map(({ id, side, role, n }) => ({
    id, side: side === 'english' ? 'a' : 'b',
    label: rows[0].groups.find((g) => g.id === id)!.label,
    shape: role === 'knight' ? 'cavalry' : 'block',
    helmet: role === 'archer' || role === 'crossbow' ? 'cap' : 'conical',
    strength: n,
    pos: rows.map(({ groups }) => {
      const p = groups.find((g) => g.id === id)?.position.value;
      if (!p) throw new Error(`Missing Hastings position: ${id}`);
      return grid(p.eastMetres, p.southMetres);
    }),
  }));
  const volleys: BattleArrow[] = [
    { from: grid(-71, 44), to: grid(-43, 0), side: 'b' },
    { from: grid(-64, 45), to: grid(-25, -2), side: 'b' },
    { from: grid(60, 45), to: grid(37, 0), side: 'b' },
  ];
  return {
    id: HASTINGS_MAP_ID, title: 'Battle of Hastings', subtitle: '14 October 1066 (Julian) · On-map reconstruction',
    sides: { a: { name: 'English · ridge', color: '#b45a44' }, b: { name: 'Normans · uphill from the south', color: '#667fbe' } },
    units,
    phases: stages.map((entry, index) => ({
      name: entry.name,
      narration: `${entry.caption} ${rows[index].summary.value} Illustration: ${entry.time} local mean time. Mist and cloud are unrecorded.`,
      arrows: [1, 2, 4].includes(index) ? volleys : [],
    })),
  };
}

export function hastingsHeight(terrain: BattleTerrainGrid, east: number, south: number): number {
  const { columns, rows, spacingMetres, heightsDm } = terrain;
  const x = Cesium.Math.clamp(east / spacingMetres + (columns - 1) / 2, 0, columns - 1);
  const y = Cesium.Math.clamp(south / spacingMetres + (rows - 1) / 2, 0, rows - 1);
  const i = Math.min(Math.floor(x), columns - 2);
  const j = Math.min(Math.floor(y), rows - 2);
  const at = j * columns + i;
  return Cesium.Math.lerp(
    Cesium.Math.lerp(heightsDm[at], heightsDm[at + 1], x - i),
    Cesium.Math.lerp(heightsDm[at + columns], heightsDm[at + columns + 1], x - i),
    y - j,
  ) / 10;
}

export function hastingsPosition(east: number, south: number, height: number): Cesium.Cartesian3 {
  return Cesium.Cartesian3.fromDegrees(
    HASTINGS_CENTRE.lon + east * .00001421116 - south * .00000047884,
    HASTINGS_CENTRE.lat - east * .00000030260 - south * .00000898390,
    height,
  );
}

// Bake a small relief map only when the battle opens. The colour ramp and
// grass texture illustrate elevation, not surveyed medieval land cover.
// Leave the survey heights unchanged so troops and volleys stay on the mesh.
export function reliefPixel(height: number, eastSlope: number, southSlope: number, grain: number) {
  const crest = Cesium.Math.clamp((height - 49) / 35, 0, 1);
  // Raking light from the northwest, with extra contrast on shallow slopes.
  const light = Cesium.Math.clamp(1 + 2.8 * eastSlope - 2.1 * southSlope, .52, 1.35);
  return [
    (54 + 139 * crest) * light + grain,
    (86 + 87 * crest) * light + grain,
    (62 + 33 * crest) * light + grain * .7,
  ];
}

function reliefMap(terrain: BattleTerrainGrid, lite: boolean) {
  const canvas = document.createElement('canvas');
  const size = lite ? 256 : 768;
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d')!;
  const image = context.createImageData(size, size);
  const width = (terrain.columns - 1) * terrain.spacingMetres;
  const depth = (terrain.rows - 1) * terrain.spacingMetres;
  const sample = (x: number, y: number) => hastingsHeight(terrain, x, y);
  let seed = 1066;
  for (let row = 0; row < size; row++) {
    const y = (row / (size - 1) - .5) * depth;
    for (let col = 0; col < size; col++) {
      const x = (col / (size - 1) - .5) * width;
      const east = (sample(x + 12, y) - sample(x - 12, y)) / 24;
      const south = (sample(x, y + 12) - sample(x, y - 12)) / 24;
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const grain = 27 * (seed / 4294967296 - .5)
        + 6 * Math.sin(x * .13 + Math.sin(y * .11)) * Math.cos(y * .08 + x * .04);
      const offset = 4 * (row * size + col);
      const h = sample(x, y);
      const slope = Math.min(1, Math.hypot(east, south) * 6);
      const colour = reliefPixel(h, east, south, grain);
      // Dry banks follow the contours. Broken ribbons of water and reeds
      // occupy the valley floor, leaving the central approach open.
      const wet = Cesium.Math.clamp((58 - h + 2 * Math.sin(x * .08 + y * .03)) / 6, 0, 1);
      const ripple = Math.sin(y * .86 + Math.sin(x * .12) + grain * .09);
      const marsh = ripple > .25 ? [61, 110, 111] : [99, 111, 59];
      colour[0] += slope * 22;
      colour[2] -= slope * 14;
      for (let k = 0; k < 3; k++) {
        image.data[offset + k] = Cesium.Math.lerp(colour[k], marsh[k] + grain, wet);
      }
      // Soften the rectangular boundary where the patch meets the globe.
      const edge = Math.min(col, row, size - 1 - col, size - 1 - row);
      image.data[offset + 3] = 255 * Math.min(1, edge / (size / 12));
    }
  }
  context.putImageData(image, 0, 0);
  // Bake overlapping crowns and their shadows into the same texture.
  context.globalCompositeOperation = 'source-atop';
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  context.scale(size / width, size / depth);
  for (let i = 0; i < (lite ? 6000 : 14000); i++) {
    const x = random() * width;
    const y = random() * depth;
    const margin = 165 + 43 * Math.sin(y * .035) + 22 * Math.cos(x * .07);
    if (Math.abs(x - width / 2) < margin || sample(x - width / 2, y - depth / 2) < 57) continue;
    const radius = 3 + random() * 5;
    const crown = (shift: number, scale: number, colour: string) => {
      context.fillStyle = colour;
      context.beginPath();
      context.arc(x + shift, y + shift, radius * scale, 0, 2 * Math.PI);
      context.fill();
    };
    crown(3, 1.1, '#14291880');
    crown(0, 1, random() < .5 ? '#415932' : '#526635');
    crown(-radius * .28, .65, random() < .8 ? '#839449' : '#b39143');
  }
  return canvas;
}

export function addHastingsTerrain(viewer: Cesium.Viewer, terrain: BattleTerrainGrid, lite: boolean): Cesium.Primitive {
  const { columns, rows, spacingMetres } = terrain;
  const positions: number[] = [];
  const indices: number[] = [];
  const uv: number[] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const east = (x - (columns - 1) / 2) * spacingMetres;
      const south = (y - (rows - 1) / 2) * spacingMetres;
      const p = hastingsPosition(east, south, terrain.heightsDm[y * columns + x] / 10);
      positions.push(p.x, p.y, p.z);
      uv.push(x / (columns - 1), 1 - y / (rows - 1));
      if (x >= columns - 1 || y >= rows - 1) continue;
      const a = y * columns + x;
      indices.push(a, a + columns, a + 1, a + 1, a + columns, a + columns + 1);
    }
  }
  const geometry = Cesium.GeometryPipeline.computeNormal(new Cesium.Geometry({
    attributes: {
      st: new Cesium.GeometryAttribute({
        componentDatatype: Cesium.ComponentDatatype.FLOAT, componentsPerAttribute: 2,
        values: new Float32Array(uv),
      }),
      position: new Cesium.GeometryAttribute({
        componentDatatype: Cesium.ComponentDatatype.DOUBLE, componentsPerAttribute: 3,
        values: new Float64Array(positions),
      }),
    } as Cesium.GeometryAttributes,
    indices: new Uint16Array(indices),
    primitiveType: Cesium.PrimitiveType.TRIANGLES,
    boundingSphere: Cesium.BoundingSphere.fromVertices(positions),
  }));
  return viewer.scene.primitives.add(new Cesium.Primitive({
    geometryInstances: new Cesium.GeometryInstance({ geometry }),
    appearance: new Cesium.MaterialAppearance({
      material: Cesium.Material.fromType('Image', { image: reliefMap(terrain, lite) }),
      translucent: true,
      flat: true, // The hillshade is already baked into the texture.
    }),
    asynchronous: false,
  }));
}
