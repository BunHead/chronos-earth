import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'fs';
import { monumentModelForName } from './panel';
import { phasesFor, phaseIndexAt } from './monumentPhases';
import { STAGE_TABLE, stageFor } from './stageTable';
import { fitFor } from './monumentFit';
import {
  buildHaddonHall, haddonStage, haddonFitWidthM, groundAt, groundRange, parapetY, rangesInStage, inPoly,
  HADDON, RANGE_H, TERRACE_Y, LEAD_ROOF,
} from '../components/haddonHall';
import { BASE_M, PIN_M, GRID } from '../data/haddonGround';
import { AXIS_DEG, COURTS, OUTLINE, RANGES, TERRACE, type RangeKey } from '../data/haddonPlan';
import { HADDON_FIT_WIDTH_M } from './haddonFit';
import { haddonNote } from './haddonNote';
// @ts-expect-error — plain .mjs script, no types
import { monumentModelForName as auditModelForName, VALID_MODELS, NO_3D_NAMES } from '../../scripts/monument-archetype.mjs';

// Haddon Hall got its own model (Dec 2026). It had none: its name matched no
// keyword. It is a hall, not a castle, so it never takes the castle archetype.
const FRACS = [0.2, 0.45, 1];
const U = 0.1; // the model's metres → units
const build = (f: number) => {
  const g = new THREE.Group();
  buildHaddonHall(g, f);
  g.updateMatrixWorld(true);
  let pieces = 0, viewerOnly = 0;
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    if (o.userData.viewerOnly) viewerOnly++;
    else pieces++;
  });
  return { g, pieces, viewerOnly, box: new THREE.Box3().setFromObject(g) };
};
/** The house's structures only (not the ground, nothing viewer-only). */
const structures = (g: THREE.Group) => {
  const out: THREE.Mesh[] = [];
  g.traverse((o) => { if (o instanceof THREE.Mesh && !o.userData.viewerOnly && !o.userData.haddonGround) out.push(o); });
  return out;
};
const centre = (ring: readonly (readonly [number, number])[]) =>
  ring.reduce<[number, number]>((a, [x, z]) => [a[0] + x / ring.length, a[1] + z / ring.length], [0, 0]);
/** The highest structure point over a range's roof (inside its parapet ring,
 * 0.55 m in from its walls, plus 0.1 m), metres. Neighbouring ranges' walls
 * stand on the shared line, outside it. */
const topIn = (g: THREE.Group, key: RangeKey) => {
  const ring = RANGES[key].inset;
  const [cx, cz] = centre(ring);
  const probe = ring.map(([x, z]) => {
    const d = Math.hypot(x - cx, z - cz) || 1;
    return [x + ((x - cx) / d) * 0.1, z + ((z - cz) / d) * 0.1] as const;
  });
  let top = -Infinity;
  const v = new THREE.Vector3();
  for (const m of structures(g)) {
    const p = (m.geometry as THREE.BufferGeometry).getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).divideScalar(U);
      if (inPoly(probe, v.x, v.z) && v.y > top) top = v.y;
    }
  }
  return top;
};
/** How many vertices carry the roofs' lead colour. */
const leadVerts = (g: THREE.Group) => {
  const c = new THREE.Color(LEAD_ROOF);
  let n = 0;
  for (const m of structures(g)) {
    const col = (m.geometry as THREE.BufferGeometry).getAttribute('color');
    if (!col) continue;
    for (let i = 0; i < col.count; i++) {
      if (Math.abs(col.getX(i) - c.r) < 1e-4 && Math.abs(col.getY(i) - c.g) < 1e-4 && Math.abs(col.getZ(i) - c.b) < 1e-4) n++;
    }
  }
  return n;
};

