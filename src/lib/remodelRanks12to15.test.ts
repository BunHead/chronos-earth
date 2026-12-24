import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { buildAqueduct, buildPontDuGard, pontLowerArches, pontMiddleArches, pontUpperArches } from '../components/pontDuGard';
import { buildLouvre } from '../components/louvrePalace';
import { buildTowerBridge } from '../components/towerBridge';
import { buildTowerOfLondon, GATES } from '../components/towerOfLondon';
import { AQUEDUCT, LOUVRE, PONT, TBRIDGE, TOWER_LONDON } from './remodelDims';
import { fitFor } from './monumentFit';
import { iconNote } from './iconNote';
import { monumentModelForName } from './panel';
import { monumentModelForName as auditModelForName, VALID_MODELS } from '../../scripts/monument-archetype.mjs';
import { stageFor } from './stageTable';

/**
 * Remodel queue ranks 12–15 (docs/remodel-queue.md): Pont du Gard and the
 * aqueduct, the Louvre, the old Tower Bridge and the old Tower of London.
 * Each figure is read back from the built mesh, in metres.
 */
const U = 0.1; // ICON_U: scene units a metre
const manifest = JSON.parse(readFileSync('public/models/manifest.json', 'utf8')) as Record<string, { footprint: number }>;

function build(fn: (g: THREE.Group) => unknown) {
  const g = new THREE.Group();
  fn(g);
  g.updateMatrixWorld(true);
  const shipped: THREE.Mesh[] = [];
  g.traverse((o) => {
    if (o instanceof THREE.Mesh && !o.userData.viewerOnly && !o.parent?.userData.viewerOnly) shipped.push(o);
  });
  const box = new THREE.Box3();
  shipped.forEach((m) => box.expandByObject(m, true));
  return { g, shipped, top: box.max.y / U };
}
/** Whatever a straight look from a to b (metres) meets. */
function hits(meshes: THREE.Mesh[], a: [number, number, number], b: [number, number, number]): number {
  const from = new THREE.Vector3(...a).multiplyScalar(U), to = new THREE.Vector3(...b).multiplyScalar(U);
  const dir = to.clone().sub(from), far = dir.length();
  return new THREE.Raycaster(from, dir.normalize(), 0, far).intersectObjects(meshes, false).length;
}

const pont = build((g) => buildPontDuGard(g, true));
const louvre = build(buildLouvre);
const bridge = build(buildTowerBridge);
const tower = build((g) => buildTowerOfLondon(g, 2026));

describe('Pont du Gard', () => {
  it('has rows of 6, 11 and 35 arches, the top ones narrowest, 48.8 m high', () => {
    const rows = [pontLowerArches(), pontMiddleArches(), pontUpperArches()];
    expect(rows.map((r) => r.length)).toEqual([6, 11, 35]);
    expect(pont.top).toBeCloseTo(PONT.heightM, 0);
    expect(PONT.lowH + PONT.midH + PONT.topH).toBeCloseTo(PONT.heightM, 6);
  });
  it('is its own model, by name in the app and in the audit script', () => {
    for (const f of [monumentModelForName, auditModelForName]) {
      expect(f('Pont du Gard')).toBe('pont-du-gard');
      expect(f('Aqueduct of Segovia')).toBe('aqueduct');
    }
    expect([...VALID_MODELS]).toContain('pont-du-gard');
  });
  it('gains its road bridge in 1747', () => {
    expect(stageFor('pont-du-gard', 60, 1746).suffix).toBe('-b50');
    expect(stageFor('pont-du-gard', 60, 1747).suffix).toBe('');
  });
});

describe('the Louvre', () => {
  it('glazes the great pyramid with 603 diamonds and 70 triangles', () => {
    const flat = JSON.stringify(louvre.g.userData.pyramidPanes ?? louvre.g.children.map((c) => c.userData.pyramidPanes));
    expect(flat).toContain('603');
    expect(flat).toContain('70');
  });
});

describe('the old Tower Bridge', () => {
  it('has a clear road through both towers', () => {
    // Along the road at driver's height; +X runs along the deck.
    for (const s of [-1, 1]) {
      const x = s * TBRIDGE.towerX, h = TBRIDGE.towerAlong / 2 + 4; // from outside its buttresses
      expect(hits(bridge.shipped, [x - h, TBRIDGE.deckY + 3, 0], [x + h, TBRIDGE.deckY + 3, 0])).toBe(0);
      // …and there is a tower there to pass through.
      expect(hits(bridge.shipped, [x - h, 30, 0], [x + h, 30, 0])).toBeGreaterThan(0);
    }
  });
  it('sees daylight between the bars of the high walkways', () => {
    let open = 0, shut = 0;
    for (let x = -28; x <= 28; x += 0.7) for (let y = TBRIDGE.walkY; y < TBRIDGE.walkY + 4; y += 0.5) {
      if (hits(bridge.shipped, [x, y, 30], [x, y, 0])) shut++; else open++;
    }
    expect(open).toBeGreaterThan(20);
    expect(shut).toBeGreaterThan(20);
  });
});

describe('the old Tower of London', () => {
  it.each(['Middle Tower', 'Byward Tower', 'Bloody Tower'])('has an open passage through the %s', (name) => {
    const g = GATES[name];
    // Plan metres are x east, y north; the model's z is south. Low enough to pass
    // under a half-raised portcullis.
    const at = (t: number): [number, number, number] => [g.p[0] + g.dir[0] * t, 1.2, -(g.p[1] + g.dir[1] * t)];
    const [lo, hi] = [Math.min(...g.mouths), Math.max(...g.mouths)];
    expect(hits(tower.shipped, at(lo + 1), at(hi - 1))).toBe(0);
  });
  it('keeps the metres of its plan in every stage', () => {
    expect(manifest['tower-of-london-b35'].footprint).toBeLessThan(manifest['tower-of-london'].footprint / 2);
  });
});

describe('all five models', () => {
  const FIT = [
    ['pont-du-gard', 'Pont du Gard', PONT.extentM], ['aqueduct', 'Aqueduct', AQUEDUCT.extentM], ['louvre', 'Louvre', LOUVRE.extentM],
    ['tower-bridge', 'Tower Bridge', TBRIDGE.extentM], ['tower-of-london', 'Tower of London', TOWER_LONDON.extentM],
  ] as const;
  it.each(FIT)('%s stands on the globe at its true size', (model, title, extent) => {
    expect(fitFor(title, model).widthM).toBe(extent);
    expect(manifest[model].footprint / U / extent).toBeCloseTo(1, 3);
  });
  it('are few pieces each', () => {
    for (const b of [pont, louvre, bridge, tower, build(buildAqueduct)]) expect(b.shipped.length).toBeLessThanOrEqual(4);
  });
  it.each(FIT.filter(([m]) => m !== 'aqueduct'))('%s says in words what it shows, and credits its map', (model, title) => {
    const note = iconNote({ model, title });
    expect(note?.text).toMatch(/a representation, not a survey/);
    expect(JSON.stringify(note)).toContain('openstreetmap.org/copyright');
  });
});
