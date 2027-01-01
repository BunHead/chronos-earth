import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import InfoPanel from './InfoPanel';

const noop = () => {};
const render = (content: object | null, trail?: string) => renderToStaticMarkup(createElement(InfoPanel, {
  content: content as never, trail, year: 1066, tone: 'explorer',
  onClose: noop, onFly: noop, onZoomToBattle: noop, onViewMonument: noop, onSeekYear: noop,
}));

describe('Discover this era', () => {
  it('sits inside the right-hand panel, under the picture and above the text', () => {
    const html = render({
      kicker: '', title: 'Map', summary: 'The story.',
      realImage: { wikiTitle: 'Map', caption: 'A picture', licence: 'Public domain' },
    });
    const at = (s: string) => { expect(html).toContain(s); return html.indexOf(s); };
    expect(at('<aside')).toBeLessThan(at('A picture'));
    expect(at('A picture')).toBeLessThan(at('Start the Medieval quiz'));
    expect(at('Start the Medieval quiz')).toBeLessThan(at('The story.'));
  });

  it('starts with sound off, on a real button that says so', () => {
    const html = render({ kicker: '', title: 'Hastings' });
    expect(html).toMatch(/<button[^>]*aria-pressed="false"[^>]*>Era sounds <span aria-hidden="true">off/);
    expect(html).not.toContain('Imagined, not a recording');
  });

  it('is offered with Life Trails too, and is gone when the panel is closed', () => {
    expect(render(null, 'trail')).toContain('Start the Medieval quiz');
    expect(render(null)).not.toContain('Era sounds');
  });
});
