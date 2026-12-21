/**
 * palaeozoicLife.ts — the turning points of life before the dinosaurs.
 *
 * The animals and plants themselves are rows in public/data/fauna.json (the
 * Prehistoric life layer). These are the moments that frame them, from the
 * Cambrian explosion to the Great Dying: they label the timeline readout,
 * sit on the zoomed mural, list in the text view and open a panel.
 *
 * DATES. Years before present. startBP is the older edge, endBP the younger
 * edge, as for ERAS in timeScale.ts. Period boundaries follow the ICS chart
 * the timeline already uses (Cambrian 538.8, Ordovician 485.4, Silurian
 * 443.8, Devonian 419.2, Carboniferous 358.9, Permian 298.9, Triassic 251.9).
 * Each row names the study its dates come from (sourceUrl); `certainty`
 * uses the words of public/data/deep-time.json.
 *
 * PLACE. Most of these happened across the whole planet and have no point.
 * The Great Dying is tied to the Siberian Traps eruptions, the first
 * footprints and forests to their quarries. `paleo` is where each lay at the
 * time (PALEOMAP via the GPlates Web Service, 20 Dec 2026: the plate model of
 * the drawn relief maps and of every fauna track), so "Fly here" and the
 * eruption land on Pangaea, not on the modern map.
 */
import type { PanelContent } from './types';
import type { Evidence } from './evidence';
import { EVIDENCE_LABEL } from './evidence';

export type LifeCertainty = 'established' | 'probable' | 'debated';

export interface LifeMilestone {
  id: string;
  label: string;
  emoji: string;
  /** Older edge, years before present. */
  startBP: number;
  /** Younger edge, years before present. */
  endBP: number;
  /** "about": a dated moment (the window is the uncertainty); "range": a span. */
  precision: 'about' | 'range';
  certainty: LifeCertainty;
  /** One or two plain sentences, checked against the source. */
  summary: string;
  /** English Wikipedia article: the panel's picture and further reading. */
  wiki: string;
  /** The study (or chart) the dates and numbers come from. */
  sourceUrl: string;
  sourceLabel: string;
  /** Where it happened, today. Omitted when it was worldwide. */
  site?: { name: string; lon: number; lat: number };
  /** The same place where it lay at the time (reconstructed), for the globe. */
  paleo?: { lon: number; lat: number; ma: number };
  /** Played on the globe as the timeline crosses it (components/disasterFx). */
  fx?: 'eruption';
}

const MA = 1_000_000;

