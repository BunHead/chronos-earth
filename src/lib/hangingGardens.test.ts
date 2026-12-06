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
        const z = m(p.getZ(i) * GARDENS.U), y = m(p.getY(i) * GARDENS.U);
        if (!structural(c, i)) continue; // skip the trees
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

  it('has the second-pass details: a roofed colonnade, a stair and bronze screws', () => {
    // Probe the finished stage by its vertices: stone above the top terrace's soil,
    // inside the colonnade's place on the top terrace, means roof and columns.
    const roofHigh = (g: THREE.Group) => {
      let top = 0;
      g.traverse((o) => {
        if (!(o instanceof THREE.Mesh) || o.name !== 'wonder-matte') return;
        const p = o.geometry.attributes.position, c = o.geometry.attributes.color;
        for (let i = 0; i < p.count; i++) {
          const x = m(p.getX(i) * GARDENS.U), z = m(p.getZ(i) * GARDENS.U), y = m(p.getY(i) * GARDENS.U);
          if (!structural(c, i)) continue; // not the planting
          if (x > -10 && x < 30 && z > -49 && z < -44) top = Math.max(top, y);
        }
      });
      return top;
    };
    const hasMesh = (g: THREE.Group, name: string) => { let f = false; g.traverse((o) => { if (o.name === name) f = true; }); return f; };
    const fin = build(1).g;
    // The soil of the top terrace is at 25.8 m; columns and a roof stand about 4 m above it.
    expect(roofHigh(fin)).toBeGreaterThan(GARDENS.topM + 0.8 + 3);
    expect(roofHigh(fin)).toBeLessThan(GARDENS.topM + 8); // kept low, so the top stays near Diodorus' figure
    expect(hasMesh(fin, 'wonder-metal')).toBe(true); // the bronze screws
    expect(hasMesh(build(0.3).g, 'wonder-metal')).toBe(false); // none while it is being built
    // The stair is on the west side, beside the screws, and climbs the whole height.
    let stairTop = 0;
    fin.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || o.name !== 'wonder-matte') return;
      const p = o.geometry.attributes.position, c = o.geometry.attributes.color;
      for (let i = 0; i < p.count; i++) {
        const x = m(p.getX(i) * GARDENS.U);
        if (x < -62 && x > -64 && structural(c, i)) stairTop = Math.max(stairTop, m(p.getY(i) * GARDENS.U));
      }
    });
    expect(stairTop).toBeGreaterThan(GARDENS.topM - 1);
  });

  it('is softened into a hillside: a planted bank drops from each terrace lip', () => {
    // Between two terraces the surface is a slope, not a step: the green banks
    // are real geometry (vertices greener than brick) at heights between terraces.
    const { g } = build(1);
    const mid = new Set<number>();
    g.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || o.name !== 'wonder-matte') return;
      const p = o.geometry.attributes.position, c = o.geometry.attributes.color;
      for (let i = 0; i < p.count; i++) {
        if (c.getY(i) < c.getX(i) * 1.3) continue; // green only
        const z = m(p.getZ(i) * GARDENS.U), y = m(p.getY(i) * GARDENS.U);
        if (z > 37 && z < 48 && y > 5 && y < 11) mid.add(Math.round(y * 2));
      }
    });
    expect(mid.size).toBeGreaterThan(3); // many heights, a slope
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
