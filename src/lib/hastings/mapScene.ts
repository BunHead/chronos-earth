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

export function addHastingsTerrain(viewer: Cesium.Viewer, terrain: BattleTerrainGrid): Cesium.Primitive {
  const { columns, rows, spacingMetres } = terrain;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const east = (x - (columns - 1) / 2) * spacingMetres;
      const south = (y - (rows - 1) / 2) * spacingMetres;
      const p = hastingsPosition(east, south, terrain.heightsDm[y * columns + x] / 10);
      positions.push(p.x, p.y, p.z);
      if (x >= columns - 1 || y >= rows - 1) continue;
      const a = y * columns + x;
      indices.push(a, a + columns, a + 1, a + 1, a + columns, a + columns + 1);
    }
  }
  const geometry = Cesium.GeometryPipeline.computeNormal(new Cesium.Geometry({
    attributes: {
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
    geometryInstances: new Cesium.GeometryInstance({
      geometry,
      attributes: { color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.fromCssColorString('#68754b')) },
    }),
    appearance: new Cesium.PerInstanceColorAppearance({ translucent: false }),
    asynchronous: false,
  }));
}
