import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import Tours from '../components/Tours';
import type { Tour } from './types';

// Two guided journeys with sources and licences (Dec 2026): "Palaces and Temples
// of Asia" (the pins added by Gaps H1) and "The Silk Road".
const { tours } = JSON.parse(readFileSync('public/data/tours.json', 'utf8')) as { tours: Tour[] };
const { events } = JSON.parse(readFileSync('public/data/imported/events.json', 'utf8')) as {
  events: Array<{ id: string; startYear: number; lat: number; lon: number }>;
};
const JOURNEYS = ['palaces-temples-asia', 'silk-road'];
const noop = () => {};

describe('guided journeys: the data', () => {
  it('both journeys exist, with unique ids and stop titles (the progress dots are keyed by title)', () => {
    expect(new Set(tours.map((t) => t.id)).size).toBe(tours.length);
    for (const id of JOURNEYS) {
      const t = tours.find((x) => x.id === id)!;
      expect(t, id).toBeTruthy();
      expect(new Set(t.steps.map((s) => s.title)).size).toBe(t.steps.length);
    }
  });

  it('gives every stop a year, a short plain caption with a date, and a place on the globe', () => {
    for (const id of JOURNEYS) {
      for (const s of tours.find((x) => x.id === id)!.steps) {
        expect(typeof s.year, s.title).toBe('number');
        // A date, or (where the source gives none, as at Kashgar) its span in words.
        expect(s.text, s.title).toMatch(/\d{3,4}|thousands of years/);
        expect(s.text.length, s.title).toBeLessThan(330);
        expect(Math.abs(s.lat)).toBeLessThanOrEqual(90);
        expect(Math.abs(s.lon)).toBeLessThanOrEqual(180);
      }
    }
  });

  it('cites a source with a licence for every stop that states facts, and lists the journey\'s sources', () => {
    for (const id of JOURNEYS) {
      const t = tours.find((x) => x.id === id)!;
      for (const s of t.steps.slice(1)) {
        expect(s.source?.url, s.title).toMatch(/^https:\/\//);
        expect(s.source?.licence, s.title).toBeTruthy();
      }
      expect(t.sources?.length).toBeGreaterThan(0);
      for (const s of t.sources!) {
        expect(s.url).toMatch(/^https:\/\//);
        expect(s.licence).toBeTruthy();
      }
    }
  });

  it('calls the Asia years milestones (not all building dates) and names Samarkand as the UNESCO property', () => {
    const t = tours.find((x) => x.id === 'palaces-temples-asia')!;
    expect(t.steps[0].text).toMatch(/milestone/);
    expect(t.steps[0].text).not.toMatch(/were built between/);
    expect(t.steps.find((s) => s.title === 'The Registan, Samarkand')!.text).toMatch(/Part of the UNESCO World Heritage Site of Samarkand \(2001\)/);
  });

  it('flies each Asia stop to its pin, at a year when the pin is on the globe', () => {
    const PINS: Record<string, string> = {
      'Hampi, India': 'cur-hampi',
      'Gyeongbokgung, Seoul': 'cur-gyeongbokgung',
      'Kinkaku-ji, Kyoto': 'cur-kinkaku-ji',
      'The Registan, Samarkand': 'cur-registan',
      'Potala Palace, Lhasa': 'cur-potala-palace',
      'The Summer Palace, Beijing': 'cur-summer-palace',
      'Hwaseong Fortress, Suwon': 'cur-hwaseong-fortress',
    };
    const t = tours.find((x) => x.id === 'palaces-temples-asia')!;
    expect(t.steps.length).toBe(Object.keys(PINS).length + 1);
    let last = -Infinity;
    for (const s of t.steps.slice(1)) {
      const pin = events.find((e) => e.id === PINS[s.title])!;
      expect(pin, s.title).toBeTruthy();
      expect(s.lat).toBeCloseTo(pin.lat, 4);
      expect(s.lon).toBeCloseTo(pin.lon, 4);
      expect(s.year!, s.title).toBeGreaterThanOrEqual(pin.startYear);
      expect(s.year!, 'oldest first').toBeGreaterThanOrEqual(last);
      last = s.year!;
    }
  });
});

describe('guided journeys: the tour card (WCAG 2.2 AA)', () => {
  const silk = tours.find((x) => x.id === 'silk-road')!;

  it("shows each stop's source as a link that says it opens a new tab, with its licence", () => {
    const html = renderToStaticMarkup(createElement(Tours, { active: silk, step: 1, onStep: noop, onExit: noop }));
    expect(html).toContain('<p class="tour-source">Source: <a href="https://en.wikipedia.org/wiki/Zhang_Qian"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('<span class="sr-only"> (opens in a new tab)</span>');
    expect(html).toContain('CC BY-SA 4.0');
    expect(html).not.toContain('Sources for this journey'); // only on the last stop
  });

  it('lists the journey\'s sources on its last stop', () => {
    const html = renderToStaticMarkup(createElement(Tours, { active: silk, step: silk.steps.length - 1, onStep: noop, onExit: noop }));
    expect(html).toContain('<h4>Sources for this journey</h4>');
    for (const s of silk.sources!) expect(html).toContain(`href="${s.url}"`);
  });

  it('keeps the card on screen at any size: it scrolls, and goes to the top on short screens (1.4.10, 2.4.11)', () => {
    const css = readFileSync('src/styles.css', 'utf8');
    const card = css.slice(css.indexOf('.tour-card {'), css.indexOf('}', css.indexOf('.tour-card {')));
    expect(card).toMatch(/max-height: calc\(100dvh - var\(--timeline-height\) - 88px\)/);
    expect(card).toMatch(/overflow-y: auto/);
    const short = css.indexOf('@media (max-height: 520px) {\n  .tour-card {');
    expect(short).toBeGreaterThan(-1);
    expect(css.slice(short, css.indexOf('}', short))).toMatch(/top: 8px;\s+bottom: auto;\s+max-height: calc\(100vh - 16px\)/);
    const html = renderToStaticMarkup(createElement(Tours, { active: silk, step: 0, onStep: noop, onExit: noop }));
    expect(html).toContain('<div class="tour-card" role="region" aria-label="Tour: The Silk Road">');
  });

  it('gives the source links the skin-aware focus ring and a 24 px target', () => {
    const css = readFileSync('src/styles.css', 'utf8');
    const ring = css.indexOf('.tour-source a:focus-visible,\n.tour-sources a:focus-visible {');
    expect(ring).toBeGreaterThan(-1);
    expect(css.slice(ring, css.indexOf('}', ring))).toMatch(/outline-color: var\(--text\)/);
    const link = css.indexOf('.tour-source a,\n.tour-sources a {');
    expect(css.slice(link, css.indexOf('}', link))).toMatch(/min-height: 24px/);
  });
});
