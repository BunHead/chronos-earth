import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  buildGreatWallDraped, buildGreatWallSection, GW_GLOBE_MODELS, GW_SECTION_MODELS, gwDrapePoints, gwKindForSuffix,
  gwSite, SPECS, type GwKey,
} from '../components/greatWallSections';
import { GW_SECTIONS } from '../data/greatWallSections';
import { GW_DRAPED_MODELS, frameToDegrees } from './gwDrape';
import { STAGE_TABLE } from './stageTable';

// THE DRAPE (lib/gwDrape.ts): on the globe each Great Wall section is rebuilt on
// heights sampled from the globe's own terrain, instead of one rigid model sunk
// at its pin. These tests feed small fake height lists — no network.

const globeSrc = readFileSync(join(__dirname, 'globeModels.ts'), 'utf8');

/** Every solid (non-viewer-only) vertex, in build order. */
function verts(g: THREE.Group): number[] {
  const out: number[] = [];
  g.updateMatrixWorld(true);
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o.userData.viewerOnly) return;
    const p = (o.geometry as THREE.BufferGeometry).getAttribute('position');
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      out.push(v.x, v.y, v.z);
    }
  });
  return out;
}

/** The globe's ground at each drape point, as a function of the baked ground there. */
const fakeHeights = (key: GwKey, f: (x: number, z: number, baked: number) => number): number[] => {
  const s = gwSite(key);
  return gwDrapePoints(key).map(([x, z]) => f(x, z, s.crest(x, z)));
};

