import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { monumentModelForName } from './panel';
import { phasesFor, phaseIndexAt } from './monumentPhases';
import { STAGE_TABLE, stageFor } from './stageTable';
import { fitFor } from './monumentFit';
import { buildHardwickHall } from '../components/hardwickHall';
// @ts-expect-error — plain .mjs script, no types
import { monumentModelForName as auditModelForName, VALID_MODELS } from '../../scripts/monument-archetype.mjs';

// Hardwick Hall got its own model (Dec 2026): the pin had no 3D at all. Bess of
// Hardwick's New Hall (1590–97) with its six crested towers, and the Old Hall
// beside it, from Bess rebuilding the Old Hall (c. 1587) to today.
const FRACS = [0.1, 0.2, 0.35, 0.5, 0.7, 1];
const U = 0.1; // the model's metres → units
const ROT = (6.5 * Math.PI) / 180; // the houses' turn, clockwise of north
const build = (f: number) => {
  const g = new THREE.Group();
  buildHardwickHall(g, f, () => new THREE.MeshStandardMaterial());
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
/** The highest point inside a rectangle in the NEW HALL's own axes (u east, v south, metres from the pin). */
const topIn = (g: THREE.Group, u0: number, u1: number, v0: number, v1: number) => {
  let top = -Infinity;
  const p = new THREE.Vector3();
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o.userData.viewerOnly) return;
    const pos = (o.geometry as THREE.BufferGeometry).getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).divideScalar(U);
      // Back from the world (x east, z south) to the house's axes.
      const u = p.x * Math.cos(ROT) + p.z * Math.sin(ROT), v = -p.x * Math.sin(ROT) + p.z * Math.cos(ROT);
      if (u >= u0 && u <= u1 && v >= v0 && v <= v1 && p.y > top) top = p.y;
    }
  });
  return top;
};
/** The Old Hall's own axes: centred on its listed point, 130 m west and 79 m south of the pin. */
const OLD: [number, number] = [-130.1, 78.8];
const oldIn = (g: THREE.Group, u0: number, u1: number, v0: number, v1: number) => {
  // Shift the house-axes rectangle to the Old Hall's centre.
  const cu = OLD[0] * Math.cos(ROT) + OLD[1] * Math.sin(ROT), cv = -OLD[0] * Math.sin(ROT) + OLD[1] * Math.cos(ROT);
  return topIn(g, cu + u0, cu + u1, cv + v0, cv + v1);
};

