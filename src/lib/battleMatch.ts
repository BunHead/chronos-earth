import type { Battle, TimelineEvent } from './types';

// Reviewed article titles where the curated name differs. Never treat every
// source as an alias (e.g. Gate Pā links to the whole Tauranga campaign).
const articles: Record<string, string> = {
  'malacca-1511': 'Capture of Malacca (1511)',
  'elmina-1625': 'Battle of Elmina (1625)',
  'megiddo-1457bce': 'Battle of Megiddo (15th century BC)',
  alesia: 'Battle of Alesia',
  yarmouk: 'Battle of the Yarmuk',
  'badger-mouth': 'Battle of Yehuling',
  'samarkand-1220': 'Siege of Samarkand (1220)',
  grunwald: 'Battle of Grunwald',
  'breitenfeld-1631': 'Battle of Breitenfeld (1631)',
  pinjarra: 'Pinjarra massacre',
  ruapekapeka: 'Battle of Ruapekapeka',
  'eureka-stockade': 'Eureka Rebellion',
  passchendaele: 'Battle of Passchendaele',
  'amiens-1918': 'Battle of Amiens (1918)',
  'd-day': 'Normandy landings',
  'falaise-pocket': 'Falaise pocket',
  'pusan-perimeter': 'Battle of Pusan Perimeter',
  'khe-sanh': 'Battle of Khe Sanh',
  'fall-of-saigon': 'Fall of Saigon',
  'battle-of-kyiv-2022': 'Battle of Kyiv (2022)',
  'kherson-counteroffensive': '2022 Kherson counteroffensive',
};

function key(value: string) {
  return value.normalize('NFD').toLowerCase().replace(/\p{M}/gu, '').replace(/[\p{P}\s]+/gu, ' ').trim();
}

// Distance is only a veto. Allow for rounded coordinates and dispersed sites.
function nearby(a: TimelineEvent, b: Battle) {
  const rad = Math.PI / 180;
  const h = Math.sin((a.lat - b.lat) * rad / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((a.lon - b.lon) * rad / 2) ** 2;
  return h <= Math.sin(50 / (2 * 6371)) ** 2;
}

export function battleCandidates(event: TimelineEvent, battles: Battle[]): Battle[] {
  if (event.category !== 'battle') return [];
  const name = key(event.name);
  const wiki = key(event.wikiTitle ?? '');
  const exact: Battle[] = [];
  const fallback: Battle[] = [];
  for (const battle of battles) {
    if (battle.kind === 'war' || battle.year !== event.startYear || !nearby(event, battle)) continue;
    // Only the dataset's dedicated "Wikidata: Q…" links identify the subject.
    const ids = battle.links.flatMap(({ label, url }) => {
      const id = /^https:\/\/(?:www\.)?wikidata\.org\/wiki\/(Q\d+)$/.exec(url)?.[1];
      return id && label === 'Wikidata: ' + id ? [id] : [];
    });
    if (ids.length && event.wikidataId) {
      if (ids.every(id => id === event.wikidataId)) exact.push(battle);
      continue;
    }
    const title = key(battle.name);
    const alias = key(articles[battle.id] ?? '');
    if ((name && (name === title || name === alias)) || (wiki && (wiki === title || wiki === alias))) {
      fallback.push(battle);
    }
  }
  return exact.length ? exact : fallback;
}
