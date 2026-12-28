import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { existsSync, readFileSync } from 'node:fs';
import { buildOperaHouse, HalfShell } from '../components/operaHouse';
import { ARCH_U } from './archetypeDims';
import { fitFor } from './monumentFit';
import { monumentModelForName } from './panel';
import { operaHouseNote } from './operaHouseNote';
import { DECK_LOWER, HALLS, hallToSite, OPERA_EXTENT_M, SPHERE_R, TOP_M } from './operaHouseDims';
import { monumentModelForName as auditModelForName, VALID_MODELS } from '../../scripts/monument-archetype.mjs';

const ID = 'opera-house-site';
function build() {
  const g = new THREE.Group();
  buildOperaHouse(g);
  g.updateMatrixWorld(true);
  const meshes: THREE.Mesh[] = [];
  g.traverse((o) => { if (o instanceof THREE.Mesh) meshes.push(o); });
  const box = new THREE.Box3().setFromObject(g);
  return { meshes, box: new THREE.Box3(box.min.divideScalar(ARCH_U), box.max.divideScalar(ARCH_U)) };
}
const { meshes, box } = build();
const halves = HALLS.flatMap((h) => h.shells.map((d) => ({ h, d, hs: new HalfShell(d, h.deck + 1.1) })));

describe('the Sydney Opera House', () => {
  it('cuts every main shell from one 75.2 m sphere, bulging outward', () => {
    expect(halves).toHaveLength(10); // four, four and two
    for (const { h, d, hs } of halves) {
      for (const t of [0, 0.3, 0.7, 1]) for (const u of [0, 0.25, 0.5, 0.75, 1]) {
        expect(hs.at(t, u).distanceTo(hs.centre), h.name).toBeCloseTo(SPHERE_R, 4);
      }
      // The two halves meet on the ridge, which runs from the tip to the back.
      expect(hs.ridge(0).toArray()).toEqual([0, expect.closeTo(d.tipY, 4), expect.closeTo(d.tipS, 4)]);
      expect(hs.ridge(1).y).toBeCloseTo(d.backY, 4);
      // Convex: the middle of a rib stands outside the straight line to the ridge.
      const mid = hs.foot.clone().add(hs.ridge(0.5)).multiplyScalar(0.5);
      expect(hs.at(0.5, 0.5).x).toBeGreaterThan(mid.x);
      expect(hs.at(0.5, 0.5).y).toBeGreaterThan(mid.y);
    }
  });

  it('opens each group north to the harbour except its last shell, which opens south', () => {
    for (const h of HALLS) h.shells.forEach((d, i) => {
      const south = i === h.shells.length - 1;
      expect(d.tipS > d.backS, `${h.name} ${i}`).toBe(south);
      const [, zTip] = hallToSite(h, 0, d.tipS), [, zBack] = hallToSite(h, 0, d.backS);
      expect(zTip > zBack).toBe(south); // z = south
    });
  });

  it('sets the halls where they stand: Concert Hall west, theatre east, restaurant south-west', () => {
    const [ch, jst, br] = HALLS.map((h) => hallToSite(h, 0, h.shells[0].s));
    expect(ch[0]).toBeLessThan(jst[0]);
    expect(br[0]).toBeLessThan(ch[0]);
    expect(br[1]).toBeGreaterThan(ch[1]);
    expect(HALLS[0].shells[2].tipY).toBe(Math.max(...halves.map(({ d }) => d.tipY)));
  });

  it('stands in true metres on y = 0, with the published height and its mapped extent', () => {
    expect(box.min.y).toBeCloseTo(0, 4);
    expect(box.max.y).toBeGreaterThan(TOP_M - 0.5);
    expect(box.max.y).toBeLessThan(TOP_M + 0.5);
    expect(box.max.z - box.min.z).toBeCloseTo(OPERA_EXTENT_M, 0);
    expect(box.max.x - box.min.x).toBeLessThan(OPERA_EXTENT_M);
    expect(fitFor('Sydney Opera House', ID)).toMatchObject({ widthM: OPERA_EXTENT_M, facingDeg: 0 });
    expect(DECK_LOWER).toBeGreaterThan(0);
  });

  it('is three pieces, with sound numbers, light enough for the globe', () => {
    expect(meshes).toHaveLength(3);
    let tris = 0;
    for (const m of meshes) {
      for (const k of ['position', 'normal', 'color']) {
        const a = m.geometry.attributes[k].array;
        expect(a.every(Number.isFinite), `${m.name} ${k}`).toBe(true);
      }
      tris += m.geometry.attributes.position.count / 3;
    }
    expect(tris).toBeLessThan(80_000);
  });

  it('is the model the name leads to, is exported, and leaves no trim meant for the old model', () => {
    expect(monumentModelForName('Sydney Opera House')).toBe(ID);
    expect(auditModelForName('Sydney Opera House')).toBe(ID);
    expect(VALID_MODELS).toContain(ID);
    expect(existsSync(`public/models/${ID}.glb`)).toBe(true);
    const manifest = JSON.parse(readFileSync('public/models/manifest.json', 'utf8'));
    expect(manifest[ID].footprint).toBeCloseTo(OPERA_EXTENT_M * ARCH_U, 1);
    const review = JSON.parse(readFileSync('public/data/model-review.json', 'utf8'));
    expect(review[`place:${ID}@-33.857,151.215`]).toBeUndefined();
  });

  it('is described in words, with its credit', () => {
    const note = operaHouseNote({ model: ID })!;
    expect(note.text).toContain('75.2 m sphere');
    expect(note.text).toContain('judged');
    expect(note.credits[0].href).toBe('https://www.openstreetmap.org/copyright');
    expect(operaHouseNote({ model: 'castle' })).toBeNull();
  });
});
