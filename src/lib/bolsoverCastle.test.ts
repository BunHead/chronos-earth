import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { monumentModelForName } from './panel';
import { phasesFor, phaseIndexAt } from './monumentPhases';
import { STAGE_TABLE } from './stageTable';
import { fitFor } from './monumentFit';
import { readFileSync } from 'node:fs';
import { buildBolsoverCastle, bolsoverStage, BOLSOVER_PLAN, SITE_SPAN_M } from '../components/bolsoverCastle';
// @ts-expect-error — plain .mjs script, no types
import { monumentModelForName as auditModelForName, VALID_MODELS } from '../../scripts/monument-archetype.mjs';

// Bolsover Castle got its own model (Dec 2026): there was no pin and no 3D.
const manifest = JSON.parse(readFileSync('public/models/manifest.json', 'utf8')) as Record<string, { footprint: number }>;
const FRACS = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.75, 0.85, 0.92, 1];
const stone = () => new THREE.MeshStandardMaterial();
const build = (f: number) => {
  const g = new THREE.Group();
  buildBolsoverCastle(g, f, stone);
  g.updateMatrixWorld(true);
  let meshes = 0;
  g.traverse((o) => { if (o instanceof THREE.Mesh) meshes++; });
  return { g, meshes, box: new THREE.Box3().setFromObject(g) };
};
/** The highest point of the model within `r` metres of a plan point (east, north). */
const topNear = (g: THREE.Group, e: number, n: number, r: number) => {
  let top = -Infinity;
  const v = new THREE.Vector3();
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const p = o.geometry.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      // Model units are 0.1 m; north is −z.
      if (Math.hypot(v.x * 10 - e, -v.z * 10 - n) < r) top = Math.max(top, v.y * 10);
    }
  });
  return top;
};

describe('Bolsover Castle', () => {
  it('gets its own model, in the app and the audit (the two keyword cascades agree)', () => {
    expect(monumentModelForName('Bolsover Castle')).toBe('bolsover-castle');
    expect(auditModelForName('Bolsover Castle')).toBe('bolsover-castle');
    expect(VALID_MODELS).toContain('bolsover-castle');
    // Another Derbyshire castle does not borrow it.
    expect(monumentModelForName('Peveril Castle')).not.toBe('bolsover-castle');
  });

  it('keeps one footprint through every stage, true-sized, north-up', () => {
    const fit = fitFor('Bolsover Castle', 'bolsover-castle');
    expect(fit).toEqual({ widthM: SITE_SPAN_M, facingDeg: 0 });
    for (const f of FRACS) {
      const { box } = build(f);
      // Model units are 0.1 m.
      expect(Math.max(box.max.x - box.min.x, box.max.z - box.min.z) * 10).toBeCloseTo(SITE_SPAN_M, 2);
    }
    // And the exported files agree, so no stage is drawn too big or too small.
    for (const s of ['', '-b10', '-b20', '-b30', '-b40', '-b50', '-b60', '-b70', '-b75', '-b85', '-b92']) {
      expect(manifest[`bolsover-castle${s}`]?.footprint, s).toBeCloseTo(SITE_SPAN_M / 10, 3);
    }
  });

  it('every stage builds, as a handful of meshes (one per material)', () => {
    for (const f of FRACS) {
      const { meshes, box } = build(f);
      expect(meshes).toBeGreaterThan(1);
      expect(meshes).toBeLessThan(40);
      expect(box.isEmpty()).toBe(false);
    }
    expect(FRACS.map(bolsoverStage)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  });

  it('the Little Castle stands tallest, at the north-west, with the pin in the Great Court', () => {
    const { g } = build(1);
    const K = BOLSOVER_PLAN.keep;
    const keepTop = topNear(g, K.e, K.n, 16);
    expect(keepTop).toBeGreaterThan(24); // turrets and the stair tower over a 19 m parapet
    expect(keepTop).toBeLessThan(31);
    // Nothing near the pin (the open court) rises above the paint.
    expect(topNear(g, 0, 0, 5)).toBeLessThan(0.5);
    // It is north-west of the pin.
    expect(K.e).toBeLessThan(0);
    expect(K.n).toBeGreaterThan(0);
  });

  it('the Terrace Range runs along the west edge, the Riding House range to the north-east', () => {
    expect(BOLSOVER_PLAN.terrace.bearing).toBeGreaterThan(150);
    expect(BOLSOVER_PLAN.terrace.bearing).toBeLessThan(170);
    expect(BOLSOVER_PLAN.riding.bearing).toBeGreaterThan(40);
    expect(BOLSOVER_PLAN.riding.bearing).toBeLessThan(55);
    // The Riding House range is there from the 1660s, not before.
    const ridingMid: [number, number] = (() => {
      const R = BOLSOVER_PLAN.riding, b = (R.bearing * Math.PI) / 180;
      const a = (R.a0 + R.a1) / 2, n = (R.n0 + R.n1) / 2;
      return [a * Math.sin(b) + n * Math.cos(b), a * Math.cos(b) - n * Math.sin(b)];
    })();
    expect(topNear(build(0.7).g, ridingMid[0], ridingMid[1], 4)).toBeLessThan(1);
    expect(topNear(build(0.85).g, ridingMid[0], ridingMid[1], 4)).toBeGreaterThan(8);
  });

  it('the Terrace Range is roofed in 1634, roofless after the 1770s (lead roof gone)', () => {
    const leadCount = (f: number) => {
      let n = 0;
      build(f).g.traverse((o) => {
        if (o instanceof THREE.Mesh && (o.material as THREE.MeshStandardMaterial).color?.getHexString() === '80878c') {
          n += o.geometry.getAttribute('position').count;
        }
      });
      return n;
    };
    // The lead is the lantern dome alone once the Terrace Range is a shell.
    expect(leadCount(0.7)).toBeGreaterThan(leadCount(0.92));
    expect(leadCount(0.92)).toBe(leadCount(1));
  });

  it('the phase bar and the globe’s dated stages agree, and no year is invented twice', () => {
    const phases = phasesFor('Bolsover Castle');
    expect(phases).not.toBeNull();
    const table = STAGE_TABLE['bolsover-castle'];
    expect(phases!.length).toBe(table.length);
    phases!.forEach((p, i) => {
      expect(p.fromYear).toBe(table[i].from);
      expect(p.model).toBe('bolsover-castle');
      const suffix = table[i].suffix;
      expect(suffix === '' ? 1 : Number(suffix.slice(2)) / 100).toBeCloseTo(p.build!, 5);
      expect(p.note!.length).toBeLessThan(260); // short, plain notes
    });
    expect(phases![phaseIndexAt(phases!, 1644)].label).toBe('The Civil War');
    expect(phases![phaseIndexAt(phases!, 2026)].label).toBe('Today');
  });
});
