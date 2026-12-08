import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { monumentModelForName } from './panel';
import { phasesFor, phaseIndexAt } from './monumentPhases';
import { STAGE_TABLE, stageFor } from './stageTable';
import { fitFor } from './monumentFit';
import {
  buildPeverilCastle, peverilStage, peverilFitWidthM, keepPoint, keepLevels, groundAt, PEVERIL, PLAN, LEAD_ROOF,
} from '../components/peverilCastle';
import { BASE_M, PIN_M } from '../data/peverilGround';
// @ts-expect-error — plain .mjs script, no types
import { monumentModelForName as auditModelForName, VALID_MODELS, NO_3D_NAMES } from '../../scripts/monument-archetype.mjs';

// Peveril Castle got its own model (Dec 2026): it was suppressed, because the
// generic intact keep overstated a fragmentary ruin.
const FRACS = [0.1, 0.3, 0.5, 0.7, 1];
const U = 0.1; // the model's metres → units
const build = (f: number) => {
  const g = new THREE.Group();
  buildPeverilCastle(g, f);
  g.updateMatrixWorld(true);
  let pieces = 0, viewerOnly = 0;
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    if (o.userData.viewerOnly) viewerOnly++;
    else pieces++;
  });
  return { g, pieces, viewerOnly, box: new THREE.Box3().setFromObject(g) };
};
/** The castle's structures only (not the crag, nothing viewer-only). */
const structures = (g: THREE.Group) => {
  const out: THREE.Mesh[] = [];
  g.traverse((o) => { if (o instanceof THREE.Mesh && !o.userData.viewerOnly && !o.userData.peverilCrag) out.push(o); });
  return out;
};
/** The highest point of the castle's structures in the keep's own frame
 * (u toward its north-east face, v toward its south-east face), metres. */
const topInKeep = (g: THREE.Group, u0: number, u1: number, v0: number, v1: number) => {
  const b = (PEVERIL.keepFaceDeg * Math.PI) / 180;
  const [cx, cz] = PLAN.keep;
  let top = -Infinity;
  const v = new THREE.Vector3();
  for (const m of structures(g)) {
    const p = (m.geometry as THREE.BufferGeometry).getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).divideScalar(U);
      const dx = v.x - cx, dz = v.z - cz;
      const ku = dx * Math.sin(b) - dz * Math.cos(b), kv = dx * Math.cos(b) + dz * Math.sin(b);
      if (ku >= u0 && ku <= u1 && kv >= v0 && kv <= v1 && v.y > top) top = v.y;
    }
  }
  return top;
};
/** The highest structure point within r metres of (x, z). */
const topNear = (g: THREE.Group, x: number, z: number, r: number) => {
  let top = -Infinity;
  const v = new THREE.Vector3();
  for (const m of structures(g)) {
    const p = (m.geometry as THREE.BufferGeometry).getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).divideScalar(U);
      if (Math.hypot(v.x - x, v.z - z) <= r && v.y > top) top = v.y;
    }
  }
  return top;
};
/** How many vertices carry the roofs' lead colour. */
const leadVerts = (g: THREE.Group) => {
  const c = new THREE.Color(LEAD_ROOF);
  let n = 0;
  for (const m of structures(g)) {
    const col = (m.geometry as THREE.BufferGeometry).getAttribute('color');
    if (!col) continue;
    for (let i = 0; i < col.count; i++) {
      if (Math.abs(col.getX(i) - c.r) < 1e-4 && Math.abs(col.getY(i) - c.g) < 1e-4 && Math.abs(col.getZ(i) - c.b) < 1e-4) n++;
    }
  }
  return n;
};
const H = PEVERIL.keepSideM / 2;

