import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { readFileSync, readdirSync } from 'node:fs';
import { monumentModelForName } from './panel';
import { phasesFor, phaseIndexAt } from './monumentPhases';
import { STAGE_TABLE, stageFor } from './stageTable';
import { fitFor } from './monumentFit';
import { whiteHouseNote } from './whiteHouseNote';
import { buildWhiteHouse, whStage, whFitWidthM, WH, PLAN, LEVELS, NEW_WING, OLD_EAST_WING } from '../components/whiteHouse';
// @ts-expect-error — plain .mjs script, no types
import { monumentModelForName as auditModelForName, VALID_MODELS } from '../../scripts/monument-archetype.mjs';
// @ts-expect-error — plain .mjs script, no types
import { PIN, applyWhiteHouse } from '../../scripts/add-white-house.mjs';

// The White House got its own pin and model (Dec 2026): there was neither.
const U = 0.1; // the model's metres → units
/** The build fraction of each exported stage, in order (scripts/export-models.mjs). */
const STAGES: Array<[string, number]> = [
  ['-b20', 0.2], ['-b30', 0.3], ['-b50', 0.5], ['-b60', 0.6], ['-b90', 0.9], ['-b95', 0.95], ['', 1],
];
/** Every stage the builder can draw (the workshop's slider); only STAGES are exported. */
const BUILDER = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.95, 1];
const build = (f: number) => {
  const g = new THREE.Group();
  buildWhiteHouse(g, f);
  g.updateMatrixWorld(true);
  const meshes: THREE.Mesh[] = [];
  g.traverse((o) => { if (o instanceof THREE.Mesh && !o.userData.viewerOnly) meshes.push(o); });
  const tris = meshes.reduce((n, m) => n + (m.geometry as THREE.BufferGeometry).getAttribute('position').count / 3, 0);
  return { g, meshes, tris, box: new THREE.Box3().setFromObject(g) };
};
/** Every drawn vertex, in metres (x east, z south). */
const points = (g: THREE.Group) => {
  const out: THREE.Vector3[] = [];
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o.userData.viewerOnly) return;
    const p = (o.geometry as THREE.BufferGeometry).getAttribute('position');
    for (let i = 0; i < p.count; i++) out.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).divideScalar(U));
  });
  return out;
};
/** The highest point inside a plan rectangle (metres), or -Infinity. */
const topIn = (pts: THREE.Vector3[], x0: number, x1: number, z0: number, z1: number) =>
  pts.reduce((t, v) => (v.x >= x0 && v.x <= x1 && v.z >= z0 && v.z <= z1 && v.y > t ? v.y : t), -Infinity);
