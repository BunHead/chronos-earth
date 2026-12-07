import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { monumentModelForName } from './panel';
import { phasesFor, phaseIndexAt } from './monumentPhases';
import { STAGE_TABLE, stageFor } from './stageTable';
import { fitFor } from './monumentFit';
import { buildDerbyCathedral, derbyStage, derbyFitWidthM, DERBY, PLAN } from '../components/derbyCathedral';
// @ts-expect-error — plain .mjs script, no types
import { monumentModelForName as auditModelForName, VALID_MODELS } from '../../scripts/monument-archetype.mjs';

// Derby Cathedral got its own model (Dec 2026): there was no pin and no 3D.
const FRACS = [0.1, 0.3, 0.5, 0.7, 0.85, 1];
const U = 0.1; // the model's metres → units
const build = (f: number) => {
  const g = new THREE.Group();
  buildDerbyCathedral(g, f);
  g.updateMatrixWorld(true);
  let pieces = 0;
  g.traverse((o) => { if (o instanceof THREE.Mesh && !o.userData.viewerOnly) pieces++; });
  return { g, pieces, box: new THREE.Box3().setFromObject(g) };
};
/** World point (x east, z south, metres) → the church's own frame (x to its east end, z to its south side). */
const toChurch = (v: THREE.Vector3) => v.applyAxisAngle(new THREE.Vector3(0, 1, 0), -((90 - DERBY.axisBearingDeg) * Math.PI) / 180);
/** The highest point inside a rectangle of the church's own frame (metres). */
const topIn = (g: THREE.Group, x0: number, x1: number, z0: number, z1: number) => {
  let top = -Infinity;
  const v = new THREE.Vector3();
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o.userData.viewerOnly) return;
    const p = (o.geometry as THREE.BufferGeometry).getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      toChurch(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).divideScalar(U));
      if (v.x >= x0 && v.x <= x1 && v.z >= z0 && v.z <= z1 && v.y > top) top = v.y;
    }
  });
  return top;
};
/** Where the highest point of the whole model is (world metres). */
const peak = (g: THREE.Group) => {
  const best = new THREE.Vector3(0, -Infinity, 0);
  const v = new THREE.Vector3();
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o.userData.viewerOnly) return;
    const p = (o.geometry as THREE.BufferGeometry).getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).divideScalar(U);
      if (v.y > best.y) best.copy(v);
    }
  });
  return best;
};

