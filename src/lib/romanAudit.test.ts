import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { monumentModelForName as auditModelForName } from '../../scripts/monument-archetype.mjs';
import { searchCoord } from '../../scripts/build-core-index.mjs';
import { CURATED_FOLDS } from '../../scripts/dedupe-places.mjs';
import { fitFor } from './monumentFit';
import { monumentModelForName } from './panel';

/** The Roman amphitheatre and fort audit (21 Dec 2026). */
interface Row { id: string; name: string; startYear: number; endYear?: number; lat: number; lon: number; category: string; dateNote?: string }
const json = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const rows: Row[] = json('public/data/imported/events.json').events;
const byId = new Map(rows.map((r) => [r.id, r]));
const fixes: Record<string, Partial<Row> & { why: string; source: string }> = json('scripts/data/accuracy-fixes.json').fixes;
const audited = Object.entries(fixes).filter(([, f]) => f.why.startsWith('Roman amphitheatre and fort audit'));

const metres = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) =>
  Math.hypot((a.lat - b.lat) * 111_320, (a.lon - b.lon) * 111_320 * Math.cos((a.lat * Math.PI) / 180));

describe('El Jem', () => {
  it('is one pin, dated AD 238, on its ruins', () => {
    const here = rows.filter((r) => /el d?jem/i.test(r.name) && r.category === 'monument');
    expect(here.map((r) => r.id)).toEqual(['q2914326']);
    expect(here[0].startYear).toBe(238);
    expect(here[0].dateNote).toContain('238');
    expect(metres(here[0], { lat: 35.29639, lon: 10.70694 })).toBeLessThan(20);
    expect(CURATED_FOLDS.get('pl136366606')).toBe('q2914326');
  });

  it('stands its three-storey model along the real long axis', () => {
    expect(monumentModelForName('Amphitheatre of El Jem')).toBe('amphitheatre-great');
    expect(fitFor('Amphitheatre of El Jem', 'amphitheatre-great')).toMatchObject({ widthM: 148, facingDeg: 22 });
  });

  it('a pin opened from search stands within a few metres of the ruins', () => {
    const s = json('public/data/core-index/search.json');
    const i = s.id.indexOf('q2914326');
    expect(s.year[i]).toBe(238);
    expect(metres({ lat: s.lat[i], lon: s.lon[i] }, byId.get('q2914326')!)).toBeLessThan(15);
    expect(searchCoord({ category: 'monument' }, 35.29639)).toBe(35.2964);
    expect(searchCoord({ category: 'city' }, 35.29639)).toBe(35.3);
  });
});

describe('Roman amphitheatres and forts', () => {
  it('every audited correction has a source and is in the live data', () => {
    expect(audited.length).toBeGreaterThan(150);
    for (const [id, f] of audited) {
      expect(f.source, id).toMatch(/https:\/\//);
      const row = byId.get(id);
      expect(row, id).toBeDefined();
      for (const k of ['name', 'startYear', 'endYear', 'lat', 'lon', 'dateNote'] as const)
        if (f[k] !== undefined) expect(row![k], `${id} ${k}`).toBe(f[k]);
      if (row!.endYear !== undefined) expect(row!.endYear, id).toBeGreaterThan(row!.startYear);
    }
  });

  it('no amphitheatre shows a gazetteer period start as if it were a building date', () => {
    const bare = rows.filter((r) => r.category === 'monument' && [-330, -30, 43].includes(r.startYear) && !r.dateNote
      && /amphith[eé][aâ]t|anfiteatro/i.test(r.name) && !/^erroneous duplicate/i.test(r.name));
    expect(bare.map((r) => r.name)).toEqual([]);
  });

  it('the two Aquincum amphitheatres stand on their own sites', () => {
    expect(metres(byId.get('pl379316151')!, { lat: 47.532778, lon: 19.038889 })).toBeLessThan(20);
    expect(metres(byId.get('pl121654605')!, { lat: 47.56761, lon: 19.04792 })).toBeLessThan(20);
  });

  it('French, Italian and Latin names find their model, the same in the app and the audit script', () => {
    const both = (n: string) => {
      expect(auditModelForName(n), n).toBe(monumentModelForName(n));
      return monumentModelForName(n);
    };
    for (const n of ['Arènes de Cimiez', 'Amphithéâtre Gallo-Romain', 'Anfiteatro di Bleso', 'Anfiteatro Fausto'])
      expect(both(n), n).toBe('amphitheatre');
    expect(both('Castra of Drobeta')).toBe('roman-fort');
    expect(both('Les Arènes')).not.toBe('amphitheatre'); // Thénac: a theatre
  });

  it('the great stone amphitheatres have their own length and lie along their ruins', () => {
    expect(fitFor('Pula Arena', 'amphitheatre-masonry')).toMatchObject({ widthM: 132, facingDeg: 68 });
    expect(fitFor('Verona Arena', 'amphitheatre-masonry')).toMatchObject({ widthM: 152, facingDeg: -56 });
    expect(fitFor('Amphitheater of Nîmes', 'amphitheatre-masonry')).toMatchObject({ widthM: 133, facingDeg: 30 });
    expect(fitFor('Roman amphitheater at Santa Maria Capua Vetere', 'amphitheatre-great')).toMatchObject({ widthM: 170, facingDeg: 86 });
  });
});
