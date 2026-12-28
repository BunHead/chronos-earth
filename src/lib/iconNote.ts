import type { PeverilNote } from './peverilNote';

/**
 * iconNote.ts — the info panel's text for the four world icons (Dec 2026: the
 * Parthenon, Angkor Wat, the Taj Mahal, Petra's Al-Khazneh) and the remodels of
 * the Pont du Gard, the Louvre, Tower Bridge and the Tower of London. A 3D model is
 * non-text content (WCAG 2.2, 1.1.1), so the note says in words what it shows,
 * which figures are published and which are judged. It also carries the
 * OpenStreetMap credit as a link. Shown at full strength (no opacity) for AA
 * contrast. Numbers: lib/iconDims.ts and lib/remodelDims.ts.
 *
 * Kept apart from archetypeNote.ts: being listed there also changes how the
 * globe grounds a model (isRemadeArchetype).
 */
const OSM = { text: 'Position and bearing © OpenStreetMap contributors (ODbL)', href: 'https://www.openstreetmap.org/copyright' };
const wiki = (page: string, name: string) => ({ text: `Sizes: Wikipedia, ‘${name}’`, href: `https://en.wikipedia.org/wiki/${page}` });

const OSM_PLAN = { text: 'Plan © OpenStreetMap contributors (ODbL)', href: OSM.href };

const NOTES: Record<string, PeverilNote> = {
  'pont-du-gard': {
    text:
      '3D Pont du Gard: a representation, not a survey. A Roman bridge of honey-coloured limestone, 48.8 m high, carrying ' +
      'a covered water channel over the river Gardon on three rows of arches: 6 broad ones below, 11 above them, and 35 ' +
      'small ones on top (275 m long). It is set on its true line, north-west to south-east. Through time: about 60 CE ' +
      'as the Romans built it (the top row then had 47 arches; the 12 lost ones are not shown) · from 1747 with the road ' +
      'bridge set against its lower row. The width of each arch, the height of each row and the sizes of the stones are ' +
      'judged. The real bridge also bends very slightly upstream, which is not shown.',
    credits: [OSM, wiki('Pont_du_Gard', 'Pont du Gard')],
  },
  louvre: {
    text:
      '3D Louvre: a representation, not a survey. The whole palace: a square court at the east end, two long wings ' +
      'running west with courtyards inside them, and 16 taller pavilions under steep slate roofs, several with ' +
      'passages right through. The east front has a row of paired columns. In the open court stands the glass pyramid ' +
      'of 1989, 21.6 m high and 34 m wide, a grid of diamond-shaped panes, with three small pyramids and flat pools ' +
      'round it. The plan is real; the heights of the palace, its windows, columns and chimneys, and the shape of the ' +
      'pools are judged. Carvings and statues are left out or drawn as plain blocks.',
    credits: [OSM_PLAN, wiki('Louvre_Pyramid', 'Louvre Pyramid')],
  },
  'tower-bridge': {
    text:
      '3D Tower Bridge: a representation, not a survey. Two stone towers, 65 m high, stand in the river with the road ' +
      'running through an arch in each. The two halves of the roadway between them are shown partly raised. High above, ' +
      'two open walkways of blue and white crossed bars join the towers. On each side the road hangs from curved chains ' +
      'and passes through a smaller tower to the bank. The towers’ position and size are real; the storeys, windows, ' +
      'chains and bars are judged.',
    credits: [OSM_PLAN],
  },
  'tower-of-london': {
    text:
      '3D Tower of London: a representation, not a survey. The square White Tower, with four capped turrets, stands ' +
      'inside two rings of battlemented walls that follow their real bends. Each wall tower has its own shape. The ' +
      'way in crosses the old moat through two twin-towered gatehouses; a wide low arch, Traitors’ Gate, opens to the ' +
      'river. Through time: 1070 a timber fort · 1100 the White Tower · 1240 the inner wall · 1285 the outer wall and a ' +
      'wet moat · today. The plan is real; many tower heights, the windows, the gate arches and the timber fort are judged.',
    credits: [OSM_PLAN],
  },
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
