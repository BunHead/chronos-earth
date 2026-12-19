import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { readFileSync, existsSync } from 'fs';
import { monumentModelForName } from './panel';
import { phasesFor } from './monumentPhases';
import { STAGE_TABLE, stageFor } from './stageTable';
import { fitFor } from './monumentFit';
import { HW_STAGES, HW_FIT_WIDTH_M, hwKindForSuffix, hwStockSuffix, hwStageKind, type HwKind } from './hwStages';
import {
  buildHadriansWall, buildHadriansWallDraped, hwDrapePoints, hwDrapedSite, hwSinkM, hwSite, HW_WALL_H, HW_TURRET_H,
} from '../components/hadriansWall';
import { HW_DATA } from '../data/hadriansWall';
import { hadriansWallNote } from './hadriansWallNote';
import { GW_DRAPED_MODELS, isDrapedModel } from './gwDrape';
// @ts-expect-error — plain .mjs script, no types
import { monumentModelForName as auditModelForName, VALID_MODELS } from '../../scripts/monument-archetype.mjs';

// Hadrian's Wall through time (Dec 2026): one real stretch at Sewingshields,
// Turret 35A to Turret 33B, from c. 122 to today. Before this the pin had no 3D.

const KINDS: HwKind[] = ['build', 'wall', 'antonine', 'late', 'abandoned', 'medieval', 'farm', 'today'];
const site = hwSite();
const T = (key: string) => HW_DATA.turrets.find((p) => p.key === key)!;
const MC = (key: string) => HW_DATA.milecastles.find((p) => p.key === key)!;

/** Build one stage's merged mesh (no ground) on the baked site. */
function stage(kind: HwKind): { m: THREE.Mesh; refM: number } {
  const g = new THREE.Group();
  const heights = hwDrapePoints().map(([x, z], i) => (i < site.st.length ? site.st[i].g : site.ground(x, z)));
  const { refM } = buildHadriansWallDraped(g, kind, heights)!;
  const meshes: THREE.Mesh[] = [];
  g.traverse((o) => { if (o instanceof THREE.Mesh) meshes.push(o); });
  expect(meshes).toHaveLength(1);
  return { m: meshes[0], refM };
}
/** The highest point (m above the datum) of a mesh within `r` m of (x, z). */
function topNear(m: THREE.Mesh, refM: number, x: number, z: number, r: number): number {
  const p = m.geometry.getAttribute('position');
  let hi = -Infinity;
  for (let i = 0; i < p.count; i++) {
    if (Math.hypot(p.getX(i) - x, p.getZ(i) - z) <= r) hi = Math.max(hi, p.getY(i) + refM);
  }
  return hi;
}

describe("Hadrian's Wall: names", () => {
  it("only the Wall's own name routes to the model, in both the app and the audit script", () => {
    for (const n of ["Hadrian's Wall", 'Hadrian’s Wall', 'hadrians wall', "The Hadrian's Wall"]) {
      expect(monumentModelForName(n)).toBe('hadrians-wall');
      expect(auditModelForName(n)).toBe('hadrians-wall');
    }
    for (const n of ['Turret 34A (Grindon West)', 'Milecastle 35', "Hadrian's Wall Path", 'Housesteads Roman Fort', 'Antonine Wall']) {
      expect(monumentModelForName(n)).not.toBe('hadrians-wall');
    }
    expect(VALID_MODELS).toContain('hadrians-wall');
  });

  it('the app has the pin it attaches to (Wikidata Q57357, from 122), unchanged', () => {
    const events = JSON.parse(readFileSync('public/data/imported/events.json', 'utf8')).events as
      Array<{ id: string; name: string; startYear: number; lat: number; lon: number }>;
    const pin = events.find((e) => e.id === 'q57357')!;
    expect(pin.name).toBe("Hadrian's Wall");
    expect(pin.startYear).toBe(122);
  });
});

