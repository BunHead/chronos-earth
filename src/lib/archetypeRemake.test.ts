import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { buildPyramid, PYRAMID_MODELS, type PyramidModel } from '../components/pyramids';
import { buildCastleModel, CASTLE_MODELS, type CastleModel } from '../components/castles';
import { buildAmphitheatre, AMPHITHEATRE_MODELS, type AmphitheatreModel } from '../components/amphitheatres';
import { buildSacreCoeur } from '../components/sacreCoeur';
import {
  AMPH_EARTH, AMPH_ELJEM, AMPH_NIMES, ARCH_U, BENT, CASTLE, CESTIUS, DJOSER, HILLFORT, MEROE, PYRAMID_GENERIC, RED,
  ROMAN_FORT, SACRE_COEUR,
} from './archetypeDims';
import { fitFor } from './monumentFit';
import { monumentModelForName, resolveMonumentModel } from './panel';
import { archetypeNote } from './archetypeNote';
import { SCAN_CREDITS } from './scanCredits';
import { classifySite, monumentModelForName as auditModelForName, VALID_MODELS } from '../../scripts/monument-archetype.mjs';
import type { AncientSite } from './types';

/**
 * The Monument Model Audit's redo (Dec 2026, docs/audit/monument-models):
 * the generic pyramid, castle and amphitheatre archetypes rebuilt in true
 * metres as one merged piece each, the keyword routing bugs it listed, and the
 * six CC BY scan credits in NOTICE. Each documented dimension is read back
 * from the built mesh.
 */
type Any = PyramidModel | CastleModel | AmphitheatreModel | 'sacre-coeur';
const ALL: readonly Any[] = [...PYRAMID_MODELS, ...CASTLE_MODELS, ...AMPHITHEATRE_MODELS, 'sacre-coeur'];
const EXTENT: Record<Any, number> = {
  pyramid: PYRAMID_GENERIC.extentM, 'pyramid-djoser': DJOSER.extentM, 'pyramid-bent': BENT.extentM, 'pyramid-red': RED.extentM,
  'pyramid-cestius': CESTIUS.extentM, 'pyramid-meroe': MEROE.extentM, castle: CASTLE.extentM, hillfort: HILLFORT.extentM,
  'roman-fort': ROMAN_FORT.extentM, amphitheatre: AMPH_EARTH.extentM, 'amphitheatre-masonry': AMPH_NIMES.extentM,
  'amphitheatre-great': AMPH_ELJEM.extentM, 'sacre-coeur': SACRE_COEUR.extentM,
};

function build(model: Any, ruined = false) {
  const g = new THREE.Group();
  if ((PYRAMID_MODELS as readonly string[]).includes(model)) buildPyramid(g, model as PyramidModel);
  else if ((CASTLE_MODELS as readonly string[]).includes(model)) buildCastleModel(g, model as CastleModel, ruined);
  else if ((AMPHITHEATRE_MODELS as readonly string[]).includes(model)) buildAmphitheatre(g, model as AmphitheatreModel);
  else buildSacreCoeur(g);
  g.updateMatrixWorld(true);
  const meshes: THREE.Mesh[] = [];
  g.traverse((o) => { if (o instanceof THREE.Mesh) meshes.push(o); });
  const box = new THREE.Box3().setFromObject(g);
  // Metres, from the model's own units.
  const size = box.getSize(new THREE.Vector3()).divideScalar(ARCH_U);
  return { g, meshes, box, size, top: box.max.y / ARCH_U };
}
/** Highest point (m) of the model within a plan rectangle (metres). */
function topIn(g: THREE.Object3D, x0: number, x1: number, z0: number, z1: number): number {
  let top = -Infinity;
  const v = new THREE.Vector3();
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).divideScalar(ARCH_U);
      if (v.x >= x0 && v.x <= x1 && v.z >= z0 && v.z <= z1) top = Math.max(top, v.y);
    }
  });
  return top;
}

