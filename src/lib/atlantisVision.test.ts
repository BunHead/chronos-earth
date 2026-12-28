import { describe, expect, it } from 'vitest';
import { ATLANTIS_CENTRE, atlantisSeaSteps, ATLANTIS_SEA_M, CANAL_BEARING, CITY_KM, COAST_KM, curve, estuaryRibbon, OUTFLOW_KM, RAISED_COAST, riverRibbons, toLonLat, waterwayWidth } from './atlantisVision';
import { FALLS, OUTFLOW, RIVERS, type Km } from './atlantisTerrain';
import * as THREE from 'three';
import { ATLANTIS_RINGS, buildAtlantis, CANAL_W, canalAngle, canalHalf, FOUNDATION, floodHeight, LEVELS, PLAIN_R, UNIT_M } from '../components/atlantisCity';
import { buildAtlantisFalls, FALLS_FOOT, toModel } from '../components/atlantisFalls';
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

const km = (units: number) => (units * UNIT_M) / 1000;

describe("the rings, fitted to the Richat's own ridges", () => {
  it('are 16 km across, with the outer land ring on the great inner ridge', () => {
    expect(km(ATLANTIS_RINGS.water3[1]) * 2).toBeCloseTo(16);
    const [a, b] = ATLANTIS_RINGS.land2.map(km);
    expect(a).toBeLessThan(5.75); // the ridge stands above 420 m from 5.75 km…
    expect(b).toBeGreaterThan(6.5); // …its crest is 6.5 km out
  });
  it('leave no gap between one ring and the next', () => {
    const r = Object.values(ATLANTIS_RINGS);
    for (let i = 1; i < r.length; i++) expect(r[i][0]).toBe(r[i - 1][1]);
  });
});

