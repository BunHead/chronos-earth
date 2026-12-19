/**
 * The Battle of Waterloo, 18 June 1815, as an on-map reconstruction.
 *
 * Research: docs/research/battles/waterloo-1815.md. The scene record
 * (public/data/battle-scenes/waterloo-1815.json) carries the stages, the
 * formations and every evidence label; this module turns it into a staged
 * battle on its own relief, drawn with the shared Napoleonic troop kit.
 *
 * Local coordinates are metres east and south of WATERLOO_CENTRE on WGS 84,
 * the frame the terrain was built in (scripts/build-waterloo-terrain.mjs).
 */
import * as Cesium from 'cesium';
import { fetchData } from '../fetchData';
import type { BattleScene, BattleSceneGroup, BattleTerrainGrid, EvidenceLabel } from '../battleScene';
import type { BattleArrow, BattleTerrain, BattleUnit, BattleView } from '../types';
import { addFieldTerrain, degreesToLocal, fieldHeight, localFrame } from '../battleField';
import type { SceneField } from '../globeBattles';
import {
  formationLayout,
  isNapoleonicFormation,
  isNapoleonicKind,
  liteCount,
  napoleonicFigure,
  type NapoleonicDress,
} from '../troops/napoleonic';

export const WATERLOO_MAP_ID = 'waterloo-on-map';
export const WATERLOO_CENTRE = { lat: 50.676, lon: 4.414 } as const;
/** Real ground the 100-wide choreography grid spans. */
export const WATERLOO_FIELD_M = 4000;
export const waterlooPosition = localFrame(WATERLOO_CENTRE);

const base = `${import.meta.env.BASE_URL}data/battle-scenes/`;
const WIKIDATA = 'https://www.wikidata.org/wiki/';

/** The three armies, with legend colours (not uniform colours). */
export const WATERLOO_ARMIES = {
  allied: { name: "Wellington's allied army", short: 'Allied', color: '#c8473d', dress: 'british', side: 'a' },
  prussian: { name: "Blücher's Prussian army", short: 'Prussian', color: '#8c96a3', dress: 'prussian', side: 'a' },
  french: { name: 'French Army of the North', short: 'French', color: '#4f74d6', dress: 'french', side: 'b' },
} as const satisfies Record<string, { name: string; short: string; color: string; dress: NapoleonicDress; side: 'a' | 'b' }>;
type Army = keyof typeof WATERLOO_ARMIES;

export interface Landmark {
  id: string;
  name: string;
  /** What it was in 1815, in one plain sentence. */
  role: string;
  east: number;
  south: number;
  evidence: EvidenceLabel;
  sourceUrl: string;
  /** Drawn on the map; false for things that did not exist in 1815. */
  drawn: boolean;
}

const place = (lat: number, lon: number) => {
  const { east, south } = degreesToLocal(WATERLOO_CENTRE, lat, lon);
  return { east: Math.round(east), south: Math.round(south) };
};

