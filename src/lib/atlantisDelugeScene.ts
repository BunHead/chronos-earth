/**
 * atlantisDelugeScene.ts: draws the flood of lib/atlantisDeluge.ts on the globe.
 * Loaded only when the Atlantis vision is switched on.
 *
 * Three small meshes are built once and then only told the progress p. The
 * graphics card raises the water, so nothing is rebuilt while it plays:
 *  - FLOOD: a sheet over the lake, the escarpment and the rings. It carries the
 *    lake, the wave going south, the drowned basin and the last shoal of mud.
 *  - TORRENTS: ribbons down the chutes, the northern rivers and the outflow.
 *  - WRECKAGE: timbers and stone, moved as separate parts.
 */
import * as Cesium from 'cesium';
import { ATLANTIS_CENTRE, CITY_KM, curve, toLonLat, waterwayWidth } from './atlantisVision';
import { OUTFLOW, RIVERS, type Km } from './atlantisTerrain';
import { CHUTES } from './atlantisChutes';
import { COURSE_M, OUTFLOW_M, RELIEF_E0, RELIEF_M, RELIEF_N0, type Lanes } from './atlantisDelugeTerrain';
import {
  basinM, BREACH_P, chuteM, citySinkM, crestM, DELUGE_VIEWS, frontKm, LAKE, lakeFill, mudAt, sheetM, smoothstep, surgeKm, surgeM, type DelugeView,
} from './atlantisDeluge';
import { setCityDeluge } from './atlantisCityShader';
import { getViewer, setAtlantisWaters } from './globeModels';
import { flightSeconds } from './motion';
import { budgetTier } from './renderTier';

/** The moats' level, metres above the sea (WATER_M in the city model). */
const WATER = 400;
/** The globe seats the city by the knoll at its centre, this far above that. */
const KNOLL = 30;
/** Drop of the round Earth below a flat plane, metres, `d2` km² away. */
const curveDrop = (d2: number) => (d2 * 1000) / (2 * 6371);

/** Ground height (m), smoothed over about a kilometre. */
export function reliefAt(e: number, n: number): number {
  const x = Math.max(0, Math.min(RELIEF_M[0].length - 1.001, e - RELIEF_E0));
  const y = Math.max(0, Math.min(RELIEF_M.length - 1.001, n - RELIEF_N0));
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
  const a = RELIEF_M[j], b = RELIEF_M[j + 1];
  return (a[i] * (1 - u) + a[i + 1] * u) * (1 - v) + (b[i] * (1 - u) + b[i + 1] * u) * v;
}

// ── A tiny glb writer ───────────────────────────────────────────────────────
interface Part { name: string; index: number[]; attrs: Record<string, { size: 1 | 3; data: number[] }>; colour?: number[] }
/** Parts → a glb, one node each. Z is up: the loader is told so. */
export function toGlb(parts: Part[]): Uint8Array {
  const chunks: Uint8Array[] = [];
  let at = 0;
  const bufferViews: object[] = [], accessors: object[] = [], meshes: object[] = [], nodes: object[] = [], materials: object[] = [];
  const add = (data: Float32Array | Uint32Array, target: number, accessor: object) => {
    const bytes = new Uint8Array(data.buffer);
    bufferViews.push({ buffer: 0, byteOffset: at, byteLength: bytes.length, target });
    chunks.push(bytes);
    at += bytes.length;
    return accessors.push({ bufferView: bufferViews.length - 1, byteOffset: 0, ...accessor }) - 1;
  };
  for (const p of parts) {
    const attributes: Record<string, number> = {};
    for (const [k, { size, data }] of Object.entries(p.attrs)) {
      const min = Array(size).fill(Infinity), max = Array(size).fill(-Infinity);
      data.forEach((v, i) => { min[i % size] = Math.min(min[i % size], v); max[i % size] = Math.max(max[i % size], v); });
      attributes[k] = add(new Float32Array(data), 34962, { componentType: 5126, count: data.length / size, type: size === 3 ? 'VEC3' : 'SCALAR', min, max });
    }
    const indices = add(new Uint32Array(p.index), 34963, { componentType: 5125, count: p.index.length, type: 'SCALAR' });
    materials.push({ doubleSided: true, pbrMetallicRoughness: { baseColorFactor: p.colour ?? [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 1 } });
    meshes.push({ primitives: [{ attributes, indices, material: materials.length - 1 }] });
    nodes.push({ name: p.name, mesh: meshes.length - 1 });
  }
  const text = new TextEncoder().encode(JSON.stringify({
    asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: nodes.map((_, i) => i) }],
    nodes, meshes, materials, accessors, bufferViews, buffers: [{ byteLength: at }],
  }));
  const json = Math.ceil(text.length / 4) * 4;
  const out = new Uint8Array(12 + 8 + json + 8 + at);
  const v = new DataView(out.buffer);
  [0x46546c67, 2, out.length, json, 0x4e4f534a].forEach((x, i) => v.setUint32(i * 4, x, true));
  out.fill(32, 20, 20 + json);
  out.set(text, 20);
  v.setUint32(20 + json, at, true);
  v.setUint32(24 + json, 0x004e4942, true);
  let o = 28 + json;
  for (const c of chunks) { out.set(c, o); o += c.length; }
  return out;
}