describe('the waters follow the real ground', () => {
  const dist = (p: Km) => Math.hypot(p[0], p[1]);
  const bearing = (p: Km) => ((Math.atan2(p[0], p[1]) * 180) / Math.PI + 360) % 360;
  const at = (lat: number, lon: number): Km => [(lon - ATLANTIS_CENTRE.lon) * 111.32 * Math.cos((ATLANTIS_CENTRE.lat * Math.PI) / 180), (lat - ATLANTIS_CENTRE.lat) * 111.32];
  const line = curve(OUTFLOW);
  const nearest = (p: Km) => Math.min(...line.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1])));

  it('the outflow leaves by the south-west groove', () => {
    expect(CANAL_BEARING).toBeGreaterThanOrEqual(220);
    expect(CANAL_BEARING).toBeLessThanOrEqual(230);
    for (const p of line.filter((q) => dist(q) < 12)) expect(Math.abs(bearing(p) - CANAL_BEARING)).toBeLessThan(1.5);
  });
  it('runs down the east side of the mesa, round its tip, then west', () => {
    // The mesa: 20.93–21.06°N, its eastern edge near 11.56°W.
    for (const p of line.filter((q) => dist(q) < 40 && q[1] < -7 && q[1] > -23)) expect(p[0]).toBeGreaterThan(at(21, -11.565)[0]);
    const turnPoint = line.find((p) => p[0] < at(21, -11.6)[0])!;
    expect(ATLANTIS_CENTRE.lat + turnPoint[1] / 111.32).toBeGreaterThan(20.65);
    expect(ATLANTIS_CENTRE.lat + turnPoint[1] / 111.32).toBeLessThan(20.85);
    // The old straight canal over the plateau is gone.
    expect(nearest(at(21.12, -11.7))).toBeGreaterThan(20);
  });
  it('arrives at the measured coast point', () => {
    const [lon, lat] = toLonLat(OUTFLOW[OUTFLOW.length - 1]);
    expect(lon).toBeCloseTo(RAISED_COAST.lon, 1);
    expect(lat).toBeCloseTo(RAISED_COAST.lat, 1);
    expect(OUTFLOW_KM).toBeGreaterThan(COAST_KM);
  });
  it('is Nile-wide outside the ridges: 0.8 to 2 km, then flaring to the coast', () => {
    for (let k = 12.5; k <= OUTFLOW_KM - 60; k += 1) {
      expect(waterwayWidth(k)).toBeGreaterThanOrEqual(0.8);
      expect(waterwayWidth(k)).toBeLessThanOrEqual(2);
    }
    for (let k = 8; k < OUTFLOW_KM; k += 0.5) {
      expect(waterwayWidth(k + 0.5)).toBeGreaterThanOrEqual(waterwayWidth(k)); // never narrows
      expect(waterwayWidth(k + 0.5) / waterwayWidth(k)).toBeLessThan(1.2);
    }
    expect(waterwayWidth(OUTFLOW_KM)).toBeGreaterThan(5);
  });
  it('the ribbon starts under the model and has no break between lengths', () => {
    for (const n of [6, 12]) {
      const water = estuaryRibbon(n).filter((s) => s.band === 'water');
      expect(water.length).toBe(n);
      const first = water[0].ring[0];
      expect(dist(at(first[1], first[0]))).toBeLessThan(km(PLAIN_R) - 3);
      for (let i = 1; i < n; i++) {
        const a = water[i - 1].ring, b = water[i].ring, half = a.length / 2;
        for (const [p, q] of [[a[half - 1], b[0]], [a[half], b[b.length - 1]]]) {
          const gap = Math.hypot(p[0] - q[0], p[1] - q[1]) * 104;
          expect(gap).toBeLessThan(i === n - Math.round(n * 0.3) ? 2 : 0.35); // the coast's own funnel may turn a little
        }
      }
      expect(water[n - 1].alpha).toBeLessThan(water[0].alpha / 2); // fades into the sea
    }
  });
  it('brings every northern river in, each with a real drop off the plateau', () => {
    const start = (k: string) => { const b = bearing(RIVERS[k][0]); return b > 180 ? b - 360 : b; };
    expect(Math.abs(start('north'))).toBeLessThan(10);
    expect(start('northNorthwest')).toBeLessThan(-5);
    expect(start('northwest')).toBeLessThan(-30);
    expect(start('northNortheast')).toBeGreaterThan(5);
    expect(start('farNortheast')).toBeGreaterThan(35);
    // The due-north river goes all the way in, to the outer moat.
    expect(dist(RIVERS.northFeeder[RIVERS.northFeeder.length - 1])).toBeCloseTo(CITY_KM, 0);
    for (const k of ['north', 'northwest', 'northNorthwest', 'northNortheast', 'farNortheast']) {
      const f = FALLS.find((x) => x.river === k)!;
      expect(f.steps[0][2] - f.steps[f.steps.length - 1][2], k).toBeGreaterThan(50);
      for (let i = 1; i < f.steps.length; i++) expect(f.steps[i][2]).toBeLessThanOrEqual(f.steps[i - 1][2]);
    }
    expect(riverRibbons().filter((r) => r.band === 'white').length).toBe(FALLS.length);
  });
  it('the falls stand in the city’s own frame and at its scale', () => {
    const z = toModel(Math.sin((CANAL_BEARING * Math.PI) / 180), Math.cos((CANAL_BEARING * Math.PI) / 180), 400);
    expect(z.z).toBeCloseTo(1000 / UNIT_M); // along the canal is +Z
    expect(z.x).toBeCloseTo(0);
    const g = new THREE.Group();
    buildAtlantisFalls(g);
    const box = new THREE.Box3().setFromObject(g), size = box.getSize(new THREE.Vector3());
    expect(box.min.y).toBeCloseTo(-FALLS_FOOT);
    expect(Math.abs((Math.max(size.x, size.z) * UNIT_M) / fitFor('Atlantis', 'atlantis-falls').widthM - 1)).toBeLessThan(0.002);
    expect(fitFor('Atlantis', 'atlantis-falls').facingDeg).toBe(180 - CANAL_BEARING);
    expect(fitFor('Atlantis', 'rings').facingDeg).toBe(180 - CANAL_BEARING);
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
  it('full and lite take the same footprint, so both stand at the same scale', () => {
    for (const { size, box } of [full, lite]) {
      expect(Math.abs((Math.max(size.x, size.z) * UNIT_M) / fitFor('Atlantis', 'rings').widthM - 1)).toBeLessThan(0.002);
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
      for (let i = 0; i < solid.count; i++) expect(Math.hypot(solid.getX(i), solid.getZ(i))).toBeLessThan(PLAIN_R - 60);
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
  it('a ship can sail from the canal through every ring to the citadel dock', () => {
    // Nothing solid may stand in the middle of the channel below mast height.
    const ray = new THREE.Raycaster();
    for (const { group } of [full, lite]) {
      group.updateMatrixWorld(true);
      const solid = group.children.filter((c) => !['wood', 'sail', 'red', 'paving'].includes(c.name.replace('atlantis-', '')));
      const walls = group.children.filter((c) => /-(white|black|brass|tin|orichalcum)$/.test(c.name));
      for (const x of [-4, 0, 4]) {
        ray.set(new THREE.Vector3(x, 5, PLAIN_R), new THREE.Vector3(0, 0, -1));
        ray.far = PLAIN_R - 37;
        expect(ray.intersectObjects(walls).map((h) => `${h.object.name} ${h.point.z.toFixed(1)}`)).toEqual([]);
      }
      // …and it is water, not land, under every ring on the way.
      for (const ring of [ATLANTIS_RINGS.land2, ATLANTIS_RINGS.land1]) {
        ray.set(new THREE.Vector3(5, 3, ring[0] + 3), new THREE.Vector3(0, -1, 0));
        ray.far = 10;
        expect(ray.intersectObjects(solid)[0]?.object.name).toBe('atlantis-channel');
      }
    }
  });
  it('a water gate towers over the channel at each ring', () => {
    for (const { group } of [full, lite]) for (const m of ['brass', 'tin', 'orichalcum']) {
      const p = (group.children.find((c) => c.name === `atlantis-${m}`) as THREE.Mesh).geometry.getAttribute('position');
      let over = 0;
      for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0 && Math.abs(p.getX(i)) < CANAL_W && p.getY(i) > 10) over++;
      expect(over, m).toBeGreaterThan(20);
    }
  });
  it('the canal leaves the harbour straight and wide enough for ships, then widens', () => {
    const r = ATLANTIS_RINGS.water3[1];
    expect(canalAngle(r)).toBeCloseTo(Math.PI / 2, 2);
    expect(canalHalf(r) * 2).toBeCloseTo(CANAL_W);
    expect(canalHalf(PLAIN_R)).toBeGreaterThan(canalHalf(r) * 1.5);
  });
  it('the flood drowns the rings, then all but the temple’s finials', () => {
    expect(floodHeight(0.16)).toBe(0);
    expect(floodHeight(1.7)).toBeGreaterThan(LEVELS.land1.top);
    expect(floodHeight(1.7)).toBeLessThan(full.box.max.y);
    expect(full.box.max.y - floodHeight(3.1)).toBeGreaterThan(0);
    expect(full.box.max.y - floodHeight(3.1)).toBeLessThan(3.5);
  });
});
