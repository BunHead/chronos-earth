import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DIRECTED_BATTLES, directedBattle, directedView, presetView } from './battleDirector';
import type { BattleCameraPreset } from './battleScene';

const catalogue = JSON.parse(readFileSync('public/data/battles.json', 'utf8')) as { battles: { id: string; year: number }[] };

describe('Battle Director registry', () => {
  it('directs Hastings and Waterloo, each a catalogue battle with unique keys', () => {
    expect(DIRECTED_BATTLES.map((entry) => entry.battleId)).toEqual(['hastings', 'waterloo']);
    for (const key of ['battleId', 'viewId', 'key'] as const) {
      expect(new Set(DIRECTED_BATTLES.map((entry) => entry[key])).size).toBe(DIRECTED_BATTLES.length);
    }
    for (const entry of DIRECTED_BATTLES) {
      const battle = catalogue.battles.find((b) => b.id === entry.battleId);
      expect(battle, entry.battleId).toBeTruthy();
      expect(entry.year).toBe(battle!.year);
      expect(entry.skyDay.getUTCFullYear()).toBe(entry.year);
      expect(directedBattle(entry.battleId)).toBe(entry);
      expect(directedView(entry.viewId)).toBe(entry);
      // Every credit link is HTTPS; terrain is always credited.
      expect(entry.credits.length).toBeGreaterThan(0);
      for (const credit of entry.credits) if (credit.href) expect(credit.href).toMatch(/^https:\/\//);
    }
    expect(directedBattle('gettysburg')).toBeUndefined();
    expect(directedView(undefined)).toBeUndefined();
  });

  it('sets Waterloo’s Sun on 18 June 1815 and lists its landmarks with sources', () => {
    const waterloo = directedBattle('waterloo')!;
    expect(waterloo.skyDay.toISOString()).toBe('1815-06-18T00:00:00.000Z');
    expect(waterloo.legend!.map((army) => army.name)).toEqual([
      "Wellington's allied army", "Blücher's Prussian army", 'French Army of the North',
    ]);
    for (const landmark of waterloo.landmarks!) expect(landmark.sourceUrl).toMatch(/^https:\/\//);
  });

  it('turns recorded camera presets into a heading, pitch and range', () => {
    const base = { id: 'x', label: 'x', evidence: 'schematic', note: 'x' } as const;
    const pov: BattleCameraPreset = { ...base, kind: 'line-pov', target: [0, 0, 500], eye: [0, 100, -500] };
    expect(presetView(pov)).toEqual({ east: 0, south: 500, heading: 180, pitch: -6, range: 1005 });
    const west: BattleCameraPreset = { ...base, kind: 'line-pov', target: [-100, 0, 0], eye: [0, 0, 0] };
    expect(presetView(west).heading).toBe(270);
    const orbit: BattleCameraPreset = { ...base, kind: 'overview', target: [10, 0, 20], orbit: { azimuthRadians: Math.PI / 2, elevationRadians: Math.PI / 4, distanceMetres: 900 } };
    expect(presetView(orbit)).toEqual({ east: 10, south: 20, heading: 90, pitch: -45, range: 900 });
  });
});
