/**
 * atlantisCityShader.ts: lets the imagined city break up and go under without
 * loading another model. Three numbers move every corner of the one glb on the
 * graphics card; at rest they are all zero and the city is untouched.
 */
import * as Cesium from 'cesium';
import { CANAL_BEARING } from './atlantisVision';

/** Metres to a model unit (UNIT_M in components/atlantisCity.ts, which is far
 * too big to pull into the globe for one number; a test keeps the two equal). */
export const CITY_UNIT_M = 25;
const B = (CANAL_BEARING * Math.PI) / 180;
let shader: Cesium.CustomShader | null = null;

export function cityShader(): Cesium.CustomShader {
  return (shader ??= new Cesium.CustomShader({
    uniforms: {
      u_sink: { type: Cesium.UniformType.FLOAT, value: 0 },
      u_break: { type: Cesium.UniformType.FLOAT, value: 0 },
      u_front: { type: Cesium.UniformType.FLOAT, value: 99 },
    },
    vertexShaderText: `
      float cityHash(vec2 c) { return fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453); }
      void vertexMain(VertexInput vsInput, inout czm_modelVertexOutput vsOutput) {
        vec3 q = vsOutput.positionMC;
        if (u_break > 0.0) {
          // Km north of the centre: nothing breaks until the wave is there.
          float north = (q.z * ${Math.cos(B).toFixed(5)} + q.x * ${Math.cos(B - Math.PI / 2).toFixed(5)}) * ${(CITY_UNIT_M / 1000).toFixed(3)};
          float hit = u_break * smoothstep(0.0, 3.0, north - u_front) * smoothstep(0.6, 3.0, q.y)
            * smoothstep(14.0, 20.0, length(q.xz)); // the temple goes down whole
          vec2 cell = floor(q.xz / 11.0);
          float a = cityHash(cell), b = cityHash(cell + 7.0), c = cityHash(cell + 19.0);
          vec2 off = q.xz - (cell + 0.5) * 11.0;
          // Each block of the city drops, leans and slides its own way.
          q.y -= hit * (a * q.y * 0.85 + dot(off, vec2(b - 0.5, c - 0.5)) * 0.9);
          q.xz += hit * (vec2(b, c) - vec2(0.5, 0.8)) * 4.0;
        }
        q.y -= u_sink;
        vsOutput.positionMC = q;
      }`,
  }));
}

/** sinkM: metres down. broken: 0-1. frontKm: how far south the wave has come. */
export function setCityDeluge(sinkM: number, broken: number, frontKm: number): void {
  const s = cityShader();
  s.setUniform('u_sink', sinkM / CITY_UNIT_M);
  s.setUniform('u_break', broken);
  s.setUniform('u_front', frontKm);
}
