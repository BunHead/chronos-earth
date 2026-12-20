/** Data contract for lazy battle reconstructions. No rendering or I/O. */
export const MAX_BATTLE_TERRAIN_BYTES = 200_000;

const EVIDENCE = ['sourced', 'schematic', 'hypothetical', 'unknown'] as const;
const CALENDARS = ['julian', 'gregorian'] as const;
const PRECISIONS = ['year', 'month', 'day'] as const;
const CONFIDENCES = ['documented', 'approximate', 'schematic', 'unknown'] as const;
const THEATRES = ['land', 'naval', 'mixed'] as const;
const CAMERA_KINDS = ['overview', 'line-pov', 'free-orbit'] as const;
const FACINGS = ['north', 'south', 'east', 'west'] as const;

export type EvidenceLabel = typeof EVIDENCE[number];
export type Evidence = { evidence: EvidenceLabel; sourceUrl?: string; note?: string };
export type Claim<T> = Evidence & { value: T };

export interface BattleDate {
  calendar: typeof CALENDARS[number];
  precision: typeof PRECISIONS[number];
  /** Astronomical year numbering (year 0 is 1 BCE). */
  start: string;
  end?: string;
}

export interface BattleTerrainReference extends Evidence {
  file: string;
  source: string;
  sourceUrl: string;
  licence: string;
  licenceUrl: string;
  attribution: string;
  surveyDate: Claim<string | null>;
}

export interface BattleTerrainGrid {
  schemaVersion: 1;
  /** The terrain format uses its own projected bounding box and metre units. */
  crs: string;
  west: number;
  south: number;
  east: number;
  north: number;
  spacingMetres: number;
  columns: number;
  rows: number;
  /** Heights in decimetres, west to east, with rows north to south. */
  heightsDm: number[];
}

export interface BattleSceneGroup extends Evidence {
  id: string;
  side: string;
  kind: string;
  label: string;
  strength: Claim<{ min: number; max: number } | null>;
  position: Claim<{ eastMetres: number; southMetres: number } | null>;
  positionalConfidence: typeof CONFIDENCES[number];
  /** A drawing budget, independent of historical strength. */
  representatives: Claim<{
    count: number;
    columns: number;
    fileSpacingMetres: number;
    rankSpacingMetres: number;
  }>;
  /**
   * Optional: the formation a period troop kit should draw (for example a
   * Napoleonic line, column or square), which way it faces and its frontage.
   */
  formation?: Claim<{ shape: string; facing: typeof FACINGS[number]; frontageMetres: number }>;
}

/** An attack or movement drawn for one stage, in the scene's metres. */
export interface BattleSceneArrow {
  side: string;
  from: { eastMetres: number; southMetres: number };
  to: { eastMetres: number; southMetres: number };
}

export interface BattleCameraPreset extends Evidence {
  id: string;
  kind: typeof CAMERA_KINDS[number];
  label: string;
  /** Coordinates are east, height above ground and south, all in metres. */
  target: [number, number, number];
  orbit?: { azimuthRadians: number; elevationRadians: number; distanceMetres: number };
  eye?: [number, number, number];
}

export interface BattleSceneStage {
  stageId: string;
  name: Claim<string>;
  summary: Claim<string>;
  date: Claim<BattleDate | null>;
  localTime: Claim<string | null>;
  weather: Claim<string | null>;
  sun: Claim<{ azimuthDeg: number; altitudeDeg: number } | null>;
  groups: BattleSceneGroup[];
  cameraPresets: BattleCameraPreset[];
  captions: Claim<string>[];
  /** Optional attack and movement arrows for this stage. */
  arrows?: BattleSceneArrow[];
}

export interface BattleScene {
  schemaVersion: 1;
  id: string;
  battleId: string;
  theatre: Claim<typeof THEATRES[number]>;
  terrain: BattleTerrainReference;
  stages: BattleSceneStage[];
  todo: string[];
}

type Row = Record<string, unknown>;

