import { describe, expect, it } from 'vitest';
import {
  basinM, chuteM, citySinkM, crestM, DELUGE_END, DELUGE_STAGES, DELUGE_VIEWS, frontKm, lakeFill, mudAt, restOf, stageAt, stageForYear, surgeKm, surgeM, yearForStage,
} from './atlantisDeluge';
import { advance, moving, pause, play, scrubTo, START, stepTo, STILL_SECONDS } from './atlantisPlayhead';
import { ATLANTIS_CENTRE, atlantisInView, chuteRibbons, CITY_KM, curve, OUTFLOW_KM } from './atlantisVision';
import { CITY_UNIT_M } from './atlantisCityShader';
import { CHUTE_FALLS, CHUTES } from './atlantisChutes';
import { FALLS, OUTFLOW, RIVERS, type Km } from './atlantisTerrain';
import { COURSE_M, OUTFLOW_M, RELIEF_M } from './atlantisDelugeTerrain';
import { floodPart, reliefAt, toGlb, torrentPart, wreckage } from './atlantisDelugeScene';
import { yearsBPToYear, yearToYearsBP } from './timeScale';
import * as THREE from 'three';
import { buildAtlantis, UNIT_M } from '../components/atlantisCity';
import { returnSky } from '../components/useAtlantisDeluge';

const range = (a: number, b: number, d: number) => Array.from({ length: Math.round((b - a) / d) + 1 }, (_, i) => a + i * d);

describe('the timeline and the six stages', () => {
  it('scrubbing 9600 to 9598 BCE passes every stage once, in order', () => {
    const seen = range(-9601, -9597, 0.01).map(stageForYear);
    expect([...new Set(seen)]).toEqual([0, 1, 2, 3, 4, 5]);
    for (let i = 1; i < seen.length; i++) expect(seen[i]).toBeGreaterThanOrEqual(seen[i - 1]);
  });
  it('always shows the year its stage belongs to', () => {
    for (const y of range(-9600.4, -9597.6, 0.013)) expect(DELUGE_STAGES[stageForYear(y)].year).toBe(Math.round(y));
  });
  it('a stage and its place on the timeline agree both ways, through the slider’s own units', () => {
    for (let i = 0; i < DELUGE_END; i++) expect(stageForYear(yearsBPToYear(yearToYearsBP(yearForStage(i))))).toBe(i);
  });
  it('any other year is before it or after it', () => {
    expect(stageForYear(-20000)).toBe(0);
    expect(stageForYear(2026)).toBe(5);
  });
  it('every stage rests inside itself', () => {
    for (let i = 0; i < DELUGE_END; i++) expect(stageAt(restOf(i))).toBe(i);
  });
});

describe('the water comes from the north and leaves by the south-west', () => {
  const ps = range(0, DELUGE_END, 0.02);
  it('the wave only ever moves south', () => {
    for (let i = 1; i < ps.length; i++) expect(frontKm(ps[i])).toBeLessThanOrEqual(frontKm(ps[i - 1]) + 1e-9);
    expect(frontKm(1.9)).toBeGreaterThan(20); // still behind the ridge at the breach
    expect(frontKm(3)).toBeCloseTo(9); // at the outer moat when stage 3 ends
    expect(frontKm(3.9)).toBeLessThan(-CITY_KM); // right across the city
  });
  it('the surge runs from the city to the sea, never inland, and only after the hit', () => {
    for (let i = 1; i < ps.length; i++) expect(surgeKm(ps[i])).toBeGreaterThanOrEqual(surgeKm(ps[i - 1]) - 1e-9);
    expect(surgeKm(3.9)).toBeCloseTo(CITY_KM);
    expect(surgeM(3.9)).toBe(0);
    expect(surgeKm(5)).toBeCloseTo(OUTFLOW_KM);
    // …and the channel itself runs south-west, then west.
    expect(OUTFLOW[0][0]).toBeLessThan(0);
    expect(OUTFLOW[0][1]).toBeLessThan(0);
    expect(OUTFLOW[OUTFLOW.length - 1][0]).toBeLessThan(-150);
  });
  it('is calm at the start and still at the end', () => {
    for (const f of [crestM, basinM, chuteM, surgeM, citySinkM, mudAt]) expect(f(0)).toBe(0);
    expect(lakeFill(0)).toBe(1);
    for (const f of [crestM, chuteM, surgeM, lakeFill]) expect(f(DELUGE_END)).toBeCloseTo(0);
    expect(mudAt(DELUGE_END)).toBeCloseTo(1);
  });
  it('leaves only the temple’s tip above the shoal', () => {
    const group = new THREE.Group();
    buildAtlantis(group, { lite: true });
    const top = new THREE.Box3().setFromObject(group).max.y * UNIT_M - citySinkM(DELUGE_END);
    expect(top - basinM(DELUGE_END)).toBeGreaterThan(30);
    expect(top - basinM(DELUGE_END)).toBeLessThan(90);
  });
  it('never has water of negative depth', () => {
    for (const p of ps) for (const f of [crestM, basinM, chuteM, surgeM, lakeFill, citySinkM]) expect(f(p)).toBeGreaterThanOrEqual(-1e-9);
  });
});