describe('the remade archetypes: one piece, true metres, deterministic', () => {
  it.each(ALL)('%s is one merged piece, stands on y = 0 and spans its documented extent', (model) => {
    const { meshes, box, size } = build(model);
    expect(meshes).toHaveLength(1); // the fleet's piece budget: one piece per finish, all matte
    expect(box.min.y).toBeGreaterThanOrEqual(-1e-6);
    expect(Math.max(size.x, size.z)).toBeCloseTo(EXTENT[model], -0.3); // within ~1 m
    // The fit table stands a site of the typical size at scale 1.
    expect(fitFor('A site', model).widthM).toBe(EXTENT[model]);
    expect(VALID_MODELS).toContain(model);
  });

  it.each(ALL)('%s builds the same mesh every time (no Math.random)', (model) => {
    const a = build(model).meshes[0].geometry.attributes.position.array as Float32Array;
    const b = build(model).meshes[0].geometry.attributes.position.array as Float32Array;
    expect(b.length).toBe(a.length);
    let d = 0;
    for (let i = 0; i < a.length; i += 97) d = Math.max(d, Math.abs(a[i] - b[i]));
    expect(d).toBe(0);
  });

  it('buildModel dispatches every id to its builder, and each marks itself selfRuined (no ruinify())', () => {
    // (Monument3D loads textures at import, so it cannot load under node: read its dispatch.)
    const src = readFileSync('src/components/Monument3D.tsx', 'utf8');
    for (const call of ['isPyramidModel(model)', 'isCastleModel(model)', 'isAmphitheatreModel(model)', "model === 'sacre-coeur'"])
      expect(src).toContain(call);
    for (const model of ALL) expect(build(model).g.userData.selfRuined, model).toBe(true);
  });
});

describe('pyramids beyond Giza (Verner 2001; Lehner 2008)', () => {
  it('the Step Pyramid: six steps, 121 × 109 m, 62.5 m high', () => {
    const { size, top, g } = build('pyramid-djoser');
    expect(size.x).toBeCloseTo(DJOSER.baseEW, 1);
    expect(size.z).toBeCloseTo(DJOSER.baseNS, 1);
    expect(top).toBeCloseTo(62.5, 1);
    // Stepped, not smooth: the outer edge of the second step stands well inside the first's.
    expect(topIn(g, 55, 61, -5, 5)).toBeLessThan(12);
  });

  it('the Bent Pyramid: 189.43 m base, the bend at 47.04 m (123.58 m wide there), 104.71 m', () => {
    const { size, top, g } = build('pyramid-bent');
    expect(size.x).toBeCloseTo(189.43, 1);
    expect(top).toBeCloseTo(104.71, 1);
    // At the bend the slope changes: the lower angle is ~54.5°, the upper ~43.4°.
    const lower = Math.atan(47.04 / ((189.43 - 123.58) / 2)) * (180 / Math.PI);
    const upper = Math.atan((104.71 - 47.04) / (123.58 / 2)) * (180 / Math.PI);
    // (The published bend figures give 55.0° and 43.0°: within a degree of the published 54°27′ and 43°22′.)
    expect(Math.abs(lower - (54 + 27 / 60))).toBeLessThan(1);
    expect(Math.abs(upper - (43 + 22 / 60))).toBeLessThan(1);
    // The bend's corners stand at 47.04 m, 61.79 m out; nothing outside them rises higher.
    const atBend = topIn(g, 61, 62.5, -63, 63); // (the upper arrises start 0.6 m over it)
    expect(atBend).toBeGreaterThan(46.9);
    expect(atBend).toBeLessThan(47.04 + 0.7);
    expect(topIn(g, 62.5, 95, -95, 95)).toBeLessThan(47.04);
  });

  it('the Red Pyramid: 220 m base, 105 m high, at about 43°22′', () => {
    const { size, top } = build('pyramid-red');
    expect(size.x).toBeCloseTo(220, 1);
    expect(top).toBeCloseTo(105, 1);
    expect(Math.atan(105 / 110) * (180 / Math.PI)).toBeCloseTo(RED.slopeDeg, 0);
  });

  it('the Pyramid of Cestius: 29.6 m square, 37 m high, on its footing', () => {
    const { top, g } = build('pyramid-cestius');
    expect(top).toBeCloseTo(37, 1);
    // The marble faces meet the footing at ±14.8 m.
    expect(topIn(g, 14.9, 16.1, -1, 1)).toBeLessThanOrEqual(CESTIUS.footH + 1e-3);
  });

  it('the generic complex is a Sahure-sized pyramid in its court, and named pyramids scale to their own base', () => {
    const { top } = build('pyramid');
    expect(top).toBeCloseTo(PYRAMID_GENERIC.heightM, 0);
    expect(fitFor('Pyramid of Sahure', 'pyramid').widthM).toBeCloseTo(78.75 * PYRAMID_GENERIC.encl, 1);
    expect(fitFor('Pyramid-complex of Senusret III', 'pyramid').widthM).toBeCloseTo(105 * PYRAMID_GENERIC.encl, 1);
    expect(fitFor('Great Pyramid of Giza', 'pyramid').widthM).toBe(230); // its curated model stands there anyway
  });
});