/** Coordinates from Wikidata (WGS 84), checked 19 December 2026. */
export const WATERLOO_LANDMARKS: Landmark[] = [
  { id: 'hougoumont', name: 'Hougoumont', ...place(50.670555555, 4.394166666), evidence: 'sourced', sourceUrl: `${WIKIDATA}Q2269566`, drawn: true,
    role: "Walled château and farm in front of Wellington's right, fought over all day." },
  { id: 'la-haye-sainte', name: 'La Haye Sainte', ...place(50.678057, 4.411853), evidence: 'sourced', sourceUrl: `${WIKIDATA}Q1798856`, drawn: true,
    role: "Walled farm on the Brussels road in front of Wellington's centre, held by the King's German Legion." },
  { id: 'papelotte', name: 'Papelotte', ...place(50.6802, 4.43382), evidence: 'sourced', sourceUrl: `${WIKIDATA}Q16034599`, drawn: true,
    role: "Farm on Wellington's left, commanding the road the Prussians used." },
  { id: 'mont-saint-jean-ridge', name: 'Mont-Saint-Jean ridge', east: -180, south: -470, evidence: 'sourced', drawn: true,
    sourceUrl: 'https://en.wikipedia.org/wiki/Battle_of_Waterloo',
    role: 'The low ridge Wellington held, his infantry mostly behind its crest. The crest line drawn is traced from modern terrain.' },
  { id: 'mont-saint-jean-farm', name: 'Mont-Saint-Jean farm', ...place(50.6856, 4.40944), evidence: 'sourced', sourceUrl: `${WIKIDATA}Q16034598`, drawn: true,
    role: 'Farm behind the ridge on the Brussels road.' },
  { id: 'la-belle-alliance', name: 'La Belle Alliance', ...place(50.668333333, 4.413611111), evidence: 'sourced', sourceUrl: `${WIKIDATA}Q2894672`, drawn: true,
    role: "Inn on the French ridge, near Napoleon's position." },
  { id: 'plancenoit', name: 'Plancenoit', ...place(50.6603, 4.4292), evidence: 'sourced', sourceUrl: `${WIKIDATA}Q365861`, drawn: true,
    role: 'Village on the French right rear, fought over by the Prussians and the Imperial Guard.' },
  { id: 'lions-mound', name: "Lion's Mound (built 1823–1826)", ...place(50.678106, 4.405389), evidence: 'sourced', sourceUrl: `${WIKIDATA}Q31985`, drawn: false,
    role: 'Not there in 1815. Its earth was dug from the ridge; it is removed from this terrain.' },
];

const landmark = (id: string) => WATERLOO_LANDMARKS.find((entry) => entry.id === id)!;

/** Crest of the ridge, traced from the terrain (schematic, as the HUD says). */
export const RIDGE_CREST: [number, number][] = [
  [-1500, -440], [-1000, -430], [-500, -410], [-180, -470], [200, -560], [600, -680], [1100, -760], [1600, -820],
];

/** Roads, schematic: placed through the landmarks, not traced from a survey. */
const ROADS: { name: string; sunken?: boolean; points: [number, number][] }[] = [
  { name: 'Brussels–Charleroi road', points: [[-357, -2000], [-249, -1068], [-152, -229], [-27, 853], [105, 2000]] },
  { name: 'Nivelles road', points: [[-260, -1250], [-700, -450], [-1050, 450], [-1450, 2000]] },
  { name: 'Ohain road (sunken lane)', sunken: true, points: [[-2000, -560], [-900, -500], [-180, -470], [400, -600], [1000, -720], [2000, -850]] },
];

/** Woods and orchards, illustrative. */
const WOODS: { name: string; east: number; south: number; rx: number; ry: number }[] = [
  { name: 'Hougoumont wood', east: -1390, south: 820, rx: 170, ry: 140 },
  { name: 'Hougoumont orchard', east: -1290, south: 600, rx: 70, ry: 80 },
  { name: 'Bois de Paris', east: 2050, south: 1150, rx: 320, ry: 380 },
];