function row(value: unknown): Row | undefined {
  if (value && typeof value === 'object' && !Array.isArray(value)) return value as Row;
}

const text = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const integer = (value: unknown): value is number => finite(value) && Number.isSafeInteger(value);
const id = (value: unknown): value is string => text(value) && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
const tuple = (value: unknown): boolean => Array.isArray(value) && value.length === 3 && value.every(finite);

function webUrl(value: unknown): boolean {
  if (!text(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}

function evidence(value: Row, path: string, issues: string[]) {
  if (!EVIDENCE.some(label => label === value.evidence)) issues.push(`${path}.evidence: expected an evidence label`);
  if (value.sourceUrl !== undefined && !webUrl(value.sourceUrl)) issues.push(`${path}.sourceUrl: expected an HTTPS URL`);
  if (!webUrl(value.sourceUrl) && !text(value.note)) issues.push(`${path}: expected a source URL or editorial note`);
  if (value.evidence === 'sourced' && !webUrl(value.sourceUrl)) issues.push(`${path}: sourced claims require an HTTPS source URL`);
}

function claim(value: unknown, path: string, issues: string[]): Row | undefined {
  const entry = row(value);
  if (!entry) {
    issues.push(`${path}: expected a claim with evidence`);
    return;
  }
  evidence(entry, path, issues);
  if (entry.evidence === 'unknown' && entry.value !== null) issues.push(`${path}: unknown claims must have a null value`);
  if (entry.value === null && entry.evidence !== 'unknown') issues.push(`${path}: null values must be labelled unknown`);
  return entry;
}

function requireClaim(value: unknown, path: string, issues: string[], accepts: (value: unknown) => boolean) {
  const entry = claim(value, path, issues);
  if (entry && !accepts(entry.value)) issues.push(`${path}.value: invalid value`);
}

function validateRows(value: unknown, path: string, issues: string[], visit: (value: Row, path: string) => void) {
  if (!Array.isArray(value) || !value.length) {
    issues.push(`${path}: expected at least one entry`);
    return;
  }
  for (const [index, entry] of value.entries()) {
    const data = row(entry);
    const itemPath = `${path}[${index}]`;
    if (data) visit(data, itemPath);
    else issues.push(`${itemPath}: expected an object`);
  }
}

function uniqueId(value: unknown, path: string, used: Set<string>, issues: string[]) {
  if (!id(value) || used.has(value)) issues.push(`${path}: expected a unique stable ID`);
  else used.add(value);
}

/** Julian day number, with year/month precision expanded to a date interval. */
function dayNumber(value: unknown, precision: unknown, calendar: unknown, end: boolean): number | undefined {
  if (!text(value) || !PRECISIONS.some(item => item === precision) || !CALENDARS.some(item => item === calendar)) return;
  const parts = /^(-?\d{4,6})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(value);
  if (!parts || (precision === 'year' && parts[2] !== undefined) ||
      (precision === 'month' && (parts[2] === undefined || parts[3] !== undefined)) ||
      (precision === 'day' && parts[3] === undefined)) return;
  const year = Number(parts[1]);
  const month = parts[2] === undefined ? (end ? 12 : 1) : Number(parts[2]);
  if (month < 1 || month > 12) return;
  const leap = year % 4 === 0 && (calendar === 'julian' || year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1]!;
  const day = parts[3] === undefined ? (end ? days : 1) : Number(parts[3]);
  if (day < 1 || day > days) return;
  const shift = Math.floor((14 - month) / 12);
  const y = year + 4800 - shift;
  const m = month + 12 * shift - 3;
  const base = day + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4);
  return calendar === 'julian' ? base - 32083 : base - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
}

function validateGroup(data: Row, path: string, issues: string[]) {
  evidence(data, path, issues);
  if (!id(data.side) || !id(data.kind) || !text(data.label)) issues.push(`${path}: expected side and kind keys and a label`);
  requireClaim(data.strength, `${path}.strength`, issues, (value) => {
    if (value === null) return true;
    const bounds = row(value);
    return !!bounds && integer(bounds.min) && integer(bounds.max) && bounds.min >= 0 && bounds.max >= bounds.min;
  });
  requireClaim(data.position, `${path}.position`, issues, (value) => {
    if (value === null) return data.positionalConfidence === 'unknown';
    const coordinates = row(value);
    return !!coordinates && finite(coordinates.eastMetres) && finite(coordinates.southMetres) &&
      CONFIDENCES.some(confidence => confidence !== 'unknown' && confidence === data.positionalConfidence);
  });
  requireClaim(data.representatives, `${path}.representatives`, issues, (value) => {
    const layout = row(value);
    return !!layout && integer(layout.count) && layout.count > 0 &&
      integer(layout.columns) && layout.columns > 0 && layout.columns <= layout.count &&
      finite(layout.fileSpacingMetres) && layout.fileSpacingMetres > 0 &&
      finite(layout.rankSpacingMetres) && layout.rankSpacingMetres !== 0;
  });
  if (data.formation !== undefined) {
    requireClaim(data.formation, `${path}.formation`, issues, (value) => {
      const formation = row(value);
      return !!formation && id(formation.shape) && FACINGS.some(facing => facing === formation.facing) &&
        finite(formation.frontageMetres) && formation.frontageMetres > 0;
    });
  }
}

function metres(value: unknown): boolean {
  const point = row(value);
  return !!point && finite(point.eastMetres) && finite(point.southMetres);
}

function validateCamera(data: Row, path: string, issues: string[]) {
  evidence(data, path, issues);
  const orbit = row(data.orbit);
  if (!text(data.label) || !tuple(data.target) || !CAMERA_KINDS.some(kind => kind === data.kind) ||
      (data.kind === 'line-pov' ? (!tuple(data.eye) || data.orbit !== undefined) :
        (!orbit || !finite(orbit.azimuthRadians) || !finite(orbit.elevationRadians) ||
          !finite(orbit.distanceMetres) || orbit.distanceMetres <= 0 || data.eye !== undefined))) {
    issues.push(`${path}: expected a labelled preset with a target and matching eye or orbit coordinates`);
  }
}

/** Validates untrusted JSON with the catalogue IDs and exact asset sizes supplied by the caller. */
export function validateBattleScene(input: unknown, catalogueIds: ReadonlySet<string>, terrainSizes: ReadonlyMap<string, number>): string[] {
  const issues: string[] = [];
  const data = row(input);
  if (!data) return ['scene: expected an object'];
  if (data.schemaVersion !== 1) issues.push('schemaVersion: expected 1');
  if (!id(data.id)) issues.push('id: expected a stable scene ID');
  if (!id(data.battleId) || !catalogueIds.has(data.battleId)) issues.push('battleId: not found in the battle catalogue');
  requireClaim(data.theatre, 'theatre', issues, value => THEATRES.some(theatre => theatre === value));
  const terrain = row(data.terrain);
  if (!terrain) issues.push('terrain: expected a terrain reference');
  else {
    evidence(terrain, 'terrain', issues);
    if (!text(terrain.source) || !webUrl(terrain.sourceUrl) || !text(terrain.attribution)) issues.push('terrain: expected source, source URL and attribution');
    if (!text(terrain.licence) || !webUrl(terrain.licenceUrl)) issues.push('terrain: expected licence and HTTPS licence URL');
    requireClaim(terrain.surveyDate, 'terrain.surveyDate', issues, value => value === null ||
      dayNumber(value, 'day', 'gregorian', false) !== undefined);
    if (!text(terrain.file) || !/^[a-z0-9]+(?:-[a-z0-9]+)*\.json$/.test(terrain.file)) issues.push('terrain.file: expected a local terrain JSON filename');
    else {
      const bytes = terrainSizes.get(terrain.file);
      if (!integer(bytes) || bytes <= 0) issues.push('terrain.file: asset is missing or empty');
      else if (bytes > MAX_BATTLE_TERRAIN_BYTES) issues.push(`terrain.file: exceeds ${MAX_BATTLE_TERRAIN_BYTES} bytes`);
    }
  }

  const stageIds = new Set<string>();
  let lastStart = -Infinity;
  validateRows(data.stages, 'stages', issues, (stage, path) => {
    uniqueId(stage.stageId, `${path}.stageId`, stageIds, issues);
    requireClaim(stage.name, `${path}.name`, issues, text);
    requireClaim(stage.summary, `${path}.summary`, issues, text);
    const dateClaim = claim(stage.date, `${path}.date`, issues);
    if (dateClaim && dateClaim.value !== null) {
      const date = row(dateClaim.value);
      const start = date && dayNumber(date.start, date.precision, date.calendar, false);
      const end = date && dayNumber(date.end === undefined ? date.start : date.end, date.precision, date.calendar, true);
      if (start === undefined || end === undefined || start > end) issues.push(`${path}.date: invalid date or date range`);
      else if (start < lastStart) issues.push(`${path}.date: stages are out of chronological order`);
      else lastStart = start;
    }
    requireClaim(stage.localTime, `${path}.localTime`, issues, value => value === null || (text(value) && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)));
    requireClaim(stage.weather, `${path}.weather`, issues, value => value === null || text(value));
    requireClaim(stage.sun, `${path}.sun`, issues, (value) => {
      if (value === null) return true;
      const angles = row(value);
      return !!angles && finite(angles.azimuthDeg) && angles.azimuthDeg >= 0 && angles.azimuthDeg < 360 &&
        finite(angles.altitudeDeg) && Math.abs(angles.altitudeDeg) <= 90;
    });
    const groups = new Set<string>();
    validateRows(stage.groups, `${path}.groups`, issues, (group, itemPath) => {
      uniqueId(group.id, `${itemPath}.id`, groups, issues);
      validateGroup(group, itemPath, issues);
    });
    const cameras = new Set<string>();
    validateRows(stage.cameraPresets, `${path}.cameraPresets`, issues, (camera, itemPath) => {
      uniqueId(camera.id, `${itemPath}.id`, cameras, issues);
      validateCamera(camera, itemPath, issues);
    });
    validateRows(stage.captions, `${path}.captions`, issues, (caption, itemPath) => requireClaim(caption, itemPath, issues, text));
    if (stage.arrows !== undefined) {
      if (!Array.isArray(stage.arrows)) issues.push(`${path}.arrows: expected a list`);
      else for (const [index, entry] of stage.arrows.entries()) {
        const arrow = row(entry);
        if (!arrow || !id(arrow.side) || !metres(arrow.from) || !metres(arrow.to)) {
          issues.push(`${path}.arrows[${index}]: expected a side key and from/to metres`);
        }
      }
    }
  });
  if (!Array.isArray(data.todo) || !data.todo.every(text)) issues.push('todo: expected a list of editorial follow-ups');
  return issues;
}

/** Validates dimensions, order metadata and sample count of the versioned terrain format. */
export function validateBattleTerrain(input: unknown): string[] {
  const data = row(input);
  if (!data || data.schemaVersion !== 1 || !text(data.crs)) return ['terrain grid: expected schema version 1 and a coordinate system'];
  const { west, south, east, north, spacingMetres, columns, rows, heightsDm } = data;
  if (!finite(west) || !finite(south) || !finite(east) || !finite(north) ||
      !finite(spacingMetres) || spacingMetres <= 0 ||
      !integer(columns) || columns < 2 || !integer(rows) || rows < 2 ||
      east - west !== (columns - 1) * spacingMetres || north - south !== (rows - 1) * spacingMetres) {
    return ['terrain grid: inconsistent bounds, spacing or dimensions'];
  }
  if (!Array.isArray(heightsDm) || heightsDm.length !== columns * rows || !heightsDm.every(integer)) {
    return ['terrain grid: expected one integer decimetre height per grid point'];
  }
  return [];
}
