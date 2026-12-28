/**
 * The famous curated monuments carry their Wikidata id and exact P625
 * coordinates (scripts/add-curated-places.mjs, MONUMENT_FIXES), and a 3D
 * button appears only where the fleet holds an honest model for that place.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { monumentModelForName } from './panel';

type Row = { id: string; name: string; lat: number; lon: number; wikidataId?: string };
const events: Row[] = JSON.parse(
  readFileSync(join(__dirname, '..', '..', 'public', 'data', 'imported', 'events.json'), 'utf8'),
).events;
const byId = new Map(events.map((e) => [e.id, e]));

describe('famous monuments', () => {
  it('carry Wikidata ids and P625 coordinates (spot check)', () => {
    const spot: Array<[string, string, number, number]> = [
      ['cur-great-pyramid', 'Q37200', 29.97915, 31.13422],
      ['cur-colosseum', 'Q10285', 41.89028, 12.49222],
      ['cur-angkor-wat', 'Q43473', 13.4125, 103.86667],
      ['cur-taj-mahal', 'Q9141', 27.175, 78.04194],
      ['cur-forbidden-city', 'Q80290', 39.916, 116.397], // on the palace's axis, at the Hall of Supreme Harmony
      ['cur-ahu-tongariki', 'Q3448354', -27.1258, -109.2769],
    ];
    for (const [id, qid, lat, lon] of spot) {
      const row = byId.get(id);
      expect(row, `${id} missing`).toBeTruthy();
      expect(row!.wikidataId).toBe(qid);
      expect(row!.lat).toBeCloseTo(lat, 3);
      expect(row!.lon).toBeCloseTo(lon, 3);
    }
  });

  it('get a 3D model only where one is accurate', () => {
    for (const id of ['cur-great-pyramid', 'cur-colosseum', 'cur-parthenon', 'cur-angkor-wat', 'cur-machu-picchu', 'cur-forbidden-city', 'cur-taj-mahal']) {
      expect(monumentModelForName(byId.get(id)!.name), id).not.toBeNull();
    }
    // 'Petra' is the whole city, 1.3 km from the Treasury (which has its own pin and model).
    // No model in the fleet looks like these — and never the impact crater.
    for (const id of ['cur-petra', 'cur-rapa-nui', 'cur-ahu-tongariki']) {
      expect(monumentModelForName(byId.get(id)!.name), id).toBeNull();
    }
  });
  it('the Great Wall has its earliest phase (7th century BC) as well as the Ming Badaling pin', () => {
    const early = events.find((e) => e.id === 'cur-great-wall-earliest') as (Row & { startYear: number }) | undefined;
    const ming = events.find((e) => e.id === 'cur-great-wall-badaling') as (Row & { startYear: number }) | undefined;
    expect(early, 'earliest-wall pin').toBeTruthy();
    expect(early!.startYear).toBe(-700); // Wikidata Q12501 inception; Wikipedia: "first walls date to the 7th century BC"
    expect([early!.lat, early!.lon]).toEqual([33.25, 112.98]); // Fangcheng County, Henan (Chu)
    // The Ming pin is untouched, and keeps its 3D model.
    expect(ming!.startYear).toBe(1505);
    expect([ming!.lat, ming!.lon]).toEqual([40.36, 116.02]);
    expect(ming!.wikidataId).toBe('Q12501');
    expect(monumentModelForName(ming!.name)).toBe('great-wall');
    // The Ming brick model must not stand on the Chu wall.
    expect(monumentModelForName(early!.name)).toBeNull();
  });
});
