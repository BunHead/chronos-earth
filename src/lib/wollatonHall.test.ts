import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { monumentModelForName } from './panel';
import { phasesFor, phaseIndexAt } from './monumentPhases';
import { STAGE_TABLE, stageFor } from './stageTable';
import { fitFor } from './monumentFit';
import { buildWollatonHall, WOLLATON_FACING_BEARING } from '../components/wollatonHall';
// @ts-expect-error — plain .mjs script, no types
import { monumentModelForName as auditModelForName, VALID_MODELS } from '../../scripts/monument-archetype.mjs';

// Wollaton Hall got its own model (Dec 2026): the pin had no 3D at all.
const FRACS = [0.1, 0.25, 0.4, 1];
const U = 0.1; // the model's metres → units
const build = (f: number) => {
  const g = new THREE.Group();
  buildWollatonHall(g, f, () => new THREE.MeshStandardMaterial());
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
/** Turn a world point (x east, z south) back into the house's own frame. */
const toHouse = (v: THREE.Vector3) => v.applyAxisAngle(new THREE.Vector3(0, 1, 0), -((180 - WOLLATON_FACING_BEARING) * Math.PI) / 180);
/** The highest point inside a rectangle of the house's own frame (metres; +z = the north front, +x = the west front). */
const topIn = (g: THREE.Group, x0: number, x1: number, z0: number, z1: number) => {
  let top = -Infinity;
  const v = new THREE.Vector3();
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o.userData.viewerOnly) return;
    const p = (o.geometry as THREE.BufferGeometry).getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      toHouse(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).divideScalar(U));
      if (v.x >= x0 && v.x <= x1 && v.z >= z0 && v.z <= z1 && v.y > top) top = v.y;
    }
  });
  return top;
};

describe('Wollaton Hall', () => {
  it('gets its own model, in the app and the audit (the two keyword cascades agree)', () => {
    expect(monumentModelForName('Wollaton Hall')).toBe('wollaton-hall');
    expect(VALID_MODELS).toContain('wollaton-hall');
    expect(auditModelForName('Wollaton Hall')).toBe('wollaton-hall');
    expect(monumentModelForName('Wollaton Park')).not.toBe('wollaton-hall');
    expect(monumentModelForName('Nottingham Castle')).toBe('nottingham-castle');
  });

  it('keeps one footprint through every stage, true-sized', () => {
    for (const f of FRACS) {
      const { box } = build(f);
      expect(Math.max(box.max.x - box.min.x, box.max.z - box.min.z)).toBeCloseTo(8.86, 2);
      expect(box.min.y).toBeCloseTo(-0.2, 3); // the basement, 2 m down: the globe sinks it 2 m
    }
    expect(fitFor('Wollaton Hall', 'wollaton-hall')).toEqual({ widthM: 88.6, facingDeg: 0 });
  });

  it('faces the right way: the north (entrance) front looks to bearing 319, the wing lies south-west', () => {
    const { g } = build(1);
    // The entrance steps stand out from the north front; in the world that is north-west of the middle.
    const steps = new THREE.Vector3(0, 0, 23).applyAxisAngle(new THREE.Vector3(0, 1, 0), ((180 - WOLLATON_FACING_BEARING) * Math.PI) / 180);
    const bearing = ((Math.atan2(steps.x, -steps.z) * 180) / Math.PI + 360) % 360;
    expect(bearing).toBeCloseTo(319, 0);
    // The service wing (the house frame's +x) lies at bearing 229, south-west.
    const wing = new THREE.Vector3(30, 0, 4).applyAxisAngle(new THREE.Vector3(0, 1, 0), ((180 - WOLLATON_FACING_BEARING) * Math.PI) / 180);
    expect(((Math.atan2(wing.x, -wing.z) * 180) / Math.PI + 360) % 360).toBeGreaterThan(215);
    expect(((Math.atan2(wing.x, -wing.z) * 180) / Math.PI + 360) % 360).toBeLessThan(250);
    // Prospect Room highest; towers next; the main block lowest of the three.
    const prospect = topIn(g, -9, 9, -5, 5);
    const towerTop = topIn(g, 13.5, 23.5, 13.5, 23.5);
    const block = topIn(g, -12, -11, 13, 18);
    expect(prospect).toBeGreaterThan(towerTop);
    expect(towerTop).toBeGreaterThan(block);
    expect(prospect).toBeGreaterThan(25);
  });

  it('changes through time: the wing only from 1823, the Prospect Room only once built', () => {
    const wing = (f: number) => topIn(build(f).g, 25, 37, -10, 18);
    expect(wing(0.25)).toBeLessThan(1);
    expect(wing(0.4)).toBeLessThan(1);
    expect(wing(1)).toBeGreaterThan(5);
    expect(topIn(build(0.1).g, -9, 9, -5, 5)).toBeLessThan(13); // 1580: no Prospect Room yet (the crane's mast aside)
    expect(topIn(build(0.25).g, -9, 9, -5, 5)).toBeGreaterThan(25);
    // The 1642 stage is the as-built house, weathered: same shape, darker stone.
    const lum = (f: number) => {
      let best = 0;
      build(f).g.traverse((o) => {
        if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshStandardMaterial) {
          const c = o.material.color; best = Math.max(best, c.r + c.g + c.b);
        }
      });
      return best;
    };
    expect(build(0.4).tris).toBe(build(0.25).tris);
    expect(lum(0.4)).toBeLessThan(lum(0.25));
    const stages = FRACS.map((f) => build(f));
    expect(new Set(stages.map((s) => s.tris)).size).toBe(3);
    for (const s of stages) {
      expect(s.meshes).toBeLessThan(30);
      expect(s.tris).toBeLessThan(60000);
    }
  });

  it('the phase bar and the globe stages tell the same dates', () => {
    const phases = phasesFor('Wollaton Hall')!;
    expect(phases.map((p) => p.fromYear)).toEqual(STAGE_TABLE['wollaton-hall'].map((s) => s.from));
    const suffix = (b: number) => (b >= 1 ? '' : `-b${Math.round(b * 100)}`);
    expect(phases.map((p) => suffix(p.build!))).toEqual(STAGE_TABLE['wollaton-hall'].map((s) => s.suffix));
    expect(phases[phaseIndexAt(phases, 1585)].label).toBe('Building begins');
    expect(phases[phaseIndexAt(phases, 1600)].label).toBe('Smythson’s house');
    expect(phases[phaseIndexAt(phases, 1650)].label).toBe('Fire, then empty');
    expect(phases[phaseIndexAt(phases, 1750)].label).toBe('Lived in again');
    expect(phases[phaseIndexAt(phases, 1850)].label).toBe('Wyatville’s changes');
    expect(phases[phaseIndexAt(phases, 2026)].label).toBe('Natural History Museum');
    // The globe: nothing before 1580, then the right file for the year. The pin's own dates stay 1580–1588.
    expect(stageFor('wollaton-hall', 1580, 1579).bornYear).toBe(1580);
    expect(stageFor('wollaton-hall', 1580, 1600).suffix).toBe('-b25');
    expect(stageFor('wollaton-hall', 1580, 1650).suffix).toBe('-b40');
    expect(stageFor('wollaton-hall', 1580, 1700).suffix).toBe('-b25');
    expect(stageFor('wollaton-hall', 1580, 2026).suffix).toBe('');
  });
});