/** Farm buildings: [east, south] of the centre, width, depth and wall height in metres; rotation in degrees. */
const BUILDINGS: { at: string; dx: number; ds: number; w: number; d: number; h: number; rot: number }[] = [
  // Hougoumont: château, great barn, farmhouse and the walled garden.
  { at: 'hougoumont', dx: 0, ds: 0, w: 22, d: 14, h: 11, rot: 8 },
  { at: 'hougoumont', dx: -28, ds: -10, w: 36, d: 10, h: 8, rot: 8 },
  { at: 'hougoumont', dx: 10, ds: -32, w: 30, d: 10, h: 7, rot: 8 },
  // The walled garden east of the buildings: four walls.
  { at: 'hougoumont', dx: 40, ds: 0, w: 2, d: 90, h: 2.5, rot: 8 },
  { at: 'hougoumont', dx: 140, ds: 0, w: 2, d: 90, h: 2.5, rot: 8 },
  { at: 'hougoumont', dx: 90, ds: -45, w: 100, d: 2, h: 2.5, rot: 8 },
  { at: 'hougoumont', dx: 90, ds: 45, w: 100, d: 2, h: 2.5, rot: 8 },
  { at: 'la-haye-sainte', dx: 0, ds: -12, w: 34, d: 10, h: 8, rot: 15 },
  { at: 'la-haye-sainte', dx: -14, ds: 6, w: 10, d: 30, h: 7, rot: 15 },
  { at: 'la-haye-sainte', dx: 14, ds: 12, w: 3, d: 34, h: 3, rot: 15 },
  { at: 'papelotte', dx: 0, ds: 0, w: 26, d: 10, h: 8, rot: -10 },
  { at: 'papelotte', dx: -12, ds: 16, w: 10, d: 22, h: 7, rot: -10 },
  { at: 'mont-saint-jean-farm', dx: 0, ds: 0, w: 40, d: 12, h: 8, rot: 15 },
  { at: 'mont-saint-jean-farm', dx: 18, ds: 18, w: 12, d: 30, h: 7, rot: 15 },
  { at: 'la-belle-alliance', dx: 0, ds: 0, w: 20, d: 9, h: 7, rot: 10 },
];

export interface StageInfo {
  id: string;
  name: string;
  /** Local mean time, HH:MM. */
  time: string;
  timeEvidence: EvidenceLabel;
  timeNote: string;
  summary: string;
  weather: string | null;
}

export function waterlooStages(record: BattleScene): StageInfo[] {
  return record.stages.map((stage) => ({
    id: stage.stageId,
    name: stage.name.value,
    time: stage.localTime.value ?? '',
    timeEvidence: stage.localTime.evidence,
    timeNote: stage.localTime.note ?? '',
    summary: stage.summary.value,
    weather: stage.weather.value,
  }));
}

const toGrid = (east: number, south: number): [number, number] =>
  [50 + (east / WATERLOO_FIELD_M) * 100, 35 + (south / WATERLOO_FIELD_M) * 100];

function armyOf(group: Pick<BattleSceneGroup, 'side'>): Army {
  if (group.side in WATERLOO_ARMIES) return group.side as Army;
  throw new Error(`Unknown Waterloo army: ${group.side}`);
}

/** The ridge as a crest line (2D map) and its bounding band (3D renderers). */
function ridgeFeature(): BattleTerrain {
  const points = RIDGE_CREST.map(([e, s]) => toGrid(e, s));
  const xs = points.map((p) => p[0]);
  return {
    type: 'ridge', label: 'Mont-Saint-Jean ridge', points,
    x: (Math.min(...xs) + Math.max(...xs)) / 2,
    y: points.reduce((sum, p) => sum + p[1], 0) / points.length,
    w: Math.max(...xs) - Math.min(...xs),
    h: 4,
  };
}