describe('Hardwick Hall', () => {
  it('gets its own model, in the app and the audit (the two keyword cascades agree)', () => {
    for (const name of ['Hardwick Hall', 'Hardwick Old Hall']) {
      expect(monumentModelForName(name)).toBe('hardwick-hall');
      expect(auditModelForName(name)).toBe('hardwick-hall');
    }
    expect(VALID_MODELS).toContain('hardwick-hall');
    // County Durham's country park is not Bess's house; Bess herself gets no building.
    expect(monumentModelForName('Hardwick Hall Country Park')).not.toBe('hardwick-hall');
    expect(auditModelForName('Hardwick Hall Country Park')).not.toBe('hardwick-hall');
    expect(monumentModelForName('Bess of Hardwick')).not.toBe('hardwick-hall');
    expect(monumentModelForName('Chatsworth House')).toBe('chatsworth');
  });

  it('keeps one footprint and one underside through every stage, so the true-metre scale never shifts', () => {
    for (const f of FRACS) {
      const { box } = build(f);
      expect(box.max.x - box.min.x).toBeCloseTo(23.6, 3); // 236 m west to east, with the viewer's bank
      expect(box.max.z - box.min.z).toBeCloseTo(19.6, 3);
      expect(box.min.y).toBeCloseTo(-0.4, 3); // the Old Hall's basement and the bank go 4 m down: the globe sinks it 4 m
    }
    expect(fitFor('Hardwick Hall', 'hardwick-hall')).toEqual({ widthM: 236, facingDeg: 0 });
  });

  it('stands on its plan: six towers, the ES crests to about 33.5 m, the Old Hall to the south-west', () => {
    const { g } = build(1);
    // The main block's balustrade about 23 m; no tower in the middle of a long front.
    expect(topIn(g, -13, -11, -12, -6)).toBeGreaterThan(22.5);
    expect(topIn(g, -13, -11, -12, -6)).toBeLessThan(24);
    // Four front towers at the ends of the fronts and two end towers on the
    // axis, each crested to about 33.5 m (probes take in the whole tower).
    const towers: Array<[number, number, number, number]> = [
      [-16, -7, -26.5, -14.5], [-16, -7, 14.5, 26.5], [7, 16, -26.5, -14.5], [7, 16, 14.5, 26.5],
      [-7.2, 7.2, -39, -29], [-7.2, 7.2, 29, 39],
    ];
    for (const [u0, u1, v0, v1] of towers) {
      const t = topIn(g, u0, u1, v0, v1);
      expect(t).toBeGreaterThan(32.5);
      expect(t).toBeLessThan(35);
    }
    // The end towers stand 9 m out from the ends; nothing beyond them.
    expect(topIn(g, -6, 6, 39.5, 50)).toBeLessThan(1);
    // The Old Hall: its west wing the tallest part (five storeys on the basement).
    expect(oldIn(g, -36, -21, 5, 27)).toBeGreaterThan(20);
    // The garden east of the New Hall is left to the real photo.
    expect(topIn(g, 18, 40, -30, 30)).toBeLessThan(0.5);
  });

  it('changes through time', () => {
    const at = (f: number) => build(f).g;
    // 1587: no New Hall; the Old Hall roofed (its west wing still rising).
    expect(topIn(at(0.1), -16, 16, -40, 40)).toBeLessThan(1);
    expect(oldIn(at(0.1), -20, 10, 8.5, 20.5)).toBeGreaterThan(20); // the range, gabled roof
    // 1590: the New Hall's walls part-raised, nothing near full height.
    expect(topIn(at(0.2), -16, 16, -40, 40)).toBeGreaterThan(8);
    expect(topIn(at(0.2), -16, 16, -40, 40)).toBeLessThan(18);
    // 1597: complete. The Old Hall still roofed.
    expect(topIn(at(0.35), -16, 16, -40, 40)).toBeGreaterThan(32.5);
    expect(oldIn(at(0.35), -20, 10, 8.5, 20.5)).toBeGreaterThan(20);
    // The 1700s on: the Old Hall roofless, its range broken down.
    expect(oldIn(at(0.5), -20, 10, 8.5, 20.5)).toBeLessThan(18.5);
    expect(oldIn(at(1), -20, 10, 8.5, 20.5)).toBeLessThan(18.5);
    // The 1860 service wing at the rear (north-east) only from 1860.
    expect(topIn(at(0.5), 7.5, 16, -44, -39)).toBeLessThan(1);
    expect(topIn(at(0.7), 7.5, 16, -44, -39)).toBeGreaterThan(9);
    // Six different builds, each light enough for the globe.
    const stages = FRACS.map((f) => build(f));
    expect(new Set(stages.map((s) => s.tris)).size).toBe(FRACS.length);
    for (const s of stages) {
      expect(s.meshes).toBeLessThan(40);
      expect(s.tris).toBeLessThan(90000);
    }
  });

  it('the phase bar and the globe stages tell the same dates', () => {
    const phases = phasesFor('Hardwick Hall')!;
    expect(phases.map((p) => p.fromYear)).toEqual(STAGE_TABLE['hardwick-hall'].map((s) => s.from));
    expect(phases.map((p) => p.build)).toEqual(FRACS);
    expect(phases.every((p) => p.model === 'hardwick-hall')).toBe(true);
    expect(phasesFor('Hardwick Old Hall')).toBe(phases);
    expect(phases[phaseIndexAt(phases, 1588)].label).toBe('Bess rebuilds the Old Hall');
    expect(phases[phaseIndexAt(phases, 1593)].label).toBe('The New Hall rising');
    expect(phases[phaseIndexAt(phases, 1679)].label).toBe('Both halls');
    expect(phases[phaseIndexAt(phases, 1800)].label).toBe('The Old Hall falls to ruin');
    expect(phases[phaseIndexAt(phases, 1900)].label).toBe('The service wing');
    expect(phases[phaseIndexAt(phases, 2026)].label).toBe('Today');
    // The globe: nothing before 1587, then the right file for the year.
    expect(stageFor('hardwick-hall', 1587, 1586).bornYear).toBe(1587);
    expect(stageFor('hardwick-hall', 1587, 1595).suffix).toBe('-b20');
    expect(stageFor('hardwick-hall', 1587, 1700).suffix).toBe('-b35');
    expect(stageFor('hardwick-hall', 1587, 1900).suffix).toBe('-b70');
    expect(stageFor('hardwick-hall', 1587, 2026).suffix).toBe('');
  });
});
