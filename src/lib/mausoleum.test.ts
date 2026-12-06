import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { phasesFor, phaseIndexAt } from './monumentPhases';
import { STAGE_TABLE, stageFor } from './stageTable';
import { fitFor } from './monumentFit';
import { buildMausoleum, mausoleumStage, MAUSOLEUM } from '../components/mausoleum';
import sites from '../../public/data/ancient-sites.json';

// The Mausoleum at Halicarnassus got its own model and dated stages (Dec
// 2026): being built, finished, broken by earthquakes, and in ruins.
const build = (f: number | undefined, ruined = false) => {
  const g = new THREE.Group();
  buildMausoleum(g, f, ruined);
  g.updateMatrixWorld(true);
  let meshes = 0;
  g.traverse((o) => { if (o instanceof THREE.Mesh) meshes++; });
  return { g, meshes, box: new THREE.Box3().setFromObject(g) };
};
const STAGES: Array<[number | undefined, boolean]> = [[0.3, false], [1, false], [0.6, false], [undefined, true]];
const m = (v: number) => v / MAUSOLEUM.U;
type Site = { id: string; builtYear: number; fadeYear: number };
const siteList = (): Site[] => {
  const d = sites as unknown as { sites?: Site[] } | Site[];
  return Array.isArray(d) ? d : d.sites ?? [];
};
const manifest = JSON.parse(readFileSync('public/models/manifest.json', 'utf8')) as Record<string, { footprint: number }>;

describe('the Mausoleum at Halicarnassus', () => {
  it('has four different stages in order', () => {
    expect(STAGES.map(([f, r]) => mausoleumStage(f, r))).toEqual(['building', 'complete', 'damaged', 'remains']);
    expect(build(undefined, true).g.userData.selfRuined).toBe(true);
  });

  it('keeps one footprint through every stage, and nothing dips below the court', () => {
    for (const [f, r] of STAGES) {
      const { box } = build(f, r);
      expect(m(box.max.x - box.min.x)).toBeCloseTo(MAUSOLEUM.courtM, 3);
      expect(m(box.max.z - box.min.z)).toBeCloseTo(MAUSOLEUM.courtM, 3);
      expect(box.min.y).toBeGreaterThanOrEqual(-1e-6);
    }
    expect(fitFor('Mausoleum at Halicarnassus', 'mausoleum')).toEqual({ widthM: MAUSOLEUM.courtM, facingDeg: 0 });
    for (const s of ['', '-b30', '-b60', '-ruin']) expect(manifest[`mausoleum${s}`]?.footprint, s).toBeCloseTo(MAUSOLEUM.courtM * MAUSOLEUM.U, 1);
  });

  it('follows the sources: 36 columns, 24 steps, about 43-45 m, in the bedrock cutting', () => {
    expect(2 * MAUSOLEUM.colsX + 2 * (MAUSOLEUM.colsZ - 2)).toBe(36); // Pliny
    expect(MAUSOLEUM.steps).toBe(24); // Pliny
    const tall = m(build(1).box.max.y);
    expect(tall).toBeGreaterThan(42);
    expect(tall).toBeLessThan(47);
    // The podium fits the 32.5 × 38.5 m cutting found by the Danish excavation.
    expect(MAUSOLEUM.podiumX0).toBeLessThanOrEqual(38.5);
    expect(MAUSOLEUM.podiumZ0).toBeLessThanOrEqual(32.5);
    // Long axis east-west (+X).
    expect(MAUSOLEUM.podiumX0).toBeGreaterThan(MAUSOLEUM.podiumZ0);
  });

  it('loses its chariot to the earthquakes and is a low stump by 1402', () => {
    const finished = m(build(1).box.max.y);
    expect(m(build(0.6).box.max.y)).toBeLessThan(finished - 6);
    expect(m(build(undefined, true).box.max.y)).toBeLessThan(12);
    expect(m(build(0.3).box.max.y)).toBeLessThan(MAUSOLEUM.podiumH + MAUSOLEUM.colH + 5);
  });

  it('is a few merged pieces per stage', () => {
    for (const [f, r] of STAGES) expect(build(f, r).meshes).toBeLessThanOrEqual(3);
  });

  it('is dated on the globe without touching the pin’s own dates', () => {
    const p = siteList().find((s) => s.id === 'mausoleum-halicarnassus')!;
    expect(p.builtYear).toBe(-350);
    expect(p.fadeYear).toBe(1522);
    expect(STAGE_TABLE.mausoleum.map((s) => s.from)).toEqual([-355, -350, 1200, 1402]);
    expect(stageFor('mausoleum', -350, -352).suffix).toBe('-b30');
    expect(stageFor('mausoleum', -350, 500).suffix).toBe('');
    expect(stageFor('mausoleum', -350, 1300).suffix).toBe('-b60');
    expect(stageFor('mausoleum', -350, 1450).suffix).toBe('-ruin');
  });

  it('steps through the same four stages on the phase bar', () => {
    const ph = phasesFor('Mausoleum at Halicarnassus')!;
    expect(ph.map((p) => p.fromYear)).toEqual(STAGE_TABLE.mausoleum.map((s) => s.from));
    expect(ph[phaseIndexAt(ph, 1450)].state).toBe('ruin');
    for (const p of ph) expect(p.note).toBeTruthy();
  });
});
