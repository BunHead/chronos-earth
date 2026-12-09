import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import PhaseBar from './PhaseBar';
import { phasesFor } from '../lib/monumentPhases';

// The phase buttons over a monument's 3D view (Data's review of PR #212):
// a labelled group of native buttons, the chosen one exposed with aria-current,
// and a row that wraps at narrow widths.
const chips = (phasesFor('Peveril Castle') ?? []).map((p) => ({ year: p.yearLabel, label: p.label }));
const render = (selected: number) =>
  renderToStaticMarkup(createElement(PhaseBar, { label: 'Peveril Castle through time', chips, selected, onSelect: () => {} }));

describe('the phase bar', () => {
  it('is a labelled group of six native buttons for Peveril Castle', () => {
    const html = render(0);
    expect(chips).toHaveLength(6);
    expect(html).toContain('role="group"');
    expect(html).toContain('aria-label="Peveril Castle through time"');
    expect(html.match(/<button type="button"/g)).toHaveLength(6);
  });

  it('tells assistive technology which phase is chosen, and only that one', () => {
    for (let i = 0; i < chips.length; i++) {
      const html = render(i);
      expect(html.match(/aria-current="true"/g)).toHaveLength(1);
      const buttons = html.split('<button').slice(1);
      expect(buttons[i]).toContain('aria-current="true"');
      expect(buttons[i]).toContain('class="bv-phase active"');
    }
  });

  it('gives each button a spoken name with a space between the date and the label', () => {
    expect(render(0)).toMatch(/<strong>by 1086<\/strong> <span>The Norman castle<\/span>/);
  });

  it('wraps, shows focus and the chosen phase without relying on colour (styles.css)', () => {
    const css = readFileSync('src/styles.css', 'utf8');
    const rule = (sel: string) => css.slice(css.indexOf(`${sel} {`), css.indexOf('}', css.indexOf(`${sel} {`)));
    expect(rule('.bv-phase-bar')).toContain('flex-wrap: wrap');
    expect(rule('.bv-phase:focus-visible')).toMatch(/outline: 3px solid var\(--text/);
    expect(rule('.bv-phase.active')).toMatch(/box-shadow: 0 0 0 1px var\(--text/);
    expect(rule('.bv-phase span')).not.toContain('opacity');
  });

  it('lets a short window scroll instead of clipping its phases and note (WCAG 1.4.10)', () => {
    // Data's re-review of PR #212: at 320x256 the window clipped the lower rows
    // and the note (Bolsover's eleven phases). Checked in Chromium at 320x256.
    const css = readFileSync('src/styles.css', 'utf8');
    const at = css.indexOf('max-height: min(94vh, 100%)');
    expect(at).toBeGreaterThan(0);
    const win = css.slice(css.lastIndexOf('.bv-window {', at), css.indexOf('}', at));
    expect(win).toContain('min-height: min(280px, 100%)');
    expect(win).toContain('overflow-y: auto');
    expect(win).not.toMatch(/overflow: hidden/);
    // Nothing squeezed; on a small screen the sky dial follows the 3D view
    // instead of floating over the phase buttons.
    expect(css).toMatch(/\.bv-window > \* \{\s*flex-shrink: 0;/);
    const small = css.slice(css.indexOf('@media (max-width: 480px), (max-height: 480px) {'));
    expect(small).toMatch(/\.bv-stage-3d \.sky-dial \{\s*position: relative;/);
    expect(small).toMatch(/\.bv-stage-3d \.bv-3d-hint \{\s*position: static;/);
  });
});
