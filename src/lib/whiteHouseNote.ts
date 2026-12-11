/**
 * The White House's model is a representation, and says so where visitors see
 * it: the info panel under "Visit on the globe" (InfoPanel.tsx). It also carries
 * the credits the model's data needs (OpenStreetMap's ODbL credit and the
 * terrain tiles' US credit), as links. Sources: components/whiteHouse.ts.
 */
import type { PeverilNote } from './peverilNote';

const NOTE: PeverilNote = {
  text:
    '3D White House: a representation, not a survey. Through time: 1792 the walls rising · 1800 Hoban’s ' +
    'house · 1814 burned · 1824 and 1829–30 the porticoes · 1902 the wings · 1942 · 1949–52 rebuilt inside ' +
    '· 1952 · 2025 the East Wing pulled down · 2026 the new East Wing. The new wing is under construction as ' +
    'of 11 December 2026 and is shown as a simple massing of its reported steel frame on its mapped outline: ' +
    'not the finished design. Windows, columns, the old East Wing’s outline and the 1902 wings are judged. ' +
    'History: Wikipedia and the reports it cites.',
  credits: [
    { text: 'Plan © OpenStreetMap contributors (ODbL)', href: 'https://www.openstreetmap.org/copyright' },
    {
      text: 'Ground heights: Terrain Tiles; 3DEP data courtesy of the U.S. Geological Survey',
      href: 'https://github.com/tilezen/joerd/blob/master/docs/attribution.md',
    },
  ],
};

export function whiteHouseNote(monument: { model: string; title: string } | null | undefined): PeverilNote | null {
  if (!monument) return null;
  return monument.model === 'white-house' ? NOTE : null;
}
