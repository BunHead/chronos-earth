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
});
