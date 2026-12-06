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
// Brick and stone, not the planting: leaves are green, trunks dark, dates and pomegranates red-brown.
const structural = (c: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, i: number) => {
  const r = c.getX(i), g = c.getY(i);
  return r >= 0.2 && g <= r * 1.15 && r / Math.max(g, 1e-6) < 2.4;
};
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
        const x = m(p.getX(i) * GARDENS.U), z = m(p.getZ(i) * GARDENS.U), y = m(p.getY(i) * GARDENS.U);
        if (!structural(c, i)) continue; // skip the trees
        if (z < -40) hi.n = Math.max(hi.n, y);
        if (z > 22 && z < 42 && Math.abs(x - 4) < 16) hi.s = Math.max(hi.s, y); // the open, low south: the pool's lobe, before the river wall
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

  it('is the Captain\'s layout: a horseshoe of tiers round a pool, river wall in front, palace left, aqueduct right', () => {
    const fin = build(1).g;
    const probe = (name: string, x0: number, x1: number, z0: number, z1: number, structuralOnly = true) => {
      let top = -1, n = 0, low = 1e9;
      fin.traverse((o) => {
        if (!(o instanceof THREE.Mesh) || o.name !== name) return;
        const p = o.geometry.attributes.position, c = o.geometry.attributes.color;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
          if (x < x0 || x > x1 || z < z0 || z > z1) continue;
          if (structuralOnly && !structural(c, i)) continue;
          top = Math.max(top, y); low = Math.min(low, y); n++;
        }
      });
      return { top, low, n };
    };
    // The tiers wrap the pool on the west, north and east, and open to the south.
    expect(probe('wonder-matte', -42, -22, -10, 20).top).toBeGreaterThan(14); // the west arm
    expect(probe('wonder-matte', 30, 50, -10, 20).top).toBeGreaterThan(14); // the east arm
    expect(probe('wonder-matte', -10, 18, -50, -36).top).toBeGreaterThan(GARDENS.topM - 1); // the north: the top tier
    expect(probe('wonder-matte', -12, 20, 24, 42).top).toBeLessThan(6); // the open south: lake with boats (sails), not tiers
    // The pool: water at the middle, no tier in it.
    const pool = probe('wonder-marble', -30, 30, 20, 45, false); // the lake's outline vertices
    expect(pool.n).toBeGreaterThan(0);
    expect(pool.top).toBeLessThan(2);
    expect(probe('wonder-matte', -4, 12, 12, 22).top).toBeLessThan(2); // nothing but the pier and boats (timber is not structural)
    // The river wall along the south edge, with towers; the palace blocks on the left; the aqueduct on the right.
    expect(probe('wonder-matte', -62, 62, 44, 54).top).toBeGreaterThan(15); // a massive wall, with towers taller still
    expect(probe('wonder-matte', -62, 62, 44, 54).top).toBeLessThan(24);
    expect(probe('wonder-marble', -62, 62, 53, 64, false).n).toBeGreaterThan(0); // the Euphrates, outside the wall
    expect(probe('wonder-marble', -20, 20, 33, 43, false).n).toBeGreaterThan(0); // the lake's south lobe, close to the wall
    expect(probe('wonder-matte', -62, -46, -44, -6).top).toBeGreaterThan(15); // the stepped palace complex
    expect(probe('wonder-matte', 54, 62, -40, 20).top).toBeGreaterThan(6);
    // Bronze screws are the only metal; the planted trees are many but light.
    let metal = false; fin.traverse((o) => { if (o.name === 'wonder-metal') metal = true; });
    expect(metal).toBe(true);
    let tris = 0; fin.traverse((o) => { if (o instanceof THREE.Mesh) tris += o.geometry.attributes.position.count / 3; });
    expect(tris).toBeLessThan(90000);
  });

  it('has the roofed colonnade with trees on top of the top tier', () => {
    const fin = build(1).g;
    let roof = 0;
    fin.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || o.name !== 'wonder-matte') return;
      const p = o.geometry.attributes.position, c = o.geometry.attributes.color;
      for (let i = 0; i < p.count; i++) {
        if (p.getX(i) > -6 && p.getX(i) < 14 && p.getZ(i) > -48 && p.getZ(i) < -40 && structural(c, i)) roof = Math.max(roof, p.getY(i));
      }
    });
    expect(roof).toBeGreaterThan(GARDENS.topM + 0.8 + 3); // columns and a roof stand above the top tier
    expect(roof).toBeLessThan(GARDENS.topM + 8);
    let none = 0; build(0.3).g.traverse((o) => { if (o.name === 'wonder-metal') none++; });
    expect(none).toBe(0); // no screws while it is being built
  });

  it('keeps Babylon\'s pin, dates and the four stages untouched', () => {
    const p = siteList().find((s) => s.id === 'hanging-gardens-babylon') as Site & { lat: number; lon: number; model: string; keyFacts: string[]; consensusSummary: string };
    expect([p.lat, p.lon, p.builtYear]).toEqual([32.5424, 44.4209, -600]);
    expect(p.model).toBe('hanging-gardens');
    expect(p.consensusSummary).toMatch(/Nobody is sure/);
    expect(p.consensusSummary).toMatch(/Nineveh/);
    expect(p.consensusSummary).toMatch(/British Museum/);
    expect(p.keyFacts.join(' ')).toMatch(/Koldewey/);
    expect(p.keyFacts.join(' ')).toMatch(/storerooms/);
    const ph = phasesFor('Hanging Gardens of Babylon')!;
    expect(ph).toHaveLength(4);
    expect(ph[3].note).toMatch(/Koldewey/);
    expect(ph[3].note).toMatch(/storerooms/);
    expect(ph[1].note).toMatch(/British Museum/);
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
