import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { monumentModelForName } from './panel';
import { phasesFor } from './monumentPhases';
import { STAGE_TABLE } from './stageTable';
import { fitFor } from './monumentFit';
import {
  buildGreatWallSection, GW_SECTION_MODELS, gwSinkM, gwStageKind, gwWidthM, isGwSectionModel, SPECS, type GwKey,
} from '../components/greatWallSections';
import { GW_SECTIONS } from '../data/greatWallSections';
// @ts-expect-error — plain .mjs script, no types
import { monumentModelForName as auditModelForName, VALID_MODELS } from '../../scripts/monument-archetype.mjs';

// More Great Wall sections (Dec 2026), west to east, each on its surveyed ridge
// in true metres. The names are the pins' titles (globeModels / curated rows).
const NAMES: Record<string, string> = {
  'great-wall-han': 'Han Great Wall near Yumen Pass',
  'great-wall-yumenguan': 'Yumen Pass (Jade Gate)',
  'great-wall-jiayuguan': 'Jiayu Pass',
  'great-wall-juyongguan': 'Juyong Pass',
  'great-wall-mutianyu': 'Mutianyu Great Wall',
  'great-wall-gubeikou': 'Gubeikou Great Wall',
  'great-wall-jinshanling': 'Jinshanling Great Wall',
  'great-wall-simatai': 'Simatai Great Wall',
  'great-wall-huangyaguan': 'Huangya Pass Great Wall',
  'great-wall-laolongtou': "Old Dragon's Head (Laolongtou)",
};
const MODELS = Object.keys(GW_SECTION_MODELS);
const globeSrc = readFileSync(join(__dirname, 'globeModels.ts'), 'utf8');
const manifest = JSON.parse(readFileSync(join(__dirname, '..', '..', 'public', 'models', 'manifest.json'), 'utf8'));
const tours = JSON.parse(readFileSync(join(__dirname, '..', '..', 'public', 'data', 'tours.json'), 'utf8'));

const build = (model: string, frac?: number, ruined = false) => {
  const g = new THREE.Group();
  buildGreatWallSection(g, model, frac, ruined);
  g.updateMatrixWorld(true);
  let solid = 0;
  const box = new THREE.Box3();
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    box.expandByObject(o);
    if (!o.userData.viewerOnly) solid += (o.geometry as THREE.BufferGeometry).getAttribute('position').count;
  });
  return { g, box, solid };
};

describe('Great Wall sections', () => {
  it('ten sections, each its own model, in the app and the audit alike', () => {
    expect(MODELS.length).toBe(10);
    for (const m of MODELS) {
      expect(isGwSectionModel(m)).toBe(true);
      expect(VALID_MODELS).toContain(m);
      expect(monumentModelForName(NAMES[m]), NAMES[m]).toBe(m);
      expect(auditModelForName(NAMES[m]), NAMES[m]).toBe(m);
    }
    // Badaling keeps its own model; the towns and the city do not take a wall.
    expect(monumentModelForName('Badaling')).toBe('great-wall');
    expect(monumentModelForName('Great Wall of China')).toBe('great-wall');
    expect(monumentModelForName('Jiayuguan City')).not.toBe('great-wall-jiayuguan');
    expect(monumentModelForName('Shanhai Pass')).not.toBe('great-wall-laolongtou');
  });

  it('every stage in STAGE_TABLE is exported, and each has its own kind', () => {
    for (const m of MODELS) {
      const key = GW_SECTION_MODELS[m] as GwKey;
      const rows = STAGE_TABLE[m];
      expect(rows, m).toBeTruthy();
      // years only go forward
      for (let i = 1; i < rows.length; i++) expect(rows[i].from).toBeGreaterThan(rows[i - 1].from);
      for (const r of rows) expect(manifest[m + r.suffix], m + r.suffix).toBeTruthy();
      expect(gwStageKind(key, undefined, true)).toBe(SPECS[key].ruin);
      for (const [s, k] of SPECS[key].stages) {
        if (s.startsWith('-b')) expect(gwStageKind(key, +s.slice(2) / 100)).toBe(k);
      }
    }
  });

  it('dates: Han wall c. 101 BC, Jiayu 1372 and 1539, Juyong Cloud Platform 1345', () => {
    expect(STAGE_TABLE['great-wall-han'][0].from).toBe(-101);
    expect(STAGE_TABLE['great-wall-jiayuguan'].map((r) => r.from)).toEqual([1372, 1539]);
    expect(STAGE_TABLE['great-wall-juyongguan'][0]).toEqual({ from: 1345, suffix: '-b40' });
  });

  it('true metres: sink, fit and footprint all agree with the survey', () => {
    for (const m of MODELS) {
      const key = GW_SECTION_MODELS[m] as GwKey;
      const sink = globeSrc.match(new RegExp(`model: '${m}'[^}]*sinkM: ([\\d.]+)`));
      expect(sink, m).toBeTruthy();
      expect(+sink![1]).toBeCloseTo(gwSinkM(key), 1);
      const fit = fitFor(NAMES[m], m);
      expect(fit.facingDeg).toBe(0);
      expect(fit.widthM).toBeCloseTo(manifest[m].footprint, 2);
      expect(manifest[m].footprint).toBeGreaterThanOrEqual(gwWidthM(key));
      expect(manifest[m].footprint).toBeLessThan(gwWidthM(key) + 2);
    }
  });

  it('builds every stage, with something solid on the ground square', () => {
    for (const m of MODELS) {
      const key = GW_SECTION_MODELS[m] as GwKey;
      const half = GW_SECTIONS[key].half;
      const fracs = [undefined, ...SPECS[key].stages.filter(([s]) => s.startsWith('-b')).map(([s]) => +s.slice(2) / 100)];
      for (const f of fracs) {
        const { box, solid } = build(m, f);
        expect(solid, `${m} ${f}`).toBeGreaterThan(0);
        expect(box.max.x - box.min.x).toBeGreaterThanOrEqual(2 * half - 0.01);
        expect(box.min.y).toBeCloseTo(0, 3);
      }
      expect(build(m, undefined, true).solid).toBeGreaterThan(0);
    }
  });

  it('each has its phases, and the tour goes west to east', () => {
    for (const m of MODELS) expect(phasesFor(NAMES[m]).length, m).toBeGreaterThan(0);
    const tour = (tours.tours ?? tours).find((t: { id: string }) => t.id === 'great-wall');
    expect(tour).toBeTruthy();
    const lons = tour.steps.slice(1).map((s: { lon: number }) => s.lon);
    for (let i = 1; i < lons.length; i++) expect(lons[i]).toBeGreaterThanOrEqual(lons[i - 1] - 1.2);
    expect(lons[0]).toBeLessThan(95);
    expect(lons[lons.length - 1]).toBeGreaterThan(119);
  });
});
