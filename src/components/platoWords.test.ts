import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import PlatoWords from './PlatoWords';

describe("Plato's own words", () => {
  const html = renderToStaticMarkup(createElement(PlatoWords));
  it('quotes the destruction from the Timaeus and the city from the Critias', () => {
    for (const words of [
      'violent earthquakes and floods; and in a single day and night of misfortune',
      'the island of Atlantis in like manner disappeared in the depths of the sea',
      'a shoal of mud in the way',
      'two of land and three of water',
      'towers and gates on the bridges',
      'One kind was white, another black, and a third red',
      'flashed with the red light of orichalcum',
      'streams which came down from the mountains',
    ]) expect(html).toContain(words);
  });
  it('names the translator and links both dialogues', () => {
    expect(html).toContain('Benjamin Jowett');
    expect(html).toContain('href="https://classics.mit.edu/Plato/timaeus.html"');
    expect(html).toContain('href="https://classics.mit.edu/Plato/critias.html"');
  });
});