describe('the castle family', () => {
  it('the stone castle: an 11 m curtain, 17 m towers, a 25 m keep, 120 m with its moat', () => {
    const { g, top, size } = build('castle');
    expect(size.x).toBeCloseTo(120, 0);
    expect(top).toBeGreaterThan(25); // the keep's turrets rise over its 25 m walls
    expect(top).toBeLessThan(32);
    // The curtain's wall-walk (plus merlons) mid-way along the north wall.
    const north = topIn(g, -10, 10, -CASTLE.wardZ / 2 - 1, -CASTLE.wardZ / 2 + 1);
    expect(north).toBeGreaterThan(11);
    expect(north).toBeLessThan(13.5);
  });

  it('daylight passes through the gatehouse: a ray down the gate passage first meets the far curtain', () => {
    const { g } = build('castle');
    const ray = new THREE.Raycaster(new THREE.Vector3(0, 2.6 * ARCH_U, 60 * ARCH_U), new THREE.Vector3(0, 0, -1));
    const hit = ray.intersectObjects(g.children, true)[0];
    expect(hit).toBeDefined();
    expect(hit.point.z / ARCH_U).toBeLessThan(-CASTLE.wardZ / 2 + 2); // the north wall's inner face
  });

  it('builds its own ruin for the viewer: roofless, walls broken lower', () => {
    expect(build('castle', true).top).toBeLessThan(build('castle').top - 3);
  });

  it('the hill fort: two ramparts round an oval of about 3.2 ha, gates east and west', () => {
    const { g, size } = build('hillfort');
    expect(size.x).toBeCloseTo(HILLFORT.extentM, 0);
    const area = Math.PI * HILLFORT.innerA * HILLFORT.innerB;
    expect(area / 10_000).toBeGreaterThan(3);
    expect(area / 10_000).toBeLessThan(3.4);
    // A rampart (with its palisade) on the north side; none across the east gate.
    expect(topIn(g, -2, 2, -HILLFORT.innerB - 8, -HILLFORT.innerB - 2)).toBeGreaterThan(HILLFORT.rampartH);
    expect(topIn(g, HILLFORT.innerA + 3, HILLFORT.innerA + 8, -1, 1)).toBeLessThan(1);
  });

  it('the Roman fort: the playing card, 100 × 140 m inside its wall, four gates', () => {
    const { g, size } = build('roman-fort');
    expect(size.z).toBeCloseTo(ROMAN_FORT.extentM, 0);
    expect(size.x).toBeLessThan(size.z); // its long axis runs front to back
    // The wall stands ~4.6 m with merlons; the gate towers rise over it.
    expect(topIn(g, -20, -10, ROMAN_FORT.fortZ / 2 - 1, ROMAN_FORT.fortZ / 2 + 1)).toBeLessThan(7);
    expect(topIn(g, -9, -4, ROMAN_FORT.fortZ / 2 - 5, ROMAN_FORT.fortZ / 2 + 2)).toBeGreaterThan(ROMAN_FORT.wallH + 3);
  });
});