describe("Hadrian's Wall: stages by date", () => {
  it('nothing before 122; each dated stage in turn; today from 1980', () => {
    const at = (y: number) => stageFor('hadrians-wall', 122, y);
    expect(at(100).bornYear).toBe(122);
    const want: Array<[number, HwKind]> = [
      [122, 'build'], [127, 'build'], [128, 'wall'], [141, 'wall'], [142, 'antonine'], [161, 'antonine'],
      [162, 'wall'], [199, 'wall'], [200, 'late'], [409, 'late'], [410, 'abandoned'], [1299, 'abandoned'],
      [1300, 'medieval'], [1800, 'farm'], [1979, 'farm'], [1980, 'today'], [2026, 'today'],
    ];
    for (const [y, k] of want) expect(hwKindForSuffix(at(y).suffix), String(y)).toBe(k);
  });

  it('every suffix in the stage table is a known stage, and each falls back to a file on disk', () => {
    for (const { suffix } of STAGE_TABLE['hadrians-wall']) {
      expect(HW_STAGES.map(([s]) => s)).toContain(suffix);
      expect(existsSync(`public/models/hadrians-wall${hwStockSuffix(suffix)}.glb`)).toBe(true);
    }
    expect(hwStockSuffix('-b20')).toBe('');
    expect(hwStockSuffix('-b85')).toBe('-ruin');
  });

  it('the phase notes follow the same dates and the same stages', () => {
    const ph = phasesFor("Hadrian's Wall")!;
    expect(ph.map((p) => p.fromYear)).toEqual(STAGE_TABLE['hadrians-wall'].map((s) => s.from));
    for (const p of ph) {
      expect(p.model).toBe('hadrians-wall');
      const k = hwKindForSuffix(stageFor('hadrians-wall', 122, p.fromYear).suffix);
      expect(hwStageKind(p.build, p.state === 'ruin'), p.label).toBe(k);
      expect(p.note!.length).toBeGreaterThan(80);
    }
  });

  it('the two stock files are one piece each (the fleet budget)', () => {
    for (const f of ['hadrians-wall.glb', 'hadrians-wall-ruin.glb']) {
      const b = readFileSync(`public/models/${f}`);
      const j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8'));
      expect(j.meshes.reduce((n: number, m: { primitives: unknown[] }) => n + m.primitives.length, 0)).toBe(1);
    }
  });
});

describe("Hadrian's Wall: fit and placement", () => {
  it('fits at true size, north-up, on its 2.2 km ground square, as the manifest measured it', () => {
    expect(HW_FIT_WIDTH_M).toBe(2 * HW_DATA.half);
    expect(fitFor("Hadrian's Wall", 'hadrians-wall')).toEqual({ widthM: HW_FIT_WIDTH_M, facingDeg: 0 });
    const man = JSON.parse(readFileSync('public/models/manifest.json', 'utf8'));
    for (const k of ['hadrians-wall', 'hadrians-wall-ruin']) expect(man[k].footprint).toBeCloseTo(HW_FIT_WIDTH_M, 0);
  });

  it("is placed at its data's origin, draped, with the fallback sink of its baked ground", () => {
    const line = readFileSync('src/lib/globeModels.ts', 'utf8').split('\n').find((l) => l.includes("model: 'hadrians-wall'"))!;
    const num = (k: string) => Number(new RegExp(`${k}: (-?[\\d.]+)`).exec(line)![1]);
    expect(num('lat')).toBe(HW_DATA.origin.lat);
    expect(num('lon')).toBe(HW_DATA.origin.lon);
    expect(num('builtYear')).toBe(122);
    expect(num('sinkM')).toBe(hwSinkM());
    expect(isDrapedModel('hadrians-wall')).toBe(true);
    expect(GW_DRAPED_MODELS).not.toContain('hadrians-wall'); // the Great Wall list stays its own
  });
});