/** The scene record as the battle view the globe, HUD and 2D map share. */
export function waterlooView(record: BattleScene): BattleView {
  const first = record.stages[0];
  const units: BattleUnit[] = first.groups.map((group) => {
    const army = WATERLOO_ARMIES[armyOf(group)];
    if (!isNapoleonicKind(group.kind)) throw new Error(`Not a Napoleonic kit kind: ${group.kind}`);
    const figure = napoleonicFigure(group.kind, army.dress);
    const rows = record.stages.map((stage) => stage.groups.find((g) => g.id === group.id));
    if (rows.some((row) => !row)) throw new Error(`Missing Waterloo group in a stage: ${group.id}`);
    const points = rows.map((row) => row!.position.value);
    // An absent force waits where it will enter, so it appears there.
    const entry = points.find((p) => p) ?? { eastMetres: 0, southMetres: 0 };
    return {
      id: group.id,
      side: army.side,
      color: army.color,
      label: group.label,
      shape: figure.shape,
      helmet: figure.helmet,
      size: Math.max(0.6, Math.min(1.4, group.representatives.value.count / 70)),
      present: points.map(Boolean),
      pos: points.map((p) => toGrid((p ?? entry).eastMetres, (p ?? entry).southMetres)),
    };
  });
  const terrain: BattleTerrain[] = [
    ridgeFeature(),
    ...ROADS.map((road): BattleTerrain => ({ type: 'road', label: road.name, points: road.points.map(([e, s]) => toGrid(e, s)) })),
    ...WOODS.filter((wood) => wood.rx > 100).map((wood): BattleTerrain => {
      const [x, y] = toGrid(wood.east, wood.south);
      return { type: 'forest', x, y, r: (wood.rx / WATERLOO_FIELD_M) * 100, label: wood.name };
    }),
    ...WATERLOO_LANDMARKS.filter((entry) => entry.drawn && entry.id !== 'mont-saint-jean-ridge').map((entry): BattleTerrain => {
      const [x, y] = toGrid(entry.east, entry.south);
      return { type: 'town', x, y, r: 1.4, label: entry.name };
    }),
  ];
  const stages = waterlooStages(record);
  return {
    id: WATERLOO_MAP_ID,
    title: 'Battle of Waterloo',
    subtitle: '18 June 1815 · On-map reconstruction',
    sides: {
      a: { name: `${WATERLOO_ARMIES.allied.name} and ${WATERLOO_ARMIES.prussian.name}`, color: WATERLOO_ARMIES.allied.color },
      b: { name: WATERLOO_ARMIES.french.name, color: WATERLOO_ARMIES.french.color },
    },
    terrain,
    units,
    loser: 'b',
    phases: record.stages.map((stage, index) => ({
      name: `${stages[index].time} · ${stage.name.value}`,
      narration: `${stage.summary.value} Time: about ${stages[index].time} local mean time (${stages[index].timeEvidence}). Positions are schematic.`,
      arrows: (stage.arrows ?? []).map((arrow): BattleArrow => {
        const army = WATERLOO_ARMIES[armyOf(arrow)];
        return {
          side: army.side,
          color: army.color,
          from: toGrid(arrow.from.eastMetres, arrow.from.southMetres),
          to: toGrid(arrow.to.eastMetres, arrow.to.southMetres),
        };
      }),
    })),
  };
}

/**
 * Figure offsets in grid units for every group in every stage, drawn with
 * the Napoleonic kit. A group keeps the same figure count in every stage so
 * each man can walk from his place in a line to his place in a square.
 */
export function waterlooLayouts(record: BattleScene, lite: boolean): Map<string, [number, number][][]> {
  const out = new Map<string, [number, number][][]>();
  const metresPerGrid = WATERLOO_FIELD_M / 100;
  for (const group of record.stages[0].groups) {
    const count = lite ? liteCount(group.representatives.value.count) : group.representatives.value.count;
    out.set(group.id, record.stages.map((stage) => {
      const row = stage.groups.find((g) => g.id === group.id)!;
      const formation = row.formation?.value;
      const shape = isNapoleonicFormation(formation?.shape) ? formation.shape : 'column';
      return formationLayout(shape, count, {
        frontage: formation?.frontageMetres ?? 300,
        facing: formation?.facing ?? 'north',
      }).map(([east, south]) => [east / metresPerGrid, south / metresPerGrid] as [number, number]);
    }));
  }
  return out;
}

/** Where powder smoke stands in each stage: over the guns and the hardest fighting. */
const SMOKE: [number, number][][] = [
  [[-1400, 700], [-1330, 760], [-300, -470]],
  [[330, 420], [200, 420], [460, 420], [330, -420], [-300, -470]],
  [[330, 420], [-640, -320], [-450, -400], [1300, 1250]],
  [[-152, -229], [-60, -300], [1100, 1720], [1250, 1650], [330, 420]],
  [[-560, -330], [-650, -420], [1000, 1760], [1500, -430], [-152, -229]],
];