describe('Haddon Hall', () => {
  it('gets its own model in the app and the audit, narrowly, and never the castle', () => {
    expect(monumentModelForName('Haddon Hall')).toBe('haddon-hall');
    expect(auditModelForName('Haddon Hall')).toBe('haddon-hall');
    expect(NO_3D_NAMES.has('haddon hall')).toBe(false);
    expect(VALID_MODELS).toContain('haddon-hall');
    // Other halls and castles nearby do not borrow it.
    for (const name of ['Hardwick Hall', 'Wollaton Hall', 'Peveril Castle', 'Bolsover Castle', 'Haddon', 'Nether Haddon']) {
      expect(monumentModelForName(name)).not.toBe('haddon-hall');
      expect(auditModelForName(name)).not.toBe('haddon-hall');
    }
  });

  it('stands on the existing pin, Wikipedia’s point inside the house', () => {
    // (globeModels.ts pulls in Cesium, so its placement line is read as text.)
    const line = readFileSync('src/lib/globeModels.ts', 'utf8').split('\n').find((l) => l.includes("model: 'haddon-hall'"))!;
    expect(line).toBeDefined();
    const num = (k: string) => Number(new RegExp(`${k}: (-?[0-9.]+)`).exec(line)![1]);
    const m = { title: /title: '([^']+)'/.exec(line)![1], lat: num('lat'), lon: num('lon'), sinkM: num('sinkM') };
    expect(m.title).toBe('Haddon Hall');
    // The pin (cur-haddon-hall, 53.194, -1.648) is about 110 m east: within 200 m.
    const dx = (m.lon - -1.648) * 111_320 * Math.cos((53.194 * Math.PI) / 180), dz = (m.lat - 53.194) * 111_320;
    expect(Math.hypot(dx, dz)).toBeLessThan(200);
    // The placement point is inside OSM's outline, not in a courtyard.
    expect(inPoly(OUTLINE, 0, 0)).toBe(true);
    for (const c of COURTS) expect(inPoly(c, 0, 0)).toBe(false);
    // Sunk so the model's ground meets the real ground at the pin.
    expect(m.sinkM).toBeCloseTo(PIN_M - BASE_M, 1);
    // The pin's own start year is not changed (public data).
    const events = JSON.parse(readFileSync('public/data/imported/events.json', 'utf8')).events as { id: string; startYear: number }[];
    expect(events.find((e) => e.id === 'cur-haddon-hall')!.startYear).toBe(1087);
  });

  it('keeps one footprint through every stage, true-sized, on its slope', () => {
    const w = haddonFitWidthM();
    for (const f of FRACS) {
      const { box, viewerOnly } = build(f);
      expect(Math.max(box.max.x - box.min.x, box.max.z - box.min.z)).toBeCloseTo(w * U, 3);
      expect(box.min.y).toBeCloseTo(0, 3); // the viewer's block comes down to y = 0
      expect(viewerOnly).toBeGreaterThan(0); // the ground off the site stays off the globe
    }
    expect(fitFor('Haddon Hall', 'haddon-hall')).toEqual({ widthM: w, facingDeg: 0 });
    expect(w).toBe(HADDON_FIT_WIDTH_M);
    expect((GRID.nx - 1) * GRID.step).toBe(HADDON_FIT_WIDTH_M);
    expect((GRID.nz - 1) * GRID.step).toBeLessThan(HADDON_FIT_WIDTH_M);
    expect(groundAt(0, 0)).toBeCloseTo(PIN_M - BASE_M, 0);
  });

  it('is laid out as OpenStreetMap draws it: 83 by 49 m, two courtyards, its long front on bearing 49', () => {
    expect(AXIS_DEG).toBe(49);
    expect(COURTS).toHaveLength(2);
    const b = (AXIS_DEG * Math.PI) / 180;
    const u = (x: number, z: number) => x * Math.sin(b) - z * Math.cos(b);
    const v = (x: number, z: number) => x * Math.cos(b) + z * Math.sin(b);
    const us = OUTLINE.map(([x, z]) => u(x, z)), vs = OUTLINE.map(([x, z]) => v(x, z));
    expect(Math.max(...us) - Math.min(...us)).toBeCloseTo(HADDON.lengthM, -0.5);
    expect(Math.max(...vs) - Math.min(...vs)).toBeCloseTo(HADDON.widthM, -0.5);
    // The upper courtyard is north-east of the lower one (Wikipedia's layout).
    const [ux, uz] = centre(COURTS.reduce((a, c) => (u(...centre(c)) > u(...centre(a)) ? c : a)));
    const [lx, lz] = centre(COURTS.reduce((a, c) => (u(...centre(c)) < u(...centre(a)) ? c : a)));
    expect(ux).toBeGreaterThan(lx);
    expect(uz).toBeLessThan(lz);
    // The ranges: the gate tower at the west corner, the Eagle Tower toward the
    // north, the chapel in the south corner, the long gallery south-east of the
    // upper courtyard, the great hall between the courtyards.
    const c = (k: RangeKey) => centre(RANGES[k].ring);
    expect(u(...c('gateTower'))).toBeLessThan(-25);
    expect(v(...c('gateTower'))).toBeLessThan(-5);
    expect(u(...c('eagleTower'))).toBeGreaterThan(28);
    expect(v(...c('eagleTower'))).toBeLessThan(-5);
    expect(u(...c('chapel'))).toBeLessThan(-18);
    expect(v(...c('chapel'))).toBeGreaterThan(26);
    expect(v(...c('longGallery'))).toBeGreaterThan(19);
    expect(u(...c('longGallery'))).toBeGreaterThan(8);
    const hu = u(...c('greatHall'));
    expect(hu).toBeGreaterThan(u(lx, lz));
    expect(hu).toBeLessThan(u(ux, uz));
  });

  it('stands its storeys: the four-storey gate tower highest, then the Peveril Tower, over two-storey ranges', () => {
    expect([HADDON.gateTowerStoreys, HADDON.peverilTowerStoreys, HADDON.rangeStoreys]).toEqual([4, 3, 2]);
    const g = build(1).g;
    const rise = (k: RangeKey) => topIn(g, k) - groundRange(RANGES[k].ring).hi;
    expect(rise('gateTower')).toBeGreaterThan(rise('eagleTower'));
    expect(rise('eagleTower')).toBeGreaterThan(rise('upperNW'));
    for (const k of ['upperNW', 'lowerNW', 'lowerSW'] as RangeKey[]) {
      expect(rise(k)).toBeGreaterThan(7);
      expect(rise(k)).toBeLessThan(11);
    }
    // Every range is roofed in lead just under its parapet (0.7 m below its top).
    for (const k of Object.keys(RANGES) as RangeKey[]) {
      expect(topIn(g, k), k).toBeGreaterThan(parapetY(k) - 0.8);
      expect(topIn(g, k), k).toBeLessThan(parapetY(k) + (k === 'gateTower' ? 1.5 : 0.6));
      expect(RANGE_H[k]).toBeGreaterThan(7);
    }
  });

  it('tells its history in stages, the long gallery and terraces last', () => {
    expect(FRACS.map(haddonStage)).toEqual([1, 2, 3]);
    expect(rangesInStage(1)).not.toContain('gateTower');
    expect(rangesInStage(1)).toContain('eagleTower');
    expect(rangesInStage(1)).toContain('greatHall');
    expect(rangesInStage(2)).toContain('gateTower');
    expect(rangesInStage(2)).not.toContain('longGallery');
    expect(rangesInStage(3)).toHaveLength(Object.keys(RANGES).length);
    const s1 = build(0.2).g, s2 = build(0.45).g, s3 = build(1).g;
    const gh = groundRange(RANGES.gateTower.ring).hi;
    expect(topIn(s1, 'gateTower')).toBeLessThan(gh + 8); // only the enclosing wall there
    expect(topIn(s2, 'gateTower')).toBeGreaterThan(gh + 17.5);
    const lg = groundRange(RANGES.longGallery.ring).hi;
    expect(topIn(s2, 'longGallery')).toBeLessThan(lg + 8);
    expect(topIn(s3, 'longGallery')).toBeGreaterThan(lg + 9 - 0.8);
    // Roofed in lead throughout: it never fell to ruin.
    for (const g of [s1, s2, s3]) expect(leadVerts(g)).toBeGreaterThan(0);
  });

  it('lays the top terrace level below the long gallery from c. 1600 only', () => {
    // The terrace's level is the median surveyed ground in it (126 m above sea level).
    expect(TERRACE_Y + BASE_M).toBeGreaterThan(124);
    expect(TERRACE_Y + BASE_M).toBeLessThan(128);
    // It lies south-east of the house.
    const [tx, tz] = centre(TERRACE);
    expect(tx).toBeGreaterThan(15);
    expect(tz).toBeGreaterThan(5);
    // A balustrade's ball finials stand on it in the last stage, not before.
    const topAt = (g: THREE.Group) => {
      let top = -Infinity;
      const v = new THREE.Vector3();
      for (const m of structures(g)) {
        const p = (m.geometry as THREE.BufferGeometry).getAttribute('position');
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).divideScalar(U);
          if (Math.hypot(v.x - 52.3, v.z - 44.1) < 1.5 && v.y > top) top = v.y;
        }
      }
      return top;
    };
    expect(topAt(build(1).g)).toBeGreaterThan(TERRACE_Y + 1.5);
    expect(topAt(build(0.45).g)).toBe(-Infinity);
  });

  it('is a few pieces a stage on the globe (vertex colours, one mesh per finish, plus the ground)', () => {
    for (const f of FRACS) {
      const { pieces } = build(f);
      expect(pieces).toBeGreaterThan(1);
      expect(pieces).toBeLessThanOrEqual(3);
    }
  });

  it('the globe swaps the stages by date, and the phase bar agrees', () => {
    const table = STAGE_TABLE['haddon-hall'];
    expect(table.map((s) => s.from)).toEqual([1370, 1480, 1600]);
    expect(stageFor('haddon-hall', 1370, 1400).suffix).toBe('-b20');
    expect(stageFor('haddon-hall', 1370, 1500).suffix).toBe('-b45');
    expect(stageFor('haddon-hall', 1370, 2026).suffix).toBe('');
    // Nothing stands before c. 1370 (the pin itself still starts in 1087).
    expect(stageFor('haddon-hall', 1370, 1200).bornYear).toBe(1370);
    const phases = phasesFor('Haddon Hall');
    expect(phases).not.toBeNull();
    expect(phases!.map((p) => p.fromYear)).toEqual([1370, 1480, 1600, 1920]);
    expect(phases![phaseIndexAt(phases!, 1500)].label).toBe('The gate tower and courtyards');
    expect(phases![phaseIndexAt(phases!, 2026)].build).toBe(1);
    for (const p of phases!) expect(p.model).toBe('haddon-hall');
    // Each phase's build fraction lands in the stage the globe shows then.
    expect(phases!.map((p) => haddonStage(p.build))).toEqual([1, 2, 3, 3]);
  });

  it('tells visitors it is a representation, with hedged dates and its data credits', () => {
    const n = haddonNote({ model: 'haddon-hall', title: 'Haddon Hall' });
    expect(n).not.toBeNull();
    expect(n!.text).toMatch(/a representation, not a survey/);
    expect(n!.text).toMatch(/about 1370 the medieval house\s+\(reconstructed/);
    expect(n!.text).toMatch(/Nothing is shown before about 1370/);
    expect(n!.text).toMatch(/judged/);
    const credits = n!.credits.map((c) => `${c.text} ${c.href}`).join(' | ');
    expect(credits).toMatch(/© OpenStreetMap contributors \(ODbL\) https:\/\/www\.openstreetmap\.org\/copyright/);
    expect(credits).toMatch(/© Environment Agency copyright and\/or database right 2015, Open Government Licence v3/);
    expect(haddonNote({ model: 'hardwick-hall', title: 'Hardwick Hall' })).toBeNull();
    const phases = phasesFor('Haddon Hall')!;
    expect(phases[0].note).toMatch(/^A reconstruction\./);
    expect(phases[1].note).toMatch(/best reading of a 1909 plan, not a record/);
    expect(phases[2].note).toMatch(/sources differ/);
    expect(phases[3].note).toMatch(/share one model/);
    // About credits it with AA links, and the info panel shows the note.
    const about = readFileSync('src/components/About.tsx', 'utf8');
    const at = about.indexOf('Haddon Hall (near Bakewell) model');
    const entry = about.slice(at, about.indexOf('</li>', at));
    expect(entry.match(/<a className="credit-link"/g)).toHaveLength(4);
    expect(entry).not.toMatch(/<a href=/);
    expect(readFileSync('src/components/InfoPanel.tsx', 'utf8')).toMatch(/haddonNote\(content\.monument3d\)/);
  });
});