describe('Great Wall drape on the globe', () => {
  it('drapes every section and Badaling, and the globe knows the same list', () => {
    expect([...GW_DRAPED_MODELS].sort()).toEqual(Object.keys(GW_GLOBE_MODELS).sort());
    for (const m of Object.keys(GW_SECTION_MODELS)) expect(GW_GLOBE_MODELS[m]).toBe(GW_SECTION_MODELS[m]);
    expect(GW_GLOBE_MODELS['great-wall']).toBe('badaling');
  });

  it('Badaling has a real survey to drape (not the made-up ridge)', () => {
    const d = GW_SECTIONS.badaling;
    expect(d).toBeTruthy();
    const metres = d.lines.reduce((s, l) => s + l.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - l[i][0], p[1] - l[i][1]), 0), 0);
    expect(metres).toBeGreaterThan(2000);
    // The surveyed line climbs real relief (the old representative ridge was 55 m).
    const g = d.lines.flat().map((p) => p[2]);
    expect(Math.max(...g) - Math.min(...g)).toBeGreaterThan(100);
    // Its stages are the ones lib/stageTable.ts dates for 'great-wall'.
    for (const { suffix } of STAGE_TABLE['great-wall']) {
      expect(['', '-ruin', ...SPECS.badaling.stages.map(([s]) => s)]).toContain(suffix);
    }
    expect(gwKindForSuffix('badaling', '-b30')).toBe('earth');
    expect(gwKindForSuffix('badaling', '-ruin')).toBe('ruin');
    expect(gwKindForSuffix('badaling', '')).toBe('ming');
  });

  it('samples only the surveyed points — a few hundred per section, no invented grid', () => {
    for (const key of Object.values(GW_GLOBE_MODELS)) {
      const n = gwDrapePoints(key).length;
      const line = GW_SECTIONS[key].lines.reduce((s, l) => s + l.length, 0);
      expect(n, key).toBeGreaterThan(0);
      expect(n, key).toBeLessThanOrEqual(line + GW_SECTIONS[key].towers.length + 400);
      expect(n, key).toBeLessThan(1200);
    }
  });

  it('ground raised everywhere by the same amount: the draped wall is the baked wall, lifted', () => {
    for (const key of ['mutianyu', 'simatai', 'badaling'] as GwKey[]) {
      const baked = new THREE.Group();
      const model = Object.keys(GW_GLOBE_MODELS).find((m) => GW_GLOBE_MODELS[m] === key)!;
      if (key === 'badaling') {
        // Badaling is not a workshop section: build its baked form directly.
        buildGreatWallDraped(baked, key, 'ming', fakeHeights(key, (_x, _z, b) => b));
      } else {
        buildGreatWallSection(baked, model);
      }
      const base0 = key === 'badaling' ? buildGreatWallDraped(new THREE.Group(), key, 'ming', fakeHeights(key, (_x, _z, b) => b))!.refM : gwSite(key).base;
      const draped = new THREE.Group();
      const r = buildGreatWallDraped(draped, key, 'ming', fakeHeights(key, (_x, _z, b) => b + 37))!;
      const a = verts(baked), b = verts(draped);
      expect(b.length, key).toBe(a.length);
      for (let i = 0; i < a.length; i += 3) {
        expect(b[i]).toBeCloseTo(a[i], 3);
        expect(b[i + 1] + r.refM).toBeCloseTo(a[i + 1] + base0 + 37, 2);
      }
    }
  });

  it('a tilted globe ground: each vertex rides the sampled ground near it (sampled + its height above ground)', () => {
    const key: GwKey = 'jinshanling';
    const tilt = (x: number) => 0.12 * x; // 240 m across the section, unlike the baked slope
    const baked = new THREE.Group();
    buildGreatWallSection(baked, 'great-wall-jinshanling');
    const draped = new THREE.Group();
    const r = buildGreatWallDraped(draped, key, 'ming', fakeHeights(key, (x, _z, b) => b + tilt(x)))!;
    const a = verts(baked), b = verts(draped), site = gwSite(key), base0 = site.base;
    // Faces can drop out or turn over when a slope changes, so vertices are
    // matched by where they stand (x, z), not by their order.
    const at = new Map<string, number[]>();
    for (let i = 0; i < a.length; i += 3) {
      const k = `${a[i].toFixed(1)},${a[i + 2].toFixed(1)}`;
      (at.get(k) ?? at.set(k, []).get(k)!).push(a[i + 1] + base0);
    }
    let onWall = 0;
    for (let i = 0; i < b.length; i += 3) {
      const x = b[i], z = b[i + 2], y = b[i + 1] + r.refM;
      const bakedYs = at.get(`${x.toFixed(1)},${z.toFixed(1)}`);
      expect(bakedYs, `vertex at ${x.toFixed(1)},${z.toFixed(1)} is the baked one's`).toBeTruthy();
      // What stands above the ground on the wall itself must ride the sampled
      // ground: its lift is the tilt there, to within 0.12 × the ~8 m spacing.
      // (A buried footing goes to the lowest ground round it, which a tilt can
      // change; a tower stands rigid on its one station.)
      if (!site.station(x, z, 6)) continue;
      const best = Math.min(...bakedYs!.map((yb) => Math.abs(y - tilt(x) - yb)));
      if (y - tilt(x) < site.crest(x, z) + 0.5) continue;
      expect(best, `vertex at ${x.toFixed(1)},${z.toFixed(1)}`).toBeLessThan(1.5);
      onWall++;
    }
    expect(onWall).toBeGreaterThan(1000);
  });

  it('refuses to drape on too few heights (the stock wall is never hung on guesses)', () => {
    const n = gwDrapePoints('mutianyu').length;
    expect(buildGreatWallDraped(new THREE.Group(), 'mutianyu', 'ming', new Array(n).fill(NaN))).toBeNull();
    expect(buildGreatWallDraped(new THREE.Group(), 'mutianyu', 'ming', [1, 2, 3])).toBeNull();
  });

  it('the frame: x east, z SOUTH', () => {
    const o = { lat: 40, lon: 116 };
    const p = frameToDegrees(o, 1000, 1000);
    expect(p.lat).toBeLessThan(40);
    expect(p.lon).toBeGreaterThan(116);
  });

  it('the globe stands the draped build, not a rigid model sunk at one pin', () => {
    // gate() hands every Great Wall model to the drape; seat() hangs it at an
    // absolute height; a terrain change forgets the samples and re-drapes.
    expect(globeSrc).toMatch(/isDrapedModel\(model\) && entity\.show && gateDraped\(entity, p, suffix\)/);
    expect(globeSrc).toMatch(/drapePlacement\(model\)/);
    expect(globeSrc).toMatch(/reseatAll[\s\S]{0,400}resetDrapes\(\)/);
    // Badaling's stock glb carries the made-up ridge: never shown on the globe,
    // even when the terrain cannot be sampled.
    expect(globeSrc).toMatch(/if \(p\.model === 'great-wall'\) entity\.show = false;/);
  });
});
