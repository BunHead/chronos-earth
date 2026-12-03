import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { monumentModelForName } from './panel';
import { phasesFor, phaseIndexAt } from './monumentPhases';
import { STAGE_TABLE, stageFor } from './stageTable';
import { fitFor } from './monumentFit';
import { buildRoyalMile } from '../components/royalMile';
// @ts-expect-error — plain .mjs script, no types
import { monumentModelForName as auditModelForName, VALID_MODELS } from '../../scripts/monument-archetype.mjs';

// The Royal Mile got its own model (Dec 2026): Castlehill, the Lawnmarket and
// the High Street from the Castle Esplanade to the Netherbow, through time.
const FRACS = [0.1, 0.25, 0.45, 0.65, 0.85, 1];
const U = 0.1; // the model's metres → units
const build = (f: number) => {
  const g = new THREE.Group();
  buildRoyalMile(g, f, () => new THREE.MeshStandardMaterial());
  g.updateMatrixWorld(true);
  let meshes = 0;
  let tris = 0;
  const solid = new THREE.Box3(); // without the viewer-only ridge
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    meshes++;
    const geo = o.geometry as THREE.BufferGeometry;
    tris += (geo.getIndex()?.count ?? geo.getAttribute('position').count) / 3;
    if (!o.userData.viewerOnly) solid.expandByObject(o);
  });
  return { g, meshes, tris, solid, box: new THREE.Box3().setFromObject(g) };
};
/** The highest point of the model inside a plan rectangle (metres from the pin, x east, z south). */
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

describe('Royal Mile', () => {
  it('gets its own model, in the app and the audit (the two keyword cascades agree)', () => {
    expect(monumentModelForName('Royal Mile')).toBe('royal-mile');
    expect(VALID_MODELS).toContain('royal-mile');
    expect(auditModelForName('Royal Mile')).toBe('royal-mile');
    // Only the street itself: the castle and the places on it keep their own rules.
    expect(monumentModelForName('Edinburgh Castle')).toBe('edinburgh-castle');
    expect(monumentModelForName('Royal Mile Whiskies')).not.toBe('royal-mile');
  });

  it('keeps one footprint through every stage, so the true-metre scale never shifts', () => {
    for (const f of FRACS) {
      const { box } = build(f);
      expect(box.max.x - box.min.x).toBeCloseTo(83.5, 3); // 835 m west to east, with the ridge
    }
    expect(fitFor('Royal Mile', 'royal-mile')).toEqual({ widthM: 835, facingDeg: 0 });
  });

  it('falls from the castle to the Netherbow, as the real street does', () => {
    const { g } = build(1);
    // The street's setts: high at the Esplanade end, about 40 m lower at the east end.
    const west = topIn(g, -340, -330, 55, 70), east = topIn(g, 425, 440, -125, -110);
    expect(west - east).toBeGreaterThan(30);
  });

  it('St Giles’ crown steeple rises over the street from 1513, and stands on the Wikidata spot', () => {
    // 55.94944, -3.19083 is 10 m east and 6 m south of the pin.
    const early = topIn(build(0.1).g, 5, 30, -5, 15);
    const crown = topIn(build(0.25).g, 5, 30, -5, 15);
    expect(crown - early).toBeGreaterThan(20);
  });

  it('the Netherbow Port stands only from 1513 to its taking down in 1764', () => {
    const gate = (f: number) => topIn(build(f).g, 418, 432, -130, -105);
    expect(gate(0.45)).toBeGreaterThan(gate(0.65) + 15); // the 1606 gate and spire
    expect(gate(0.25)).toBeGreaterThan(gate(0.1));
  });

  it('the Tolbooth and the Luckenbooths stand in the street until 1817, then it is clear', () => {
    // The Luckenbooths along St Giles' north side; the Tolbooth at its north-west corner.
    const lucken = (f: number) => topIn(build(f).g, -15, 35, -24, -16);
    const tolbooth = (f: number) => topIn(build(f).g, -46, -32, -10, -5);
    expect(lucken(0.65)).toBeGreaterThan(lucken(0.85) + 10);
    expect(tolbooth(0.65)).toBeGreaterThan(tolbooth(0.85) + 10);
    expect(lucken(0.1)).toBe(-Infinity); // not yet built in David I's burgh
  });

  it('grows from low houses to tall lands', () => {
    const tall = (f: number) => topIn(build(f).g, -200, -120, -10, 60) - 41; // over the Lawnmarket's street level
    expect(tall(0.1)).toBeLessThan(12);
    expect(tall(0.65)).toBeGreaterThan(25);
  });

  it('stays light: a few dozen meshes per stage', () => {
    for (const f of FRACS) {
      const { meshes, tris } = build(f);
      expect(meshes).toBeLessThan(40);
      expect(tris).toBeLessThan(120_000);
    }
  });

  it('the phase bar and the globe stages tell the same dates', () => {
    const phases = phasesFor('Royal Mile')!;
    expect(phases.map((p) => p.fromYear)).toEqual(STAGE_TABLE['royal-mile'].map((s) => s.from));
    expect(phases.every((p) => p.model === 'royal-mile')).toBe(true);
    expect(phases[phaseIndexAt(phases, 1763)].label).toBe('Tall stone lands'); // the Netherbow still stands
    expect(phases[phaseIndexAt(phases, 1765)].label).toBe('The highest town');
    expect(phases[phaseIndexAt(phases, 2026)].label).toBe('Today');
    expect(stageFor('royal-mile', 1130, 1200).suffix).toBe('-b10');
    expect(stageFor('royal-mile', 1130, 1900).suffix).toBe('');
  });
});
