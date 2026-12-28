/**
 * The Battle Director: battles with an on-map reconstruction of their own
 * (terrain, formations, stage clock, camera presets), as opposed to the
 * choreography every other battle gets on the plain globe.
 *
 * Each entry says how to load its scene and how to present it: the stage
 * clock, camera presets, landmarks, legend and data credits the HUD shows.
 * App and the HUD read only this registry, so adding a battle is one entry
 * plus its scene module and record.
 */
import type { BattleCameraPreset, EvidenceLabel } from './battleScene';
import type { FieldView, SceneField } from './globeBattles';
import type { BattleView } from './types';
import { HASTINGS_CENTRE, HASTINGS_MAP_ID, hastingsField, loadHastingsMap } from './hastings/mapScene';
import { stages as hastingsStages } from './hastings/presentation';
import {
  WATERLOO_ARMIES,
  WATERLOO_CENTRE,
  WATERLOO_LANDMARKS,
  WATERLOO_MAP_ID,
  loadWaterlooMap,
  waterlooField,
  waterlooStages,
} from './waterloo/scene';

export interface DirectorCamera {
  id: string;
  label: string;
  /** An orbit preset turns 45° further on each press. */
  orbit?: boolean;
  view: (angle: number) => FieldView;
  caption: (angle: number) => string;
}

export interface DirectorStage {
  /** Local mean time, HH:MM. */
  time: string;
  name: string;
  /** How far the clock can be trusted, said in words. */
  timeLabel: string;
}

export interface DirectorLandmark {
  name: string;
  role: string;
  evidence: EvidenceLabel;
  sourceUrl: string;
  /** Camera preset that looks at it. */
  view?: FieldView;
}

export interface DirectedScene {
  view: BattleView;
  field: SceneField;
  stages: DirectorStage[];
  cameras: DirectorCamera[];
}

/** A stage's local mean time ("13:30") as hours (13.5), for the Sky dial. */
export function stageHour(stage: Pick<DirectorStage, 'time'>): number {
  const [hour, minute] = stage.time.split(':').map(Number);
  return hour + minute / 60;
}

export interface DirectedBattle {
  battleId: string;
  viewId: string;
  /** Prefix for CSS classes and element IDs. */
  key: string;
  centre: { lat: number; lon: number };
  year: number;
  /** UTC midnight of the battle's (proleptic Gregorian) day, for the Sun. */
  skyDay: Date;
  /** First camera move on opening: ground width in metres and pitch. */
  fly: { width: number; pitch: number };
  /** Opening caption under the camera buttons. */
  cameraNote: string;
  legend?: { name: string; color: string }[];
  landmarks?: DirectorLandmark[];
  credits: { text: string; href?: string }[];
  load: (still: () => boolean, lite: boolean) => Promise<DirectedScene>;
}

/** A recorded camera preset as a heading, pitch and range about its target. */
export function presetView(preset: BattleCameraPreset): FieldView {
  const [east, , south] = preset.target;
  if (preset.orbit) {
    return {
      east, south,
      heading: Math.round((preset.orbit.azimuthRadians * 180) / Math.PI),
      pitch: -Math.round((preset.orbit.elevationRadians * 180) / Math.PI),
      range: preset.orbit.distanceMetres,
    };
  }
  const [eyeEast, eyeUp, eyeSouth] = preset.eye!;
  const ahead = Math.hypot(east - eyeEast, south - eyeSouth);
  const heading = (Math.atan2(east - eyeEast, -(south - eyeSouth)) * 180) / Math.PI;
  return {
    east, south,
    heading: Math.round((heading + 360) % 360),
    pitch: -Math.round((Math.atan2(eyeUp, ahead) * 180) / Math.PI),
    range: Math.round(Math.hypot(ahead, eyeUp)),
  };
}

