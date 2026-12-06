import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { phasesFor, phaseIndexAt } from './monumentPhases';
import { STAGE_TABLE, stageFor } from './stageTable';
import { fitFor } from './monumentFit';
import { buildZeus, zeusStage, ZEUS } from '../components/zeus';
import sites from '../../public/data/ancient-sites.json';

// The Statue of Zeus at Olympia got its temple and dated stages (Dec 2026):
// the temple being built, finished and empty, the statue in place, burned
// (426 CE), and its columns thrown down by earthquakes (522 CE).
const build = (f: number | undefined, ruined = false) => {
  const g = new THREE.Group();
  buildZeus(g, f, ruined);
  g.updateMatrixWorld(true);
  const names: string[] = [];
  g.traverse((o) => { if (o instanceof THREE.Mesh) names.push(o.name); });
  return { g, names, box: new THREE.Box3().setFromObject(g) };
};
const STAGES: Array<[number | undefined, boolean]> = [[0.2, false], [0.5, false], [1, false], [0.8, false], [undefined, true]];
const m = (v: number) => v / ZEUS.U;
type Site = { id: string; builtYear: number; fadeYear?: number };
const siteList = (): Site[] => {
  const d = sites as unknown as { sites?: Site[] } | Site[];
  return Array.isArray(d) ? d : d.sites ?? [];
};
const manifest = JSON.parse(readFileSync('public/models/manifest.json', 'utf8')) as Record<string, { footprint: number }>;
/** The highest point inside a box of the plan (metres), over the meshes named. */
const topWithin = (g: THREE.Group, x0: number, x1: number, z0: number, z1: number, only?: string[]) => {
  let top = 0;
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || (only && !only.includes(o.name))) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = m(p.getX(i) * ZEUS.U), z = m(p.getZ(i) * ZEUS.U);
      if (x >= x0 && x <= x1 && z >= z0 && z <= z1) top = Math.max(top, m(p.getY(i) * ZEUS.U));
    }
  });
  return top;
};

