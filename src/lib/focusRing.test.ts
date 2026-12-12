/**
 * The keyboard focus ring must stand out from the panel in every skin
 * (WCAG 2.2 AA, 1.4.11 Non-text Contrast: at least 3:1). The default ring is
 * sky blue, which suits the dark skins but was 1.51:1 on Atlas's paper panel.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const css = readFileSync(join(__dirname, '..', 'styles.css'), 'utf8');

function lum(hex: string): number {
  const c = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contrast(a: string, b: string): number {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
/** The text of a `:root…{ }` block. */
function block(selector: string): string {
  const i = css.indexOf(selector + ' {');
  expect(i, `${selector} block`).toBeGreaterThanOrEqual(0);
  return css.slice(i, css.indexOf('\n}', i));
}
function hexVar(text: string, name: string): string | undefined {
  return new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})\\b`).exec(text)?.[1];
}

describe('focus ring contrast', () => {
  it('uses the skin-aware ring for keyboard focus', () => {
    expect(css).toMatch(/outline: 3px solid var\(--focus-ring, #7fd0ff\);/);
  });

  it('is at least 3:1 against the panel and the page in every skin', () => {
    const root = block(':root');
    const skins = [...css.matchAll(/:root\[data-skin='([a-z]+)'\]/g)].map((m) => m[1]);
    expect(skins).toContain('atlas');
    for (const [name, text] of [['default', root], ...skins.map((s) => [s, block(`:root[data-skin='${s}']`)])]) {
      const ring = hexVar(text, '--focus-ring') ?? '#7fd0ff';
      for (const surface of ['--panel-solid', '--bg']) {
        const bg = hexVar(text, surface) ?? hexVar(root, surface)!;
        expect(contrast(ring, bg), `${name} ring ${ring} on ${surface} ${bg}`).toBeGreaterThanOrEqual(3);
      }
    }
  });
});
