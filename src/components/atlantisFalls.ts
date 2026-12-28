/**
 * atlantisFalls.ts — the waterfalls of "Plato's Atlantis, imagined": white
 * water tumbling down the real escarpment where each northern river leaves the
 * plateau, and the braided chutes between the westernmost and the central one.
 * IMAGINED: these valleys are dry today.
 *
 * Same frame as the city (components/atlantisCity.ts): 1 unit = 25 m, local +Z
 * at CANAL_BEARING, y = 0 at WATER_M. Kept out of rings.glb so the city keeps its
 * own footprint; the globe stands both on the same spot. The places and
 * heights are the traced terrain (lib/atlantisTerrain.ts).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CANAL_BEARING } from '../lib/atlantisVision';
import { CHUTE_FALLS } from '../lib/atlantisChutes';
import { FALLS } from '../lib/atlantisTerrain';
import { UNIT_M, WATER_M } from './atlantisCity';

const B = (CANAL_BEARING * Math.PI) / 180;
/** Km east/north and metres above the sea → the model's units, less the
 * Earth's curve (25 m at 18 km). */
export function toModel(e: number, n: number, m: number): THREE.Vector3 {
  const k = 1000 / UNIT_M;
  // +Z points along B; +X a quarter turn anticlockwise of it.
  const z = (e * Math.sin(B) + n * Math.cos(B)) * k;
  const x = (e * Math.sin(B - Math.PI / 2) + n * Math.cos(B - Math.PI / 2)) * k;
  const drop = ((e * e + n * n) * 1000) / (2 * 6371);
  return new THREE.Vector3(x, (m - WATER_M - drop) / UNIT_M, z);
}

type Key = 'pool' | 'foam' | 'streak' | 'rock' | 'mist';

/** A speck this far below the water, at the centre under the city: the lowest
 * point of the model, so the globe can seat it exactly (Placement.sinkM). */
export const FALLS_FOOT = 3;

export function buildAtlantisFalls(group: THREE.Group): string {
  const parts: Record<Key, THREE.BufferGeometry[]> = { pool: [], foam: [], streak: [], rock: [], mist: [] };
  let seed = 7;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const push = (k: Key, g: THREE.BufferGeometry) => {
    const n = g.index ? g.toNonIndexed() : g;
    n.deleteAttribute('uv');
    n.computeVertexNormals();
    parts[k].push(n);
  };
  const quad = (k: Key, a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([a, b, c, b, d, c].flatMap((v) => [v.x, v.y, v.z]), 3));
    push(k, g);
  };
  const blob = (k: Key, at: THREE.Vector3, r: number, flat = 1) => {
    const g = new THREE.IcosahedronGeometry(r, k === 'mist' ? 1 : 0);
    g.scale(1, flat, 1);
    g.rotateY(rand() * 6);
    g.translate(at.x, at.y, at.z);
    push(k, g);
  };
  quad('rock', ...([[0, 0], [0.1, 0], [0, 0.1], [0.1, 0.1]] as const).map(([x, z]) => new THREE.Vector3(x, -FALLS_FOOT, z)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3]);
  // The rivers' own falls, then the slimmer braided chutes between them.
  for (const { river, steps } of [...FALLS, ...CHUTE_FALLS]) {
    const slim = river.startsWith('chute') ? 0.72 : 1;
    const pts = steps.map(([e, n, m]) => toModel(e, n, m + 6));
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1];
      const along = new THREE.Vector3(b.x - a.x, 0, b.z - a.z);
      const len = along.length();
      along.normalize();
      const side = new THREE.Vector3(-along.z, 0, along.x);
      const half = (5 + i * 1.1) * slim;
      const at = (t: number, s: number, y: number) => new THREE.Vector3(a.x, y, a.z).addScaledVector(along, len * t).addScaledVector(side, s);
      // A short pool, the white race to the lip, the plunge, and the boil below.
      const lip = a.y + 0.5; // the race stands up over the lip, so the drop shows
      const w1 = half * (0.86 + rand() * 0.2), w2 = half * (1.05 + rand() * 0.2);
      quad('pool', at(0, -half, a.y), at(0, half, a.y), at(0.2, -half, a.y), at(0.2, half, a.y));
      quad('foam', at(0.14, -half * 0.8, a.y + 0.06), at(0.18, half * 0.9, a.y + 0.06), at(0.56, -w1, lip), at(0.56, w1, lip));
      quad('foam', at(0.56, -w1, lip), at(0.56, w1, lip), at(0.68, -w2, b.y), at(0.68, w2, b.y));
      quad('foam', at(0.68, -w2, b.y + 0.05), at(0.68, w2, b.y + 0.05), at(1.02, -half * 0.9, b.y + 0.05), at(0.98, half * 1.1, b.y + 0.05));
      for (let k = 0; k < 7; k++) {
        const s = (-0.86 + k * 0.28 + (rand() - 0.5) * 0.16) * half, w = 0.18 + rand() * 0.32, t0 = 0.2 + rand() * 0.25;
        quad('streak', at(t0, s * 0.85 - w * 0.3, a.y + 0.1 + (lip - a.y) * (t0 - 0.14) / 0.42), at(t0, s * 0.85 + w * 0.3, a.y + 0.1 + (lip - a.y) * (t0 - 0.14) / 0.42), at(0.565, s * 0.9 - w, lip + 0.1), at(0.565, s * 0.9 + w, lip + 0.1));
        quad('streak', at(0.565, s * 0.9 - w, lip + 0.1), at(0.565, s * 0.9 + w, lip + 0.1), at(0.69, s * 1.1 - w * 1.4, b.y + 0.08), at(0.69, s * 1.1 + w * 1.4, b.y + 0.08));
      }
      for (let k = 0; k < 7; k++) blob('foam', at(0.7 + rand() * 0.1, (rand() * 2 - 1) * w2, b.y), 0.5 + rand() * 0.8, 0.6);
      for (let k = 0; k < 3; k++) blob('mist', at(0.7, (k - 1) * half * 0.6, b.y + 1.2), 2.6 + rand() * 2, 0.7);
      // Dark shoulders of rock the water has cut down through.
      for (const s of [-1, 1]) for (let k = 0; k < 5; k++) blob('rock', at(0.1 + k * 0.2 + rand() * 0.1, s * (half + 2 + rand() * 1.6), a.y - k * 0.22 * (a.y - b.y)), 1.1 + rand() * 1.5, 0.7);
    }
  }
  const mat = (color: string, o: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, side: THREE.DoubleSide, ...o });
  const mats: Record<Key, THREE.Material> = {
    pool: mat('#3f93a8', { roughness: 0.2, emissive: '#06303a' }),
    foam: mat('#f4fbfc', { emissive: '#5d6b70' }),
    streak: mat('#a9d6e0', { emissive: '#1c3a42' }),
    rock: mat('#6f5a48', { roughness: 1 }),
    mist: mat('#ffffff', { transparent: true, opacity: 0.28, depthWrite: false, emissive: '#7d888c' }),
  };
  for (const [k, list] of Object.entries(parts) as Array<[Key, THREE.BufferGeometry[]]>) {
    const mesh = new THREE.Mesh(mergeGeometries(list, false)!, mats[k]);
    mesh.name = `falls-${k}`;
    group.add(mesh);
  }
  return '#8a7a64';
}
