import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { phasesFor, phaseIndexAt } from './monumentPhases';
import { STAGE_TABLE, stageFor } from './stageTable';
import { fitFor } from './monumentFit';
import { buildNinevehGarden, ninevehStage, NINEVEH } from '../components/ninevehGarden';
import { VALID_MODELS } from '../../scripts/monument-archetype.mjs';
import sites from '../../public/data/ancient-sites.json';

// Sennacherib's garden at Nineveh (06 Dec 2026): the second variant of the
// Hanging Gardens. A REPRESENTATION of the leading theory, not a proof and not
// a second Wonder; every label says so, and every size is an estimate.
const build = (f: number | undefined, ruined = false) => {
  const g = new THREE.Group();
  buildNinevehGarden(g, f, ruined);
  g.updateMatrixWorld(true);
  let meshes = 0;
  g.traverse((o) => { if (o instanceof THREE.Mesh) meshes++; });
  return { g, meshes, box: new THREE.Box3().setFromObject(g) };
};
const STAGES: Array<[number | undefined, boolean]> = [[0.3, false], [1, false], [0.7, false], [undefined, true]];
const m = (v: number) => v / NINEVEH.U; // scene units back to metres
type Site = { id: string; name: string; lat: number; lon: number; model: string; builtYear: number; builtYearLabel: string; consensusSummary: string; keyFacts: string[]; links: Array<{ url: string }> };
const siteList = (): Site[] => (sites as unknown as { sites: Site[] }).sites;
const manifest = JSON.parse(readFileSync('public/models/manifest.json', 'utf8')) as Record<string, { footprint: number }>;
const NID = 'sennacherib-hanging-garden-nineveh';

/** The highest vertex (metres) of the non-leafy matte stuff inside a rectangle of the plan. */
const highest = (g: THREE.Group, x0: number, x1: number, z0: number, z1: number): number => {
  let top = 0;
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o.name !== 'wonder-matte') return;
    const p = o.geometry.attributes.position, c = o.geometry.attributes.color;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = p.getY(i); // the geometry is in metres; the root scales it
      if (x < x0 || x > x1 || z < z0 || z > z1) continue;
      const r = c.getX(i), gg = c.getY(i);
      if (r < 0.2 || gg > r * 1.15 || r / Math.max(gg, 1e-6) > 2.4) continue; // skip leaves, grass, trunks and fruit
      top = Math.max(top, y);
    }
  });
  return top;
};

describe('Sennacherib\'s garden at Nineveh (a representation)', () => {
  it('has four different stages in order', () => {
    expect(STAGES.map(([f, r]) => ninevehStage(f, r))).toEqual(['building', 'complete', 'mature', 'remains']);
    expect(build(undefined, true).g.userData.selfRuined).toBe(true);
  });

  it('keeps one footprint through every stage, and nothing dips below the ground', () => {
    for (const [f, r] of STAGES) {
      const { box } = build(f, r);
      expect(m(box.max.x - box.min.x)).toBeCloseTo(NINEVEH.apronM, 3);
      expect(m(box.max.z - box.min.z)).toBeCloseTo(NINEVEH.apronM, 3);
      expect(box.min.y).toBeGreaterThanOrEqual(-1e-6);
    }
    for (const s of ['', '-b30', '-b70', '-ruin']) expect(manifest[`nineveh-garden${s}`]?.footprint, s).toBeCloseTo(NINEVEH.apronM * NINEVEH.U, 1);
  });

  it('is an estimate in true metres: a hillside rising to about 15 m, low at the front', () => {
    const { g } = build(1);
    const H = NINEVEH;
    const crest = highest(g, -H.hillW / 2, H.hillW / 2, -45, -28); // the top shelf (stone and brick; the colonnade and pavilion lift it)
    expect(crest).toBeGreaterThan(H.crestM - 0.5);
    expect(crest).toBeLessThan(H.crestM + 8);
    expect(highest(g, -H.hillW / 2, H.hillW / 2, 24, 45)).toBeLessThan(4); // the low front, toward the river
    // The terraces rise toward -Z, which the fit turns to the WEST (bearing 270).
    expect(highest(g, -H.hillW / 2, H.hillW / 2, -45, -20)).toBeGreaterThan(highest(g, -H.hillW / 2, H.hillW / 2, 0, 20));
  });

  it('has the sourced parts: aqueduct, bronze screws as a second lift, a roofed colonnade', () => {
    const has = (g: THREE.Group, n: string) => { let f = false; g.traverse((o) => { if (o.name === n) f = true; }); return f; };
    const fin = build(1).g;
    expect(has(fin, 'wonder-metal')).toBe(true); // the bronze screws
    expect(has(fin, 'wonder-marble')).toBe(true); // water: canals, cascades, the aqueduct's trough
    expect(has(build(undefined, true).g, 'wonder-metal')).toBe(false); // gone in the ruin
    // The colonnade's roof stands about 3.5 m over the top shelf (15.8 m).
    const roof = highest(fin, -30, 16, -37, -31);
    expect(roof).toBeGreaterThan(NINEVEH.crestM + 3);
  });

  it('shrinks to a low worn mound in the ruin (aged, not blown up)', () => {
    const { g } = build(undefined, true);
    expect(highest(g, -60, 60, -60, 60)).toBeLessThan(NINEVEH.crestM); // lower than the garden's crest
  });

  it('is a few merged pieces per stage', () => {
    for (const [f, r] of STAGES) expect(build(f, r).meshes).toBeLessThanOrEqual(3);
  });

  it('is its own archetype, fitted true to size and facing the river (east)', () => {
    expect(VALID_MODELS).toContain('nineveh-garden');
    expect(fitFor("Sennacherib's garden at Nineveh", 'nineveh-garden')).toEqual({ widthM: NINEVEH.apronM, facingDeg: 90 });
  });
});