describe('Derby Cathedral', () => {
  it('gets its own model, in the app and the audit (the two keyword cascades agree)', () => {
    for (const name of ['Derby Cathedral', 'Cathedral Church of All Saints, Derby', "All Saints' Church, Derby"]) {
      expect(monumentModelForName(name)).toBe('derby-cathedral');
      expect(auditModelForName(name)).toBe('derby-cathedral');
    }
    expect(VALID_MODELS).toContain('derby-cathedral');
    // Other All Saints churches in Derbyshire, and other Derby places, do not borrow it.
    for (const name of ['Church of All Saints', "All Saints' Church, Kedleston", 'Derby Silk Mill', 'Church of St Mary and All Saints, Chesterfield']) {
      expect(monumentModelForName(name)).not.toBe('derby-cathedral');
    }
  });

  it('keeps one footprint through every stage, true-sized, on its real bearing', () => {
    const w = derbyFitWidthM();
    for (const f of FRACS) {
      const { box } = build(f);
      expect(Math.max(box.max.x - box.min.x, box.max.z - box.min.z)).toBeCloseTo(w * U, 3);
      expect(box.min.y).toBeCloseTo(-0.01, 3); // the invisible pad; the walls start at 0
    }
    expect(fitFor('Derby Cathedral', 'derby-cathedral')).toEqual({ widthM: Math.round(w * 100) / 100, facingDeg: 0 });
  });

  it('has the tower at the west end, 212 ft to its pinnacles, and the east end on bearing 82.8', () => {
    const { g } = build(1);
    expect(DERBY.towerTipM).toBeCloseTo(212 * 0.3048, 1);
    // The highest point is a tower pinnacle, 64.6 m above the floor.
    const top = peak(g);
    expect(top.y).toBeCloseTo(PLAN.FL + DERBY.towerTipM, 1);
    // The tower stands at the west: from the tower's middle the east end lies on
    // bearing 82.8 (north = -z, east = +x), within a degree.
    const tower = topIn(g, PLAN.TX - 6, PLAN.TX + 6, PLAN.Z0 - 6, PLAN.Z0 + 6);
    expect(tower).toBeCloseTo(PLAN.FL + DERBY.towerTipM, 1);
    const a = ((90 - DERBY.axisBearingDeg) * Math.PI) / 180;
    const east = new THREE.Vector3(PLAN.XA, 0, PLAN.Z0).applyAxisAngle(new THREE.Vector3(0, 1, 0), a);
    const west = new THREE.Vector3(PLAN.TX, 0, PLAN.Z0).applyAxisAngle(new THREE.Vector3(0, 1, 0), a);
    const bearing = (Math.atan2(east.x - west.x, -(east.z - west.z)) * 180) / Math.PI;
    expect(bearing).toBeCloseTo(82.8, 1);
    // Gibbs's body is far lower than the tower; the 1960s east end lower again.
    const gibbs = topIn(g, PLAN.XW + 0.6, PLAN.XG + 0.2, PLAN.ZN - 1, PLAN.ZS + 1);
    const retro = topIn(g, PLAN.XG + 1.5, PLAN.XA + 1, PLAN.ZN, PLAN.ZS);
    expect(gibbs).toBeGreaterThan(PLAN.FL + 16);
    expect(gibbs).toBeLessThan(PLAN.FL + 19);
    expect(retro).toBeLessThan(gibbs - 4);
    expect(DERBY.gibbsLengthM).toBeCloseTo(PLAN.XG - PLAN.XW, 5);
    expect(DERBY.bodyWidthM).toBeCloseTo(PLAN.ZS - PLAN.ZN, 5);
  });

  it('tells its history in stages', () => {
    // 1510: the tower only part-built; c. 1532 finished.
    expect(topIn(build(0.1).g, PLAN.TX - 6, PLAN.TX + 6, PLAN.Z0 - 6, PLAN.Z0 + 6)).toBeLessThan(PLAN.FL + 30);
    expect(topIn(build(0.3).g, PLAN.TX - 6, PLAN.TX + 6, PLAN.Z0 - 6, PLAN.Z0 + 6)).toBeCloseTo(PLAN.FL + DERBY.towerTipM, 1);
    // 1723: the old church gone, Gibbs's walls low; 1725: Gibbs's church up.
    expect(topIn(build(0.5).g, PLAN.XW + 0.6, PLAN.XG + 0.2, PLAN.ZN - 1, PLAN.ZS + 1)).toBeLessThan(PLAN.FL + 8);
    expect(topIn(build(0.7).g, PLAN.XW + 0.6, PLAN.XG + 0.2, PLAN.ZN - 1, PLAN.ZS + 1)).toBeGreaterThan(PLAN.FL + 16);
    // Nothing east of Gibbs's east wall until 1967; the retrochoir from 1967.
    expect(topIn(build(0.7).g, PLAN.XG + 1.5, PLAN.XA + 1, PLAN.ZN, PLAN.ZS)).toBe(-Infinity);
    expect(topIn(build(0.85).g, PLAN.XG + 1.5, PLAN.XA + 1, PLAN.ZN, PLAN.ZS)).toBeGreaterThan(PLAN.FL + 4);
    expect(FRACS.map(derbyStage)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('is a few pieces a stage (vertex colours, one mesh per finish)', () => {
    for (const f of FRACS) {
      const { pieces } = build(f);
      expect(pieces).toBeGreaterThan(0);
      expect(pieces).toBeLessThanOrEqual(4);
    }
  });

  it('the globe swaps the stages by date, and the phase bar agrees', () => {
    const table = STAGE_TABLE['derby-cathedral'];
    expect(table.map((s) => s.from)).toEqual([1510, 1532, 1723, 1725, 1967, 1972]);
    expect(stageFor('derby-cathedral', 1510, 1600).suffix).toBe('-b30');
    expect(stageFor('derby-cathedral', 1510, 1800).suffix).toBe('-b70');
    expect(stageFor('derby-cathedral', 1510, 2026).suffix).toBe('');
    const phases = phasesFor('Derby Cathedral');
    expect(phases).not.toBeNull();
    expect(phases![0].fromYear).toBe(1510);
    expect(phases![phaseIndexAt(phases!, 1930)].label).toBe('A cathedral');
    expect(phases![phaseIndexAt(phases!, 2026)].build).toBe(1);
    for (const p of phases!) expect(p.model).toBe('derby-cathedral');
  });
});