export const LIFE_MILESTONES: LifeMilestone[] = [
  {
    id: 'cambrian-explosion',
    label: 'Cambrian explosion',
    emoji: '🐚',
    startBP: 538.8 * MA,
    endBP: 514 * MA,
    precision: 'range',
    certainty: 'established',
    summary:
      'Most of the big animal groups alive today appear in the fossil record within about 25 million years: ' +
      'eyes, shells, legs and the first predators. Their family tree is older, but this is when they became common and varied.',
    wiki: 'Cambrian explosion',
    sourceUrl: 'https://doi.org/10.1126/science.1206375',
    sourceLabel: 'Erwin et al. 2011, Science 334:1091',
  },
  {
    id: 'gobe',
    label: 'Great Ordovician Biodiversification Event',
    emoji: '🦑',
    startBP: 485.4 * MA,
    endBP: 458.2 * MA,
    precision: 'range',
    certainty: 'probable',
    summary:
      'The number of kinds of sea animal multiplies several times over, as reefs, plankton and shelled animals spread. ' +
      'Scientists still argue over when it started and how long it lasted.',
    wiki: 'Great Ordovician Biodiversification Event',
    sourceUrl: 'https://doi.org/10.1111/let.12259',
    sourceLabel: 'Servais & Harper 2018, Lethaia 51:151',
  },
  {
    id: 'land-plants',
    label: 'Plants move onto land',
    emoji: '🌱',
    startBP: 470 * MA,
    endBP: 433 * MA,
    precision: 'range',
    certainty: 'probable',
    summary:
      'Spores of tiny land plants, like mosses and liverworts, appear about 470 million years ago. ' +
      'The first plants with stems that carry water, such as Cooksonia, follow by about 433 million years ago.',
    wiki: 'Evolutionary history of plants',
    sourceUrl: 'https://doi.org/10.1038/nature01884',
    sourceLabel: 'Wellman et al. 2003, Nature 425:282',
  },
  {
    id: 'end-ordovician',
    label: 'End-Ordovician mass extinction',
    emoji: '🧊',
    startBP: 445.2 * MA,
    endBP: 443.8 * MA,
    precision: 'range',
    certainty: 'established',
    summary:
      'An ice age grips the south pole and sea levels fall. In two pulses about 85% of sea species die out: ' +
      'the second-worst extinction in the history of animals.',
    wiki: 'Late Ordovician mass extinction',
    sourceUrl: 'https://doi.org/10.1016/j.gr.2012.12.021',
    sourceLabel: 'Harper, Hammarlund & Rasmussen 2014, Gondwana Research 25:1294',
  },
  {
    id: 'first-footprints',
    label: 'First four-legged footprints',
    emoji: '🐾',
    startBP: 397 * MA,
    endBP: 393 * MA,
    precision: 'about',
    certainty: 'debated',
    summary:
      'Trackways in a quarry at Zachełmie, Poland, look like the footprints of a four-legged animal walking about ' +
      '395 million years ago, older than Tiktaalik. Some scientists think a fish could have made them.',
    wiki: 'Evolution of tetrapods',
    sourceUrl: 'https://doi.org/10.1038/nature08623',
    sourceLabel: 'Niedźwiedzki et al. 2010, Nature 463:43',
    site: { name: 'Zachełmie quarry, Poland', lon: 20.6906, lat: 50.9692 }, // Wikidata Q9309654
    paleo: { lon: 45.5442, lat: -28.7357, ma: 395 },
  },
  {
    id: 'first-forests',
    label: 'The first forests',
    emoji: '🌳',
    startBP: 390 * MA,
    endBP: 383 * MA,
    precision: 'range',
    certainty: 'established',
    summary:
      'Trees grow tall enough to make forests. The oldest known, near Cairo and Gilboa in New York State, ' +
      'held tree-ferns and early trees with deep roots that changed soils and the air.',
    wiki: 'Gilboa Fossil Forest',
    sourceUrl: 'https://doi.org/10.1016/j.cub.2019.11.067',
    sourceLabel: 'Stein et al. 2020, Current Biology 30:421',
    site: { name: 'Cairo and Gilboa, New York', lon: -74.452, lat: 42.397 }, // Gilboa, Wikidata Q5561461
    paleo: { lon: -22.4771, lat: -37.6517, ma: 385 },
  },
  {
    id: 'late-devonian',
    label: 'Late Devonian extinctions',
    emoji: '🐟',
    startBP: 372.2 * MA,
    endBP: 358.9 * MA,
    precision: 'range',
    certainty: 'established',
    summary:
      'A series of crises, worst at the Kellwasser event (about 372 million years ago) and the Hangenberg event ' +
      'that ends the Devonian, wipes out reefs and the armoured fish such as Dunkleosteus.',
    wiki: 'Late Devonian extinction',
    sourceUrl: 'https://en.wikipedia.org/wiki/Late_Devonian_extinction',
    sourceLabel: 'Wikipedia: Late Devonian extinction',
  },
  {
    id: 'rainforest-collapse',
    label: 'Carboniferous rainforest collapse',
    emoji: '🌿',
    startBP: 307 * MA,
    endBP: 303 * MA,
    precision: 'range',
    certainty: 'probable',
    summary:
      'The great coal-swamp forests of the tropics break up into islands as the climate dries. ' +
      'Amphibians suffer, while early reptiles, whose eggs need no water, spread.',
    wiki: 'Carboniferous rainforest collapse',
    sourceUrl: 'https://doi.org/10.1130/G31182.1',
    sourceLabel: 'Sahney, Benton & Falcon-Lang 2010, Geology 38:1079',
  },
  {
    id: 'great-dying',
    label: 'The Great Dying',
    emoji: '🌋',
    startBP: 251.941 * MA,
    endBP: 251.88 * MA,
    precision: 'about',
    certainty: 'established',
    summary:
      'The worst mass extinction in Earth\'s history, at the end of the Permian. Huge eruptions in the Siberian Traps ' +
      'heat the planet and starve the seas of oxygen; in about 60,000 years most sea species and many land animals vanish.',
    wiki: 'Permian–Triassic extinction event',
    sourceUrl: 'https://doi.org/10.1073/pnas.1317692111',
    sourceLabel: 'Burgess, Bowring & Shen 2014, PNAS 111:3316',
    site: { name: 'Siberian Traps, Russia', lon: 90, lat: 67 }, // Wikidata Q58808
    paleo: { lon: 40.5666, lat: 53.8186, ma: 252 },
    fx: 'eruption',
  },
];

