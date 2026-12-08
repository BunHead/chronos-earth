/**
 * Peveril Castle's model is a representation, and says so where visitors see
 * it: the info panel under "Visit on the globe" (InfoPanel.tsx). It also carries
 * the credits the model's data needs (OpenStreetMap's ODbL credit and the UK
 * terrain credit), as links. See components/peverilCastle.ts for the sources.
 */
export interface PeverilCredit {
  /** The words shown. */
  text: string;
  /** Where the link goes (opens in a new tab). */
  href: string;
}

export interface PeverilNote {
  /** The plain-English note: what the model is and what is judged. */
  text: string;
  /** The data credits, shown as links after "Data:". */
  credits: PeverilCredit[];
}

const NOTE: PeverilNote = {
  text:
    '3D Peveril Castle: a representation, not a survey. Through time: by 1086 the Norman castle ' +
    '(reconstructed: it seems to have been walled in stone from the start) · 1175–77 Henry II’s keep · ' +
    'complete by 1300 · 1374 lead removal ordered (all roofs gone is our interpretation) · ' +
    '1609 recorded “very ruinous” (shown with today’s remains as a stand-in). Heights, roofs and ' +
    'inner buildings are judged. History: Wikipedia, citing Historic England and English Heritage.',
  credits: [
    { text: 'Plan © OpenStreetMap contributors (ODbL)', href: 'https://www.openstreetmap.org/copyright' },
    {
      text: 'Ground: Terrain Tiles; UK terrain data © Environment Agency copyright and/or database right 2015, Open Government Licence v3',
      href: 'https://github.com/tilezen/joerd/blob/master/docs/attribution.md',
    },
  ],
};

export function peverilNote(monument: { model: string; title: string } | null | undefined): PeverilNote | null {
  if (!monument) return null;
  return monument.model === 'peveril-castle' || /peveril castle/i.test(monument.title) ? NOTE : null;
}
