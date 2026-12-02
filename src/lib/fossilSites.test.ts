/**
 * The famous fossil sites (scripts/add-fossil-sites.mjs) are on the globe,
 * once each, where Wikidata says they are.
 *
 * Property checks, not counts: every row the script lists must be in the
 * events file, carry its Q-id and article, sit on the planet, be dated to the
 * year it was found (not the age of its rocks), and be the ONLY pin with that
 * Q-id — the script refuses to add a row the globe already has.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FOSSIL_SITES } from '../../scripts/add-fossil-sites.mjs';

interface Row {
  id: string;
  name: string;
  category: string;
  startYear: number;
  lat: number;
  lon: number;
  wikidataId?: string;
  wikiTitle?: string;
  dateNote?: string;
  placeNote?: string;
  summary?: string;
  sourceUrl?: string;
}

// Pins added in a later batch that sit closer than 25 km to an older pin, each a different
// site; their own batch test checks the smaller gap. Older batch tests skip them.
const LATER_CLOSE = new Set([
  'cur-fossil-vindija', 'cur-fossil-kapthurin', 'cur-fossil-nor-geghi', 'cur-fossil-kulna',
  'cur-fossil-kebara', 'cur-fossil-mammoth-cave-wa',
]);

const events: Row[] = JSON.parse(
  readFileSync(join(__dirname, '..', '..', 'public', 'data', 'imported', 'events.json'), 'utf8'),
).events;

describe('fossil sites', () => {
  it('every listed site is on the globe as written', () => {
    for (const s of FOSSIL_SITES as Row[]) {
      const row = events.find((e) => e.id === s.id);
      expect(row, s.id).toBeDefined();
      expect(row!.wikidataId, s.id).toMatch(/^Q\d+$/);
      expect(row!.wikiTitle, s.id).toBeTruthy();
      expect(row!.category, s.id).toBe('discovery');
      expect(Math.abs(row!.lat), s.id).toBeLessThanOrEqual(90);
      expect(Math.abs(row!.lon), s.id).toBeLessThanOrEqual(180);
      // The year it was FOUND; the rock's age (millions of years) is in the note.
      // Big Bone Lick's mastodons were picked up in 1739, the earliest find listed.
      expect(row!.startYear, s.id).toBeGreaterThanOrEqual(1700);
      expect(row!.startYear, s.id).toBeLessThanOrEqual(new Date().getFullYear());
      expect(row!.dateNote, s.id).toMatch(/million years/);
    }
  });

  it('no fossil site is pinned twice', () => {
    for (const s of FOSSIL_SITES as Row[]) {
      const same = events.filter((e) => e.wikidataId === s.wikidataId);
      expect(same.map((e) => e.id), s.id).toEqual([s.id]);
    }
  });

  it('no two fossil sites share a spot', () => {
    // A duplicate under a different Q-id (a formation and its quarry, say)
    // would still stack two pins; keep every pair at least 1 km apart.
    const rad = Math.PI / 180;
    const km = (a: Row, b: Row) =>
      2 * 6371 * Math.asin(Math.sqrt(
        Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
          Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2,
      ));
    const all = FOSSIL_SITES as Row[];
    for (let i = 0; i < all.length; i++)
      for (let j = i + 1; j < all.length; j++)
        expect(km(all[i], all[j]), `${all[i].id} / ${all[j].id}`).toBeGreaterThan(1);
  });

  it('keeps the checked dates (22 Oct 2026 Wikidata/Wikipedia pass)', () => {
    const year = (id: string) => (FOSSIL_SITES as Row[]).find((s) => s.id === `cur-fossil-${id}`)?.startYear;
    expect(year('tendaguru')).toBe(1906); // Sattler saw the bones in 1906; Fraas came in 1907
    expect(year('trinil')).toBe(1891);
    expect(year('sirius-passet')).toBe(1984);
  });

  it('batch 4 (25 Oct 2026) fills thin regions with cited, plain-link rows and no stacked pins', () => {
    const batch4 = [
      'toros-menalla', 'tugen-hills', 'nariokotome', 'uraha', 'wonderwerk', 'kem-kem', 'milodon', 'lujan',
      'shanidar', 'azykh', 'ust-ishim', 'malta', 'mata-menge', 'riversleigh', 'vega-island', 'hateg', 'oase',
      'krapina', 'krasiejow', 'mezhyrich', 'sungir',
    ].map((id) => `cur-fossil-${id}`);
    const rad = Math.PI / 180;
    const km = (a: Row, b: Row) =>
      2 * 6371 * Math.asin(Math.sqrt(
        Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
          Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2,
      ));
    const discoveries = events.filter((e) => e.category === 'discovery');
    for (const id of batch4) {
      const s = (FOSSIL_SITES as Row[]).find((r) => r.id === id)!;
      expect(s, id).toBeDefined();
      expect(s.summary, id).toBeTruthy();
      // One plain https link: no spaces, no markdown, no second URL glued on.
      expect(s.sourceUrl, id).toMatch(/^https:\/\/[^\s()[\]<>]+$/);
      expect(s.sourceUrl!.indexOf('http', 1), id).toBe(-1);
      // Every new pin is in a gap: no other find within 25 km.
      for (const e of discoveries)
        if (e.id !== id && !LATER_CLOSE.has(e.id)) expect(km(s, e), `${id} / ${e.id}`).toBeGreaterThan(25);
    }
  });

  it('keeps the batch 4 fossil fact-check fixes (25 Oct 2026)', () => {
    const row = (id: string) => events.find((e) => e.id === id)!;
    expect(row('q18390905').lat).toBeCloseTo(-7.41, 2); // Mojokerto child: Perning, not the town
    expect(row('q3068249').lat).toBeCloseTo(19.61, 2); // Tepexpan man: Tepexpan, not mid-lake
    expect(row('cur-wrangel-mammoths').lon).toBeCloseTo(-179.4, 1); // the lost minus sign
    for (const id of ['q2424134', 'q1354365']) expect(row(id).dateNote, id).toMatch(/^Uncertain/);
  });

  it('batch 5 (27 Oct 2026) fills thin regions with cited, plain-link rows and no stacked pins', () => {
    const batch5 = [
      'predmosti', 'mezmaiskaya', 'bacho-kiro', 'iharkut', 'obi-rakhmat', 'bisitun', 'dederiyeh', 'kuldana',
      'fort-ternan', 'ileret', 'cal-orcko', 'villa-de-leyva', 'cerro-fortaleza', 'mount-buckley', 'cape-paterson',
      'koonwarra', 'lightning-ridge', 'honeycomb-hill', 'makauwahi', 'phu-kum-khao',
    ].map((id) => `cur-fossil-${id}`);
    const rad = Math.PI / 180;
    const km = (a: Row, b: Row) =>
      2 * 6371 * Math.asin(Math.sqrt(
        Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
          Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2,
      ));
    const discoveries = events.filter((e) => e.category === 'discovery');
    for (const id of batch5) {
      const s = (FOSSIL_SITES as Row[]).find((r) => r.id === id)!;
      expect(s, id).toBeDefined();
      expect(events.find((e) => e.id === id), id).toBeDefined();
      expect(s.wikidataId, id).toMatch(/^Q\d+$/);
      expect(s.summary, id).toBeTruthy();
      // The rock's age is in the note, in millions of years; the year is when it was found.
      expect(s.dateNote, id).toMatch(/million years/);
      expect(s.startYear, id).toBeGreaterThan(1800);
      // One plain https link: no spaces, no markdown, no second URL glued on.
      expect(s.sourceUrl, id).toMatch(/^https:\/\/[^\s()[\]<>]+$/);
      expect(s.sourceUrl!.indexOf('http', 1), id).toBe(-1);
      // Every new pin is in a gap: no other find within 25 km.
      for (const e of discoveries)
        if (e.id !== id && !LATER_CLOSE.has(e.id)) expect(km(s, e), `${id} / ${e.id}`).toBeGreaterThan(25);
    }
  });

  it('keeps the batch 5 fossil fact-check fix (27 Oct 2026)', () => {
    const row = (id: string) => events.find((e) => e.id === id)!;
    // (Atacama skeleton: batch 8 on main already marks it uncertain; see the batch 8 test.)
    const zuiyo = row('q2985169'); // Zuiyo-maru carcass: off Christchurch, not mid-North Island
    expect(zuiyo.lat).toBeCloseTo(-43.53, 2);
    expect(zuiyo.placeNote).toBeUndefined();
    expect(zuiyo.dateNote).toMatch(/^Uncertain/);
  });

  it('batch 2 rows (23 Oct 2026) carry a one-line summary and a plain source link', () => {
    const batch2 = (FOSSIL_SITES as Row[]).filter((s) => s.summary !== undefined);
    expect(batch2.length).toBeGreaterThanOrEqual(20);
    for (const s of batch2) {
      const row = events.find((e) => e.id === s.id)!;
      expect(row.summary, s.id).toBe(s.summary);
      expect(row.summary!.length, s.id).toBeLessThanOrEqual(140);
      expect(row.summary, s.id).not.toMatch(/\n/);
      // One plain https URL: no spaces, no separators, no markdown, and it parses.
      expect(row.sourceUrl, s.id).toMatch(/^https:\/\/[^\s;,()<>\[\]]+$/);
      expect(() => new URL(row.sourceUrl!), s.id).not.toThrow();
    }
    // Favours the thin regions: these were the gaps on the globe.
    const ids = batch2.map((s) => s.id.replace('cur-fossil-', ''));
    // Callao Cave is pinned once, as cur-find-callao (scripts/add-discoveries-2015-2026.mjs).
    for (const id of ['malapa', 'cerro-ballena', 'gogo', 'kirkpatrick', 'james-ross-island'])
      expect(ids, id).toContain(id);
  });

  it('keeps the fossil fact-check fixes (accuracy-fixes.json, 23 Oct 2026)', () => {
    const fixes = JSON.parse(
      readFileSync(join(__dirname, '..', '..', 'scripts', 'data', 'accuracy-fixes.json'), 'utf8'),
    ).fixes as Record<string, Record<string, unknown>>;
    const ours = Object.keys(fixes).filter((id) => String(fixes[id].why).startsWith('Fossil fact-check'));
    expect(ours.length).toBeGreaterThanOrEqual(9);
    for (const id of ours) {
      expect(fixes[id].source, id).toMatch(/^https:\/\/[^\s;,]+$/);
      const row = events.find((e) => e.id === id)!;
      expect(row, id).toBeDefined();
      for (const k of ['lat', 'lon', 'startYear', 'dateNote'] as const)
        if (fixes[id][k] != null) expect(row[k], `${id}.${k}`).toBe(fixes[id][k]);
      if (fixes[id].placeNote === null) expect(row.placeNote, id).toBeUndefined();
      if (String(fixes[id].why).includes('still uncertain')) expect(row.dateNote, id).toMatch(/^Uncertain/);
    }
    // Country-centre pins moved to the find: Argentinosaurus to Plaza Huincul.
    const argentino = events.find((e) => e.id === 'q130859')!;
    expect(argentino.lat).toBeCloseTo(-38.93, 1);
    expect(events.find((e) => e.id === 'q278863')!.startYear).toBe(1994); // Little Foot
  });

  it('batch 3 (24 Oct 2026) fills the thin regions without stacking on an existing find', () => {
    const batch3 = [
      'koro-toro', 'kanapoi', 'border-cave', 'rooidraai', 'kirkwood', 'rusinga', 'saldanha', 'melka-kunture',
      'tabon', 'hathnora', 'kota', 'dera-bugti', 'jinniushan', 'yana', 'emu-bay', 'callabonna', 'kow-swamp',
      'cuddie-springs', 'winton', 'mangahouanga', 'santa-maria', 'pisco', 'taima-taima',
    ].map((id) => `cur-fossil-${id}`);
    const rad = Math.PI / 180;
    const km = (a: Row, b: Row) =>
      2 * 6371 * Math.asin(Math.sqrt(
        Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
          Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2,
      ));
    const discoveries = events.filter((e) => e.category === 'discovery');
    for (const id of batch3) {
      const s = (FOSSIL_SITES as Row[]).find((r) => r.id === id)!;
      expect(s, id).toBeDefined();
      expect(s.summary, id).toBeTruthy();
      // Every new pin is in a gap: no other find within 25 km.
      for (const e of discoveries)
        if (e.id !== id && !LATER_CLOSE.has(e.id)) expect(km(s, e), `${id} / ${e.id}`).toBeGreaterThan(25);
    }
  });

  it('keeps the batch 3 fossil fact-check fixes (24 Oct 2026)', () => {
    const row = (id: string) => events.find((e) => e.id === id)!;
    // Quetzalcoatlus was on the Hell Creek pin in North Dakota; it was found in Big Bend, Texas.
    expect(row('q131205').lat).toBeCloseTo(29.3, 1);
    // Dakota no longer sits on top of the Hell Creek pin.
    const hell = row('cur-fossil-hell-creek');
    expect([row('q3501566').lat, row('q3501566').lon]).not.toEqual([hell.lat, hell.lon]);
    expect(row('q76138037').lat).toBeCloseTo(49.52, 1); // Scotty: Eastend, not mid-Saskatchewan
    expect(row('q1952802').startYear).toBe(1968); // Mungo Lady, before Mungo Man (1974)
    // Country-centre pins moved to the find, and the country-centre note went with them.
    for (const id of ['q131565', 'q100196']) expect(row(id).placeNote, id).toBeUndefined();
    expect(row('q131565').lat).toBeCloseTo(50.73, 1); // Ichthyosaurus: Lyme Regis
    for (const id of ['q131475', 'q5209906', 'q27163629', 'q15807308'])
      expect(row(id).dateNote, id).toMatch(/^Uncertain/);
  });

  it('batch 8 (2 Nov 2026) adds cited, plain-link rows in gaps, each with its own Q-id', () => {
    const batch8 = [
      'kotelnich', 'dikika', 'kocabas', 'madygen', 'ubeidiya', 'bouri', 'kiik-koba', 'alcoota', 'misliya', 'mukawa',
      'al-wusta', 'zachelmie', 'devils-lair', 'ampasambazimba', 'binagadi', 'tighennif', 'starunia', 'cueva-fell',
      'fuyan', 'peninj', 'lothagam', 'muttaburra', 'eromanga',
    ].map((id) => `cur-fossil-${id}`);
    // Crowded valleys, different sites: Dikika is 12 km from the Hadar (Lucy) pins, Misliya 13 km from
    // Qafzeh, 'Ubeidiya 10 km from another Galilee find, Bouri 24 km from Ardi.
    const gaps: Record<string, number> = {
      'cur-fossil-dikika': 10, 'cur-fossil-misliya': 10, 'cur-fossil-ubeidiya': 8, 'cur-fossil-bouri': 20,
    };
    const rad = Math.PI / 180;
    const km = (a: Row, b: Row) =>
      2 * 6371 * Math.asin(Math.sqrt(
        Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
          Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2,
      ));
    const discoveries = events.filter((e) => e.category === 'discovery');
    for (const id of batch8) {
      const s = (FOSSIL_SITES as Row[]).find((r) => r.id === id)!;
      expect(s, id).toBeDefined();
      expect(s.summary, id).toBeTruthy();
      expect(s.summary!.length, id).toBeLessThan(120); // one line
      expect(s.sourceUrl, id).toMatch(/^https:\/\/[^\s()[\]<>]+$/);
      expect(s.sourceUrl!.indexOf('http', 1), id).toBe(-1);
      expect(Math.abs(s.lat), id).toBeLessThanOrEqual(90);
      expect(Math.abs(s.lon), id).toBeLessThanOrEqual(180);
      expect(s.startYear, id).toBeGreaterThan(1800); // the year found, not the age of the rocks
      expect(events.filter((e) => e.wikidataId === s.wikidataId), id).toHaveLength(1);
      const gap = gaps[id] ?? 25;
      for (const e of discoveries)
        if (e.id !== id && !LATER_CLOSE.has(e.id)) expect(km(s, e), `${id} / ${e.id}`).toBeGreaterThan(gap);
    }
  });

  it('keeps the batch 8 fossil fact-check fixes (2 Nov 2026)', () => {
    const row = (id: string) => events.find((e) => e.id === id)!;
    expect(row('q927721').lat).toBeCloseTo(52.85, 2); // Weerdinge Men: by Weerdinge, not the German side of the moor
    expect(row('q12155967').dateNote).toMatch(/^Uncertain/); // Atacama skeleton: only the desert is known
  });

  it('batch 6 (29 Oct 2026) fills thin regions with cited, plain-link rows in gaps', () => {
    const batch6 = [
      'gona', 'ain-hanech', 'haua-fteah', 'nazlet-khater', 'qesem', 'ksar-akil', 'vertesszolos', 'ganovce', 'mladec',
      'afontova-gora', 'shishugou', 'bissekty', 'urumaco', 'la-amarga', 'santa-cruz', 'peiropolis', 'pyramid-valley',
      'broome',
    ].map((id) => `cur-fossil-${id}`);
    const rad = Math.PI / 180;
    const km = (a: Row, b: Row) =>
      2 * 6371 * Math.asin(Math.sqrt(
        Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
          Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2,
      ));
    const discoveries = events.filter((e) => e.category === 'discovery');
    const fossilish = /fossil|skull|skeleton|hominin|dinosaur|neanderthal|homo |mammoth|cave/i;
    for (const id of batch6) {
      const s = (FOSSIL_SITES as Row[]).find((r) => r.id === id)!;
      expect(s, id).toBeDefined();
      expect(s.summary!.length, id).toBeLessThanOrEqual(140);
      // One plain https link: no spaces, commas, brackets or markdown, and it parses.
      expect(s.sourceUrl, id).toMatch(/^https:\/\/[^\s;,()<>[\]]+$/);
      expect(s.sourceUrl!.indexOf('http', 1), id).toBe(-1);
      expect(() => new URL(s.sourceUrl!), id).not.toThrow();
      for (const e of discoveries) {
        if (e.id === id) continue;
        // No other fossil or early-human find within 25 km; unrelated finds
        // (the Lod Mosaic near Qesem, Ahiram's coffin near Ksar Akil) 15 km.
        const fossil = e.id.startsWith('cur-fossil-') || fossilish.test(`${e.name} ${e.dateNote ?? ''}`);
        // Batch 11's Nesher Ramla is a different site, 23 km from Qesem.
        const gap = e.id === 'cur-fossil-nesher-ramla' ? 20 : fossil ? 25 : 15;
        expect(km(s, e), `${id} / ${e.id}`).toBeGreaterThan(gap);
      }
    }
  });

  it('batch 7 (1 Nov 2026) adds cited, plain-link rows in gaps, each with its own Q-id', () => {
    const batch7 = [
      'jebel-faya', 'okladnikov', 'apidima', 'ouled-abdoun', 'pinnacle-point', 'iren-dabasu', 'batagaika',
      'sataplia', 'balanica', 'mamontovaya-kurya', 'gongwangling', 'ukhaa-tolgod', 'gesher-benot-yaaqov',
    ].map((id) => `cur-fossil-${id}`);
    const rad = Math.PI / 180;
    const km = (a: Row, b: Row) =>
      2 * 6371 * Math.asin(Math.sqrt(
        Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
          Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2,
      ));
    const discoveries = events.filter((e) => e.category === 'discovery');
    for (const id of batch7) {
      const s = (FOSSIL_SITES as Row[]).find((r) => r.id === id)!;
      expect(s, id).toBeDefined();
      expect(s.summary, id).toBeTruthy();
      expect(s.summary!.length, id).toBeLessThan(120); // one line
      expect(s.sourceUrl, id).toMatch(/^https:\/\/[^\s()[\]<>]+$/);
      expect(s.sourceUrl!.indexOf('http', 1), id).toBe(-1);
      expect(Math.abs(s.lat), id).toBeLessThanOrEqual(90);
      expect(Math.abs(s.lon), id).toBeLessThanOrEqual(180);
      expect(s.startYear, id).toBeGreaterThan(1800); // the year found, not the age of the rocks
      expect(events.filter((e) => e.wikidataId === s.wikidataId), id).toHaveLength(1);
      // Galilee is crowded: Gesher Benot Ya'aqov is 19 km from Amud 1 and 22 km from the Magdala stone,
      // different sites, so it gets a 15 km gap instead of 25.
      const gap = id === 'cur-fossil-gesher-benot-yaaqov' ? 15 : 25;
      for (const e of discoveries)
        if (e.id !== id && !LATER_CLOSE.has(e.id)) expect(km(s, e), `${id} / ${e.id}`).toBeGreaterThan(gap);
    }
  });

  it('keeps the batch 7 fossil fact-check fixes (1 Nov 2026)', () => {
    const row = (id: string) => events.find((e) => e.id === id)!;
    expect(row('q1102309').lat).toBeCloseTo(53.53, 2); // Clonycavan Man: Ballivor, not mid-County Meath
    expect(row('q1214533').lat).toBeCloseTo(45.14, 2); // Lovers of Valdaro: Valdaro, not mid-province
    expect(row('q7863768').dateNote).toMatch(/^Uncertain/); // UA 8699: formation at a rounded point
  });

  it('batch 9 (2 Nov 2026) adds cited, plain-link rows in gaps, each with its own Q-id', () => {
    const batch9 = [
      'sibudu', 'diepkloof', 'shum-laka', 'wadi-kubbaniya', 'crato', 'auca-mahuevo', 'la-colonia',
      'canadon-asfalto', 'riwat', 'pedra-furada', 'mezine', 'kostenki', 'hukawng', 'kathu-pan', 'hayonim', 'zhiren',
    ].map((id) => `cur-fossil-${id}`);
    // Different sites close to others: Hayonim is 13 km from Manot Cave, Wadi Kubbaniya 13 km from a pin at Philae.
    const gaps: Record<string, number> = { 'cur-fossil-hayonim': 10, 'cur-fossil-wadi-kubbaniya': 10 };
    const rad = Math.PI / 180;
    const km = (a: Row, b: Row) =>
      2 * 6371 * Math.asin(Math.sqrt(
        Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
          Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2,
      ));
    const discoveries = events.filter((e) => e.category === 'discovery');
    for (const id of batch9) {
      const s = (FOSSIL_SITES as Row[]).find((r) => r.id === id)!;
      expect(s, id).toBeDefined();
      expect(s.summary, id).toBeTruthy();
      expect(s.summary!.length, id).toBeLessThan(120); // one line
      // A plain link: https, no spaces or brackets, nothing but ASCII (accents are %-encoded), one URL only.
      expect(s.sourceUrl, id).toMatch(/^https:\/\/[!-~]+$/);
      expect(s.sourceUrl, id).not.toMatch(/[\s()[\]<>]/);
      expect(s.sourceUrl!.indexOf('http', 1), id).toBe(-1);
      expect(Math.abs(s.lat), id).toBeLessThanOrEqual(90);
      expect(Math.abs(s.lon), id).toBeLessThanOrEqual(180);
      expect(s.startYear, id).toBeGreaterThan(1800); // the year found, not the age of the rocks
      expect(s.startYear, id).toBeLessThanOrEqual(2026);
      expect(events.filter((e) => e.wikidataId === s.wikidataId), id).toHaveLength(1);
      expect(events.find((e) => e.id === id), id).toMatchObject({ lat: s.lat, lon: s.lon, startYear: s.startYear });
      const gap = gaps[id] ?? 25;
      for (const e of discoveries)
        if (e.id !== id && !LATER_CLOSE.has(e.id)) expect(km(s, e), `${id} / ${e.id}`).toBeGreaterThan(gap);
    }
  });

  it('batch 10 (3 Nov 2026) adds cited, plain-link rows in gaps, each with its own Q-id', () => {
    const batch10 = [
      'kebara', 'vindija', 'karain', 'pestera-muierilor', 'kulna', 'nor-geghi', 'jwalapuram',
      'kapthurin', 'porc-epic', 'tiouraren', 'echkar', 'pikimachay', 'mammoth-cave-wa',
    ].map((id) => `cur-fossil-${id}`);
    // Different sites close to others: Kebara is 7 km from the Pilate Stone at Caesarea, Mammoth Cave 7 km
    // from Devil's Lair; Vindija (22 km from Krapina), Nor Geghi, Kůlna and Kapthurin sit 21–26 km from theirs.
    const gaps: Record<string, number> = {
      'cur-fossil-kebara': 5, 'cur-fossil-mammoth-cave-wa': 5,
      'cur-fossil-vindija': 15, 'cur-fossil-nor-geghi': 15, 'cur-fossil-kulna': 15, 'cur-fossil-kapthurin': 15,
    };
    // Named pairs that are two different finds but sit closer than the gap above. Each gets its own,
    // smaller floor so it still fails if one pin is ever moved onto the other. Do not add a pair
    // without checking both places on Wikidata.
    //   Nor Geghi / Karashamb goblet (q29982195, added by the nightly harvest's fetch-discoveries.mjs
    //   on 25 Nov 2026): a Bronze Age silver goblet found in 1987 in a kurgan at Karashamb, pinned on
    //   Karashamb village (Wikidata Q29982195 "discovered at" P189 -> Q3192955, 40.405 N 44.576 E).
    //   Nor Geghi 1 is a Palaeolithic tool site pinned on Nor Geghi village (Q934995,
    //   40.321 N 44.580 E). Two villages in Kotayk Province, about 9.3 km apart; both pins are right.
    const pairGaps: Record<string, number> = { 'cur-fossil-nor-geghi|q29982195': 8 };
    const rad = Math.PI / 180;
    const km = (a: Row, b: Row) =>
      2 * 6371 * Math.asin(Math.sqrt(
        Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
          Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2,
      ));
    const discoveries = events.filter((e) => e.category === 'discovery');
    for (const id of batch10) {
      const s = (FOSSIL_SITES as Row[]).find((r) => r.id === id)!;
      const gapTo = (e: Row) => pairGaps[`${id}|${e.id}`] ?? gaps[id] ?? 25;
      expect(s, id).toBeDefined();
      expect(s.wikidataId, id).toMatch(/^Q\d+$/);
      expect(s.summary, id).toBeTruthy();
      expect(s.summary!.length, id).toBeLessThan(120); // one line
      // A plain link: https, no spaces or brackets, nothing but ASCII (accents are %-encoded), one URL only.
      expect(s.sourceUrl, id).toMatch(/^https:\/\/[!-~]+$/);
      expect(s.sourceUrl, id).not.toMatch(/[\s()[\]<>]/);
      expect(s.sourceUrl!.indexOf('http', 1), id).toBe(-1);
      expect(s.dateNote, id).toMatch(/million years|years old/); // the age of the find is in the panel
      expect(Math.abs(s.lat), id).toBeLessThanOrEqual(90);
      expect(Math.abs(s.lon), id).toBeLessThanOrEqual(180);
      expect(s.startYear, id).toBeGreaterThan(1800); // the year found, not the age of the rocks
      expect(s.startYear, id).toBeLessThanOrEqual(2026);
      expect(events.filter((e) => e.wikidataId === s.wikidataId), id).toHaveLength(1);
      expect(events.find((e) => e.id === id), id).toMatchObject({ lat: s.lat, lon: s.lon, startYear: s.startYear });
      for (const e of discoveries)
        if (e.id !== id) expect(km(s, e), `${id} / ${e.id}`).toBeGreaterThan(gapTo(e));
    }
  });

  it('batch 11 (4 Nov 2026) adds cited, plain-link rows in gaps, each with its own Q-id', () => {
    const batch11 = [
      'romualdo', 'doushantuo', 'jiufotang', 'fezouata', 'kap-kobenhavn', 'shungura', 'nesher-ramla', 'pindai', 'hualong',
    ].map((id) => `cur-fossil-${id}`);
    // Nesher Ramla is a different site 5 km from where the Gezer calendar was found.
    const gaps: Record<string, number> = { 'cur-fossil-nesher-ramla': 4 };
    const rad = Math.PI / 180;
    const km = (a: Row, b: Row) =>
      2 * 6371 * Math.asin(Math.sqrt(
        Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
          Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2,
      ));
    const discoveries = events.filter((e) => e.category === 'discovery');
    for (const id of batch11) {
      const s = (FOSSIL_SITES as Row[]).find((r) => r.id === id)!;
      expect(s, id).toBeDefined();
      expect(s.summary, id).toBeTruthy();
      expect(s.summary!.length, id).toBeLessThan(120); // one line
      expect(s.sourceUrl, id).toMatch(/^https:\/\/[^\s()[\]<>]+$/);
      expect(s.sourceUrl!.indexOf('http', 1), id).toBe(-1);
      expect(s.wikidataId, id).toMatch(/^Q\d+$/);
      expect(Math.abs(s.lat), id).toBeLessThanOrEqual(90);
      expect(Math.abs(s.lon), id).toBeLessThanOrEqual(180);
      expect(s.startYear, id).toBeGreaterThan(1800); // the year found, not the age of the rocks
      expect(s.dateNote, id).toMatch(/million years/); // the age of the rocks goes in the note
      expect(events.filter((e) => e.wikidataId === s.wikidataId), id).toHaveLength(1);
      expect(events.find((e) => e.id === id), id).toMatchObject({ lat: s.lat, lon: s.lon, startYear: s.startYear });
      const gap = gaps[id] ?? 25;
      for (const e of discoveries)
        if (e.id !== id) expect(km(s, e), `${id} / ${e.id}`).toBeGreaterThan(gap);
    }
  });

  it('keeps the batch 10 fossil fact-check mark (3 Nov 2026)', () => {
    const fixes = JSON.parse(
      readFileSync(join(__dirname, '..', '..', 'scripts', 'data', 'accuracy-fixes.json'), 'utf8'),
    ).fixes as Record<string, Record<string, string>>;
    const fix = fixes['q107344401']; // Harbin cranium: 1933 is only the finder's family story
    expect(fix.source).toMatch(/^https:\/\/[!-~]+$/);
    expect(fix.dateNote).toMatch(/^Uncertain date/);
    expect(fix.dateNote).toContain('Xujiayao'); // the October 2026 note is kept, not lost
    const row = events.find((e) => e.id === 'q107344401')!;
    expect(row.startYear).toBe(1933);
    expect(row.dateNote).toBe(fix.dateNote);
  });

  it('is re-run by the nightly harvest, so script fixes reach the globe', () => {
    const wf = readFileSync(join(__dirname, '..', '..', '.github', 'workflows', 'harvest.yml'), 'utf8');
    expect(wf).toContain('node scripts/add-fossil-sites.mjs');
  });
});
