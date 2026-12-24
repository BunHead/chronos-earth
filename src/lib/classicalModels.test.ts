import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ARTEMIS, FRONT_Z, artemisColumns, buildArtemisTemple } from '../components/artemisTemple';
import { DORIC, buildDoricTemple, doricAxes } from '../components/doricTemple';
import { buildPalladianMansion } from '../components/palladianMansion';
import { archetypeNote, isRemadeArchetype } from './archetypeNote';
import { BAKE_SINK, buildSiteFromPlan } from './siteBake';
import { TOWER_OF_LONDON_KEY, centre, inside, siteCompletionFor } from './siteCompletion';
import { offsetM, parseSitePlan } from './sitePlan';

const built = (f: (g: THREE.Group) => void) => {
  const g = new THREE.Group();
  f(g);
  g.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(g);
  return { g, box, size: box.getSize(new THREE.Vector3()) };
};
const positions = (g: THREE.Group) => {
  const out: number[] = [];
  g.traverse((o) => { if (o instanceof THREE.Mesh) out.push(...o.geometry.getAttribute('position').array.slice(0, 3000)); });
  return out;
};

describe('the classical remodels keep their place on the globe', () => {
  const MODELS: Array<[string, number, (g: THREE.Group, f: number, r: boolean) => void]> = [
    ['greek-temple', 11.4, buildDoricTemple], ['artemis-temple', 16, buildArtemisTemple], ['mansion', 20, buildPalladianMansion],
  ];
  for (const [name, footprint, build] of MODELS) for (const ruined of [false, true]) {
    it(`${name}${ruined ? ' (ruin)' : ''}: same footprint, on the ground, few pieces, the same every time`, () => {
      const a = built((g) => build(g, footprint, ruined));
      expect(Math.max(a.size.x, a.size.z)).toBeCloseTo(footprint, 3);
      expect(a.box.min.y).toBeCloseTo(0, 5);
      let pieces = 0;
      a.g.traverse((o) => { if (o instanceof THREE.Mesh) pieces++; });
      expect(pieces).toBeLessThanOrEqual(3);
      expect(positions(built((g) => build(g, footprint, ruined)).g)).toEqual(positions(a.g));
    });
  }
  it('each has a text note, and none takes on the remade models’ grounding', () => {
    for (const [model] of MODELS) {
      expect(archetypeNote({ model, title: 'x' }), model).toBeTruthy();
      expect(isRemadeArchetype({ model, title: 'x' }), model).toBe(false);
    }
  });
});

describe('column plans', () => {
  it('Doric: even bays with the corners drawn in, inside the stylobate', () => {
    for (const [n, len] of [[DORIC.flank, DORIC.stylobate[0]], [DORIC.front, DORIC.stylobate[1]]]) {
      const a = doricAxes(n, len);
      expect(a).toHaveLength(n);
      const gaps = a.slice(1).map((v, i) => v - a[i]);
      for (const g of gaps.slice(1, -1)) expect(g).toBeCloseTo(DORIC.bay, 6);
      for (const g of [gaps[0], gaps[gaps.length - 1]]) { expect(g).toBeGreaterThan(3.5); expect(g).toBeLessThan(3.9); }
    }
  });
  it('Artemis: a double ring, widest at the middle of the front, no two columns touching', () => {
    const c = artemisColumns();
    expect(FRONT_Z[0] * 2).toBeGreaterThan(FRONT_Z[1] - FRONT_Z[0]);
    expect(FRONT_Z[1] - FRONT_Z[0]).toBeGreaterThan(FRONT_Z[3] - FRONT_Z[2]);
    const x0 = Math.min(...c.map((p) => p.x)), x1 = Math.max(...c.map((p) => p.x));
    expect(c.filter((p) => p.x === x0)).toHaveLength(ARTEMIS.front);
    expect(c.filter((p) => Math.abs(p.x - x1) < 1e-6)).toHaveLength(ARTEMIS.rear);
    for (let i = 0; i < c.length; i++) for (let j = 0; j < i; j++) expect(Math.hypot(c[i].x - c[j].x, c[i].z - c[j].z)).toBeGreaterThan(2.5);
  });
});

describe('the Tower of London curtain, completed', () => {
  const plan = parseSitePlan(JSON.parse(readFileSync('public/data/model-review.json', 'utf8'))[TOWER_OF_LONDON_KEY].siteplan)!;
  const c = siteCompletionFor(TOWER_OF_LONDON_KEY, plan)!;
  const tower = (n: string) => c.towers.find((t) => t.name === n)!;

  it('leaves other sites alone', () => expect(siteCompletionFor('siteplan:elsewhere@1,2', plan)).toBeNull());

  it('closes the ring: every wall end lands in a tower or on another wall’s end', () => {
    const o: [number, number] = [plan.origin.lat, plan.origin.lon];
    const runs = [
      ...plan.parts.filter((p) => p.type === 'wall').map((p) => p.verts!.map((v) => { const m = offsetM(o, v); return { x: m.eastM, z: -m.northM }; })),
      ...c.returns.map((r) => r.pts),
    ];
    const ends = runs.flatMap((r, k) => [r[0], r[r.length - 1]].map((p) => ({ p, k })));
    for (const e of ends) {
      const near = ends.some((f) => f.k !== e.k && Math.hypot(f.p.x - e.p.x, f.p.z - e.p.z) < 0.5);
      // Half a wall's thickness of slack: its corner post fills that.
      const held = c.towers.some((t) => inside(t.ring, e.p) || t.ring.some((q) => Math.hypot(q.x - e.p.x, q.z - e.p.z) < 3));
      expect(near || held, JSON.stringify(e.p)).toBe(true);
    }
  });

  it('stands a mapped tower for each of the six traced drums, and opens one gate', () => {
    expect(c.replaces).toEqual([1, 2, 4, 7, 9, 13]);
    expect(c.gateways).toHaveLength(1);
    const b = centre(tower('Bloody Tower').ring);
    expect(Math.hypot(c.gateways[0].x - b.x, c.gateways[0].z - b.z)).toBeLessThan(9);
  });

  it('is one piece, buried as before, and takes over the same traced walls', () => {
    const { group, partIndices } = buildSiteFromPlan(plan, () => new THREE.MeshBasicMaterial(), c);
    expect(partIndices).toEqual([5, 8, 10, 11, 12]);
    expect(group.children).toHaveLength(1);
    const box = new THREE.Box3().setFromObject(group);
    expect(box.min.y).toBeCloseTo(-BAKE_SINK, 4);
    expect(box.max.y).toBeCloseTo(Math.max(...c.towers.map((t) => t.heightM)), 1);
  });
  it('the shipped manifest matches what the bake says it replaces', () => {
    const m = JSON.parse(readFileSync('public/models/manifest.json', 'utf8'))['site-tower-of-london_51.508_-0.076'];
    expect(m.replaces).toEqual(c.replaces);
  });
});
