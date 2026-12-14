/**
 * The evidence label (EvidenceLabel.tsx): keyboard-operable, named for screen
 * readers, text not colour alone, and a 3:1 focus ring on the panel in every
 * skin (WCAG 2.2 AA 1.4.11), with its text at 4.5:1 (1.4.3).
 */
import { describe, it, expect } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import EvidenceLabel from './EvidenceLabel';
import type { Evidence } from '../lib/evidence';

const evidence: Evidence = {
  level: 'debated',
  label: 'Debated',
  why: 'Dated by tradition, not by records made at the time.',
  date: 'Uncertain: see the notes below.',
  place: 'From Wikidata, to about 10 km.',
  source: { label: 'Wikipedia: Moses', url: 'https://en.wikipedia.org/wiki/Moses' },
};

describe('evidence label: markup', () => {
  const html = renderToStaticMarkup(createElement(EvidenceLabel, { evidence }));

  it('is a native disclosure (keyboard and screen reader for free)', () => {
    expect(html).toMatch(/<details[^>]*><summary[^>]*>/);
    expect(html).toContain('<span class="sr-only">Evidence: </span>');
    expect(html).toContain('Debated');
    expect(html).toContain('Why?');
  });

  it('shows the label in words with a decorative shape, and the reason, date and point inside', () => {
    expect(html).toMatch(/<span class="evidence-mark" aria-hidden="true">◇<\/span>Debated/);
    expect(html).toContain('Dated by tradition');
    expect(html).toContain('Map point:');
  });

  it('links its source, saying it opens a new tab', () => {
    expect(html).toContain('href="https://en.wikipedia.org/wiki/Moses"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('Source: Wikipedia: Moses<span class="sr-only"> (opens in a new tab)</span>');
  });

  it('has no source link when there is no source', () => {
    const bare = renderToStaticMarkup(createElement(EvidenceLabel, { evidence: { ...evidence, source: undefined } }));
    expect(bare).not.toContain('<a ');
  });
});

// ---- colours: the same approach as infoSourceFocus.test.ts ----
const css = readFileSync('src/styles.css', 'utf8');
type RGBA = [number, number, number, number];
const parse = (v: string): RGBA => {
  const hex = /^#([0-9a-f]{6})$/i.exec(v.trim());
  if (hex) return [0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16)).concat(1) as RGBA;
  const rgba = /^rgba?\(([^)]+)\)$/.exec(v.trim());
  if (!rgba) throw new Error(`colour not understood: ${v}`);
  const [r, g, b, a = '1'] = rgba[1].split(',').map((x) => x.trim());
  return [+r, +g, +b, +a];
};
const over = ([r, g, b, a]: RGBA, [R, G, B]: RGBA): RGBA => [r * a + R * (1 - a), g * a + G * (1 - a), b * a + B * (1 - a), 1];
const lum = ([r, g, b]: RGBA) => {
  const c = (x: number) => ((x /= 255) <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
  return 0.2126 * c(r) + 0.7152 * c(g) + 0.0722 * c(b);
};
const ratio = (x: RGBA, y: RGBA) => {
  const [hi, lo] = [lum(x), lum(y)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
};
const blocks = (): [string, string][] => {
  const out: [string, string][] = [['default', css.slice(css.indexOf(':root {'), css.indexOf('}', css.indexOf(':root {')))]];
  for (const m of css.matchAll(/:root\[data-skin='([a-z-]+)'\] \{([^}]*)\}/g)) out.push([m[1], m[2]]);
  return out;
};
const prop = (block: string, name: string) => new RegExp(`${name}:\\s*([^;]+);`).exec(block)?.[1];

describe('evidence label: colours in every skin (WCAG 2.2 AA)', () => {
  it('uses the skin text colour for its keyboard focus ring', () => {
    const at = css.indexOf('.evidence-summary:focus-visible,\n.evidence-source:focus-visible {');
    expect(at).toBeGreaterThan(-1);
    expect(css.slice(at, css.indexOf('}', at))).toMatch(/outline-color: var\(--text\)/);
  });

  it('keeps its text at 4.5:1 and its ring at 3:1 on the panel in every skin', () => {
    const base = blocks()[0][1];
    const seen: string[] = [];
    for (const [skin, block] of blocks()) {
      const bg = parse(prop(block, '--bg') ?? prop(base, '--bg')!);
      const panel = over(parse(prop(block, '--panel') ?? prop(base, '--panel')!), bg);
      const text = parse(prop(block, '--text') ?? prop(base, '--text')!);
      const dim = over(parse(prop(block, '--text-dim') ?? prop(base, '--text-dim')!), panel);
      expect(ratio(text, panel), `${skin} text`).toBeGreaterThanOrEqual(4.5);
      expect(ratio(dim, panel), `${skin} text-dim`).toBeGreaterThanOrEqual(4.5);
      seen.push(skin);
    }
    expect(seen).toContain('atlas');
  });
});
