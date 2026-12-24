import { describe, expect, it } from 'vitest';
import { atlantisSeaSteps, ATLANTIS_SEA_M, COAST_KM, estuaryRibbon, RAISED_COAST, RIBBON_START_KM, waterwayAngle, waterwayWidth } from './atlantisVision';
import * as THREE from 'three';
import { ATLANTIS_RINGS, buildAtlantis, CANAL_W, canalAngle, canalHalf, FOUNDATION, floodHeight, LEVELS, PLAIN_R, STADIUM } from '../components/atlantisCity';
import { fitFor } from './monumentFit';

describe('atlantisSeaSteps — the vision raises the sea without a loop', () => {
  it('steps evenly from today to +200 m and ends exactly there', () => {
    const s = atlantisSeaSteps(null);
    expect(s.length).toBe(10);
    expect(s[s.length - 1]).toBe(ATLANTIS_SEA_M);
    for (let i = 1; i < s.length; i++) expect(s[i]).toBeGreaterThan(s[i - 1]);
  });
  it('starts from the visitor’s own sea level', () => {
    const s = atlantisSeaSteps(-125, 200, 5);
    expect(s[0]).toBe(-60);
    expect(s[s.length - 1]).toBe(200);
  });
  it('does nothing when the sea is already that high', () => {
    expect(atlantisSeaSteps(200)).toEqual([]);
    expect(atlantisSeaSteps(250)).toEqual([]);
  });
  it('is bounded, never zero (zero switches the engine off)', () => {
    const s = atlantisSeaSteps(-5, 200, 10_000);
    expect(s.length).toBeLessThanOrEqual(25);
    expect(s).not.toContain(0);
    expect(atlantisSeaSteps(0, 200, 1)).toEqual([200]);
  });
});

describe("Plato's measurements (Critias 115e–116a)", () => {
  it('rings run island 5 st across, then water 1, land 2, water 2, land 3, water 3', () => {
    const w = (k: keyof typeof ATLANTIS_RINGS) => (ATLANTIS_RINGS[k][1] - ATLANTIS_RINGS[k][0]) / STADIUM;
    expect(ATLANTIS_RINGS.island[1] * 2 / STADIUM).toBeCloseTo(5);
    expect([w('water1'), w('land1'), w('water2'), w('land2'), w('water3')].map((x) => +x.toFixed(3))).toEqual([1, 2, 2, 3, 3]);
  });
  it('the canal runs 50 stadia beyond the largest ring', () => {
    expect((PLAIN_R - ATLANTIS_RINGS.water3[1]) / STADIUM).toBeCloseTo(50);
  });
  it('is placed at true scale: 1 model unit = 10 m (1 stadium ≈ 185 m)', () => {
    // fit width / exported footprint must be 10 m per unit
    expect(fitFor('Atlantis', 'rings').widthM).toBeGreaterThan(23_000);
    expect(STADIUM * 10).toBeCloseTo(185);
  });
});

describe('the estuary (our invention) reaches the real raised coast', () => {
  const lonLatOf = (km: number) => {
    const a = waterwayAngle(km);
    return [-11.396 - (Math.cos(a) * km) / (111.32 * Math.cos((21.124 * Math.PI) / 180)), 21.124 - (Math.sin(a) * km) / 111.32];
  };
  it('runs west from under the model past the +200 m coast, widening at the sea', () => {
    for (const n of [5, 10]) {
      const water = estuaryRibbon(n).filter((s) => s.band === 'water');
      expect(water.length).toBe(n);
      const lons = (q: Array<[number, number]>) => q.map((p) => p[0]);
      expect(Math.max(...lons(water[0].ring))).toBeLessThan(-11.396); // starts west of the centre
      expect(Math.min(...lons(water[n - 1].ring))).toBeLessThan(RAISED_COAST.lon); // ends past the coast
      expect(water[n - 1].alpha).toBeLessThan(water[0].alpha / 2); // fades into the sea
    }
    expect(RIBBON_START_KM * 100).toBeLessThan(PLAIN_R); // begins hidden under the model
  });
  it('arrives at the measured coast point', () => {
    const [lon, lat] = lonLatOf(COAST_KM);
    expect(lon).toBeCloseTo(RAISED_COAST.lon, 3);
    expect(lat).toBeCloseTo(RAISED_COAST.lat, 3);
  });
  it('bends like a river, not a ruler, and never doubles back', () => {
    const across = (km: number) => Math.sin(waterwayAngle(km)) * km;
    const slopes = Array.from({ length: 380 }, (_, i) => (across(3 + i / 2 + 0.05) - across(3 + i / 2)) / 0.05);
    const turns = slopes.filter((s, i) => i > 0 && Math.sign(s - 0.067) !== Math.sign(slopes[i - 1] - 0.067)).length;
    expect(turns).toBeGreaterThan(5);
    expect(Math.max(...slopes.map(Math.abs))).toBeLessThan(1);
  });
  it('changes width smoothly: canal, lagoon, narrow reach, funnel', () => {
    for (let km = 2; km < COAST_KM; km += 0.1) {
      expect(waterwayWidth(km + 0.1) / waterwayWidth(km)).toBeGreaterThan(0.95);
      expect(waterwayWidth(km + 0.1) / waterwayWidth(km)).toBeLessThan(1.09);
    }
    expect(waterwayWidth(45)).toBeLessThan(waterwayWidth(13.5) / 5);
    expect(waterwayWidth(COAST_KM)).toBeGreaterThan(waterwayWidth(45) * 10);
  });
});

