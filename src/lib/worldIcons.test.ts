import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { existsSync, readFileSync } from 'node:fs';
import { ANGKOR, ICON_U, KHAZNEH, KHAZNEH_CLIP, KHAZNEH_COURT, PARTHENON, TAJ } from './iconDims';
import { iconNote } from './iconNote';
import { fitFor } from './monumentFit';
import { phaseIndexAt, phasesFor } from './monumentPhases';
import { monumentModelForName } from './panel';
import { stageFor } from './stageTable';
import { buildAngkorWat } from '../components/angkorWat';
import { buildKhazneh } from '../components/khazneh';
import { buildParthenon } from '../components/parthenon';
import { buildTajMahal } from '../components/tajMahal';
// @ts-expect-error — plain .mjs script, no types
import { monumentModelForName as auditModelForName, VALID_MODELS } from '../../scripts/monument-archetype.mjs';

// The four world icons (Dec 2026): the Parthenon and Angkor Wat rebuilt, the
// Taj Mahal and Petra's Al-Khazneh new.
interface Stage { model: string; file: string; title: string; extentM: number; heightM: number; build: (g: THREE.Group) => void }
const P = { model: 'parthenon', title: 'Parthenon', extentM: PARTHENON.extentM };
const A = { model: 'angkor', title: 'Angkor Wat', extentM: ANGKOR.extentM };
const T = { model: 'taj-mahal', title: 'Taj Mahal', extentM: TAJ.extentM };
const STAGES: Stage[] = [
  { ...P, file: 'parthenon', heightM: 22.3, build: (g) => buildParthenon(g, 1) },
  { ...P, file: 'parthenon-b40', heightM: 16.1, build: (g) => buildParthenon(g, 0.4) },
  { ...P, file: 'parthenon-ruin', heightM: 20, build: (g) => buildParthenon(g, 1, true) },
  { ...A, file: 'angkor', heightM: ANGKOR.topM, build: (g) => buildAngkorWat(g, 1) },
  { ...A, file: 'angkor-b40', heightM: 35, build: (g) => buildAngkorWat(g, 0.4) },
  { ...T, file: 'taj-mahal', heightM: TAJ.topM, build: (g) => buildTajMahal(g, 1) },
  { ...T, file: 'taj-mahal-b40', heightM: 17.8, build: (g) => buildTajMahal(g, 0.4) },
  { model: 'khazneh', title: 'Al-Khazneh', file: 'khazneh', extentM: KHAZNEH.extentM, heightM: 74.6, build: (g) => buildKhazneh(g) },
];
const built = STAGES.map((s) => {
  const g = new THREE.Group();
  s.build(g);
  g.updateMatrixWorld(true);
  const meshes: THREE.Mesh[] = [];
  g.traverse((o) => { if (o instanceof THREE.Mesh) meshes.push(o); });
  const box = new THREE.Box3().setFromObject(g);
  const size = box.getSize(new THREE.Vector3()).divideScalar(ICON_U);
  return { ...s, g, meshes, box, size };
});
const manifest = JSON.parse(readFileSync('public/models/manifest.json', 'utf8')) as Record<string, { footprint: number; kb: number }>;

