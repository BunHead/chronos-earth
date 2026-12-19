import * as THREE from 'three';
import { Kit, rnd } from './wonderKit';
import { archPanelGeo, ellipseBank, ellipseWall, gable, merlons, roundTower, roundedRectRuns, runWall } from './archetypeKit';
import { ARCH_U, CASTLE, HILLFORT, ROMAN_FORT } from '../lib/archetypeDims';

/**
 * Castles, hill forts and Roman forts in TRUE METRES (Dec 2026) — the Monument
 * Model Audit's second redo. One 17 m square, round-towered castle used to
 * stand for 231 data rows: medieval castles, Iron Age hill forts, Roman forts,
 * city walls and palaces alike (the owner: "doesn't look like the real castle
 * at all"). Now the keyword cascade sends each FORM to its own model, palaces
 * and walls get none ("prefer no 3D to a wrong one"), and each model is one
 * piece:
 *
 *  castle      a 13th-century stone enclosure castle, the commonest kind in
 *              England and France: a rectangular curtain (64 × 52 m, walls
 *              11 m) with round corner towers and D-shaped towers on the east
 *              and west, a twin-towered gatehouse with a real arched passage
 *              on the south, a square great tower (20 m, 25 m high) with
 *              pilaster buttresses and corner turrets, a hall range, a wet
 *              moat and a drawbridge. ~120 m with its moat and bank.
 *  hillfort    an Iron Age hill fort of the southern British kind (Barbury,
 *              Maesbury): an oval of about 3.2 ha inside two ramparts, each
 *              with its ditch, a palisade on the inner crest, gates at the east
 *              and west ends, and roundhouses and four-post granaries inside.
 *  roman-fort  a Roman auxiliary fort on the "playing-card" plan: 100 × 140 m
 *              inside a stone wall with rounded corners, backed by an earth
 *              rampart, with corner and interval towers, four twin-portal
 *              gates, two ditches, and the headquarters, the commander's
 *              house, two buttressed granaries and twelve barrack blocks.
 *
 * WHAT IS JUDGED, NOT MEASURED (the info panel says so: lib/archetypeNote.ts):
 * every size is TYPICAL of its class, not one site's survey; named sites are
 * scaled to their own published size where one is known (lib/monumentFit.ts).
 * Each is drawn as built and in use: the globe shows a generic archetype from
 * its build date. `ruined` (the viewer's phase bar) lowers and breaks the
 * stone castle's walls and takes its roofs; the earthworks simply grass over.
 *
 * FRAME. Metres about the centre (x = east, z = south, y = up), the gate (or
 * front gate) facing +Z, scaled by ARCH_U.
 */
export type CastleModel = 'castle' | 'hillfort' | 'roman-fort';
export const CASTLE_MODELS: readonly CastleModel[] = ['castle', 'hillfort', 'roman-fort'];
export const isCastleModel = (m: string): m is CastleModel => (CASTLE_MODELS as readonly string[]).includes(m);

const TURF = '#66763f';
const TURF_LT = '#7a8a4c';
const WATER = '#3d5a5c';
const RAG = '#a39880'; // rubble/ragstone
const ASHLAR = '#b9ae94';
const ASHLAR_DK = '#8f8670';
const ROOF_LEAD = '#6d7173';
const ROOF_TILE = '#9a5038';
const TIMBER = '#6e5638';
const THATCH = '#a58a52';
const GRAVEL = '#b4a88c';
const RENDER = '#d6cdb6'; // a Roman wall's rendered, whitewashed face

