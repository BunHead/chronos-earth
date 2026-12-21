/**
 * The info panel's source links ("Source: ...", "Place data: ...") must show a
 * keyboard focus ring with at least 3:1 contrast against the panel in every
 * skin (WCAG 2.2 AA 1.4.11). The former global ring (#7fd0ff) measured 1.51:1 on the
 * Atlas paper, so these links use the skin's text colour instead.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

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
/** A translucent colour laid over an opaque one. */
const over = ([r, g, b, a]: RGBA, [R, G, B]: RGBA): RGBA => [r * a + R * (1 - a), g * a + G * (1 - a), b * a + B * (1 - a), 1];
const lum = ([r, g, b]: RGBA) => {
  const c = (x: number) => ((x /= 255) <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
  return 0.2126 * c(r) + 0.7152 * c(g) + 0.0722 * c(b);
};
const ratio = (x: RGBA, y: RGBA) => {
  const [hi, lo] = [lum(x), lum(y)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
};

/** The default skin's block, then each `:root[data-skin='…']` block. */
const blocks = (): [string, string][] => {
  const out: [string, string][] = [['default', css.slice(css.indexOf(':root {'), css.indexOf('}', css.indexOf(':root {')))]];
  for (const m of css.matchAll(/:root\[data-skin='([a-z-]+)'\] \{([^}]*)\}/g)) out.push([m[1], m[2]]);
  return out;
};
const prop = (block: string, name: string) => new RegExp(`${name}:\\s*([^;]+);`).exec(block)?.[1];

describe('info panel source links: keyboard focus ring (WCAG 2.2 AA 1.4.11)', () => {
  it('uses the skin text colour for the ring', () => {
    const at = css.indexOf('.info-source a:focus-visible {');
    expect(at).toBeGreaterThan(-1);
    expect(css.slice(at, css.indexOf('}', at))).toMatch(/outline-color: var\(--text\)/);
  });

  it('gives that ring at least 3:1 on the panel in every skin, Atlas included', () => {
    const base = blocks()[0][1];
    const seen: string[] = [];
    for (const [skin, block] of blocks()) {
      const text = parse(prop(block, '--text') ?? prop(base, '--text')!);
      const bg = parse(prop(block, '--bg') ?? prop(base, '--bg')!);
      const panel = over(parse(prop(block, '--panel') ?? prop(base, '--panel')!), bg);
      expect(ratio(text, panel), skin).toBeGreaterThanOrEqual(3);
      seen.push(skin);
    }
    expect(seen).toContain('atlas');
    // The old global ring really did fail on Atlas: this is the bug being fixed.
    const atlas = blocks().find(([s]) => s === 'atlas')![1];
    expect(ratio(parse('#7fd0ff'), over(parse(prop(atlas, '--panel')!), parse(prop(atlas, '--bg')!)))).toBeLessThan(3);
  });
});

it('keeps captions and keyboard outlines legible on menu and panel surfaces in every skin', () => {
  expect(css).toMatch(/\[role='button'\]:focus-visible\s*\{\s*outline: 3px solid var\(--text\)/);
  const base = blocks()[0][1];
  for (const [skin, block] of blocks()) {
    const token = (name: string) => parse(prop(block, name) ?? prop(base, name)!);
    const backdrop = skin === 'atlas' ? '#000000' : '#ffffff';
    const surfaces = [
      over(token('--panel'), parse(backdrop)),
      token('--panel-solid'),
      token('--surface-hover'),
    ];
    for (const surface of surfaces) {
      expect(ratio(token('--text-dim'), surface), skin).toBeGreaterThanOrEqual(4.5);
      expect(ratio(token('--text'), surface), skin).toBeGreaterThanOrEqual(3);
    }
  }
});
