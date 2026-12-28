import { describe, expect, test } from 'vitest';
import { formatTime, yearToYearsBP } from '../lib/timeScale';
import { wikiPageUrl } from '../lib/wikiImage';
import { people } from './LifeTrail';
import { vehicles } from './globeTrail';

// Birth and death, vehicle, and landmark stops the route must pass in this order.
const explorers = [
  { id: 'q7331', name: 'Ibn Battuta', vehicle: 'dhow', born: 1304, died: 1368, wiki: 'Ibn_Battuta', route: [
    [1325, 'Tangier'], [1326, 'Mecca'], [1330, 'Kilwa'], [1334, 'Delhi'], [1343, 'Malé'],
    [1345, 'Quanzhou'], [1349, 'Tangier'], [1353, 'Timbuktu'], [1354, 'Fez']] },
  { id: 'q7333', name: 'Zheng He', vehicle: 'junk', born: 1371, died: 1433, wiki: 'Zheng_He', route: [
    [1405, 'Liujiagang'], [1407, 'Palembang'], [1407, 'Nanjing'], [1409, 'Pulau Sembilan'], [1409, 'Nanjing'], [1411, 'Kotte'], [1411, 'Nanjing'],
    [1414, 'Malacca'], [1414, 'Hormuz'], [1415, 'Semudera'], [1415, 'Nanjing'], [1417, 'Quanzhou'], [1419, 'Malindi'], [1419, 'Nanjing'],
    [1422, 'Nanjing'], [1431, 'Changle'], [1433, 'Calicut']] },
  { id: 'q1496', name: 'Ferdinand Magellan', vehicle: 'carrack', born: 1480, died: 1521, wiki: 'Ferdinand_Magellan', route: [
    [1511, 'Malacca'], [1519, 'Sanlúcar'], [1520, 'Puerto San Julián'], [1520, 'Cape Virgenes'],
    [1521, 'Guam'], [1521, 'Cebu'], [1521, 'Mactan']] },
  { id: 'q7324', name: 'James Cook', vehicle: 'collier', born: 1728, died: 1779, wiki: 'James_Cook', route: [
    [1768, 'Plymouth'], [1769, 'Matavai'], [1770, 'Botany Bay'], [1770, 'Possession Island'], [1770, 'Batavia'], [1771, 'The Downs'],
    [1772, 'Plymouth'], [1773, 'Antarctic Circle'], [1774, 'Farthest south'], [1775, 'Spithead'],
    [1776, 'Plymouth'], [1778, 'Nootka'], [1778, 'Unalaska'], [1779, 'Kealakekua']] },
] as const;

describe.each(explorers)('$name', ({ id, name, vehicle, born, died, wiki, route }) => {
  const person = people.find(p => p.id === id)!;

  test('has its own marker and Wikipedia page', () => {
    expect(person).toMatchObject({ name, vehicle });
    expect(vehicles[vehicle]).toContain('<path');
    expect(wikiPageUrl(person.name)).toBe(`https://en.wikipedia.org/wiki/${wiki}`);
    expect(person.stops.some(s => s.url.startsWith('https://en.wikipedia.org/wiki/'))).toBe(true);
  });

  test('runs from birth to death with CE dates', () => {
    expect(person.stops[0].year).toBe(born);
    expect(person.stops[person.stops.length - 1].year).toBe(died);
    for (const { year } of person.stops) expect(formatTime(yearToYearsBP(year))).toBe(`${year} CE`);
  });

  test('passes its landmark stops in order', () => {
    let from = 0;
    for (const [year, place] of route) {
      const at = person.stops.findIndex((s, i) => i >= from && s.year === year && s.place.startsWith(place));
      expect(at, `${year} ${place} after stop ${from}`).toBeGreaterThanOrEqual(from);
      from = at + 1;
    }
  });

  test('cites only free sources', () => {
    const free = ['en.wikipedia.org', 'www.wikidata.org', 'www.gutenberg.org'];
    for (const s of person.stops) expect(free).toContain(new URL(s.url).hostname);
  });
});
