import { useSyncExternalStore } from 'react';
import type { Stop } from './LifeTrail';
import curated from '../data/trails.json';

export interface AdditionalPlace {
  place: string;
  lat: number;
  lon: number;
  label: string;
  evidence: 'Fact' | 'Theory';
  source: string;
  url: string;
}
export interface GeneratedTrailData { stops: Stop[]; additionalPlaces: AdditionalPlace[] }
export interface GeneratedStyle { color: string; colorName: string; pattern: number }
export interface GeneratedPerson {
  id: string;
  name: string;
  start: number;
  end: number;
  vehicle: string;
  generatedStyle: GeneratedStyle;
}

export const generatedPatterns = [
  { name: 'Long dashes', marker: 'crosses', dash: '12 6', segments: [[-.33, .33]], shape: 'M6 5Q14 15 26 26M5 25Q16 17 25 6' },
] as const;

export function generatedPattern(style: GeneratedStyle) {
  return generatedPatterns[style.pattern % generatedPatterns.length] ?? generatedPatterns[0];
}

// Every Life Trail uses the original dark red with a white outline.
export const trailStyle: GeneratedStyle = { color: '#961421', colorName: 'Red', pattern: 0 };

const dataUrl = (file: string) => new URL(import.meta.env.BASE_URL + 'data/' + file, document.baseURI);

/** Rows are [id, name, birth year, death year, Wikidata ID if it differs]. */
export function parseTrailIndex(data: unknown): GeneratedPerson[] {
  const rows = (data as { people?: unknown } | null)?.people;
  if (!Array.isArray(rows) || !rows.length) throw new Error('Invalid Life Trail list');
  return rows.map(row => {
    const [id, name, start, end] = row as [string, string, number, number];
    if (typeof id !== 'string' || typeof name !== 'string' || !Number.isInteger(start) || !Number.isInteger(end)) {
      throw new Error('Invalid Life Trail list');
    }
    return { id, name, start, end, vehicle: end < 1500 ? 'horse' : end < 1850 ? 'carriage' : 'gripsack', generatedStyle: trailStyle };
  }).filter(({ id }) => !Object.prototype.hasOwnProperty.call(curated, id));
}

// The list is fetched the first time someone uses the picker or opens a person.
// It stays out of the bundle, so adding trails costs nothing at startup.
interface TrailIndex { status: 'idle' | 'loading' | 'ready' | 'error'; people: GeneratedPerson[] }
const nobody: GeneratedPerson[] = [];
let index: TrailIndex = { status: 'idle', people: nobody };
let indexRequest: Promise<GeneratedPerson[]> | undefined;
const listeners = new Set<() => void>();
const setIndex = (next: TrailIndex) => {
  index = next;
  listeners.forEach(listener => listener());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};
export const trailIndex = () => index;
export const useTrailIndex = () => useSyncExternalStore(subscribe, trailIndex, trailIndex);

export function loadTrailIndex(): Promise<GeneratedPerson[]> {
  if (indexRequest) return indexRequest;
  setIndex({ status: 'loading', people: nobody });
  indexRequest = fetch(dataUrl('life-trails-index.json')).then(async response => {
    if (!response.ok) throw new Error('Could not load the Life Trail list (' + response.status + ')');
    const people = parseTrailIndex(await response.json());
    setIndex({ status: 'ready', people });
    return people;
  }).catch(error => {
    indexRequest = undefined;
    setIndex({ status: 'error', people: nobody });
    throw error;
  });
  return indexRequest;
}

const cache = new Map<string, Promise<GeneratedTrailData>>();

export function loadGeneratedTrail(id: string): Promise<GeneratedTrailData> {
  const existing = cache.get(id);
  if (existing) return existing;
  const request = fetch(dataUrl('life-trails/' + encodeURIComponent(id) + '.json')).then(async response => {
    if (!response.ok) throw new Error('Could not load Life Trail (' + response.status + ')');
    const data = await response.json() as GeneratedTrailData;
    if (!Array.isArray(data.stops) || data.stops.length < 2 || !Array.isArray(data.additionalPlaces)) {
      throw new Error('Invalid Life Trail data');
    }
    return data;
  }).catch(error => {
    cache.delete(id);
    throw error;
  });
  cache.set(id, request);
  return request;
}