// ── The meshes ──────────────────────────────────────────────────────────────
const FLOOD = { e0: -17, e1: 15, n0: -13, n1: 32 };
export function floodPart(step: number): Part {
  const nx = Math.round((FLOOD.e1 - FLOOD.e0) / step), ny = Math.round((FLOOD.n1 - FLOOD.n0) / step);
  const pos: number[] = [], km: number[] = [], index: number[] = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const e = FLOOD.e0 + i * step, n = FLOOD.n0 + j * step;
    pos.push(e * 1000, n * 1000, -WATER - curveDrop(e * e + n * n)); // the shader adds the water's height
    km.push(e, n, reliefAt(e, n));
    if (i < nx && j < ny) { const a = j * (nx + 1) + i, b = a + nx + 1; index.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  return { name: 'flood', index, attrs: { POSITION: { size: 3, data: pos }, _KM: { size: 3, data: km } } };
}

/** Ribbons down every course. _RUN = km along, side -1..1, ground m.
 * _KIND = 0 a chute or river (it wakes as the wave passes), 1 the outflow. */
export function torrentPart(lite: boolean): Part {
  const pos: number[] = [], run: number[] = [], kind: number[] = [], index: number[] = [];
  const course = (pts: readonly Km[], lanes: Lanes, half: (km: number) => number, start: number, k: number) => {
    // Smooth the bends, and the ground with them.
    const line = curve(pts, 2);
    const first = pos.length / 3;
    let along = start;
    line.forEach((p, i) => {
      if (i) along += Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]);
      const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = half(along);
      const l0 = lanes[Math.floor(i / 2)], l1 = lanes[Math.min(lanes.length - 1, Math.ceil(i / 2))];
      for (let s = -2; s <= 2; s++) {
        const e = p[0] + ((b[1] - a[1]) / L) * (s / 2) * w, n = p[1] - ((b[0] - a[0]) / L) * (s / 2) * w;
        const lane = Math.round(s / 2) + 1;
        const g = Math.max((l0[lane] + l1[lane]) / 2, (l0[1] + l1[1]) / 2 - 25);
        pos.push(e * 1000, n * 1000, g - WATER - curveDrop(e * e + n * n));
        run.push(along, s / 2, n);
        kind.push(k);
        if (i && s < 2) { const c = first + i * 5 + s + 2; index.push(c - 5, c, c - 4, c - 4, c, c + 1); }
      }
    });
  };
  for (const [k, p] of Object.entries(CHUTES)) {
    if (!lite || !k.startsWith('braid')) course(p, COURSE_M[k], () => (k.startsWith('braid') ? 0.13 : 0.24), 0, 0);
  }
  for (const k of ['north', 'northFeeder', 'northwest', 'northNorthwest', 'northNortheast']) course(RIVERS[k], COURSE_M[k], () => 0.32, 0, 0);
  course(OUTFLOW, OUTFLOW_M, (km) => waterwayWidth(km) * 0.95 + 0.15, CITY_KM, 1);
  return { name: 'torrents', index, attrs: { POSITION: { size: 3, data: pos }, _RUN: { size: 3, data: run }, _KIND: { size: 1, data: kind } } };
}

interface Wreck { part: Part; r: number; a: number; lag: number; side: number; spin: number; chute?: string }
const TIMBER = [0.2, 0.12, 0.06, 1], STONE = [0.46, 0.41, 0.35, 1], RED = [0.42, 0.16, 0.11, 1], ROCK = [0.1, 0.075, 0.06, 1];
/** Timbers and masonry (far larger than life, like the city), and the rocks the
 * torrents bring over the escarpment. */