describe('the four world icons', () => {
  it.each(built)('$file: true size, on the ground, few pieces, sound geometry', ({ model, title, file, extentM, heightM, size, box, meshes, g }) => {
    expect(Math.max(size.x, size.z)).toBeCloseTo(extentM, 0);
    expect(Math.abs(size.y - heightM)).toBeLessThan(0.6);
    expect(box.min.y).toBeCloseTo(0, 2); // the export grounds a model by its lowest point
    expect(meshes.length).toBeLessThanOrEqual(3); // one per finish: the fleet's piece budget
    expect(g.userData.selfRuined).toBe(true); // the generic ruin pass must not touch it
    for (const m of meshes) {
      const geo = m.geometry as THREE.BufferGeometry;
      expect(geo.getAttribute('color')).toBeTruthy();
      for (const k of ['position', 'normal', 'color']) {
        const bad = Array.from(geo.getAttribute(k).array).some((v) => !Number.isFinite(v));
        expect(bad, `${file} ${k}`).toBe(false);
      }
    }
    // The exported file stands on the globe at its true size (scale 1).
    const info = manifest[file];
    expect(info, `${file} not exported`).toBeTruthy();
    expect(existsSync(`public/models/${file}.glb`)).toBe(true);
    expect(info.kb).toBeLessThan(700);
    expect(fitFor(title, model).widthM / info.footprint / (1 / ICON_U)).toBeCloseTo(1, 2);
  });

  it('keep the published figures', () => {
    expect([PARTHENON.colsX, PARTHENON.colsZ]).toEqual([17, 8]);
    expect(PARTHENON.metopesX * 2 + PARTHENON.metopesZ * 2).toBe(92);
    // The bays, contracted at the corners, fill the stylobate less a column's width.
    expect((PARTHENON.colsX - 3) * PARTHENON.axial + 2 * PARTHENON.corner + 2 * PARTHENON.colR).toBeCloseTo(PARTHENON.stylX, 0);
    expect(ANGKOR.topM - ANGKOR.bakanFloorM).toBe(43);
    expect(TAJ.plinthH + TAJ.roofH + TAJ.drumH + TAJ.domeH + TAJ.finialH).toBeCloseTo(TAJ.topM, 1);
    expect([KHAZNEH.widthM, KHAZNEH.heightM]).toEqual([25.3, 39.1]);
  });

  it('face the way the real ones do', () => {
    // facingDeg turns local +Z (or the Parthenon's +X) onto the real bearing.
    const bearing = (localBearing: number, facing: number) => (((localBearing - facing) % 360) + 360) % 360;
    expect(bearing(90, fitFor('Parthenon', 'parthenon').facingDeg)).toBeCloseTo(77.1, 5); // its east front
    expect(bearing(180, fitFor('Angkor Wat', 'angkor').facingDeg)).toBe(270); // west
    expect(bearing(180, fitFor('Taj Mahal', 'taj-mahal').facingDeg)).toBe(180); // south, to its garden
    expect(bearing(180, fitFor('Al Khazneh', 'khazneh').facingDeg)).toBe(KHAZNEH.frontBearing);
  });

  it('the Khazneh reads its ground from the court in front of it, and only the court is cut', () => {
    const east = (lon: number) => (lon - KHAZNEH.lon) * 111_320 * Math.cos((KHAZNEH.lat * Math.PI) / 180);
    const north = (lat: number) => (lat - KHAZNEH.lat) * 111_320;
    const out = ([lat, lon]: [number, number]) => { // metres out from the front
      const b = (KHAZNEH.frontBearing * Math.PI) / 180;
      return east(lon) * Math.sin(b) + north(lat) * Math.cos(b);
    };
    expect(out(KHAZNEH_COURT)).toBeCloseTo(22, 1);
    for (const p of KHAZNEH_CLIP) {
      expect(out(p)).toBeGreaterThan(-13); // never behind the model's own rock
      expect(out(p)).toBeLessThan(22);
    }
  });

  it('are picked by exact name, the same in the app and the audit', () => {
    const rows: Array<[string, string | null]> = [
      ['Parthenon', 'parthenon'], ['The Parthenon', 'parthenon'], ['Acropolis of Athens', 'parthenon'],
      ['Taj Mahal', 'taj-mahal'], ['Al Khazneh', 'khazneh'], ['Al-Khazneh', 'khazneh'], ['Angkor Wat', 'angkor'],
      ['Taj Mahal Palace Hotel', null], ['Petra', null], ['Failaka/Tell Khazne', null],
      ['Battle of Wadi al-Khaznadar', null],
    ];
    for (const [name, model] of rows) {
      expect(monumentModelForName(name), name).toBe(model);
      expect(auditModelForName(name), name).toBe(model);
    }
    for (const m of ['parthenon', 'angkor', 'taj-mahal', 'khazneh']) expect(VALID_MODELS).toContain(m);
    for (const n of ['Acropolis of Cumae', 'Minor Acropolis, Norba']) expect(monumentModelForName(n)).not.toBe('parthenon');
  });

  it('go up, and come down, at their dates', () => {
    expect(stageFor('parthenon', -438, -440).suffix).toBe('-b40');
    expect(stageFor('parthenon', -438, 1600).suffix).toBe('');
    expect(stageFor('parthenon', -438, 1700).suffix).toBe('-ruin');
    expect(stageFor('angkor', 1150, 1130).suffix).toBe('-b40');
    expect(stageFor('taj-mahal', 1648, 1640).suffix).toBe('-b40');
    expect(stageFor('taj-mahal', 1648, 1630).bornYear).toBe(1632);
    // The 3D viewer's phases tell the same story.
    for (const [title, model] of [['Parthenon', 'parthenon'], ['Angkor Wat', 'angkor'], ['Taj Mahal', 'taj-mahal']]) {
      const ph = phasesFor(title)!;
      expect(ph.every((p) => p.model === model)).toBe(true);
      for (const p of ph) expect(stageFor(model, 0, p.fromYear).suffix).toBe(p.state === 'ruin' ? '-ruin' : p.build === 0.4 ? '-b40' : '');
      expect(phaseIndexAt(ph, 2026)).toBe(ph.length - 1);
    }
  });

  it('say in words what they show, with the map credit as a link (WCAG 1.1.1, ODbL)', () => {
    for (const model of ['parthenon', 'angkor', 'taj-mahal', 'khazneh']) {
      const note = iconNote({ model, title: '' })!;
      expect(note.text).toMatch(/a representation, not a survey/);
      expect(note.text).toMatch(/judged/);
      expect(note.credits[0].href).toBe('https://www.openstreetmap.org/copyright');
    }
    expect(iconNote({ model: 'greek-temple', title: 'Parthenon' })).toBeNull();
    expect(iconNote(null)).toBeNull();
  });
});