describe('the sky of each stage', () => {
  it('follows the storm in, and out again', () => {
    expect(DELUGE_STAGES.map((s) => s.sky.cloud)).toEqual([0.1, 0.9, 0.95, 1, 0.75, 0.65]);
    expect(DELUGE_STAGES.map((s) => s.rain)).toEqual([false, true, true, true, true, false]);
    expect(DELUGE_STAGES.map((s) => s.lightning)).toEqual([false, true, true, true, false, false]);
    for (const s of DELUGE_STAGES) expect(s.sky.temperature).toBeGreaterThan(0); // rain, never snow
    expect(DELUGE_VIEWS.length).toBe(DELUGE_END);
  });
  it('gives back what the visitor had, but not over their own changes', () => {
    const had = { cloud: 0.15, temperature: 18, solarHours: 7, auto: true };
    const wrote = { cloud: 0.95, temperature: 17, solarHours: 11, auto: false };
    expect(returnSky({ ...wrote, moonPhase: 0.5 }, wrote, had)).toEqual({ ...had, moonPhase: 0.5 });
    expect(returnSky({ ...wrote, cloud: 0.3 }, wrote, had)).toEqual({ ...had, cloud: 0.3 });
  });
  it('shows from street level and from the air, but not from orbit or elsewhere', () => {
    expect(atlantisInView(3, ATLANTIS_CENTRE)).toBe(true);
    expect(atlantisInView(3, { lat: ATLANTIS_CENTRE.lat - 0.5, lon: ATLANTIS_CENTRE.lon + 0.25 })).toBe(true);
    expect(atlantisInView(2, ATLANTIS_CENTRE)).toBe(false);
    expect(atlantisInView(3, { lat: 51.5, lon: 0 })).toBe(false);
  });
});

describe('the playhead', () => {
  const watch = (s = play(START), still = false, dt = 0.1) => {
    const stages = [stageAt(s.p)];
    let time = 0;
    while (moving(s) && time < 200) { s = advance(s, dt, still); time += dt; if (stageAt(s.p) !== stages[stages.length - 1]) stages.push(stageAt(s.p)); }
    return { s, stages, time };
  };
  it('plays all six stages through, then can be replayed', () => {
    const { s, stages, time } = watch();
    expect(stages).toEqual([0, 1, 2, 3, 4, 5]);
    expect(s.mode).toBe('ended');
    expect(time).toBeCloseTo(DELUGE_STAGES.reduce((a, x) => a + x.seconds, 0), -1);
    expect(play(s)).toMatchObject({ p: 0, mode: 'playing' });
  });
  it('pauses where it is and goes on from there', () => {
    let s = play(START);
    for (let i = 0; i < 80; i++) s = advance(s, 0.1, false);
    const held = pause(s);
    expect(moving(held)).toBe(false);
    expect(advance(held, 1, false).p).toBe(s.p);
    expect(play(held).p).toBe(s.p);
  });
  it('a stage button plays that stage and stops in it', () => {
    for (let i = 0; i < DELUGE_END; i++) {
      const { s, stages } = watch(stepTo(START, i, false));
      expect(s.p).toBe(restOf(i));
      expect(stages[stages.length - 1]).toBe(i);
    }
    expect(stageAt(stepTo({ ...START, p: 5 }, 2, false).p)).toBe(2); // back: from its own start
  });
  it('a jump along the timeline still passes the stages between', () => {
    expect(watch(scrubTo(START, 5)).stages).toEqual([0, 1, 2, 3, 4, 5]);
    expect(watch(scrubTo({ ...START, p: 6 }, 0)).stages).toEqual([5, 4, 3, 2, 1, 0]);
  });
  it('with reduced motion shows six still pictures and nothing between', () => {
    let s = play(START);
    const seen = new Set([s.p]);
    let time = 0;
    while (moving(s)) { s = advance(s, 0.1, true); seen.add(s.p); time += 0.1; }
    expect([...seen]).toEqual(range(0, 5, 1).map(restOf));
    expect(time).toBeCloseTo(6 * STILL_SECONDS, -1);
    expect(advance(scrubTo(START, 3), 0.01, true).p).toBe(restOf(3));
    expect(moving(stepTo(START, 3, true))).toBe(false);
  });
});