export function wreckage(count: number, rocks: number): Wreck[] {
  let seed = 11;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const box = (name: string, x: number, y: number, z: number, colour: number[]): Part => {
    const c = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]];
    const faces = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];
    const nor = [[0, 0, -1], [0, 0, 1], [0, -1, 0], [1, 0, 0], [0, 1, 0], [-1, 0, 0]];
    const pos: number[] = [], n: number[] = [], index: number[] = [];
    // Corners knocked about, so nothing looks like a crate.
    const j = c.map(([a, b, d]) => [a * x * (0.8 + rand() * 0.4), b * y * (0.7 + rand() * 0.6), d * z * (0.7 + rand() * 0.6)]);
    faces.forEach((f, i) => { const o = i * 4; f.forEach((k) => { pos.push(...j[k]); n.push(...nor[i]); }); index.push(o, o + 1, o + 2, o, o + 2, o + 3); });
    return { name, index, colour, attrs: { POSITION: { size: 3, data: pos }, NORMAL: { size: 3, data: n } } };
  };
  const out: Wreck[] = [];
  for (let i = 0; i < count; i++) {
    const timber = i % 3 !== 2;
    const part = timber ? box(`w${i}`, 170 + rand() * 200, 24 + rand() * 14, 20, TIMBER) : box(`w${i}`, 70 + rand() * 60, 60 + rand() * 40, 40, i % 2 ? RED : STONE);
    out.push({ part, r: 1.5 + Math.sqrt(rand()) * 5.2, a: rand() * 6.283, lag: 0.12 + 0.8 * rand(), side: rand() * 1.4 - 0.7, spin: rand() * 6.283 });
  }
  const chutes = Object.keys(CHUTES).filter((k) => k.startsWith('chute'));
  for (let i = 0; i < rocks; i++) {
    const s = 60 + rand() * 80;
    out.push({ part: box(`w${count + i}`, s, s * 0.8, s * 0.7, ROCK), r: 0, a: 0, lag: rand(), side: rand() * 1.2 - 0.6, spin: rand() * 6.283, chute: chutes[i % chutes.length] });
  }
  return out;
}

// ── The shaders ─────────────────────────────────────────────────────────────
const NOISE = `
  float dHash(vec2 c) { return fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453); }
  float dNoise(vec2 x) {
    vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(dHash(i), dHash(i + vec2(1, 0)), f.x), mix(dHash(i + vec2(0, 1)), dHash(i + vec2(1, 1)), f.x), f.y);
  }
  float dFbm(vec2 x) { return 0.55 * dNoise(x) + 0.3 * dNoise(x * 2.3 + 5.1) + 0.15 * dNoise(x * 5.1 + 9.7); }
  const vec3 DEEP = vec3(0.035, 0.16, 0.21), TEAL = vec3(0.10, 0.36, 0.43), MUD = vec3(0.27, 0.185, 0.105), FOAM = vec3(0.90, 0.95, 0.96), DIRT = vec3(0.075, 0.055, 0.04);
`;
const F = Cesium.UniformType.FLOAT;
const uniforms = (names: string[]) => Object.fromEntries(names.map((k) => [k, { type: F, value: 0 }]));