const hastings: DirectedBattle = {
  battleId: 'hastings',
  viewId: HASTINGS_MAP_ID,
  key: 'hastings',
  centre: HASTINGS_CENTRE,
  year: 1066,
  skyDay: new Date(Date.UTC(1066, 9, 20)),
  fly: { width: 120, pitch: 38 },
  cameraNote: 'Woodland and marsh are illustrative.',
  credits: [
    { text: 'OS Terrain 50', href: 'https://github.com/oscarrobertson/Uk-Heightmap-Generator/blob/63bcce68ba59002d1fe1d07ec238a06d99d56284/data/570000-110000.asc' },
    { text: '© Crown copyright and database right' },
    { text: 'OGL v3.0', href: 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/' },
  ],
  load: async (still, lite) => {
    const { record, terrain, view } = await loadHastingsMap();
    return {
      view,
      field: hastingsField(record, terrain, still, lite),
      stages: hastingsStages.map((stage) => ({ time: stage.time, name: stage.name, timeLabel: 'illustration' })),
      cameras: [
        { id: 'overview', label: 'Overview orbit', orbit: true,
          view: (angle) => ({ east: 0, south: 42, heading: angle, pitch: -51, range: 310 }),
          caption: (angle) => `Overview at ${angle}°. Select again to orbit 45°.` },
        { id: 'english', label: 'English line',
          view: () => ({ east: 0, south: -10, heading: 156, pitch: -24, range: 128 }),
          caption: () => 'Looking downhill from the English shield wall on Senlac Ridge.' },
        { id: 'norman', label: 'Norman charge',
          view: () => ({ east: 19, south: 60, heading: -12, pitch: -21, range: 149 }),
          caption: () => 'Looking uphill along the Norman cavalry approach, beside the infantry.' },
      ],
    };
  },
};

const COPERNICUS_README = 'https://copernicus-dem-30m.s3.amazonaws.com/readme.html';

const waterloo: DirectedBattle = {
  battleId: 'waterloo',
  viewId: WATERLOO_MAP_ID,
  key: 'waterloo',
  centre: WATERLOO_CENTRE,
  year: 1815,
  skyDay: new Date(Date.UTC(1815, 5, 18)),
  fly: { width: 700, pitch: 40 },
  cameraNote: 'Farm plans, woods, crops and roads are illustrative. Terrain is modern, smoothed.',
  legend: Object.values(WATERLOO_ARMIES).map(({ name, color }) => ({ name, color })),
  landmarks: WATERLOO_LANDMARKS.map((entry) => ({
    name: entry.name,
    role: entry.role,
    evidence: entry.evidence,
    sourceUrl: entry.sourceUrl,
    view: entry.drawn ? { east: entry.east, south: entry.south, heading: 0, pitch: -38, range: 520 } : undefined,
  })),
  credits: [
    { text: 'Copernicus DEM GLO-30', href: COPERNICUS_README },
    { text: '© DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018 provided under COPERNICUS by the European Union and ESA' },
    { text: 'Copernicus DEM licence', href: 'https://spacedata.copernicus.eu/en/web/guest/collections/copernicus-digital-elevation-model/#Licencing' },
  ],
  load: async (still, lite) => {
    const { record, terrain, view } = await loadWaterlooMap();
    const presets = record.stages[0].cameraPresets;
    return {
      view,
      field: waterlooField(record, terrain, still, lite),
      stages: waterlooStages(record).map((stage) => ({
        time: stage.time,
        name: stage.name,
        timeLabel: stage.timeEvidence === 'sourced' ? 'approximate, from the sources' : 'reconstruction',
      })),
      cameras: presets.map((preset): DirectorCamera => {
        const fixed = presetView(preset);
        const orbit = preset.kind === 'overview';
        return {
          id: preset.id,
          label: orbit ? `${preset.label} orbit` : preset.label,
          orbit,
          view: (angle) => (orbit ? { ...fixed, heading: (fixed.heading + angle) % 360 } : fixed),
          caption: (angle) => orbit
            ? `Overview at ${angle}°. Select again to orbit 45°.`
            : `${preset.label}. ${preset.note ?? ''}`.trim(),
        };
      }),
    };
  },
};

export const DIRECTED_BATTLES: readonly DirectedBattle[] = [hastings, waterloo];

export function directedBattle(battleId: string): DirectedBattle | undefined {
  return DIRECTED_BATTLES.find((entry) => entry.battleId === battleId);
}

export function directedView(viewId: string | undefined): DirectedBattle | undefined {
  return DIRECTED_BATTLES.find((entry) => entry.viewId === viewId);
}