/** Years -> "251.9 million years ago" (one decimal under 1,000 My). */
function ma(bp: number): string {
  const v = bp / MA;
  return `${Number.isInteger(v) ? v : v.toFixed(1)}`;
}

/** "about 251.9 million years ago" or "538.8 to 514 million years ago". */
export function lifeDateLabel(m: LifeMilestone): string {
  if (m.precision === 'about') return `about ${ma((m.startBP + m.endBP) / 2)} million years ago`;
  return `${ma(m.startBP)} to ${ma(m.endBP)} million years ago`;
}

/** The moment to jump to for a milestone: its middle. */
export function lifeMilestoneBP(m: LifeMilestone): number {
  return (m.startBP + m.endBP) / 2;
}

/**
 * Milestones under the playhead. A short event gets a little slack either
 * side (2% of its age), so the Great Dying, which lasted 60,000 years, is
 * not a target a keyboard step can jump over. Ordered oldest first.
 */
export function lifeMilestonesAt(yearsBP: number): LifeMilestone[] {
  return LIFE_MILESTONES.filter((m) => {
    const slack = m.precision === 'about' ? Math.max(0.5 * MA, m.endBP * 0.02) : 0;
    return yearsBP <= m.startBP + slack && yearsBP >= m.endBP - slack;
  });
}

/** Milestones that overlap a span of time (a geological period). */
export function lifeMilestonesBetween(olderBP: number, youngerBP: number): LifeMilestone[] {
  return LIFE_MILESTONES.filter((m) => m.startBP > youngerBP && m.endBP < olderBP);
}

const CERTAINTY_EVIDENCE: Record<LifeCertainty, { level: Evidence['level']; why: string }> = {
  established: { level: 'supported', why: 'Accepted by most specialists; the dates come from the study named below.' },
  probable: { level: 'supported', why: 'Well supported, but the details or the exact dates are still argued.' },
  debated: { level: 'debated', why: 'Published studies disagree about what it shows.' },
};

export function lifeToPanel(m: LifeMilestone): PanelContent {
  const ev = CERTAINTY_EVIDENCE[m.certainty];
  const where = m.paleo ?? m.site;
  return {
    kicker: 'Deep Time life',
    title: `${m.emoji} ${m.label}`,
    date: lifeDateLabel(m),
    summary: m.summary,
    summaryChecked: true,
    sourceUrl: m.sourceUrl,
    wikiTitle: m.wiki,
    evidence: {
      level: ev.level,
      label: EVIDENCE_LABEL[ev.level],
      why: ev.why,
      date: m.precision === 'about'
        ? 'A dated moment: the published uncertainty is small at this scale.'
        : 'A span of time, not a single date.',
      place: m.site
        ? m.paleo
          ? `${m.site.name}, shown where the plates had carried it ${m.paleo.ma} million years ago.`
          : `${m.site.name}, where the key fossils were found.`
        : 'Worldwide: it is not tied to one place.',
      source: { label: m.sourceLabel, url: m.sourceUrl },
    },
    links: [
      { label: `Read about the ${m.label} on Wikipedia`, url: `https://en.wikipedia.org/wiki/${encodeURIComponent(m.wiki.replace(/ /g, '_'))}` },
      { label: `Source: ${m.sourceLabel}`, url: m.sourceUrl },
    ],
    ...(where ? { fly: { lon: where.lon, lat: where.lat, altitude: 8_000_000 } } : {}),
  };
}
