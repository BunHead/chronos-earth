/**
 * Haddon Hall's model is a representation, and says so where visitors see it:
 * the info panel under "Visit on the globe" (InfoPanel.tsx), with the credits
 * its data needs as links. Same shape as lib/peverilNote.ts. See
 * components/haddonHall.ts for the sources.
 */
import type { PeverilNote } from './peverilNote';

const NOTE: PeverilNote = {
  text:
    '3D Haddon Hall: a representation, not a survey. Through time: about 1370 the medieval house ' +
    '(reconstructed: the great hall, kitchens and parlour, the older Peveril Tower, an enclosing wall) · ' +
    'the late 1400s the gate tower and the ranges round both courtyards · about 1600 the long gallery ' +
    'and the terraced garden, as it stands today (restored from the 1920s). Nothing is shown before about ' +
    '1370. Heights, roofs, windows and which range was built when are judged. History: Wikipedia, citing ' +
    'Historic England, and Gotch’s 1909 plan.',
  credits: [
    { text: 'Plan © OpenStreetMap contributors (ODbL)', href: 'https://www.openstreetmap.org/copyright' },
    {
      text: 'Ground: Terrain Tiles; UK terrain data © Environment Agency copyright and/or database right 2015, Open Government Licence v3',
      href: 'https://github.com/tilezen/joerd/blob/master/docs/attribution.md',
    },
  ],
};

export function haddonNote(monument: { model: string; title: string } | null | undefined): PeverilNote | null {
  if (!monument) return null;
  return monument.model === 'haddon-hall' || /haddon hall/i.test(monument.title) ? NOTE : null;
}
