/**
 * Deep Time life before the dinosaurs (lib/palaeozoicLife.ts): the turning
 * points from the Cambrian explosion to the Great Dying. Their dates sit in
 * the right periods, each names a checkable source, the playhead finds them
 * scrubbing either way, and the Great Dying plays where the Siberian Traps
 * lay on Pangaea, not on modern Siberia.
 */
import { describe, expect, it } from 'vitest';
import {
  LIFE_MILESTONES,
  lifeDateLabel,
  lifeMilestoneBP,
  lifeMilestonesAt,
  lifeMilestonesBetween,
  lifeToPanel,
} from './palaeozoicLife';
import { ERAS, OLDEST_BP, getEra } from './timeScale';
import { CURATED_DISASTERS } from '../components/disasterFx';

const PALAEOZOIC = ['Cambrian', 'Ordovician', 'Silurian', 'Devonian', 'Carboniferous', 'Permian'];
const byId = (id: string) => LIFE_MILESTONES.find((m) => m.id === id)!;

describe('Palaeozoic life milestones', () => {
  it('are unique, oldest first, and run older -> younger', () => {
    expect(new Set(LIFE_MILESTONES.map((m) => m.id)).size).toBe(LIFE_MILESTONES.length);
    for (const m of LIFE_MILESTONES) expect(m.startBP, m.id).toBeGreaterThan(m.endBP);
    const starts = LIFE_MILESTONES.map((m) => m.startBP);
    expect(starts).toEqual([...starts].sort((a, b) => b - a));
  });

  it('all fall before the dinosaurs, inside the timeline, in a Palaeozoic period', () => {
    const triassic = ERAS.find((e) => e.name === 'Triassic')!;
    for (const m of LIFE_MILESTONES) {
      expect(m.startBP, m.id).toBeLessThanOrEqual(OLDEST_BP);
      expect(m.endBP, m.id).toBeGreaterThanOrEqual(triassic.startBP - 100_000);
      expect(PALAEOZOIC, m.id).toContain(getEra(lifeMilestoneBP(m))!.name);
    }
  });

  it('keeps the dates of the studies it cites', () => {
    expect(byId('cambrian-explosion').startBP).toBe(OLDEST_BP); // the timeline's own edge
    expect(byId('end-ordovician').endBP).toBe(443_800_000); // Ordovician–Silurian boundary
    expect(byId('late-devonian').endBP).toBe(358_900_000); // Devonian–Carboniferous boundary
    const dying = byId('great-dying');
    // Burgess, Bowring & Shen 2014: 251.941 ± 0.037 to 251.880 ± 0.031 Ma.
    expect(dying.startBP).toBe(251_941_000);
    expect(dying.endBP).toBe(251_880_000);
    expect(lifeDateLabel(dying)).toBe('about 251.9 million years ago');
    expect(lifeDateLabel(byId('cambrian-explosion'))).toBe('538.8 to 514 million years ago');
  });

  it('cites a resolvable source and a Wikipedia article for each, in plain words', () => {
    for (const m of LIFE_MILESTONES) {
      expect(m.sourceUrl, m.id).toMatch(/^https:\/\/(doi\.org\/10\.|en\.wikipedia\.org\/wiki\/)/);
      expect(m.sourceLabel, m.id).toBeTruthy();
      expect(m.wiki, m.id).toBeTruthy();
      expect(m.summary.length, m.id).toBeLessThan(320);
      expect(m.summary, m.id).not.toMatch(/\s{2,}|undefined/);
    }
  });

  it('marks the debated Zachełmie footprints as debated, and the rest as supported', () => {
    expect(lifeToPanel(byId('first-footprints')).evidence?.label).toBe('Debated');
    expect(lifeToPanel(byId('great-dying')).evidence?.label).toBe('Well supported');
  });

  it('finds the milestone under the playhead in both directions of a scrub', () => {
    const at = (ma: number) => lifeMilestonesAt(ma * 1e6).map((m) => m.id);
    expect(at(530)).toContain('cambrian-explosion');
    expect(at(444.5)).toContain('end-ordovician');
    expect(at(252)).toEqual(['great-dying']); // a little slack round a 60,000-year event
    expect(at(251.9)).toEqual(['great-dying']);
    expect(at(240)).toEqual([]);
    expect(at(66)).toEqual([]);
    // Stepping forward then back lands on the same answers.
    const path = [530, 470, 444.5, 395, 372, 305, 252, 240];
    const forward = path.map(at);
    const back = [...path].reverse().map(at).reverse();
    expect(back).toEqual(forward);
  });

  it('lists each period\'s turning points for the text view', () => {
    const era = (name: string) => ERAS.find((e) => e.name === name)!;
    const ids = (name: string) => lifeMilestonesBetween(era(name).startBP, era(name).endBP).map((m) => m.id);
    expect(ids('Cambrian')).toEqual(['cambrian-explosion']);
    expect(ids('Ordovician')).toEqual(['gobe', 'land-plants', 'end-ordovician']);
    expect(ids('Permian')).toEqual(['great-dying']);
    expect(ids('Jurassic')).toEqual([]);
  });

  it('plays the Great Dying on Pangaea, at the reconstructed Siberian Traps', () => {
    const dying = byId('great-dying');
    expect(dying.paleo).toBeTruthy();
    const { lon, lat, ma } = dying.paleo!;
    expect(ma).toBe(252);
    expect(Math.abs(lat)).toBeLessThanOrEqual(90);
    expect(Math.abs(lon)).toBeLessThanOrEqual(180);
    // Not modern Siberia: the plates have moved it tens of degrees since.
    expect(Math.abs(lon - dying.site!.lon) + Math.abs(lat - dying.site!.lat)).toBeGreaterThan(10);
    const fx = CURATED_DISASTERS.find((d) => d.name === dying.label)!;
    expect(fx).toMatchObject({ lon, lat, bp: dying.startBP, kind: 'eruption' });
    expect(fx.flash).toBeFalsy(); // no screen flash: a slow eruption, not an impact
    expect(lifeToPanel(dying).fly).toMatchObject({ lon, lat });
  });

  it('gives worldwide milestones no place to fly to', () => {
    expect(lifeToPanel(byId('gobe')).fly).toBeUndefined();
    expect(lifeToPanel(byId('gobe')).evidence?.place).toMatch(/Worldwide/);
  });
});