describe('Peveril Castle', () => {
  it('gets its own model in the app and the audit, and is off the suppression list', () => {
    for (const name of ['Peveril Castle', 'Castleton Castle']) {
      expect(monumentModelForName(name)).toBe('peveril-castle');
      expect(auditModelForName(name)).toBe('peveril-castle');
    }
    expect(NO_3D_NAMES.has('peveril castle')).toBe(false);
    expect(VALID_MODELS).toContain('peveril-castle');
    // Other castles, and Scott's novel, do not borrow it.
    for (const name of ['Bolsover Castle', 'Nottingham Castle', 'Peveril of the Peak', 'Castleton']) {
      expect(monumentModelForName(name)).not.toBe('peveril-castle');
    }
  });

  it('keeps one footprint through every stage, true-sized, on its crag', () => {
    const w = peverilFitWidthM();
    for (const f of FRACS) {
      const { box, viewerOnly } = build(f);
      expect(Math.max(box.max.x - box.min.x, box.max.z - box.min.z)).toBeCloseTo(w * U, 3);
      expect(box.min.y).toBeCloseTo(0, 3); // the viewer's block comes down to y = 0
      expect(viewerOnly).toBeGreaterThan(0); // the falls and trees stay off the globe
    }
    expect(fitFor('Peveril Castle', 'peveril-castle')).toEqual({ widthM: w, facingDeg: 0 });
    // The ground at the pin is the surveyed bailey (the globe sinks the model by this).
    expect(groundAt(0, 0)).toBeCloseTo(PIN_M - BASE_M, 0);
  });

  it('has a keep under 12 m square, turned as the map draws it, 15 m tall on its low side', () => {
    expect(PEVERIL.keepSideM).toBeLessThan(12);
    expect(PEVERIL.keepFaceDeg).toBeGreaterThan(43);
    expect(PEVERIL.keepFaceDeg).toBeLessThan(49);
    const { g } = build(0.3);
    const { low, high, parapet } = keepLevels();
    // (the masonry's course caps stand a hand's breadth proud)
    expect(Math.abs(topInKeep(g, -H - 0.1, H + 0.1, -H - 0.1, H + 0.1) - parapet)).toBeLessThan(0.15);
    expect(parapet - low).toBeCloseTo(15, 5);
    // "on the other side it rises 10.5 m above ground level" (within a metre and a half).
    expect(Math.abs(parapet - high - 10.5)).toBeLessThan(1.5);
    // It stands in the bailey's southern corner: south and west of the pin.
    expect(PLAN.keep[1]).toBeGreaterThan(25);
    expect(PLAN.keep[0]).toBeLessThan(0);
    // The north-east face looks to bearing 47 (north = -z, east = +x).
    const [ax, az] = keepPoint(0, 0), [bx, bz] = keepPoint(1, 0);
    expect((Math.atan2(bx - ax, -(bz - az)) * 180) / Math.PI).toBeCloseTo(47, 5);
    // The north wall's tower stands out less than 2 m.
    expect(PEVERIL.northTowerProjM).toBeLessThan(2);
  });

  it('tells its history in stages, and ages rather than explodes', () => {
    expect(FRACS.map(peverilStage)).toEqual([1, 2, 3, 4, 5]);
    const keepTop = (f: number) => topInKeep(build(f).g, -H + 0.5, H - 0.5, -H + 0.5, H - 0.5);
    const { high, parapet } = keepLevels();
    // 1086: no keep yet; 1176 on, it stands.
    expect(keepTop(0.1)).toBeLessThan(high + 1);
    expect(Math.abs(keepTop(0.3) - parapet)).toBeLessThan(0.15);
    // Lead roofs until 1374, when the lead was stripped; none after.
    expect(leadVerts(build(0.1).g)).toBeGreaterThan(0);
    expect(leadVerts(build(0.5).g)).toBeGreaterThan(0);
    expect(leadVerts(build(0.7).g)).toBe(0);
    expect(leadVerts(build(1).g)).toBe(0);
    // In 1374 the keep still stands to its parapet (roofless, not fallen).
    expect(Math.abs(keepTop(0.7) - parapet)).toBeLessThan(0.15);
    // Today: its stripped north-west face has sagged, the faced south-east
    // face stands nearly full height, and nothing lies tipped over in one piece.
    const today = build(1).g;
    const nwMid = topInKeep(today, -1.5, 1.5, -H - 0.1, -H + 2.3);
    const seMid = topInKeep(today, -1.5, 1.5, H - 2.3, H + 0.1);
    expect(nwMid).toBeLessThan(parapet - 1.5);
    expect(seMid).toBeGreaterThan(parapet - 1.6);
    expect(topInKeep(today, -H - 0.1, H + 0.1, -H - 0.1, H + 0.1)).toBeLessThan(parapet + 0.15);
  });

  it('shows today the walls that stand and the stretches that are gone', () => {
    const today = build(1).g, whole = build(0.5).g;
    // The west wall's last 10 m to the keep is gone today (OpenStreetMap stops
    // short): only its fallen stone lies there.
    const gap: [number, number] = [-24.6, 23.7]; // half-way along that stretch
    expect(topNear(whole, gap[0], gap[1], 1.5)).toBeGreaterThan(groundAt(...gap) + 3);
    expect(topNear(today, gap[0], gap[1], 1.5)).toBeLessThan(groundAt(...gap) + 2);
    // The north wall still stands well above the bailey; the rebuilt south curtain is low.
    const north: [number, number] = [0, -23];
    expect(topNear(today, north[0], north[1], 1.2) - groundAt(0, -21)).toBeGreaterThan(2.4);
    const south: [number, number] = [15.7, 33.1];
    expect(topNear(today, south[0], south[1], 1.0) - groundAt(14.5, 31.5)).toBeLessThan(3);
    // The gatehouse: a 7 m front, standing in 1300, "little survives" today.
    expect(PEVERIL.gateWidthM).toBe(7);
    const [gx, gz] = PLAN.gate;
    expect(topNear(whole, gx, gz, 4) - groundAt(gx, gz)).toBeGreaterThan(7);
    expect(topNear(today, gx, gz, 4) - groundAt(gx, gz)).toBeLessThan(3);
  });

  it('is a few pieces a stage on the globe (vertex colours, one mesh per finish, plus the crag)', () => {
    for (const f of FRACS) {
      const { pieces } = build(f);
      expect(pieces).toBeGreaterThan(1);
      expect(pieces).toBeLessThanOrEqual(3);
    }
  });

  it('the globe swaps the stages by date, and the phase bar agrees', () => {
    const table = STAGE_TABLE['peveril-castle'];
    expect(table.map((s) => s.from)).toEqual([1086, 1176, 1300, 1374, 1609]);
    expect(stageFor('peveril-castle', 1086, 1100).suffix).toBe('-b10');
    expect(stageFor('peveril-castle', 1086, 1200).suffix).toBe('-b30');
    expect(stageFor('peveril-castle', 1086, 1400).suffix).toBe('-b70');
    expect(stageFor('peveril-castle', 1086, 2026).suffix).toBe('');
    const phases = phasesFor('Peveril Castle');
    expect(phases).not.toBeNull();
    expect(phases![0].fromYear).toBe(1086);
    expect(phases![phaseIndexAt(phases!, 1380)].label).toBe('The lead stripped');
    expect(phases![phaseIndexAt(phases!, 2026)].build).toBe(1);
    for (const p of phases!) expect(p.model).toBe('peveril-castle');
  });
});