/**
 * The relief painting: fields of ripening crops (tall rye and wheat are
 * recorded in general accounts), roads, woods and farm yards, hill-shaded from
 * the north-west. Colours illustrate; only the heights are data.
 */
export function waterlooRelief(terrain: BattleTerrainGrid, lite: boolean): HTMLCanvasElement {
  const size = lite ? 512 : 1536;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d')!;
  const image = context.createImageData(size, size);
  const width = (terrain.columns - 1) * terrain.spacingMetres;
  const half = width / 2;
  let seed = 1815;
  for (let row = 0; row < size; row++) {
    const y = (row / (size - 1) - 0.5) * width;
    for (let col = 0; col < size; col++) {
      const x = (col / (size - 1) - 0.5) * width;
      const h = fieldHeight(terrain, x, y);
      const east = (fieldHeight(terrain, x + 20, y) - fieldHeight(terrain, x - 20, y)) / 40;
      const south = (fieldHeight(terrain, x, y + 20) - fieldHeight(terrain, x, y - 20)) / 40;
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const grain = 16 * (seed / 4294967296 - 0.5);
      const light = Cesium.Math.clamp(1 + 6 * east - 5 * south, 0.55, 1.4);
      const crest = Cesium.Math.clamp((h - 105) / 32, 0, 1);
      // Field parcels: long straight strips of different crops, illustrative.
      const parcel = Math.floor((x * 0.94 + y * 0.34) / 70);
      const strip = ((parcel * 2654435761) >>> 0) % 3;
      const r = (84 + 64 * crest + strip * 9) * light + grain;
      const g = (104 + 46 * crest + strip * 5) * light + grain;
      const b = (58 + 20 * crest - strip * 3) * light + grain * 0.6;
      const offset = 4 * (row * size + col);
      image.data[offset] = r;
      image.data[offset + 1] = g;
      image.data[offset + 2] = b;
      const edge = Math.min(col, row, size - 1 - col, size - 1 - row);
      image.data[offset + 3] = 255 * Math.min(1, edge / (size / 14));
    }
  }
  context.putImageData(image, 0, 0);
  context.globalCompositeOperation = 'source-atop';
  const px = size / width;
  const at = (east: number, south: number): [number, number] => [(east + half) * px, (south + half) * px];
  // Roads: pale tracks, the sunken Ohain lane darker.
  context.lineCap = 'round';
  context.lineJoin = 'round';
  for (const road of ROADS) {
    context.strokeStyle = road.sunken ? '#5b4a33' : '#c9b48a';
    context.lineWidth = Math.max(1.5, (road.sunken ? 7 : 9) * px);
    context.beginPath();
    road.points.forEach(([e, s], i) => (i ? context.lineTo(...at(e, s)) : context.moveTo(...at(e, s))));
    context.stroke();
  }
  // Woods and orchards: overlapping crowns with shadows.
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (const wood of WOODS) {
    const crowns = Math.round((wood.rx * wood.ry) / (lite ? 260 : 90));
    for (let i = 0; i < crowns; i++) {
      const angle = random() * Math.PI * 2;
      const reach = Math.sqrt(random());
      const [cx, cy] = at(wood.east + Math.cos(angle) * wood.rx * reach, wood.south + Math.sin(angle) * wood.ry * reach);
      const radius = (4 + random() * 4) * px;
      context.fillStyle = '#16261488';
      context.beginPath();
      context.arc(cx + radius * 0.4, cy + radius * 0.4, radius * 1.1, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = random() < 0.5 ? '#35502c' : '#456232';
      context.beginPath();
      context.arc(cx, cy, radius, 0, Math.PI * 2);
      context.fill();
    }
  }
  // Farm yards: trodden ground around each compound.
  for (const entry of WATERLOO_LANDMARKS) {
    if (!entry.drawn || entry.id === 'mont-saint-jean-ridge' || entry.id === 'plancenoit') continue;
    const [cx, cy] = at(entry.east, entry.south);
    context.fillStyle = '#9a8a6a';
    context.fillRect(cx - 32 * px, cy - 28 * px, 64 * px, 56 * px);
  }
  // Plancenoit: a scatter of cottages and gardens.
  const village = landmark('plancenoit');
  for (let i = 0; i < (lite ? 30 : 90); i++) {
    const [cx, cy] = at(village.east + (random() - 0.5) * 360, village.south + (random() - 0.5) * 300);
    context.fillStyle = random() < 0.5 ? '#8c6f55' : '#6f7d4a';
    context.fillRect(cx, cy, 9 * px, 7 * px);
  }
  return canvas;
}

/** Farm buildings as simple shaded blocks; their plans are schematic. */
function waterlooBuildings(terrain: BattleTerrainGrid): Cesium.Primitive {
  const instances = BUILDINGS.map((building) => {
    const anchor = landmark(building.at);
    const turn = Cesium.Math.toRadians(building.rot);
    const east = anchor.east + building.dx * Math.cos(turn) - building.ds * Math.sin(turn);
    const south = anchor.south + building.dx * Math.sin(turn) + building.ds * Math.cos(turn);
    const ground = fieldHeight(terrain, east, south);
    const frame = Cesium.Transforms.eastNorthUpToFixedFrame(waterlooPosition(east, south, ground + building.h / 2 - 0.5));
    const modelMatrix = Cesium.Matrix4.multiplyByMatrix3(frame, Cesium.Matrix3.fromRotationZ(-turn), new Cesium.Matrix4());
    const wall = building.h < 4;
    return new Cesium.GeometryInstance({
      geometry: Cesium.BoxGeometry.fromDimensions({
        dimensions: new Cesium.Cartesian3(building.w, building.d, building.h),
        vertexFormat: Cesium.PerInstanceColorAppearance.VERTEX_FORMAT,
      }),
      modelMatrix,
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(
          Cesium.Color.fromCssColorString(wall ? '#d8cdb8' : '#e6dccb'),
        ),
      },
    });
  });
  return new Cesium.Primitive({
    geometryInstances: instances,
    appearance: new Cesium.PerInstanceColorAppearance({ closed: true }),
    asynchronous: false,
  });
}

