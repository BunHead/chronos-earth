/**
 * atlantisDeluge.ts: the six stages of the imagined destruction of Atlantis
 * (24 Dec 2026). Pure numbers and words; nothing here touches the screen.
 *
 * THE WATER COMES FROM THE NORTH. An earthquake breaks the rim of an inland
 * lake behind the northern ridge. Its water goes south over the escarpment,
 * through the city, then out to sea by the south-west channel. No wave ever
 * comes in from the ocean.
 *
 * What is Plato's (Timaeus 25c-d): "violent earthquakes and floods", "a single
 * day and night of misfortune", and the shoal of mud left behind. The lake, its
 * breach and the way the water runs are OUR OWN INVENTION. Nothing like it has
 * been found at the Richat.
 *
 * ONE NUMBER DRIVES EVERYTHING. `p` runs from 0 to 6: stage n is on screen
 * while p is between n-1 and n. The timeline, the Play button and the stage
 * buttons only ever move p, so they cannot disagree.
 */
import { CITY_KM, OUTFLOW_KM } from './atlantisVision';

/** What a stage asks of the Sky & Weather settings. */
export interface DelugeSky { cloud: number; temperature: number }

export interface DelugeStage {
  /** The calendar year it stands in, as the timeline shows it. */
  year: number;
  yearLabel: string;
  title: string;
  /** What is happening, in one or two plain sentences. */
  text: string;
  sky: DelugeSky;
  /** The sky in words, for people who cannot see it. */
  skyLabel: string;
  /** Rain falls; `lightning` adds bolts and flashes. */
  rain: boolean;
  lightning: boolean;
  /** The storm's darkness over the globe: a CSS colour. */
  shade: string;
  /** How long it plays, seconds. */
  seconds: number;
}