describe("Hadrian's Wall: the model", () => {
  it('runs west to east from Turret 35A to Turret 33B, with every turret and milecastle on the line', () => {
    const st = site.st;
    expect(st[0].x).toBeLessThan(T('T35A').x + 5);
    expect(st[st.length - 1].x).toBeGreaterThan(T('T33B').x - 5);
    for (let i = 1; i < st.length; i++) expect(st[i].x).toBeGreaterThan(st[i - 1].x);
    for (const p of [...HW_DATA.turrets, ...HW_DATA.milecastles]) {
      const near = Math.min(...st.map((s) => Math.hypot(s.x - p.x, s.z - p.z)));
      // A milecastle's middle lies south of the Wall (the Wall is its north side).
      expect(near, p.key).toBeLessThan(p.key.startsWith('MC') ? 16 : 6);
    }
    // Turrets a third of a Roman mile (about 495 m) apart, give or take.
    const xs = ['T35A', 'MC35', 'T34B', 'T34A', 'MC34', 'T33B'].map((k) => (k.startsWith('MC') ? MC(k) : T(k)).x);
    for (let i = 1; i < xs.length; i++) expect(xs[i] - xs[i - 1]).toBeGreaterThan(330);
  });

  it('every stage is one piece; the workshop adds only a viewer-only ground', () => {
    for (const k of KINDS) stage(k);
    for (const f of [0.2, 1, undefined]) {
      const g = new THREE.Group();
      buildHadriansWall(g, f);
      let pieces = 0, viewerOnly = 0;
      g.traverse((o) => { if (o instanceof THREE.Mesh) (o.userData.viewerOnly ? viewerOnly++ : pieces++); });
      expect([pieces, viewerOnly]).toEqual([1, 1]);
      expect(g.userData.selfRuined).toBe(true);
    }
  });

  it('the Wall stands about 4.5 m in use, and the turrets about 9 m; the turrets here go c. 200', () => {
    const wall = stage('wall'), late = stage('late');
    const s = site.st[Math.floor(site.st.length / 2)];
    expect(topNear(wall.m, wall.refM, s.x, s.z, 1.5) - s.g).toBeCloseTo(HW_WALL_H, 0);
    const t = T('T34A');
    expect(topNear(wall.m, wall.refM, t.x, t.z, 5) - t.g).toBeGreaterThan(HW_TURRET_H);
    expect(topNear(late.m, late.refM, t.x, t.z, 5) - t.g).toBeLessThan(HW_WALL_H + 0.5);
  });

  it('the ditch lies north of the Wall only east of Milecastle 34 (none on the crags)', () => {
    const { m } = stage('wall');
    const p = m.geometry.getAttribute('position');
    let westNorth = 0, eastNorth = 0;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const s = site.st.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a));
      const across = (x - s.x) * -s.uz + (z - s.z) * s.ux; // + is south
      if (across < -10) (x < MC('MC34').x ? westNorth++ : eastNorth++);
    }
    expect(westNorth).toBe(0);
    expect(eastNorth).toBeGreaterThan(100);
  });

  it('once the farm stands, no Wall is left across it (its stone is in the farm)', () => {
    const fx = HW_DATA.farm.flatMap((b) => b.ring.map(([x]) => x));
    const x0 = Math.min(...fx), x1 = Math.max(...fx);
    const inside = (x: number, z: number) => HW_DATA.farm.some(({ ring }) => {
      let c = false;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, zi] = ring[i], [xj, zj] = ring[j];
        if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
      }
      return c;
    });
    const { m, refM } = stage('farm');
    let checked = 0;
    for (const s of site.st) {
      if (s.x < x0 || s.x > x1) continue;
      // Away from the farm's own buildings, nothing stands on the Wall's line.
      if ([-4, 0, 4].some((d) => inside(s.x + d, s.z) || inside(s.x, s.z + d))) continue;
      expect(topNear(m, refM, s.x, s.z, 1), String(s.x)).toBeLessThan(s.g + 0.2);
      checked++;
    }
    expect(checked).toBeGreaterThan(3);
  });

  it('drapes: on ground 37 m higher the same stretch hangs 37 m higher; too few heights give null', () => {
    const pts = hwDrapePoints();
    const baked = pts.map(([x, z], i) => (i < site.st.length ? site.st[i].g : site.ground(x, z)));
    const a = new THREE.Group(), b = new THREE.Group();
    const ra = buildHadriansWallDraped(a, 'wall', baked)!;
    const rb = buildHadriansWallDraped(b, 'wall', baked.map((h) => h + 37))!;
    expect(rb.refM - ra.refM).toBeCloseTo(37, 0);
    const sa = new THREE.Box3().setFromObject(a).getSize(new THREE.Vector3());
    const sb = new THREE.Box3().setFromObject(b).getSize(new THREE.Vector3());
    expect(sb.y).toBeCloseTo(sa.y, 0);
    expect(hwDrapedSite(new Array(pts.length).fill(NaN))).toBeNull();
    expect(hwDrapedSite([1, 2, 3])).toBeNull();
  });
});

describe("Hadrian's Wall: what visitors read", () => {
  it('the info panel says it is a representation and credits its data', () => {
    const n = hadriansWallNote({ model: 'hadrians-wall', title: "Hadrian's Wall" })!;
    expect(n.text).toMatch(/representation/);
    expect(n.text).toMatch(/Vallum/);
    expect(n.credits.map((c) => c.href)).toEqual([
      'https://www.openstreetmap.org/copyright',
      'https://www.wikidata.org/wiki/Q15253381',
      'https://github.com/tilezen/joerd/blob/master/docs/attribution.md',
    ]);
    expect(hadriansWallNote({ model: 'castle', title: 'Housesteads' })).toBeNull();
    expect(readFileSync('src/components/InfoPanel.tsx', 'utf8')).toMatch(/hadriansWallNote\(content\.monument3d\)/);
    const about = readFileSync('src/components/About.tsx', 'utf8');
    expect(about).toMatch(/Hadrian's Wall \(Sewingshields\) model/);
    expect(about).toMatch(/Open Government Licence v3/);
  });
});