// ---------------------------------------------------------------- castle
function buildCastle(kit: Kit, ruined: boolean): void {
  const { wardX, wardZ, wallH, wallT, towerR, towerH, keepW, keepH, moatW } = CASTLE;
  const hx = wardX / 2, hz = wardZ / 2;
  const platX = hx + towerR + 3, platZ = hz + towerR + 3; // the platform inside the moat
  const outX = platX + moatW, outZ = platZ + moatW;
  const bank = (CASTLE.extentM / 2) - outX; // the counterscarp bank beyond the moat
  // Fall of a broken wall top, per stretch (deterministic).
  const broken = (i: number, full: number) => (ruined ? full * (0.35 + rnd(i, 7) * 0.45) : full);
  const plat = 0.6;
  // The moat: still water all round, between the platform and the bank.
  for (const s of [-1, 1]) {
    kit.box(2 * outX, 0.2, moatW, 0, 0.1, s * (platZ + moatW / 2), ruined ? '#55613f' : WATER);
    kit.box(moatW, 0.2, 2 * platZ, s * (platX + moatW / 2), 0.1, 0, ruined ? '#55613f' : WATER);
  }
  // The counterscarp bank (a low turf rim round the moat: it carries the footprint).
  for (const s of [-1, 1]) {
    kit.box(2 * (outX + bank), 1.2, bank, 0, 0.6, s * (outZ + bank / 2), TURF);
    kit.box(bank, 1.2, 2 * outZ, s * (outX + bank / 2), 0.6, 0, TURF);
  }
  // The platform (the ward's ground), turf with a gravelled court.
  kit.box(2 * platX, plat, 2 * platZ, 0, plat / 2, 0, TURF_LT);
  kit.box(2 * hx - 8, 0.08, 2 * hz - 8, 0, plat + 0.04, 0, GRAVEL);
  // The curtain: four walls between the corner towers, with a wall-walk and merlons.
  const gateGap = 9; // the gatehouse fills the middle of the south wall
  const runs: Array<[number, number, number, number]> = [
    [-hx + towerR * 0.6, -hz, hx - towerR * 0.6, -hz], // north
    [hx, -hz + towerR * 0.6, hx, hz - towerR * 0.6], // east
    [-hx, -hz + towerR * 0.6, -hx, hz - towerR * 0.6], // west
    [-hx + towerR * 0.6, hz, -gateGap, hz], // south, west of the gate
    [gateGap, hz, hx - towerR * 0.6, hz], // south, east of the gate
  ];
  runs.forEach(([x0, z0, x1, z1], i) => {
    const top = plat + broken(i, wallH);
    runWall(kit, x0, z0, x1, z1, wallT, plat, top, RAG, 0.9, i);
    if (!ruined) {
      // Merlons on the outer edge of the wall-walk.
      const ox = x0 === x1 ? Math.sign(x0) * (wallT / 2 - 0.35) : 0;
      const oz = z0 === z1 ? Math.sign(z0) * (wallT / 2 - 0.35) : 0;
      merlons(kit, x0 + ox, z0 + oz, x1 + ox, z1 + oz, top, 0.7, ASHLAR);
    }
  });
  // Corner towers and the D-shaped towers mid-way along the east and west walls.
  [[hx, hz], [-hx, hz], [hx, -hz], [-hx, -hz]].forEach(([x, z], i) =>
    roundTower(kit, x, z, towerR, plat, plat + broken(i + 10, towerH), ASHLAR, ASHLAR_DK, i, !ruined));
  for (const s of [-1, 1]) roundTower(kit, s * (hx + 1.2), 0, towerR * 0.75, plat, plat + broken(s + 20, towerH - 2), ASHLAR, ASHLAR_DK, 5 + s, !ruined);
  // The gatehouse: two drum towers and the gate block between them, pierced
  // by a real arched passage (daylight through it), the drawbridge before it.
  for (const s of [-1, 1]) roundTower(kit, s * 6.2, hz + 2, 4.6, plat, plat + broken(s + 30, towerH + 1.5), ASHLAR, ASHLAR_DK, 8 + s, !ruined);
  const gateH = ruined ? 8 : towerH - 2;
  kit.add(archPanelGeo(8.6, gateH, 7, 3.6, 4.2), ASHLAR_DK, 'matte', new THREE.Matrix4().setPosition(0, plat, hz + 1));
  if (!ruined) merlons(kit, -4.3, hz + 4.2, 4.3, hz + 4.2, plat + gateH, 0.7, ASHLAR);
  kit.box(4.2, 0.4, moatW + 3.2, 0, plat - 0.1, platZ + moatW / 2 - 1.2, TIMBER); // the drawbridge and bridge
  // The great tower (keep), in the north-west of the ward: a square tower
  // with pilaster buttresses, corner turrets and a forebuilding on its south.
  const kx = -hx + keepW / 2 + 6, kz = -hz + keepW / 2 + 5;
  const kTop = plat + (ruined ? keepH * 0.8 : keepH);
  if (ruined) {
    // Roofless and floorless: four walls standing, the inside open.
    for (const s of [-1, 1]) {
      kit.masonry(keepW, 3, kx, kz + s * (keepW / 2 - 1.5), plat, kTop - rnd(s, 3) * 4, RAG, 1, 'matte', 40 + s);
      kit.masonry(3, keepW - 6, kx + s * (keepW / 2 - 1.5), kz, plat, kTop - rnd(s, 4) * 5, RAG, 1, 'matte', 42 + s);
    }
  } else {
    kit.masonry(keepW, keepW, kx, kz, plat, kTop, ASHLAR, 1, 'matte', 40);
    for (const s of [-1, 1]) for (const k of [-1, 0, 1]) {
      kit.box(1.6, keepH - 1, 0.6, kx + k * keepW * 0.33, plat + (keepH - 1) / 2, kz + s * (keepW / 2 + 0.3), ASHLAR_DK); // pilasters N/S
      kit.box(0.6, keepH - 1, 1.6, kx + s * (keepW / 2 + 0.3), plat + (keepH - 1) / 2, kz + k * keepW * 0.33, ASHLAR_DK); // pilasters E/W
    }
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) {
      kit.masonry(4, 4, kx + sx * (keepW / 2 - 1.6), kz + sz * (keepW / 2 - 1.6), kTop - 1, kTop + 3.5, ASHLAR, 1, 'matte', 44);
      merlons(kit, kx + sx * (keepW / 2 - 3.3), kz + sz * (keepW / 2 - 0.1), kx + sx * (keepW / 2 - 0.1), kz + sz * (keepW / 2 - 0.1), kTop + 3.5, 0.5, ASHLAR_DK, 0.6, 0.5);
    }
    merlons(kit, kx - keepW / 2 + 4, kz - keepW / 2 + 0.4, kx + keepW / 2 - 4, kz - keepW / 2 + 0.4, kTop, 0.6, ASHLAR_DK);
    merlons(kit, kx - keepW / 2 + 4, kz + keepW / 2 - 0.4, kx + keepW / 2 - 4, kz + keepW / 2 - 0.4, kTop, 0.6, ASHLAR_DK);
    // The low lead roof inside the parapet.
    gable(kit, keepW - 4, keepW - 4, kx, kz, kTop - 0.6, 2.4, ROOF_LEAD);
    // Narrow windows, dark, a whisker proud: two tiers on each face.
    for (const s of [-1, 1]) for (const k of [-0.18, 0.18]) for (const y of [0.5, 0.75]) {
      kit.box(0.9, 2, 0.2, kx + k * keepW, plat + keepH * y, kz + s * (keepW / 2 + 0.62), '#2e2a24');
      kit.box(0.2, 2, 0.9, kx + s * (keepW / 2 + 0.62), plat + keepH * y, kz + k * keepW, '#2e2a24');
    }
  }
  // The forebuilding and its stair, on the keep's south side.
  kit.masonry(8, 6, kx + 2, kz + keepW / 2 + 3, plat, plat + (ruined ? 6 : 12), RAG, 1, 'matte', 46);
  // The hall range against the east curtain, and a service range on the west.
  const hallTop = plat + (ruined ? 6 : 9);
  kit.masonry(11, 26, hx - wallT / 2 - 5.6, -4, plat, hallTop, ASHLAR, 1, 'matte', 50);
  kit.masonry(8, 18, -hx + wallT / 2 + 4.1, 10, plat, plat + (ruined ? 3 : 6), RAG, 1, 'matte', 52);
  if (!ruined) {
    gable(kit, 26, 11, hx - wallT / 2 - 5.6, -4, hallTop, 5, ROOF_LEAD, Math.PI / 2);
    gable(kit, 18, 8, -hx + wallT / 2 + 4.1, 10, plat + 6, 3.5, ROOF_TILE, Math.PI / 2);
    for (let i = 0; i < 4; i++) kit.box(1.4, 3.2, 0.25, hx - wallT / 2 - 11.2, plat + 5, -14 + i * 6.5, '#2e2a24', 'matte', Math.PI / 2); // hall windows
  }
}

