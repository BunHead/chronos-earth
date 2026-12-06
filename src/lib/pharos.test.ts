import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { phasesFor, phaseIndexAt } from './monumentPhases';
import { STAGE_TABLE, stageFor } from './stageTable';
import { fitFor } from './monumentFit';
import { buildPharos, pharosStage, PHAROS } from '../components/pharos';
import sites from '../../public/data/ancient-sites.json';

// The Lighthouse of Alexandria got its own model and dated stages (Dec 2026):
// being built, finished, its top fallen (956) and the broken shell (1303).
const build = (f: number | undefined, ruined = false) => {
  const g = new THREE.Group();
  buildPharos(g, f, ruined);
  g.updateMatrixWorld(true);
  let meshes = 0;
  g.traverse((o) => { if (o instanceof THREE.Mesh) meshes++; });
  return { g, meshes, box: new THREE.Box3().setFromObject(g) };
};
const STAGES: Array<[number | undefined, boolean]> = [[0.3, false], [1, false], [0.6, false], [undefined, true]];
const m = (v: number) => v / PHAROS.U;
type Site = { id: string; model?: string; builtYear: number; fadeYear: number };
const siteList = (): Site[] => {
  const d = sites as unknown as { sites?: Site[] } | Site[];
  return Array.isArray(d) ? d : d.sites ?? [];
};
const manifest = JSON.parse(readFileSync('public/models/manifest.json', 'utf8')) as Record<string, { footprint: number }>;

describe('the Lighthouse of Alexandria', () => {
  it('has four different stages in order', () => {
    expect(STAGES.map(([f, r]) => pharosStage(f, r))).toEqual(['building', 'complete', 'damaged', 'remains']);
    expect(build(undefined, true).g.userData.selfRuined).toBe(true);
  });

  it('keeps one footprint through every stage, and nothing dips below the court', () => {
    for (const [f, r] of STAGES) {
      const { box } = build(f, r);
      expect(m(box.max.x - box.min.x)).toBeCloseTo(PHAROS.courtM, 3);
      expect(m(box.max.z - box.min.z)).toBeCloseTo(PHAROS.courtM, 3);
      expect(box.min.y).toBeGreaterThanOrEqual(-1e-6);
    }
    expect(fitFor('Lighthouse of Alexandria', 'pharos')).toEqual({ widthM: PHAROS.courtM, facingDeg: 0 });
    for (const s of ['', '-b30', '-b60', '-ruin']) expect(manifest[`pharos${s}`]?.footprint, s).toBeCloseTo(PHAROS.courtM * PHAROS.U, 1);
  });

  it('stands about 100-118 m when finished (al-Balawi, Thiersch; Britannica: over 110 m)', () => {
    const tall = m(build(1).box.max.y);
    expect(tall).toBeGreaterThan(103);
    expect(tall).toBeLessThan(118);
    // The square stage's 56 m, the octagon's 27.4 m and the round top's 7.3 m.
    expect(PHAROS.squareH + PHAROS.octH + PHAROS.roundH).toBeCloseTo(90.7, 1);
    expect(PHAROS.squareW0).toBe(30);
  });

  it('loses its top in 956 and is a broken shell after 1303', () => {
    const finished = m(build(1).box.max.y);
    const damaged = m(build(0.6).box.max.y);
    const shell = m(build(undefined, true).box.max.y);
    // 956: the lantern, its fire and the bronze statue are gone (the
    // oratory al-Balawi saw in 1166 stands on the round stage instead).
    expect(damaged).toBeLessThan(finished - 2);
    const finishes = (g: THREE.Group) => { const n: string[] = []; g.traverse((o) => { if (o instanceof THREE.Mesh) n.push(o.name); }); return n; };
    expect(finishes(build(1).g)).toEqual(expect.arrayContaining(['wonder-glow', 'wonder-metal']));
    expect(finishes(build(0.6).g)).not.toContain('wonder-glow');
    expect(finishes(build(0.6).g)).not.toContain('wonder-metal');
    expect(damaged).toBeGreaterThan(90);
    expect(shell).toBeLessThan(55);
    expect(shell).toBeGreaterThan(30);
    expect(m(build(0.3).box.max.y)).toBeLessThan(50);
  });

  it('is a few merged pieces per stage (one per finish), so the fleet budget holds', () => {
    for (const [f, r] of STAGES) expect(build(f, r).meshes).toBeLessThanOrEqual(5);
  });

  it('is dated on the globe without touching the pin’s own dates', () => {
    const p = siteList().find((s) => s.id === 'lighthouse-of-alexandria')!;
    expect(p.builtYear).toBe(-280);
    expect(p.fadeYear).toBe(1480);
    expect(STAGE_TABLE.pharos.map((s) => s.from)).toEqual([-297, -280, 956, 1303]);
    expect(stageFor('pharos', -280, -290).suffix).toBe('-b30');
    expect(stageFor('pharos', -280, 500).suffix).toBe('');
    expect(stageFor('pharos', -280, 1100).suffix).toBe('-b60');
    expect(stageFor('pharos', -280, 1400).suffix).toBe('-ruin');
  });

  it('steps through the same four stages on the phase bar', () => {
    const ph = phasesFor('Lighthouse of Alexandria (Pharos)')!;
    expect(ph.map((p) => p.fromYear)).toEqual(STAGE_TABLE.pharos.map((s) => s.from));
    expect(ph[phaseIndexAt(ph, 1400)].state).toBe('ruin');
    for (const p of ph) expect(p.note).toBeTruthy();
  });
});