export const DELUGE_STAGES: readonly DelugeStage[] = [
  { year: -9600, yearLabel: '9600 BCE', title: 'Height of Atlantis',
    text: 'The city at its height. The northern waterfalls run as normal.',
    sky: { cloud: 0.1, temperature: 26 }, skyLabel: 'Clear daylight', rain: false, lightning: false,
    shade: 'rgba(0, 0, 0, 0)', seconds: 5 },
  { year: -9599, yearLabel: '9599 BCE', title: 'Quake and northern lake breach',
    text: 'An earthquake cracks the northern rim. The swollen lake behind the ridge spills over and starts south.',
    sky: { cloud: 0.9, temperature: 19 }, skyLabel: 'Storm, rain and lightning', rain: true, lightning: true,
    shade: 'rgba(14, 20, 38, 0.3)', seconds: 8 },
  { year: -9599, yearLabel: '9599 BCE', title: 'Wall of water over the escarpment',
    text: 'A wall of water, rock and mud pours south over the ridge and down the braided chutes.',
    sky: { cloud: 0.95, temperature: 17 }, skyLabel: 'Dark storm, heavy rain and lightning', rain: true, lightning: true,
    shade: 'rgba(12, 17, 32, 0.4)', seconds: 10 },
  { year: -9599, yearLabel: '9599 BCE', title: 'Direct hit on the rings',
    text: 'The wave crosses the rings from north to south. Walls and bridges break apart and go under.',
    sky: { cloud: 1, temperature: 16 }, skyLabel: 'Peak of the storm, heavy rain and lightning', rain: true, lightning: true,
    shade: 'rgba(10, 14, 28, 0.46)', seconds: 10 },
  { year: -9599, yearLabel: '9599 BCE', title: 'Outwash surge out to sea',
    text: 'The flood drains south-west and then west down the great channel, carrying timbers, stone and mud to the ocean.',
    sky: { cloud: 0.75, temperature: 17 }, skyLabel: 'Storm easing, rain thinning', rain: true, lightning: false,
    shade: 'rgba(24, 28, 40, 0.32)', seconds: 11 },
  { year: -9598, yearLabel: '9598 BCE', title: 'Mud shoal and aftermath',
    text: "The lake is empty. Plato's shoal of mud covers the rings, and only the temple's tip still shows.",
    sky: { cloud: 0.65, temperature: 20 }, skyLabel: 'Calm grey overcast', rain: false, lightning: false,
    shade: 'rgba(96, 98, 104, 0.24)', seconds: 7 },
];
export const DELUGE_END = DELUGE_STAGES.length;

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export function smoothstep(a: number, b: number, x: number): number {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

/** The stage (0-5) on screen at progress p. */
export const stageAt = (p: number): number => clamp(Math.floor(p), 0, DELUGE_END - 1);
/** Where a stage comes to rest when it is stepped to: late enough that what it
 * describes has happened. The first stage rests before anything moves. */
export const restOf = (stage: number): number => (stage <= 0 ? 0 : stage >= DELUGE_END - 1 ? DELUGE_END : stage + 0.88);

/**
 * THE TIMELINE. The slider moves in fractions of a year, so 9599 BCE is shared
 * out: a quarter of it to each of stages 2 to 5. The breaks at .5 are where the
 * displayed year (rounded) changes, so the date shown always fits the stage.
 */
export function stageForYear(year: number): number {
  if (year < -9599.5) return 0;
  if (year >= -9598.5) return DELUGE_END - 1;
  return 1 + clamp(Math.floor((year + 9599.5) * 4), 0, 3);
}
/** The middle of a stage's own stretch of the timeline. */
export function yearForStage(stage: number): number {
  if (stage <= 0) return -9600;
  if (stage >= DELUGE_END - 1) return -9598;
  return -9599.5 + (stage - 0.5) / 4;
}

// ── The flood itself ────────────────────────────────────────────────────────
/** The inland lake behind the northern ridge: an oval, km from the centre. */
export const LAKE = { e: -1.5, n: 27.5, halfE: 8.5, halfN: 3.6, levelM: 588 } as const;
/** Progress at which the lake's rim gives way. */
export const BREACH_P = 1.4;

/** Km north of the city's centre that the wave's crest has reached. It only
 * ever moves south. */
export function frontKm(p: number): number {
  if (p <= BREACH_P) return 25.5;
  if (p <= 2) return 25.5 - 4.5 * smoothstep(BREACH_P, 2.2, p) / smoothstep(BREACH_P, 2.2, 2);
  if (p <= 3) return 21 - 12 * (p - 2);
  return 9 - 20 * Math.min(1, p - 3);
}
/** Height of the crest over the ground, metres (drawn tall, like the city). */
export function crestM(p: number): number {
  return 90 * smoothstep(BREACH_P, 1.8, p) + 130 * smoothstep(2, 2.6, p) - 220 * smoothstep(3.75, 4.15, p);
}
/** Depth of the water following behind the crest, metres. */
export function sheetM(p: number): number {
  return 45 * smoothstep(BREACH_P, 2.2, p) * (1 - smoothstep(3.9, 4.6, p));
}
/** Flood level over the rings, metres above the moats. */
export function basinM(p: number): number {
  return 200 * smoothstep(3.15, 3.8, p) - 150 * smoothstep(4.2, 5, p) + 8 * smoothstep(5, 5.6, p);
}
/** 1 while the lake is full, 0 once it has run out. */
export const lakeFill = (p: number): number => 1 - smoothstep(3.6, 4.7, p);
/** How brown the water is, 0-1. */
export const mudAt = (p: number): number => 0.35 * smoothstep(2, 3, p) + 0.3 * smoothstep(3.4, 4.2, p) + 0.35 * smoothstep(4.4, 5.2, p);
/** How far the city has gone down, metres: the end leaves the temple's tip. */
export const CITY_SINK_M = 525;
export const citySinkM = (p: number): number => CITY_SINK_M * smoothstep(3.45, 4.75, p);
/** How far along the outflow the surge has run, km from the centre. It starts
 * at the city and only ever moves toward the sea. */
export function surgeKm(p: number): number {
  return CITY_KM + (OUTFLOW_KM - CITY_KM) * clamp((p - 3.95) / 0.95, 0, 1) ** 2.2;
}
/** Depth of water down the outflow and the chutes, metres. */
export const surgeM = (p: number): number => 60 * smoothstep(3.95, 4.1, p) * (1 - smoothstep(5, 5.7, p));
export const chuteM = (p: number): number => 55 * smoothstep(1.6, 2.4, p) * (1 - smoothstep(4.1, 4.9, p));

// ── The camera ──────────────────────────────────────────────────────────────
/** Where Play stands the camera for each stage: km from the centre, metres up,
 * compass heading and downward tilt. */
export interface DelugeView { e: number; n: number; h: number; heading: number; pitch: number }
export const DELUGE_VIEWS: readonly DelugeView[] = [
  { e: 0, n: -30, h: 22_000, heading: 0, pitch: -34 },
  { e: 0, n: -26, h: 27_000, heading: 0, pitch: -33 },
  { e: -4, n: 0, h: 7_500, heading: 0, pitch: -21 },
  { e: 0, n: -23, h: 17_000, heading: 0, pitch: -35 },
  { e: 22, n: -34, h: 30_000, heading: 305, pitch: -36 },
  { e: 0, n: -30, h: 24_000, heading: 0, pitch: -36 },
];
