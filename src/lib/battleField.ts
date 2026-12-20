/**
 * Shared ground for on-map battle reconstructions (Hastings, Waterloo, …):
 * height sampling from a scene's terrain grid, a local metric frame on the
 * globe, and the relief mesh the troops stand on. Scene modules supply the
 * texture (their own relief painting) and anything drawn on top.
 */
import * as Cesium from 'cesium';
import type { BattleTerrainGrid } from './battleScene';

/** Maps a scene's local metres (east, south, height) to a point on the globe. */
export type FieldPosition = (east: number, south: number, height: number) => Cesium.Cartesian3;

/**
 * Height in metres at (east, south) metres from the grid's centre, bilinear
 * between samples and clamped at the edges.
 */
export function fieldHeight(terrain: BattleTerrainGrid, east: number, south: number): number {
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

const WGS84_A = 6378137;
const WGS84_E2 = 0.00669437999014;

/**
 * Metres per degree east and north at a latitude, from the WGS 84 radii of
 * curvature. Over a few kilometres this matches a true local tangent frame to
 * well under a metre, and it is the same formula the terrain build uses.
 */
export function metresPerDegree(lat: number): { east: number; north: number } {
  const phi = Cesium.Math.toRadians(lat);
  const w = Math.sqrt(1 - WGS84_E2 * Math.sin(phi) ** 2);
  const n = WGS84_A / w;
  const m = (WGS84_A * (1 - WGS84_E2)) / w ** 3;
  return { east: (n * Math.cos(phi) * Math.PI) / 180, north: (m * Math.PI) / 180 };
}

/** Local east/south metres about a centre, to longitude and latitude. */
export function localToDegrees(centre: { lat: number; lon: number }, east: number, south: number) {
  const scale = metresPerDegree(centre.lat);
  return { lon: centre.lon + east / scale.east, lat: centre.lat - south / scale.north };
}

/** Longitude and latitude to local east/south metres about a centre. */
export function degreesToLocal(centre: { lat: number; lon: number }, lat: number, lon: number) {
  const scale = metresPerDegree(centre.lat);
  return { east: (lon - centre.lon) * scale.east, south: -(lat - centre.lat) * scale.north };
}

export function localFrame(centre: { lat: number; lon: number }): FieldPosition {
  return (east, south, height) => {
    const { lon, lat } = localToDegrees(centre, east, south);
    return Cesium.Cartesian3.fromDegrees(lon, lat, height);
  };
}

/**
 * The relief mesh: one vertex per terrain sample, textured with the scene's
 * own painting (hillshade already baked in, so the material is flat).
 */
export function addFieldTerrain(
  viewer: Cesium.Viewer,
  terrain: BattleTerrainGrid,
  position: FieldPosition,
  texture: HTMLCanvasElement,
): Cesium.Primitive {
  const { columns, rows, spacingMetres } = terrain;
  const positions: number[] = [];
  const indices: number[] = [];
  const uv: number[] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const east = (x - (columns - 1) / 2) * spacingMetres;
      const south = (y - (rows - 1) / 2) * spacingMetres;
      const p = position(east, south, terrain.heightsDm[y * columns + x] / 10);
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
    indices: positions.length / 3 > 65535 ? new Uint32Array(indices) : new Uint16Array(indices),
    primitiveType: Cesium.PrimitiveType.TRIANGLES,
    boundingSphere: Cesium.BoundingSphere.fromVertices(positions),
  }));
  return viewer.scene.primitives.add(new Cesium.Primitive({
    geometryInstances: new Cesium.GeometryInstance({ geometry }),
    appearance: new Cesium.MaterialAppearance({
      material: Cesium.Material.fromType('Image', { image: texture }),
      translucent: true,
      flat: true, // The hillshade is already baked into the texture.
    }),
    asynchronous: false,
  }));
}