const floodShader = () => new Cesium.CustomShader({
  lightingModel: Cesium.LightingModel.UNLIT,
  translucencyMode: Cesium.CustomShaderTranslucencyMode.TRANSLUCENT,
  uniforms: uniforms(['u_t', 'u_front', 'u_crest', 'u_sheet', 'u_basin', 'u_lake', 'u_mud', 'u_shoal']),
  varyings: { w_km: Cesium.VaryingType.VEC2, w_depth: Cesium.VaryingType.FLOAT, w_back: Cesium.VaryingType.FLOAT, w_lake: Cesium.VaryingType.FLOAT, w_up: Cesium.VaryingType.FLOAT },
  vertexShaderText: `
    ${NOISE}
    void vertexMain(VertexInput vsInput, inout czm_modelVertexOutput vsOutput) {
      vec2 k = vsInput.attributes.km.xy; float g = vsInput.attributes.km.z;
      float r = length(k);
      // The crest is bowed: its middle leads south, its ends trail to the north.
      float line = u_front + 0.018 * (k.x + 2.0) * (k.x + 2.0) + 1.1 * (dNoise(vec2(k.x * 0.45, 3.0)) - 0.5);
      float back = k.y - line;
      float wide = 1.0 - smoothstep(7.5, 12.5, abs(k.x + 1.5) + 1.5 * dNoise(k * 0.5));
      float crest = u_crest * wide * (back < 0.0 ? exp(-back * back / 0.10) : exp(-back * back / 2.2)) * (0.75 + 0.5 * dNoise(vec2(k.x * 0.9, u_t * 0.35)));
      float body = u_sheet * wide * smoothstep(-0.1, 0.8, back) * (1.0 - smoothstep(25.0, 27.0, k.y));
      float top = g - 40.0 + (crest + body > 2.0 ? 40.0 + crest + body : 0.0);
      // The basin fills behind the crest, up to one level, and stays inside its ridges.
      float inside = 1.0 - smoothstep(8.6, 11.6, r + 1.2 * dNoise(k * 0.7));
      float arrived = smoothstep(-0.2, 1.6, back);
      float level = 400.0 + u_basin * arrived;
      float pool = u_basin > 1.0 ? mix(g - 40.0, max(level, g + 5.0 * arrived), inside * step(0.02, arrived)) : g - 40.0;
      // The lake: one flat surface, held by the plateau.
      vec2 q = (k - vec2(${LAKE.e.toFixed(1)}, ${LAKE.n.toFixed(1)})) / vec2(${LAKE.halfE.toFixed(1)}, ${LAKE.halfN.toFixed(1)});
      float shore = length(q) + 0.35 * (dFbm(k * 0.55) - 0.5);
      float lake = (1.0 - smoothstep(0.86, 1.0, shore)) * step(0.02, u_lake);
      float tarn = mix(g - 40.0, max(g + 12.0 * u_lake, ${LAKE.levelM.toFixed(1)} - 45.0 * (1.0 - u_lake)), lake);
      float h = max(max(top, pool), tarn);
      vsOutput.positionMC.z += h;
      w_km = k; w_depth = h - g; w_back = back; w_lake = tarn >= max(top, pool) ? lake : 0.0;
      w_up = clamp(crest / max(u_crest, 1.0), 0.0, 1.0);
    }`,
  fragmentShaderText: `
    ${NOISE}
    void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial material) {
      if (w_depth < 1.0) discard;
      float r = length(w_km);
      float n1 = dFbm(w_km * 1.6 + vec2(0.0, u_t * 0.5)), n2 = dFbm(w_km * vec2(5.0, 2.0) + vec2(3.0, u_t * 1.3));
      float mud = u_mud * (1.0 - w_lake);
      vec3 c = mix(mix(DEEP, TEAL, 0.25 + 0.75 * n1), MUD * (0.75 + 0.6 * n1), mud);
      float moving = clamp(u_crest / 60.0, 0.0, 1.0) * (1.0 - w_lake);
      // The breaking front, the white streaks behind it, and the churn over the rings.
      float edge = moving * smoothstep(-0.75, -0.05, w_back) * (1.0 - smoothstep(0.35, 1.5, w_back)) * smoothstep(0.12, 0.4, w_up + 0.2);
      float streak = moving * smoothstep(0.52, 0.78, n2) * exp(-max(w_back, 0.0) * 0.16);
      float churn = clamp(u_basin / 160.0, 0.0, 1.0) * (1.0 - smoothstep(9.0, 11.0, r)) * smoothstep(0.55, 0.8, dFbm(vec2(r * 2.6 - u_t * 0.6, atan(w_km.y, w_km.x) * 3.0 + u_t * 0.12)));
      float foam = clamp(edge * (0.55 + 0.9 * n2) + 0.55 * streak + 0.75 * churn, 0.0, 1.0);
      // Rock and mud carried in the face of the wave.
      float rock = moving * smoothstep(0.70, 0.84, 0.75 * dNoise(w_km * 15.0 + vec2(0.0, u_t * 4.0)) + 0.35 * dNoise(w_km * 2.3 + vec2(0.0, u_t * 0.6))) * smoothstep(-0.9, 0.0, w_back) * (1.0 - smoothstep(0.8, 3.5, w_back));
      // A foaming lip where the full lake goes over its southern rim.
      float lip = w_lake * moving * (1.0 - smoothstep(0.0, 1.6, w_km.y - 24.0)) * (0.5 + n2);
      c = mix(c, FOAM, clamp(foam + lip, 0.0, 1.0));
      c = mix(c, DIRT, 0.8 * rock);
      float a = mix(0.5, 0.94, smoothstep(2.0, 60.0, w_depth));
      if (u_shoal > 0.0) {
        // Flat mud, with the faint ghosts of the rings under it.
        float ghost = 0.0;
        for (int i = 0; i < 6; i++) {
          float R = i == 0 ? 1.6 : i == 1 ? 2.2 : i == 2 ? 3.5 : i == 3 ? 5.4 : i == 4 ? 7.0 : 8.0;
          ghost = max(ghost, 1.0 - smoothstep(0.03, 0.13, abs(r - R + 0.25 * (n1 - 0.5))));
        }
        vec3 flat_ = vec3(0.40, 0.29, 0.175) * (0.82 + 0.4 * n1);
        flat_ = mix(flat_, vec3(0.30, 0.33, 0.30), 0.45 * smoothstep(0.56, 0.7, dFbm(w_km * 0.9 + 4.0)));
        c = mix(c, mix(flat_, vec3(0.62, 0.52, 0.38), 0.5 * ghost), u_shoal * (1.0 - w_lake));
      }
      a *= 1.0 - (1.0 - w_lake) * u_shoal * smoothstep(8.4, 10.4, r);
      a *= mix(1.0, smoothstep(0.02, 0.35, u_lake), w_lake);
      material.diffuse = c;
      material.alpha = a;
    }`,
});

