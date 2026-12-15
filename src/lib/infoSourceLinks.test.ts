/**
 * The info panel's source links ("Source:" and "Place data:") must meet WCAG
 * 2.2 AA in every skin: link text 4.5:1 on the panel (1.4.3), an underline so
 * a link never relies on colour alone (1.4.1), and a keyboard focus ring of
 * 3:1 or better against the panel (1.4.11). The global sky-blue ring was
 * 1.51:1 on the Atlas paper.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const css = readFileSync(join(__dirname, '..', 'styles.css'), 'utf8');

/** The body of the first rule whose selector list starts with `selector`. */
function ruleBody(selector: string): string {
  const at = css.indexOf(selector);
  expect(at, `${selector} rule exists`).toBeGreaterThanOrEqual(0);
  return css.slice(css.indexOf('{', at) + 1, css.indexOf('}', at));
}

/** A custom property's hex value in one skin block (':root' is the default). */
function skinVar(block: string, name: string): string {
  const at = css.indexOf(`${block} {`);
  expect(at, `${block} block exists`).toBeGreaterThanOrEqual(0);
  const body = css.slice(at, css.indexOf('}', at));
  const m = new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})\\b`).exec(body);
  expect(m, `${name} in ${block}`).not.toBeNull();
  return m![1];
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

const SKINS = [':root', ":root[data-skin='chart']", ":root[data-skin='atlas']",
  ":root[data-skin='observatory']", ":root[data-skin='stratum']"];

describe('info panel source links', () => {
  it('are underlined, in the accent colour, with a text-coloured focus ring', () => {
    const link = ruleBody('.info-source a,');
    expect(link).toContain('color: var(--accent)');
    expect(link).toContain('text-decoration: underline');
    expect(ruleBody('.info-source a:focus-visible')).toContain('outline-color: var(--text)');
  });

  it('meet AA contrast on the panel in every skin', () => {
    for (const skin of SKINS) {
      const panel = skinVar(skin, '--panel-solid');
      expect(contrast(skinVar(skin, '--accent'), panel), `${skin} link text`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(skinVar(skin, '--text'), panel), `${skin} focus ring`).toBeGreaterThanOrEqual(3);
    }
  });
});