describe('the braided chutes', () => {
  const nearest = (p: Km, line: readonly Km[]) => Math.min(...line.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1])));
  it('leave the crest between the westernmost and the central northern river', () => {
    const west = FALLS.find((f) => f.river === 'northwest')!.steps[0][0], centre = FALLS.find((f) => f.river === 'north')!.steps[0][0];
    expect(CHUTE_FALLS.length).toBeGreaterThanOrEqual(6);
    for (const f of CHUTE_FALLS) {
      expect(f.steps[0][0]).toBeGreaterThan(west);
      expect(f.steps[0][0]).toBeLessThan(centre);
      expect(f.steps[0][2] - f.steps[f.steps.length - 1][2], f.river).toBeGreaterThan(80); // a real drop
      for (let i = 1; i < f.steps.length; i++) expect(f.steps[i][2]).toBeLessThanOrEqual(f.steps[i - 1][2]);
    }
  });
  it('run down into the northern rivers, braiding on the fan', () => {
    const rivers = Object.values(RIVERS).flatMap((r) => curve(r, 4));
    for (const [k, line] of Object.entries(CHUTES)) {
      const end = line[line.length - 1];
      const into = k.startsWith('braid') ? Object.entries(CHUTES).filter(([o]) => o !== k).flatMap(([, l]) => curve(l, 4)) : rivers;
      expect(nearest(end, into), k).toBeLessThan(0.6);
      expect(end[1], k).toBeLessThan(line[0][1]); // southward
    }
    expect(chuteRibbons().filter((r) => r.band === 'white').length).toBe(CHUTE_FALLS.length);
  });
});

describe('the flood’s own geometry', () => {
  it('has ground for every point it runs over', () => {
    expect(OUTFLOW_M.length).toBe(OUTFLOW.length);
    for (const [k, c] of Object.entries(CHUTES)) expect(COURSE_M[k].length, k).toBe(c.length);
    for (const k of ['north', 'northFeeder', 'northwest', 'northNorthwest', 'northNortheast']) expect(COURSE_M[k].length, k).toBe(RIVERS[k].length);
    expect(new Set(RELIEF_M.map((r) => r.length)).size).toBe(1);
    expect(reliefAt(0, 25)).toBeGreaterThan(reliefAt(0, 13) + 100); // the escarpment
    expect(CITY_UNIT_M).toBe(UNIT_M);
  });
  it('makes sound, small meshes', () => {
    for (const lite of [true, false]) {
      const parts = [floodPart(lite ? 0.7 : 0.35), torrentPart(lite), ...wreckage(6, 4).map((w) => w.part)];
      for (const { name, index, attrs } of parts) {
        const n = attrs.POSITION.data.length / 3;
        for (const [k, a] of Object.entries(attrs)) {
          expect(a.data.length / a.size, `${name} ${k}`).toBe(n);
          expect(a.data.every(Number.isFinite), `${name} ${k}`).toBe(true);
        }
        expect(Math.max(...index.slice(0, 5000)), name).toBeLessThan(n);
        expect(index.every((i) => i >= 0 && i < n), name).toBe(true);
      }
      const glb = toGlb(parts), v = new DataView(glb.buffer);
      expect(v.getUint32(0, true)).toBe(0x46546c67);
      expect(v.getUint32(8, true)).toBe(glb.length);
      expect(glb.length).toBeLessThan(lite ? 600_000 : 1_500_000);
      const json = JSON.parse(new TextDecoder().decode(glb.subarray(20, 20 + v.getUint32(12, true))));
      expect(json.nodes.length).toBe(parts.length);
    }
  });
});
