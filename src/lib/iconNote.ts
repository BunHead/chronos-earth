import type { PeverilNote } from './peverilNote';

/**
 * iconNote.ts — the info panel's text for the four world icons (Dec 2026: the
 * Parthenon, Angkor Wat, the Taj Mahal, Petra's Al-Khazneh). A 3D model is
 * non-text content (WCAG 2.2, 1.1.1), so the note says in words what it shows,
 * which figures are published and which are judged. It also carries the
 * OpenStreetMap credit as a link. Shown at full strength (no opacity) for AA
 * contrast. Numbers: lib/iconDims.ts.
 *
 * Kept apart from archetypeNote.ts: being listed there also changes how the
 * globe grounds a model (isRemadeArchetype).
 */
const OSM = { text: 'Position and bearing © OpenStreetMap contributors (ODbL)', href: 'https://www.openstreetmap.org/copyright' };
const wiki = (page: string, name: string) => ({ text: `Sizes: Wikipedia, ‘${name}’`, href: `https://en.wikipedia.org/wiki/${page}` });

const NOTES: Record<string, PeverilNote> = {
  parthenon: {
    text:
      '3D Parthenon: a representation, not a survey. A white marble temple of 8 by 17 fluted Doric columns, each 10.4 m ' +
      'high, on three steps (69.5 × 30.9 m at the top), under a tiled roof. A band of 92 carved panels between blue ' +
      'blocks runs round it, with statues in the two gables. Its long side is turned to its true line, about 13° north ' +
      'of due east. Through time: 447 BCE rising · 438 BCE complete · from 1687 a roofless ruin, drawn as it stands ' +
      'today, with the restorers’ new white marble among the old. The paint colours, the statues, the step height and ' +
      'which stones are new are judged.',
    credits: [OSM, wiki('Parthenon', 'Parthenon')],
  },
  angkor: {
    text:
      '3D Angkor Wat: a representation, not a survey. The grey sandstone temple, facing west: three rising levels, each ' +
      'ringed by a pillared gallery (the outer one 187 × 215 m), a cross-shaped cloister and two libraries, and at the ' +
      'top five towers shaped like lotus buds, the tallest 65 m above the ground. Through time: 1113 being built (a ' +
      'picture of the work, not a record) · 1150 complete. The carvings, the smaller buildings, the storeys of the ' +
      'towers and their heights are judged. The moat and the outer wall are not modelled.',
    credits: [OSM, wiki('Angkor_Wat', 'Angkor Wat')],
  },
  'taj-mahal': {
    text:
      '3D Taj Mahal: a representation, not a survey. The white marble tomb, 73 m high to the tip of its finial, on a ' +
      '95.5 m square platform with a minaret at each corner; to the west the red sandstone mosque, to the east its twin ' +
      'guest house. The front faces south. Through time: 1632 being built (a picture of the work, not a record) · ' +
      '1648 the tomb complete. The inlay is drawn as plain bands; the minarets’ height, the arches and the details of ' +
      'the two side buildings are judged. The gardens and the gate are not modelled.',
    credits: [OSM, wiki('Taj_Mahal', 'Taj Mahal')],
  },
  khazneh: {
    text:
      '3D Al-Khazneh (the Treasury, Petra): a representation, not a survey. A tomb front 25.3 m wide and 39.1 m high, ' +
      'cut into a rose sandstone cliff: six columns and a gable below; above, a round pavilion between two half gables, ' +
      'topped by an urn. It faces east-north-east. Shown as carved, in the early 1st century CE; the exact year is not known. The worn ' +
      'figures, the spacing of the columns, the bands in the stone and the shape of the cliff are judged. The rooms ' +
      'behind the door are not modelled.',
    credits: [OSM, wiki('Al-Khazneh', 'Al-Khazneh')],
  },
};

export function iconNote(monument: { model: string; title: string } | null | undefined): PeverilNote | null {
  return monument ? NOTES[monument.model] ?? null : null;
}
