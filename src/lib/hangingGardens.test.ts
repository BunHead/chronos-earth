import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { phasesFor, phaseIndexAt } from './monumentPhases';
import { STAGE_TABLE, stageFor } from './stageTable';
import { fitFor } from './monumentFit';
import { buildHangingGardens, gardensStage, GARDENS } from '../components/hangingGardens';
import sites from '../../public/data/ancient-sites.json';

// The Hanging Gardens of Babylon got dated stages (Dec 2026). They are a
// REPRESENTATION: their existence and place are debated, and every label says so.
const build = (f: number | undefined, ruined = false) => {
  const g = new THREE.Group();
  buildHangingGardens(g, f, ruined);
  g.updateMatrixWorld(true);
  let meshes = 0;
  g.traverse((o) => { if (o instanceof THREE.Mesh) meshes++; });
  return { g, meshes, box: new THREE.Box3().setFromObject(g) };
};
const STAGES: Array<[number | undefined, boolean]> = [[0.3, false], [1, false], [0.6, false], [undefined, true]];
const m = (v: number) => v / GARDENS.U;
type Site = { id: string; builtYear: number; fadeYear?: number };
const siteList = (): Site[] => {
  const d = sites as unknown as { sites?: Site[] } | Site[];
  return Array.isArray(d) ? d : d.sites ?? [];
};
const manifest = JSON.parse(readFileSync('public/models/manifest.json', 'utf8')) as Record<string, { footprint: number }>;

describe('the Hanging Gardens of Babylon (a representation)', () => {
  it('has four different stages in order', () => {
    expect(STAGES.map(([f, r]) => gardensStage(f, r))).toEqual(['building', 'complete', 'neglected', 'remains']);
    expect(build(undefined, true).g.userData.selfRuined).toBe(true);
  });

  it('keeps one footprint through every stage, and nothing dips below the ground', () => {
    for (const [f, r] of STAGES) {
      const { box } = build(f, r);
      expect(m(box.max.x - box.min.x)).toBeCloseTo(GARDENS.apronM, 3);
      expect(m(box.max.z - box.min.z)).toBeCloseTo(GARDENS.apronM, 3);
      expect(box.min.y).toBeGreaterThanOrEqual(-1e-6);
    }
    expect(fitFor('Hanging Gardens of Babylon', 'hanging-gardens')).toEqual({ widthM: GARDENS.apronM, facingDeg: 0 });
    for (const s of ['', '-b30', '-b60', '-ruin']) expect(manifest[`hanging-gardens${s}`]?.footprint, s).toBeCloseTo(GARDENS.apronM * GARDENS.U, 1);
  });

  it('follows Diodorus: 4 plethra square, the top gallery 50 cubits, rising like a theatre', () => {
    expect(GARDENS.sideM).toBe(120);
    expect(GARDENS.topM).toBe(25);
    const { g } = build(1);
    // The terraces rise from the south (+Z) to the north: sample the structure's
    // height near each end by its vertices.
    const hi = { n: 0, s: 0 };
    g.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || o.name !== 'wonder-matte') return;
      const p = o.geometry.attributes.position;
      const c = o.geometry.attributes.color;
      for (let i = 0; i < p.count; i++) {
        const z = m(p.getZ(i) * GARDENS.U), y = m(p.getY(i) * GARDENS.U);
        const leafy = c.getY(i) > c.getX(i) * 1.15; // skip the trees (greener than brick)
        if (leafy) continue;
        if (z < -40) hi.n = Math.max(hi.n, y);
        if (z > 40) hi.s = Math.max(hi.s, y);
      }
    });
    expect(hi.n).toBeGreaterThan(24);
    expect(hi.s).toBeLessThan(12);
  });

  it('is labelled a representation on every phase', () => {
    const ph = phasesFor('Hanging Gardens of Babylon')!;
    for (const p of ph) expect(p.label).toMatch(/representation/i);
    expect(ph[1].note).toMatch(/Nineveh/);
  });

  it('is a few merged pieces per stage', () => {
    for (const [f, r] of STAGES) expect(build(f, r).meshes).toBeLessThanOrEqual(3);
  });

  it('is dated on the globe without touching the pin’s own date', () => {
    const p = siteList().find((s) => s.id === 'hanging-gardens-babylon')!;
    expect(p.builtYear).toBe(-600);
    expect(STAGE_TABLE['hanging-gardens'].map((s) => s.from)).toEqual([-605, -600, -275, 100]);
    expect(stageFor('hanging-gardens', -600, -603).suffix).toBe('-b30');
    expect(stageFor('hanging-gardens', -600, -400).suffix).toBe('');
    expect(stageFor('hanging-gardens', -600, 0).suffix).toBe('-b60');
    expect(stageFor('hanging-gardens', -600, 800).suffix).toBe('-ruin');
    const ph = phasesFor('Hanging Gardens of Babylon')!;
    expect(ph.map((x) => x.fromYear)).toEqual(STAGE_TABLE['hanging-gardens'].map((s) => s.from));
    expect(ph[phaseIndexAt(ph, 800)].state).toBe('ruin');
  });
});