// --------------------------------------------------------------- hillfort
function buildHillfort(kit: Kit, ruined: boolean): void {
  const { innerA: A, innerB: B, rampartH: H } = HILLFORT;
  const segs = 144;
  const gap = (t: number) => Math.abs(Math.sin(t)) < 0.05; // the east and west gates
  // Profile outward from the interior's edge: (offset m, height m).
  const prof: Array<[number, number]> = [[0, 0.1], [5, H], [10, 0.2], [14, 0.2], [19, H * 0.75], [24, 0.2], [28, 0.2], [31, 1.2], [35, 0.05]];
  const ditch = (k: number) => k === 2 || k === 5; // the flat ditch bottoms
  // The interior, grazed turf.
  kit.add(new THREE.CircleGeometry(1, 72).rotateX(-Math.PI / 2), TURF_LT, 'matte',
    new THREE.Matrix4().makeScale(A, 1, B).setPosition(0, 0.05, 0));
  for (let k = 0; k < prof.length - 1; k++) {
    const [o0, h0] = prof[k], [o1, h1] = prof[k + 1];
    // Fresh-cut ramparts showed their chalk; grassed over they read as turf
    // with a paler, eroded crest. The ditch bottoms lie darker.
    const col = ditch(k) ? '#4f5b33' : h1 > h0 ? TURF : '#5f6e3a';
    ellipseBank(kit, A + o0, B + o0, h0, A + o1, B + o1, h1, segs, col, (i) => 1 + (rnd(i, k) - 0.5) * 0.06, (t) => !gap(t));
  }
  if (!ruined) {
    // A timber palisade along the inner rampart's crest, broken at the gates.
    ellipseWall(kit, A + 5, B + 5, 0.35, H, H + 2.2, segs, TIMBER, (t) => Math.abs(Math.sin(t)) > 0.09);
    // The gates: timber towers either side of each entrance, with a walk over it.
    for (const s of [-1, 1]) {
      for (const side of [-1, 1]) kit.box(3, 7, 3, s * (A + 5), 3.5, side * 4.6, TIMBER);
      kit.box(3, 0.4, 12.2, s * (A + 5), 6.6, 0, TIMBER);
    }
    // Roundhouses (wattle walls under conical thatch: a cone is right here)
    // and four-post granaries, set out deterministically, a lane left E-W.
    let placed = 0;
    for (let i = 0; i < 60 && placed < 16; i++) {
      const x = (rnd(i, 1) - 0.5) * 2 * A * 0.78;
      const z = (rnd(i, 2) - 0.5) * 2 * B * 0.78;
      if ((x / (A * 0.82)) ** 2 + (z / (B * 0.82)) ** 2 > 1 || Math.abs(z) < 8) continue;
      const r = 3.5 + rnd(i, 3) * 2.5;
      kit.shaft(r, r, 0.05, 1.9, 14, x, z, '#8c7656');
      kit.add(new THREE.ConeGeometry(r * 1.12, r * 1.05, 14, 1, true), THATCH, 'matte',
        new THREE.Matrix4().setPosition(x, 1.9 + (r * 1.05) / 2, z), (t) => 0.92 + (t % 3) * 0.05);
      placed++;
    }
    for (let i = 0; i < 8; i++) {
      const x = -A * 0.5 + i * (A / 7), z = -B * 0.55 - (i % 2) * 6;
      for (const [px, pz] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) kit.box(0.3, 1.4, 0.3, x + px * 1.3, 0.75, z + pz * 1.3, TIMBER);
      kit.box(3.2, 1.6, 3.2, x, 2.2, z, '#8c7656');
      kit.add(new THREE.ConeGeometry(2.4, 1.6, 4, 1, true), THATCH, 'matte', new THREE.Matrix4().makeRotationY(Math.PI / 4).setPosition(x, 3.8, z));
    }
  }
}