const torrentShader = () => new Cesium.CustomShader({
  lightingModel: Cesium.LightingModel.UNLIT,
  translucencyMode: Cesium.CustomShaderTranslucencyMode.TRANSLUCENT,
  uniforms: uniforms(['u_t', 'u_front', 'u_chute', 'u_surge', 'u_run', 'u_first', 'u_mud']),
  varyings: { w_run: Cesium.VaryingType.VEC3, w_kind: Cesium.VaryingType.FLOAT, w_wet: Cesium.VaryingType.FLOAT },
  vertexShaderText: `
    ${NOISE}
    void vertexMain(VertexInput vsInput, inout czm_modelVertexOutput vsOutput) {
      vec3 run = vsInput.attributes.run; float kind = vsInput.attributes.kind;
      float bulge = 1.0 - 0.55 * run.y * run.y;
      float wet, h;
      if (kind < 0.5) {
        wet = smoothstep(-0.6, 0.6, run.z - u_front) * step(0.5, u_chute);
        h = u_chute * wet * bulge * (0.7 + 0.6 * dNoise(vec2(run.x * 2.0 - u_t * 2.0, run.y)));
      } else {
        float past = u_run - run.x;
        // The surge has a tall, breaking front and runs away to the sea.
        wet = max(smoothstep(-0.3, 1.0, past) * step(0.5, u_surge), u_first * (1.0 - smoothstep(26.0, 34.0, run.x)));
        h = (u_surge * smoothstep(-0.3, 1.0, past) * (1.0 + 1.6 * exp(-max(past, 0.0) * 0.5)) + 14.0 * u_first) * bulge;
      }
      vsOutput.positionMC.z += wet > 0.01 ? h + 8.0 : -60.0;
      w_run = run; w_kind = kind; w_wet = wet;
    }`,
  fragmentShaderText: `
    ${NOISE}
    void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial material) {
      if (w_wet < 0.02) discard;
      bool out_ = w_kind > 0.5;
      float s = w_run.x, side = w_run.y;
      // Everything drawn on the water runs with it: s grows downstream.
      vec2 flow = out_ ? vec2(s * 0.8 - u_t * 1.6, side * 5.0) : vec2(s * 2.2 - u_t * 2.6, side * 3.5);
      float n1 = dFbm(flow), n2 = dFbm(flow * vec2(1.6, 2.4) + 7.0);
      float mud = clamp(u_mud * (out_ ? 1.05 : 0.5), 0.0, 0.92);
      vec3 c = mix(mix(DEEP, TEAL, 0.35 + 0.65 * n1), MUD * (0.8 + 0.7 * n1), mud);
      float past = u_run - s;
      float bore = out_ ? step(0.5, u_surge) * smoothstep(-0.3, 0.3, past) * exp(-max(past, 0.0) * 0.55) : 0.0;
      float foam = smoothstep(0.55, 0.8, n2) * (out_ ? 0.5 : 0.85) + (out_ ? 0.25 : 0.5) * smoothstep(0.6, 1.0, abs(side)) + bore * (0.6 + 0.8 * n1);
      c = mix(c, FOAM, clamp(foam, 0.0, 1.0));
      float bits = smoothstep(0.70, 0.78, dNoise(out_ ? vec2(s * 4.0 - u_t * 5.0, side * 7.0) : vec2(s * 7.0 - u_t * 7.0, side * 4.5)));
      c = mix(c, DIRT, 0.88 * bits * (1.0 - 0.7 * bore) * (out_ ? smoothstep(0.35, 0.6, u_mud) : 1.0));
      material.diffuse = c;
      material.alpha = 0.92 * w_wet * (1.0 - smoothstep(0.82, 1.0, abs(side)) * 0.75) * clamp((out_ ? u_surge + 30.0 * u_first : u_chute) / 14.0, 0.0, 1.0);
    }`,
});