/** Waterloo as a scene field: relief, farms, landmark labels, kit formations and smoke. */
export function waterlooField(record: BattleScene, terrain: BattleTerrainGrid, still: () => boolean, lite: boolean): SceneField {
  const layouts = waterlooLayouts(record, lite);
  const kinds = new Map(record.stages[0].groups.map((group) => [group.id, group.kind]));
  return {
    terrain,
    fieldMetres: WATERLOO_FIELD_M,
    position: waterlooPosition,
    still,
    lite,
    ground: (viewer) => [
      addFieldTerrain(viewer, terrain, waterlooPosition, waterlooRelief(terrain, lite)),
      viewer.scene.primitives.add(waterlooBuildings(terrain)),
    ],
    layout: (id, phase) => layouts.get(id)?.[Math.min(phase, record.stages.length - 1)],
    figureScale: (id) => ((kinds.get(id) ?? '').endsWith('cavalry') ? 0.72 : 0.66),
    labelRange: 2600,
    arrowStyle: 'attack',
    places: WATERLOO_LANDMARKS.filter((entry) => entry.drawn).map(({ name, east, south }) => ({ name, east, south })),
    smoke: (phase) => SMOKE[Math.min(phase, SMOKE.length - 1)] ?? [],
    moveMs: 3600,
  };
}

async function read<T>(file: string): Promise<T> {
  const response = await fetchData(base + file);
  if (!response.ok) throw new Error(`Waterloo asset unavailable: ${file}`);
  return response.json() as Promise<T>;
}

export async function loadWaterlooMap() {
  const [record, terrain] = await Promise.all([
    read<BattleScene>('waterloo-1815.json'),
    read<BattleTerrainGrid>('waterloo-1815-terrain.json'),
  ]);
  return { record, terrain, view: waterlooView(record) };
}