// ------------------------------------------------------------- roman fort
function buildRomanFort(kit: Kit): void {
  const { fortX, fortZ, wallH, cornerR } = ROMAN_FORT;
  const hx = fortX / 2, hz = fortZ / 2;
  // The four gates: front (porta praetoria, +Z) and rear on the long axis,
  // the two side gates (portae principales) a third of the way from the front.
  const gz = hz * 0.28; // the via principalis
  const gates: Array<[number, number, number]> = [[0, hz, 0], [0, -hz, Math.PI], [hx, gz, -Math.PI / 2], [-hx, gz, Math.PI / 2]];
  const atGate = (x: number, z: number, w: number) => gates.some(([gx, gzz]) => Math.hypot(x - gx, z - gzz) < w);
  // Ground: turf out to the outer ditch's lip (it carries the footprint), the
  // two ditches as dark bands, crossed by causeways at the gates.
  const ext = ROMAN_FORT.extentM / 2 - hz; // 13 m beyond the wall
  kit.box(2 * (hx + ext), 0.1, 2 * (hz + ext), 0, 0.05, 0, TURF);
  // A ditch is crossed by a causeway in front of each gate.
  const onCauseway = (x: number, z: number) =>
    (Math.abs(x) < 4.5 && Math.abs(z) > hz) || (Math.abs(z - gz) < 4.5 && Math.abs(x) > hx);
  for (const [o, w] of [[3.5, 3.4], [8.6, 3.4]] as const) {
    for (const [x0, z0, x1, z1] of roundedRectRuns(hx + o + w / 2, hz + o + w / 2, cornerR + o + w / 2, 3)) {
      const pieces = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 3));
      for (let p = 0; p < pieces; p++) {
        const a = p / pieces, b = (p + 1) / pieces;
        if (onCauseway(x0 + (x1 - x0) * (a + b) / 2, z0 + (z1 - z0) * (a + b) / 2)) continue;
        runWall(kit, x0 + (x1 - x0) * a, z0 + (z1 - z0) * a, x0 + (x1 - x0) * b, z0 + (z1 - z0) * b, w, 0.1, 0.16, '#3f4a2a', 10, 0, 0.1);
      }
    }
  }
  // The earth rampart behind the wall, and the wall itself (rendered white),
  // with merlons, each run cut at the gates.
  for (const [x0, z0, x1, z1] of roundedRectRuns(hx, hz, cornerR, 4)) {
    const pieces = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 6));
    for (let p = 0; p < pieces; p++) {
      const a = p / pieces, b = (p + 1) / pieces;
      const ax = x0 + (x1 - x0) * a, az = z0 + (z1 - z0) * a, bx = x0 + (x1 - x0) * b, bz = z0 + (z1 - z0) * b;
      if (atGate((ax + bx) / 2, (az + bz) / 2, 7.5)) continue;
      runWall(kit, ax, az, bx, bz, 1.5, 0.1, wallH, RENDER, 0.6, p);
      // The rampart: a bank behind the wall, inside, at wall-walk height.
      // Its offset is the run's normal, turned to face the fort's middle.
      const len = Math.hypot(bx - ax, bz - az) || 1;
      let ix = -(bz - az) / len, iz = (bx - ax) / len;
      if (ix * (ax + bx) + iz * (az + bz) > 0) { ix = -ix; iz = -iz; }
      runWall(kit, ax + ix * 3.2, az + iz * 3.2, bx + ix * 3.2, bz + iz * 3.2, 5, 0.1, wallH - 1.2, '#7d7a55', 10, 0, 0.6);
      merlons(kit, ax - ix * 0.5, az - iz * 0.5, bx - ix * 0.5, bz - iz * 0.5, wallH, 0.5, RENDER, 0.8, 0.9);
    }
  }
  // Corner towers (inside the curve) and interval towers, square, roofed.
  const towers: Array<[number, number]> = [];
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) {
    const c = cornerR * (1 - Math.SQRT1_2);
    towers.push([sx * (hx - c - 2), sz * (hz - c - 2)]);
  }
  for (const z of [-hz * 0.62, -hz * 0.15, hz * 0.62]) for (const s of [-1, 1]) towers.push([s * (hx - 2), z]);
  for (const x of [-hx * 0.5, hx * 0.5]) for (const s of [-1, 1]) towers.push([x, s * (hz - 2)]);
  for (const [x, z] of towers) {
    kit.masonry(4.5, 4.5, x, z, 0.1, wallH + 3, RENDER, 0.6, 'matte', 3);
    gable(kit, 4.5, 4.5, x, z, wallH + 3, 1.6, ROOF_TILE);
  }
  // The four gates: twin towers and a twin-portal arch between them.
  for (const [gx, gzz, ry] of gates) {
    const m = new THREE.Matrix4().makeRotationY(ry);
    const put = (x: number, z: number) => new THREE.Vector3(x, 0, z).applyMatrix4(m).add(new THREE.Vector3(gx, 0, gzz));
    for (const s of [-1, 1]) {
      const p = put(s * 6.2, -1.5);
      kit.masonry(5, 6.5, p.x, p.z, 0.1, wallH + 4, RENDER, 0.6, 'matte', 5, ry);
      gable(kit, 5, 6.5, p.x, p.z, wallH + 4, 1.8, ROOF_TILE, ry);
    }
    const g = archPanelGeo(7.6, wallH + 1.6, 5, 3, 3.2, [-1.85, 1.85]);
    kit.add(g, RENDER, 'matte', new THREE.Matrix4().makeRotationY(ry).setPosition(put(0, -1.5).x, 0.1, put(0, -1.5).z));
    const q = put(0, -1.5);
    merlons(kit, q.x - Math.cos(ry) * 3.8, q.z + Math.sin(ry) * 3.8, q.x + Math.cos(ry) * 3.8, q.z - Math.sin(ry) * 3.8, wallH + 1.6, 0.5, RENDER, 0.7, 0.7);
  }
  // Roads: the via principalis across, the via praetoria and via decumana along.
  kit.box(2 * hx - 3, 0.06, 8, 0, 0.13, gz, GRAVEL);
  kit.box(7, 0.06, hz - gz - 2, 0, 0.13, (hz + gz) / 2, GRAVEL);
  kit.box(6, 0.06, hz - 22, 0, 0.13, -(hz + 22) / 2 + 11, GRAVEL);
  // The headquarters (principia): four ranges round a court, the cross-hall
  // (basilica) at the back under a taller roof, fronting the via principalis.
  const pz0 = gz - 4.5, pD = 36, pW = 30; // its front edge and size
  const pc = pz0 - pD / 2;
  kit.box(pW - 8, 0.06, pD - 16, 0, 0.14, pc + 2, GRAVEL);
  kit.masonry(pW, 5, 0, pz0 - 2.5, 0.1, 5.5, RENDER, 0.6, 'matte', 20);
  gable(kit, pW, 5, 0, pz0 - 2.5, 5.5, 1.6, ROOF_TILE);
  for (const s of [-1, 1]) {
    kit.masonry(4, pD - 16, s * (pW / 2 - 2), pc + 2, 0.1, 5, RENDER, 0.6, 'matte', 21);
    gable(kit, pD - 16, 4, s * (pW / 2 - 2), pc + 2, 5, 1.4, ROOF_TILE, Math.PI / 2);
  }
  kit.masonry(pW, 11, 0, pz0 - pD + 5.5, 0.1, 9, RENDER, 0.6, 'matte', 22);
  gable(kit, pW, 11, 0, pz0 - pD + 5.5, 9, 3.2, ROOF_TILE);
  // The commander's house (praetorium), a courtyard house east of it.
  const hxC = 26, hzC = pc;
  for (const [w, d, x, z] of [[22, 6, hxC, hzC - 13], [22, 6, hxC, hzC + 13], [6, 20, hxC - 8, hzC], [6, 20, hxC + 8, hzC]] as const) {
    kit.masonry(w, d, x, z, 0.1, 5, RENDER, 0.6, 'matte', 24);
    gable(kit, w > d ? w : d, w > d ? d : w, x, z, 5, 1.5, ROOF_TILE, w > d ? 0 : Math.PI / 2);
  }
  // Two granaries (horrea) west of it: long, buttressed, raised.
  for (const s of [0, 1]) {
    const x = -20 - s * 10;
    kit.masonry(8, 26, x, pc, 0.1, 6.5, RENDER, 0.6, 'matte', 26 + s);
    gable(kit, 26, 8, x, pc, 6.5, 2.2, ROOF_TILE, Math.PI / 2);
    for (let i = 0; i < 7; i++) for (const side of [-1, 1]) kit.box(0.7, 5, 1.2, x + side * 4.5, 2.6, pc - 11 + i * 3.6, RENDER);
  }
  // Barracks: six blocks in front of the via principalis and six behind the
  // principia, each a long range with the centurion's wider end block.
  const blocks = (z0: number, z1: number) => {
    for (const x of [-38, -27, -14, 14, 27, 38]) {
      if (Math.abs(x) > hx - 8) continue;
      const len = z1 - z0;
      kit.masonry(7.5, len - 6, x, z0 + (len - 6) / 2, 0.1, 4, RENDER, 0.6, 'matte', 30);
      gable(kit, len - 6, 7.5, x, z0 + (len - 6) / 2, 4, 1.8, ROOF_TILE, Math.PI / 2);
      kit.masonry(9, 6, x, z1 - 3, 0.1, 4.6, RENDER, 0.6, 'matte', 31); // the centurion's quarters
      gable(kit, 9, 6, x, z1 - 3, 4.6, 1.8, ROOF_TILE);
    }
  };
  blocks(gz + 7, hz - 10);
  blocks(-hz + 10, pz0 - pD - 6);
}

/** Build one castle-family model into `group` (one merged piece). Returns its ground colour. */
export function buildCastleModel(group: THREE.Group, model: CastleModel, ruined = false): string {
  const root = new THREE.Group();
  root.name = model;
  root.scale.setScalar(ARCH_U);
  group.add(root);
  const kit = new Kit();
  if (model === 'hillfort') buildHillfort(kit, ruined);
  else if (model === 'roman-fort') buildRomanFort(kit);
  else buildCastle(kit, ruined);
  kit.flush(root, { matte: { side: THREE.DoubleSide } });
  group.userData.selfRuined = true;
  return TURF;
}