describe('amphitheatres', () => {
  it('the generic earth-banked kind: about 82 × 70 m, the bank about 7 m', () => {
    const { size, top } = build('amphitheatre');
    expect(size.x).toBeCloseTo(82, 0);
    expect(size.z).toBeCloseTo(70, 0);
    expect(size.z).toBeLessThan(size.x);
    expect(top).toBeGreaterThan(AMPH_EARTH.bankH);
    expect(top).toBeLessThan(AMPH_EARTH.bankH + 2); // not a four-storey Colosseum clone
  });

  it('Nîmes: 133 × 101 m and a 21 m facade', () => {
    const { size, top } = build('amphitheatre-masonry');
    expect(size.x).toBeCloseTo(133, 0);
    expect(size.z).toBeCloseTo(101, 0);
    expect(top).toBeCloseTo(21, 0);
  });

  it('El Jem: 148 × 122 m, three storeys about 36 m', () => {
    const { size, top } = build('amphitheatre-great');
    expect(size.x).toBeCloseTo(148, 0);
    expect(size.z).toBeCloseTo(122, 0);
    expect(top).toBeCloseTo(36, 0);
  });

  it('the arches are real: a ray into a ground-storey bay passes the outer facade', () => {
    const { g } = build('amphitheatre-masonry');
    const t = (0.5 / AMPH_NIMES.bays) * Math.PI * 2; // the middle of bay 0
    const A = AMPH_NIMES.outerA - 1.25, B = AMPH_NIMES.outerB - 1.25;
    const out = new THREE.Vector3(Math.cos(t) * (A + 6), 2, Math.sin(t) * (B + 6)).multiplyScalar(ARCH_U);
    const dir = new THREE.Vector3(-Math.cos(t), 0, -Math.sin(t)).normalize();
    const hit = new THREE.Raycaster(out, dir).intersectObjects(g.children, true)[0];
    expect(hit).toBeDefined();
    const r = Math.hypot(hit.point.x / ARCH_U / A, hit.point.z / ARCH_U / B);
    expect(r).toBeLessThan(0.97); // past the outer facade, into the building
  });
});

describe('the Sacré-Cœur', () => {
  it('is 85 m long and 35 m wide, its great dome 83.33 m high', () => {
    const { size, top } = build('sacre-coeur');
    expect(size.z).toBeCloseTo(85, 0);
    expect(size.x).toBeLessThan(40);
    expect(top).toBeCloseTo(SACRE_COEUR.domeTopM, 1);
  });
});

describe('keyword routing (Monument Model Audit, finding 7.1)', () => {
  const both = (name: string) => {
    const app = monumentModelForName(name);
    expect(auditModelForName(name), name).toBe(app); // the parity the audit test enforces
    return app;
  };

  it('Sacré-Cœur gets its domed basilica, not the Eridu ziggurat; Cœur Défense gets nothing', () => {
    expect(both('Sacré-Cœur')).toBe('sacre-coeur');
    expect(both('Basilique du Sacré-Cœur de Montmartre')).toBe('sacre-coeur');
    expect(both('Cœur Défense')).toBeNull();
    expect(both('Ur')).toBe('ziggurat');
    expect(both('Ziggurat of Ur')).toBe('ziggurat');
    expect(both('Uruk')).toBe('ziggurat');
    expect(both('Eridu')).toBe('ziggurat');
    expect(both('Babylon')).toBe('ziggurat');
  });

  it('"monte alb" no longer catches the Monte Albino aqueduct', () => {
    expect(both("Sant'Egidio del Monte Albino aqueduct")).toBe('aqueduct');
    expect(both('Monte Albán')).toBe('stepped-pyramid');
  });

  it("only London's St Paul's wears Wren's dome", () => {
    expect(both('St. Pauls villa')).toBeNull();
    expect(both("St. Paul's Cathedral, Mdina")).toBe('cathedral');
    expect(both("St. Paul's Church, Frankfurt am Main")).toBe('cathedral');
    expect(both("St Paul's Cathedral")).toBe('st-pauls');
    expect(both("Ruins of St. Paul's")).toBeNull();
  });

  it('palaces, walls, temples and unfinished or tiny forts leave the castle bucket', () => {
    for (const n of ['Palace G at Ebla', 'Hofburg Palace', 'Daming Palace', 'Lambeth Palace', 'Grand Palace',
      'Ladle Hill Iron Age Fort', 'Maiden Castle Roman Fortlet (Cumbria)', 'Fort at Great Wall of Gorgan',
      'Italic temple of Castel di Ieri', 'Château-Bas (Roman Temple)', 'Castle Dykes', 'Cape Coast Castle', 'Fort Ross']) {
      expect(both(n), n).toBeNull();
    }
    expect(both('Stirling Castle')).toBe('castle');
    expect(both('Moscow Kremlin')).toBe('castle');
    expect(both('Alcázar of Toledo')).toBe('castle');
  });

  it('hill forts and Roman forts get their own forms', () => {
    for (const n of ['Maiden Castle', 'Barbury Castle', 'Maesbury Castle', 'Chûn Castle']) expect(both(n), n).toBe('hillfort');
    for (const n of ['Saalburg Roman Fort', 'Whitemoss Roman auxiliary fort', 'Penydarren Roman fort', 'Rough Castle', 'Housesteads Roman Fort'])
      expect(both(n), n).toBe('roman-fort');
  });

  it('pyramids go to their own models; false friends to none', () => {
    expect(both('Pyramid of Djoser')).toBe('pyramid-djoser');
    expect(both('Step Pyramid of Djoser')).toBe('pyramid-djoser');
    expect(both('Bent Pyramid')).toBe('pyramid-bent');
    expect(both('Red Pyramid')).toBe('pyramid-red');
    expect(both('Pyramid of Cestius')).toBe('pyramid-cestius');
    expect(both('Pyramids of Meroe')).toBe('pyramid-meroe');
    expect(both('Pyramid of Sahure')).toBe('pyramid');
    expect(both('Great Pyramid of Giza')).toBe('pyramid');
    for (const n of ['Eragiza', 'Etruscan Pyramid of Bomarzo', 'Great Pyramid of Cholula']) expect(both(n), n).toBeNull();
  });

  it('amphitheatres: Nîmes and El Jem by their form; buried footings and data errors get none', () => {
    expect(both('Amphitheater of Nîmes')).toBe('amphitheatre-masonry');
    expect(both('Amphitheatre of El Jem')).toBe('amphitheatre-great');
    expect(both('Roman amphitheatre of El Jem')).toBe('amphitheatre-great');
    expect(both('Roman amphitheater at Santa Maria Capua Vetere')).toBe('amphitheatre-great');
    expect(both('Caerleon Roman amphitheatre')).toBe('amphitheatre');
    expect(both('Roman amphitheater at Guildhall, London')).toBeNull();
    expect(both('Erroneous Duplicate: Corinth Roman Amphitheater')).toBeNull();
  });

  it('churches that are footings, and timber henges, get none', () => {
    for (const n of ['Basilica Aemilia', 'Bir Ftouha basilica', 'Knowlton Church and Earth Works', 'Woodhenge']) expect(both(n), n).toBeNull();
  });

  it('a curated site with no rule gets no model: the megalith default is gone', () => {
    const sites = JSON.parse(readFileSync('public/data/ancient-sites.json', 'utf8')).sites as AncientSite[];
    const byId = Object.fromEntries(sites.map((s) => [s.id, s]));
    for (const id of ['kalambo-falls', 'theodosian-walls', 'nazca-lines', 'bruniquel-cave']) {
      expect(resolveMonumentModel(byId[id]), id).toBeNull();
      expect(classifySite(byId[id]).model, id).toBeNull();
    }
    // Truly megalithic sites keep it through the id map.
    expect(resolveMonumentModel(byId['gunung-padang'])).toBe('megalith');
  });
});

