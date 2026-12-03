import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { phasesFor, phaseIndexAt } from './monumentPhases';
import { STAGE_TABLE, stageFor } from './stageTable';
import { fitFor } from './monumentFit';
import { buildColossus, colossusStage, COLOSSUS } from '../components/colossus';
// @ts-expect-error — plain .mjs script, no types
import { VALID_MODELS } from '../../scripts/monument-archetype.mjs';
import sites from '../../public/data/ancient-sites.json';

// The Colossus of Rhodes got dated stages (Dec 2026): being built, standing,
// thrown down, and the fallen remains. A representation, upright on its own
// pedestal: the straddling-the-harbour pose is a later legend.
const build = (f: number | undefined, ruined = false) => {
  const g = new THREE.Group();
  buildColossus(g, f, ruined);
  g.updateMatrixWorld(true);
  let meshes = 0;
  g.traverse((o) => { if (o instanceof THREE.Mesh) meshes++; });
  return { g, meshes, box: new THREE.Box3().setFromObject(g) };
};
type Site = { id: string; model?: string; builtYear: number; fadeYear: number };
const siteList = (): Site[] => {
  const d = sites as unknown as { sites?: Site[] } | Site[];
  return Array.isArray(d) ? d : d.sites ?? [];
};
const STAGES: Array<[number | undefined, boolean]> = [[0.3, false], [1, false], [0.6, false], [undefined, true]];

describe('the Colossus of Rhodes', () => {
  it('keeps its own model (the pin names it in its data)', () => {
    expect(VALID_MODELS).toContain('colossus');
    expect(siteList().find((s) => s.id === 'colossus-of-rhodes')!.model).toBe('colossus');
  });

  it('stands about 33 m on a 10 m pedestal, upright (not astride a harbour)', () => {
    const { box } = build(1);
    const tall = (box.max.y - box.min.y) / COLOSSUS.U;
    // apron + pedestal + 33 m figure + the crown's rays
    expect(tall).toBeGreaterThan(COLOSSUS.apronH + COLOSSUS.pedestalM + COLOSSUS.statueM - 0.5);
    expect(tall).toBeLessThan(COLOSSUS.apronH + COLOSSUS.pedestalM + COLOSSUS.statueM + 3);
    // Every bronze part stands over the pedestal's top, within 8 m of the pin.
    const g = build(1).g;
    g.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const b = new THREE.Box3().setFromObject(o);
      if (b.min.y / COLOSSUS.U < COLOSSUS.pedestalM) return; // apron and pedestal
      const c = b.getCenter(new THREE.Vector3()).divideScalar(COLOSSUS.U);
      expect(Math.hypot(c.x, c.z)).toBeLessThan(8);
    });
  });

  it('keeps one footprint through every stage, so the true-metre scale never shifts', () => {
    for (const [f, r] of STAGES) {
      const { box } = build(f, r);
      expect((box.max.x - box.min.x) / COLOSSUS.U).toBeCloseTo(COLOSSUS.apronM, 3);
      expect((box.max.z - box.min.z) / COLOSSUS.U).toBeCloseTo(COLOSSUS.apronM, 3);
      // Nothing below the apron's underside, or the export would lift the stage.
      expect(box.min.y).toBeGreaterThanOrEqual(-1e-6);
    }
    expect(fitFor('Colossus of Rhodes', 'colossus')).toEqual({ widthM: COLOSSUS.apronM, facingDeg: 0 });
  });

  it('has four different stages, none too heavy', () => {
    expect(STAGES.map(([f, r]) => colossusStage(f, r))).toEqual(['building', 'standing', 'toppled', 'remains']);
    const counts = STAGES.map(([f, r]) => build(f, r).meshes);
    expect(new Set(counts).size).toBe(counts.length);
    for (const c of counts) expect(c).toBeLessThan(400);
    expect(build(undefined, true).g.userData.selfRuined).toBe(true);
  });

  it('shares one set of figure geometries between every stage (small files)', () => {
    const geos = (g: THREE.Group) => {
      const set = new Set<THREE.BufferGeometry>();
      g.traverse((o) => { if (o instanceof THREE.Mesh && o.parent?.name.startsWith('colossus-')) set.add(o.geometry); });
      return set;
    };
    const standing = geos(build(1).g);
    for (const [f, r] of [[0.3, false], [0.6, false], [undefined, true]] as const) {
      const other = geos(build(f, r).g);
      expect([...other].filter((x) => standing.has(x)).length).toBeGreaterThan(0);
    }
    // The standing figure is a handful of merged pieces, not hundreds of parts.
    expect(standing.size).toBeLessThanOrEqual(7);
  });

  it('draws the bronze plate seams as vertex colours (Philo: put on course by course)', () => {
    let dark = 0;
    build(1).g.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || !o.geometry.attributes.color) return;
      const c = o.geometry.attributes.color;
      for (let i = 0; i < c.count; i++) if (c.getX(i) < 0.7) dark++;
    });
    expect(dark).toBeGreaterThan(500);
  });

  it('lies on the ground once it has fallen: only the lower legs still stand', () => {
    for (const [f, r] of [[0.6, false], [undefined, true]] as const) {
      const { box } = build(f, r);
      // The lower legs still stand on the pedestal (Strabo: broken at the knees).
      const top = (box.max.y - box.min.y) / COLOSSUS.U;
      expect(top).toBeGreaterThan(COLOSSUS.pedestalM + 7);
      expect(top).toBeLessThan(COLOSSUS.pedestalM + 13);
    }
  });

  it('is dated on the globe without touching the pin’s own dates', () => {
    const c = siteList().find((s) => s.id === 'colossus-of-rhodes')!;
    expect(c.builtYear).toBe(-280);
    expect(c.fadeYear).toBe(654);
    expect(STAGE_TABLE.colossus.map((s) => s.from)).toEqual([-292, -280, -226, -200]);
    expect(stageFor('colossus', -280, -290).suffix).toBe('-b30');
    expect(stageFor('colossus', -280, -250).suffix).toBe('');
    expect(stageFor('colossus', -280, -226).suffix).toBe('-b60');
    expect(stageFor('colossus', -280, 100).suffix).toBe('-ruin');
    expect(stageFor('colossus', -280, -300).bornYear).toBe(-292);
  });

  it('steps through the same four stages on the phase bar', () => {
    const ph = phasesFor('Colossus of Rhodes')!;
    expect(ph.map((p) => p.fromYear)).toEqual([-292, -280, -226, -200]);
    expect(ph[phaseIndexAt(ph, -250)].label).toBe('The Colossus raised');
    expect(ph[phaseIndexAt(ph, -100)].state).toBe('ruin');
    for (const p of ph) expect(p.note).toBeTruthy();
  });
});