describe('the remodelled city', () => {
  const build = (lite: boolean) => {
    const group = new THREE.Group();
    buildAtlantis(group, { lite });
    const box = new THREE.Box3().setFromObject(group);
    return { group, box, size: box.getSize(new THREE.Vector3()) };
  };
  const full = build(false), lite = build(true);

  it('climbs in steps from the water to the temple', () => {
    const heights = [0, LEVELS.quay, LEVELS.land2.terrace, LEVELS.land2.top, LEVELS.land1.top, LEVELS.island.middle, LEVELS.island.step, LEVELS.island.summit];
    expect([...heights].sort((a, b) => a - b)).toEqual(heights);
    expect(full.box.max.y).toBeGreaterThan(LEVELS.island.summit + 8); // the temple stands clear above
  });
  it('full and lite take the same footprint, so both stand at true scale', () => {
    for (const { size, box } of [full, lite]) {
      expect(Math.abs((Math.max(size.x, size.z) * 10) / fitFor('Atlantis', 'rings').widthM - 1)).toBeLessThan(0.002);
      expect(box.min.y).toBeCloseTo(-FOUNDATION);
    }
  });
  it('is coursed in red, white and black stone, with the clad walls', () => {
    for (const { group } of [full, lite]) {
      const names = group.children.map((c) => c.name);
      for (const n of ['red', 'white', 'black', 'brass', 'tin', 'orichalcum', 'silver', 'gold']) expect(names).toContain(`atlantis-${n}`);
      expect(group.children.length).toBeLessThan(45); // draw calls
    }
  });
  it('fades to nothing at its edge: no hard rim on the desert', () => {
    for (const { group } of [full, lite]) {
      const mesh = (n: string) => group.children.find((c) => c.name === n) as THREE.Mesh;
      for (const n of ['atlantis-land-fade', 'atlantis-canal-fade']) {
        const p = mesh(n).geometry.getAttribute('position'), c = mesh(n).geometry.getAttribute('color');
        expect(c.itemSize).toBe(4);
        for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i), p.getZ(i)) > PLAIN_R - 0.5) expect(c.getW(i)).toBe(0);
      }
      const solid = mesh('atlantis-land').geometry.getAttribute('position');
      for (let i = 0; i < solid.count; i++) expect(Math.hypot(solid.getX(i), solid.getZ(i))).toBeLessThan(PLAIN_R - 100);
    }
  });
  it('has no broken geometry', () => {
    for (const { group } of [full, lite]) group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      for (const k of ['position', 'normal']) {
        const bad = (o.geometry.getAttribute(k).array as Float32Array).findIndex((v) => !Number.isFinite(v));
        expect(bad, `${o.name} ${k}`).toBe(-1);
      }
    });
  });
  it('the canal leaves the harbour due west at Plato’s width, then widens', () => {
    const r = ATLANTIS_RINGS.water3[1];
    expect(canalAngle(r)).toBeCloseTo(Math.PI / 2);
    expect(canalHalf(r) * 2).toBeCloseTo(CANAL_W);
    expect(canalHalf(1100)).toBeGreaterThan(canalHalf(r) * 10);
  });
  it('the flood drowns the rings, then all but the temple’s finials', () => {
    expect(floodHeight(0.16)).toBe(0);
    expect(floodHeight(1.7)).toBeGreaterThan(LEVELS.land1.top);
    expect(floodHeight(1.7)).toBeLessThan(full.box.max.y);
    expect(full.box.max.y - floodHeight(3.1)).toBeGreaterThan(0);
    expect(full.box.max.y - floodHeight(3.1)).toBeLessThan(3.5);
  });
});