/** How many vertices lie inside a box (metres). */
const countIn = (pts: THREE.Vector3[], x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
  pts.filter((v) => v.x >= x0 && v.x <= x1 && v.y >= y0 && v.y <= y1 && v.z >= z0 && v.z <= z1).length;

describe('The White House', () => {
  it('gets its own model in the app and the audit, and the Tennessee town never borrows it', () => {
    for (const name of ['The White House', 'White House, Washington, D.C.', 'White House State Ballroom']) {
      expect(monumentModelForName(name)).toBe('white-house');
      expect(auditModelForName(name)).toBe('white-house');
    }
    expect(VALID_MODELS).toContain('white-house');
    // q2787872 is the town of White House, Tennessee, named plain "White House".
    for (const name of ['White House', 'White House, Tennessee', 'Little White House', 'White House Plantation', 'White House Farm']) {
      expect(monumentModelForName(name)).not.toBe('white-house');
      expect(auditModelForName(name)).not.toBe('white-house');
    }
  });

  it('has a pin of its own, and leaves the Tennessee town as it was', () => {
    const { events } = JSON.parse(readFileSync('public/data/imported/events.json', 'utf8')) as { events: Array<Record<string, unknown>> };
    const pin = events.find((e) => e.id === 'cur-white-house');
    expect(pin).toEqual(PIN);
    expect(pin).toMatchObject({ name: 'The White House', category: 'monument', startYear: 1792, wikidataId: 'Q35525' });
    expect(events.filter((e) => e.wikidataId === 'Q35525')).toHaveLength(1);
    // Within 5 m of the model's origin (the main block's OSM centroid).
    expect(Math.abs((pin!.lat as number) - WH.lat) * 111_320).toBeLessThan(5);
    expect(Math.abs((pin!.lon as number) - WH.lon) * 111_320 * Math.cos((WH.lat * Math.PI) / 180)).toBeLessThan(5);
    const town = events.find((e) => e.id === 'q2787872');
    expect(town).toMatchObject({ name: 'White House', startYear: 1829, lat: 36.4653, lon: -86.6628, category: 'city' });
    // The script is idempotent: a second run refreshes, never doubles.
    const copy = events.map((e) => ({ ...e }));
    expect(applyWhiteHouse(copy)).toBe('refreshed');
    expect(copy).toHaveLength(events.length);
  });

  it('keeps one footprint through every stage, true-sized, north-up', () => {
    const w = whFitWidthM();
    for (const f of BUILDER) {
      const { box } = build(f);
      expect(Math.max(box.max.x - box.min.x, box.max.z - box.min.z)).toBeCloseTo(w * U, 3);
      expect(box.min.y).toBeCloseTo(-0.01, 3); // the invisible pad; everything drawn starts at 0
    }
    expect(fitFor('The White House', 'white-house')).toEqual({ widthM: w, facingDeg: 0 });
  });

  it('ships every stage as ONE piece, small enough for Lite', () => {
    for (const f of BUILDER) {
      const { meshes, tris } = build(f);
      expect(meshes).toHaveLength(1);
      expect(tris).toBeLessThan(30_000);
    }
  });

  it('dates its stages: the table, the phase bar and the build fractions agree', () => {
    const stage = (y: number) => stageFor('white-house', 1792, y).suffix;
    // Seven files (the fleet's piece budget): never a part before it was built.
    expect(stage(1792)).toBe('-b20');
    expect(stage(1814)).toBe('-b30');
    expect(stage(1816)).toBe('-b30');
    expect(stage(1817)).toBe('-b20');
    expect(stage(1829)).toBe('-b20'); // the South Portico (1824) waits for the North (1829-30)
    expect(stage(1830)).toBe('-b50');
    expect(stage(1902)).toBe('-b60');
    expect(stage(1947)).toBe('-b60'); // the 1927 roof and 1942 storey wait for the balcony (1948)
    expect(stage(1948)).toBe('-b90');
    expect(stage(2024)).toBe('-b90');
    expect(stage(2025)).toBe('-b95');
    expect(stage(2026)).toBe('');
    // Each exported suffix is a distinct stage of the builder.
    expect(new Set(STAGES.map(([, f]) => whStage(f))).size).toBe(STAGES.length);
    const bySuffix = new Map(STAGES.map(([s, f]) => [s, whStage(f)]));
    for (const st of STAGE_TABLE['white-house']) expect(bySuffix.has(st.suffix)).toBe(true);
    // Exactly the exported files are on disk, and the fleet budget holds (modelFiles.test.ts).
    const onDisk = readdirSync('public/models').filter((f) => /^white-house(-b\d+)?\.glb$/.test(f)).sort();
    expect(onDisk).toEqual(STAGES.map(([s]) => `white-house${s}.glb`).sort());
    // The phase bar builds the same stage the globe shows at each phase's year.
    const phases = phasesFor('The White House')!;
    expect(phases.length).toBe(8);
    for (const p of phases) expect(whStage(p.build)).toBe(bySuffix.get(stage(p.fromYear)));
    expect(phases[phaseIndexAt(phases, 2026)].note).toMatch(/Under construction as of 11 December 2026/);
    // The Tennessee town gets no phases.
    expect(phasesFor('White House')).toBeNull();
  });

  it('stands 70 ft on the south front, with its porticoes and balcony in their years', () => {
    const { G } = PLAN;
    expect(LEVELS.par - G).toBeCloseTo(WH.southFrontM, 2);
    const today = points(build(1).g);
    // The south balustrade (with its pedestals) tops out at 70 ft above the south lawn.
    const south = topIn(today, PLAN.X0, PLAN.X1, PLAN.ZS + 0.05, PLAN.ZS + 0.6);
    expect(south).toBeGreaterThanOrEqual(LEVELS.par - 0.01);
    expect(south).toBeLessThan(LEVELS.par + 0.2);
    // The North Portico (1829-30) reaches 12.9 m out from the north wall; before it, nothing does.
    const minZ = (pts: THREE.Vector3[]) => pts.reduce((m, v) => Math.min(m, v.z), Infinity);
    expect(minZ(points(build(0.4).g))).toBeGreaterThan(PLAN.ZN - 4);
    expect(minZ(points(build(0.5).g))).toBeGreaterThan(PLAN.NPZ - 0.3); // the roof's overhang
    expect(minZ(points(build(0.5).g))).toBeLessThan(PLAN.NPZ + 0.1);
    // The South Portico (1824): columns south of the bow, not before.
    const portico = (pts: THREE.Vector3[]) => countIn(pts, -9, 9, LEVELS.sf + 1, LEVELS.ent - 1, PLAN.ZS + 3, PLAN.ZS + 7.5);
    expect(portico(points(build(0.2).g))).toBe(0);
    expect(portico(points(build(0.4).g))).toBeGreaterThan(100);
    // The Truman Balcony (1948) at the second floor: in the rebuilt house, not in 1942.
    const balcony = (pts: THREE.Vector3[]) => countIn(pts, -7, 7, LEVELS.f2 - 0.4, LEVELS.f2 + 1.2, PLAN.ZS + 2.6, PLAN.ZS + 5.8);
    expect(balcony(points(build(0.9).g))).toBeGreaterThan(balcony(points(build(0.7).g)) + 100);
  });

  it('pulls the old East Wing down in 2025 and raises the new wing as a frame no taller than the house', () => {
    // A strip along the old wing's west wall (a probe sees vertices only: take in the corners).
    const probe = (f: number) => topIn(points(build(f).g), 63, 65.5, -10, 28);
    // 1942-2025: the two-storey East Wing stands there.
    expect(probe(0.9)).toBeCloseTo(PLAN.G + 11, 1);
    // From October 2025: gone, the site dug out (only the shoring and the 2.5 m site hoarding).
    expect(probe(0.95)).toBeLessThan(PLAN.G + 2.6);
    // 2026: the frame, level with the residence's parapet (the plans: 60 ft north, 70 ft south).
    const frame = probe(1);
    expect(frame).toBeLessThanOrEqual(LEVELS.par);
    expect(frame).toBeGreaterThan(LEVELS.par - 1);
    // The old wing and the new frame lie on the new wing's OSM outline.
    const xs = NEW_WING.map(([x]) => x), zs = NEW_WING.map(([, z]) => z);
    expect(OLD_EAST_WING.x0).toBeGreaterThanOrEqual(Math.min(...xs));
    expect(OLD_EAST_WING.x1).toBeLessThanOrEqual(Math.max(...xs));
    expect(OLD_EAST_WING.z0).toBeGreaterThanOrEqual(Math.min(...zs));
    expect(OLD_EAST_WING.z1).toBeLessThanOrEqual(Math.max(...zs));
    // The stage is the model's own single piece.
    const { meshes } = build(1);
    expect(meshes[0].userData.whiteHouse).toBe(true);
  });

  it('says what it is, with its data credits, where visitors read it', () => {
    const note = whiteHouseNote({ model: 'white-house', title: 'The White House' })!;
    expect(note.text).toMatch(/representation/);
    expect(note.text).toMatch(/not the finished design/);
    expect(note.credits.map((c) => c.href)).toContain('https://www.openstreetmap.org/copyright');
    expect(whiteHouseNote({ model: 'castle', title: 'White House' })).toBeNull();
  });
});