describe('the Statue of Zeus at Olympia, in its temple', () => {
  it('has five different stages in order', () => {
    expect(STAGES.map(([f, r]) => zeusStage(f, r))).toEqual(['building', 'temple', 'complete', 'burned', 'remains']);
    expect(build(undefined, true).g.userData.selfRuined).toBe(true);
  });

  it('keeps one footprint through every stage, and nothing dips below the ground', () => {
    for (const [f, r] of STAGES) {
      const { box } = build(f, r);
      expect(m(box.max.x - box.min.x)).toBeCloseTo(ZEUS.apronX, 3);
      expect(m(box.max.z - box.min.z)).toBeCloseTo(ZEUS.apronZ, 3);
      expect(box.min.y).toBeGreaterThanOrEqual(-1e-6);
    }
    expect(fitFor('Statue of Zeus at Olympia', 'zeus-statue')).toEqual({ widthM: ZEUS.apronX, facingDeg: 0 });
    for (const s of ['', '-b20', '-b50', '-b80', '-ruin']) expect(manifest[`zeus-statue${s}`]?.footprint, s).toBeCloseTo(ZEUS.apronX * ZEUS.U, 1);
  });

  it('is the temple the sources measure: 6 × 13 Doric columns on 64.12 × 27.68 m, 20.7 m to the gable', () => {
    expect([ZEUS.colsZ, ZEUS.colsX]).toEqual([6, 13]);
    expect([ZEUS.stylX, ZEUS.stylZ]).toEqual([64.12, 27.68]);
    expect(ZEUS.colH).toBeCloseTo(10.53, 2);
    const { g } = build(1);
    // Pausanias's 68 ft to the top of the pediment (the gilt Victory stands above it).
    // The roof's ridge, just inside the west gable (its tiles a hand thick above the line).
    const ridge = topWithin(g, -29, -27, -1, 1) - ZEUS.apronH;
    expect(ridge).toBeGreaterThan(ZEUS.heightM - 0.2);
    expect(ridge).toBeLessThan(ZEUS.heightM + 0.6);
    // The long axis runs east-west; the ramp is on the east.
    const box = new THREE.Box3().setFromObject(g);
    expect(box.max.x - box.min.x).toBeGreaterThan(box.max.z - box.min.z);
    expect(topWithin(g, 34.5, 43.5, -4.5, 4.5)).toBeGreaterThan(0); // the ramp's foot
    expect(topWithin(g, -43.5, -34.5, -4.5, 4.5)).toBe(0); // nothing on the west
  });

  it('seats the statue, about 12.4 m high, at the west end of the cella, and only from c. 435 BCE', () => {
    const naos = (f: number) => topWithin(build(f).g, -16.9, -7, -3, 3, ['wonder-gold']);
    const floor = ZEUS.apronH + 2.5 + 1.0; // the stylobate, then the 1 m base
    expect(naos(1) - floor).toBeGreaterThan(ZEUS.statueM - 0.4);
    expect(naos(1) - floor).toBeLessThan(ZEUS.statueM + 0.4);
    expect(naos(0.5)).toBe(0); // the temple finished, its cella still empty
    expect(build(0.8).names).not.toContain('wonder-gold'); // burned: the statue and the gilt are gone
    expect(build(1).names).toContain('wonder-gold');
  });

  it('loses its roof in the fire and its columns in the earthquakes', () => {
    const tall = (f: number | undefined, r = false) => m(build(f, r).box.max.y);
    expect(tall(1)).toBeGreaterThan(ZEUS.heightM);
    // Burned: the stone gables stand, but between them the roof is gone.
    const midTop = (f: number) => topWithin(build(f).g, -20, 20, -14, 14) - ZEUS.apronH;
    expect(midTop(1)).toBeGreaterThan(ZEUS.heightM - 0.5);
    expect(midTop(0.8)).toBeLessThan(ZEUS.platformH + ZEUS.colH + 3.9);
    expect(tall(0.8)).toBeLessThan(tall(1));
    expect(tall(undefined, true)).toBeLessThan(6);
    expect(tall(0.2)).toBeLessThan(ZEUS.heightM);
  });

  it('is a few merged pieces per stage', () => {
    for (const [f, r] of STAGES) expect(build(f, r).names.length).toBeLessThanOrEqual(3);
  });

  it('is dated on the globe without touching the pin’s own dates', () => {
    const p = siteList().find((s) => s.id === 'statue-of-zeus')!;
    expect(p.builtYear).toBe(-435);
    expect(p.fadeYear).toBe(475);
    expect(STAGE_TABLE['zeus-statue'].map((s) => s.from)).toEqual([-472, -456, -435, 426, 522]);
    expect(stageFor('zeus-statue', -435, -470).suffix).toBe('-b20');
    expect(stageFor('zeus-statue', -435, -450).suffix).toBe('-b50');
    expect(stageFor('zeus-statue', -435, 0).suffix).toBe('');
    expect(stageFor('zeus-statue', -435, 500).suffix).toBe('-b80');
    expect(stageFor('zeus-statue', -435, 1900).suffix).toBe('-ruin');
    // The globe's placement: buried under the flood silt until the German dig,
    // and no end year (its ruins are still there).
    const line = readFileSync('src/lib/globeModels.ts', 'utf8').split('\n').find((l) => l.includes("model: 'zeus-statue'"))!;
    expect(line).toContain('builtYear: -435');
    expect(line).toContain('buried: [600, 1875]');
    expect(line).not.toContain('endYear');
  });

  it('steps through the same five stages on the phase bar, the statue labelled a representation', () => {
    const ph = phasesFor('Statue of Zeus at Olympia')!;
    expect(ph.map((p) => p.fromYear)).toEqual(STAGE_TABLE['zeus-statue'].map((s) => s.from));
    expect(ph[phaseIndexAt(ph, 1900)].state).toBe('ruin');
    expect(ph[2].label).toMatch(/representation/i);
    for (const p of ph) expect(p.note).toBeTruthy();
  });
});
