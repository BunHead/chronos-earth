import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  decodePiece, densify, metresBetween, mingWallBudget, mingWallStands, MING_FROM_YEAR, MING_LAST_YEAR,
  type MingWallDoc,
} from './mingWallLine';
import { GW_DRAPED_MODELS } from './gwDrape';

// THE MING WALL'S WHOLE LINE (lib/mingWallLine.ts, public/data/ming-great-wall.json,
// built by scripts/fetch-ming-great-wall.py from OpenStreetMap). No network here.

const doc = JSON.parse(readFileSync(join(__dirname, '../../public/data/ming-great-wall.json'), 'utf8')) as MingWallDoc & { licence: string };
const main = doc.pieces.filter((p) => !p.extra);
const pts = (i: number) => decodePiece(main[i].p);
const JIAYUGUAN: [number, number] = [98.21618, 39.80146];
const LAOLONGTOU: [number, number] = [119.79549, 39.96653];

describe('Ming Great Wall line', () => {
  it('stands for the Ming dynasty only, 1368 to 1644', () => {
    expect([MING_FROM_YEAR, MING_LAST_YEAR]).toEqual([1368, 1644]);
    expect(mingWallStands(1367.9)).toBe(false);
    expect(mingWallStands(1368)).toBe(true);
    expect(mingWallStands(1500)).toBe(true);
    expect(mingWallStands(1644.5)).toBe(true);
    expect(mingWallStands(1645)).toBe(false);
    expect(mingWallStands(2026)).toBe(false);
    expect(mingWallStands(-200)).toBe(false);
  });

  it('decodes delta-coded points and densifies by distance', () => {
    expect(decodePiece([9821618, 3980146, 100, -50])).toEqual([[98.21618, 39.80146], [98.21718, 39.80096]]);
    const line: Array<[number, number]> = [[116, 40], [116.01, 40]]; // ~853 m
    const d = densify(line, 100);
    expect(d.length).toBe(10);
    expect(d[0]).toEqual(line[0]);
    expect(d[d.length - 1]).toEqual(line[1]);
    for (let i = 1; i < d.length; i++) expect(metresBetween(d[i - 1], d[i])).toBeLessThanOrEqual(100);
  });

  it('runs unbroken from Jiayu Pass to Old Dragon\'s Head', () => {
    expect(metresBetween(pts(0)[0], JIAYUGUAN)).toBeLessThan(1_000);
    const last = pts(main.length - 1);
    expect(metresBetween(last[last.length - 1], LAOLONGTOU)).toBeLessThan(1_000);
    // Each piece starts where the last ended, or (after a short spur out to a
    // pass and back, at Sanguankou, Desheng, Juyong, Gubeikou and Simatai) on
    // a point of the line already drawn: one connected line, no jumps.
    const seen: Array<[number, number]> = [];
    let spurs = 0;
    for (let i = 0; i < main.length; i++) {
      const p = pts(i);
      if (i > 0) {
        const prev = pts(i - 1);
        if (metresBetween(prev[prev.length - 1], p[0]) >= 2) {
          spurs++;
          expect(Math.min(...seen.map((q) => metresBetween(q, p[0])))).toBeLessThan(2);
        }
      }
      seen.push(...p);
    }
    expect(spurs).toBeLessThanOrEqual(6);
  });

  it('is mostly mapped wall, and says where it is not', () => {
    expect(doc.km.mapped).toBeGreaterThan(2_000);
    expect(doc.km.gaps).toBeLessThan(doc.km.mapped / 2);
    const gaps = main.filter((p) => p.gap);
    expect(gaps.length).toBeGreaterThan(0);
    for (const g of gaps) expect(g.under).toBeUndefined();
  });

  it('passes through every Ming stretch the globe stands, and hands over to it', () => {
    const under = new Set(main.map((p) => p.under).filter(Boolean));
    const ming = GW_DRAPED_MODELS.filter((m) => m !== 'great-wall-han' && m !== 'great-wall-yumenguan');
    expect([...under].sort()).toEqual([...ming].sort());
  });

  it('keeps the mapped Liaodong stretches, Hushan on the Yalu among them, unjoined', () => {
    const extra = doc.pieces.filter((p) => p.extra);
    expect(extra.length).toBeGreaterThan(0);
    for (const p of extra) for (const [lon] of decodePiece(p.p)) expect(lon).toBeGreaterThan(119.8);
    expect(extra.some((p) => decodePiece(p.p).some((q) => metresBetween(q, [124.516, 40.225]) < 3_000))).toBe(true);
  });

  it('stays inside northern China and light enough for a weak laptop', () => {
    let n = 0;
    for (const p of doc.pieces) {
      for (const [lon, lat] of decodePiece(p.p)) {
        n++;
        expect(lon).toBeGreaterThan(97);
        expect(lon).toBeLessThan(125.5);
        expect(lat).toBeGreaterThan(35);
        expect(lat).toBeLessThan(43);
      }
    }
    expect(n).toBeLessThan(6_000);
    expect(readFileSync(join(__dirname, '../../public/data/ming-great-wall.json')).length).toBeLessThan(80_000);
  });

  it('credits OpenStreetMap', () => {
    expect(doc.licence).toMatch(/OpenStreetMap contributors, ODbL/);
    const about = readFileSync(join(__dirname, '../components/About.tsx'), 'utf8');
    expect(about).toMatch(/Ming Great Wall's line/);
  });

  it('Lite samples coarser, nearer and fewer at a time', () => {
    const full = mingWallBudget(false), lite = mingWallBudget(true);
    expect(lite.overviewLevel).toBeLessThan(full.overviewLevel);
    expect(lite.fineStepM).toBeGreaterThan(full.fineStepM);
    expect(lite.fineLevel).not.toBeNull(); // never the most detailed tiles
    expect(lite.nearM).toBeLessThan(full.nearM);
    expect(lite.jobs).toBeLessThan(full.jobs);
  });

  it('is gated with the globe\'s models (year, Sites layer, camera, terrain change)', () => {
    const src = readFileSync(join(__dirname, 'globeModels.ts'), 'utf8');
    expect(src).toMatch(/startMingWall\(viewer, isLite\(\)\)/);
    expect((src.match(/gateMingWall\(\);/g) ?? []).length).toBeGreaterThanOrEqual(3);
  });
});
