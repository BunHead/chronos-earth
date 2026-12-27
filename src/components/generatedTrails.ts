import type { Stop } from './LifeTrail';
import generated from '../data/generated-trails.json';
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

export const generatedPatterns = [
  { name: 'Long dashes', marker: 'crosses', dash: '12 6', segments: [[-.33, .33]], shape: 'M6 5Q14 15 26 26M5 25Q16 17 25 6' },
  { name: 'Short dashes', marker: 'circles', dash: '6 6', segments: [[-.22, .22]], shape: 'M16 5A11 11 0 1 0 16 27A11 11 0 1 0 16 5' },
  { name: 'Dash and dot', marker: 'diamonds', dash: '14 5 2 5', segments: [[-.4, .05], [.27, .37]], shape: 'M16 4L28 16L16 28L4 16Z' },
  { name: 'Dotted', marker: 'squares', dash: '2 6', segments: [[-.3, -.2], [.2, .3]], shape: 'M6 6H26V26H6Z' },
] as const;

export function generatedPattern(style: GeneratedStyle) {
  return generatedPatterns[style.pattern % generatedPatterns.length] ?? generatedPatterns[0];
}

export const generatedPeople = Object.entries(generated)
  .filter(([id]) => !Object.prototype.hasOwnProperty.call(curated, id))
  .map(([id, person]) => ({
    ...person, id, stops: [] as Stop[], additionalPlaces: [] as AdditionalPlace[],
    generatedStyle: { color: person.color, colorName: person.colorName, pattern: person.pattern },
  }));

const cache = new Map<string, Promise<GeneratedTrailData>>();

export function loadGeneratedTrail(id: string): Promise<GeneratedTrailData> {
  const existing = cache.get(id);
  if (existing) return existing;
  if (!generatedPeople.some(p => p.id === id)) return Promise.reject(new Error('Unknown Life Trail'));
  const url = new URL(import.meta.env.BASE_URL + 'data/life-trails/' + encodeURIComponent(id) + '.json', document.baseURI);
  const request = fetch(url).then(async response => {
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