/** Where the camera stands for a stage. A tall, narrow window (a phone, with the
 * panel over its lower half) stands further back and looks lower, which lifts
 * the city into the open part of the screen. */
export function viewFor(stage: number, aspect: number): DelugeView {
  const v = DELUGE_VIEWS[stage];
  if (aspect >= 1) return v;
  const reach = v.h / 1000 / Math.tan((-v.pitch * Math.PI) / 180) * 0.3, a = (v.heading * Math.PI) / 180;
  return { ...v, e: v.e - Math.sin(a) * reach, n: v.n - Math.cos(a) * reach, h: v.h * 1.3, pitch: v.pitch - 13 };
}

// ── The scene ───────────────────────────────────────────────────────────────
export interface DelugeScene {
  /** Draw progress p; `t` is a running clock in seconds for the water's motion. */
  update: (p: number, t: number) => void;
  /** Stand the camera where a stage is best seen. */
  view: (stage: number) => void;
  dispose: () => void;
}

export async function createDelugeScene(alive: () => boolean): Promise<DelugeScene | null> {
  const viewer = getViewer();
  if (!viewer || viewer.isDestroyed()) return null;
  const lite = budgetTier() === 'software';
  const scene = viewer.scene;

  // Stand on the same knoll as the city, at the height the globe gives it.
  const carto = Cesium.Cartographic.fromDegrees(ATLANTIS_CENTRE.lon, ATLANTIS_CENTRE.lat);
  let knoll: number | undefined;
  try {
    const flat = viewer.terrainProvider instanceof Cesium.EllipsoidTerrainProvider;
    if (!flat) knoll = (await Promise.race([
      Cesium.sampleTerrain(viewer.terrainProvider, 11, [carto]),
      new Promise<never>((_, no) => window.setTimeout(() => no(new Error('slow terrain')), 4000)),
    ]))[0].height;
  } catch { /* no heights to be had: the figure below stands */ }
  if (!alive() || viewer.isDestroyed()) return null;
  if (knoll == null || !Number.isFinite(knoll)) knoll = scene.globe.getHeight(carto) ?? WATER + KNOLL;
  const place = Cesium.Transforms.eastNorthUpToFixedFrame(Cesium.Cartesian3.fromDegrees(ATLANTIS_CENTRE.lon, ATLANTIS_CENTRE.lat, knoll - KNOLL));

  const flood = floodShader(), torrents = torrentShader();
  const wrecks = wreckage(lite ? 14 : 42, lite ? 8 : 20);
  const urls: string[] = [];
  const load = (parts: Part[], customShader?: Cesium.CustomShader) => {
    const url = URL.createObjectURL(new Blob([toGlb(parts) as BlobPart], { type: 'model/gltf-binary' }));
    urls.push(url);
    return Cesium.Model.fromGltfAsync({ url, modelMatrix: place, customShader, upAxis: Cesium.Axis.Z, forwardAxis: Cesium.Axis.X, allowPicking: false, backFaceCulling: false, shadows: Cesium.ShadowMode.DISABLED });
  };
  let models: Cesium.Model[];
  try {
    models = await Promise.all([load([floodPart(lite ? 0.7 : 0.35)], flood), load([torrentPart(lite)], torrents), load(wrecks.map((w) => w.part))]);
  } finally {
    urls.forEach((u) => URL.revokeObjectURL(u));
  }
  if (!alive() || viewer.isDestroyed()) { models.forEach((m) => m.destroy()); return null; }
  models.forEach((m) => scene.primitives.add(m));
  const [, torrentModel, wreckModel] = models;

  // Mud soaked into the real ground, so no clean desert shows through the shoal.
  let mudAlpha = 0;
  const wobble = (r: number, i: number) => r * (1 + 0.05 * Math.sin(i * 0.7) + 0.035 * Math.sin(i * 1.9 + 1));
  const mudDiscs = [[11.4, 0.16], [10.9, 0.24], [10.4, 0.34], [9.8, 0.7]].map(([r, a], z) => viewer.entities.add({
    show: false,
    polygon: {
      hierarchy: new Cesium.PolygonHierarchy(Array.from({ length: 48 }, (_, i) => {
        const t = (i / 48) * Math.PI * 2;
        return Cesium.Cartesian3.fromDegrees(...toLonLat([Math.sin(t) * wobble(r, i), Math.cos(t) * wobble(r, i)]));
      })),
      material: new Cesium.ColorMaterialProperty(new Cesium.CallbackProperty(() => new Cesium.Color(0.42, 0.3, 0.18, a * mudAlpha), false)),
      classificationType: Cesium.ClassificationType.TERRAIN,
      zIndex: 3 + z,
    },
  }));
  // The lake's bed, pale and dry, once the water has gone.
  let bedAlpha = 0;
  const bed = viewer.entities.add({
    show: false,
    polygon: {
      hierarchy: new Cesium.PolygonHierarchy(Array.from({ length: 40 }, (_, i) => {
        const t = (i / 40) * Math.PI * 2;
        return Cesium.Cartesian3.fromDegrees(...toLonLat([LAKE.e + Math.sin(t) * wobble(LAKE.halfE * 0.95, i), LAKE.n + Math.cos(t) * wobble(LAKE.halfN * 0.95, i)]));
      })),
      material: new Cesium.ColorMaterialProperty(new Cesium.CallbackProperty(() => new Cesium.Color(0.36, 0.29, 0.22, 0.75 * bedAlpha), false)),
      classificationType: Cesium.ClassificationType.TERRAIN,
    },
  });

  // ── Wreckage: where each piece is at progress p.
  const outLine = curve(OUTFLOW, 2);
  const outKm = [CITY_KM];
  for (let i = 1; i < outLine.length; i++) outKm.push(outKm[i - 1] + Math.hypot(outLine[i][0] - outLine[i - 1][0], outLine[i][1] - outLine[i - 1][1]));
  const chuteLines = Object.fromEntries(Object.keys(CHUTES).map((k) => [k, curve(CHUTES[k], 2)]));
  /** Point, ground and heading a fraction of the way between two points of a course. */
  const onCourse = (line: Km[], lanes: Lanes, x: number, side: number) => {
    const i = Math.max(0, Math.min(line.length - 2, Math.floor(x))), t = Math.max(0, Math.min(1, x - i));
    const [a, b] = [line[i], line[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L;
    const g = (k: number) => Math.max(...lanes[Math.max(0, Math.min(lanes.length - 1, k))]);
    return { e: a[0] + (b[0] - a[0]) * t + dy * side, n: a[1] + (b[1] - a[1]) * t - dx * side, g: g(Math.floor(i / 2)) * (1 - t) + g(Math.ceil((i + 1) / 2)) * t, a: Math.atan2(dy, dx) };
  };
  const q = new Cesium.Quaternion(), hpr = new Cesium.HeadingPitchRoll(), one = new Cesium.Cartesian3(1, 1, 1);
  const moveWrecks = (p: number, t: number) => {
    const surge = surgeKm(p);
    wrecks.forEach((w, i) => {
      const node = wreckModel.getNode(w.part.name);
      if (!node) return;
      let e: number, n: number, z: number, a: number, show: boolean, tilt = 0.12 * Math.sin(t * 1.7 + i);
      if (w.chute) {
        // Rocks: down the chute just behind the wave's crest, then into the flood.
        const line = chuteLines[w.chute], lanes = COURSE_M[w.chute];
        const top = line[0][1], foot = line[line.length - 1][1];
        const x = ((top - (frontKm(p) + 0.4 + w.lag * 3.5)) / (top - foot)) * (line.length - 1);
        const at = onCourse(line, lanes, x, w.side * 0.2);
        ({ e, n } = at);
        z = at.g + chuteM(p) * 0.7;
        a = at.a + w.spin + t * (1 + w.lag);
        tilt = t * 2 + w.spin;
        show = p > 2 && x > 0 && x < line.length - 1;
      } else {
        const loose = smoothstep(3.3, 3.9, p);
        const swirl = w.a + (t * 0.05 + p * 0.5) * loose;
        e = Math.sin(swirl) * w.r;
        n = Math.cos(swirl) * w.r;
        z = WATER + basinM(p) + 6;
        a = w.spin + swirl;
        show = p > 3.2 && frontKm(p) < n + 0.5 && z > WATER + 90;
        // Out through the south-west gate and away with the surge, each at its
        // own pace. The slow ones are left along the banks, the trail of stage 6.
        const s = CITY_KM + (surge - CITY_KM) * w.lag * w.lag * 0.45;
        const off = smoothstep(4 + 0.25 * w.lag, 4.25 + 0.25 * w.lag, p);
        if (off > 0) {
          let k = outKm.findIndex((x) => x >= s);
          if (k < 1) k = 1;
          const at = onCourse(outLine, OUTFLOW_M, k - 1 + (s - outKm[k - 1]) / (outKm[k] - outKm[k - 1]), w.side * waterwayWidth(s) * 0.45);
          e += (at.e - e) * off;
          n += (at.n - n) * off;
          z = z * (1 - off) + (at.g + surgeM(p) * 0.75 + 12) * off;
          a = a * (1 - off) + (at.a + w.side) * off;
          show = p > 3.2;
        }
        tilt *= 1 - smoothstep(4.9, 5.4, p);
      }
      if (node.show !== show) node.show = show;
      if (!show) return;
      hpr.heading = -a; hpr.pitch = tilt; hpr.roll = tilt * 0.7;
      node.matrix = Cesium.Matrix4.fromTranslationQuaternionRotationScale(
        new Cesium.Cartesian3(e * 1000, n * 1000, z - WATER - curveDrop(e * e + n * n)), Cesium.Quaternion.fromHeadingPitchRoll(hpr, q), one);
    });
  };

  let shown = { p: 0, t: 0 };
  const update = (p: number, t: number) => {
    if (viewer.isDestroyed()) return;
    shown = { p, t };
    const front = frontKm(p), mud = mudAt(p);
    const set = (s: Cesium.CustomShader, v: Record<string, number>) => { for (const [k, x] of Object.entries(v)) s.setUniform(k, x); };
    set(flood, { u_t: t, u_front: front, u_crest: crestM(p), u_sheet: sheetM(p), u_basin: basinM(p), u_lake: lakeFill(p), u_mud: mud, u_shoal: smoothstep(4.7, 5.4, p) });
    set(torrents, { u_t: t, u_front: front, u_chute: chuteM(p), u_surge: surgeM(p), u_run: surgeKm(p), u_first: smoothstep(BREACH_P, 1.9, p) * (1 - smoothstep(3.9, 4.1, p)), u_mud: mud });
    torrentModel.show = p > BREACH_P && p < 5.75;
    wreckModel.show = p > 2;
    if (wreckModel.show && wreckModel.ready) moveWrecks(p, t);
    setCityDeluge(citySinkM(p), smoothstep(3.05, 3.4, p), front);
    setAtlantisWaters(smoothstep(4.1, 5.2, p), p > 4.8);
    mudAlpha = smoothstep(4.4, 5.3, p);
    bedAlpha = smoothstep(4.1, 4.8, p);
    for (const d of mudDiscs) d.show = mudAlpha > 0;
    bed.show = bedAlpha > 0;
    scene.requestRender();
  };
  // Nodes cannot be moved until the model has its buffers.
  for (const m of models) m.readyEvent.addEventListener(() => update(shown.p, shown.t));

  return {
    update,
    view: (stage) => {
      if (viewer.isDestroyed()) return;
      const v = viewFor(stage, scene.canvas.clientWidth / Math.max(1, scene.canvas.clientHeight));
      viewer.camera.cancelFlight();
      viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(...toLonLat([v.e, v.n]), v.h),
        orientation: { heading: Cesium.Math.toRadians(v.heading), pitch: Cesium.Math.toRadians(v.pitch), roll: 0 },
        duration: flightSeconds(3),
      });
      scene.requestRender();
    },
    dispose: () => {
      setCityDeluge(0, 0, 99);
      setAtlantisWaters(0, false);
      if (viewer.isDestroyed()) return;
      models.forEach((m) => scene.primitives.remove(m));
      [...mudDiscs, bed].forEach((e) => viewer.entities.remove(e));
      scene.requestRender();
    },
  };
}
