/**
 * Hadrian's Wall's model is a representation of one stretch, and says so where
 * visitors see it: the info panel under "Visit on the globe" (InfoPanel.tsx),
 * with the credits its data needs as links. Same shape as lib/peverilNote.ts.
 * See components/hadriansWall.ts for the sources.
 */
import type { PeverilNote } from './peverilNote';

const NOTE: PeverilNote = {
  text:
    '3D Hadrian’s Wall: one real stretch, about 2 km at Sewingshields (Turret 35A to Turret 33B), ' +
    'a representation, not a survey. Through time: c. 122 being built · c. 128 in use · c. 142 left for ' +
    'the Antonine Wall · c. 162 back in use · c. 200 the turrets here taken down · after c. 410 no ' +
    'garrison · c. 1300 medieval longhouses and a tower · early 1800s a farm built partly of its stone · ' +
    'today’s consolidated remains. Heights, the tops of the Wall and turrets, and the medieval and inner ' +
    'buildings are judged. The Vallum and the Military Way are not drawn. History: Wikipedia, and ' +
    'Historic England and English Heritage as quoted in search results.',
  credits: [
    { text: 'Wall line, turrets, farm © OpenStreetMap contributors (ODbL)', href: 'https://www.openstreetmap.org/copyright' },
    { text: 'Milecastle 34 and Sewingshields Castle points: Wikidata (CC0)', href: 'https://www.wikidata.org/wiki/Q15253381' },
    {
      text: 'Ground: Terrain Tiles; UK terrain data © Environment Agency copyright and/or database right 2015, Open Government Licence v3',
      href: 'https://github.com/tilezen/joerd/blob/master/docs/attribution.md',
    },
  ],
};

export function hadriansWallNote(monument: { model: string; title: string } | null | undefined): PeverilNote | null {
  if (!monument) return null;
  return monument.model === 'hadrians-wall' ? NOTE : null;
}