describe('Sennacherib\'s garden at Nineveh: the pin, the dates and the words', () => {
  it('is its own additive pin, and Babylon\'s pin is untouched', () => {
    const n = siteList().find((s) => s.id === NID)!;
    expect(n).toBeTruthy();
    expect(n.name).toBe("Sennacherib's garden at Nineveh");
    expect(n.model).toBe('nineveh-garden');
    expect([n.lat, n.lon]).toEqual([36.3594, 43.1528]);
    expect(n.builtYear).toBe(-700);
    const b = siteList().find((s) => s.id === 'hanging-gardens-babylon')!;
    expect([b.lat, b.lon, b.builtYear, b.model]).toEqual([32.5424, 44.4209, -600, 'hanging-gardens']);
    expect(siteList().filter((s) => /hanging/i.test(s.id)).map((s) => s.id).sort()).toEqual(['hanging-gardens-babylon', NID]); // one Wonder pin, one additive variant
  });

  it('says in plain words that it is the leading theory, not proven, and not a second Wonder', () => {
    const n = siteList().find((s) => s.id === NID)!;
    expect(n.consensusSummary).toMatch(/representation/i);
    expect(n.consensusSummary).toMatch(/Dalley/);
    expect(n.consensusSummary).toMatch(/leading theory, not a proven fact/);
    expect(n.consensusSummary).toMatch(/not a second Wonder/);
    expect(n.keyFacts.join(' ')).toMatch(/BM 124939/);
    expect(n.keyFacts.join(' ')).toMatch(/later garden/); // BM 124939 is Ashurbanipal's, a century on
    expect(n.keyFacts.join(' ')).toMatch(/Jerwan/);
    expect(n.links.some((l) => /britishmuseum\.org/.test(l.url))).toBe(true);
  });

  it('is dated on the globe without touching Babylon\'s stage dates', () => {
    expect(STAGE_TABLE['nineveh-garden'].map((s) => s.from)).toEqual([-705, -700, -645, -612]);
    expect(STAGE_TABLE['hanging-gardens'].map((s) => s.from)).toEqual([-605, -600, -275, 100]);
    expect(stageFor('nineveh-garden', -700, -703).suffix).toBe('-b30');
    expect(stageFor('nineveh-garden', -700, -680).suffix).toBe('');
    expect(stageFor('nineveh-garden', -700, -640).suffix).toBe('-b70');
    expect(stageFor('nineveh-garden', -700, -612).suffix).toBe('-ruin');
    expect(stageFor('nineveh-garden', -700, 500).suffix).toBe('-ruin');
  });

  it('labels every phase a representation, and the dates match the stage table', () => {
    const ph = phasesFor("Sennacherib's garden at Nineveh")!;
    expect(ph).toBeTruthy();
    for (const p of ph) expect(p.label).toMatch(/representation/i);
    expect(ph.map((x) => x.fromYear)).toEqual(STAGE_TABLE['nineveh-garden'].map((s) => s.from));
    expect(ph[phaseIndexAt(ph, -600)].state).toBe('ruin');
    expect(ph[1].note).toMatch(/not proven/);
    expect(ph[1].note).toMatch(/not a second Wonder/);
    expect(ph[1].note).toMatch(/BM 124939/);
    expect(ph[2].note).toMatch(/guess/);
    // The Babylon list is not captured by the Nineveh match, nor the reverse.
    expect(phasesFor('Hanging Gardens of Babylon')![0].model).toBe('hanging-gardens');
  });
});
