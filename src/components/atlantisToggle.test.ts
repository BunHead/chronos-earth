import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import InfoPanel from './InfoPanel';

const noop = () => {};
const button = (on: boolean) => {
  const html = renderToStaticMarkup(
    createElement(InfoPanel, {
      content: {
        kicker: 'Natural wonder', title: 'Richat Structure',
        monument3d: { model: 'rings', title: 'Richat Structure', lat: 21.124, lon: -11.402, builtYear: -9600 },
      },
      atlantis: { on, onToggle: noop },
      tone: 'standard',
      onClose: noop, onFly: noop, onZoomToBattle: noop, onViewMonument: noop,
    } as unknown as Parameters<typeof InfoPanel>[0]),
  );
  expect(html).toContain('id="atlantis-not-evidence"');
  return /<button[^>]*atlantis-toggle[^>]*>.*?<\/button>/.exec(html)![0];
};
/** What a screen reader calls it: the text without the aria-hidden icon. */
const name = (html: string) => html.replace(/<span aria-hidden="true">.*?<\/span>/, '').replace(/<[^>]+>/g, '').trim();

describe('the Atlantis toggle', () => {
  it('says whether it is on with aria-pressed, not with its name', () => {
    expect(button(false)).toContain('aria-pressed="false"');
    expect(button(true)).toContain('aria-pressed="true"');
    expect(name(button(true))).toBe(name(button(false)));
    expect(name(button(true))).toContain('Atlantis, imagined');
  });

  it('is described by the disclaimer', () => {
    expect(button(true)).toContain('aria-describedby="atlantis-not-evidence"');
  });
});
