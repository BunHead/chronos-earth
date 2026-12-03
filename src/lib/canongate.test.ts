import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { monumentModelForName } from './panel';
import { phasesFor, phaseIndexAt } from './monumentPhases';
import { STAGE_TABLE, stageFor } from './stageTable';
import { fitFor } from './monumentFit';
import { buildCanongate } from '../components/canongate';
// @ts-expect-error — plain .mjs script, no types
import { monumentModelForName as auditModelForName, VALID_MODELS } from '../../scripts/monument-archetype.mjs';

// The lower Royal Mile got its own model (Dec 2026): the Canongate from the
// Netherbow to the Palace of Holyroodhouse and Holyrood Abbey, through time.
const FRACS = [0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 1];
const U = 0.1;
const build = (f: number) => {
  const g = new THREE.Group();
  buildCanongate(g, f, () => new THREE.MeshStandardMaterial());
  g.updateMatrixWorld(true);
  let meshes = 0;
  let tris = 0;
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    meshes++;
    const geo = o.geometry as THREE.BufferGeometry;
    tris += (geo.getIndex()?.count ?? geo.getAttribute('position').count) / 3;
  });
  return { g, meshes, tris, box: new THREE.Box3().setFromObject(g) };
};
/** The highest point inside a plan rectangle (metres from the pin, x east, z south). */
const topIn = (g: THREE.Group, x0: number, x1: number, z0: number, z1: number) => {
  let top = -Infinity;
  const v = new THREE.Vector3();
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o.userData.viewerOnly) return;
    const p = (o.geometry as THREE.BufferGeometry).getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).divideScalar(U);
      if (v.x >= x0 && v.x <= x1 && v.z >= z0 && v.z <= z1 && v.y > top) top = v.y;
    }
  });
  return top;
};
const stages = new Map(FRACS.map((f) => [f, build(f)]));
const G = (f: number) => stages.get(f)!.g;

describe('Canongate', () => {
  it('gets its own model, in the app and the audit (the two keyword cascades agree)', () => {
    expect(monumentModelForName('Canongate')).toBe('canongate');
    expect(monumentModelForName('The Canongate')).toBe('canongate');
    expect(VALID_MODELS).toContain('canongate');
    expect(auditModelForName('Canongate')).toBe('canongate');
    // Only the street: the places on it, and the upper Royal Mile, keep their own rules.
    expect(monumentModelForName('Canongate Tolbooth')).not.toBe('canongate');
    expect(monumentModelForName('Royal Mile')).toBe('royal-mile');
  });

  it('keeps one footprint through every stage, so the true-metre scale never shifts', () => {
    for (const f of FRACS) {
      const { box } = stages.get(f)!;
      expect(box.max.x - box.min.x).toBeCloseTo(83, 3); // 830 m west to east, with its ground
    }
    expect(fitFor('Canongate', 'canongate')).toEqual({ widthM: 830, facingDeg: 0 });
  });

  it('falls from the Netherbow to Holyrood, as the real street does', () => {
    const west = topIn(G(1), -380, -368, 126, 140), east = topIn(G(1), 222, 232, -120, -112);
    expect(west - east).toBeGreaterThan(18);
  });

  it('the abbey’s crossing tower stands until the choir and transepts are pulled down (1570)', () => {
    const crossing = (f: number) => topIn(G(f), 384, 390, -164, -155);
    expect(crossing(0.25)).toBeGreaterThan(40);
    expect(crossing(0.4)).toBeLessThan(crossing(0.25) - 15);
  });

  it('the abbey nave is roofed until 1768, then a roofless ruin', () => {
    // North of the palace: the nave's ridge, then only the broken walls and the 1570 gable.
    const nave = (f: number) => topIn(G(f), 350, 395, -175, -150);
    expect(nave(0.55)).toBeGreaterThan(nave(0.7) + 6);
    expect(nave(0.7)).toBeGreaterThan(0); // the ruin is still there
  });

  it('the south-west tower comes with Bruce’s rebuilding (1671-79)', () => {
    const sw = (f: number) => topIn(G(f), 326, 343, -84, -66);
    expect(sw(0.55)).toBeGreaterThan(sw(0.4) + 8);
  });

  it('the Tolbooth spire rises over the street from 1591', () => {
    const tb = (f: number) => topIn(G(f), -162, -150, 30, 46);
    expect(tb(0.4)).toBeGreaterThan(tb(0.25) + 6);
  });

  it('the Victorian brewery chimney stands in 1880 and is gone today', () => {
    const ch = (f: number) => topIn(G(f), 185, 191, 27, 33);
    expect(ch(0.85)).toBeGreaterThan(30);
    expect(ch(0.85)).toBeGreaterThan(ch(1) + 10);
  });

  it('stays light: a few dozen meshes per stage', () => {
    for (const f of FRACS) {
      const { meshes, tris } = stages.get(f)!;
      expect(meshes).toBeLessThan(40);
      expect(tris).toBeLessThan(120_000);
    }
  });

  it('the phase bar and the globe stages tell the same dates', () => {
    const phases = phasesFor('Canongate')!;
    expect(phases.map((p) => p.fromYear)).toEqual(STAGE_TABLE.canongate.map((s) => s.from));
    expect(phases.every((p) => p.model === 'canongate')).toBe(true);
    expect(phases[phaseIndexAt(phases, 1767)].label).toBe('Bruce’s palace'); // the abbey still roofed
    expect(phases[phaseIndexAt(phases, 2026)].label).toBe('Today');
    expect(stageFor('canongate', 1128, 1200).suffix).toBe('-b10');
    expect(stageFor('canongate', 1128, 2026).suffix).toBe('');
    // Royal Mile phases do not leak onto the Canongate (or the other way).
    expect(phasesFor('Royal Mile')!.every((p) => p.model === 'royal-mile')).toBe(true);
  });
});
