import { describe, it, expect } from 'vitest';
import { DELUGE_STAGES, yearForStage } from './atlantisDeluge';
import { phasesFor, phaseIndexAt } from './monumentPhases';

describe('monument phases', () => {
  it('finds Nottingham Castle by name (case-insensitive, substring)', () => {
    expect(phasesFor('Nottingham Castle')?.length).toBe(9);
    expect(phasesFor('nottingham castle museum')?.length).toBe(9);
    expect(phasesFor('Windsor Castle')).toBeNull();
  });

  it('picks the phase in force at a given year', () => {
    const p = phasesFor('Nottingham Castle')!;
    expect(p[phaseIndexAt(p, 1100)].label).toBe('Norman castle');
    expect(p[phaseIndexAt(p, 1200)].label).toBe('Henry II’s stone castle');
    expect(p[phaseIndexAt(p, 1330)].label).toBe('The outer bailey'); // the gatehouse stood for Edward III's coup
    expect(p[phaseIndexAt(p, 1485)].label).toBe('Royal castle at its height');
    expect(p[phaseIndexAt(p, 1660)].label).toBe('Pulled down'); // slighted 1651, before the mansion
    expect(p[phaseIndexAt(p, 1700)].label).toBe('Ducal mansion');
    expect(p[phaseIndexAt(p, 1831)].label).toBe('The fire');
    expect(p[phaseIndexAt(p, 2020)].label).toBe('Castle Museum');
    expect(p[phaseIndexAt(p, 2026)].label).toBe('Today');
  });

  it('clamps to the first phase before it was built', () => {
    const p = phasesFor('Nottingham Castle')!;
    expect(phaseIndexAt(p, 900)).toBe(0);
  });

  it('the fire phase carries the burning state', () => {
    const p = phasesFor('Nottingham Castle')!;
    expect(p[phaseIndexAt(p, 1850)].state).toBe('burning');
    expect(p.filter((x) => x.state === 'burning').length).toBe(1);
  });

  it('Notre-Dame de Paris burns in 2019 and is restored by 2024', () => {
    const p = phasesFor('Notre-Dame de Paris')!;
    expect(p[phaseIndexAt(p, 1800)].label).toBe('The Gothic cathedral');
    expect(p[phaseIndexAt(p, 2020)].state).toBe('burning');
    expect(p[phaseIndexAt(p, 2025)].label).toBe('Restored');
    // The other Notre-Dames don't get Paris's phases.
    expect(phasesFor('Notre-Dame de Chartres')).toBeNull();
  });

  it('the Parthenon is a ruin after the 1687 explosion', () => {
    const p = phasesFor('Parthenon')!;
    expect(p[phaseIndexAt(p, -100)].label).toBe('Temple of Athena');
    expect(p[phaseIndexAt(p, 1800)].state).toBe('ruin');
  });

  it('the Colosseum: an arena from 80 CE, a ruin after 1349', () => {
    const p = phasesFor('Colosseum')!;
    expect(p[phaseIndexAt(p, 200)].model).toBe('colosseum');
    expect(p[phaseIndexAt(p, 200)].state).toBeUndefined();
    expect(p[phaseIndexAt(p, 2020)].state).toBe('ruin');
  });

  it('the ancient Wonders meet their ends through the phase bar', () => {
    const colossus = phasesFor('Colossus of Rhodes')!;
    expect(colossus[phaseIndexAt(colossus, -250)].label).toBe('The Colossus raised');
    expect(colossus[phaseIndexAt(colossus, -100)].state).toBe('ruin'); // the 226 BCE earthquake
    const pharos = phasesFor('Lighthouse of Alexandria (Pharos)')!;
    expect(pharos[phaseIndexAt(pharos, 1000)].state).toBeUndefined();
    expect(pharos[phaseIndexAt(pharos, 1500)].state).toBe('ruin');
    // The Temple of Artemis burns, is rebuilt, then is destroyed.
    const artemis = phasesFor('Temple of Artemis at Ephesus')!;
    expect(artemis[phaseIndexAt(artemis, -356)].state).toBe('burning');
    expect(artemis[phaseIndexAt(artemis, -300)].state).toBeUndefined(); // rebuilt
    expect(artemis[phaseIndexAt(artemis, 500)].state).toBe('ruin');
  });

  it('the Giza plateau is built up through time (buildFrac rises)', () => {
    const p = phasesFor('Giza Pyramids')!;
    expect(p[0].build!).toBeLessThan(p[p.length - 1].build!);
    expect(p[p.length - 1].build).toBe(1);
    expect(p[phaseIndexAt(p, -2530)].label).toBe('The Sphinx is carved');
  });

  it('Atlantis drowns in the six stages the globe plays', () => {
    const p = phasesFor('Richat Structure (Eye of the Sahara)')!;
    expect(p.map((x) => x.label)).toEqual(DELUGE_STAGES.map((x) => x.title));
    for (let i = 1; i < p.length; i++) expect(p[i].sea!).toBeGreaterThan(p[i - 1].sea!);
    for (let i = 0; i < p.length; i++) expect(phaseIndexAt(p, yearForStage(i))).toBe(i);
    // Ordinary monuments don't carry a sea level.
    expect(phasesFor('Nottingham Castle')![0].sea).toBeUndefined();
  });
});