describe('text equivalents and credits', () => {
  it('every remade model has an info-panel note, and the generic ones say they are generic', () => {
    for (const model of ALL) expect(archetypeNote({ model, title: 'x' }), model).toBeTruthy();
    for (const model of ['pyramid', 'castle', 'hillfort', 'roman-fort', 'amphitheatre'])
      expect(archetypeNote({ model, title: 'x' })).toMatch(/^A generic representation, not a model of this site/);
    // Giza's own pins keep their own note.
    expect(archetypeNote({ model: 'pyramid', title: 'Great Pyramid of Giza' })).toBeNull();
  });

  it('NOTICE lists all six CC BY 4.0 third-party models with their authors and links', () => {
    const notice = readFileSync('NOTICE', 'utf8');
    expect(SCAN_CREDITS).toHaveLength(6);
    expect(notice).toMatch(/CC BY 4\.0/);
    for (const c of SCAN_CREDITS) {
      expect(notice, c.title).toContain(`'${c.title}' by ${c.author}`);
      expect(notice, c.title).toContain(c.href);
    }
    // And the About panel draws the same list.
    expect(readFileSync('src/components/About.tsx', 'utf8')).toContain('SCAN_CREDITS.map');
  });

  it('the exported files match the builders (one piece each) and the retired stages are gone', () => {
    const manifest = JSON.parse(readFileSync('public/models/manifest.json', 'utf8')) as Record<string, { footprint: number }>;
    for (const model of ALL) expect(manifest[model]?.footprint, model).toBeCloseTo(EXTENT[model] * ARCH_U, 0);
    for (const s of ['-b30', '-b60', '-b90', '-ruin']) expect(manifest[`amphitheatre${s}`], s).toBeUndefined();
  });
});
