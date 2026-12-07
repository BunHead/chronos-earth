import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stageFor, buildStages } from './stageTable';

// The Seven Wonders and the Great Wall tour (Dec 2026): every Wonder and the
// Wall, each stop dated, and several stops per Wonder so its stages show.
type Step = { year?: number; lon: number; lat: number; altitude?: number; title: string; text: string };
const all = JSON.parse(readFileSync('public/data/tours.json', 'utf8')) as { tours: Array<{ id: string; title: string; steps: Step[] }> };
const tour = all.tours.find((t) => t.id === 'wonders-and-wall')!;
const near = (s: Step, lon: number, lat: number) => Math.abs(s.lon - lon) < 0.01 && Math.abs(s.lat - lat) < 0.01;

// Where each stands on the globe (globeModels.ts / the pins), and its stage files.
const SITES = {
  giza: { lon: 31.13421, lat: 29.97917 },
  pharos: { lon: 29.8856, lat: 31.2139, model: 'pharos', built: -280 },
  zeus: { lon: 21.63, lat: 37.6379, model: 'zeus-statue', built: -435 },
  artemis: { lon: 27.3639, lat: 37.9497 },
  mausoleum: { lon: 27.4241, lat: 37.038, model: 'mausoleum', built: -350 },
  colossus: { lon: 28.2278, lat: 36.451, model: 'colossus', built: -280 },
  gardens: { lon: 44.4209, lat: 32.5424, model: 'hanging-gardens', built: -600 },
  wall: { lon: 116.0, lat: 40.355 },
} as const;

describe('the Seven Wonders and the Great Wall tour', () => {
  it('exists, with a stop at all seven Wonders and the Great Wall', () => {
    expect(tour).toBeTruthy();
    for (const [k, p] of Object.entries(SITES)) expect(tour.steps.some((s) => near(s, p.lon, p.lat)), k).toBe(true);
  });

  it('gives every stop a year and a short caption with a date', () => {
    for (const s of tour.steps) {
      expect(typeof s.year, s.title).toBe('number');
      expect(s.text, s.title).toMatch(/\d{3,4}/);
      expect(s.text.length, s.title).toBeLessThan(330);
    }
    expect(new Set(tour.steps.map((s) => s.title)).size).toBe(tour.steps.length); // the dots are keyed by title
  });

  it('comes close enough to see the 3D models (they appear below 80 km)', () => {
    for (const s of tour.steps.slice(1)) expect(s.altitude!, s.title).toBeLessThan(80_000);
  });

  it('shows each rebuilt Wonder in more than one of its dated stages', () => {
    for (const k of ['pharos', 'zeus', 'mausoleum', 'colossus'] as const) {
      const p = SITES[k];
      const stops = tour.steps.filter((s) => near(s, p.lon, p.lat));
      const stages = new Set(stops.map((s) => stageFor(p.model, p.built, s.year!).suffix));
      expect(stages.size, k).toBeGreaterThanOrEqual(3);
    }
    const g = SITES.gardens;
    expect(new Set(tour.steps.filter((s) => near(s, g.lon, g.lat)).map((s) => stageFor(g.model, g.built, s.year!).suffix)).size).toBe(2);
    // Giza: Khufu's pyramid rising (its build stages come from builtYear and buildYears).
    const khufu = buildStages(-2566, 23);
    const first = tour.steps.find((s) => near(s, SITES.giza.lon, SITES.giza.lat))!;
    let suffix = khufu[0].suffix;
    for (const st of khufu) if (first.year! >= st.from) suffix = st.suffix;
    expect(suffix).toMatch(/^-b/);
  });

  it('labels the Hanging Gardens a representation', () => {
    const g = SITES.gardens;
    for (const s of tour.steps.filter((x) => near(x, g.lon, g.lat))) expect(s.title).toMatch(/representation/i);
  });

  it('puts the Nineveh stop before Babylon\'s, so the Gardens beat does not jump back in time', () => {
    const at = (t: string) => tour.steps.findIndex((s) => s.title.startsWith(t));
    const n = at('Sennacherib'), b = at('The Hanging Gardens of Babylon');
    expect(n).toBeGreaterThan(-1);
    expect(n).toBeLessThan(b);
    expect(tour.steps[n].year!).toBeLessThanOrEqual(tour.steps[b].year!);
    expect(tour.steps[n].year!).toBeLessThanOrEqual(-640);
    expect(tour.steps[n].year!).toBeGreaterThanOrEqual(-700);
  });

  it('goes west across the Mediterranean, then east to Babylon and China', () => {
    const order = ['giza', 'pharos', 'zeus', 'artemis', 'mausoleum', 'colossus', 'gardens', 'wall'] as const;
    const firstAt = order.map((k) => tour.steps.findIndex((s) => near(s, SITES[k].lon, SITES[k].lat)));
    expect([...firstAt].sort((a, b) => a - b)).toEqual(firstAt);
  });
});
