import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { startWindowDrag } from '../lib/windowDrag';
import { isPrecursorModel, precursorMesh, PRECURSOR_SETTING } from '../lib/precursorMesh';
import { isLandmarkModel, landmarkMesh, LANDMARK_STAGES } from '../lib/landmarkMesh';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import SkyDial from './SkyDial';
import { sunDirection, sunPosition, solsticesEquinoxes } from '../lib/sun';
import { fitFor, computeFit } from '../lib/monumentFit';
import { phasesFor, phaseIndexAt } from '../lib/monumentPhases';
import PhaseBar, { type PhaseChip } from './PhaseBar';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildMesoTemple, type MesoTemple } from './mesoTemple';
import { buildAtlantis } from './atlantisCity';
import { buildRoundBarrow, buildStonehengeSite, stonehengeStage } from './stonehengeSite';
import { buildWestminsterSite, westminsterStage } from './westminsterSite';
import { buildBuckinghamSite, buckinghamStage } from './buckinghamSite';
import { buildTowerBridgeSite, towerBridgeStage } from './towerBridgeSite';
import { buildTowerOfLondonSite, towerOfLondonYear } from './towerOfLondonSite';
import { buildStPaulsSite, stPaulsYear } from './stPaulsSite';
import MESO_TEMPLES from '../data/meso-temples.json';
import { MP_BUILDINGS, MP_DEM, MP_PLAZA, MP_POINTS, MP_SITE } from '../lib/machuPicchuSurvey';
import { craterMesh, CRATER_OUTER, type CraterOpts } from '../lib/craterMesh';
import { isLite } from '../lib/liteMode';
import { buildColosseum } from './colosseum';
import { buildEdinburghCastle } from './edinburghCastle';
import { buildNeuschwanstein } from './neuschwanstein';
import { buildNottinghamCastle } from './nottinghamCastle';
import { buildBolsoverCastle } from './bolsoverCastle';
import { buildColossus } from './colossus';
import { buildPharos } from './pharos';
import { buildPyramid, isPyramidModel } from './pyramids';
import { buildCastleModel, isCastleModel } from './castles';
import { buildAmphitheatre, isAmphitheatreModel } from './amphitheatres';
import { buildSacreCoeur } from './sacreCoeur';
import { buildMausoleum } from './mausoleum';
import { buildHangingGardens } from './hangingGardens';
import { Kit, at as kitAt, rnd as kitRnd } from './wonderKit';
import { buildNinevehGarden } from './ninevehGarden';
import { buildZeus } from './zeus';
import { buildCrookedSpire } from './crookedSpire';
import { buildChatsworth } from './chatsworth';
import { buildHardwickHall } from './hardwickHall';
import { buildWollatonHall } from './wollatonHall';
import { buildDerbyCathedral } from './derbyCathedral';
import { buildPeverilCastle } from './peverilCastle';
import { buildHaddonHall } from './haddonHall';
import { buildHadriansWall } from './hadriansWall';
import { buildWhiteHouse } from './whiteHouse';
import { buildRoyalMile } from './royalMile';
import { buildGreatWallSection, isGwSectionModel, SPECS as GW_SPECS, GW_SECTION_MODELS } from './greatWallSections';
import { buildCanongate } from './canongate';
import { esriMissingTileUrl, esriTileUrl, isMissingTile, sampleTile } from '../lib/esriImagery';

/** Sun state driven by the SkyDial: which day, what local solar time, whether
 * the day is auto-advancing, and the moon's phase (0 new · 0.5 full). */
interface SkyState { date: Date; solarHours: number; auto: boolean; moonPhase: number; temperature: number; cloud: number; }

/** Compass bearing (° from N) at which the sun clears the horizon on the summer
 * solstice for a latitude — the axis Stonehenge and its Heel Stone point to. */
function solsticeSunriseAzimuth(lat: number): number {
  const june = solsticesEquinoxes(2026).juneSolstice;
  for (let h = 2; h < 7; h += 0.05) {
    const p = sunPosition(june, h, lat);
    if (p.altitude >= 0) return p.azimuth;
  }
  return 50;
}

interface Monument3DProps {
  model: string;
  title: string;
  /** Site coordinates — used to pull real satellite imagery for the ground. */
  lat?: number;
  lon?: number;
  /** The timeline's current calendar year — picks the starting life-phase for
   *  monuments that changed through time (e.g. Nottingham Castle). */
  year?: number;
  onClose: () => void;
}

const STONE = '#8c857a';
const SANDSTONE = '#c2b280';

/* ------------------------------------------------------------------ *
 * Stone look: a procedural mottled-rock texture shared by every stone
 * material, so blocks read as weathered megaliths instead of plastic.
 * ------------------------------------------------------------------ */
let stoneTexture: THREE.CanvasTexture | null = null;
function getStoneTexture(): THREE.CanvasTexture {
  if (stoneTexture) return stoneTexture;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#a09a90';
  ctx.fillRect(0, 0, 128, 128);
  // Large soft blotches (weathering) then fine speckle (grain).
  for (let i = 0; i < 60; i++) {
    const g = 120 + Math.random() * 60;
    ctx.fillStyle = `rgba(${g},${g - 6},${g - 14},0.18)`;
    ctx.beginPath();
    ctx.arc(Math.random() * 128, Math.random() * 128, 6 + Math.random() * 18, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 1400; i++) {
    const g = 90 + Math.random() * 100;
    ctx.fillStyle = `rgba(${g},${g},${g - 8},0.25)`;
    ctx.fillRect(Math.random() * 128, Math.random() * 128, 1.4, 1.4);
  }
  // A few lichen patches.
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = `rgba(${130 + Math.random() * 40},${140 + Math.random() * 40},90,0.12)`;
    ctx.beginPath();
    ctx.arc(Math.random() * 128, Math.random() * 128, 3 + Math.random() * 7, 0, Math.PI * 2);
    ctx.fill();
  }
  stoneTexture = new THREE.CanvasTexture(c);
  stoneTexture.wrapS = stoneTexture.wrapT = THREE.RepeatWrapping;
  stoneTexture.colorSpace = THREE.SRGBColorSpace;
  return stoneTexture;
}

/* Real weathered-stone PBR maps (Poly Haven, CC0 — credited in About)
 * upgrade every registered material the moment they load; the procedural
 * canvas above stays as the instant — and offline — fallback. */
type PbrKey = 'map' | 'normalMap' | 'roughnessMap';
type PbrSet = Partial<Record<PbrKey, THREE.Texture>>;
const stonePbr: PbrSet = {};
const stoneFamily = new Set<THREE.MeshStandardMaterial>();
function loadPbr(
  set: PbrSet,
  family: Set<THREE.MeshStandardMaterial>,
  files: Array<[PbrKey, string, boolean]>,
) {
  const loader = new THREE.TextureLoader();
  for (const [key, file, srgb] of files) {
    loader.load(`${import.meta.env.BASE_URL}textures/${file}`, (t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(1.6, 1.6);
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      set[key] = t;
      for (const m of family) {
        m[key] = t;
        m.needsUpdate = true; // normal/roughness maps change the shader defines
      }
    });
  }
}
loadPbr(stonePbr, stoneFamily, [
  ['map', 'stone_diff.jpg', true],
  ['normalMap', 'stone_nor.jpg', false],
  ['roughnessMap', 'stone_rough.jpg', false],
]);
function registerPbr(
  m: THREE.MeshStandardMaterial,
  set: PbrSet,
  family: Set<THREE.MeshStandardMaterial>,
): THREE.MeshStandardMaterial {
  if (set.map) m.map = set.map;
  if (set.normalMap) m.normalMap = set.normalMap;
  if (set.roughnessMap) m.roughnessMap = set.roughnessMap;
  family.add(m);
  return m;
}
function stoneLike(opts: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
  return registerPbr(
    new THREE.MeshStandardMaterial({ roughness: 1, map: getStoneTexture(), ...opts }),
    stonePbr,
    stoneFamily,
  );
}

const matCache = new Map<string, THREE.MeshStandardMaterial>();
/** Exported so the site-plan mason (lib/siteBake.ts) dresses the Captain's
 * surveys in the SAME procedural stone as the archetype fleet — one canvas,
 * no new assets. */
export function stoneMat(color: string): THREE.MeshStandardMaterial {
  let m = matCache.get(color);
  if (!m) {
    m = stoneLike({ color });
    matCache.set(color, m);
  }
  return m;
}

function block(w: number, h: number, d: number, x: number, y: number, z: number, color: string, ry = 0): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), stoneMat(color));
  m.position.set(x, y, z);
  m.rotation.y = ry;
  return m;
}

/** Smooth, un-textured precious-material looks for statuary — gold and
 * bronze — so a gilded cup or a bronze colossus reads as polished
 * metal, not another stone crate. (Metalness draws on the scene's
 * environment map; both the app and the render harness set one.) */
const GOLD = new THREE.MeshStandardMaterial({ color: '#d4af37', metalness: 0.6, roughness: 0.32 });
const GOLD_DK = new THREE.MeshStandardMaterial({ color: '#a9842a', metalness: 0.6, roughness: 0.38 });
const BRONZE = new THREE.MeshStandardMaterial({ color: '#b5722f', metalness: 0.72, roughness: 0.38 });

/** Like block(), but with an explicit (usually smooth) material. */
function matBlock(w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material, ry = 0): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.rotation.y = ry;
  return m;
}

/** A thin box member stretched between two points — the workhorse of open
 * ironwork (the Eiffel lattice, the Louvre pyramid's glazing ribs). */
function strut(a: THREE.Vector3, b: THREE.Vector3, t: number, mat: THREE.Material): THREE.Mesh {
  const d = new THREE.Vector3().subVectors(b, a);
  const m = new THREE.Mesh(new THREE.BoxGeometry(t, d.length(), t), mat);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  return m;
}

/** Slight per-stone irregularity so nothing looks machine-cut. */
function weather(mesh: THREE.Object3D, amount = 0.07) {
  mesh.scale.multiplyScalar(1 - amount / 2 + Math.random() * amount);
  mesh.rotation.y += (Math.random() - 0.5) * 0.06;
  mesh.rotation.z += (Math.random() - 0.5) * 0.03;
}

/* ------------------------------------------------------------------ *
 * Four generic archetypes remade (Monument Model Audit follow-up, Dec
 * 2026): the Neolithic settlement, the stone circle, the T-pillar
 * enclosure and the pagoda. Each is set out in METRES at the width its
 * row in lib/monumentFit.ts gives it, painted in vertex colours (one
 * piece per finish on the globe), and brought by flushArchetype() to the
 * SAME plan span as the model it replaces, so public/models/manifest.json
 * and the fit table still hold. They are typical forms, not surveys: sizes
 * are judged unless a comment says otherwise. All jitter is kitRnd(), so
 * every build is the same.
 * ------------------------------------------------------------------ */
type P3 = [number, number, number];

/** Flat faces from a list of quads (four corners each, anticlockwise from outside). */
function quadsGeo(quads: P3[][]): THREE.BufferGeometry {
  const pos: number[] = [];
  for (const [a, b, c, d] of quads) pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

/** A square timber (or stone rib) from a to b. */
function kitStrut(kit: Kit, a: P3, b: P3, t: number, color: string): void {
  const va = new THREE.Vector3(...a);
  const d = new THREE.Vector3(...b).sub(va);
  const m = new THREE.Matrix4().compose(
    va.clone().addScaledVector(d, 0.5),
    new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()),
    new THREE.Vector3(1, 1, 1),
  );
  kit.add(new THREE.BoxGeometry(t, d.length(), t), color, 'matte', m);
}

/** Write the kit into `group`, centred, at `span` model units across. */
function flushArchetype(kit: Kit, group: THREE.Group, span: number): void {
  const meshes = kit.flush(group, { matte: { side: THREE.DoubleSide } });
  const box = new THREE.Box3();
  for (const m of meshes) box.union(new THREE.Box3().setFromBufferAttribute(m.geometry.getAttribute('position') as THREE.BufferAttribute));
  const size = box.getSize(new THREE.Vector3());
  const mid = box.getCenter(new THREE.Vector3());
  const k = span / Math.max(size.x, size.z);
  for (const m of meshes) {
    m.geometry.translate(-mid.x, -box.min.y, -mid.z);
    m.geometry.scale(k, k, k);
  }
  // One merged piece: the generic ruinify() works on loose parts and would
  // drop or tilt the whole model, so these are always shown as authored.
  group.userData.selfRuined = true;
}

/**
 * A Neolithic settlement of the Çatalhöyük kind: mudbrick rooms built wall to
 * wall, with no streets and no doors at ground level. People walked over the
 * flat roofs and went in by a hatch and a ladder. The mass steps up toward
 * the middle, as houses rebuilt on older ones do, round a few open yards.
 */
function buildSettlement(group: THREE.Group): void {
  const kit = new Kit();
  type Room = { x0: number; x1: number; z0: number; z1: number; h: number; yard: boolean; id: number };
  const rooms: Room[] = [];
  // A gentle bend shared by every corner: rooms stay joined, lines are not ruled.
  const warp = (x: number, z: number): [number, number] =>
    [x + 1.5 * Math.sin(z / 13 + 0.6), z + 1.4 * Math.sin(x / 11 + 1.9)];
  const edge = (a: number) => 41 + 3.2 * Math.sin(2 * a + 0.7) + 2.4 * Math.sin(5 * a + 2.1);
  const yards = [[-13, 9], [15, -12], [9, 22], [-20, -21]];
  let id = 0;
  const split = (x0: number, x1: number, z0: number, z1: number): void => {
    const n = ++id;
    const w = x1 - x0, d = z1 - z0;
    const max = 8.5 + kitRnd(n, 1) * 2.5;
    if (w > max || d > max) {
      const f = 0.38 + kitRnd(n, 2) * 0.24;
      if (w > d) { split(x0, x0 + w * f, z0, z1); split(x0 + w * f, x1, z0, z1); }
      else { split(x0, x1, z0, z0 + d * f); split(x0, x1, z0 + d * f, z1); }
      return;
    }
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const r = Math.hypot(cx, cz) / edge(Math.atan2(cz, cx));
    if (r > 1) return;
    const yard = yards.some(([yx, yz]) => yx > x0 && yx <= x1 && yz > z0 && yz <= z1);
    const h = 2.9 + Math.round((1 - r * r) * 4) * 0.7 + (kitRnd(n, 3) - 0.5) * 0.7;
    rooms.push({ x0, x1, z0, z1, h, yard, id: n });
  };
  split(-46, 46, -46, 46);
  const roomAt = (x: number, z: number) => rooms.find((r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1);
  const WOOD = '#6b4a2c';
  const ladder = (a: P3, b: P3, side: [number, number]): void => {
    const s = 0.3;
    for (const k of [-s, s]) {
      kitStrut(kit, [a[0] + side[0] * k, a[1], a[2] + side[1] * k], [b[0] + side[0] * k, b[1], b[2] + side[1] * k], 0.13, WOOD);
    }
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const n = Math.max(3, Math.round(len / 0.5));
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const p: P3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
      kitStrut(kit, [p[0] - side[0] * s, p[1], p[2] - side[1] * s], [p[0] + side[0] * s, p[1], p[2] + side[1] * s], 0.09, '#8a6440');
    }
  };
  const WALL = ['#b08a5e', '#a67f55', '#ba9669', '#9f7a52'];
  const ROOF = ['#c9ab7c', '#c2a273', '#d0b488', '#bb9a6b'];
  let streetLadders = 0;
  for (const r of rooms) {
    const at3 = (x: number, y: number, z: number): P3 => { const [wx, wz] = warp(x, z); return [wx, y, wz]; };
    /** The four sides of a rectangle between two heights, facing out (or in). */
    const sides = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, inward = false): P3[][] => {
      const c: Array<[number, number]> = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
      return c.map(([ax, az], i) => {
        const [bx, bz] = c[(i + 1) % 4];
        const q = [at3(ax, y0, az), at3(bx, y0, bz), at3(bx, y1, bz), at3(ax, y1, az)];
        return inward ? q.reverse() : q;
      });
    };
    /** A flat ring between an outer and an inner rectangle. */
    const ring = (o: number[], i: number[], y: number): P3[][] => {
      const oc = [[o[0], o[3]], [o[1], o[3]], [o[1], o[2]], [o[0], o[2]]];
      const ic = [[i[0], i[3]], [i[1], i[3]], [i[1], i[2]], [i[0], i[2]]];
      return oc.map((p, k) => {
        const n = (k + 1) % 4;
        return [at3(p[0], y, p[1]), at3(oc[n][0], y, oc[n][1]), at3(ic[n][0], y, ic[n][1]), at3(ic[k][0], y, ic[k][1])];
      });
    };
    const { x0, x1, z0, z1, h } = r;
    if (r.yard) {
      // An open yard: trodden earth and ash, a little above the ground.
      kit.add(quadsGeo([...ring([x0, x1, z0, z1], [x0 + 1.5, x1 - 1.5, z0 + 1.5, z1 - 1.5], 0.25),
        [at3(x0 + 1.5, 0.25, z1 - 1.5), at3(x1 - 1.5, 0.25, z1 - 1.5), at3(x1 - 1.5, 0.25, z0 + 1.5), at3(x0 + 1.5, 0.25, z0 + 1.5)]]), '#8d7a5c');
      continue;
    }
    const wall = WALL[Math.floor(kitRnd(r.id, 4) * 4)];
    const roof = ROOF[Math.floor(kitRnd(r.id, 5) * 4)];
    // Mudbrick walls in worn bands, then a low parapet round the roof.
    const bands = 4, top = h + 0.3, t = 0.38;
    for (let b = 0; b < bands; b++) {
      const s = 0.9 + b * 0.04 + kitRnd(r.id * 5 + b, 6) * 0.07;
      kit.add(quadsGeo(sides(x0, x1, z0, z1, (top * b) / bands, (top * (b + 1)) / bands)), new THREE.Color(wall).multiplyScalar(s));
    }
    const inner = [x0 + t, x1 - t, z0 + t, z1 - t];
    kit.add(quadsGeo([...ring([x0, x1, z0, z1], inner, top), ...sides(inner[0], inner[1], inner[2], inner[3], h, top, true)]), '#d3b88d');
    // The roof opening: a real hole through the roof into a dark room.
    const w = x1 - x0, d = z1 - z0;
    const south = kitRnd(r.id, 7) < 0.7; // most Çatalhöyük hatches lie on the south side
    const hx = x0 + w * (0.3 + kitRnd(r.id, 8) * 0.4);
    const hz = south ? z1 - 1.75 : z0 + 1.75;
    const hatch = [hx - 0.75, hx + 0.75, hz - 0.8, hz + 0.8];
    kit.add(quadsGeo(ring(inner, hatch, h)), roof);
    kit.add(quadsGeo(sides(hatch[0], hatch[1], hatch[2], hatch[3], h - 0.4, h, true)), '#7d6040');
    kit.add(quadsGeo([...sides(hatch[0], hatch[1], hatch[2], hatch[3], h - 1.7, h - 0.4, true),
      [at3(hatch[0], h - 1.7, hatch[3]), at3(hatch[1], h - 1.7, hatch[3]), at3(hatch[1], h - 1.7, hatch[2]), at3(hatch[0], h - 1.7, hatch[2])]]), '#2a2018');
    const kerb = [hatch[0] - 0.2, hatch[1] + 0.2, hatch[2] - 0.2, hatch[3] + 0.2];
    kit.add(quadsGeo([...sides(kerb[0], kerb[1], kerb[2], kerb[3], h, h + 0.16), ...ring(kerb, hatch, h + 0.16),
      ...sides(hatch[0], hatch[1], hatch[2], hatch[3], h, h + 0.16, true)]), '#a98558');
    // The ladder rises out of the hatch and stands well clear of the roof.
    const dir = kitRnd(r.id, 9) < 0.5 ? 1 : -1;
    ladder(at3(hx - dir * 0.5, h - 1.6, hz), at3(hx + dir * 0.95, h + 1.5, hz), [0, 1]);
    // A domed oven or a storage bin on some of the roofs.
    if (kitRnd(r.id, 10) < 0.22) {
      const [ox, , oz] = at3(x0 + w * 0.5, 0, south ? z0 + d * 0.28 : z1 - d * 0.28);
      kit.add(new THREE.SphereGeometry(0.75, 9, 4, 0, Math.PI * 2, 0, Math.PI / 2), '#b3875a', 'matte', kitAt(ox, h, oz));
    }
    // Ladders from the open ground, and between roofs at different levels.
    const outs: Array<[number, number, number, number]> = [
      [x0 + w * 0.5, z1, 0, 1], [x0 + w * 0.5, z0, 0, -1], [x1, z0 + d * 0.5, 1, 0], [x0, z0 + d * 0.5, -1, 0]];
    for (const [ex, ez, nx, nz] of outs) {
      const nb = roomAt(ex + nx * 1.2, ez + nz * 1.2);
      const base = nb ? (nb.yard ? 0.25 : nb.h) : 0;
      const climb = h - base;
      const wants = nb && !nb.yard ? climb > 1.1 && kitRnd(r.id, 11 + nx + 2 * nz) < 0.45
        : streetLadders < 14 && kitRnd(r.id, 21 + nx + 2 * nz) < 0.34;
      if (!wants) continue;
      if (!nb) streetLadders++;
      const run = 0.25 + climb * 0.28;
      ladder(at3(ex + nx * run, base, ez + nz * run), at3(ex - nx * 0.05, top + 0.8, ez - nz * 0.05), [Math.abs(nz), Math.abs(nx)]);
    }
  }
  flushArchetype(kit, group, 10.505);
}

/**
 * A stone circle: eleven uprights, no two alike. Each is a rough lofted stone
 * with its own outline, and stands at its own lean, spacing and depth. The
 * part below ground is worked out and then cut off at the surface (the export
 * stands a model on its lowest point), so a deeply set stone shows a different
 * part of its outline from a shallow one; packing stones ring each socket.
 */
function buildStoneCircle(group: THREE.Group): void {
  const kit = new Kit();
  // [bearing°, ring radius, full length, buried, width, thickness, lean out°, lean sideways°, outline]
  // Lengths, widths and burial are judged from the range of British circles.
  const STONES: Array<[number, number, number, number, number, number, number, number, number]> = [
    [6, 18.6, 5.9, 1.3, 2.1, 0.75, 3, -4, 0],
    [37, 19.2, 4.4, 0.8, 1.5, 1.0, -7, 5, 1],
    [63, 18.3, 5.2, 1.5, 2.6, 0.7, 2, 3, 2],
    [101, 19.0, 3.7, 0.7, 1.8, 1.2, 9, -2, 3],
    [128, 18.1, 6.3, 1.6, 1.7, 0.8, -3, -6, 4],
    [153, 19.1, 4.8, 0.9, 2.3, 0.9, 5, 2, 1],
    [207, 19.0, 5.6, 1.2, 2.4, 0.8, -2, 4, 0],
    [232, 18.4, 3.9, 1.0, 1.3, 1.1, -12, 7, 4],
    [270, 19.3, 5.0, 1.1, 2.0, 0.7, 4, -9, 2],
    [296, 18.2, 4.2, 0.6, 2.5, 1.0, 6, 1, 3],
    [334, 18.9, 5.4, 1.4, 1.6, 0.9, -5, -3, 1],
  ];
  // Half-width at the foot, a third, two thirds, near the top; then how far
  // the summit slopes (share of the width) and how far it narrows.
  const OUTLINE = [
    [0.8, 1.0, 0.95, 0.72, 0.5, 0.5], // broad slab, slanting top
    [0.75, 1.0, 0.78, 0.45, 0.2, 0.18], // tapering to a point
    [0.9, 0.96, 1.0, 0.9, 0.22, 0.75], // flat-topped, near square
    [0.7, 1.0, 1.05, 0.8, 0.4, 0.45], // squat and top-heavy
    [0.85, 0.82, 1.0, 0.6, 0.65, 0.3], // blade with a hollow side
  ];
  const TONE = ['#8f8a80', '#7f7b73', '#9a9184', '#878278', '#95897a'];
  STONES.forEach(([brg, rad, len, buried, width, thick, out, side, shape], i) => {
    const [f0, f1, f2, f3, slope, crown] = OUTLINE[shape];
    const prof = (t: number) => { // half-width share up the whole stone
      const k = [[0, f0], [0.33, f1], [0.66, f2], [0.88, f3], [1, crown]];
      const j = Math.max(1, k.findIndex(([kt]) => kt >= t));
      const u = (t - k[j - 1][0]) / (k[j][0] - k[j - 1][0]);
      return k[j - 1][1] + (k[j][1] - k[j - 1][1]) * u;
    };
    const a = (brg * Math.PI) / 180;
    const tilt = new THREE.Matrix4().makeRotationFromEuler(
      new THREE.Euler((out * Math.PI) / 180, 0, (side * Math.PI) / 180));
    const SIDES = 12, ROWS = 9;
    const rows: THREE.Vector3[][] = [];
    for (let r = 0; r <= ROWS; r++) {
      const t = buried / len + (1 - buried / len) * (r / ROWS);
      const row: THREE.Vector3[] = [];
      for (let s = 0; s < SIDES; s++) {
        const th = (s / SIDES) * Math.PI * 2;
        const c = Math.cos(th), n = Math.sin(th);
        // A rounded-box section, roughened by facet and by level.
        const box = 1 / Math.max(Math.abs(c), Math.abs(n)) * 0.55 + 0.45;
        const rough = 1 + (kitRnd(i * 40 + s, 1) - 0.5) * 0.16 + (kitRnd(i * 400 + r * 13 + s, 2) - 0.5) * 0.12;
        const x = c * box * rough * prof(t) * width * 0.5;
        const z = n * box * rough * (0.62 + 0.38 * prof(t)) * thick * 0.5;
        const y = t * len - buried - Math.max(0, t - 0.6) * slope * width * (0.5 + x / width) * (i % 2 ? 1 : 0.8);
        const p = new THREE.Vector3(x, y, z).applyMatrix4(tilt);
        if (r === 0) p.y = 0; // cut at the ground
        row.push(p);
      }
      rows.push(row);
    }
    const quads: P3[][] = [];
    const v = (p: THREE.Vector3): P3 => [p.x, Math.max(0, p.y), p.z];
    for (let r = 0; r < ROWS; r++) for (let s = 0; s < SIDES; s++) {
      const n = (s + 1) % SIDES;
      quads.push([v(rows[r][n]), v(rows[r][s]), v(rows[r + 1][s]), v(rows[r + 1][n])]);
    }
    const crownMid = rows[ROWS].reduce((m, p) => m.add(p), new THREE.Vector3()).multiplyScalar(1 / SIDES);
    crownMid.y += 0.1;
    for (let s = 0; s < SIDES; s++) quads.push([v(rows[ROWS][(s + 1) % SIDES]), v(rows[ROWS][s]), v(crownMid), v(crownMid)]);
    // Broad faces look to the middle; each stone is turned a little off true.
    const place = kitAt(Math.sin(a) * rad, 0, -Math.cos(a) * rad, Math.PI - a + (kitRnd(i, 3) - 0.5) * 0.5);
    const h = len - buried;
    kit.add(quadsGeo(quads), TONE[i % 5], 'matte', place, (t, c) =>
      (0.84 + 0.2 * Math.min(1, c.y / h)) * (0.93 + kitRnd(Math.floor(t / 2) + i * 97, 4) * 0.14));
    // The socket: a low collar of packed earth and the packing stones in it.
    const R = width * 0.5 + 0.55;
    kit.add(new THREE.CylinderGeometry(R * 0.72, R, 0.16, 14, 1), '#7d6f4e', 'matte',
      place.clone().multiply(new THREE.Matrix4().makeScale(1, 1, (thick * 0.5 + 0.6) / R)).multiply(kitAt(0, 0.08, 0)));
    const packing = 4 + Math.round(buried * 2);
    for (let k = 0; k < packing; k++) {
      const th = ((k + kitRnd(i * 9 + k, 5) * 0.7) / packing) * Math.PI * 2;
      const s = 0.22 + kitRnd(i * 9 + k, 6) * 0.22;
      kit.add(new THREE.IcosahedronGeometry(s, 0), '#857e71', 'matte',
        place.clone().multiply(kitAt(Math.cos(th) * (width * 0.5 + 0.28), 0.14 + s * 0.3, Math.sin(th) * (thick * 0.5 + 0.34), th)));
    }
  });
  flushArchetype(kit, group, 7.123);
}

/** One T-shaped pillar cut from a single slab, standing on y0. `depth` is the
 * long side of the shaft and `thick` the narrow one; it faces local +Z. */
function tPillar(kit: Kit, m: THREE.Matrix4, h: number, depth: number, thick: number, color: string, seed: number): void {
  const j = (k: number, a: number) => (kitRnd(seed, k) - 0.5) * a;
  const headH = h * 0.2, over = depth * 0.34;
  const s = new THREE.Shape();
  // Drawn in (depth, height); the head overhangs front and back, its underside sloping.
  s.moveTo(-depth * 0.46, 0);
  s.lineTo(depth * 0.46, 0);
  s.lineTo(depth * 0.5 + j(1, 0.06), h - headH - 0.12);
  s.lineTo(depth * 0.5 + over, h - headH + 0.1 + j(2, 0.08));
  s.lineTo(depth * 0.5 + over + j(3, 0.08), h - 0.1 + j(4, 0.1));
  s.lineTo(depth * 0.2, h + j(5, 0.06));
  s.lineTo(-depth * 0.5 - over + j(6, 0.08), h - 0.06 + j(7, 0.12));
  s.lineTo(-depth * 0.5 - over, h - headH + 0.06 + j(8, 0.08));
  s.lineTo(-depth * 0.5, h - headH - 0.14);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: thick - 0.1, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1 });
  g.translate(0, 0, -(thick - 0.1) / 2);
  g.rotateY(-Math.PI / 2); // depth now runs along +Z
  kit.add(g, color, 'matte', m, (t) => 0.95 + kitRnd(seed * 50 + t, 9) * 0.08);
}

/**
 * A T-pillar enclosure of the Göbekli Tepe kind (after Enclosure D, c. 9500
 * BCE), shown as an excavation: a sunken oval floor inside two dry-stone walls,
 * a stone bench running from pillar to pillar round the inner one, eleven
 * T-pillars set into it at uneven spacing and pointing inward, and a taller
 * pair in the middle (about 5.5 m, as in Enclosure D). The squared trench cut
 * and the mound round it stand up from y = 0, because a model cannot be dug
 * into the globe's ground. The oval, wall heights and spacing are judged.
 */
function buildTPillarEnclosure(group: THREE.Group): void {
  const kit = new Kit();
  const SEG = 132;
  const wob = (a: number) => 1 + 0.035 * Math.sin(2 * a + 1.1) + 0.022 * Math.sin(3 * a + 0.4) + 0.012 * Math.sin(7 * a);
  /** The oval `d` metres outside the bench's front edge. */
  const oval = (d: number) => (a: number) => (7.4 * 6.2) / Math.hypot(6.2 * Math.cos(a), 7.4 * Math.sin(a)) * wob(a) + d;
  /** The trench: a rounded, slightly uneven square. */
  const trench = (half: number, e = 7) => (a: number) =>
    half / Math.pow(Math.pow(Math.abs(Math.cos(a)), e) + Math.pow(Math.abs(Math.sin(a)), e), 1 / e) * (1 + 0.012 * Math.sin(5 * a + 1));
  type F = (a: number) => number;
  const at = (r: F, y: F, a: number): P3 => [Math.cos(a) * r(a), y(a), Math.sin(a) * r(a)];
  /** A band swept round the plan between two edges, in `rows` courses. */
  const sweep = (r0: F, y0: F, r1: F, y1: F, rows: number, color: string, seed: number, jitter: number, run = 1): void => {
    const quads: P3[][] = [];
    for (let k = 0; k < rows; k++) for (let i = 0; i < SEG; i++) {
      const a0 = (i / SEG) * Math.PI * 2, a1 = ((i + 1) / SEG) * Math.PI * 2;
      const mix = (a: number, t: number): P3 => {
        const p = at(r0, y0, a), q = at(r1, y1, a);
        return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
      };
      quads.push([mix(a1, k / rows), mix(a0, k / rows), mix(a0, (k + 1) / rows), mix(a1, (k + 1) / rows)]);
    }
    // Two triangles a quad; stones are `run` segments long, broken course by course.
    kit.add(quadsGeo(quads), color, 'matte', undefined, (t) => {
      const q = Math.floor(t / 2), row = Math.floor(q / SEG), i = q % SEG;
      return 1 + (kitRnd(row * 200 + Math.floor((i + (row % 2) * (run / 2)) / run), seed) - 0.5) * 2 * jitter;
    });
  };
  const flat = (y: number): F => () => y;
  const uneven = (y: number, amp: number, k: number): F => (a) => {
    const i = Math.round((a / (Math.PI * 2)) * SEG) % SEG;
    return y + (kitRnd(Math.floor(i / 3), k) - 0.5) * amp + 0.18 * Math.sin(3 * a + k);
  };
  const STONE_W = '#b3a181', EARTH = '#a88d62', BENCH = '#c9bb9c';
  // Floor, bench and inner wall.
  sweep(() => 0.01, flat(0.05), oval(0), flat(0.05), 5, '#cdbf9f', 11, 0.025, 6);
  sweep(oval(0), flat(0.05), oval(0), flat(0.5), 2, '#a89877', 12, 0.12, 2);
  sweep(oval(-0.1), flat(0.5), oval(-0.1), flat(0.62), 1, BENCH, 13, 0.06, 5); // slab edge, proud of its base
  sweep(oval(-0.1), flat(0.62), oval(1.05), flat(0.62), 1, BENCH, 13, 0.06, 5);
  const innerTop = uneven(2.35, 0.3, 14), outerTop = uneven(2.9, 0.4, 15);
  sweep(oval(1.05), flat(0.62), oval(1.12), innerTop, 9, STONE_W, 16, 0.16, 2);
  sweep(oval(1.12), innerTop, oval(1.95), innerTop, 1, '#c0b090', 17, 0.12, 2);
  // The passage between the walls, then the outer wall.
  sweep(oval(1.95), innerTop, oval(2.0), flat(1.5), 3, STONE_W, 18, 0.16, 2);
  sweep(oval(2.0), flat(1.5), oval(2.75), flat(1.5), 1, EARTH, 19, 0.05, 4);
  sweep(oval(2.75), flat(1.5), oval(2.8), outerTop, 5, STONE_W, 20, 0.16, 2);
  sweep(oval(2.8), outerTop, oval(3.45), outerTop, 1, '#c0b090', 21, 0.12, 2);
  sweep(oval(3.45), outerTop, oval(3.5), flat(1.7), 4, STONE_W, 22, 0.16, 2);
  // The trench floor behind it, the clean-cut section, and the mound outside.
  const crest: F = (a) => 2.55 + 0.35 * Math.sin(a + 0.8) + 0.12 * Math.sin(4 * a + 2);
  const toe: F = (a) => trench(15, 3.2)(a) * (1 + 0.02 * Math.sin(3 * a + 0.5) + 0.012 * Math.sin(8 * a));
  const between = (t: number): F => (a) => trench(12.05, 5)(a) * (1 - t) + toe(a) * t;
  sweep(oval(3.5), flat(1.7), trench(11.6, 5), flat(1.55), 2, EARTH, 23, 0.05, 4);
  sweep(trench(11.6, 5), flat(1.55), trench(11.65, 5), crest, 4, '#7f6540', 24, 0.1, 132); // layers in the section
  sweep(trench(11.65, 5), crest, between(0), crest, 1, '#a3895a', 26, 0.05, 4);
  sweep(between(0), crest, between(0.45), (a) => crest(a) * 0.5, 2, '#9c8557', 27, 0.04, 5);
  sweep(between(0.45), (a) => crest(a) * 0.5, between(1), flat(0), 3, '#9a8659', 28, 0.04, 5);

  // The ring of pillars: uneven spacing and height, long side pointing inward.
  const RING: Array<[number, number, number]> = [ // [angle°, height, depth of the shaft]
    [14, 3.9, 1.25], [43, 3.5, 1.1], [76, 4.1, 1.3], [104, 3.4, 1.05], [141, 3.8, 1.2], [170, 3.6, 1.15],
    [203, 4.0, 1.3], [229, 3.3, 1.05], [262, 3.9, 1.2], [297, 3.7, 1.25], [331, 3.5, 1.1]];
  const LIME = ['#d6cab0', '#cdbfa3', '#dcd1b9', '#c6b99e'];
  const facing = (a: number, d: number, lean: number): THREE.Matrix4 => {
    const r = oval(d)(a);
    return kitAt(Math.cos(a) * r, 0.05, Math.sin(a) * r, -Math.PI / 2 - a)
      .multiply(new THREE.Matrix4().makeRotationZ(lean));
  };
  RING.forEach(([deg, h, depth], i) => {
    const a = (deg * Math.PI) / 180;
    const m = facing(a, 0.55, (kitRnd(i, 31) - 0.5) * 0.07);
    tPillar(kit, m, h, depth, 0.42 + kitRnd(i, 32) * 0.12, LIME[i % 4], i + 1);
    // Low relief on the inward face of some: a snake winding down the shaft.
    if (i % 3 === 0) {
      for (let k = 0; k < 6; k++) {
        const x = (k % 2 ? 1 : -1) * 0.06;
        kit.add(new THREE.BoxGeometry(0.07, 0.3, 0.06), '#a8997b', 'matte',
          m.clone().multiply(kitAt(x, 1.0 + k * 0.27, depth * 0.5 + 0.03)).multiply(new THREE.Matrix4().makeRotationZ(k % 2 ? 0.45 : -0.45)));
      }
    }
  });
  // The central pair: taller, free-standing in low pedestals, broad faces to
  // each other, with the arms, hands and belt carved on them in Enclosure D.
  const H = 5.5, D = 1.75, T = 0.6;
  const RELIEF = '#b3a486';
  for (const s of [-1, 1]) {
    const m = kitAt(s * 1.75, 0.3, s * 0.18, s * 0.05);
    kit.box(1.9, 0.3, 3.1, s * 1.75, 0.2, s * 0.18, '#b9ab8c', 'matte', s * 0.05);
    tPillar(kit, m, H - 0.3, D, T, s < 0 ? '#ddd2ba' : '#d5c9ae', 40 + s);
    const strip = (x: number, y0: number, z0: number, y1: number, z1: number, w: number): void => {
      const len = Math.hypot(y1 - y0, z1 - z0);
      kit.add(new THREE.BoxGeometry(0.07, len, w), RELIEF, 'matte', m.clone()
        .multiply(kitAt(x, (y0 + y1) / 2, (z0 + z1) / 2))
        .multiply(new THREE.Matrix4().makeRotationX(Math.atan2(z1 - z0, y1 - y0))));
    };
    for (const f of [-1, 1]) {
      const x = f * (T / 2 + 0.02);
      strip(x, 3.75, 0.0, 2.35, -0.42, 0.2); // upper arm
      strip(x, 2.35, -0.42, 1.8, 0.72, 0.2); // forearm to the front
      strip(x, 1.36, -0.8, 1.36, 0.8, 0.17); // belt
      for (let k = 0; k < 4; k++) // the fingers meet on the narrow front face
        kit.add(new THREE.BoxGeometry(0.2, 0.05, 0.07), RELIEF, 'matte', m.clone().multiply(kitAt(f * 0.16, 1.62 + k * 0.09, D * 0.48 + 0.04)));
    }
    kit.add(new THREE.BoxGeometry(T, 0.17, 0.07), RELIEF, 'matte', m.clone().multiply(kitAt(0, 1.36, D * 0.47 + 0.04)));
  }
  flushArchetype(kit, group, 17.613);
}

/**
 * A five-storey timber pagoda of the Japanese kind, in the proportions of
 * Tō-ji's (about 55 m to the tip of the spire; Wikipedia), on a paved court.
 * Each roof is pitched, sags between its hips and lifts at the corners; under
 * each eave stepped bracket clusters stand over the posts and carry it out.
 * The court, storey heights and bracket sizes are judged.
 */
function buildPagoda(group: THREE.Group): void {
  const kit = new Kit();
  const RED = '#a4452f', PLASTER = '#e6dcc6', TILE = '#535a5c', TIMBER = '#7a3a28', TIP = '#e3c27a';
  // The court and the stone podium with a stair on each side.
  kit.box(30, 0.3, 30, 0, 0.15, 0, '#b9b1a0');
  kit.box(28.6, 0.12, 28.6, 0, 0.32, 0, '#cbc4b3');
  kit.box(15.4, 1.1, 15.4, 0, 0.9, 0, '#a59d8d');
  kit.box(15.9, 0.22, 15.9, 0, 1.52, 0, '#c0b8a7');
  for (let q = 0; q < 4; q++) {
    const turn = kitAt(0, 0, 0, (q * Math.PI) / 2);
    for (let s = 0; s < 4; s++) {
      kit.add(new THREE.BoxGeometry(3.2, 0.3 * (4 - s), 0.42), '#b3ab9a', 'matte', turn.clone().multiply(kitAt(0, 0.36 + 0.15 * (4 - s), 8.15 + s * 0.42)));
    }
  }
  const STOREYS = 5;
  const half = (i: number) => 4.75 - i * 0.42; // the body narrows a little each storey
  let y = 1.63;
  for (let i = 0; i < STOREYS; i++) {
    const w = half(i);
    const wallH = i === 0 ? 4.0 : 2.7;
    const eave = w + 3.7; // half the roof's width
    const wallTop = y + wallH;
    // Plaster core, corner and bay posts, tie beams, a door and two lattices a side.
    kit.box(w * 2 - 0.3, wallH + 2.6, w * 2 - 0.3, 0, y + (wallH + 2.6) / 2, 0, PLASTER);
    const bays = [-w, -w * 0.36, w * 0.36, w];
    const eaveY = wallTop + 1.75;
    for (let q = 0; q < 4; q++) {
      const turn = kitAt(0, 0, 0, (q * Math.PI) / 2);
      const put = (sx: number, sy: number, sz: number, x: number, py: number, z: number, color: string): void =>
        kit.add(new THREE.BoxGeometry(sx, sy, sz), color, 'matte', turn.clone().multiply(kitAt(x, py, z)));
      for (const b of bays.slice(0, 3)) put(0.5, wallH, 0.5, b, y + wallH / 2, w, RED);
      put(w * 2, 0.3, 0.34, 0, y + 0.2, w, RED);
      put(w * 2 + 0.7, 0.36, 0.62, 0, wallTop + 0.02, w, RED);
      put(w * 0.72 - 0.5, wallH - 0.9, 0.2, 0, y + 0.35 + (wallH - 0.9) / 2, w - 0.05, TIMBER);
      put(0.08, wallH - 0.9, 0.24, 0, y + 0.35 + (wallH - 0.9) / 2, w - 0.05, '#3c241a');
      for (const s of [-1, 1]) put(w * 0.64 - 1.1, wallH * 0.42, 0.2, s * w * 0.68, y + wallH * 0.52, w - 0.05, '#4d6a55');
      if (i > 0) { // the balcony rail of an upper storey
        const r = w + 0.95;
        put(r * 2, 0.16, r - w + 0.2, 0, y + 0.02, w + (r - w) / 2, TIMBER);
        for (const h of [0.45, 0.85]) put(r * 2 + 0.3, 0.1, 0.1, 0, y + h, r, RED);
        for (let k = 0; k <= 6; k++) put(0.13, 0.85, 0.13, -r + (k * r) / 3, y + 0.45, r, RED);
      }
      // Bracket clusters: three steps out from the wall, each a bearing block,
      // an arm toward the eave and a cross arm with its own small blocks.
      const cluster = (m: THREE.Matrix4, reach: number, cross: number): void => {
        const part = (sx: number, sy: number, sz: number, x: number, py: number, z: number, color: string): void =>
          kit.add(new THREE.BoxGeometry(sx, sy, sz), color, 'matte', m.clone().multiply(kitAt(x, py, z)));
        part(0.62, 0.34, 0.62, 0, wallTop + 0.36, 0, RED);
        for (let k = 0; k < 3; k++) {
          const out = reach * (k + 1), by = wallTop + 0.62 + k * 0.42;
          part(0.24, 0.22, out + 0.5, 0, by, out / 2 + 0.05, RED);
          part(0.26, 0.24, 0.08, 0, by, out + 0.34, TIP); // the painted arm end
          part(cross, 0.2, 0.24, 0, by + 0.2, out, RED);
          for (const s of [-1, 0, 1]) part(0.27, 0.18, 0.32, s * (cross / 2 - 0.14), by + 0.36, out, TIP);
        }
      };
      for (const b of bays.slice(1, 3)) cluster(turn.clone().multiply(kitAt(b, 0, w)), 0.62, 1.5);
      cluster(turn.clone().multiply(kitAt(w - 0.02, 0, w)), 0.62, 1.3);
      cluster(turn.clone().multiply(kitAt(-w + 0.02, 0, w)), 0.62, 1.3);
      cluster(turn.clone().multiply(kitAt(w, 0, w, Math.PI / 4)), 0.88, 0.7); // the diagonal arm under the hip
      // The purlin the outermost brackets carry.
      put((w + 1.9) * 2, 0.24, 0.26, 0, wallTop + 2.04, w + 1.86, RED);
    }
    // The boarded soffit between the wall and that purlin closes the roof space.
    kit.box((w + 1.8) * 2, 0.08, (w + 1.8) * 2, 0, wallTop + 2.2, 0, '#cdbf9f');
    // The roof: one curved sheet a side, its eave lifting to the corners.
    const last = i === STOREYS - 1;
    const topHalf = last ? 0.55 : half(i + 1) + 0.5;
    const rise = last ? 4.6 : 2.55;
    const NU = 24, NV = 6;
    const lift = (u: number, v: number) => 1.15 * Math.pow(Math.abs(u), 4) * v * v;
    const roofAt = (u: number, v: number, drop: number): P3 => {
      const hw = topHalf + (eave - topHalf) * v;
      const flare = 1 + 0.035 * Math.pow(Math.abs(u), 4) * v; // corners reach out as well as up
      return [u * hw * flare, eaveY + rise * Math.pow(Math.max(0, 1 - v), 1.35) + lift(u, v) - drop, hw * flare];
    };
    const sheet = (drop: number): P3[][] => {
      const q: P3[][] = [];
      for (let a = 0; a < NU; a++) for (let b = 0; b < NV; b++) {
        const u0 = (a / NU) * 2 - 1, u1 = ((a + 1) / NU) * 2 - 1;
        const va = b / NV, vb = (b + 1) / NV;
        q.push([roofAt(u0, vb, drop), roofAt(u1, vb, drop), roofAt(u1, va, drop), roofAt(u0, va, drop)]);
      }
      return q;
    };
    const stripe = (lo: number) => (t: number) => (Math.floor(t / 2 / NV) % 2 ? lo : 1);
    for (let q = 0; q < 4; q++) {
      const turn = kitAt(0, 0, 0, (q * Math.PI) / 2);
      kit.add(quadsGeo(sheet(0)), TILE, 'matte', turn, stripe(0.8)); // tile rows
      const under = sheet(0.34).map((f) => f.reverse());
      kit.add(quadsGeo(under), '#c4835c', 'matte', turn, stripe(0.55)); // rafters
      const fascia: P3[][] = [];
      for (let a = 0; a < NU; a++) {
        const u0 = (a / NU) * 2 - 1, u1 = ((a + 1) / NU) * 2 - 1;
        fascia.push([roofAt(u0, 1, 0.34), roofAt(u1, 1, 0.34), roofAt(u1, 1, 0), roofAt(u0, 1, 0)]);
      }
      kit.add(quadsGeo(fascia), TIMBER, 'matte', turn);
      // The hip ridge along one corner, following the curve, with its end tile.
      for (let b = 0; b < NV; b++) {
        const p = roofAt(1, b / NV, -0.08), n = roofAt(1, (b + 1) / NV, -0.08);
        const tp = new THREE.Vector3(...p).applyMatrix4(turn), tn = new THREE.Vector3(...n).applyMatrix4(turn);
        kitStrut(kit, [tp.x, tp.y, tp.z], [tn.x, tn.y, tn.z], 0.34, '#3f4547');
      }
    }
    y = last ? eaveY + rise : eaveY + rise - 0.1;
  }
  // The spire: a square dew basin, nine rings on the mast, the flame and jewel.
  kit.box(1.7, 0.8, 1.7, 0, y + 0.3, 0, '#8d6b2f', 'metal');
  kit.add(new THREE.SphereGeometry(0.75, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#a37c36', 'metal', kitAt(0, y + 0.7, 0));
  const tip = 55;
  kit.shaft(0.2, 0.1, y + 0.7, tip - 0.5, 8, 0, 0, '#a37c36', 0, 'metal');
  const ringTop = tip - 3.2, ringFoot = y + 2.1;
  for (let k = 0; k < 9; k++) {
    kit.put(new THREE.TorusGeometry(0.85 - k * 0.045, 0.12, 6, 20), '#b98d3e', 'metal', 0, ringFoot + ((ringTop - ringFoot) * k) / 8, 0, Math.PI / 2);
  }
  for (const r of [0, Math.PI / 2]) kit.put(new THREE.OctahedronGeometry(0.8, 0), '#b98d3e', 'metal', 0, tip - 2, 0, 0, r, 0, 0.9, 1.2, 0.08);
  kit.put(new THREE.SphereGeometry(0.32, 10, 8), '#d6ad55', 'metal', 0, tip - 0.32, 0);
  flushArchetype(kit, group, 7.6);
}

/**
 * Stonehenge wasn't built at once — it grew over ~1,500 years. We build it in
 * additive phases so the timeline can show what stood when:
 *   phase 1 (c. 3000 BCE) — the bank-and-ditch earthwork, Aubrey-hole ring and
 *                           the outlying Heel Stone; no megaliths yet.
 *   phase 2 (c. 2500 BCE) — the smaller bluestones raised inside the bank.
 *   phase 3 (c. 2400 BCE) — the great sarsen circle with its lintel ring, the
 *                           five-trilithon horseshoe and the central Altar Stone.
 */
function buildStonehenge(group: THREE.Group, phase = 3, frac = 1) {
  const R = 6.5;
  const N = 30;
  const tangent = (a: number): [number, number] => [-Math.sin(a), Math.cos(a)];
  // `frac` (0..1) drives the RAISING of the stones over time. The earthwork and
  // bluestones go up first; the great sarsen uprights are then raised one after
  // another; lintels are levered onto the circle and the trilithons capped last
  // of all. At frac 1 every stone stands — identical to the finished monument.
  const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

  // --- Phase 1: the encircling earthwork bank, Aubrey holes and Heel Stone. ---
  const bank = new THREE.Mesh(
    new THREE.TorusGeometry(10.5, 0.8, 10, 64),
    new THREE.MeshStandardMaterial({ color: '#7c6a4d', roughness: 1, map: getStoneTexture() }),
  );
  bank.rotation.x = -Math.PI / 2;
  bank.position.y = 0.45;
  group.add(bank);
  for (let i = 0; i < 56; i++) {
    const a = (i / 56) * Math.PI * 2;
    group.add(block(0.34, 0.16, 0.34, Math.cos(a) * 9.2, 0.08, Math.sin(a) * 9.2, '#d8d2c4'));
  }
  // Heel Stone: ~4.9 m tall, slender — proportioned to the real ring.
  const heel = block(0.95, 1.95, 0.6, 0, 0.98, 13.5, '#90887b');
  heel.rotation.z = 0.12;
  heel.rotation.x = -0.08;
  weather(heel, 0.1);
  group.add(heel);

  // --- Phase 2: the bluestone ring goes up inside the bank. ---
  if (phase >= 2) {
    // The bluestones are among the first stones raised; they are all standing by
    // ~frac 0.35, well before the great sarsens are complete.
    const blueBuilt = frac >= 1 ? 18 : Math.round(18 * clamp01((frac - 0.02) / 0.33));
    for (let i = 0; i < 18; i++) {
      if (i >= blueBuilt) continue; // not yet raised at this build-fraction
      const a = (i / 18) * Math.PI * 2 + 0.1;
      if (Math.abs(a - Math.PI / 2) < 0.35) continue; // keep the NE entrance open
      const b = block(0.32, 0.8 + Math.random() * 0.4, 0.32, Math.cos(a) * 4.7, 0.5, Math.sin(a) * 4.7, '#6e7480', -a);
      weather(b, 0.12);
      group.add(b);
    }
  }

  // --- Phase 3: the great sarsen circle, lintel ring, trilithons and altar. ---
  // Stones are proportioned to reality (~4.1 m tall, ~2.1 m wide, ~1.1 m thick
  // against a 33 m ring) so the gaps open up and you can see between them.
  if (phase >= 3) {
    // The sarsen circle uprights are raised one by one (all standing by ~0.65);
    // the ring lintels are only levered on from ~0.35, completing near frac 1 —
    // and a lintel needs BOTH its uprights already standing.
    const upBuilt = frac >= 1 ? N : Math.round(N * clamp01((frac - 0.05) / 0.6));
    const linBuilt = frac >= 1 ? N : Math.round(N * clamp01((frac - 0.35) / 0.55));
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      if (i < upBuilt) {
        const up = block(0.83, 1.6, 0.45, Math.cos(a) * R, 0.8, Math.sin(a) * R, STONE, -a);
        weather(up);
        group.add(up);
      }
      // Lintel bridging this upright to the next (continuous ring).
      const am = ((i + 0.5) / N) * Math.PI * 2;
      if (i < linBuilt && i < upBuilt && (i + 1) % N < upBuilt) {
        const lin = block(0.43, 0.3, 1.3, Math.cos(am) * R, 1.75, Math.sin(am) * R, '#948d82', -am);
        weather(lin, 0.04);
        group.add(lin);
      }
    }

    // Trilithon horseshoe — opening faces +z (the solstice axis); back tallest.
    // The five great uprights rise across ~0.2–0.7; their capping lintels are
    // the very last stones set, from ~0.72 to frac 1.
    const stations = [
      { a: (130 * Math.PI) / 180, h: 2.3 },
      { a: (200 * Math.PI) / 180, h: 2.6 },
      { a: (270 * Math.PI) / 180, h: 2.9 },
      { a: (340 * Math.PI) / 180, h: 2.6 },
      { a: (50 * Math.PI) / 180, h: 2.3 },
    ];
    const triUp = frac >= 1 ? stations.length : Math.round(stations.length * clamp01((frac - 0.2) / 0.5));
    const triCap = frac >= 1 ? stations.length : Math.round(stations.length * clamp01((frac - 0.72) / 0.28));
    stations.forEach(({ a, h }, si) => {
      const r = 3.3;
      const cx = Math.cos(a) * r;
      const cz = Math.sin(a) * r;
      const [tx, tz] = tangent(a);
      if (si < triUp) {
        for (const s of [-1, 1]) {
          const up = block(0.85, h, 0.5, cx + tx * s * 0.95, h / 2, cz + tz * s * 0.95, STONE, -a);
          weather(up, 0.05);
          group.add(up);
        }
      }
      if (si < triCap && si < triUp) {
        const lin = block(0.6, 0.35, 2.0, cx, h + 0.18, cz, '#948d82', -a);
        weather(lin, 0.03);
        group.add(lin);
      }
    });

    // Altar Stone (recumbent slab at the centre) — placed once the horseshoe rises.
    if (frac >= 0.55) group.add(block(1.6, 0.3, 0.5, 0, 0.15, 0.6, '#7d7468', 0.3));
  }
}

/** A soft radial-gradient sprite texture (flames, smoke) from colour stops. */
function makeGlowTexture(stops: string[]): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  stops.forEach((s, i) => grad.addColorStop(i / (stops.length - 1), s));
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Break a built model into a ruin: remove ~a third of its stones, topple some
 * of the rest, and scatter fallen blocks. Used by any 'ruin' life-phase (the
 * Parthenon after the 1687 explosion). */
export function ruinify(group: THREE.Group) {
  const doomed: THREE.Object3D[] = [];
  // The "collapse line" scales with the monument: everything above roughly the
  // lower quarter falls, so a tall tower keeps a recognisable stump while its
  // upper stages lie as debris (a fixed line flattened the Pharos entirely).
  const gb = new THREE.Box3().setFromObject(group);
  const highLine = Math.max(2.5, (gb.max.y - Math.min(0, gb.min.y)) * 0.28);
  group.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const high = o.position.y > highLine;
    if (o.userData.noShadow) {
      // Effects riding the structure (the Pharos fire) die with it; ground-level
      // effects (Atlantis' sea) stay. Nothing noShadow may keep floating aloft.
      if (high) doomed.push(o);
      return;
    }
    const r = Math.random();
    if (high) {
      // Centuries of quarrying and collapse, not an explosion: most of the
      // upper structure is simply GONE (carted away), and what fell lies
      // half-buried close to the walls it fell from — not flung across the site.
      if (r < 0.6) {
        doomed.push(o);
      } else {
        const ang = Math.random() * Math.PI * 2;
        const slump = 0.8 + Math.random() * 1.4; // barely clears its own wall
        o.position.x += Math.cos(ang) * slump;
        o.position.z += Math.sin(ang) * slump;
        o.rotation.z += (Math.random() - 0.5) * 0.7;
        o.rotation.x += (Math.random() - 0.5) * 0.3;
        o.position.y = 0.15 + Math.random() * 0.35; // half-sunk in the ground
      }
    } else if (r < 0.18) {
      doomed.push(o);
    } else if (r < 0.5) {
      // Standing but sagging — settled into the ground, barely off true.
      o.rotation.z += (Math.random() - 0.5) * 0.16;
      o.position.y *= 0.9;
    }
    // Every surviving stone wears its centuries: darker, rougher, sun-bleached
    // patches. Materials are cloned so shared ones on other models stay clean.
    if (!doomed.includes(o)) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const worn = mats.map((m) => {
        const c = (m as THREE.MeshStandardMaterial).clone();
        if (c.color) c.color.multiplyScalar(0.82).lerp(new THREE.Color('#8f8677'), 0.22);
        c.roughness = Math.min(1, (c.roughness ?? 0.8) + 0.15);
        return c;
      });
      o.material = Array.isArray(o.material) ? worn : worn[0];
    }
  });
  for (const o of doomed) o.parent?.remove(o);
  for (let i = 0; i < 9; i++) {
    const b = block(0.8 + Math.random(), 0.45 + Math.random() * 0.4, 0.6 + Math.random(), (Math.random() - 0.5) * 11, 0.3, (Math.random() - 0.5) * 7, '#9a9184', Math.random() * Math.PI);
    b.rotation.z = (Math.random() - 0.5) * 0.4;
    group.add(b);
  }
}

/** A pitched gable roof: two sloped slabs meeting at a ridge running along X,
 * centred over the origin, with triangular pediments closing each end. halfX =
 * half the ridge length, halfZ = half the span to the eaves, rise = ridge
 * height above the eaves, yb = eaves height. A robust replacement for the old
 * 3-sided-cylinder trick (which tapered to a point instead of a true ridge). */
function gableRoof(group: THREE.Group, yb: number, halfX: number, halfZ: number, rise: number, color: string) {
  const slopeLen = Math.hypot(halfZ, rise) + 0.15;
  const ang = Math.atan2(rise, halfZ);
  for (const s of [-1, 1] as const) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(2 * halfX, 0.28, slopeLen), stoneLike({ color, flatShading: true }));
    slab.position.set(0, yb + rise / 2, (s * halfZ) / 2);
    slab.rotation.x = s * ang;
    group.add(slab);
  }
  const ped = new THREE.Shape();
  ped.moveTo(-halfZ, 0);
  ped.lineTo(halfZ, 0);
  ped.lineTo(0, rise);
  ped.lineTo(-halfZ, 0);
  const pedGeo = new THREE.ExtrudeGeometry(ped, { depth: 0.2, bevelEnabled: false });
  for (const sx of [-1, 1] as const) {
    const pedMesh = new THREE.Mesh(pedGeo, stoneMat(color));
    pedMesh.rotation.y = Math.PI / 2;
    pedMesh.position.set(sx * halfX, yb, 0);
    group.add(pedMesh);
  }
}

/** The Great Sphinx of Giza — a recumbent lion with a royal human head in the
 * nemes headdress, facing +Z (the fit turns it east, as the real one faces).
 * Returned as a group so both the standalone model and the Giza plateau scene
 * can place and scale it. */
function sphinxGroup(): THREE.Group {
  const g = new THREE.Group();
  const s = SANDSTONE;
  const nemes = '#c7ad6e';
  g.add(block(6.6, 1.0, 13.5, 0, 0.5, -0.5, '#bfa877')); // bedrock plinth it's carved from
  g.add(block(4.0, 3.0, 8.6, 0, 2.4, -1.8, s)); // long crouching body
  g.add(block(4.7, 3.5, 3.6, 0, 2.7, -5.3, s)); // bulky hindquarters
  for (const sx of [-1, 1] as const) g.add(block(1.2, 1.2, 6.2, sx * 1.2, 1.5, 3.6, s)); // forepaws
  g.add(block(3.2, 0.8, 6.2, 0, 1.2, 3.6, s)); // chest slab between the paws
  g.add(block(3.4, 3.8, 2.0, 0, 3.4, 1.3, s)); // breast rising to the neck
  g.add(block(2.0, 2.1, 1.9, 0, 5.5, 1.5, s)); // face
  g.add(block(3.1, 2.3, 2.5, 0, 6.1, 0.8, nemes)); // nemes headdress mass
  for (const sx of [-1, 1] as const) g.add(block(0.7, 2.7, 1.5, sx * 1.55, 4.8, 1.5, nemes)); // headdress lappets
  g.add(block(2.3, 0.5, 2.3, 0, 7.3, 0.9, nemes)); // crown of the nemes
  g.add(block(0.5, 0.7, 0.5, 0, 6.5, 2.5, '#b89a54')); // uraeus (brow cobra)
  return g;
}

/**
 * One precast "sail" shell of the Sydney Opera House — a BILLOWING, near-vertical
 * spherical-section sail, exactly as Utzon cut every shell from the surface of
 * ONE sphere. We take a triangular PETAL off a unit sphere: a fine point at the
 * APEX (top), the two curved side edges sweeping down and OUT as ridges to a
 * wide, tall open MOUTH at the base. The surface between billows convex — a
 * full-bellied wind-filled sail — because it is literally a slice of a sphere.
 * The whole petal leans forward so the mouth opens tall toward the harbour
 * (local −Z) while the tiled belly faces the land (+Z). We then scale the petal
 * to the target `width`/`height`/`depth`, so a cluster can step big → small.
 * Ridge caps run up both soaring side edges; rib bands cross the belly; `glass`
 * hangs the amber curtain wall in the mouth.
 */
function operaShell(
  width: number,
  height: number,
  depth: number,
  tile: THREE.Material,
  glass = false,
): THREE.Group {
  const g = new THREE.Group();
  const betaMax = 1.2; // base half-angle down from the apex → a tall, slender petal
  const thetaMax = 1.02; // azimuth half-width across the sphere → the mouth's spread
  const lean = 0.34; // the whole sail leans forward, so it soars rather than sits
  const nU = 28; // apex → base
  const nV = 26; // rim to rim across
  // Raw point on the unit-sphere petal, apex at +Y, belly bulging toward +Z.
  const raw = (u: number, v: number): [number, number, number] => {
    const beta = u * betaMax;
    const theta = v * thetaMax;
    const sb = Math.sin(beta);
    const x = sb * Math.sin(theta);
    const y = Math.cos(beta);
    const z = sb * Math.cos(theta);
    const cl = Math.cos(lean);
    const sl = Math.sin(lean);
    return [x, y * cl - z * sl, y * sl + z * cl];
  };
  // Fit the raw petal's bounding box, then non-uniformly scale to the target
  // envelope and lift so the sail springs from y=0.
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, minZ = 1e9, maxZ = -1e9;
  for (let i = 0; i <= nU; i++) {
    for (let j = 0; j <= nV; j++) {
      const [x, y, z] = raw(i / nU, -1 + (2 * j) / nV);
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
    }
  }
  const sx = width / (maxX - minX);
  const sy = height / (maxY - minY);
  const sz = depth / (maxZ - minZ);
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;
  const P = (u: number, v: number): THREE.Vector3 => {
    const [x, y, z] = raw(u, v);
    return new THREE.Vector3((x - cx) * sx, (y - minY) * sy, (z - cz) * sz);
  };
  const rowLen = nV + 1;
  const pos: number[] = [];
  for (let i = 0; i <= nU; i++) {
    for (let j = 0; j <= nV; j++) pos.push(...P(i / nU, -1 + (2 * j) / nV).toArray());
  }
  const idx: number[] = [];
  for (let i = 0; i < nU; i++) {
    for (let j = 0; j < nV; j++) {
      const p0 = i * rowLen + j;
      idx.push(p0, p0 + rowLen, p0 + 1, p0 + 1, p0 + rowLen, p0 + rowLen + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, tile));

  // Ridge caps — a brighter tube up EACH soaring side edge, meeting at the apex.
  // The thin ridge/rib tubes are decorative trim on the surface. Flag them
  // noShadow so (a) they never inflate the fit box the shell surface already
  // defines, and (b) when the generic ruin removes the shell above the collapse
  // line these hair-thin curves go with it instead of floating as stray wires.
  const capMat = new THREE.MeshStandardMaterial({ color: '#fbfaf6', roughness: 0.28, metalness: 0.04 });
  for (const edge of [-1, 1]) {
    const rp: THREE.Vector3[] = [];
    for (let i = 0; i <= nU; i++) rp.push(P(i / nU, edge));
    const cap = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rp), 24, 0.16, 6, false), capMat);
    cap.userData.noShadow = true;
    g.add(cap);
  }
  // Rib bands across the belly at a few stations — the segmented precast look.
  const ribMat = new THREE.MeshStandardMaterial({ color: '#dcdcd6', roughness: 0.45, metalness: 0.03 });
  for (const u of [0.34, 0.56, 0.78, 0.96]) {
    const arc: THREE.Vector3[] = [];
    for (let j = 0; j <= nV; j++) arc.push(P(u, -1 + (2 * j) / nV));
    const rib = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arc), 22, 0.1, 5, false), ribMat);
    rib.userData.noShadow = true;
    g.add(rib);
  }
  // The amber glass curtain wall hung in the mouth, under the biggest shells.
  if (glass) {
    const shp = new THREE.Shape();
    let mz = 0, mn = 0;
    for (let j = 0; j <= nV; j++) {
      const p = P(1, -1 + (2 * j) / nV);
      mz += p.z; mn++;
      if (j === 0) shp.moveTo(p.x, p.y);
      else shp.lineTo(p.x, p.y);
    }
    shp.lineTo(P(1, 1).x, 0);
    shp.lineTo(P(1, -1).x, 0);
    shp.closePath();
    const gg = new THREE.ShapeGeometry(shp);
    const glassMat = new THREE.MeshStandardMaterial({
      color: '#c9a86a', roughness: 0.2, metalness: 0.15, transparent: true, opacity: 0.55, side: THREE.DoubleSide,
    });
    const gm = new THREE.Mesh(gg, glassMat);
    gm.position.z = mz / mn;
    gm.userData.noShadow = true; // glazing: no shadow, and no floating panes in the ruin
    g.add(gm);
  }
  return g;
}

/** Machu Picchu — the Inca citadel on its saddle, built from SURVEY, not memory.
 *
 * Everything is placed in true site metres around the placement pin (x east,
 * z SOUTH — the scene's map frame, north = −Z) and scaled to model units at
 * the end, so the fit's facing is 0 and the globe stands it where it stood:
 *  - the ground is the real ridge (DEM, lib/machuPicchuSurvey.ts) cut into
 *    2.5 m terraces along its own contours — the agricultural sector, the
 *    flank terraces and the stepped main plaza all fall out of one pass, and
 *    the forested flanks fall away beyond the worked edge;
 *  - every house is an OpenStreetMap footprint: stone walls, the steep Inca
 *    gable ends, one doorway facing downhill, ichu thatch when intact;
 *  - the named pieces are built by hand on their OSM points: the curved
 *    Torreón (Temple of the Sun) on its rock over the Royal Tomb, the
 *    Principal Temple and the Temple of the Three Windows on the Sacred
 *    Plaza, the Intihuatana on its terraced hill, the Condor's court, the
 *    Sacred Rock at the Huayna Picchu end, the city gate, and the
 *    guardhouse up by the Funerary Rock.
 * Front (+Z) is the south — the city gate and the classic guardhouse view
 * north along the ridge to Huayna Picchu.
 *
 * RUIN (today, and from the abandonment on): the thatch is gone, the gables
 * mostly stand, a few wall heads have dropped — the citadel is famous for how
 * little fell. The guardhouse and the terrace storehouses keep their roofs:
 * they were re-thatched and stand roofed today. */
function buildMachuPicchu(group: THREE.Group, ruined: boolean): void {
  const U = 0.2; // metres → model units (the fit then sizes it true on the globe)
  const BASE = 2385; // m a.s.l. where the forested flanks meet the ground plane
  const STEP = 2.5; // terrace riser (m)
  const G = 5; // terrain grid (m)
  const COLLAR = 45; // forested fall beyond the worked edge (m)
  const rnd = (i: number, k = 0) => {
    const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const smooth = (a: number, b: number, v: number) => {
    const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };

  // --- Polygon tests over the survey outlines.
  const inPoly = (poly: ReadonlyArray<readonly [number, number]>, x: number, z: number) => {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, zi] = poly[i];
      const [xj, zj] = poly[j];
      if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
    }
    return inside;
  };
  const edgeDist = (poly: ReadonlyArray<readonly [number, number]>, x: number, z: number) => {
    let best = Infinity;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [ax, az] = poly[j];
      const [bx, bz] = poly[i];
      const dx = bx - ax;
      const dz = bz - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz));
    }
    return best;
  };
  /** Signed distance to the worked site: negative inside. */
  const sdSite = (x: number, z: number) => (inPoly(MP_SITE, x, z) ? -1 : 1) * edgeDist(MP_SITE, x, z);

  const D = MP_DEM;
  const dem = (x: number, z: number) => {
    const fx = Math.min(D.cols - 1.001, Math.max(0, (x - D.x0) / D.step));
    const fz = Math.min(D.rows - 1.001, Math.max(0, (z - D.z0) / D.step));
    const i = Math.floor(fx);
    const k = Math.floor(fz);
    const a = fx - i;
    const b = fz - k;
    const g = (r: number, c: number) => D.h[r * D.cols + c];
    return D.base + (g(k, i) * (1 - a) + g(k, i + 1) * a) * (1 - b) + (g(k + 1, i) * (1 - a) + g(k + 1, i + 1) * a) * b;
  };
  const [ix, iz] = MP_POINTS.intihuatana;
  const INTI_TOP = 2451; // the Intihuatana's summit platform, ~15 m over the plaza
  /** Ground height (m a.s.l.) BEFORE terracing. */
  const surf = (x: number, z: number): number => {
    const d = sdSite(x, z);
    let h = dem(x, z);
    if (d > 0) return h + (BASE - h) * smooth(0, COLLAR, d);
    // The main plaza is the sunken lawn between the sectors: a few metres
    // under the ridge line the 30 m DEM smooths across it, so it terraces into
    // its levels. Relative, not absolute, so on the globe the real terrain
    // (which follows the same smoothed ridge) never swallows it. Blended in
    // over its edge so the drop from the sectors terraces cleanly.
    if (inPoly(MP_PLAZA, x, z)) h -= 3.5 * smooth(0, 7, edgeDist(MP_PLAZA, x, z));
    // The Intihuatana hill: a steep cone the terracing turns into its famous
    // stepped flanks, flat-topped for the stone.
    h = Math.max(h, Math.min(INTI_TOP + 0.3, INTI_TOP + 3.3 - 0.7 * Math.hypot(x - ix, z - iz)));
    return h;
  };
  /** Terraced ground height (m above BASE) — where a building's pad must sit. */
  const terr = (x: number, z: number) => Math.floor(Math.max(0, surf(x, z) - BASE) / STEP) * STEP;

  // ================= TERRAIN: contour terracing of the DEM =================
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const [x, z] of MP_SITE) {
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
  }
  minX -= COLLAR; maxX += COLLAR; minZ -= COLLAR; maxZ += COLLAR;
  const nx = Math.ceil((maxX - minX) / G);
  const nz = Math.ceil((maxZ - minZ) / G);
  const vh: number[] = [];
  const vd: number[] = [];
  for (let k = 0; k <= nz; k++) {
    for (let i = 0; i <= nx; i++) {
      const x = minX + i * G;
      const z = minZ + k * G;
      const d = sdSite(x, z);
      vd.push(d);
      // (+0.013 m: the DEM's half-metre values land exactly ON terrace levels,
      // which makes zero-width risers whose normals cancel — break the tie.)
      vh.push(d >= COLLAR ? 0.013 : Math.max(0, surf(x, z) - BASE) + 0.013);
    }
  }
  const treadPos: number[] = [];
  const treadCol: number[] = [];
  const treadIdx: number[] = [];
  const treadMap = new Map<string, number>();
  const wallPos: number[] = [];
  const wallCol: number[] = [];
  const wallNrm: number[] = [];
  const wallUv: number[] = [];
  const wallIdx: number[] = [];
  const wallMap = new Map<string, number>();
  const wallLast: number[] = []; // each vertex's latest facing, if its sum cancels
  const treadVert = (x: number, y: number, z: number, c: THREE.Color, tag: number) => {
    const key = `${x.toFixed(2)},${z.toFixed(2)},${y},${tag}`;
    let n = treadMap.get(key);
    if (n == null) {
      n = treadPos.length / 3;
      treadPos.push(x, y, z);
      treadCol.push(c.r, c.g, c.b);
      treadMap.set(key, n);
    }
    return n;
  };
  const wallVert = (x: number, y: number, z: number, nxv: number, nzv: number, c: THREE.Color) => {
    const key = `${x.toFixed(2)},${z.toFixed(2)},${y}`;
    let n = wallMap.get(key);
    if (n == null) {
      n = wallPos.length / 3;
      wallPos.push(x, y, z);
      wallNrm.push(0, 0, 0);
      wallCol.push(c.r, c.g, c.b);
      // Planar-ish UVs: the stone map wraps along whichever horizontal axis the
      // wall runs, so the masonry never smears to a streak.
      wallUv.push((Math.abs(nxv) > Math.abs(nzv) ? z : x) * 0.3, y * 0.3);
      wallMap.set(key, n);
    }
    wallNrm[n * 3] += nxv;
    wallNrm[n * 3 + 2] += nzv;
    wallLast[n * 2] = nxv;
    wallLast[n * 2 + 1] = nzv;
    return n;
  };
  type TV = [number, number, number]; // x, z, h (m above BASE)
  const clip = (poly: TV[], level: number, keepAbove: boolean): TV[] => {
    const out: TV[] = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      const ia = keepAbove ? a[2] >= level : a[2] < level;
      const ib = keepAbove ? b[2] >= level : b[2] < level;
      if (ia) out.push(a);
      if (ia !== ib) {
        const t = (level - a[2]) / (b[2] - a[2]);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, level]);
      }
    }
    return out;
  };
  const GRASS_A = new THREE.Color('#6f8d3e');
  const GRASS_B = new THREE.Color('#7b9a47');
  const LAWN = new THREE.Color('#86ad4c');
  const FOREST_A = new THREE.Color('#2f4626');
  const WALL_IN = new THREE.Color('#a39c8e');
  const WALL_OUT = new THREE.Color('#32472a'); // overgrown — reads as forest, not masonry
  const tri = (A: TV, B: TV, C: TV) => {
    const lo = Math.min(A[2], B[2], C[2]);
    const hi = Math.max(A[2], B[2], C[2]);
    const k0 = Math.floor(lo / STEP);
    const k1 = Math.floor(hi / STEP);
    const cx = (A[0] + B[0] + C[0]) / 3;
    const cz = (A[1] + B[1] + C[1]) / 3;
    const worked = sdSite(cx, cz) <= 0;
    const lawn = worked && inPoly(MP_PLAZA, cx, cz);
    // Downhill direction in this triangle (−∇h) — the way every riser faces.
    const e1x = B[0] - A[0], e1z = B[1] - A[1], e1h = B[2] - A[2];
    const e2x = C[0] - A[0], e2z = C[1] - A[1], e2h = C[2] - A[2];
    const det = e1x * e2z - e2x * e1z;
    const gx = (e1h * e2z - e2h * e1z) / det;
    const gz = (e1x * e2h - e2x * e1h) / det;
    const gl = Math.hypot(gx, gz) || 1;
    for (let k = k0; k <= k1; k++) {
      let band: TV[] = [A, B, C];
      if (k > k0) band = clip(band, k * STEP, true);
      if (k < k1) band = clip(band, (k + 1) * STEP, false);
      if (band.length < 3) continue;
      const y = k * STEP;
      const c = lawn ? LAWN : worked ? (k % 2 ? GRASS_A : GRASS_B) : FOREST_A;
      const tag = lawn ? 2 : worked ? 1 : 0;
      const ids = band.map((v) => treadVert(v[0], y, v[1], c, tag));
      for (let t = 1; t < ids.length - 1; t++) treadIdx.push(ids[0], ids[t + 1], ids[t]);
      if (k > k0) {
        // The riser between band k−1 and band k runs along the isoline h = k·STEP.
        const L = k * STEP;
        const pts: Array<[number, number]> = [];
        for (const [P, Q] of [[A, B], [B, C], [C, A]] as const) {
          if (P[2] < L !== Q[2] < L) {
            const t = (L - P[2]) / (Q[2] - P[2]);
            pts.push([P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]);
          }
        }
        if (pts.length === 2) {
          const wc = worked ? WALL_IN : WALL_OUT;
          const [p, q] = pts;
          const nxv = -gx / gl;
          const nzv = -gz / gl;
          const a0 = wallVert(p[0], L - STEP, p[1], nxv, nzv, wc);
          const b0 = wallVert(q[0], L - STEP, q[1], nxv, nzv, wc);
          const a1 = wallVert(p[0], L, p[1], nxv, nzv, wc);
          const b1 = wallVert(q[0], L, q[1], nxv, nzv, wc);
          // Wind so the face looks downhill.
          const fx = (q[1] - p[1]) * 1; // (q−p) × up, x-component
          const fz = -(q[0] - p[0]);
          if (fx * nxv + fz * nzv > 0) wallIdx.push(a0, a1, b1, a0, b1, b0);
          else wallIdx.push(a0, b1, a1, a0, b0, b1);
        }
      }
    }
  };
  for (let k = 0; k < nz; k++) {
    for (let i = 0; i < nx; i++) {
      const id = (ii: number, kk: number) => kk * (nx + 1) + ii;
      const corners = [id(i, k), id(i + 1, k), id(i + 1, k + 1), id(i, k + 1)];
      if (corners.every((c) => vd[c] >= COLLAR)) continue;
      const V = corners.map((c, n): TV => [minX + (i + (n === 1 || n === 2 ? 1 : 0)) * G, minZ + (k + (n >= 2 ? 1 : 0)) * G, vh[c]]);
      if ((i + k) % 2) {
        tri(V[0], V[1], V[2]);
        tri(V[0], V[2], V[3]);
      } else {
        tri(V[0], V[1], V[3]);
        tri(V[1], V[2], V[3]);
      }
    }
  }
  {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(treadPos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(treadPos.length / 3).fill(0).flatMap(() => [0, 1, 0]), 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(treadCol, 3));
    g.setIndex(treadIdx);
    g.scale(U, U, U);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
    m.name = 'mp-terraces';
    group.add(m);
  }
  {
    for (let n = 0; n < wallNrm.length; n += 3) {
      const l = Math.hypot(wallNrm[n], wallNrm[n + 2]);
      if (l < 1e-3) {
        wallNrm[n] = wallLast[(n / 3) * 2];
        wallNrm[n + 2] = wallLast[(n / 3) * 2 + 1];
      } else {
        wallNrm[n] /= l;
        wallNrm[n + 2] /= l;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(wallPos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(wallNrm, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(wallCol, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(wallUv, 2));
    g.setIndex(wallIdx);
    g.scale(U, U, U);
    // Plain lit stone: the procedural stone canvas turns this pale granite
    // brown-black at terrace scale.
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
    m.name = 'mp-terrace-walls';
    group.add(m);
  }

  // ================= MASONRY: merged per material =================
  const parts: Record<'wall' | 'fine' | 'plat' | 'thatch' | 'rock' | 'dark', THREE.BufferGeometry[]> = {
    wall: [], fine: [], plat: [], thatch: [], rock: [], dark: [],
  };
  type Part = keyof typeof parts;
  const eul = new THREE.Euler();
  const quat = new THREE.Quaternion();
  const mtx = new THREE.Matrix4();
  const ONE = new THREE.Vector3(1, 1, 1);
  const put = (key: Part, geo: THREE.BufferGeometry, x: number, y: number, z: number, ry = 0, rx = 0) => {
    eul.set(rx, ry, 0, 'YXZ');
    quat.setFromEuler(eul);
    mtx.compose(new THREE.Vector3(x, y, z), quat, ONE);
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.applyMatrix4(mtx);
    parts[key].push(g);
  };
  const box = (key: Part, w: number, h: number, d: number, x: number, y: number, z: number, ry = 0, rx = 0) =>
    put(key, new THREE.BoxGeometry(w, h, d), x, y, z, ry, rx);
  /** A rectangle's local frame: lx along its long axis, lz across it. */
  const frame = (cx: number, cz: number, deg: number) => {
    const a = (deg * Math.PI) / 180;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    return {
      ry: -a,
      at: (lx: number, lz: number): [number, number] => [cx + lx * ca - lz * sa, cz + lx * sa + lz * ca],
    };
  };
  const gableGeo = (W: number, R: number, t: number) => {
    const s = new THREE.Shape();
    s.moveTo(-W / 2, 0);
    s.lineTo(W / 2, 0);
    s.lineTo(0, R);
    s.lineTo(-W / 2, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false });
    g.translate(0, 0, -t / 2);
    return g;
  };

  interface HouseOpts {
    key?: Part; // masonry grade
    E?: number; // eave height (m)
    open?: [number, number]; // leave the long side facing this point open (wayrona / temple)
    windows?: number; // trapezoid-ish windows in the back wall (Three Windows)
    roofAlways?: boolean; // re-thatched and roofed today
    seed: number;
  }
  /** One Inca building on its levelled pad. Returns the floor level (m). */
  const house = (cx: number, cz: number, L: number, W: number, deg: number, o: HouseOpts): number => {
    const key = o.key ?? 'wall';
    const t = Math.min(0.8, W * 0.14);
    const E = o.E ?? 3.1;
    const R = W * 0.85; // the steep Inca gable (~60° pitch)
    const f = frame(cx, cz, deg);
    // Pad: level with the highest ground under the footprint, walled down to the lowest.
    let hi = -Infinity;
    let lo = Infinity;
    for (const [lx, lz] of [[0, 0], [-L / 2, -W / 2], [L / 2, -W / 2], [L / 2, W / 2], [-L / 2, W / 2]]) {
      const [x, z] = f.at(lx, lz);
      const h = terr(x, z);
      hi = Math.max(hi, h);
      lo = Math.min(lo, h);
    }
    const y0 = hi + 0.25;
    const padH = y0 - lo + 1.2;
    {
      const [x, z] = f.at(0, 0);
      box('plat', L + 1.4, padH, W + 1.4, x, y0 - padH / 2, z, f.ry);
    }
    // Which long side is the "front": toward the open-side target, else downhill.
    let front = 1;
    if (o.open) {
      const [px, pz] = f.at(0, 1);
      const [mx, mz] = f.at(0, -1);
      front = Math.hypot(px - o.open[0], pz - o.open[1]) < Math.hypot(mx - o.open[0], mz - o.open[1]) ? 1 : -1;
    } else {
      const [px, pz] = f.at(0, W / 2 + 5);
      const [mx, mz] = f.at(0, -W / 2 - 5);
      front = surf(px, pz) <= surf(mx, mz) ? 1 : -1;
    }
    const drop = ruined && !o.roofAlways && rnd(o.seed, 1) < 0.28 ? 0.4 + rnd(o.seed, 2) * 0.9 : 0;
    const Eh = E - drop;
    const wallAt = (lx: number, lz: number, w: number, h: number, d: number, y: number, ry = 0) => {
      const [x, z] = f.at(lx, lz);
      box(key, w, h, d, x, y0 + y, z, f.ry + ry);
    };
    // Long walls: the back always, the front with its doorway unless open.
    const backZ = -front * (W / 2 - t / 2);
    const frontZ = front * (W / 2 - t / 2);
    if (o.windows) {
      // Back wall pierced by n windows between the sill and the lintel course.
      const n = o.windows;
      const sill = 1.3;
      const top = 2.9;
      const ww = 1.05;
      wallAt(0, backZ, L, sill, t, sill / 2);
      wallAt(0, backZ, L, Eh - top, t, top + (Eh - top) / 2);
      const pier = (L - n * ww) / (n + 1);
      for (let i = 0; i <= n; i++) {
        const lx = -L / 2 + pier / 2 + i * (pier + ww);
        wallAt(lx, backZ, pier, top - sill, t, sill + (top - sill) / 2);
      }
    } else {
      wallAt(0, backZ, L, Eh, t, Eh / 2);
    }
    if (!o.open) {
      const dw = Math.min(1.1, L * 0.2);
      const dh = Math.min(2.0, Eh - 0.5);
      const seg = (L - dw) / 2;
      wallAt(-(dw / 2 + seg / 2), frontZ, seg, Eh, t, Eh / 2);
      wallAt(dw / 2 + seg / 2, frontZ, seg, Eh, t, Eh / 2);
      wallAt(0, frontZ, dw, Eh - dh, t, dh + (Eh - dh) / 2);
    } else if (o.windows) {
      // The Three Windows' open side is carried on a single monolithic post.
      const [x, z] = f.at(0, frontZ);
      box(key, 0.7, E, 0.7, x, y0 + E / 2, z, f.ry);
    }
    // Gable end walls (short sides) rising into the steep triangle.
    // The temples' fine-ashlar side walls stand square today; only their lost
    // roofs had gables.
    const gable = !ruined || o.roofAlways || (key !== 'fine' && rnd(o.seed, 3) > 0.2);
    for (const s of [-1, 1] as const) {
      const lx = s * (L / 2 - t / 2);
      wallAt(lx, 0, t, Eh, W - 2 * t, Eh / 2);
      if (gable && drop === 0) {
        const [x, z] = f.at(lx, 0);
        put(key, gableGeo(W, R, t), x, y0 + E, z, f.ry + Math.PI / 2);
      }
    }
    // Ichu thatch — steep, thick, overhanging.
    if (!ruined || o.roofAlways) {
      const ov = 0.6;
      const ang = Math.atan2(R, W / 2);
      const slope = Math.hypot(W / 2, R) + ov;
      for (const s of [-1, 1] as const) {
        const [x, z] = f.at(0, (s * (W / 2 - ov * Math.cos(ang))) / 2);
        box('thatch', L + 2 * ov, 0.45, slope, x, y0 + E + R / 2 + 0.2 - (ov * Math.sin(ang)) / 2, z, f.ry, s * ang);
      }
    }
    return y0;
  };

  // --- Which survey rectangles the hand-built pieces replace or dress.
  const near = (r: readonly [number, number, ...unknown[]], x: number, z: number) => Math.hypot(r[0] - x, r[1] - z) < 1.5;
  const [spx, spz] = MP_POINTS.sacredPlaza;
  MP_BUILDINGS.forEach((r, i) => {
    const [x, z, L, W, deg] = r;
    if (near(r, 26.4, 122.1)) return torreon(x, z, L, W, deg);
    if (near(r, 53.8, 64.9)) return condor(x, z, L, W, deg);
    if (near(r, -41.1, 65.6)) {
      // The Principal Temple: three walls of giant polished blocks, open to
      // the Sacred Plaza, the great altar stone against its back wall.
      const y0 = house(x, z, L, W, deg, { key: 'fine', E: 4.4, open: [spx, spz], seed: i });
      const f = frame(x, z, deg);
      const [px, pz] = f.at(0, 1);
      const [mx, mz] = f.at(0, -1);
      const back = Math.hypot(px - spx, pz - spz) > Math.hypot(mx - spx, mz - spz) ? 1 : -1;
      const [ax, az] = f.at(0, back * (W / 2 - 1.6));
      box('fine', L * 0.55, 1.2, 1.2, ax, y0 + 0.6, az, f.ry);
      return;
    }
    if (near(r, -27.6, 67.6)) {
      house(x, z, L, W, deg, { key: 'fine', E: 4.2, open: [spx, spz], windows: 3, seed: i });
      return;
    }
    if (near(r, 81.4, 255)) {
      // The guardhouse — three-walled, open toward the citadel, roofed today.
      house(x, z, L, W, deg, { open: [0, 0], roofAlways: true, seed: i });
      return;
    }
    // The storehouses at the head of the agricultural terraces — re-thatched.
    const store = x > 135 && z > 185;
    house(x, z, L, W, deg, { roofAlways: store, seed: i });
  });

  // --- The Torreón: a D-shaped tower of the finest ashlar, its curved wall
  // (the solstice windows) to the east, built on a granite outcrop with the
  // Royal Tomb's dark cave under it.
  function torreon(cx: number, cz: number, L: number, W: number, deg: number) {
    const f = frame(cx, cz, deg);
    const g0 = Math.min(terr(cx, cz), terr(...f.at(-L / 2, 0)), terr(...f.at(L / 2, 0)));
    const rockH = 4.2;
    // The outcrop: two rough blocks, the tomb's black mouth on the west face.
    box('rock', L * 0.9, rockH + 1.5, W * 0.95, cx, g0 + (rockH + 1.5) / 2 - 1.5, cz, f.ry + 0.12);
    {
      const [x, z] = f.at(L * 0.18, -W * 0.3);
      box('rock', L * 0.55, rockH - 0.8, W * 0.6, x, g0 + (rockH - 0.8) / 2, z, f.ry - 0.3);
    }
    // Which lz side faces east (+x)? The curve goes there.
    const east = f.at(0, 1)[0] > f.at(0, -1)[0] ? 1 : -1;
    {
      const [x, z] = f.at(0, -east * (W * 0.48));
      box('dark', 2.2, 1.6, 0.5, x, g0 + 0.8, z, f.ry);
    }
    const y0 = g0 + rockH;
    const R = W * 0.62;
    const H = 4.6;
    const t = 0.9;
    const n = 16;
    // The straight west wall runs along the rectangle's long axis.
    {
      const [x, z] = f.at(0, -east * 0.2);
      box('fine', 2 * R + t, ruined ? H - 0.4 : H, t, x, y0 + (ruined ? H - 0.4 : H) / 2, z, f.ry);
    }
    // Curved wall: n chord segments around the half-circle, two of them the
    // trapezoid windows (a sill course and a lintel course only).
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI;
      const a1 = ((i + 1) / n) * Math.PI;
      const am = (a0 + a1) / 2;
      const segL = 2 * R * Math.sin((a1 - a0) / 2) + 0.12;
      const lx = R * Math.cos(am);
      const lz = east * (R * Math.sin(am) - 0.2);
      const [x, z] = f.at(lx, lz);
      // Orient each segment tangent to the arc.
      const segRy = f.ry - Math.atan2(east * Math.cos(am), -Math.sin(am));
      const hh = ruined ? H - 0.3 * rnd(i, 7) : H;
      if (i === 5 || i === 10) {
        box('fine', segL, 1.3, t, x, y0 + 0.65, z, segRy);
        box('fine', segL, hh - 2.6, t, x, y0 + 2.6 + (hh - 2.6) / 2, z, segRy);
      } else {
        box('fine', segL, hh, t, x, y0 + hh / 2, z, segRy);
      }
    }
    if (!ruined) {
      // A conical ichu roof over the drum.
      const cone = new THREE.ConeGeometry(R + 0.9, R * 1.5, 18, 1, true);
      const [x, z] = f.at(0, east * R * 0.3);
      put('thatch', cone, x, y0 + H + (R * 1.5) / 2, z);
    }
  }

  // --- The Temple of the Condor: a walled court, the two dark outcrops read
  // as the bird's spread wings, the carved head-and-collar stone on the floor.
  function condor(cx: number, cz: number, L: number, W: number, deg: number) {
    const f = frame(cx, cz, deg);
    const y0 = terr(cx, cz) + 0.2;
    const t = 0.9;
    const E = ruined ? 3.0 : 3.4;
    for (const s of [-1, 1] as const) {
      const [x, z] = f.at(0, s * (W / 2 - t / 2));
      box('wall', L, E, t, x, y0 + E / 2, z, f.ry);
      const [x2, z2] = f.at(s * (L / 2 - t / 2), 0);
      box('wall', t, E, W - 2 * t, x2, y0 + E / 2, z2, f.ry);
    }
    box('plat', L + 1.4, 2.5, W + 1.4, cx, y0 - 1.25, cz, f.ry);
    for (const s of [-1, 1] as const) {
      const [x, z] = f.at(s * L * 0.2, -W * 0.18);
      box('rock', L * 0.3, 4.5, W * 0.35, x, y0 + 2.0, z, f.ry + s * 0.35);
    }
    const [hx, hz] = f.at(0, W * 0.2);
    const head = new THREE.CylinderGeometry(1.6, 1.8, 0.45, 3);
    put('fine', head, hx, y0 + 0.22, hz, f.ry);
  }

  // --- The Intihuatana on its terraced summit.
  {
    const y0 = terr(ix, iz);
    box('rock', 3.6, 1.0, 2.6, ix, y0 + 0.5, iz, 0.4);
    box('fine', 1.8, 0.9, 1.3, ix + 0.2, y0 + 1.45, iz, 0.4);
    box('fine', 0.45, 1.8, 0.55, ix + 0.3, y0 + 2.8, iz, 0.4);
  }
  // --- The Sacred Rock at the north end, its outline echoing the peaks behind,
  // turned to face down the plaza.
  {
    const [rx, rz] = MP_POINTS.sacredRock;
    const s = new THREE.Shape();
    const prof: Array<[number, number]> = [[-3.8, 0], [3.8, 0], [3.6, 1.4], [2.2, 2.4], [1.1, 3.1], [-0.4, 2.7], [-1.6, 3.3], [-3.0, 2.2], [-3.8, 1.1]];
    s.moveTo(...prof[0]);
    for (const p of prof.slice(1)) s.lineTo(...p);
    const g = new THREE.ExtrudeGeometry(s, { depth: 1.0, bevelEnabled: false });
    g.translate(0, 0, -0.5);
    const y0 = terr(rx, rz);
    box('plat', 9.5, 1.2, 3.2, rx, y0 + 0.1, rz, Math.atan2(-60 - rx, -20 - rz));
    put('rock', g, rx, y0 + 0.7, rz, Math.atan2(-60 - rx, -20 - rz));
  }
  // --- The city gate: a double-jambed doorway through the southern wall,
  // where the road from the guardhouse enters.
  {
    const [gx, gz] = MP_POINTS.cityGate;
    const f = frame(gx, gz, 150);
    const y0 = terr(gx, gz);
    const H = 4.0;
    const t = 1.3;
    const dw = 2.3;
    const dh = 3.3;
    const seg = 11;
    for (const s of [-1, 1] as const) {
      const [x, z] = f.at(s * (dw / 2 + seg / 2), 0);
      box('wall', seg, H, t, x, y0 + H / 2, z, f.ry);
    }
    box('fine', dw + 0.8, H - dh, t + 0.1, gx, y0 + dh + (H - dh) / 2, gz, f.ry); // the lintel
    box('plat', 2 * seg + dw + 1, 1.5, t + 1.2, gx, y0 - 0.7, gz, f.ry);
  }
  // --- The Funerary Rock by the guardhouse: a carved, flat-topped boulder.
  {
    const [fx, fz] = MP_POINTS.funeraryRock;
    const y0 = terr(fx, fz);
    box('rock', 4.2, 1.4, 2.4, fx, y0 + 0.7, fz, 0.5);
    box('rock', 1.6, 1.0, 2.2, fx - 2.4, y0 + 1.1, fz - 1.2, 0.5);
  }

  // Machu Picchu's white-grey granite, smooth-lit (the stone canvas reads as
  // brown timber on it); the ruin's stone a shade more weathered.
  const granite = (c: string) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.92, flatShading: true });
  const mats: Record<Part, THREE.Material> = {
    wall: granite(ruined ? '#a8a296' : '#b7b1a4'),
    fine: granite(ruined ? '#c2bdb1' : '#d2cdc0'),
    plat: granite('#948e82'),
    thatch: new THREE.MeshStandardMaterial({ color: '#a38748', roughness: 1, flatShading: true }),
    rock: granite('#86827a'),
    dark: new THREE.MeshStandardMaterial({ color: '#1d1b18', roughness: 1 }),
  };
  for (const k of Object.keys(parts) as Part[]) {
    if (!parts[k].length) continue;
    const merged = mergeGeometries(parts[k].map((g) => {
      // Uniform attribute sets (Extrude/Cone/Box differ in groups only).
      g.clearGroups();
      return g;
    }), false);
    if (!merged) continue;
    merged.scale(U, U, U);
    const m = new THREE.Mesh(merged, mats[k]);
    m.name = `mp-${k}`;
    group.add(m);
  }
  if (ruined) group.userData.selfRuined = true;
}

/**
 * THE TERRACOTTA ARMY — Pit 1, the main army of Qin Shi Huang's mausoleum
 * (the Captain asked for it, 8 Oct 2026). Authored north-up in TRUE METRES:
 * east = +X, north = −Z, so facingDeg is 0.
 *
 * What the record gives (Wikipedia, "Terracotta Army"): Pit 1 is 230 m long
 * (east–west) and about 62 m wide, cut some 5 m down; rammed-earth partition
 * walls divide it into eleven corridors, each a little over 3 m wide and
 * floored with brick; roughly 6,000 life-size figures stand in it, facing
 * EAST, with a three-rank vanguard of archers across the east end and a file
 * facing outward along each side; four-horse chariots stand among the
 * infantry. The figures were painted in bright pigments that flaked away
 * within minutes of excavation.
 *
 * The pit floor is y = 0 and the surrounding ground y = PIT_D, so the globe
 * sinks it by PIT_D (globeModels sinkM) and the rim sits at ground level.
 *
 *   intact (not ruined): c. 210 BCE, roof cut away — every figure standing,
 *     painted. (The pits were roofed with timber and earth: from above it
 *     looked like a field. This is the cutaway, like every reconstruction.)
 *   ruined: as excavated and shown today — grey terracotta, the eastern
 *     corridors restored, the western ones still broken figures among the
 *     collapsed earth.
 *
 * Figure count is thinned to one in two along each file (spacing 2.6 m
 * instead of ~1.3 m) to keep the globe model under the fleet's size budget;
 * ranks, files and corridors are all where the plan has them.
 */
function buildTerracottaArmy(group: THREE.Group, ruined: boolean): void {
  const LEN = 230;
  const WID = 62;
  const PIT_D = 5;
  const CORR = 3.5; // corridor width
  const WALL = 2.0; // partition wall width
  const END_GAL = 8.5; // the east and west end galleries
  const halfL = LEN / 2;
  const halfW = WID / 2;
  const rnd = (i: number, k: number) => {
    const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };

  type Part = 'earth' | 'floor' | 'wall' | 'clay' | 'paintA' | 'paintB' | 'paintC' | 'paintD' | 'skin' | 'broken' | 'wood';
  const parts: Record<Part, THREE.BufferGeometry[]> = {
    earth: [], floor: [], wall: [], clay: [], paintA: [], paintB: [], paintC: [], paintD: [], skin: [], broken: [], wood: [],
  };
  const put = (p: Part, g: THREE.BufferGeometry, x: number, y: number, z: number, ry = 0, rx = 0, rz = 0) => {
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
      new THREE.Vector3(1, 1, 1),
    );
    const c = g.clone();
    c.applyMatrix4(m);
    // Uniform attribute sets for merging (Box and Cylinder differ in groups).
    c.clearGroups();
    if (c.index) {
      const ni = c.toNonIndexed();
      parts[p].push(ni);
    } else parts[p].push(c);
  };
  const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);

  // --- The ground around the pit, and the pit itself.
  const RIM = 18;
  put('earth', box(LEN + 2 * RIM, PIT_D, RIM), 0, PIT_D / 2, -halfW - RIM / 2);
  put('earth', box(LEN + 2 * RIM, PIT_D, RIM), 0, PIT_D / 2, halfW + RIM / 2);
  put('earth', box(RIM, PIT_D, WID), -halfL - RIM / 2, PIT_D / 2, 0);
  put('earth', box(RIM, PIT_D, WID), halfL + RIM / 2, PIT_D / 2, 0);
  put('floor', box(LEN, 0.2, WID), 0, -0.1, 0);

  // --- Ten rammed-earth partition walls, east–west, between the end galleries.
  const wallLen = LEN - 2 * END_GAL;
  const corridorZ: number[] = [];
  let z = -halfW + 0.5;
  for (let c = 0; c < 11; c++) {
    corridorZ.push(z + CORR / 2);
    z += CORR;
    if (c < 10) {
      // Excavated walls stand lower than the old roof line; ruined ones are
      // slumped and uneven along their length.
      const segs = ruined ? 6 : 1;
      for (let s = 0; s < segs; s++) {
        const sl = wallLen / segs;
        // About head height to the figures, as the excavated walls stand.
        const h = ruined ? 1.6 + rnd(c, s) * 0.6 : 2.3;
        put('wall', box(sl + 0.05, h, WALL), -wallLen / 2 + sl * (s + 0.5), h / 2, z + WALL / 2);
      }
      z += WALL;
    }
  }

  // --- The roof timbers of the cutaway: only stubs of the beams along the
  // wall tops, so the army below stays visible.
  if (!ruined) {
    for (let c = 0; c < 10; c++) {
      const wz = corridorZ[c] + CORR / 2 + WALL / 2;
      put('wood', box(wallLen, 0.3, 0.5), 0, 2.45, wz);
    }
  }

  // --- One figure: a robed body, a belt of armour, a head with a topknot.
  // About thirty triangles, so six thousand of them stay light.
  const robe = new THREE.CylinderGeometry(0.2, 0.3, 1.3, 5);
  robe.translate(0, 0.65, 0);
  const chest = new THREE.BoxGeometry(0.5, 0.42, 0.32);
  chest.translate(0, 1.42, 0);
  const head = new THREE.BoxGeometry(0.2, 0.24, 0.22);
  head.translate(0, 1.76, 0);
  const figure = mergeGeometries([robe.toNonIndexed(), chest.toNonIndexed(), head.toNonIndexed()].map((g) => {
    g.clearGroups();
    return g;
  }), false)!;
  // Painted, the body takes the robe colour and the head its own flesh tone.
  const body = mergeGeometries([robe.toNonIndexed(), chest.toNonIndexed()].map((g) => {
    g.clearGroups();
    return g;
  }), false)!;
  const headOnly = head.toNonIndexed();
  headOnly.clearGroups();
  // A toppled one, lying in the earth, for the unrestored west.
  const fallen = figure.clone();
  fallen.rotateZ(Math.PI / 2);
  fallen.translate(0.9, 0.3, 0);
  const paints: Part[] = ['paintA', 'paintB', 'paintC', 'paintD'];
  let n = 0;
  const soldier = (x: number, zz: number, faceRy: number) => {
    n++;
    const jx = (rnd(n, 1) - 0.5) * 0.12;
    const jz = (rnd(n, 2) - 0.5) * 0.12;
    if (ruined) {
      // East of the restoration line, the reassembled ranks; west of it, the
      // pit as it was found — most figures broken and down.
      const restored = x > -10;
      if (restored || rnd(n, 3) < 0.22) put('clay', figure, x + jx, 0, zz + jz, faceRy);
      else if (rnd(n, 4) < 0.7) put('broken', fallen, x + jx, 0, zz + jz, rnd(n, 5) * Math.PI * 2);
      return;
    }
    put(paints[Math.floor(rnd(n, 6) * paints.length)], body, x + jx, 0, zz + jz, faceRy);
    put('skin', headOnly, x + jx, 0, zz + jz, faceRy);
  };
  // Three.js rotation.y to face compass east (+X): front authored at +Z.
  const EAST = Math.PI / 2;
  const SPACING = 2.6;

  // The vanguard: three ranks of archers across the east gallery.
  for (let r = 0; r < 3; r++) {
    const x = halfL - 1.4 - r * 1.6;
    for (let zz = -halfW + 1.2; zz <= halfW - 1.2; zz += 1.8) soldier(x, zz, EAST);
  }
  // A rear guard across the west gallery, facing west.
  for (let zz = -halfW + 1.2; zz <= halfW - 1.2; zz += 1.8) soldier(-halfL + 2, zz, -EAST);

  // The corridors. The outer two hold a single file facing OUTWARD (north and
  // south); the nine inner ones four files facing east, with a four-horse
  // chariot at the head of every other corridor.
  const horse = new THREE.BoxGeometry(1.9, 0.9, 0.5);
  horse.translate(0, 1.15, 0);
  const leg = new THREE.BoxGeometry(0.16, 0.75, 0.16);
  const hLegs = [[-0.7, -0.15], [-0.7, 0.15], [0.7, -0.15], [0.7, 0.15]].map(([lx, lz]) => {
    const g = leg.clone();
    g.translate(lx, 0.375, lz);
    return g.toNonIndexed();
  });
  const neck = new THREE.BoxGeometry(0.7, 0.35, 0.3);
  neck.rotateZ(0.7);
  neck.translate(1.1, 1.55, 0);
  const horseG = mergeGeometries([horse.toNonIndexed(), neck.toNonIndexed(), ...hLegs].map((g) => {
    g.clearGroups();
    return g;
  }), false)!;
  const cart = new THREE.BoxGeometry(1.3, 0.6, 1.4);
  cart.translate(0, 1.0, 0);
  const wheel = new THREE.CylinderGeometry(0.68, 0.68, 0.08, 10);
  wheel.rotateX(Math.PI / 2);

  const fileStartX = halfL - END_GAL - 1.5;
  const fileEndX = -halfL + END_GAL + 1.5;
  corridorZ.forEach((cz, c) => {
    if (c === 0 || c === 10) {
      const face = c === 0 ? Math.PI : 0; // north file faces north (−Z), south file south
      for (let x = fileStartX; x >= fileEndX; x -= SPACING) soldier(x, cz, face);
      return;
    }
    let x0 = fileStartX;
    if (c % 2 === 1) {
      // Chariot and team, then its crew behind.
      const mat: Part = ruined ? (x0 > -10 ? 'clay' : 'broken') : 'paintD';
      for (const hz of [-0.84, -0.28, 0.28, 0.84]) put(mat, horseG, x0 - 0.2, 0, cz + hz * 0.95);
      put('wood', cart, x0 - 2.6, 0, cz);
      put('wood', wheel, x0 - 2.6, 0.68, cz - 0.78);
      put('wood', wheel, x0 - 2.6, 0.68, cz + 0.78);
      x0 -= 5;
    }
    for (let x = x0; x >= fileEndX; x -= SPACING) {
      // Four files about 0.8 m apart across the 3.5 m corridor.
      for (const fz of [-1.2, -0.4, 0.4, 1.2]) soldier(x, cz + fz, EAST);
    }
  });

  // In the excavated pit, the unrestored west is full of collapsed earth.
  if (ruined) {
    for (let i = 0; i < 70; i++) {
      const x = -halfL + END_GAL + rnd(i, 7) * (halfL - END_GAL - 12);
      const zz = corridorZ[Math.floor(rnd(i, 8) * 11)];
      put('wall', box(2 + rnd(i, 9) * 4, 0.4 + rnd(i, 10) * 0.6, CORR * 0.8), x, 0.3, zz, 0, 0, (rnd(i, 11) - 0.5) * 0.2);
    }
  }

  // Terracotta: grey-buff fired clay today; painted over dark lacquer when new
  // — cinnabar red, malachite green, azurite blue and "Han purple" are the
  // pigments found on the figures.
  const flat = (c: string, rough = 0.9) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, flatShading: true });
  const mats: Record<Part, THREE.Material> = {
    earth: flat('#8a7556'),
    floor: flat('#7d7266'),
    wall: flat(ruined ? '#9c8463' : '#8f7a5c'),
    clay: flat('#a39581'),
    broken: flat('#8f8270'),
    paintA: flat('#a63b2a', 0.7), // cinnabar red
    paintB: flat('#3f6e4a', 0.7), // malachite green
    paintC: flat('#3b4f86', 0.7), // azurite blue
    paintD: flat('#5c3d6e', 0.7), // Han purple
    skin: flat('#d1a189', 0.7),
    wood: flat('#5a4130'),
  };
  for (const k of Object.keys(parts) as Part[]) {
    if (!parts[k].length) continue;
    const merged = mergeGeometries(parts[k], false);
    if (!merged) continue;
    const m = new THREE.Mesh(merged, mats[k]);
    m.name = `tca-${k}`;
    group.add(m);
  }
  if (ruined) group.userData.selfRuined = true;
}


// ── THE GIZA PYRAMIDS, ONE TRUE-METRE MODEL EACH (the Captain, 15 Oct 2026) ──
// Each pyramid is its own globe placement at its own surveyed centre, so each
// stands on its OWN ground (the plateau falls ~45 m from Khafre to the valley;
// one flat 1 km model could only be right at one point). Authored in METRES,
// north = −Z, east = +X, so the fit scales them at 1:1 and no turn is needed.
// Figures: Wikipedia (Great Pyramid of Giza; Pyramid of Khafre; Pyramid of
// Menkaure; Pyramid G1-a / G1-c / G3-a, after Verner 2007 and Lehner 1997);
// heights of the small G3-b/-c from OpenStreetMap's surveyed tags.
interface GizaSpec {
  /** Base, E–W (x) and N–S (z), metres. */
  bx: number;
  bz: number;
  /** Original height to the apex, metres. */
  h: number;
  /** Height today (the stripped core), metres. */
  ruinH: number;
  /** Lower casing courses of red Aswan granite, metres high (0 = none). */
  granite: number;
  /** Khafre: the smooth casing that still caps his top, from this height up. */
  capFrom?: number;
  /** Built as a step pyramid (G3-b, G3-c) — never a smooth true pyramid. */
  stepped?: boolean;
}
const GIZA: Record<string, GizaSpec> = {
  'giza-khufu': { bx: 230.33, bz: 230.33, h: 146.6, ruinH: 138.5, granite: 0 },
  'giza-khafre': { bx: 215.25, bz: 215.25, h: 143.5, ruinH: 136.4, granite: 2, capFrom: 107 },
  // 102.2 × 104.6 m; Menkaure's lower sixteen courses were red granite.
  'giza-menkaure': { bx: 102.2, bz: 104.6, h: 65, ruinH: 61, granite: 16 },
  // The queens: G1-a/-b 49.5 m × 30.25 m (G1-c 46.25 m and G3-a 44 m scale from
  // it by their own widths — the same ~0.62 profile); G1-a has lost two-thirds
  // of its height, so the ruins stand at about a third.
  'giza-queen': { bx: 49.5, bz: 49.5, h: 30.25, ruinH: 11, granite: 0 },
  'giza-queen-step': { bx: 31, bz: 31, h: 21.2, ruinH: 21.2, granite: 0, stepped: true },
};
const TURA = '#e2d7bd'; // fine white Tura limestone casing
const TURA_RAW = '#e0d4b6'; // casing blocks laid but not yet dressed
const CORE = ['#c7ad7f', '#bea475', '#c3a97a']; // the weathered local core stone
const GRANITE = '#9c5f50'; // red Aswan granite
/** Height of Khufu's (possible) gold capstone on the globe model, metres —
 *  about 3× a real ~1.5 m pyramidion, so it can be seen. See buildGizaPart. */
export const GIZA_CAP_H = 4.5;
/** The old viewer's shiny gold (GOLD), with a touch of self-light so the
 *  globe's lighting never turns the metal brown. */
const GIZA_GOLD = new THREE.MeshStandardMaterial({ color: '#d4af37', metalness: 0.6, roughness: 0.32, emissive: '#d4af37', emissiveIntensity: 0.12, flatShading: true, side: THREE.DoubleSide });

/** One horizontal slice [y0, y1] of a square pyramid (apex height H), with a
 * flat top cap when it stops short of the apex. UVs included: glTF needs them. */
function pyramidSlice(hx: number, hz: number, H: number, y0: number, y1: number, faceShade?: readonly number[]): THREE.BufferGeometry {
  const k0 = 1 - y0 / H;
  const k1 = Math.max(0, 1 - y1 / H);
  const a = [hx * k0, hz * k0];
  const b = [hx * k1, hz * k1];
  const lo = [[a[0], y0, a[1]], [a[0], y0, -a[1]], [-a[0], y0, -a[1]], [-a[0], y0, a[1]]];
  const hi = [[b[0], y1, b[1]], [b[0], y1, -b[1]], [-b[0], y1, -b[1]], [-b[0], y1, b[1]]];
  const pos: number[] = [];
  const uv: number[] = [];
  // Wind each side outward (CCW seen from outside).
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    // (Fixed 15 Oct: these were wound inward, so the normals pointed in and down
    // and Khufu lit as one flat white square from above.)
    pos.push(...lo[j], ...hi[i], ...lo[i], ...lo[j], ...hi[j], ...hi[i]);
    uv.push(1, 0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1);
  }
  if (k1 > 0.0001) {
    pos.push(...hi[0], ...hi[1], ...hi[2], ...hi[0], ...hi[2], ...hi[3]);
    uv.push(1, 1, 1, 0, 0, 0, 1, 1, 0, 0, 0, 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (faceShade) {
    // One grey per face (E, N, W, S, then the flat top if any), multiplied
    // into the material colour: baked light, so the four faces and the ridge
    // lines up to the apex read even under a high sun or from straight above.
    const col: number[] = [];
    for (let f = 0; f < pos.length / 18; f++) {
      const k = faceShade[Math.min(f, faceShade.length - 1)];
      for (let v = 0; v < 6; v++) col.push(k, k, k);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  }
  g.computeVertexNormals();
  return g;
}
/** Baked face shades for a cased pyramid: east, north, west, south, top.
 *  (The Captain, 19 Oct 2026: seen from above, the even-lit white casing read
 *  as flat-topped, truncated pyramids.) */
export const GIZA_FACE_SHADE = [0.8, 0.6, 0.7, 0.9, 0.85] as const;
const gizaMats = new Map<string, THREE.MeshStandardMaterial>();
const smoothMat = (color: string): THREE.MeshStandardMaterial => {
  let m = gizaMats.get(color);
  if (!m) gizaMats.set(color, (m = new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, side: THREE.DoubleSide,
    // A little self-light so the shaded faces read as pale limestone, not grey or black.
    emissive: color, emissiveIntensity: 0.08 })));
  return m;
};

const shadedMats = new Map<string, THREE.MeshStandardMaterial>();
/** smoothMat with the baked face shades (vertex colours) switched on. */
const shadedMat = (color: string): THREE.MeshStandardMaterial => {
  let m = shadedMats.get(color);
  if (!m) shadedMats.set(color, (m = new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, side: THREE.DoubleSide, vertexColors: true,
    emissive: color, emissiveIntensity: 0 })));
  return m;
};
/** The four arrises (corner ridges) of a finished pyramid, as thin darker
 * strips from each base corner to the apex: from straight above they draw the
 * X that says "pointed", which the even white casing alone does not. */
function arrises(group: THREE.Group, hx: number, hz: number, h: number, y0: number): void {
  const pos: number[] = [];
  const w = Math.max(0.8, hx * 0.009); // width of each strip, either side of the corner, at the base
  // Start 1 m up, so the strips (pushed a hair outward) stay inside the base
  // square: the exported footprint, and so the globe's scale, is unchanged.
  const yb = y0 + 1;
  const k0 = 1 - yb / h;
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, -1], [-1, 1]] as const) {
    const cx = sx * hx * k0;
    const cz = sz * hz * k0;
    const corner = [cx, yb, cz];
    const onX = [cx, yb, cz - sz * w]; // along the face x = cx
    const onZ = [cx - sx * w, yb, cz]; // along the face z = cz
    const top = [0, h, 0];
    // Each triangle lies IN a face plane (both run through the apex), then is
    // pushed ~0.12 m outward so it never z-fights the casing.
    pos.push(...onX, ...corner, ...top, ...corner, ...onZ, ...top);
  }
  const push = 1 + 0.12 / hx;
  for (let i = 0; i < pos.length; i += 3) {
    pos[i] *= push;
    pos[i + 2] *= push;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, smoothMat('#a89a7e'));
  m.name = 'arrises';
  group.add(m);
}

function buildGizaPart(group: THREE.Group, model: string, buildFrac: number | undefined, ruined: boolean): void {
  const s = GIZA[model];
  const hx = s.bx / 2;
  const hz = s.bz / 2;
  const slice = (y0: number, y1: number, color: string) => group.add(new THREE.Mesh(pyramidSlice(hx, hz, s.h, y0, y1, GIZA_FACE_SHADE), shadedMat(color)));
  // The stripped core: the slope of rough local stone (inside the old casing
  // line — the casing was ~2–3 m of dressed stone), ribbed with its courses.
  // Not solid stacked boxes: their vertical faces lit near-black on the globe
  // and read as dark striped pyramids. A smooth slope carries the colour; thin
  // proud course lines every few metres give it the stepped, rough texture.
  const terraces = (from: number, top: number, inset: number) => {
    const ih = 1 - inset / hx;
    group.add(new THREE.Mesh(pyramidSlice(hx * ih, hz * ih, s.h * ih, from, top), smoothMat(CORE[0])));
    const step = Math.max(1.6, Math.min(5, top / 28));
    for (let y = from + step; y < top - 0.5; y += step) {
      const k = (1 - y / (s.h * ih)) * ih;
      const c = smoothMat(CORE[1 + (Math.round(y / step) % 2)]);
      for (const [w, d, x, z] of [
        [2 * hx * k + 0.6, 0.7, 0, hz * k], [2 * hx * k + 0.6, 0.7, 0, -hz * k],
        [0.7, 2 * hz * k + 0.6, hx * k, 0], [0.7, 2 * hz * k + 0.6, -hx * k, 0],
      ] as const) group.add(matBlock(w, 0.5, d, x, y - 0.25, z, c));
    }
  };
  if (s.stepped) {
    // G3-b/-c: four tiers of rough local stone (as they stand today).
    const tiers = 4;
    for (let i = 0; i < tiers; i++) {
      const k = 1 - i / tiers;
      group.add(matBlock(s.bx * k, s.h / tiers, s.bz * k, 0, (i + 0.5) * (s.h / tiers), 0, smoothMat(CORE[i % 3])));
    }
    return;
  }
  if (ruined) {
    // TODAY: the white casing was stripped (after the 1303 earthquake loosened
    // it, for Cairo's builders), leaving the stepped core, its tip lost.
    const capFrom = s.capFrom ?? s.ruinH;
    if (s.granite) {
      // A few courses of the granite casing still cling to the base.
      slice(0, Math.min(s.granite, 6), GRANITE);
      terraces(Math.min(s.granite, 6), capFrom, 2.2);
    } else {
      terraces(0, capFrom, 2.2);
    }
    // Khafre keeps a cap of his smooth casing near the top.
    if (s.capFrom) slice(s.capFrom, s.ruinH, '#ddd2b8');
    return;
  }
  if (buildFrac != null && buildFrac < 1) {
    // UNDER CONSTRUCTION. Casing and core rose together course by course, so a
    // half-built pyramid is a flat-topped frustum. Height by VOLUME (constant
    // haulage): f of the stone is laid at 1 − (1 − f)^(1/3) of the height, so
    // the work 90% done stands only a little over half as high. (How the stone
    // was raised — ramps of what shape — is still debated, so none is drawn.)
    const y = s.h * (1 - Math.cbrt(1 - buildFrac));
    if (s.granite) slice(0, Math.min(s.granite, y), GRANITE);
    if (y > s.granite) slice(s.granite, y, TURA_RAW);
    return;
  }
  // COMPLETE, as built: smooth Tura limestone casing to a pointed apex.
  if (s.granite) slice(0, s.granite, GRANITE);
  slice(s.granite, s.h, TURA);
  arrises(group, hx, hz, s.h, s.granite);
  // KHUFU'S GOLD CAPSTONE — A MAYBE, NOT A FACT (the Captain, 18 Oct 2026).
  // Khufu's pyramidion may have been gilded (electrum), but none survives, so
  // this is a possibility shown, and the info panel says so (gizaCapNote).
  // Drawn only on the finished, cased pyramid: the -ruin model (1356 → today)
  // has no tip at all. SCALE IS EXAGGERATED FOR VISIBILITY: a real pyramidion
  // stood ~1.5 m; this one is GIZA_CAP_H (4.5 m, about 3×) so it reads on the
  // globe. It sits PROUD of the casing (base 12% wider, apex 0.3 m higher) so
  // its faces never share a plane with the white stone — no z-fighting.
  if (model === 'giza-khufu') {
    const base = (hx * GIZA_CAP_H) / s.h;
    const cap = new THREE.Mesh(pyramidSlice(base * 1.12, ((hz * GIZA_CAP_H) / s.h) * 1.12, GIZA_CAP_H + 0.3, 0, GIZA_CAP_H + 0.3), GIZA_GOLD);
    cap.position.y = s.h - GIZA_CAP_H;
    cap.name = 'khufu-gold-cap';
    group.add(cap);
  }
}

export function buildModel(
  model: string,
  phase = 3,
  title = '',
  seaLevel?: number,
  buildFrac?: number,
  /** The life-phase says this monument is a ruin. Most models are wrecked by
   * the generic ruinify() afterwards, but a model that builds its OWN ruin
   * form (the Colosseum's broken ring) reads this and sets
   * group.userData.selfRuined so callers skip the generic pass. */
  ruined = false,
  /** Lighter build for weak devices (currently honoured by Atlantis). */
  opts?: { lite?: boolean },
): { group: THREE.Group; ground: string } {
  const group = new THREE.Group();
  let ground = '#4f5d38';

  if (model === 'tpillars') {
    ground = '#a8946a';
    buildTPillarEnclosure(group);
  } else if (model === 'stonehenge-site') {
    // The whole site over time, in true metres (stonehengeSite.ts).
    ground = buildStonehengeSite(group, stonehengeStage(buildFrac), ruined);
    if (ruined) group.userData.selfRuined = true;
  } else if (model === 'round-barrow') {
    ground = buildRoundBarrow(group);
  } else if (model === 'stonehenge') {
    buildStonehenge(group, phase, buildFrac);
  } else if (isPyramidModel(model)) {
    // Pyramids beyond Giza, each in true metres (pyramids.ts): the Step
    // Pyramid, the Bent and Red Pyramids, Cestius, a Meroë row, and a
    // generic Fifth Dynasty complex for the rest (the audit's first redo).
    ground = buildPyramid(group, model);
  } else if (model === 'stepped-pyramid') {
    // El Castillo–style Mesoamerican pyramid: square terraces with an IDENTICAL
    // grand stair on EACH of the four faces, every stair flanked by feathered-
    // serpent balustrades that end in a serpent's head at the foot; a temple
    // crowns the top.
    ground = '#6c7a45';
    const tierH = 1.15;
    const tiers = 6;
    const baseW = 12;
    const inset = 1.8; // how much each terrace steps in per side
    for (let i = 0; i < tiers; i++) {
      const w = baseW - i * inset;
      const t = block(w, tierH, w, 0, i * tierH + tierH / 2, 0, '#9a8a6a');
      weather(t, 0.05);
      group.add(t);
    }
    const top = tiers * tierH;
    group.add(block(2.8, 2.0, 2.8, 0, top + 1.0, 0, '#8a7a5c')); // temple
    group.add(block(3.2, 0.35, 3.2, 0, top + 2.15, 0, '#6e6248')); // roof comb
    // A stair + serpent balustrades on each of the four faces (built once in a
    // sub-group, then rotated 90° four times — so every side is the same).
    const stairMat = '#a89878';
    const serpentMat = stoneMat('#bcb29a');
    const baseZ = baseW / 2 + 0.35;
    const topZ = baseW / 2 + 0.35 - (tiers - 1) * (inset / 2);
    for (let f = 0; f < 4; f++) {
      const fg = new THREE.Group();
      for (let i = 0; i < tiers; i++) // the steps, hugging the terrace profile
        fg.add(block(2.4, tierH, 1.05, 0, i * tierH + tierH / 2, baseW / 2 + 0.3 - i * (inset / 2), stairMat));
      for (const s of [-1, 1] as const) {
        // the sloping feathered-serpent balustrade running the height of the stair
        fg.add(strut(new THREE.Vector3(s * 1.45, 0.25, baseZ), new THREE.Vector3(s * 1.45, top - 0.3, topZ), 0.42, serpentMat));
        // the serpent's head at the foot, jaw agape, facing out and down the steps
        fg.add(block(0.72, 0.62, 1.0, s * 1.45, 0.42, baseZ + 0.65, '#c6bca6'));
        fg.add(block(0.72, 0.24, 0.72, s * 1.45, 0.12, baseZ + 1.0, '#b0a68f')); // lower jaw
        for (const e of [-1, 1] as const) fg.add(block(0.13, 0.13, 0.13, s * 1.45 + e * 0.22, 0.62, baseZ + 0.5, '#3a3128')); // eyes
      }
      fg.rotation.y = f * (Math.PI / 2);
      group.add(fg);
    }
  } else if (model === 'sphinx') {
    ground = '#d8c48a';
    group.add(sphinxGroup());
  } else if (model === 'circle') {
    ground = '#7d8450';
    buildStoneCircle(group);
  } else if (model === 'settlement') {
    ground = '#94845f';
    buildSettlement(group);
  } else if (isCastleModel(model)) {
    // The stone castle, the Iron Age hill fort and the Roman fort, in true
    // metres (castles.ts; the audit's second redo). The castle builds its own
    // ruin form for the viewer's phase bar.
    ground = buildCastleModel(group, model, ruined);
  } else if (model === 'mansion') {
    // A stylised Palladian country house: a symmetrical two-storey block with a
    // central pillared portico + pediment, two lower wings, ranks of windows, a
    // hipped roof and chimneys. (Nottingham Castle's later, grander life.)
    ground = '#4f6138';
    const stoneCol = '#d8c9a8';
    const trimCol = '#e6dcc4';
    const winCol = '#2f3742';
    const mainW = 12, mainH = 5.2, mainD = 7;
    group.add(block(mainW, mainH, mainD, 0, mainH / 2, 0, stoneCol)); // main block
    group.add(block(mainW + 0.6, 0.5, mainD + 0.6, 0, mainH + 0.25, 0, '#8a7d6a')); // cornice
    const roof = new THREE.Mesh(new THREE.BoxGeometry(mainW - 1.2, 1.1, mainD - 1.2), stoneLike({ color: '#5a5049', flatShading: true }));
    roof.position.set(0, mainH + 0.9, 0);
    group.add(roof);
    for (const s of [-1, 1] as const) { // two lower wings
      const wingW = 4;
      group.add(block(wingW, mainH - 1.4, mainD - 1.2, s * (mainW / 2 + wingW / 2 - 0.2), (mainH - 1.4) / 2, 0, stoneCol));
      group.add(block(wingW + 0.4, 0.4, mainD - 0.8, s * (mainW / 2 + wingW / 2 - 0.2), mainH - 1.4 + 0.2, 0, '#8a7d6a'));
    }
    for (let row = 0; row < 2; row++) { // two ranks of windows on the front
      for (let i = 0; i < 5; i++) {
        const wx = -mainW / 2 + 1.6 + i * ((mainW - 3.2) / 4);
        group.add(block(0.9, 1.4, 0.2, wx, 1.5 + row * 2, mainD / 2 + 0.01, winCol));
      }
    }
    const porticoZ = mainD / 2 + 1.4; // central portico
    for (let i = 0; i < 4; i++) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 4.2, 12), stoneMat(trimCol));
      col.position.set(-2.4 + i * 1.6, 2.1, porticoZ);
      group.add(col);
    }
    group.add(block(6.4, 0.7, 1.6, 0, 4.5, porticoZ, trimCol)); // entablature
    for (const s of [-1, 1] as const) { // triangular pediment from two angled slabs
      const slab = block(3.4, 0.5, 1.6, s * 1.55, 5.15, porticoZ, trimCol);
      slab.rotation.z = s * -0.5;
      group.add(slab);
    }
    group.add(block(1.4, 2.6, 0.3, 0, 1.3, mainD / 2 + 0.02, '#3a2f26')); // grand door
    for (const s of [-1, 1] as const) group.add(block(0.8, 1.6, 0.8, s * 3.5, mainH + 1.3, 0, '#b8a888')); // chimneys
  } else if (model === 'temple-tower') {
    // A South / South-East Asian temple (Prambanan, Konark, Preah Vihear): a
    // tall tapering spire (shikhara / candi) of stacked receding tiers on a
    // raised platform, flanked by lesser spires — not a nondescript stone pile.
    ground = '#6c7a45';
    const stone = '#8f7f62';
    const alt = '#9a8a6a';
    group.add(block(12, 1.0, 12, 0, 0.5, 0, stone)); // platform (jagati)
    group.add(block(10.4, 0.7, 10.4, 0, 1.35, 0, alt));
    const spire = (cx: number, cz: number, base: number, tiers: number, tierH: number) => {
      // The sanctuary body, then receding tiers narrowing to a crowning stone.
      group.add(block(base * 1.3, tierH * 1.4, base * 1.3, cx, 1.7 + tierH * 0.7, cz, stone));
      let y = 1.7 + tierH * 1.4;
      let w = base;
      for (let i = 0; i < tiers; i++) {
        const t = block(w, tierH, w, cx, y + tierH / 2, cz, i % 2 ? alt : stone);
        weather(t, 0.04);
        group.add(t);
        y += tierH;
        w *= 0.8;
      }
      const cap = new THREE.Mesh(new THREE.SphereGeometry(w * 0.95, 10, 8), stoneLike({ color: '#b7a06f' }));
      cap.position.set(cx, y + w * 0.5, cz);
      group.add(cap);
    };
    spire(0, 0, 3.2, 6, 0.9); // central tower — tallest
    spire(-4.2, -0.2, 1.7, 4, 0.65); // flanking lesser towers
    spire(4.2, -0.2, 1.7, 4, 0.65);
    spire(0, -4.4, 1.5, 3, 0.6);
  } else if (model === 'ziggurat') {
    // A MESOPOTAMIAN ZIGGURAT, built for Eridu — and `buildFrac` here walks
    // something no other model in the fleet does: not one building going up,
    // but THREE AND A HALF THOUSAND YEARS of rebuilding.
    //
    // Eridu's temple was excavated in eighteen superimposed levels. Each
    // generation levelled the last temple and built on top of it, so the ground
    // itself climbed: a single mud-brick room barely three metres square in the
    // Ubaid, and in the end Amar-Sin's ziggurat standing on the accumulated
    // mound of every shrine that came before. The Sumerians called Eridu the
    // place where kingship descended from heaven, and the tell is the reason —
    // you could see the whole of your own history stacked underneath you.
    //
    // So the mound GROWS with frac and the building on it changes kind. That is
    // the honest reading of the archaeology, and it is a better story than
    // watching courses of brick stack up.
    ground = '#b9a97e';
    const mud = '#c2a878'; // sun-dried mud brick, buff
    const mudDk = '#a88f62';
    const mudLt = '#d4bd8f';
    const reed = '#9d8b5e';
    const frac = buildFrac ?? 1;

    /** Buttressed facade — the shallow vertical pilasters and recesses that are
     * the signature of Mesopotamian mud-brick from the Ubaid onward. Without
     * them a ziggurat is just a wedding cake. */
    const buttress = (w: number, h: number, d: number, cx: number, y: number, cz: number, n: number, col: string) => {
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n - 0.5;
        group.add(block(w / n * 0.42, h, d + 0.22, cx + t * w, y, cz, col));
      }
    };

    // --- TRUE SCALE. Every stage is exported as its own glb and the globe
    // stretches each one to the fit table's 85 m by ITS OWN footprint — so if
    // the early, smaller mounds set their own footprint, the first shrine gets
    // blown up by the ratio (it was drawn ~60% too big until 2026-10-10). The
    // sand dune Eridu was founded on is therefore laid down at FULL extent in
    // every stage: one footprint for the whole sequence, so 1 unit ≈ 4.9 m
    // throughout and each temple below is sized from its excavated plan.
    const dune = '#b7a679';
    group.add(block(17.6, 0.06, 13.6, 0, 0.03, 0, dune));

    // --- THE TELL. Each level sits on the rubble of the one before.
    const levels = Math.max(1, Math.round(1 + 4 * frac));
    // Cubed, not linear: at the first shrine the "mound" is barely a rise in
    // the ground, and almost all of the height arrives in the last thousand
    // years. That IS the shape of the excavation.
    const moundH = 0.14 + 3.3 * Math.pow(frac, 2.1);
    let my = 0.06;
    for (let i = 0; i < levels; i++) {
      const t = i / levels;
      const h = moundH / levels;
      const w = (17.5 - 5.5 * t) * (0.55 + 0.45 * frac);
      const d = (13.5 - 4.2 * t) * (0.55 + 0.45 * frac);
      group.add(block(w, h, d, 0, my + h / 2, 0, i % 2 ? mudDk : '#b09772'));
      my += h;
    }
    const topW = (12.0) * (0.55 + 0.45 * frac);
    const topD = (9.3) * (0.55 + 0.45 * frac);

    /** Pilasters on all four faces of a w×d mass — the buttressing the Ubaid
     * builders gave every temple from Level XI on, sized for small buildings
     * (`proud` is how far each pilaster stands off the wall). */
    const pilasters = (w: number, h: number, d: number, y: number, nLong: number, col: string, proud = 0.05) => {
      for (let i = 0; i < nLong; i++) {
        const t = (i + 0.5) / nLong - 0.5;
        group.add(block(Math.min(0.16, w / nLong * 0.4), h, d + proud * 2, t * w, y, 0, col));
      }
      const nEnd = Math.max(2, Math.round(nLong * d / w));
      for (let i = 0; i < nEnd; i++) {
        const t = (i + 0.5) / nEnd - 0.5;
        group.add(block(w + proud * 2, h, Math.min(0.16, d / nEnd * 0.4), 0, y, t * d, col));
      }
    };
    /** A mud-brick platform with its stair climbing the front (+Z) from the
     * mound — the temple lifting itself off the town. */
    const platform = (w: number, d: number, h: number, nP: number, stairW: number) => {
      group.add(block(w, h, d, 0, my + h / 2, 0, mudDk));
      pilasters(w, h * 0.96, d, my + h / 2, nP, mud, 0.04);
      const n = Math.max(3, Math.round(h / 0.07));
      for (let i = 0; i < n; i++) {
        const rise = (i + 1) * (h / n);
        group.add(block(stairW, rise, 0.1, 0, my + rise / 2, d / 2 + 0.08 + (n - 1 - i) * 0.1, mudLt));
      }
      return my + h;
    };
    /** The TRIPARTITE temple, the plan every later Mesopotamian temple varies:
     * a long central hall (altar on a podium at one end, offering table at the
     * other) flanked by ranges of small rooms, the hall roofed higher than its
     * side rooms so it could be lit from above. Long axis along X; entered from
     * the long +Z side, as Eridu's were. */
    const tripartite = (L: number, W: number, y: number, sideH: number, hallH: number, nP: number, cornerRooms: boolean) => {
      group.add(block(L, sideH, W, 0, y + sideH / 2, 0, mudLt));
      pilasters(L, sideH * 0.97, W, y + sideH / 2, nP, mud);
      // The raised central hall, its roof slab sitting proud.
      group.add(block(L * 0.86, hallH, W * 0.40, 0, y + hallH / 2, 0, mudLt));
      group.add(block(L * 0.88, 0.05, W * 0.44, 0, y + hallH + 0.025, 0, reed));
      // Clerestory openings along the hall above the side-room roofs.
      const nWin = Math.max(3, Math.round(L / 0.7));
      for (let i = 0; i < nWin; i++) {
        const t = (i + 0.5) / nWin - 0.5;
        group.add(block(0.1, 0.13, W * 0.40 + 0.02, t * L * 0.78, y + sideH + (hallH - sideH) * 0.55, 0, '#3b3024'));
      }
      // Side-room roofs, reed and mud, just proud of the walls.
      group.add(block(L * 1.005, 0.04, W * 1.005, 0, y + sideH + 0.02, 0, reed));
      if (cornerRooms) {
        // Level VI's projecting corner rooms (the stair-towers at the four corners).
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          group.add(block(0.5, sideH + 0.12, 0.42, sx * (L / 2 - 0.15), y + (sideH + 0.12) / 2, sz * (W / 2 - 0.1), mud));
        }
      }
      // The entrance on the long front side, and a lesser door at the altar end.
      group.add(block(0.2, sideH * 0.62, 0.06, 0, y + sideH * 0.31, W / 2 + 0.06, '#3b3024'));
      group.add(block(0.06, sideH * 0.55, 0.18, -L / 2 - 0.06, y + sideH * 0.28, 0, '#3b3024'));
    };

    // Eighteen levels were dug (Safar, Mustafa & Lloyd, 1946–49). Only some of
    // them left a plan distinct enough to build without inventing; the stages
    // below are exactly those, and the levels between them are folded into
    // their neighbours rather than padded with guesses.
    if (frac < 0.2) {
      // LEVELS XVIII–XVII, c. 5400 BCE — the first shrine on the sand dune.
      // One room about three metres square: a niche in the back wall with a
      // pedestal for the god, and an offering table in front of it.
      const wall = (w: number, d: number, x: number, z: number) =>
        group.add(block(w, 0.5, d, x, my + 0.25, z, mudLt));
      wall(0.74, 0.1, 0, -0.32); // back wall, with the niche
      wall(0.27, 0.1, -0.235, 0.32); // front, either side of the doorway
      wall(0.27, 0.1, 0.235, 0.32);
      wall(0.1, 0.54, -0.32, 0);
      wall(0.1, 0.54, 0.32, 0);
      group.add(block(0.2, 0.28, 0.1, 0, my + 0.14, -0.4, mudLt)); // the niche, bulging out back
      group.add(block(0.14, 0.12, 0.08, 0, my + 0.06, -0.33, mudDk)); // pedestal in the niche
      group.add(block(0.16, 0.08, 0.14, 0, my + 0.04, 0.06, mudDk)); // offering table
      group.add(block(0.8, 0.05, 0.8, 0, my + 0.525, 0, reed)); // reed-bundle roof
    } else if (frac < 0.3) {
      // LEVEL XVI, c. 5100 BCE — a larger, regular cella: the altar now stands
      // in a RECESS built out from the back wall, and the offering table has
      // moved to the middle of the room. The two fixtures every later temple
      // kept are both here.
      const wall = (w: number, d: number, x: number, z: number) =>
        group.add(block(w, 0.62, d, x, my + 0.31, z, mudLt));
      wall(0.36, 0.12, -0.42, -0.42); // back wall, broken by the recess
      wall(0.36, 0.12, 0.42, -0.42);
      wall(0.4, 0.12, -0.35, 0.42); // front, either side of the doorway
      wall(0.4, 0.12, 0.35, 0.42);
      wall(0.12, 0.96, -0.54, 0);
      wall(0.12, 0.96, 0.54, 0);
      // The altar recess: three walls projecting behind the back wall.
      wall(0.08, 0.3, -0.24, -0.6);
      wall(0.08, 0.3, 0.24, -0.6);
      wall(0.56, 0.08, 0, -0.73);
      group.add(block(0.32, 0.16, 0.18, 0, my + 0.08, -0.58, mudDk)); // altar
      group.add(block(0.2, 0.1, 0.2, 0, my + 0.05, 0.02, mudDk)); // offering table, mid-room
      group.add(block(1.2, 0.05, 0.98, 0, my + 0.645, 0, reed)); // roof
      group.add(block(0.6, 0.05, 0.36, 0, my + 0.645, -0.6, reed)); // recess roof
    } else if (frac < 0.42) {
      // LEVEL XI, c. 4700 BCE — the first temple raised on a PLATFORM, and the
      // first with buttressed walls. Its plan survives only in part, so the
      // building is shown as the buttressed single mass the evidence supports,
      // not given rooms nobody found.
      const top = platform(2.7, 2.0, 0.18, 10, 0.5);
      group.add(block(2.0, 0.66, 1.35, 0, top + 0.33, 0, mudLt));
      pilasters(2.0, 0.64, 1.35, top + 0.33, 8, mud);
      group.add(block(2.04, 0.05, 1.39, 0, top + 0.685, 0, reed));
      group.add(block(0.2, 0.42, 0.06, 0, top + 0.21, 0.71, '#3b3024')); // door
    } else if (frac < 0.55) {
      // LEVELS VIII–VII, c. 4500 BCE — the tripartite temple, about 18 × 12 m,
      // on its buttressed platform. (VIII and VII are close variants of one
      // plan; at this scale they would be the same model, so they are one stage.)
      const top = platform(4.3, 3.1, 0.24, 14, 0.6);
      tripartite(3.7, 2.5, top, 0.68, 1.0, 14, false);
    } else if (frac < 0.7) {
      // LEVEL VI, c. 4200 BCE — the finest Ubaid temple: 23.5 × 12.5 m, its
      // walls closely buttressed, corner rooms standing proud, on a platform
      // climbed by a broad flight of steps. The high-water mark of the Ubaid.
      const top = platform(5.5, 3.4, 0.32, 18, 0.75);
      tripartite(4.84, 2.57, top, 0.75, 1.15, 18, true);
    } else if (frac < 0.94) {
      // URUK PERIOD, c. 3500 BCE — the great terrace. The platform is attested
      // (it underlies the later ziggurat); the temples on it eroded away, so the
      // one shown is the tripartite form of its predecessors, not a new plan.
      const top = platform(9.4, 7.2, 0.9, 22, 1.1);
      tripartite(4.6, 2.6, top, 0.75, 1.15, 16, false);
    } else {
      // AMAR-SIN'S ZIGGURAT, c. 2050 BCE — three receding stages, buttressed on
      // every face, with the triple staircase: one flight running straight out
      // from the front and two climbing along the facade to meet it at the
      // first terrace. (It was never actually finished. We show the intent.)
      const stage = (w: number, d: number, h: number, y: number, n: number, col: string) => {
        group.add(block(w, h, d, 0, y + h / 2, 0, col));
        buttress(w, h * 0.94, d, 0, y + h / 2, 0, n, col === mudLt ? mud : mudLt);
        // Side buttressing, rotated a quarter turn.
        for (let i = 0; i < Math.round(n * 0.7); i++) {
          const t = (i + 0.5) / Math.round(n * 0.7) - 0.5;
          group.add(block(w + 0.22, h * 0.94, d / Math.round(n * 0.7) * 0.42, 0, y + h / 2, t * d, col === mudLt ? mud : mudLt));
        }
      };
      stage(topW, topD, 2.3, my, 11, mudLt);
      stage(topW * 0.74, topD * 0.70, 1.7, my + 2.3, 9, mud);
      stage(topW * 0.50, topD * 0.46, 1.25, my + 4.0, 7, mudDk);
      // The high temple — the small shrine the whole mountain exists to carry,
      // and a direct descendant of that first one-room hut at frac 0.15.
      group.add(block(topW * 0.34, 1.05, topD * 0.30, 0, my + 5.78, 0, mudLt));

      // Triple staircase on the front (+Z).
      const sz = topD / 2;
      const steps = 12;
      // The central flight projects well clear of the terrace, so it needs the
      // SPINE WALL that carried the real thing — without it the steps hang in
      // mid-air, which is exactly how the first render came out.
      for (let i = 0; i < steps; i++) {
        const t = i / steps;
        const y = my + 0.1 + t * 2.2;
        const cz = sz + 0.3 + (1 - t) * 3.4;
        // Central flight, running straight out from the face — each tread
        // carried on its own riser down to the mound, which is the spine wall
        // the real ramp rode on. Built per-step rather than as one box so it
        // can never protrude above the low end of the flight.
        const riseH = y - my;
        group.add(block(1.34, riseH, 0.54, 0, my + riseH / 2, cz, mud));
        group.add(block(1.5, 0.22, 0.52, 0, y, cz, mudLt));
        // Two flights climbing ALONG the facade to meet it at the terrace.
        const lx = topW * 0.46 * (1 - t) + 1.1 * t;
        const fRise = y - my;
        group.add(block(0.78, fRise, 0.44, -lx, my + fRise / 2, sz + 0.26, mud));
        group.add(block(0.78, fRise, 0.44, lx, my + fRise / 2, sz + 0.26, mud));
        group.add(block(0.9, 0.22, 0.5, -lx, y, sz + 0.26, mudLt));
        group.add(block(0.9, 0.22, 0.5, lx, y, sz + 0.26, mudLt));
      }
    }
  } else if (model === 'angkor') {
    // ANGKOR WAT — the largest religious monument on Earth, and the reason this
    // archetype had to exist: the generic stepped-pyramid would have made it a
    // Mesoamerican platform, so it sat on the NO_3D list for months instead.
    //
    // What must read correctly, because it is on Cambodia's flag: a QUINCUNX of
    // five lotus-bud towers — one tall central prasat with four lesser ones at
    // the corners of the upper terrace — standing on three concentric
    // rectangular galleries that step upward. Get the five towers and the
    // stepped rectangles right and it is unmistakable.
    //
    // Two facts the model is built around:
    //  · It faces WEST, almost alone among major Khmer temples (fit table:
    //    facingDeg 270). The front is authored at +Z as the fit maths requires.
    //  · The temple proper is about 215 m east-west by 187 m north-south, which
    //    is the 200 m in the fit table. The moat is deliberately NOT modelled:
    //    it is 1.3 km across, so at this scale it could only ever be a lie.
    ground = '#5d6b3f';
    const sand = '#9c8f76'; // Khmer sandstone, warm grey-brown
    const sandLt = '#a99c82';
    const sandDk = '#8a7d66';

    /** A Khmer prasat: a redented tower of receding storeys under a lotus bud.
     * "Redented" is what gives it that fluted, many-cornered silhouette — a
     * square core with a shallow projection on each face, repeated at every
     * storey so the whole tower reads as a cluster of vertical ribs. */
    const prasat = (cx: number, cz: number, base: number, storeys: number, bodyH: number) => {
      // The sanctuary body: core plus its four projections (a Greek-cross plan).
      const tier = (w: number, h: number, y: number, col: string) => {
        group.add(block(w, h, w, cx, y, cz, col));
        const proj = w * 0.40; // how wide each face's projection is
        const reach = w * 1.16; // how far it stands proud of the core
        group.add(block(proj, h * 0.97, reach, cx, y, cz, col));
        group.add(block(reach, h * 0.97, proj, cx, y, cz, col));
      };
      tier(base, bodyH, 0.5 + bodyH / 2, sand);
      // Receding storeys — each a miniature of the body, which is the actual
      // Khmer rule rather than a taper for its own sake.
      let y = 0.5 + bodyH;
      let w = base * 0.86;
      for (let i = 0; i < storeys; i++) {
        const h = bodyH * 0.30 * Math.pow(0.92, i);
        tier(w, h, y + h / 2, i % 2 ? sandLt : sand);
        y += h;
        w *= 0.82;
      }
      // The lotus bud: bulbous, then drawn to a point.
      const bud = new THREE.Mesh(
        new THREE.SphereGeometry(w * 0.78, 12, 10),
        stoneLike({ color: sandLt }),
      );
      bud.scale.set(1, 1.5, 1);
      bud.position.set(cx, y + w * 0.85, cz);
      group.add(bud);
      const tip = new THREE.Mesh(
        new THREE.ConeGeometry(w * 0.34, w * 0.95, 10),
        stoneLike({ color: '#b3a482' }),
      );
      tip.position.set(cx, y + w * 1.9, cz);
      group.add(tip);
    };

    /** A gallery: a rectangular ring of roofed colonnade. Built as four walls
     * with a pier rhythm and a ridged roof, never a solid box — from above the
     * galleries must show as rings with a courtyard inside them. */
    const gallery = (halfX: number, halfZ: number, y: number, h: number, thick: number) => {
      const run = (w: number, d: number, x: number, z: number) => {
        group.add(block(w, h, d, x, y + h / 2, z, sand));
        // Corbelled roof, sitting proud so it never shares a plane with the
        // wall. The eaves must overhang ACROSS the wall, never along it: an
        // earlier version scaled whichever dimension came second, so the two
        // side galleries grew half as long again and shot out past the corners
        // like scaffolding poles.
        const eave = thick * 0.5;
        const alongX = w > d;
        group.add(
          block(
            w + (alongX ? 0.18 : eave * 2),
            h * 0.28,
            d + (alongX ? eave * 2 : 0.18),
            x,
            y + h + h * 0.13,
            z,
            sandDk,
          ),
        );
      };
      run(halfX * 2, thick, 0, halfZ - thick / 2); // west (front)
      run(halfX * 2, thick, 0, -halfZ + thick / 2); // east
      run(thick, (halfZ - thick) * 2, -halfX + thick / 2, 0); // south
      run(thick, (halfZ - thick) * 2, halfX - thick / 2, 0); // north
    };

    // --- Ground platform and the three enclosures, each smaller and higher.
    group.add(block(19.6, 0.5, 22.6, 0, 0.25, 0, '#7d7560'));

    // Third (outer) gallery — 187 m × 215 m in reality.
    gallery(9.35, 10.75, 0.5, 1.5, 1.1);
    // The western entrance pavilion, projecting toward the front (+Z).
    group.add(block(5.2, 1.7, 1.6, 0, 1.35, 11.3, sandLt));
    prasat(0, 11.3, 1.5, 3, 1.9); // the western gopura tower

    // Second enclosure, raised.
    group.add(block(13.2, 1.5, 15.0, 0, 1.25, 0, sandDk));
    gallery(6.2, 7.1, 2.0, 1.4, 1.0);

    // First (inner) enclosure on the highest terrace — this is the one the
    // quincunx stands on.
    group.add(block(8.6, 1.9, 8.6, 0, 2.95, 0, sandDk));
    group.add(block(7.8, 0.5, 7.8, 0, 4.15, 0, sandLt));
    gallery(3.9, 3.9, 4.4, 1.2, 0.85);

    // --- The quincunx. Central tower tallest by a clear margin (65 m against
    // about 40 m), which is what stops the group reading as five equal spikes.
    const top = 4.4;
    const at = (cx: number, cz: number, b: number, s: number, bh: number) => {
      const g = new THREE.Group();
      g.position.y = top;
      const before = group.children.length;
      prasat(cx, cz, b, s, bh);
      // Re-parent what prasat just added so the whole tower sits on the terrace.
      while (group.children.length > before) g.add(group.children[before]);
      group.add(g);
    };
    at(0, 0, 2.5, 6, 3.4); // central sanctuary
    at(-2.7, 2.7, 1.5, 5, 2.0); // four corner towers
    at(2.7, 2.7, 1.5, 5, 2.0);
    at(-2.7, -2.7, 1.5, 5, 2.0);
    at(2.7, -2.7, 1.5, 5, 2.0);

    // Causeway stub running west from the entrance, on the temple's axis.
    group.add(block(2.2, 0.35, 3.0, 0, 0.67, 12.8, sandLt));
  } else if (model === 'cathedral') {
    // A French-Gothic cathedral in the Notre-Dame de Paris mould: twin west
    // towers with pierced belfry openings over three recessed portals and a
    // great rose window, a long nave rising above lower side aisles, a
    // slightly-projecting transept under a slender crossing flèche, a rounded
    // chevet at the east end — and flying buttresses leaping the aisle roofs
    // along the nave and radiating around the apse. Notre-Dame and Amiens
    // keep the FLAT tower tops; other cathedrals (Cologne, Burgos, León…) get
    // pyramidal spires. As a RUIN it builds its OWN roofless-abbey form
    // (Tintern / Whitby): tall nave walls open to the sky, empty lancet
    // windows, a great west window, broken tower stumps and a pair of
    // surviving flyer arcs — no floating roof.
    ground = '#5a6247';
    if (ruined) group.userData.selfRuined = true;
    // Aged limestone graded worn-dark at ground level to paler high up, so the
    // walls never read as one flat beige; lead-grey roofs.
    const limeLo = '#b3a789';
    const lime = '#c3b79a';
    const limeHi = '#cfc4a8';
    const trim = '#dbd2b9';
    const lead = '#6e7377';
    const leadDk = '#5d6266';
    const glass = '#26324a';
    const roseC = '#31446b';
    // Shared plan (west front at +Z, chevet at −Z; the fit turns the whole
    // model to the real compass bearing afterwards).
    const naveHW = 1.5; // clerestory half-width
    const aisleHW = 3.0; // aisle outer half-width
    const aisleH = 2.5;
    const naveH = 4.8; // clerestory eaves
    const rise = 1.5; // roof rise above the eaves
    const apseZ = -4.6; // centre of the chevet's curve
    const westZ = 7.7; // where the nave meets the west-front mass
    const crossZ = 0.2; // transept axis
    // A wall panel pierced by POINTED (gothic) arches — real holes, daylight
    // through. holes: [centreX, halfWidth, baseY, springY].
    const pointedPanel = (
      w: number, h: number, depth: number,
      holes: Array<[number, number, number, number]>,
    ): THREE.ExtrudeGeometry => {
      const s = new THREE.Shape();
      s.moveTo(-w / 2, 0);
      s.lineTo(w / 2, 0);
      s.lineTo(w / 2, h);
      s.lineTo(-w / 2, h);
      s.closePath();
      for (const [cx, hw, y0, spring] of holes) {
        const p = new THREE.Path();
        p.moveTo(cx - hw, y0);
        p.lineTo(cx - hw, spring);
        p.lineTo(cx, spring + hw * 1.35); // pointed apex
        p.lineTo(cx + hw, spring);
        p.lineTo(cx + hw, y0);
        p.closePath();
        s.holes.push(p);
      }
      return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
    };
    // A flying buttress: straight top chord sloping from high on the nave wall
    // down to the pier, with a concave arched underside (the aqueduct-arch
    // technique bent to a flyer). Local x=0 is the wall plane, +x runs outward.
    const flyL = aisleHW - naveHW + 0.15;
    const flyerGeo = (() => {
      const s = new THREE.Shape();
      s.moveTo(-0.06, 0);
      s.lineTo(flyL, -1.3);
      s.lineTo(flyL, -1.65);
      s.quadraticCurveTo(0.2, -1.65, -0.06, -0.8); // hollow underside arc
      s.closePath();
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: false, curveSegments: 12 });
      g.translate(0, 0, -0.11);
      return g;
    })();
    const pinnacle = (x: number, y: number, z: number) => {
      group.add(block(0.42, 0.5, 0.42, x, y + 0.25, z, trim));
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.85, 4), stoneLike({ color: trim, flatShading: true }));
      c.rotation.y = Math.PI / 4;
      c.position.set(x, y + 0.86, z); // base embedded in the cap block
      group.add(c);
    };
    if (!ruined) {
      const flatTowers = /notre-dame de paris|notre dame de paris|amiens/.test(title.toLowerCase());
      const bodyL = westZ - apseZ;
      const bodyC = (westZ + apseZ) / 2;

      // ---- Nave: low aisles, tall clerestory, lead gable roof ----
      group.add(block(2 * aisleHW, aisleH, bodyL, 0, aisleH / 2, bodyC, limeLo)); // side aisles
      group.add(block(2 * naveHW, naveH - aisleH, bodyL, 0, (naveH + aisleH) / 2, bodyC, lime)); // clerestory
      for (const s of [-1, 1] as const) { // sloped aisle roofs leaning on the clerestory
        const slope = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, bodyL), stoneLike({ color: leadDk, flatShading: true }));
        slope.position.set(s * 2.275, 2.675, bodyC);
        slope.rotation.z = -s * 0.35;
        group.add(slope);
      }
      const bays: number[] = []; // window bays (skipping the transept)
      for (let z = 6.9; z > apseZ + 0.4; z -= 1.3) if (Math.abs(z - crossZ) > 1.25) bays.push(z);
      for (const s of [-1, 1] as const)
        for (const z of bays) {
          group.add(block(0.08, 1.35, 0.55, s * (naveHW + 0.01), 3.65, z, glass)); // clerestory window
          group.add(block(0.08, 1.1, 0.5, s * (aisleHW + 0.01), 1.35, z, glass)); // aisle window
        }
      const roofTri = new THREE.Shape(); // nave roof: a true ridge running the length
      roofTri.moveTo(-naveHW - 0.2, 0);
      roofTri.lineTo(naveHW + 0.2, 0);
      roofTri.lineTo(0, rise);
      roofTri.closePath();
      const naveRoof = new THREE.Mesh(
        new THREE.ExtrudeGeometry(roofTri, { depth: bodyL, bevelEnabled: false }),
        stoneLike({ color: lead, flatShading: true }),
      );
      naveRoof.position.set(0, naveH, apseZ);
      group.add(naveRoof);

      // ---- Transept: barely projecting, gabled ends with their own roses ----
      const trHW = 3.5;
      group.add(block(2 * trHW, naveH, 1.9, 0, naveH / 2, crossZ, lime));
      const trRoof = new THREE.Group();
      gableRoof(trRoof, naveH, trHW, 1.05, rise, lead);
      trRoof.position.z = crossZ;
      group.add(trRoof);
      for (const s of [-1, 1] as const) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.09, 8, 24), stoneMat(trim));
        ring.rotation.y = Math.PI / 2;
        ring.position.set(s * (trHW + 0.03), 3.4, crossZ);
        group.add(ring);
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.09, 24), new THREE.MeshStandardMaterial({ color: roseC, roughness: 0.4 }));
        disc.rotation.z = Math.PI / 2;
        disc.position.set(s * (trHW - 0.01), 3.4, crossZ);
        group.add(disc);
        group.add(block(0.08, 1.6, 1.0, s * (trHW + 0.02), 0.8, crossZ, glass)); // transept portal
      }

      // ---- The flèche: slender lead spire over the crossing ----
      group.add(block(1.4, 0.9, 1.4, 0, naveH + rise - 0.2, crossZ, leadDk)); // plinth straddling the ridges
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 0.8, 8), stoneLike({ color: leadDk, flatShading: true }));
      drum.position.set(0, 6.9, crossZ);
      group.add(drum);
      const fleche = new THREE.Mesh(new THREE.ConeGeometry(0.44, 4.8, 8), stoneLike({ color: lead, flatShading: true }));
      fleche.position.set(0, 9.55, crossZ); // base embedded in the drum top
      group.add(fleche);

      // ---- Chevet: rounded east end, ambulatory below, radiating flyers ----
      const halfCyl = (rTop: number, rBot: number, h: number, y: number, mat: THREE.Material, open = false) => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, 20, 1, open, Math.PI / 2, Math.PI), mat);
        m.position.set(0, y, apseZ);
        return m;
      };
      group.add(halfCyl(aisleHW, aisleHW, aisleH, aisleH / 2, stoneMat(limeLo))); // ambulatory
      group.add(halfCyl(naveHW, naveHW, naveH, naveH / 2, stoneMat(lime))); // choir clerestory
      group.add(halfCyl(naveHW + 0.1, aisleHW + 0.12, 0.75, aisleH + 0.32, stoneLike({ color: leadDk, flatShading: true }), true)); // conical ambulatory roof
      group.add(halfCyl(0.06, naveHW + 0.2, rise + 0.15, naveH + (rise + 0.15) / 2, stoneLike({ color: lead, flatShading: true }))); // apse half-cone roof
      for (let k = 0; k < 5; k++) { // chevet windows + the famous radiating flyers
        const phi = Math.PI / 2 + (Math.PI * (k + 0.5)) / 5;
        const dx = Math.sin(phi), dz = Math.cos(phi);
        const win = block(0.5, 1.1, 0.08, dx * (aisleHW + 0.01), 1.35, apseZ + dz * (aisleHW + 0.01), glass, phi);
        group.add(win);
        group.add(block(0.45, 1.3, 0.08, dx * (naveHW + 0.01), 3.65, apseZ + dz * (naveHW + 0.01), glass, phi));
        const fly = new THREE.Mesh(flyerGeo, stoneMat(limeHi));
        fly.position.set(dx * (naveHW - 0.06), 4.55, apseZ + dz * (naveHW - 0.06));
        fly.rotation.y = phi - Math.PI / 2;
        group.add(fly);
        const pier = block(0.45, 3.45, 0.45, dx * 3.05, 1.725, apseZ + dz * 3.05, limeLo, phi);
        group.add(pier);
        pinnacle(dx * 3.05, 3.45, apseZ + dz * 3.05);
      }

      // ---- Flying buttresses along the nave and choir ----
      for (let z = 6.25; z > apseZ + 0.8; z -= 1.3) {
        if (Math.abs(z - crossZ) < 1.35) continue; // the transept interrupts them
        for (const s of [-1, 1] as const) {
          const fly = new THREE.Mesh(flyerGeo, stoneMat(limeHi));
          fly.position.set(s * (naveHW - 0.06), 4.55, z);
          if (s < 0) fly.rotation.y = Math.PI;
          group.add(fly);
          group.add(block(0.45, 3.45, 0.45, s * 3.05, 1.725, z, limeLo));
          pinnacle(s * 3.05, 3.45, z);
        }
      }

      // ---- West front: portals, gallery of kings, rose, twin towers ----
      group.add(block(2 * aisleHW, 7.05, 1.1, 0, 3.525, 8.25, lime)); // façade mass
      for (const s of [-1, 1] as const) // corner buttresses framing the front
        group.add(block(0.4, 6.5, 1.4, s * 3.1, 3.25, 8.6, limeLo));
      // Three recessed portals: an outer layer with wider pointed arches over
      // an inner layer with narrower ones — the stepped-archivolt look.
      const innerP = new THREE.Mesh(
        pointedPanel(2 * aisleHW, 3.4, 0.42, [[0, 0.55, 0, 1.45], [-1.95, 0.42, 0, 1.15], [1.95, 0.42, 0, 1.15]]),
        stoneMat(lime),
      );
      innerP.position.set(0, 0, 8.8);
      group.add(innerP);
      const outerP = new THREE.Mesh(
        pointedPanel(2 * aisleHW + 0.04, 3.42, 0.34, [[0, 0.8, 0, 1.7], [-1.95, 0.62, 0, 1.42], [1.95, 0.62, 0, 1.42]]),
        stoneMat(limeHi),
      );
      outerP.position.set(0, 0, 9.2);
      group.add(outerP);
      group.add(block(1.4, 2.5, 0.14, 0, 1.25, 8.84, '#2e2418')); // dark doors deep in the arches
      for (const s of [-1, 1] as const) group.add(block(1.0, 2.0, 0.14, s * 1.95, 1.0, 8.84, '#2e2418'));
      // The gallery of kings — a statue band right across the front.
      group.add(block(2 * aisleHW + 0.06, 0.55, 0.5, 0, 3.72, 9.3, trim));
      for (let i = 0; i < 11; i++)
        group.add(block(0.22, 0.42, 0.12, -2.5 + i * 0.5, 3.72, 9.58, limeHi));
      // Rose stage: the great west rose between the tower fronts.
      group.add(block(1.75, 2.5, 0.55, 0, 5.25, 9.0, lime)); // central bay
      const roseRing = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.1, 8, 28), stoneMat(trim));
      roseRing.position.set(0, 5.25, 9.3);
      group.add(roseRing);
      const roseGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.09, 24), new THREE.MeshStandardMaterial({ color: roseC, roughness: 0.4 }));
      roseGlass.rotation.x = Math.PI / 2;
      roseGlass.position.set(0, 5.25, 9.26);
      group.add(roseGlass);
      for (let i = 0; i < 6; i++) { // tracery spokes
        const sp = matBlock(0.05, 1.26, 0.05, 0, 5.25, 9.315, stoneMat(trim));
        sp.rotation.z = (i / 6) * Math.PI;
        group.add(sp);
      }
      for (const s of [-1, 1] as const) { // tower fronts flanking the rose
        group.add(block(2.15, 2.5, 0.6, s * 1.92, 5.25, 9.05, lime));
        for (const w of [-0.48, 0.48] as const)
          group.add(block(0.4, 1.5, 0.1, s * 1.92 + w, 5.2, 9.36, glass)); // tall paired lancets
      }
      // The open colonnaded gallery screening the front below the towers.
      group.add(block(2 * aisleHW + 0.15, 0.16, 0.6, 0, 6.58, 9.2, trim));
      group.add(block(2 * aisleHW + 0.15, 0.16, 0.6, 0, 7.0, 9.2, trim));
      for (let i = 0; i < 14; i++) {
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.4, 8), stoneMat(trim));
        c.position.set(-2.86 + i * 0.44, 6.79, 9.2);
        group.add(c);
      }
      // Twin belfry towers: four pierced walls each — daylight passes through
      // the tall paired openings — crowned flat (or spired, by cathedral).
      const beltH = 2.55, beltY = 7.05, towerW = 2.15, towerZ = 8.6;
      const beltPanel = pointedPanel(towerW, beltH, 0.26, [[-0.48, 0.28, 0.3, 1.75], [0.48, 0.28, 0.3, 1.75]]);
      beltPanel.translate(0, 0, -0.13);
      const beltMat = stoneMat(limeHi);
      for (const s of [-1, 1] as const) {
        const tx = s * 1.92;
        const off = towerW / 2 - 0.13;
        for (const [px, pz, ry] of [
          [0, off, 0], [0, -off, Math.PI], [off, 0, Math.PI / 2], [-off, 0, -Math.PI / 2],
        ] as const) {
          const p = new THREE.Mesh(beltPanel, beltMat);
          p.position.set(tx + px, beltY, towerZ + pz);
          p.rotation.y = ry;
          group.add(p);
        }
        group.add(block(towerW + 0.35, 0.24, towerW + 0.35, tx, beltY + beltH + 0.12, towerZ, trim)); // crowning cornice
        if (flatTowers) {
          for (const cx of [-1, 1] as const)
            for (const cz of [-1, 1] as const)
              group.add(block(0.22, 0.5, 0.22, tx + cx * (towerW / 2), beltY + beltH + 0.45, towerZ + cz * (towerW / 2), trim));
        } else {
          const sp = new THREE.Mesh(new THREE.ConeGeometry(towerW * 0.62, 3.4, 4), stoneLike({ color: lead, flatShading: true }));
          sp.rotation.y = Math.PI / 4;
          sp.position.set(tx, beltY + beltH + 1.75, towerZ);
          group.add(sp);
        }
      }
    } else {
      // ---- Roofless-abbey ruin ----
      // Weathered tones vary by element so the shell never reads as one flat
      // brown: paler high fragments, darker settled masses.
      const wall = '#aca291';
      const wallDk = '#9c9280';
      const wallLt = '#b8ae9a';
      const rnd = (i: number, k = 0) => {
        const s = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453;
        return s - Math.floor(s);
      };
      // A nave side wall standing roofless, pierced by a row of empty lancet
      // (pointed gothic) windows — the abbey's signature open-to-the-sky wall.
      const naveWallGeo = (H: number): THREE.ExtrudeGeometry => {
        const L = 12.1, hw = 0.5, y0 = 1.2, sh = 1.5;
        const g = pointedPanel(
          L, H, 0.5,
          Array.from({ length: 6 }, (_, i): [number, number, number, number] =>
            [-L / 2 + L * ((i + 0.5) / 6), hw, y0, y0 + sh]),
        );
        g.translate(0, 0, -0.25);
        return g;
      };
      for (const [sx, H] of [[-1, 4.8], [1, 3.9]] as const) { // one flank better-preserved
        const w = new THREE.Mesh(naveWallGeo(H), stoneMat(wall));
        w.rotation.y = Math.PI / 2;
        w.position.set(sx * naveHW, 0, 1.65);
        group.add(w);
      }
      // On the better-preserved flank two flyer arcs still leap to their piers;
      // elsewhere only broken pier stumps remain.
      for (const [z, whole] of [[4.95, 1], [2.35, 1], [6.25, 0], [-1.55, 0], [-2.85, 0]] as const) {
        for (const s of [-1, 1] as const) {
          const keep = whole === 1 && s < 0;
          if (keep) {
            const fly = new THREE.Mesh(flyerGeo, stoneMat(wall));
            fly.position.set(s * (naveHW - 0.06), 4.35, z);
            fly.rotation.y = Math.PI;
            group.add(fly);
          }
          const ph = keep ? 3.45 : 1.2 + rnd(z * 3 + s, 5) * 1.6;
          group.add(block(0.45, ph, 0.45, s * 3.05, ph / 2, z, wallDk));
        }
      }
      // The great WEST WINDOW: a tall gable-end fragment with one empty pointed
      // window — the abbey ruin's most iconic silhouette. Narrow enough to
      // stand clear between the tower stumps (they swallowed a wider one).
      const westShape = new THREE.Shape();
      const WW = 2.0, WH = 6.4;
      westShape.moveTo(-WW / 2, 0);
      westShape.lineTo(WW / 2, 0);
      westShape.lineTo(WW / 2, WH - 1.3);
      westShape.lineTo(0, WH); // gable peak
      westShape.lineTo(-WW / 2, WH - 1.3);
      westShape.closePath();
      const whw = 0.58, wy0 = 1.1, wsh = 2.7;
      const wHole = new THREE.Path();
      wHole.moveTo(-whw, wy0);
      wHole.lineTo(-whw, wy0 + wsh);
      wHole.lineTo(0, wy0 + wsh + whw * 1.5);
      wHole.lineTo(whw, wy0 + wsh);
      wHole.lineTo(whw, wy0);
      wHole.closePath();
      westShape.holes.push(wHole);
      const westGeo = new THREE.ExtrudeGeometry(westShape, { depth: 0.6, bevelEnabled: false });
      westGeo.translate(0, 0, -0.3);
      const westW = new THREE.Mesh(westGeo, stoneMat(wallLt));
      westW.position.set(0, 0, 8.9);
      group.add(westW);
      // Broken west-tower stumps flanking the west front — asymmetric, roofless.
      for (const [sx, ht] of [[-1, 6.2], [1, 3.8]] as const) {
        group.add(block(2.15, ht, 2.15, sx * 1.92, ht / 2, 8.4, sx < 0 ? wall : wallDk));
        for (let k = 0; k < 3; k++) { // ragged crown
          const bh = 0.35 + rnd(sx * 5 + k, 2) * 0.6;
          group.add(block(0.6, bh, 0.6, sx * 1.92 + (rnd(sx * 5, k) - 0.5) * 1.3, ht + bh / 2 - 0.1, 8.4 + (rnd(sx * 5, k + 3) - 0.5) * 1.3, wall));
        }
      }
      // Broken crossing-tower stump over the transept.
      group.add(block(2.6, 5.4, 2.6, 0, 2.7, crossZ, wallDk));
      for (let k = 0; k < 4; k++) {
        const bh = 0.4 + rnd(k, 7) * 0.7;
        group.add(block(0.7, bh, 0.7, (rnd(k, 1) - 0.5) * 2.2, 5.4 + bh / 2 - 0.1, crossZ + (rnd(k, 4) - 0.5) * 2.2, wall));
      }
      // Transept survives as two broken end-wall fragments.
      for (const sx of [-1, 1] as const)
        group.add(block(0.5, 3.2 + rnd(sx + 2, 1) * 1.2, 3.4, sx * 3.4, (3.2 + rnd(sx + 2, 1) * 1.2) / 2, crossZ, wall));
      // Apse: the rounded east end survives as a low roofless wall (the open
      // shell needs both faces drawn or it backface-culls to a sliver).
      const apse = new THREE.Mesh(
        new THREE.CylinderGeometry(2.9, 2.94, 2.5, 14, 1, true, Math.PI / 2, Math.PI),
        stoneLike({ color: wall, side: THREE.DoubleSide }),
      );
      apse.position.set(0, 1.25, apseZ);
      group.add(apse);
      for (let i = 0; i < 12; i++) { // fallen masonry, half-buried near the walls
        const bx = (rnd(i, 7) - 0.5) * 7;
        const bz = 1.5 + (rnd(i, 8) - 0.5) * 14;
        const bs = 0.45 + rnd(i, 9) * 0.6;
        const b = block(bs, 0.3 + rnd(i, 3) * 0.4, bs * 0.8, bx, 0.22, bz, '#948b78', rnd(i, 4) * Math.PI);
        b.rotation.z = (rnd(i, 5) - 0.5) * 0.5;
        group.add(b);
      }
    }
  } else if (model === 'greek-temple') {
    // The classical order: stylobate, a colonnade all round, architrave, and a
    // pitched roof with pediments. As a RUIN it builds its OWN form — the
    // Parthenon TODAY: the colonnade still STANDING (drum columns, some broken,
    // a few gone), the roof and pediment lost, the cella reduced to partial
    // walls, surviving architrave over the best-preserved flank, and fallen
    // drums strewn on the stylobate. It handles its own collapse.
    ground = '#8a8465';
    if (ruined) group.userData.selfRuined = true;
    const marble = ruined ? '#cec7b5' : '#d9d2c0';
    const colX = 4.6;
    const colZ = 2.3;
    group.add(block(11.4, 0.5, 6.6, 0, 0.25, 0, marble)); // stylobate steps
    group.add(block(10.6, 0.45, 5.8, 0, 0.72, 0, marble));
    if (!ruined) {
      const col = (x: number, z: number) => {
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 3.2, 10), stoneLike({ color: marble }));
        c.position.set(x, 2.55, z);
        weather(c, 0.02);
        group.add(c);
      };
      for (let i = -4; i <= 4; i++) {
        col((i / 4) * colX, colZ); // long sides
        col((i / 4) * colX, -colZ);
      }
      for (const s of [-1, 1]) {
        col(s * colX, 0.77); // short ends (corners already placed)
        col(s * colX, -0.77);
      }
      group.add(block(10.2, 0.55, 5.4, 0, 4.42, 0, marble)); // architrave
      group.add(block(6.8, 2.6, 3.4, 0, 3.0, 0, '#cfc7b2')); // the cella within
      // A proper low-pitched gable with pediments — the last survivor of the old
      // 3-sided-cylinder roof trick, which ballooned into an oversized wedge that
      // swallowed the colonnade (the Captain's raised eyebrow at the Parthenon).
      gableRoof(group, 4.7, 5.3, 3.0, 1.5, '#c9bfa8');
    } else {
      const rnd = (i: number, k = 0) => {
        const s = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453;
        return s - Math.floor(s);
      };
      const drumH = 0.53, baseY = 0.95, fullH = 3.2;
      const drumGeo = new THREE.CylinderGeometry(0.3, 0.32, drumH * 0.98, 12);
      // A fluted column as a STACK of drums — a broken one keeps a few, a lost
      // one none. Preserved columns rise full and true to carry the architrave.
      const placeColumn = (x: number, z: number, seed: number, preserve = false) => {
        const r = rnd(seed, 1);
        let hf: number;
        if (preserve) hf = 1.0;
        else if (r < 0.22) return; // this column is gone
        else if (r < 0.5) hf = 0.3 + rnd(seed, 2) * 0.3; // broken stump
        else hf = 0.82 + rnd(seed, 3) * 0.18; // near-full
        const nd = Math.max(1, Math.round((fullH * hf) / drumH));
        for (let d = 0; d < nd; d++) {
          const c = new THREE.Mesh(drumGeo, stoneMat(marble));
          const jx = preserve ? 0 : (rnd(seed, d + 6) - 0.5) * 0.05;
          const jz = preserve ? 0 : (rnd(seed, d + 7) - 0.5) * 0.05;
          c.position.set(x + jx, baseY + drumH * (d + 0.5), z + jz);
          c.rotation.y = rnd(seed, d + 4) * 0.5;
          group.add(c);
        }
      };
      for (let i = -4; i <= 4; i++) {
        placeColumn((i / 4) * colX, -colZ, 200 + i + 4, true); // preserved back colonnade
        placeColumn((i / 4) * colX, colZ, 300 + i + 4); // weathered front colonnade
      }
      for (const s of [-1, 1] as const) {
        placeColumn(s * colX, 0.77, 400 + s + 1); // short-end intermediates
        placeColumn(s * colX, -0.77, 420 + s + 1);
      }
      // Surviving architrave (+ frieze course) riding the preserved back flank.
      group.add(block(7.2, 0.5, 0.72, 0, 4.32, -colZ, marble));
      group.add(block(0.72, 0.5, 1.5, -colX, 4.32, -colZ + 0.95, marble)); // short return at a corner
      // The cella reduced to roofless, broken partial walls.
      const cw = '#c9c1ad';
      group.add(block(6.2, 1.8, 0.42, 0, baseY + 0.9, -1.1, cw));
      group.add(block(6.2, 1.0, 0.42, 0, baseY + 0.5, 1.1, cw));
      group.add(block(0.42, 1.5, 2.6, -3.1, baseY + 0.75, 0, cw));
      // Pediment fragments — one leaning, one fallen flat on the stylobate.
      const frag = new THREE.Shape();
      frag.moveTo(-1.1, 0);
      frag.lineTo(1.1, 0);
      frag.lineTo(0.1, 0.95);
      frag.closePath();
      const fragGeo = new THREE.ExtrudeGeometry(frag, { depth: 0.42, bevelEnabled: false });
      const f1 = new THREE.Mesh(fragGeo, stoneMat(marble));
      f1.position.set(2.4, 1.0, 2.4);
      f1.rotation.set(0, 0.3, -0.55);
      group.add(f1);
      const f2 = new THREE.Mesh(fragGeo, stoneMat(marble));
      f2.rotation.set(-Math.PI / 2, 0, 0.4);
      f2.position.set(-2.7, 1.06, 2.9);
      group.add(f2);
      // Fallen column drums lying on the stylobate and spilled onto the ground.
      for (let k = 0; k < 7; k++) {
        const a = rnd(k, 7) * Math.PI * 2;
        const rr = 4.2 + rnd(k, 8) * 2.4;
        const d = new THREE.Mesh(drumGeo, stoneMat(marble));
        d.rotation.set(0, rnd(k, 9) * Math.PI, Math.PI / 2);
        d.position.set(Math.cos(a) * rr, rr < 5.3 ? 1.12 : 0.34, Math.sin(a) * rr * 0.6);
        group.add(d);
      }
    }
  } else if (model === 'aqueduct') {
    // Two superimposed arcades of REAL semicircular arches carrying a water
    // channel across the valley (the Segovia / Pont du Gard look). Each bay is
    // a THREE.Shape rectangle pierced by a rect+semicircle hole, extruded
    // through the pier depth — ONE geometry per tier cloned along the straight
    // span, so daylight passes through every opening. Piers stack tier-on-tier.
    ground = '#7a7a55';
    const stoneA = '#cdb88d'; // brighter travertine (lower storey)
    const stoneB = '#bda775'; // worn travertine (upper storey)
    const band = '#a8926c'; // impost / string-course cornice
    // A wall panel pierced by a genuine arch, extruded through the pier depth.
    const aqArch = (w: number, h: number, hwFrac: number, springFrac: number, depth: number): THREE.ExtrudeGeometry => {
      const s = new THREE.Shape();
      s.moveTo(-w / 2, 0);
      s.lineTo(w / 2, 0);
      s.lineTo(w / 2, h);
      s.lineTo(-w / 2, h);
      s.closePath();
      const hw = w * hwFrac;
      const spring = h * springFrac;
      const hole = new THREE.Path();
      hole.moveTo(-hw, 0);
      hole.lineTo(-hw, spring);
      hole.absarc(0, spring, hw, Math.PI, 0, true);
      hole.lineTo(hw, 0);
      hole.closePath();
      s.holes.push(hole);
      const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 20 });
      g.translate(0, 0, -depth / 2);
      return g;
    };
    const span = 26;
    const bays = 8;
    const bayW = span / bays; // 3.25 — pier-to-pier spacing
    const panelW = bayW + 0.04; // overlap a whisker so no coincident pier faces
    const x0 = -span / 2;
    const depth = 1.6; // channel/pier thickness across the span
    const H1 = 4.9; // lower arcade height
    const H2 = 3.4; // upper arcade height
    const bandH = 0.32;
    const lowGeo = aqArch(panelW, H1, 0.3, 0.56, depth);
    const topGeo = aqArch(panelW, H2, 0.3, 0.5, depth);
    const matA = stoneLike({ color: stoneA });
    const matB = stoneLike({ color: stoneB });
    const y1 = H1 + bandH; // base of upper tier (sits on the string course)
    for (let i = 0; i < bays; i++) {
      const x = x0 + bayW * (i + 0.5);
      const p1 = new THREE.Mesh(lowGeo, i % 2 ? matA : matB);
      p1.position.set(x, 0, 0);
      group.add(p1);
      const p2 = new THREE.Mesh(topGeo, i % 2 ? matB : matA);
      p2.position.set(x, y1, 0);
      group.add(p2);
    }
    // String-course cornices banding each arcade (proud of the arch faces).
    group.add(block(span + 0.3, bandH, depth + 0.24, 0, H1 + bandH / 2, 0, band)); // between tiers
    const yTop = y1 + H2; // top of upper arcade
    group.add(block(span + 0.3, bandH, depth + 0.24, 0, yTop + bandH / 2, 0, band)); // under the channel
    // The water channel (specus) riding the crest: a floor slab, low kerb walls
    // and a thin ribbon of water between them.
    const chY = yTop + bandH;
    group.add(block(span, 0.42, depth * 0.72, 0, chY + 0.21, 0, '#b7a37c')); // channel bed
    for (const s of [-1, 1] as const)
      group.add(block(span, 0.62, 0.2, 0, chY + 0.31, s * (depth * 0.36 - 0.1), '#c7b78f')); // kerb walls
    const water = block(span - 0.4, 0.14, depth * 0.5, 0, chY + 0.5, 0, '#3f7d86');
    (water.material as THREE.MeshStandardMaterial).map = null;
    water.userData.noShadow = true;
    group.add(water);
  } else if (model === 'pagoda') {
    ground = '#5c6b42';
    buildPagoda(group);
  } else if (model === 'lighthouse') {
    // A tapering tower on the rocks, gallery and lamp at the top. As a RUIN it
    // builds its OWN form — the Pharos ended as a broad weathered STUMP later
    // reused as the base of a coastal fort (the Mamluks raised the Qaitbay
    // citadel on it), ringed by a rubble apron. It handles its own collapse.
    ground = '#6a6f63';
    if (!ruined) {
      const tower = new THREE.Mesh(
        new THREE.CylinderGeometry(1.4, 2.3, 9.5, 14),
        stoneLike({ color: '#d8d2c4' }),
      );
      tower.position.y = 4.75;
      group.add(tower);
      group.add(block(3.4, 0.5, 3.4, 0, 9.75, 0, '#8a8478')); // gallery
      const lamp = new THREE.Mesh(
        new THREE.CylinderGeometry(0.9, 0.9, 1.5, 10),
        new THREE.MeshStandardMaterial({
          color: '#fff2c4',
          emissive: '#ffca4a',
          emissiveIntensity: 1.4,
        }),
      );
      lamp.userData.noShadow = true;
      lamp.position.y = 10.75;
      group.add(lamp);
      const cap = new THREE.Mesh(
        new THREE.ConeGeometry(1.2, 1.1, 10),
        stoneLike({ color: '#7c4a3a' }),
      );
      cap.position.y = 12.1;
      group.add(cap);
    } else {
      group.userData.selfRuined = true;
      const rnd = (i: number, k = 0) => {
        const s = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453;
        return s - Math.floor(s);
      };
      // The broad, squat stump — the surviving foot of the great tower.
      const stumpH = 3.4;
      const stump = new THREE.Mesh(
        new THREE.CylinderGeometry(1.95, 2.42, stumpH, 16),
        stoneLike({ color: '#c7c0b0' }),
      );
      stump.position.y = stumpH / 2;
      group.add(stump);
      for (let i = 0; i < 11; i++) { // jagged broken crown around the stump rim
        const a = (i / 11) * Math.PI * 2;
        const bh = 0.3 + rnd(i, 2) * 0.7;
        group.add(block(0.6, bh, 0.55, Math.cos(a) * 1.85, stumpH + bh / 2 - 0.18, Math.sin(a) * 1.85, '#bcb4a4', -a));
      }
      // A low square fort raised on the stump crown — the medieval reuse.
      const fortY = stumpH, fr = 1.6, fortC = '#a89e88';
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const isX = dx !== 0;
        group.add(block(isX ? 0.5 : 2 * fr + 0.5, 1.5, isX ? 2 * fr + 0.5 : 0.5, dx * fr, fortY + 0.75, dz * fr, fortC));
      }
      for (let i = 0; i < 4; i++) { // corner merlons on the fort
        const a = Math.PI / 4 + (i / 4) * Math.PI * 2;
        group.add(block(0.55, 0.55, 0.55, Math.cos(a) * fr * 1.18, fortY + 1.6, Math.sin(a) * fr * 1.18, fortC));
      }
      // Rubble apron spilling around the foot of the stump.
      for (let i = 0; i < 14; i++) {
        const a = rnd(i, 7) * Math.PI * 2;
        const rr = 2.6 + rnd(i, 8) * 1.7;
        const bs = 0.42 + rnd(i, 9) * 0.7;
        const b = block(bs, 0.3 + rnd(i, 3) * 0.35, bs * 0.85, Math.cos(a) * rr, 0.2, Math.sin(a) * rr, '#b0a794', rnd(i, 4) * Math.PI);
        b.rotation.z = (rnd(i, 5) - 0.5) * 0.5;
        group.add(b);
      }
    }
  } else if (model === 'leaning-tower') {
    // The Leaning Tower of Pisa, the campanile of the Duomo, authored to its
    // real proportions (1 unit = 1/0.36 m): 15.5 m across the base and about
    // 56 m to the belfry parapet. Eight storeys — a tall ground floor wrapped
    // in fifteen blind arches with inlaid lozenges; six open loggias, each a
    // ring of thirty columns carrying thirty round arches in front of the
    // shadowed core wall; then the narrower belfry, open-arched, with its
    // seven bronze bells. The shaft leans ~4° SOUTH (+Z, the model front —
    // the fit table's facing 0 keeps +Z south) about its base, and the belfry
    // is set a touch back towards plumb: the masons corrected as they built,
    // which is why the real tower is subtly banana-shaped.
    // As a ruin (never happened — the tower is standing and stabilised) it
    // ages rather than explodes: the belfry quarried away, the top loggia
    // reduced to column stumps, a few fallen arches half-buried at the foot.
    ground = '#6a7050';
    group.userData.selfRuined = true;
    const M = 0.36;
    const marble = stoneMat(ruined ? '#ddd5c6' : '#f8f4ec');
    const shade = stoneMat(ruined ? '#bcb3a1' : '#d9d1c0'); // gallery core walls, in shadow
    const cornice = stoneMat(ruined ? '#cec5b3' : '#ece5d7');
    const inlay = stoneMat('#7c8676'); // the green-grey lozenge inlays
    const rnd = (i: number, k: number) => {
      const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
      return x - Math.floor(x);
    };

    // A wall panel pierced by a round-headed arch (rect + semicircle hole),
    // extruded; `spring` is where the semicircle starts. Faces local +Z.
    const archPanel = (w: number, h: number, holeW: number, spring: number, depth: number): THREE.ExtrudeGeometry => {
      const s = new THREE.Shape();
      s.moveTo(-w / 2, 0);
      s.lineTo(w / 2, 0);
      s.lineTo(w / 2, h);
      s.lineTo(-w / 2, h);
      s.closePath();
      const hw = holeW / 2;
      const hole = new THREE.Path();
      hole.moveTo(-hw, 0);
      hole.lineTo(-hw, spring);
      hole.absarc(0, spring, hw, Math.PI, 0, true);
      hole.lineTo(hw, 0);
      hole.closePath();
      s.holes.push(hole);
      const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 8 });
      g.translate(0, 0, -depth / 2);
      return g;
    };
    // Stand `mesh` on a ring of radius r at angle a, its local +Z facing out.
    const onRing = (mesh: THREE.Object3D, r: number, a: number, y: number) => {
      mesh.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
      mesh.rotation.y = a;
      return mesh;
    };
    const disc = (r: number, h: number, y: number, mat: THREE.Material, seg = 48) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat);
      m.position.y = y + h / 2;
      return m;
    };

    // The foot: a low two-step marble base in the piazza. Left untilted so it
    // sits flush on the grass while the shaft above leans away.
    group.add(disc(9.4 * M, 0.2 * M, 0, cornice));
    group.add(disc(8.7 * M, 0.35 * M, 0, cornice));

    const tower = new THREE.Group();
    const Y0 = 0.35; // storeys start on the upper step (metres)

    // ── Ground storey (11 m): solid wall, 15 engaged half-columns, blind arches.
    const G_H = 11, G_R = 7.55, G_N = 15;
    tower.add(disc(G_R * M, G_H * M, Y0 * M, marble));
    tower.add(disc(7.95 * M, 0.6 * M, Y0 * M, cornice)); // base moulding
    const gBay = ((2 * Math.PI * 7.75) / G_N) * 1.02;
    const gSpring = 8.2;
    const gHoleW = gBay - 0.95;
    const gPanel = archPanel(gBay * M, (G_H - 0.5) * M, gHoleW * M, gSpring * M, 0.3 * M);
    const halfCol = new THREE.CylinderGeometry(0.42 * M, 0.46 * M, gSpring * M, 12);
    const lozenge = new THREE.BoxGeometry(0.95 * M, 0.95 * M, 0.12 * M);
    for (let i = 0; i < G_N; i++) {
      const aCol = (i / G_N) * Math.PI * 2;
      const aBay = ((i + 0.5) / G_N) * Math.PI * 2;
      tower.add(onRing(new THREE.Mesh(gPanel, marble), 7.72 * M, aBay, Y0 * M));
      tower.add(onRing(new THREE.Mesh(halfCol, marble), 7.72 * M, aCol, (Y0 + gSpring / 2) * M));
      // The lozenge inlaid in each arch head, proud of the wall behind it.
      const lz = onRing(new THREE.Mesh(lozenge, inlay), (G_R + 0.06) * M, aBay, (Y0 + gSpring + 0.35) * M);
      lz.rotateZ(Math.PI / 4);
      tower.add(lz);
    }

    // ── Six loggias (6.6 m each): floor cornice, 30 columns + capitals,
    // 30 open arches in front of the shadowed core wall.
    const L_H = 6.6, L_N = 30, L_COL_R = 7.35, CORE_R = 6.0;
    const L_FLOOR = 0.45, L_BAND = 1.35;
    const colH = L_H - L_FLOOR - L_BAND;
    const lBay = ((2 * Math.PI * L_COL_R) / L_N) * 1.03;
    const lHoleW = lBay - 0.55;
    const lPanel = archPanel(lBay * M, L_BAND * M, lHoleW * M, 0.12 * M, 0.5 * M);
    const colGeo = new THREE.CylinderGeometry(0.2 * M, 0.23 * M, colH * M, 10);
    const capGeo = new THREE.BoxGeometry(0.62 * M, 0.3 * M, 0.62 * M);
    const baseGeo = new THREE.BoxGeometry(0.56 * M, 0.22 * M, 0.56 * M);
    const loggiaBase = (t: number) => Y0 + G_H + t * L_H;
    for (let t = 0; t < 6; t++) {
      const y0 = loggiaBase(t);
      tower.add(disc(8.0 * M, L_FLOOR * M, y0 * M, cornice)); // projecting floor/cornice
      // The ruin's top loggia is quarried down to stumps (its core wall too);
      // the one below loses a few arches. Deterministic, so every render
      // angle shows the same ruin.
      const stumpy = ruined && t === 5;
      tower.add(disc(CORE_R * M, (stumpy ? 2.2 : L_H) * M, y0 * M, shade));
      for (let i = 0; i < L_N; i++) {
        const a = (i / L_N) * Math.PI * 2;
        const yCol = (y0 + L_FLOOR) * M;
        if (stumpy) {
          const h = (0.6 + rnd(i, 3) * 2.2) * M;
          if (rnd(i, 4) < 0.3) continue;
          const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * M, 0.23 * M, h, 10), marble);
          stump.position.set(Math.sin(a) * L_COL_R * M, yCol + h / 2, Math.cos(a) * L_COL_R * M);
          tower.add(stump);
          continue;
        }
        tower.add(onRing(new THREE.Mesh(baseGeo, cornice), L_COL_R * M, a, yCol + 0.11 * M));
        tower.add(onRing(new THREE.Mesh(colGeo, marble), L_COL_R * M, a, yCol + (colH * M) / 2));
        tower.add(onRing(new THREE.Mesh(capGeo, cornice), L_COL_R * M, a, yCol + colH * M - 0.15 * M));
        if (ruined && t === 4 && rnd(i, 5) < 0.25) continue; // a few arches gone
        const aBay = ((i + 0.5) / L_N) * Math.PI * 2;
        tower.add(onRing(new THREE.Mesh(lPanel, marble), L_COL_R * M, aBay, yCol + colH * M));
      }
    }
    // Floor over the last loggia, with the walkway parapet round the belfry.
    const topY = loggiaBase(6);
    if (!ruined) {
      tower.add(disc(8.0 * M, L_FLOOR * M, topY * M, cornice));
      const parapet = new THREE.Mesh(
        new THREE.CylinderGeometry(7.85 * M, 7.85 * M, 1.0 * M, 48, 1, true),
        stoneLike({ color: '#e4ddcf', side: THREE.DoubleSide }),
      );
      parapet.position.y = (topY + L_FLOOR + 0.5) * M;
      tower.add(parapet);

      // ── The belfry: narrower, open-arched, seven bells hung in its arches.
      // Set back ~0.7° towards plumb about its own base (the builders' correction).
      const belfry = new THREE.Group();
      belfry.position.y = (topY + L_FLOOR) * M;
      belfry.rotation.x = -0.012;
      const B_R = 4.9, B_N = 12, B_H = 4.4;
      const bBay = ((2 * Math.PI * B_R) / B_N) * 1.03;
      const bPanel = archPanel(bBay * M, B_H * M, (bBay - 0.9) * M, 2.4 * M, 0.7 * M);
      for (let i = 0; i < B_N; i++) {
        belfry.add(onRing(new THREE.Mesh(bPanel, marble), B_R * M, ((i + 0.5) / B_N) * Math.PI * 2, 0));
      }
      belfry.add(disc(5.35 * M, 0.4 * M, B_H * M, cornice)); // crowning cornice
      belfry.add(disc(4.6 * M, 0.2 * M, (B_H + 0.4) * M, shade)); // flat roof
      const rail = new THREE.Mesh(
        new THREE.CylinderGeometry(5.2 * M, 5.2 * M, 0.9 * M, 36, 1, true),
        stoneLike({ color: '#e4ddcf', side: THREE.DoubleSide }),
      );
      rail.position.y = (B_H + 0.4 + 0.45) * M;
      belfry.add(rail);
      // Seven bronze bells (the real peal is seven), a bell-mouth lathe each.
      const bellPts = [
        [0.0, 0], [0.62, 0.02], [0.6, 0.12], [0.5, 0.35], [0.42, 0.7], [0.4, 0.95], [0.3, 1.05], [0.0, 1.08],
      ].map(([x, y]) => new THREE.Vector2(x * M, y * M));
      const bellGeo = new THREE.LatheGeometry(bellPts, 16);
      for (let k = 0; k < 7; k++) {
        const a = ((Math.round((k * B_N) / 7) + 0.5) / B_N) * Math.PI * 2;
        const s = 1.2 - k * 0.08;
        const b = new THREE.Mesh(bellGeo, BRONZE);
        b.scale.setScalar(s);
        b.position.set(Math.sin(a) * B_R * M, (3.0 - 1.08 * s) * M, Math.cos(a) * B_R * M);
        belfry.add(b);
      }
      tower.add(belfry);
    }

    // The famous lean: ~4° (3.97° after the 1990–2001 stabilisation) towards
    // the south, about the base. Sunk by R·sin(lean) so the uphill (north)
    // lip still meets the step — the south side settles, as the real one did.
    const lean = 0.0693;
    tower.rotation.x = lean;
    tower.position.y = -7.95 * M * Math.sin(lean);
    group.add(tower);

    if (ruined) {
      // Fallen arches and drums, half-buried close under the leaning (south)
      // face they came off — aged, not blown up.
      for (let k = 0; k < 9; k++) {
        const a = (rnd(k, 7) - 0.5) * 2.2; // spread around south (+Z)
        const r = (9.6 + rnd(k, 8) * 3.5) * M;
        const d = k % 3 === 0
          ? new THREE.Mesh(new THREE.CylinderGeometry(0.22 * M, 0.22 * M, (1.2 + rnd(k, 9) * 1.5) * M, 10), marble)
          : new THREE.Mesh(new THREE.BoxGeometry((0.8 + rnd(k, 9)) * M, 0.5 * M, (0.6 + rnd(k, 10) * 0.6) * M), marble);
        d.position.set(Math.sin(a) * r, 0.12 * M, Math.cos(a) * r);
        d.rotation.set(k % 3 === 0 ? Math.PI / 2 : 0.1, rnd(k, 11) * Math.PI, rnd(k, 12) * 0.3);
        group.add(d);
      }
    }
  } else if (model === 'colosseum') {
    // The Colosseum in true metres (colosseum.ts) — the model the Colosseum
    // pin uses on the globe. Other amphitheatres still use 'amphitheatre'.
    ground = '#7a6f52';
    buildColosseum(group, buildFrac, ruined, stoneMat);
  } else if (isAmphitheatreModel(model)) {
    // Roman amphitheatres in true metres (amphitheatres.ts; the audit's third
    // redo): the earth-banked provincial kind (the generic form), Nîmes's two
    // storeys and El Jem's three. The Colosseum has its own (colosseum.ts).
    ground = buildAmphitheatre(group, model);
  } else if (model === 'sacre-coeur') {
    // The Sacré-Cœur, Paris, in true metres (sacreCoeur.ts).
    ground = buildSacreCoeur(group);
  } else if (model === 'impact') {
    // An impact told as a FIVE-frame sequence (buildFrac drives the frame):
    //   <0.2 comet FAR · <0.4 comet NEAR · <0.6 the IMPACT flash ·
    //   <0.82 the FRESH crater · ≥0.82 the SETTLED, weathered crater.
    // The ground itself is one heightfield from lib/craterMesh — the same mesh
    // scripts/build-impact-crater.mjs writes to the globe's .glb files: a bowl
    // dug BELOW ground, a raised irregular rim, an ejecta blanket with rays.
    ground = '#9a8b70';
    const f = buildFrac ?? 1;
    // The viewer's ground disc would lid the bowl: cut it back to the crater's edge.
    group.userData.groundHoleR = CRATER_OUTER * 0.98;
    const glow = (c: string, e: string, ei: number) =>
      new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: ei });
    const dir = new THREE.Vector3(8, -12, 5).normalize(); // the bolide's heading into ground zero
    // A fireball at `dist` up the flight-line, with a tapered trail behind it.
    const cometAt = (dist: number, r: number, ei: number) => {
      const src = dir.clone().multiplyScalar(-dist);
      const c = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 18), glow('#fff1c4', '#ff9b3d', ei));
      c.position.copy(src);
      group.add(c);
      const trail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, r * 0.95, dist * 0.85, 14), glow('#ff8a2e', '#ff6a12', 1.4));
      trail.position.copy(src).addScaledVector(dir, -dist * 0.42);
      trail.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().negate());
      trail.material.transparent = true; trail.material.opacity = 0.8;
      trail.userData.noShadow = true;
      group.add(trail);
    };
    const land = (o: CraterOpts) => {
      const m = craterMesh(o);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(m.positions, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(m.normals, 3));
      g.setAttribute('color', new THREE.BufferAttribute(m.colors, 3));
      g.setIndex(new THREE.BufferAttribute(m.indices, 1));
      const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
      mesh.receiveShadow = true;
      group.add(mesh);
    };
    if (f < 0.2) {
      // --- COMET FAR: untouched ground, the bolide a distant streak on high. ---
      land({ kind: 'flat', fresh: true });
      cometAt(16, 0.85, 2.2);
    } else if (f < 0.4) {
      // --- COMET NEAR: ground zero already scorching, the fireball almost down. ---
      land({ kind: 'flat', fresh: true, scorch: true });
      cometAt(6, 1.55, 2.7);
    } else if (f < 0.6) {
      // --- IMPACT: the fireball over the deep transient bowl (a simple bowl —
      //     it slumps into the complex form next), an ejecta curtain flung out. ---
      land({ kind: 'simple', fresh: true, scorch: true });
      const core = new THREE.Mesh(new THREE.SphereGeometry(2.4, 20, 16), glow('#ffffff', '#ffd27a', 3.0));
      core.position.y = 1.0; core.userData.noShadow = true;
      group.add(core);
      const curtain = new THREE.Mesh(
        new THREE.CylinderGeometry(7.0, 4.4, 3.0, 24, 1, true),
        new THREE.MeshStandardMaterial({ color: '#6b5a45', emissive: '#3a1a06', transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
      );
      curtain.position.y = 1.7; curtain.userData.noShadow = true;
      group.add(curtain);
    } else {
      // --- AFTERMATH: a complex crater (as at Hiawatha, where the pin stands) —
      //     flat floor below ground, slumped terraced walls, central peak. FRESH
      //     (sharp, bright rays) at first, then SETTLED (worn, shallower). ---
      land({ kind: 'complex', fresh: f < 0.82 });
    }
  } else if (model === 'rings') {
    // Plato's ATLANTIS, IMAGINED — rebuilt 15 Oct 2026 from the Critias' own
    // measurements (see ./atlantisCity.ts). A flagged artistic reconstruction:
    // the real Richat is a natural eroded dome, and the globe only shows this
    // when the visitor switches the vision on.
    group.userData.selfRuined = true;
    ground = '#c8b98a';
    // Ruined form: TODAY'S RICHAT — concentric rock terraces, no water, no city.
    const annulus = (inner: number, outer: number, y: number, mat: THREE.Material) => {
      const m = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 80), mat);
      m.rotation.x = -Math.PI / 2;
      m.position.y = y;
      group.add(m);
    };
    if (ruined) {
      // The myth's epilogue — and the real geology: concentric rock terraces,
      // no water, no walls, no city. Ancient rumour, written in stone.
      const dryA = stoneLike({ color: '#b9a87c' });
      const dryB = stoneLike({ color: '#a3906a' });
      annulus(0, 2.6, 0.3, dryA);
      annulus(2.6, 3.6, 0.06, dryB);
      annulus(3.6, 5.6, 0.24, dryA);
      annulus(5.6, 6.9, 0.05, dryB);
      annulus(6.9, 9.0, 0.18, dryA);
      annulus(9.0, 10.4, 0.04, dryB);
      for (let i = 0; i < 26; i++) { // scattered eroded remnants
        const a = (i * 2.399) % (Math.PI * 2); // golden-angle scatter, deterministic
        const rr = 2 + ((i * 0.61) % 1) * 8;
        const b = block(0.4 + ((i * 0.37) % 1) * 0.5, 0.16, 0.3, Math.cos(a) * rr, 0.34, Math.sin(a) * rr, '#8f8266', -a);
        weather(b, 0.2);
        group.add(b);
      }
      return { group, ground };
    }
    ground = buildAtlantis(group, { lite: opts?.lite, floodY: seaLevel !== undefined ? seaLevel * 1.4 : undefined });
  } else if (model === 'hanging-gardens') {
    // The Hanging Gardens of Babylon through time (hangingGardens.ts): a
    // REPRESENTATION of what the Greek writers describe. Whether they existed,
    // and whether at Babylon, is debated.
    ground = '#b9a47f';
    buildHangingGardens(group, buildFrac, ruined);
  } else if (model === 'nineveh-garden') {
    // Sennacherib's palace garden at Nineveh through time (ninevehGarden.ts): the
    // second, leading-theory variant of the Hanging Gardens, a REPRESENTATION.
    ground = '#b9a47f';
    buildNinevehGarden(group, buildFrac, ruined);
  } else if (model === 'zeus-statue') {
    // Phidias's Statue of Zeus in Libon's temple at Olympia, through time
    // (zeus.ts): a REPRESENTATION in true metres, the roof cut away over the
    // cella so the god can be seen.
    ground = '#a99f84';
    buildZeus(group, buildFrac, ruined);
  } else if (model === 'artemis-temple') {
    // The Temple of Artemis at Ephesus — a colossal Ionic temple, far larger
    // than the Parthenon, its peristyle a DOUBLE row of ~18 m columns
    // (dipteral). Burned, rebuilt, and finally lost.
    ground = '#8a8567';
    const marble = '#dcd6c4';
    const top = 1.1;
    const colH = 6.2;
    group.add(block(16, 0.6, 9, 0, 0.3, 0, marble)); // broad stylobate
    group.add(block(15, 0.5, 8, 0, 0.85, 0, marble));
    const col = (x: number, z: number) => {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, colH, 12), stoneLike({ color: marble }));
      c.position.set(x, top + colH / 2, z);
      weather(c, 0.02);
      group.add(c);
      group.add(block(0.85, 0.3, 0.85, x, top + colH + 0.15, z, marble)); // Ionic capital
      for (const s of [-1, 1]) group.add(block(0.25, 0.25, 0.9, x + s * 0.4, top + colH + 0.15, z, '#cfc7b2')); // volutes
    };
    const front = 8;
    const side = 6;
    for (const inset of [0, 1.5]) { // outer + inner ring = dipteral
      const halfW = 6.5 - inset;
      const halfD = 3.3 - inset;
      for (let i = 0; i < front; i++) {
        const x = -halfW + (i / (front - 1)) * 2 * halfW;
        col(x, halfD);
        col(x, -halfD);
      }
      for (let j = 1; j < side - 1; j++) {
        const z = -halfD + (j / (side - 1)) * 2 * halfD;
        col(halfW, z);
        col(-halfW, z);
      }
    }
    group.add(block(14.4, 0.6, 7.6, 0, top + colH + 0.5, 0, marble)); // architrave
    group.add(block(7, 3.4, 4.6, 0, top + 2, 0, '#d2cab5')); // cella
    gableRoof(group, top + colH + 0.8, 7.5, 4.1, 2.6, '#cfc6ae');
  } else if (model === 'mausoleum') {
    // The Mausoleum at Halicarnassus through its life (mausoleum.ts): a
    // REPRESENTATION after Pliny and the Danish excavation, in true metres.
    ground = '#a89c80';
    buildMausoleum(group, buildFrac, ruined);
  } else if (model === 'colossus') {
    // The Colossus of Rhodes through its life (colossus.ts): a REPRESENTATION,
    // standing upright on its own pedestal. The old straddling-the-harbour
    // pose is a later legend, so it is no longer drawn.
    ground = '#8f8a76';
    buildColossus(group, buildFrac, ruined);
  } else if (model === 'liberty') {
    // The Statue of Liberty — weathered-copper Libertas striding forward on her
    // granite pedestal above Fort Wood's star: a deeply draped robe with the
    // belted overfold and a mantle drawn across the body, a seven-ray diadem over
    // a calm face, the gilded torch thrust up in the right hand, the tabula ansata
    // cradled in the left, and the broken shackle of tyranny underfoot. (The
    // Colossus's descendant — the same upright pose, eighteen centuries on.)
    ground = '#4a6a55';
    // She is copper, not stone — she doesn't crumble to a bald plinth. In the
    // ruin phase she still stands, darkly verdigrised, the raised torch-arm
    // snapped away, the diadem broken, fallen plates at her feet — so build the
    // ruin here (selfRuined) rather than let the generic quarrying erase her.
    const patina = new THREE.MeshStandardMaterial({ color: ruined ? '#5e8271' : '#7fb09a', metalness: 0.12, roughness: ruined ? 0.82 : 0.62 });
    const patinaLt = new THREE.MeshStandardMaterial({ color: ruined ? '#6f9585' : '#95c1ad', metalness: 0.12, roughness: ruined ? 0.78 : 0.58 });
    const patinaDk = new THREE.MeshStandardMaterial({ color: ruined ? '#49685a' : '#5f9a83', metalness: 0.12, roughness: ruined ? 0.88 : 0.68 });
    const granite = ruined ? '#a89a83' : '#b9aa92';
    if (ruined) group.userData.selfRuined = true;
    // Four metres per unit. Fort Wood's terreplein sits inside a raised parapet.
    const fort = (radius: number, y: number, depth: number, color: string) => {
      const outline = new THREE.Shape();
      for (let i = 0; i < 22; i++) {
        const a = i * Math.PI / 11;
        const r = radius * (i % 2 ? 0.73 : 1);
        const x = r * Math.sin(a), z = r * Math.cos(a);
        if (i === 0) outline.moveTo(x, -z);
        else outline.lineTo(x, -z);
      }
      outline.closePath();
      const slab = new THREE.Mesh(new THREE.ExtrudeGeometry(outline, { depth, bevelEnabled: false }), stoneMat(color));
      slab.rotation.x = -Math.PI / 2;
      slab.position.y = y;
      group.add(slab);
    };
    fort(12.5, 0, 1.6, '#887968');
    fort(12.5, 1.6, 0.16, '#d3c5ab');
    fort(12, 1.76, 0.03, '#756959');
    fort(11.65, 1.79, 0.03, '#aaa08a');

    const dress = '#d8cbb4';
    const course = (w: number, bottom: number, top: number, color = granite) =>
      group.add(block(w, top - bottom, w, 0, (top + bottom) / 2, 0, color));
    course(9, 1.82, 2.1);
    course(8.3, 2.1, 2.4, dress);
    course(7.6, 2.4, 4.5);
    course(8, 4.5, 4.78, dress);
    course(7, 4.78, 5.1);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 4.45, 4, 4), stoneMat(granite));
    shaft.rotation.y = Math.PI / 4;
    shaft.position.y = 7.1;
    group.add(shaft);
    course(5.7, 9.1, 9.35, dress);
    course(4.45, 9.35, 10.45, '#655b50');
    course(5.65, 10.45, 10.68);
    course(6, 10.68, 10.94, dress);
    course(5, 10.94, 11.55);
    course(4.7, 11.55, 11.75, '#635f54');
    for (let side = 0; side < 4; side++) {
      const face = new THREE.Group();
      face.rotation.y = side * Math.PI / 2;
      group.add(face);
      for (let i = -2; i <= 2; i++) {
        face.add(block(0.32, 1.1, 0.36, i * 1.2, 9.9, 2.46, dress));
        face.add(block(0.75, 1.4, 0.1, i * 1.32, 3.1, 3.8, i ? '#887966' : '#393330'));
      }
      const panel = block(2.65, 2.85, 0.12, 0, 7.1, 2.81, '#988971');
      panel.rotation.x = -0.166;
      face.add(panel);
      for (const s of [-1, 1]) {
        const pier = block(0.62, 4.1, 0.62, s * 2.54, 7.1, 2.54, dress);
        pier.rotation.set(-0.16, 0, s * 0.16);
        face.add(pier);
      }
    }
    // Bake the masonry tints into vertices so the fort and pedestal share
    // one textured draw call and one Draco decode job on the globe.
    group.updateMatrixWorld(true);
    const masonry: THREE.BufferGeometry[] = [];
    group.traverse((part) => {
      if (!(part instanceof THREE.Mesh)) return;
      const geometry = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry;
      geometry.applyMatrix4(part.matrixWorld);
      const count = geometry.getAttribute('position').count;
      const colors = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) part.material.color.toArray(colors, 3 * i);
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      masonry.push(geometry);
    });
    const stonework = mergeGeometries(masonry);
    if (stonework) {
      group.clear();
      group.add(new THREE.Mesh(stonework, stoneLike({ vertexColors: true })));
    }
    const base = 11.75;
    const lib = (m: THREE.Mesh) => { group.add(m); return m; };
    // Local helpers: a tapered limb segment, and a bone spanning two points.
    const seg = (r1: number, r2: number, len: number, mat: THREE.Material, radial = 10) =>
      new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, len, radial), mat);
    const spanTo = (mesh: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) => {
      const d = new THREE.Vector3().subVectors(b, a);
      mesh.position.copy(a).addScaledVector(d, 0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
      return mesh;
    };
    const boneAB = (a: THREE.Vector3, b: THREE.Vector3, r1: number, r2: number, mat: THREE.Material) =>
      lib(spanTo(seg(r1, r2, a.distanceTo(b), mat), a, b));

    // Loft elliptical sections from hem to neckline. Pleats twist towards
    // the supporting hip, with a second, sloping layer over the tunic.
    type Section = [y: number, rx: number, rz: number, x: number, z: number];
    const loft = (rows: Section[], mat: THREE.Material, folds = 0, slope = 0) => {
      const n = folds ? 40 : 12;
      const vertices: number[] = [], indices: number[] = [];
      rows.forEach(([y, rx, rz, x, z], j) => {
        for (let i = 0; i < n; i++) {
          const a = i * 2 * Math.PI / n;
          const r = 1 + folds * (Math.cos(10 * a + y) + 0.4 * Math.sin(6 * a - y));
          vertices.push(x + rx * r * Math.sin(a), base + y + slope * Math.sin(a), z + rz * r * Math.cos(a));
          const p = j * n + i, q = j * n + (i + 1) % n;
          if (j) indices.push(p - n, q - n, p, p, q - n, q);
          if (i > 0 && i < n - 1) {
            if (!j) indices.push(0, q, p);
            if (j === rows.length - 1) indices.push(j * n, p, q);
          }
        }
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return lib(new THREE.Mesh(geo, mat));
    };
    loft([
      [0, 1.83, 1.47, 0, -0.12], [0.42, 1.76, 1.4, 0, -0.1],
      [1.5, 1.54, 1.25, 0.1, 0], [2.5, 1.4, 1.25, 0.16, 0.1],
      [3.6, 1.38, 1.12, 0.1, 0], [4.6, 1.2, 0.92, 0, 0],
      [5.15, 1, 0.79, 0, 0], [6.15, 1.18, 0.94, 0, 0.06],
      [6.65, 1.32, 0.74, 0, 0], [7.04, 0.48, 0.47, 0, 0],
    ], patina, 0.093);
    loft([
      [4.05, 1.46, 1.21, 0, 0], [4.24, 1.55, 1.3, 0, 0],
      [4.85, 1.37, 1.12, 0, 0], [5, 1.44, 1.21, 0, 0],
      [5.56, 1.26, 1.07, 0, 0], [5.76, 1.32, 1.14, 0, 0],
      [6.12, 1.18, 0.95, 0, 0],
    ], patinaLt, 0.045, 0.78);
    // Rounded ridges sweep down from the shoulder across the mantle.
    for (let i = 0; i < 3; i++) {
      const y = base + 4.58 + 0.47 * i;
      const path = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.29, y - 0.62, 0.34),
        new THREE.Vector3(-0.85, y - 0.44, 0.98),
        new THREE.Vector3(0, y, 1.19 - i * 0.045),
        new THREE.Vector3(0.92, y + 0.73, 0.76),
      ]);
      lib(new THREE.Mesh(new THREE.TubeGeometry(path, 12, 0.105, 6), patinaLt));
    }
    // Sandalled toes peeking from the hem, and the broken shackle underfoot.
    for (const s of [-1, 1]) lib(new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.28, 0.8), patinaLt)).position.set(s * 0.45, base + 0.16, 1.5);
    for (let i = 0; i < 4; i++) {
      const link = lib(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.07, 6, 10), patinaDk));
      link.position.set(-0.2 + i * 0.35, base + 0.12, 1.94 + (i % 2) * 0.15);
      link.rotation.set(Math.PI / 2, 0, i * 0.5);
    }

    lib(seg(0.42, 0.5, 0.7, patina, 12)).position.set(0, base + 7.2, 0.05); // neck
    loft([
      [7.32, 0.23, 0.29, 0, 0.25], [7.56, 0.44, 0.46, 0, 0.17],
      [7.96, 0.55, 0.56, 0, 0.09], [8.38, 0.54, 0.53, 0, 0.06],
    ], patinaLt);
    for (const sign of [-1, 1]) {
      const brow = lib(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.064, 0.11), patinaDk));
      brow.position.set(sign * 0.21, base + 7.96, 0.6);
      brow.rotation.y = sign * 0.36;
    }
    const hair = lib(new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 10), patina)); // hair mass
    hair.scale.set(0.95, 0.8, 0.7);
    hair.position.set(0, base + 8.05, -0.28);
    loft([
      [7.72, 0.09, 0.08, 0, 0.65], [7.78, 0.115, 0.15, 0, 0.66],
      [8.01, 0.055, 0.07, 0, 0.61],
    ], patinaLt);
    const lips = lib(new THREE.Mesh(new THREE.SphereGeometry(1, 8, 4), patina));
    lips.scale.set(0.14, 0.043, 0.055);
    lips.position.set(0, base + 7.6, 0.63);

    // --- The seven-ray diadem: a band plus spikes fanned about the front. ---
    lib(seg(0.69, 0.62, 0.31, patinaDk, 24)).position.set(0, base + 8.31, 0);
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8;
      const rib = lib(new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.3, 0.1), patinaLt));
      rib.position.set(0.65 * Math.sin(a), base + 8.31, 0.65 * Math.cos(a));
      rib.rotation.y = a;
    }
    lib(seg(0.51, 0.74, 0.17, patina, 24)).position.y = base + 8.53;
    for (let i = 0; i < 7; i++) {
      if (ruined && i % 2 === 0) continue; // most rays snapped off
      const az = (-1 + (2 * i) / 6) * 1.68; // spread across the brow
      const up = 0.82 - 0.32 * Math.abs(az);
      const dir = new THREE.Vector3(Math.sin(az) * Math.cos(up), Math.sin(up), Math.cos(az) * Math.cos(up)).normalize();
      const c = new THREE.Vector3(0, base + 8.35, 0.05);
      const p0 = c.clone().addScaledVector(dir, 0.6);
      const p1 = c.clone().addScaledVector(dir, ruined ? 1.1 : 1.58); // stubs when ruined
      lib(spanTo(seg(0.02, 0.16, p0.distanceTo(p1), patinaLt, 6), p0, p1));
    }

    // --- Her RIGHT arm (−X) raised, gripping the torch. ---
    const rSh = new THREE.Vector3(-0.9, base + 6.7, 0.05);
    lib(new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), patina)).position.copy(rSh);
    if (!ruined) {
      loft([
        [6.3, 0.34, 0.42, -1, 0], [6.95, 0.62, 0.64, -1.22, 0],
        [7.6, 0.47, 0.48, -1.49, 0.12],
      ], patina, 0.09);
      loft([
        [7.4, 0.36, 0.36, -1.45, 0.12], [8.31, 0.29, 0.31, -1.79, 0.25],
        [8.76, 0.32, 0.32, -1.84, 0.32], [9.54, 0.21, 0.22, -1.93, 0.48],
        [9.82, 0.31, 0.32, -1.95, 0.53], [10, 0.26, 0.27, -1.95, 0.53],
      ], patina);
      const torch = (y: number, top: number, bottom: number, h: number, mat: THREE.Material) =>
        lib(seg(top, bottom, h, mat, 16)).position.set(-1.95, base + y, 0.53);
      torch(10, 0.17, 0.15, 1.25, patinaDk);
      torch(10.4, 0.49, 0.2, 0.42, patina);
      torch(10.64, 0.59, 0.59, 0.08, GOLD_DK);
      torch(10.78, 0.41, 0.48, 0.2, GOLD);
      const flameMat = new THREE.MeshStandardMaterial({
        color: '#ffce54', emissive: '#ff980e', emissiveIntensity: 1.15, roughness: 0.38,
      });
      loft([
        [10.87, 0.32, 0.3, -1.95, 0.53], [11.06, 0.37, 0.32, -1.96, 0.53],
        [11.25, 0.23, 0.22, -2, 0.53], [11.47, 0.09, 0.09, -1.87, 0.53],
        [11.61, 0.01, 0.01, -1.8, 0.53],
      ], flameMat);
    } else {
      // The upraised arm has broken away at the shoulder; a jagged stub remains
      // and the dulled torch lies fallen on the fort below.
      const stub = boneAB(rSh, new THREE.Vector3(-1.28, base + 7.75, 0.05), 0.34, 0.2, patinaDk);
      stub.rotation.x += 0.15;
      const fallen = lib(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.24, 0.65, 12), GOLD_DK)); // fallen cup
      fallen.position.set(-5.9, 2.25, 1.7);
      fallen.rotation.set(0.4, 0.3, 1.2);
      const handle = lib(seg(0.16, 0.18, 1.0, patinaDk, 8)); // broken handle lying beside it
      handle.position.set(-6.5, 2, 1.35);
      handle.rotation.set(0, 0.5, Math.PI / 2);
    }

    // --- Her LEFT arm (+X) bent across the body, cradling the tablet of law. ---
    const lSh = new THREE.Vector3(0.9, base + 6.7, 0.05);
    const lEl = new THREE.Vector3(1.15, base + 5.1, 0.25);
    const lHand = new THREE.Vector3(0.82, base + 5.18, 1.66);
    lib(new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), patina)).position.copy(lSh);
    boneAB(lSh, lEl, 0.34, 0.3, patina);  // upper arm down the side
    lib(new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), patina)).position.copy(lEl); // elbow
    const wrist = new THREE.Vector3(1.65, base + 4.89, 1.6);
    boneAB(lEl, wrist, 0.3, 0.39, patina);
    lib(new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), patina)).position.copy(wrist);
    boneAB(wrist, lHand, 0.19, 0.32, patina);
    lib(new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), patinaLt)).position.copy(lHand);
    for (let i = 0; i < 4; i++) {
      const finger = lib(seg(0.05, 0.055, 0.31, patinaLt, 6));
      finger.rotation.z = 1.12;
      finger.position.set(0.65, base + 5.12 + i * 0.095, 1.77);
    }
    // The tabula ansata (JULY IV MDCCLXXVI) leaning against the hip.
    const tablet = new THREE.Group();
    tablet.add(new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.2, 0.32), patinaLt));
    const bord = new THREE.Mesh(new THREE.BoxGeometry(1.62, 2.32, 0.2), patina);
    bord.position.z = -0.1;
    tablet.add(bord);
    for (let i = 0; i < 4; i++) {
      const linev = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.08, 0.05), patinaDk);
      linev.position.set(0, 0.6 - i * 0.4, 0.18);
      tablet.add(linev);
    }
    tablet.position.set(1.33, base + 5.72, 1.14);
    tablet.rotation.set(ruined ? -0.42 : -0.3, 0.18, ruined ? -0.35 : -0.24);
    group.add(tablet);
    if (ruined) {
      // Copper plates sprung from the seams lie half-buried around the fort.
      const spots: Array<[number, number, number]> = [
        [2.4, 1.9, 0.4], [-2.5, 1.2, 2.1], [1.7, -2.2, 3.3], [-1.9, -1.6, 5.0], [2.7, -0.7, 1.2],
      ];
      spots.forEach(([x, z, r], i) => {
        const frag = lib(new THREE.Mesh(new THREE.BoxGeometry(0.5 + (i % 3) * 0.22, 0.16, 0.72), i % 2 ? patinaDk : patina));
        frag.position.set(2.6 * x, 1.92, 2.6 * z);
        frag.rotation.set(0.22 * (i % 2 ? 1 : -1), r, 0.16 * ((i % 3) - 1));
      });
    }
  } else if (model === 'pharos') {
    // The Lighthouse of Alexandria through its life (pharos.ts): a
    // REPRESENTATION after Thiersch's reconstruction from Ibn al-Shaykh's
    // measurements, in true metres, with dated stages.
    ground = '#9a917a';
    buildPharos(group, buildFrac, ruined);
  } else if (model in GIZA) {
    // One Giza pyramid (or queen) in true metres — see buildGizaPart.
    ground = '#d8c48a';
    group.userData.selfRuined = true;
    buildGizaPart(group, model, buildFrac, ruined);
  } else if (model === 'giza') {
    // The Giza plateau — the three great pyramids and the Sphinx, built up
    // through time. `buildFrac` (0..1) drives the CONSTRUCTION: bare stepped
    // cores rise first, then each is sheathed in smooth white Tura limestone
    // and topped with a gold capstone — a guess: it may have been gilded, but
    // none survives; the Sphinx is carved once the
    // plateau is well advanced. The Nile is deliberately NOT drawn here: the
    // river lies several kilometres east of this ~1 km plateau scene, and the
    // old straight blue rectangle was neither geographically placed nor shaped
    // like the real river. Satellite terrain supplies truthful context instead.
    ground = '#d8c48a';
    // The pyramids have stood for 4,500 years — their "ruin" is not collapse
    // but the stripping of the white Tura casing for Cairo's builders. So the
    // giza scene handles its own ruin form: bare weathered core stone, no gold
    // caps, and Khafre keeping the famous casing remnant at his tip.
    group.userData.selfRuined = true;
    const frac = buildFrac ?? 1;
    // Khufu's famous EIGHT faces: each side is very slightly concave (a crease
    // down the centre, visible from the air in raking light — the Captain's
    // photo). Built as a custom pyramid whose base-edge midpoints are pulled
    // inward; flat shading turns each half-face at its own angle to the sun.
    const concavePyramid = (half: number, h: number, inset: number): THREE.BufferGeometry => {
      const A = [0, h, 0];
      const corners = [
        [half, 0, half], [half, 0, -half], [-half, 0, -half], [-half, 0, half],
      ];
      const pos: number[] = [];
      const uv: number[] = [];
      for (let i = 0; i < 4; i++) {
        const c1 = corners[i];
        const c2 = corners[(i + 1) % 4];
        const m = [((c1[0] + c2[0]) / 2) * (1 - inset), 0, ((c1[2] + c2[2]) / 2) * (1 - inset)];
        pos.push(...c1, ...m, ...A, ...m, ...c2, ...A); // two half-faces per side
        uv.push(0, 0, 0.5, 0, 0.5, 1, 0.5, 0, 1, 0, 0.5, 1);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      // UVs are REQUIRED: the stripped ruin wears the textured stoneLike
      // material, and a textured glTF primitive with no TEXCOORD_0 fails to
      // compile on a real GPU ("v_texCoord_0 undeclared") — Cesium stopped
      // rendering at Giza after 1356 CE (found 11 Oct 2026; test: modelFiles).
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.computeVertexNormals();
      return g;
    };
    // One pyramid, at a given completion (or as today's stripped ruin).
    const pyramid = (cx: number, cz: number, half: number, h: number, done: boolean, coreFrac: number, capRemnant = false, eightSided = false) => {
      const bodyGeo = eightSided
        ? concavePyramid(half, h, 0.055)
        : undefined;
      if (done && ruined) {
        const bare = new THREE.Mesh(
          bodyGeo ?? new THREE.ConeGeometry(half * Math.SQRT2, h, 4),
          stoneLike({ color: '#c3ad82', flatShading: true }),
        );
        if (!bodyGeo) bare.rotation.y = Math.PI / 4;
        bare.position.set(cx, bodyGeo ? 0 : h / 2, cz);
        group.add(bare);
        if (capRemnant) {
          // Khafre's surviving cap of smooth casing — the plateau's signature.
          const remH = h * 0.24;
          const rem = new THREE.Mesh(
            new THREE.ConeGeometry(half * Math.SQRT2 * 0.24, remH, 4),
            new THREE.MeshStandardMaterial({ color: '#e7dfc9', roughness: 0.7, flatShading: true }),
          );
          rem.rotation.y = Math.PI / 4;
          rem.position.set(cx, h - remH / 2 + 0.01, cz);
          group.add(rem);
        }
      } else if (done) {
        const white = new THREE.Mesh(
          bodyGeo ?? new THREE.ConeGeometry(half * Math.SQRT2, h, 4),
          new THREE.MeshStandardMaterial({ color: '#efe9d8', roughness: 0.72, flatShading: true }),
        );
        if (!bodyGeo) white.rotation.y = Math.PI / 4;
        white.position.set(cx, bodyGeo ? 0 : h / 2, cz);
        group.add(white);
        // The (conjectural) gilded cap sits PROUD of the casing (radius 15% over the
        // surface line) so its faces never share a plane with the white stone
        // beneath — coplanar faces were z-fighting into interlaced stripes.
        const capH = h * 0.13;
        const cap = new THREE.Mesh(new THREE.ConeGeometry(half * Math.SQRT2 * 0.15, capH, 4), GOLD);
        cap.rotation.y = Math.PI / 4;
        cap.position.set(cx, h - capH / 2 + 0.02, cz);
        group.add(cap);
      } else {
        const cf = Math.max(0, Math.min(1, coreFrac));
        if (cf <= 0.01) return;
        const steps = 6;
        const built = Math.max(1, Math.round(steps * cf));
        for (let i = 0; i < built; i++) {
          const t = i / steps;
          const w = 2 * half * (1 - t * 0.9);
          group.add(block(w, (h / steps) * 1.02, w, cx, (h / steps) * (i + 0.5), cz, i % 2 ? '#c9b487' : '#c2ad78'));
        }
        // A mud-brick construction ramp up one face while it rises.
        group.add(block(1.8, h * cf * 0.5, half * 1.7, cx, h * cf * 0.24, cz + half * 0.95, '#b0905a'));
      }
    };
    // PLAN-CALIBRATED PLATEAU. Khufu is the origin used by the Workshop's red
    // crosshair. The other centres are real approximate offsets from it:
    // Khafre ~326 m west / 344 m south; Menkaure ~576 m west / 766 m south;
    // the Sphinx ~326 m east / 433 m south. With Khufu's 230 m base represented
    // by 10 model units, one unit is ~23 m. The old neat row put both smaller
    // pyramids hundreds of metres north of their satellite footprints.
    // Dimensions use an explicit ~23 m/model-unit scale:
    // Khufu 230.3 × 146.5 m; Khafre 215.5 × 143.5 m;
    // Menkaure ~103.4 × 65.5 m. The earlier heights (especially Menkaure) were
    // dramatic guesses and made the family read almost evenly sized.
    pyramid(0, 0, 5.0, 6.37, frac >= 0.55, (frac - 0.15) / 0.4, false, true); // Khufu — the Great Pyramid, 8-faced
    pyramid(-14.2, 15.0, 4.68, 6.24, frac >= 0.8, (frac - 0.45) / 0.35, true); // Khafre (keeps his casing cap)
    pyramid(-25.0, 33.3, 2.25, 2.85, frac >= 0.98, (frac - 0.7) / 0.28); // Menkaure

    // The AHRAMAT BRANCH — the lost Nile arm (identified 2024) that hugged the
    // desert edge ~1 km east of the plateau while the pyramids rose, serving
    // the valley-temple harbours. A meandering course, not a plank — and in
    // the RUIN phase it is gone entirely, because it silted up: exactly why
    // today's satellite imagery shows desert there.
    if (!ruined) {
      const bend = (z: number) => 38.5 + Math.sin(z * 0.11) * 2.6 + Math.sin(z * 0.031 + 1.7) * 1.8;
      const riverPts: THREE.Vector3[] = [];
      // Runs well beyond the plateau both ways (~±150 units ≈ ±3.4 km) so the
      // Nile reads as a river crossing the valley, not a stub beside the pyramids.
      for (let z = -150; z <= 150; z += 5) riverPts.push(new THREE.Vector3(bend(z), 0, z));
      const course = new THREE.CatmullRomCurve3(riverPts);
      const water = new THREE.Mesh(
        new THREE.TubeGeometry(course, 140, 3.2, 6, false),
        new THREE.MeshStandardMaterial({ color: '#3f7fa8', roughness: 0.32, metalness: 0.05 }),
      );
      water.scale.y = 0.03; // a ribbon lying on the land, not a pipe
      water.position.y = 0.05;
      water.userData.noShadow = true; // never part of the fit box
      group.add(water);
      const banks = new THREE.Mesh(
        new THREE.TubeGeometry(course, 140, 4.8, 6, false),
        new THREE.MeshStandardMaterial({ color: '#7d8a56', roughness: 0.95 }),
      );
      banks.scale.y = 0.014; // the green floodplain fringe
      banks.position.y = 0.03;
      banks.userData.noShadow = true;
      group.add(banks);
      // The harbour canal cut west from the river to the Sphinx's valley temples.
      const canal = new THREE.CatmullRomCurve3([
        new THREE.Vector3(bend(20), 0, 20),
        new THREE.Vector3(28, 0, 19.5),
        new THREE.Vector3(19.5, 0, 19),
      ]);
      const spur = new THREE.Mesh(
        new THREE.TubeGeometry(canal, 16, 1.0, 6, false),
        new THREE.MeshStandardMaterial({ color: '#3f7fa8', roughness: 0.32 }),
      );
      spur.scale.y = 0.05;
      spur.position.y = 0.05;
      spur.userData.noShadow = true;
      group.add(spur);
    }
    // The Great Sphinx is NO LONGER drawn in the flat plateau model: baked here
    // at (14.2, 0, 18.8) she floated ~20 m up, because the whole model clamps to
    // the ground at ONE point (the pyramids, up on the plateau) while her hollow
    // sits lower to the SE. She now stands as her own ground-clamped model at her
    // true coordinates (globeModels PLACEMENTS), so she foots the real terrain.
    // --- The mortuary complex: Khafre's mortuary temple, his causeway up to the
    //     pyramid, and Khufu's perimeter wall — raised once the plateau is well
    //     advanced. (The Sphinx enclosure + valley temple went with the Sphinx —
    //     they belong on her lower ground; the modeller adds them there next.) ---
    if (frac >= 0.7) {
      const templeMat = ruined ? '#b6a075' : '#c7ac7e';
      // Khafre's mortuary temple at his pyramid's east face.
      group.add(block(2.8, 1.1, 3.2, -8.4, 0.55, 15.0, templeMat));
      // The covered causeway climbing from the valley temple to the mortuary temple.
      // Laid ON the ground (it was a 0.85-unit beam 0.6 up, ~14 m in the air on the
      // globe — the Captain's floating dark bar, 15 Oct 2026).
      group.add(strut(new THREE.Vector3(15.4, 0.04, 21.6), new THREE.Vector3(-7.4, 0.04, 15.2), 0.2, stoneMat(templeMat)));
      // Khufu's rectangular enclosure (perimeter) wall around the Great Pyramid.
      const eW = 6.6;
      // A low, thin wall (it was 0.5 × 0.8 units — an 18 m-high dark frame).
      for (const [w, d, x, z] of [[2 * eW, 0.15, 0, eW], [2 * eW, 0.15, 0, -eW], [0.15, 2 * eW, eW, 0], [0.15, 2 * eW, -eW, 0]] as const)
        group.add(block(w, 0.3, d, x, 0.15, z, templeMat));
    }
  } else if (model === 'buckingham') {
    // Buckingham Palace — the symmetrical East Front (Aston Webb's 1913
    // Portland-stone refacing, the facade the crowds see): a long three-storey
    // range of regular window bays, slightly projecting end pavilions and a
    // central projecting bay crowned by a triangular pediment over the famous
    // balcony, behind forecourt railings with the Victoria Memorial before the
    // gates. Front = local +Z = the East Front (the fit turns +Z to face east).
    ground = '#41562f';
    // Pale, cool Portland stone (not cream) — a touch of blue-grey to fight the
    // warm procedural texture; graded subtly down the storeys.
    const gLo = '#9aa6a8'; // rusticated ground floor
    const gMid = '#abb6b6'; // principal (first) floor
    const gTop = '#a2adad'; // attic storey
    const trim = '#c2ccc9'; // cornices, balustrade, dressings
    const roofC = '#6b6f79'; // grey lead roof behind the balustrade
    const win = '#2b333d';
    const W = 30; // the long East Front (footprint maps to ~108 m)
    const s1 = 2.1, s2 = 2.3, s3 = 1.7; // storey heights
    const D = 6;
    const eaves = s1 + s2 + s3;
    // A projecting bay (end pavilions + centre) — its own stone body proud of
    // the main range, with a cornice, so the facade has real relief.
    const bayFace = (cx: number, bw: number, proj: number) => {
      const z = proj / 2;
      group.add(block(bw, eaves, D + proj, cx, eaves / 2, z, gMid));
      group.add(block(bw + 0.4, 0.34, D + proj + 0.4, cx, eaves + 0.17, z, trim)); // its cornice
      return D / 2 + proj + 0.02; // the front plane of this bay's windows
    };
    // Window bays across a face plane, over the three storeys.
    const bays = (x0: number, x1: number, n: number, zFace: number, ww = 0.85) => {
      for (let i = 0; i < n; i++) {
        const wx = x0 + (i + 0.5) * ((x1 - x0) / n);
        group.add(block(ww, 1.15, 0.14, wx, 0.95, zFace, win)); // ground
        group.add(block(ww, 1.3, 0.14, wx, s1 + 0.95, zFace, win)); // first (tall)
        group.add(block(ww, 0.95, 0.14, wx, s1 + s2 + 0.75, zFace, win)); // attic
      }
    };
    // The three storeys of the long main range.
    group.add(block(W, s1, D, 0, s1 / 2, 0, gLo));
    group.add(block(W, 0.26, D + 0.28, 0, s1 + 0.13, 0, trim)); // ground string course
    group.add(block(W, s2, D, 0, s1 + s2 / 2, 0, gMid));
    group.add(block(W, s3, D, 0, s1 + s2 + s3 / 2, 0, gTop));
    group.add(block(W + 0.5, 0.4, D + 0.5, 0, eaves + 0.2, 0, trim)); // main cornice
    group.add(block(W - 2.5, 1.1, D - 1.8, 0, eaves + 0.55, 0, roofC)); // lead roof mass
    // Balustraded parapet along the roofline.
    for (let i = 0; i <= 32; i++) {
      const bx = -W / 2 + i * (W / 32);
      group.add(block(0.15, 0.5, 0.15, bx, eaves + 0.6, D / 2 - 0.1, trim));
    }
    // Window bays down the long range (skip the centre and ends — bays sit there).
    const zMain = D / 2 + 0.02;
    bays(-W / 2 + 0.9, -6.5, 6, zMain);
    bays(6.5, W / 2 - 0.9, 6, zMain);
    // Projecting end pavilions.
    const pw = 3.6, pProj = 0.7;
    for (const sx of [-1, 1] as const) {
      const zf = bayFace(sx * (W / 2 - pw / 2), pw, pProj);
      bays(sx * (W / 2 - pw / 2) - pw / 2 + 0.5, sx * (W / 2 - pw / 2) + pw / 2 - 0.5, 2, zf);
    }
    // Central projecting bay with pediment + balcony + the great door.
    const cbw = 6.4, cProj = 0.9;
    const czf = bayFace(0, cbw, cProj);
    bays(-cbw / 2 + 0.7, cbw / 2 - 0.7, 3, czf);
    // The arched tunnel under the balcony — the Grand Entrance through to the
    // quadrangle (where the family appear on state occasions, on the balcony above).
    group.add(block(1.9, 1.6, 0.7, 0, 0.8, czf - 0.15, '#241d15')); // the tunnel opening
    const archHead = new THREE.Mesh(new THREE.CircleGeometry(0.95, 20, 0, Math.PI), new THREE.MeshStandardMaterial({ color: '#241d15', side: THREE.DoubleSide }));
    archHead.position.set(0, 1.6, czf + 0.02);
    group.add(archHead);
    group.add(block(2.3, 0.22, 0.24, 0, 2.55, czf + 0.05, trim)); // impost band under the balcony
    group.add(block(3.6, 0.28, 0.8, 0, s1 + 0.35, D / 2 + cProj + 0.35, trim)); // balcony slab
    for (let i = 0; i <= 8; i++) group.add(block(0.1, 0.5, 0.1, -1.7 + i * 0.425, s1 + 0.7, D / 2 + cProj + 0.62, trim)); // balustrade
    // The triangular pediment crowning the central bay.
    const pedShape = new THREE.Shape();
    pedShape.moveTo(-cbw / 2, 0); pedShape.lineTo(cbw / 2, 0); pedShape.lineTo(0, 1.9); pedShape.closePath();
    const pedMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(pedShape, { depth: 0.6, bevelEnabled: false }), stoneMat(trim));
    pedMesh.position.set(0, eaves + 0.35, D / 2 + cProj - 0.6);
    group.add(pedMesh);
    // --- The three further ranges that close the QUADRANGLE behind the East
    //     Front, around the central courtyard (the palace is a hollow square). ---
    const backZ = -16;
    const wingMass = (x: number, z: number, w: number, d: number) => {
      group.add(block(w, s1, d, x, s1 / 2, z, gLo));
      group.add(block(w, s2, d, x, s1 + s2 / 2, z, gMid));
      group.add(block(w, s3, d, x, s1 + s2 + s3 / 2, z, gTop));
      group.add(block(w + 0.4, 0.36, d + 0.4, x, eaves + 0.18, z, trim)); // cornice
      group.add(block(w - 1.2, 1.0, d - 1.2, x, eaves + 0.6, z, roofC));   // lead roof
    };
    wingMass(0, backZ - 1, W - 2, 6.5);              // west (back) range — larger and deeper
    for (const sx of [-1, 1] as const) wingMass(sx * (W / 2 - 2.5), (backZ + 2) / 2, 5, Math.abs(backZ) + D); // side wings
    // --- Inner-court detail: window rows on the four courtyard faces. ---
    const courtWin = (x0: number, x1: number, n: number, z: number, ry = 0) => {
      for (let i = 0; i < n; i++) {
        const t = x0 + (i + 0.5) * ((x1 - x0) / n);
        const [px, pz] = ry === 0 ? [t, z] : [z, t];
        for (const [wy, wh] of [[0.95, 1.1], [s1 + 0.95, 1.2], [s1 + s2 + 0.7, 0.9]] as const)
          group.add(block(0.7, wh, 0.12, px, wy, pz, win, ry));
      }
    };
    courtWin(-9.5, 9.5, 7, -3.6);                 // East Front, court side (−Z)
    courtWin(-9.5, 9.5, 7, backZ + 2.2, 0);       // back range, court side (+Z)
    for (const sx of [-1, 1] as const) courtWin(backZ + 2.6, -3.4, 5, sx * (W / 2 - 5.1), Math.PI / 2); // side wings, court sides
    // --- A more complex roofscape: ranked chimney-stacks and dormers. ---
    for (const [rz, rw] of [[D / 2 - 0.6, W - 3], [backZ - 1, W - 3]] as const)
      for (let i = 0; i <= 6; i++) group.add(block(0.5, 1.1, 0.5, -rw / 2 + i * (rw / 6), eaves + 1.2, rz, '#8a7f74')); // chimney rows
    for (let i = 0; i < 6; i++) { // dormer windows on the front roof
      const dx = -W / 2 + 3 + i * ((W - 6) / 5);
      group.add(block(0.8, 0.7, 0.5, dx, eaves + 0.7, D / 2 - 0.5, gTop));
      group.add(block(0.5, 0.45, 0.14, dx, eaves + 0.75, D / 2 - 0.2, win));
    }
    // Forecourt railings with a central gate gap and stone gate piers.
    const railZ = D / 2 + 5;
    for (let i = 0; i <= 30; i++) {
      const gx = -W / 2 + i * (W / 30);
      if (Math.abs(gx) < 2.2) continue;
      group.add(block(0.1, 1.6, 0.1, gx, 0.8, railZ, '#20242a'));
    }
    group.add(block(W, 0.16, 0.14, 0, 1.55, railZ, '#20242a')); // rail top
    for (const sx of [-1, 1] as const) group.add(block(0.7, 2.2, 0.7, sx * 2.4, 1.1, railZ, gTop)); // gate piers
    // The Victoria Memorial, centred on the axis in its circular roundabout: a
    // fountain basin ringing the white marble plinth, column and gilded Victory.
    const memZ = railZ + 1.8;
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 3.1, 0.6, 28), stoneLike({ color: trim }));
    basin.position.set(0, 0.3, memZ);
    group.add(basin);
    const water = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.5, 28), new THREE.MeshStandardMaterial({ color: '#3f6f86', roughness: 0.3, metalness: 0.1 }));
    water.position.set(0, 0.42, memZ);
    water.userData.noShadow = true;
    group.add(water);
    group.add(block(2.2, 1.7, 2.2, 0, 0.85, memZ, trim)); // marble plinth
    const vcol = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 2.2, 12), stoneLike({ color: trim }));
    vcol.position.set(0, 2.8, memZ);
    group.add(vcol);
    const vic = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), GOLD);
    vic.position.set(0, 4.1, memZ);
    group.add(vic);
  } else if (model === 'st-pauls-site') {
    // St Paul's through time: Old St Paul's, then Wren's on its OSM plan (stPaulsSite.ts).
    ground = buildStPaulsSite(group, stPaulsYear(buildFrac));
  } else if (model === 'tower-of-london-site') {
    // The Tower of London through time on its OSM plan (towerOfLondonSite.ts).
    ground = buildTowerOfLondonSite(group, towerOfLondonYear(buildFrac));
  } else if (model === 'tower-bridge-site') {
    // Tower Bridge on its OSM plan (towerBridgeSite.ts).
    ground = buildTowerBridgeSite(group, towerBridgeStage(buildFrac));
  } else if (model === 'buckingham-site') {
    // Buckingham Palace through time, on the real plan (buckinghamSite.ts).
    ground = buildBuckinghamSite(group, buckinghamStage(buildFrac));
  } else if (model === 'westminster-site') {
    // The whole palace through time, on the real plan (westminsterSite.ts).
    ground = buildWestminsterSite(group, westminsterStage(buildFrac));
  } else if (model === 'westminster') {
    // The Palace of Westminster (Houses of Parliament) — Barry & Pugin's long
    // Perpendicular-Gothic river frontage. The Captain's brief: the two towers
    // are the north tower (Elizabeth Tower, Big Ben) and the south tower
    // (Victoria Tower, the Sovereign's Entrance); three inner courtyards; and
    // the river front is THREE tiers, of which the upper two are double height.
    // Front = local +Z = the river (east) front.
    //
    // ORIENTATION, read off the Captain's annotated plan view (Google Maps) —
    // do NOT re-derive it: both great towers stand on the WEST (landward) face,
    // at the north-west and south-west corners. An earlier pass put them on the
    // river front, which is wrong: the river frontage runs UNBROKEN past them,
    // and that regularity is its whole character. The west front is the
    // irregular, historic one — Victoria Tower, Old Palace Yard, St Stephen's
    // Porch, Westminster Hall, New Palace Yard, then Elizabeth Tower.
    //
    // Everything here is laid out in REAL METRES through M(). The fit table
    // scales this model's 38.35-unit footprint to 265 m, so one unit is 6.91 m
    // and M() puts every dimension on the real building. The previous pass was
    // built by eye and came out ~1.5x overscale — a 37 m eaves line and an
    // 18 m-square Elizabeth Tower — which is why it read as a castle keep
    // rather than a long, low palace.
    const M = (metres: number) => metres / 6.91;
    ground = '#3f5138';
    // Anston limestone on the fleet's cathedral palette, GRADED worn-dark at
    // ground level to paler high up so the walls never read as one flat beige
    // (the single flat tone was what made this model look like timber).
    const stoneLo = '#b3a789';
    const stone = '#c3b79a';
    const stoneHi = '#cfc4a8';
    const trim = '#dbd2b9';
    const roof = '#6e7377';    // lead and slate
    const glass = '#2f3742';
    const gold = '#d8c37a';
    const ironCrest = new THREE.MeshStandardMaterial({ color: '#2b2f33', metalness: 0.5, roughness: 0.6 });
    const roofMat = stoneLike({ color: roof, flatShading: true });
    /** A square pyramid roof. The 45-degree turn is baked into the GEOMETRY,
     * not applied to the mesh: a rotated mesh keeps its unrotated bounding box
     * and Box3 then inflates it by root-2, and that phantom width was setting
     * this model fit footprint (40.2u for a 38.35u palace, shrinking the whole
     * building on the globe to make room for a roof that was never there). */
    const pyramid = (r: number, h: number, x: number, y: number, z: number): THREE.Mesh => {
      const g = new THREE.ConeGeometry(r, h, 4);
      g.rotateY(Math.PI / 4);
      const mesh = new THREE.Mesh(g, roofMat);
      mesh.position.set(x, y, z);
      return mesh;
    };
    /** A cached-geometry box, for the pieces this model repeats in the hundreds
     * — cresting spikes, facade bays, buttresses, pinnacles. They come in a
     * handful of distinct sizes, so sharing the geometry keeps the exported
     * glb near its old weight instead of quadrupling it. */
    const cellGeo = new Map<string, THREE.BoxGeometry>();
    const cell = (
      w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material, ry = 0,
    ): THREE.Mesh => {
      const key = `${w.toFixed(3)}:${h.toFixed(3)}:${d.toFixed(3)}`;
      let g = cellGeo.get(key);
      if (!g) {
        g = new THREE.BoxGeometry(w, h, d);
        cellGeo.set(key, g);
      }
      const m = new THREE.Mesh(g, mat);
      m.position.set(x, y, z);
      m.rotation.y = ry;
      return m;
    };
    // --- Plan. The 265 m river frontage runs along X with the two great towers
    //     bracketing it; the palace is 100 m deep, and a front range, a back
    //     range, two end ranges and two cross-ranges enclose THREE courts. ---
    const front = 3;                       // the river-front plane (+Z)
    const halfLen = M(265) / 2;            // 19.18
    const back = front - M(100);           // -11.47
    const midZ = (front + back) / 2;
    const vicW = M(22.6);                  // Victoria Tower is 22.6 m square
    const bigW = M(12.2);                  // Elizabeth Tower is 12.2 m square
    const rangeD = M(27);                  // depth of the front and back ranges
    // The palace is ONE 265 x 100 m rectangle: the towers stand at its river
    // corners and rise out of the end ranges, they are not bolted on outboard
    // of it (which left them visibly detached in plan).
    const mainS = -halfLen;
    const mainN = halfLen;
    const mainW = mainN - mainS;
    const mainCx = 0;
    const eaves = M(22);                   // main parapet
    const eavesLo = M(20);                 // the lesser ranges
    /** A pitched roof with its ridge along X (or along Z when `alongZ`), gable
     * ends, and the ornamental iron cresting that runs every Westminster ridge.
     * Built in a sub-group so the whole thing can be turned as one. */
    const pitched = (
      cx: number, cz: number, hx: number, hz: number, yb: number, rise: number, alongZ = false,
    ) => {
      const g = new THREE.Group();
      const halfRidge = alongZ ? hz : hx;  // half-length along the ridge
      const halfSpan = alongZ ? hx : hz;   // half-span across it
      const slope = Math.hypot(halfSpan, rise) + 0.05;
      const ang = Math.atan2(rise, halfSpan);
      for (const s of [-1, 1] as const) {
        const slab = new THREE.Mesh(
          new THREE.BoxGeometry(2 * halfRidge, 0.14, slope),
          stoneLike({ color: roof, flatShading: true }),
        );
        slab.position.set(0, rise / 2, (s * halfSpan) / 2);
        slab.rotation.x = s * ang;
        g.add(slab);
      }
      const ped = new THREE.Shape();
      ped.moveTo(-halfSpan, 0);
      ped.lineTo(halfSpan, 0);
      ped.lineTo(0, rise);
      ped.lineTo(-halfSpan, 0);
      const pedGeo = new THREE.ExtrudeGeometry(ped, { depth: 0.14, bevelEnabled: false });
      for (const sx of [-1, 1] as const) {
        const p = new THREE.Mesh(pedGeo, stoneMat(stone));
        p.rotation.y = Math.PI / 2;
        p.position.set(sx * halfRidge, 0, 0);
        g.add(p);
      }
      g.add(cell(2 * halfRidge, 0.06, 0.06, 0, rise + 0.04, 0, ironCrest)); // ridge rail
      const n = Math.max(3, Math.round((2 * halfRidge) / 0.5));
      for (let i = 0; i <= n; i++) { // the cresting spikes
        g.add(cell(0.045, 0.24, 0.045, -halfRidge + (2 * halfRidge * i) / n, rise + 0.14, 0, ironCrest));
      }
      g.position.set(cx, yb, cz);
      if (alongZ) g.rotation.y = Math.PI / 2;
      group.add(g);
    };
    /** One range of the palace: walls, eaves band, an embattled parapet, and
     * the pitched roof rising BEHIND the parapet — without it the roofs read
     * as one dark mass swallowing the stone from every airborne angle. */
    const range = (
      cx: number, cz: number, w: number, d: number, h: number, rise: number, alongZ = false,
    ) => {
      group.add(block(w, h, d, cx, h / 2, cz, stone));
      group.add(block(w + 0.06, M(4), d + 0.06, cx, M(2), cz, stoneLo));  // worn ground course
      group.add(block(w + 0.14, 0.2, d + 0.14, cx, h + 0.07, cz, trim)); // eaves band
      const ph = M(3.5);
      const py = h + 0.17 + ph / 2;
      for (const s of [-1, 1] as const) {
        group.add(block(w + 0.18, ph, 0.09, cx, py, cz + s * (d / 2 + 0.045), trim));
        group.add(block(0.09, ph, d + 0.18, cx + s * (w / 2 + 0.045), py, cz, trim));
      }
      pitched(cx, cz, w / 2 - 0.05, d / 2 - 0.05, h + 0.17, rise, alongZ);
    };
    /** A run of buttresses with pinnacles along one wall — the vertical rhythm
     * that makes the palace read as Perpendicular Gothic rather than a slab.
     * `n` bays between `a` and `b` on the axis given by `alongZ`. */
    const buttresses = (a: number, b: number, fixed: number, h: number, n: number, alongZ = false) => {
      const span = (b - a) / n;
      for (let i = 0; i <= n; i++) {
        const u = a + span * i;
        const [x, z] = alongZ ? [fixed, u] : [u, fixed];
        const [bw2, bd2] = alongZ ? [0.26, 0.22] : [0.22, 0.26];
        group.add(cell(bw2, h + 0.24, bd2, x, (h + 0.24) / 2, z, stoneMat(trim)));
        if (i % 2 === 0) { // a pinnacle on every OTHER buttress, not a palisade
          group.add(cell(0.19, 0.44, 0.19, x, h + 0.5, z, stoneMat(trim)));
          group.add(cell(0.11, 0.13, 0.11, x, h + 0.79, z, stoneMat(gold)));
        }
        if (i === n) continue;
        // Two tiers of glazing in the bay between, so the wall reads as wall.
        const v = u + span / 2;
        const [wx, wz] = alongZ ? [fixed, v] : [v, fixed];
        const [ww, wd] = alongZ ? [0.07, span * 0.5] : [span * 0.5, 0.07];
        group.add(cell(ww, h * 0.3, wd, wx, h * 0.28, wz, stoneMat(glass)));
        group.add(cell(ww, h * 0.34, wd, wx, h * 0.72, wz, stoneMat(glass)));
      }
    };
    range(mainCx, front - rangeD / 2, mainW, rangeD, eaves, M(8));           // river-front range
    range(mainCx, back + rangeD / 2, mainW, rangeD, eavesLo, M(6));          // back range
    const endCx = [mainS + M(27) / 2, mainN - M(27) / 2];
    for (const cx of endCx) range(cx, midZ, M(27), M(100), eavesLo, M(6), true); // the two end ranges
    // The west (back) and the two end elevations get their own buttress rhythm
    // so no face of the palace reads as a blank slab.
    buttresses(mainS + 0.7, mainN - 0.7, back - 0.1, eavesLo, 14);
    for (const s of [-1, 1] as const) buttresses(back + 0.7, front - 0.7, s * (halfLen - 0.12), eavesLo, 5, true);
    // Two cross-ranges divide the interior into THREE courts.
    const inS = endCx[0] + M(27) / 2;
    const inN = endCx[1] - M(27) / 2;
    const crossW = M(20);
    const court = (inN - inS - 2 * crossW) / 3;
    const crossCx = [inS + court + crossW / 2, inS + 2 * court + 1.5 * crossW];
    const courtD = (back + rangeD) - (front - rangeD);
    for (const cx of crossCx) range(cx, midZ, crossW, Math.abs(courtD) + 0.6, eavesLo, M(8), true);
    // --- The river front: THREE tiers, a low ground storey under two DOUBLE-
    //     HEIGHT upper storeys, banded by string courses and divided by
    //     buttresses that carry pinnacles above the parapet. This sits ON the
    //     wall plane (the previous pass floated the whole facade 7.9 m clear of
    //     the building, so the tiers the Captain asked for read as a screen). ---
    const t1 = M(5.5);   // top of the low ground storey
    const t2 = M(13.5);  // top of the first double-height storey
    for (const sy of [t1, t2]) group.add(block(mainW + 0.1, 0.16, 0.16, mainCx, sy, front + 0.06, trim));
    const bays = 28;
    const step = mainW / bays;
    for (let i = 0; i <= bays; i++) {
      const x = mainS + i * step;
      group.add(cell(0.16, eaves + 0.3, 0.26, x, (eaves + 0.3) / 2, front + 0.1, stoneMat(trim))); // buttress
      group.add(cell(0.2, 0.5, 0.2, x, eaves + 0.62, front + 0.1, stoneMat(trim)));       // pinnacle
      group.add(cell(0.13, 0.16, 0.13, x, eaves + 0.93, front + 0.1, stoneMat(gold)));    // its finial
      if (i === bays) continue;
      const wx = x + step / 2;
      group.add(cell(step * 0.5, t1 - M(1.5), 0.08, wx, (t1 + M(1.5)) / 2 - M(0.4), front + 0.04, stoneMat(glass)));
      group.add(cell(step * 0.56, (t2 - t1) * 0.78, 0.08, wx, (t1 + t2) / 2 + M(0.6), front + 0.04, stoneMat(glass)));
      group.add(cell(step * 0.56, (eaves - t2) * 0.78, 0.08, wx, (t2 + eaves) / 2 + M(0.4), front + 0.04, stoneMat(glass)));
    }
    // The river terrace running the length of the front.
    // The terrace must stay INSIDE the 265 m frontage — run it wider and it,
    // not the palace, becomes the fit footprint, and the whole building is
    // scaled down on the globe to make room for a strip of paving.
    group.add(block(mainW - M(8), 0.34, M(13), mainCx, 0.17, front + M(6.5), stoneLo));
    group.add(block(mainW - M(8), 0.26, 0.2, mainCx, 0.3, front + M(13), trim)); // embankment lip
    for (let i = -5; i <= 5; i++) {
      group.add(block(0.16, 0.4, 0.16, mainCx + i * 3, 0.34, front + M(12.4), '#3a3a3a')); // bollards
    }
    // --- Elizabeth Tower (Big Ben) at the NORTH-WEST corner: 12.2 m square,
    //     96 m. Read off the Captain's plan view: both great towers stand on
    //     the WEST (landward) face, NOT on the river front. The river frontage
    //     runs unbroken past them, which is exactly its character. ---
    const bx = halfLen - bigW / 2;
    const bz = back + bigW / 2;
    group.add(block(bigW + 0.24, M(6), bigW + 0.24, bx, M(3), bz, stoneLo)); // plinth
    group.add(block(bigW, M(62), bigW, bx, M(31), bz, stoneHi));               // shaft
    for (let i = 1; i <= 4; i++) {
      group.add(block(bigW + 0.1, 0.12, bigW + 0.1, bx, M(6 + i * 11), bz, trim)); // string courses
    }
    const clockY = M(55);
    const dial = M(7);
    const clockFace = (dx: number, dz: number, ry: number) => {
      group.add(block(dial + 0.14, dial + 0.14, 0.06, bx + dx * 1.02, clockY, bz + dz * 1.02, gold, ry)); // gilt surround
      group.add(block(dial, dial, 0.05, bx + dx * 1.06, clockY, bz + dz * 1.06, '#f2ecd6', ry));          // dial
      group.add(block(dial * 0.34, 0.05, 0.05, bx + dx * 1.12, clockY + 0.06, bz + dz * 1.12, '#1c1c1c', ry));
      group.add(block(0.05, dial * 0.28, 0.05, bx + dx * 1.12, clockY - 0.03, bz + dz * 1.12, '#1c1c1c', ry));
    };
    clockFace(0, bigW / 2, 0);
    clockFace(0, -bigW / 2, 0);
    clockFace(bigW / 2, 0, Math.PI / 2);
    clockFace(-bigW / 2, 0, Math.PI / 2);
    group.add(block(bigW + 0.22, M(8), bigW + 0.22, bx, M(66), bz, stoneLo)); // belfry stage
    for (let i = 0; i < 3; i++) { // the belfry louvres on each face
      for (const [dx, dz, ry] of [[0, 1, 0], [0, -1, 0], [1, 0, Math.PI / 2], [-1, 0, Math.PI / 2]] as const) {
        group.add(block(bigW * 0.22, M(5), 0.05, bx + dx * (bigW / 2 + 0.13) + (dz !== 0 ? (i - 1) * bigW * 0.28 : 0),
          M(66), bz + dz * (bigW / 2 + 0.13) + (dx !== 0 ? (i - 1) * bigW * 0.28 : 0), glass, ry));
      }
    }
    for (const cx of [-1, 1] as const) for (const cz of [-1, 1] as const) { // corner pinnacles
      group.add(block(0.24, M(14), 0.24, bx + cx * (bigW / 2 + 0.11), M(73), bz + cz * (bigW / 2 + 0.11), trim));
    }
    group.add(pyramid(bigW * 0.62, M(23), bx, M(81.5), bz));
    const efin = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), GOLD);
    efin.position.set(bx, M(95), bz);
    group.add(efin);
    // --- Victoria Tower at the SOUTH-WEST corner: 22.6 m square, 98.5 m. Its
    //     Sovereign's Entrance opens WEST onto Old Palace Yard — which is why
    //     it belongs on this face and not the river. ---
    const vx = -halfLen + vicW / 2;
    const vz = back + vicW / 2;
    group.add(block(vicW + 0.3, M(7), vicW + 0.3, vx, M(3.5), vz, stoneLo)); // base
    group.add(block(vicW, M(75), vicW, vx, M(37.5), vz, stoneHi));            // great shaft
    for (let i = 1; i <= 5; i++) {
      group.add(block(vicW + 0.12, 0.14, vicW + 0.12, vx, M(7 + i * 12), vz, trim)); // string courses
    }
    // The Sovereign's Entrance archway at its foot, and the stacked windows above.
    group.add(block(vicW * 0.36, M(13), 0.12, vx, M(7), vz - vicW / 2 - 0.05, glass));
    group.add(block(vicW * 0.44, M(1.4), 0.16, vx, M(14), vz - vicW / 2 - 0.05, trim));
    for (let i = 0; i < 4; i++) {
      for (const s of [-1, 1] as const) {
        group.add(block(vicW * 0.2, M(9), 0.1, vx + s * vicW * 0.24, M(24 + i * 13), vz - vicW / 2 - 0.05, glass));
      }
    }
    group.add(block(vicW + 0.28, M(7), vicW + 0.28, vx, M(78.5), vz, stoneLo)); // parapet stage
    for (const cx of [-1, 1] as const) for (const cz of [-1, 1] as const) { // corner turrets
      group.add(block(0.44, M(15), 0.44, vx + cx * (vicW / 2 - 0.06), M(82), vz + cz * (vicW / 2 - 0.06), trim));
      group.add(pyramid(0.34, M(6), vx + cx * (vicW / 2 - 0.06), M(92), vz + cz * (vicW / 2 - 0.06)));
    }
    group.add(pyramid(vicW * 0.6, M(11), vx, M(87.5), vz));
    group.add(block(0.08, M(13), 0.08, vx, M(97), vz, '#3a3a3a')); // flagpole
    // --- The Central Tower: the octagonal lantern spire over the Central
    //     Lobby, standing free in the middle court as the real one stands over
    //     the palace's cross-axis. 91 m to the finial. ---
    const ccx = crossCx[0] + (crossCx[1] - crossCx[0]) / 2;
    group.add(block(M(18), M(45), M(18), ccx, M(22.5), midZ, stoneLo));
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      group.add(block(M(6), M(16), 0.1, ccx + dx * (M(9) + 0.05), M(32), midZ + dz * (M(9) + 0.05), glass,
        dx !== 0 ? Math.PI / 2 : 0));
    }
    group.add(block(M(20), M(2), M(20), ccx, M(46), midZ, trim));
    const cs = new THREE.Mesh(
      new THREE.ConeGeometry(M(11), M(38), 8),
      stoneLike({ color: roof, flatShading: true }),
    );
    cs.position.set(ccx, M(66), midZ);
    group.add(cs);
    const cfin = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), GOLD);
    cfin.position.set(ccx, M(89), midZ);
    group.add(cfin);
    // --- Westminster Hall: the surviving medieval hall (1097; its hammerbeam
    //     roof 1393), 73 x 21 m under ONE unbroken steep roof, standing on the
    //     WEST side north of centre and projecting clear of the back range.
    //     With the two towers it makes the west front the palace's irregular,
    //     historic face — the river front is the regular one. ---
    const hallW = M(73);
    const hallD = M(21);
    const hallCx = M(34);
    const hallCz = back - M(4);
    const hallH = M(19);
    group.add(block(hallW, hallH, hallD, hallCx, hallH / 2, hallCz, stone));
    group.add(block(hallW + 0.06, M(4), hallD + 0.06, hallCx, M(2), hallCz, stoneLo)); // worn ground course
    group.add(block(hallW + 0.16, 0.18, hallD + 0.16, hallCx, hallH + 0.07, hallCz, trim));
    pitched(hallCx, hallCz, hallW / 2, hallD / 2, hallH + 0.16, M(13)); // the great steep roof
    // Its buttresses and the tall traceried windows between them, both flanks.
    for (let i = 0; i <= 9; i++) {
      const x = hallCx - hallW / 2 + (hallW * i) / 9;
      for (const s of [-1, 1] as const) {
        const z = hallCz + s * (hallD / 2 + 0.07);
        group.add(cell(0.2, hallH + 0.22, 0.2, x, (hallH + 0.22) / 2, z, stoneMat(trim)));
        group.add(cell(0.15, 0.38, 0.15, x, hallH + 0.4, z, stoneMat(trim)));
        if (i === 9) continue;
        group.add(cell(hallW / 22, hallH * 0.46, 0.06, x + hallW / 18, hallH * 0.6, z, stoneMat(glass)));
      }
    }
    // The great north window and the door onto New Palace Yard.
    group.add(block(0.07, hallH * 0.4, hallD * 0.52, hallCx + hallW / 2 + 0.04, hallH * 0.62, hallCz, glass));
    group.add(block(0.09, hallH * 0.3, hallD * 0.26, hallCx + hallW / 2 + 0.05, hallH * 0.15, hallCz, trim));
    // St Stephen's Porch, linking the Hall's south end into the palace.
    const porchH = M(15);
    const porchCx = hallCx - hallW / 2 - M(8);
    group.add(block(M(16), porchH, M(15), porchCx, porchH / 2, back - M(2), stone));
    pitched(porchCx, back - M(2), M(8), M(7.5), porchH + 0.12, M(8));
    // New Palace Yard (north, at Big Ben's foot) and Old Palace Yard (south, at
    // Victoria Tower's) — the two open forecourts the west front looks onto.
    for (const [yx, yw] of [[M(107), M(44)], [M(-70), M(66)]] as const) {
      group.add(block(yw, 0.12, M(22), yx, 0.06, back - M(12), '#9c9a93'));    // paving
      group.add(block(yw, 0.34, 0.1, yx, 0.17, back - M(23), trim));           // boundary wall
      for (let i = 0; i < 5; i++) {
        group.add(cell(0.1, 0.5, 0.1, yx - yw / 2 + (yw * i) / 4, 0.25, back - M(23), stoneMat(trim)));
      }
    }
    // --- The lesser turrets around the courts, which with the three great
    //     towers make up the palace's family of spires. ---
    const minorTower = (x: number, z: number, w: number, h: number) => {
      group.add(block(w, h, w, x, h / 2, z, stone));
      group.add(block(w + 0.16, 0.2, w + 0.16, x, h + 0.1, z, trim));
      for (const cx of [-1, 1] as const) for (const cz of [-1, 1] as const) {
        group.add(block(0.16, 0.6, 0.16, x + cx * (w / 2 + 0.04), h + 0.42, z + cz * (w / 2 + 0.04), trim));
      }
      group.add(pyramid(w * 0.7, M(14), x, h + M(8), z));
      const fin = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), GOLD);
      fin.position.set(x, h + M(16), z);
      group.add(fin);
    };
    // The river-front corner pavilions — the Speaker's House at the north end
    // and the Royal Court at the south, both labelled on the Captain's plan.
    // (The back corners now carry the two great towers, so no turrets there.)
    for (const cx of endCx) minorTower(cx, front - rangeD / 2, M(15), M(40));
    minorTower(ccx, back + rangeD / 2, M(13), M(34));                              // back centre turret
    for (const cx of crossCx) minorTower(cx, front - rangeD / 2, M(12), M(32));    // river-front turrets
  } else if (model === 'london-eye') {
    // The London Eye — a giant cantilevered observation wheel: a steel rim on
    // spokes, glass passenger capsules around it, held out over the Thames on an
    // A-frame. Stands upright, facing the river.
    ground = '#3f5138';
    const steelMat = new THREE.MeshStandardMaterial({ color: '#dfe4ea', metalness: 0.6, roughness: 0.35 });
    const podMat = new THREE.MeshStandardMaterial({ color: '#bfe0ff', metalness: 0.2, roughness: 0.25, transparent: true, opacity: 0.85 });
    // Real proportions: 120 m wheel (R = 11 → ~5.45 m a unit), hub ~70 m up,
    // so the rim's lowest point clears the boarding pier by about a capsule.
    const R = 11;
    const cy = R + 2.3;
    const cableMat = new THREE.MeshStandardMaterial({ color: '#c9ced4', metalness: 0.5, roughness: 0.45 });
    const floorMat = new THREE.MeshStandardMaterial({ color: '#4a5560', metalness: 0.4, roughness: 0.5 });
    // (No stylised river here — on real satellite terrain the actual Thames is
    // already in the imagery; a painted strip only juts out misaligned.)
    const wheel = new THREE.Group();
    // A strut between two points in the wheel's own frame.
    const strut = (a: THREE.Vector3, b: THREE.Vector3, r: number, mat: THREE.Material) => {
      const d = new THREE.Vector3().subVectors(b, a);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 5), mat);
      m.position.copy(a).addScaledVector(d, 0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
      wheel.add(m);
    };
    // --- The rim: a TRIANGULAR TRUSS — two outer chords either side of the
    //     wheel plane and one inner chord, laced with diagonals (the real
    //     Eye's rim is this lattice, not a solid hoop). ---
    const RW = 0.45; // half-width of the truss across the wheel plane
    const Ri = R - 0.85; // inner chord radius
    for (const z of [-RW, RW]) {
      const chord = new THREE.Mesh(new THREE.TorusGeometry(R, 0.12, 6, 96), steelMat);
      chord.position.z = z;
      wheel.add(chord); // upright, in the XY plane
    }
    wheel.add(new THREE.Mesh(new THREE.TorusGeometry(Ri, 0.14, 6, 96), steelMat));
    const NL = 64; // truss panels around the rim
    for (let i = 0; i < NL; i++) {
      const a = (i / NL) * Math.PI * 2;
      const a2 = ((i + 0.5) / NL) * Math.PI * 2;
      const outer = (z: number, t: number) => new THREE.Vector3(Math.cos(t) * R, Math.sin(t) * R, z);
      const inner = new THREE.Vector3(Math.cos(a2) * Ri, Math.sin(a2) * Ri, 0);
      strut(outer(-RW, a), inner, 0.05, steelMat); // zig-zag lacing, both faces
      strut(outer(RW, a), inner, 0.05, steelMat);
      if (i % 2 === 0) strut(outer(-RW, a), outer(RW, a), 0.05, steelMat); // cross ties
    }
    // --- The spindle: a long horizontal axle through the hub, perpendicular to
    //     the wheel, with a flanged hub ring at each end. ---
    const SP = 2.3; // half-length (~25 m spindle)
    const spindleMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, SP * 2 + 0.6, 16), steelMat);
    spindleMesh.rotation.x = Math.PI / 2;
    wheel.add(spindleMesh);
    for (const z of [-SP, SP]) {
      const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.35, 20), steelMat);
      flange.rotation.x = Math.PI / 2;
      flange.position.z = z;
      wheel.add(flange);
    }
    // --- Spoke cables: 32 from each hub ring to the rim's inner chord, so the
    //     wheel is DISHED like a bicycle wheel; the two fans interleave. ---
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      const z = i % 2 === 0 ? -SP : SP;
      strut(new THREE.Vector3(Math.cos(a) * 0.85, Math.sin(a) * 0.85, z), new THREE.Vector3(Math.cos(a) * Ri, Math.sin(a) * Ri, 0), 0.025, cableMat);
    }
    // --- 32 ovoid glass capsules on the OUTSIDE of the rim, each slung between
    //     two mounting rings so it stays level as the wheel turns; the long
    //     axis runs across the wheel plane (they jut out on both faces). ---
    const capGeo = new THREE.SphereGeometry(0.5, 16, 12);
    const floorGeo = new THREE.CylinderGeometry(0.47, 0.47, 1.35, 14, 1, false, -Math.PI * 0.25, Math.PI * 0.5);
    const collarGeo = new THREE.TorusGeometry(0.5, 0.06, 6, 20);
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2 + Math.PI / 64;
      const cx = Math.cos(a) * (R + 0.72);
      const cyy = Math.sin(a) * (R + 0.72);
      const pod = new THREE.Mesh(capGeo, podMat);
      pod.scale.set(0.95, 0.9, 1.55); // egg-shaped: ~8 m long, ~4 m tall
      pod.position.set(cx, cyy, 0);
      wheel.add(pod);
      const floor = new THREE.Mesh(floorGeo, floorMat); // the dark floor pan, always down
      floor.rotation.x = Math.PI / 2;
      floor.position.set(cx, cyy, 0);
      wheel.add(floor);
      for (const z of [-0.62, 0.62]) {
        const collar = new THREE.Mesh(collarGeo, steelMat);
        collar.scale.set(0.82, 0.82, 1);
        collar.position.set(cx, cyy, z);
        wheel.add(collar);
      }
      // the mounting bracket back to the rim's outer chords
      strut(new THREE.Vector3(Math.cos(a) * R, Math.sin(a) * R, 0), new THREE.Vector3(cx, cyy, 0), 0.07, steelMat);
    }
    wheel.position.set(0, cy, 0);
    group.add(wheel);
    // --- The boarding pier: a long deck under the wheel's lowest point, out
    //     over the river (+Z), with a canopy and rails. ---
    group.add(block(15, 0.45, 2.2, 0, 0.55, 1.1, '#7d848b'));               // deck
    for (const x of [-6.5, -3.2, 0, 3.2, 6.5]) group.add(block(0.4, 0.55, 0.4, x, 0.15, 1.1, '#6b7177')); // piles
    group.add(block(9, 0.12, 1.5, 0, 2.05, 2.0, '#e8ecef'));                // canopy over the queue
    for (const x of [-4.2, 4.2]) group.add(block(0.14, 1.3, 0.14, x, 1.4, 2.6, '#bfc5cb'));
    group.add(block(15, 0.08, 0.06, 0, 1.15, 2.18, '#bfc5cb'));             // river-side rail
    // --- Two legs rake up from the land-side foundation and MEET at the wheel's
    //     central spindle (the A-frame), with backstays tying the hub down
    //     behind — the real Eye's cantilever, held from one bank. ---
    const tube = (a: THREE.Vector3, b: THREE.Vector3, r: number) => {
      const d = new THREE.Vector3().subVectors(b, a);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 10), steelMat);
      m.position.copy(a).addScaledVector(d, 0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
      group.add(m);
      return m;
    };
    // The legs grip the BACK (land-side) end of the spindle, behind the wheel.
    const spindle = new THREE.Vector3(0, cy, -2.3);
    const footL = new THREE.Vector3(-4.6, 0.5, -5.2);
    const footR = new THREE.Vector3(4.6, 0.5, -5.2);
    tube(footL, spindle, 0.42); // the two arms, converging on the hub
    tube(footR, spindle, 0.42);
    tube(footL, footR, 0.18); // horizontal tie across the feet
    // cross-ties up the A-frame, like the real legs' bracing
    for (const t of [0.3, 0.55]) {
      const pL = footL.clone().lerp(spindle, t);
      const pR = footR.clone().lerp(spindle, t);
      tube(pL, pR, 0.14);
    }
    // backstays: six cables fanning from the spindle head to an anchor block
    for (const x of [-2.6, -1.5, -0.5, 0.5, 1.5, 2.6]) tube(spindle, new THREE.Vector3(x, 0.6, -8.6), 0.05);
    group.add(block(6.4, 0.9, 1.4, 0, 0.45, -8.6, '#9aa0a6'));          // backstay anchor
    for (const f of [footL, footR]) group.add(block(1.8, 0.9, 1.8, f.x, 0.45, f.z, '#9aa0a6')); // leg foundations
    group.add(block(10.4, 0.5, 1.8, 0, 0.28, -5.2, '#8f959b')); // capping beam
  } else if (model === 'eiffel') {
    // The Eiffel Tower — four curved lattice piers rising off a 125 m square,
    // through two visible platform decks, merging into one tapering lattice
    // shaft under the top gallery and antenna. The ironwork is SUGGESTED with
    // thin crossed box members so daylight passes straight through — an open,
    // see-through frame, never solid walls. 1 unit ≈ 10 m: 12.5 across at the
    // feet, ~31.5 to the antenna tip. The piers sit at the diagonal corners,
    // so the tower's flat faces look down ±X/±Z (as the real faces look to
    // the Trocadéro and the Champ-de-Mars).
    ground = '#5f6b4a';
    const iron = new THREE.MeshStandardMaterial({ color: '#6b5233', metalness: 0.45, roughness: 0.55 });
    const ironDk = new THREE.MeshStandardMaterial({ color: '#57432a', metalness: 0.45, roughness: 0.6 });
    // Lighter iron for the parts that catch the light — lift tracks, the deck
    // pavilions, the summit lantern.
    const ironLt = new THREE.MeshStandardMaterial({ color: '#7d6140', metalness: 0.4, roughness: 0.5 });
    /** A lattice member — same job as `strut`, but the geometry is CACHED by
     * (thickness, length). The four piers are mirror images of one another, so
     * of ~1100 members only a few dozen distinct sizes exist; sharing them
     * keeps the exported glb near its old weight instead of tripling it. Local
     * to this branch so no other model's geometry lifetime changes. */
    const memberGeo = new Map<string, THREE.BoxGeometry>();
    const member = (a: THREE.Vector3, b: THREE.Vector3, t: number, mat: THREE.Material): THREE.Mesh => {
      const d = new THREE.Vector3().subVectors(b, a);
      const key = `${t.toFixed(3)}:${d.length().toFixed(3)}`;
      let g = memberGeo.get(key);
      if (!g) {
        g = new THREE.BoxGeometry(t, d.length(), t);
        memberGeo.set(key, g);
      }
      const m = new THREE.Mesh(g, mat);
      m.position.copy(a).addScaledVector(d, 0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
      return m;
    };
    /** One storey of open lattice between two square cross-sections:
     * continuous corner chords, then `latticeBays` stacked panels each with a
     * horizontal ring and an X of diagonals per face. The SUBDIVISION is the
     * whole point — the real tower's faces carry a repeating web of small X's,
     * and one giant X per storey reads as an electricity pylon instead. */
    const latticeStage = (
      lo: { y: number; c: [number, number]; half: number },
      hi: { y: number; c: [number, number]; half: number },
      t: number,
      latticeBays = 2,
    ) => {
      /** The pier's cross-section interpolated a fraction of the way up. */
      const at = (f: number) => ({
        y: lo.y + (hi.y - lo.y) * f,
        c: [lo.c[0] + (hi.c[0] - lo.c[0]) * f, lo.c[1] + (hi.c[1] - lo.c[1]) * f] as [number, number],
        half: lo.half + (hi.half - lo.half) * f,
      });
      const corner = (l: ReturnType<typeof at>, sx: number, sz: number) =>
        new THREE.Vector3(l.c[0] + sx * l.half, l.y, l.c[1] + sz * l.half);
      const S: Array<[number, number]> = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      const foot = at(0);
      const head = at(1);
      for (const [sx, sz] of S) group.add(member(corner(foot, sx, sz), corner(head, sx, sz), t, iron)); // corner chords
      for (let b = 0; b < latticeBays; b++) {
        const p = at(b / latticeBays);
        const q = at((b + 1) / latticeBays);
        for (let i = 0; i < 4; i++) {
          const [sx, sz] = S[i];
          const [nx, nz] = S[(i + 1) % 4];
          group.add(member(corner(q, sx, sz), corner(q, nx, nz), t * 0.8, ironDk)); // ring at panel top
          group.add(member(corner(p, sx, sz), corner(q, nx, nz), t * 0.5, ironDk)); // crossed
          group.add(member(corner(p, nx, nz), corner(q, sx, sz), t * 0.5, ironDk)); //   diagonals
        }
      }
    };
    // Pier centre-spread (w) and pier cross-section side (a) at hand-set
    // control levels read off the real curve — decks at 57 m and 115 m. `bays`
    // is the web density of the storey ABOVE each level, picked to keep every
    // lattice panel roughly 8–12 m tall as the real ironwork does.
    const legLevels: Array<{ y: number; w: number; a: number; bays: number }> = [
      { y: 0, w: 5.0, a: 2.3, bays: 3 },
      { y: 2.1, w: 4.15, a: 1.95, bays: 3 },
      { y: 4.1, w: 3.3, a: 1.65, bays: 2 },
      { y: 5.7, w: 2.7, a: 1.4, bays: 3 }, // first deck
      { y: 8.6, w: 2.1, a: 1.05, bays: 3 },
      { y: 11.5, w: 1.6, a: 0.8, bays: 1 }, // second deck
    ];
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
      for (let i = 0; i + 1 < legLevels.length; i++) {
        const lo = legLevels[i];
        const hi = legLevels[i + 1];
        latticeStage(
          { y: lo.y, c: [sx * lo.w, sz * lo.w], half: lo.a / 2 },
          { y: hi.y, c: [sx * hi.w, sz * hi.w], half: hi.a / 2 },
          0.15,
          lo.bays,
        );
      }
      // The masonry plinth each pier springs from (kept to the pier's own
      // width so the fit footprint stays put), and the inclined lift track
      // that climbs inside it to the first deck.
      group.add(block(2.2, 0.75, 2.2, sx * 5.0, 0.34, sz * 5.0, '#9a958c'));
      for (const off of [-0.42, 0.42] as const) {
        group.add(member(
          new THREE.Vector3(sx * 4.4 + sz * off, 0.5, sz * 4.4 - sx * off),
          new THREE.Vector3(sx * 2.55 + sz * off, 5.6, sz * 2.55 - sx * off),
          0.07,
          ironLt,
        ));
      }
    }
    // Above the second deck the four piers merge into one tapering shaft.
    const shaftLevels: Array<{ y: number; half: number }> = [
      { y: 11.5, half: 1.9 }, { y: 15, half: 1.5 }, { y: 18.5, half: 1.15 },
      { y: 22, half: 0.85 }, { y: 25, half: 0.62 }, { y: 27.6, half: 0.48 },
    ];
    for (let i = 0; i + 1 < shaftLevels.length; i++) {
      const lo = shaftLevels[i];
      const hi = shaftLevels[i + 1];
      latticeStage({ y: lo.y, c: [0, 0], half: lo.half }, { y: hi.y, c: [0, 0], half: hi.half }, 0.13, 2);
    }
    // The decorative base arch swung between each pair of piers, its crown
    // kissing the underside of the first deck, with the ornamental grille
    // filling the spandrel between the arc and the deck's under-beam.
    const archGeo = new THREE.TorusGeometry(2.75, 0.14, 8, 28, Math.PI);
    for (const [px, pz, ry] of [[0, 3.85, 0], [0, -3.85, 0], [3.85, 0, Math.PI / 2], [-3.85, 0, Math.PI / 2]] as const) {
      const arc = new THREE.Mesh(archGeo, iron);
      arc.position.set(px, 2.5, pz);
      arc.rotation.y = ry;
      group.add(arc);
      group.add(matBlock(7.0, 0.18, 0.18, px, 5.42, pz, iron, ry)); // the fringe beam it hangs from
      for (let k = 0; k <= 9; k++) {
        const th = Math.PI * (0.08 + 0.84 * (k / 9));
        const ax = Math.cos(th) * 2.75;
        const ay = 2.5 + Math.sin(th) * 2.75;
        if (ay >= 5.34) continue; // near the crown there is no spandrel left to fill
        const gx = px + ax * Math.cos(ry);
        const gz = pz - ax * Math.sin(ry);
        group.add(member(new THREE.Vector3(gx, ay, gz), new THREE.Vector3(gx, 5.42, gz), 0.06, ironDk));
      }
    }
    // The two public decks: platform slab, a wider under-gallery lip, and a
    // balustrade of close-set posts between top and mid rails — a single bare
    // bar read as scaffolding from any angle the visitor actually gets.
    const deck = (y: number, half: number, postGap: number) => {
      group.add(matBlock(2 * half, 0.3, 2 * half, 0, y + 0.15, 0, ironDk));
      group.add(matBlock(2 * half + 0.5, 0.14, 2 * half + 0.5, 0, y - 0.09, 0, iron));
      const n = Math.max(4, Math.round((2 * half) / postGap));
      for (const s of [-1, 1] as const) {
        group.add(matBlock(2 * half, 0.09, 0.07, 0, y + 0.64, s * (half - 0.03), iron)); // top rail
        group.add(matBlock(0.07, 0.09, 2 * half, s * (half - 0.03), y + 0.64, 0, iron));
        group.add(matBlock(2 * half, 0.05, 0.05, 0, y + 0.44, s * (half - 0.03), ironDk)); // mid rail
        group.add(matBlock(0.05, 0.05, 2 * half, s * (half - 0.03), y + 0.44, 0, ironDk));
        for (let i = 0; i <= n; i++) {
          const u = -half + (2 * half * i) / n;
          group.add(matBlock(0.05, 0.55, 0.05, u, y + 0.45, s * (half - 0.03), ironDk));
          group.add(matBlock(0.05, 0.55, 0.05, s * (half - 0.03), y + 0.45, u, ironDk));
        }
      }
    };
    deck(5.7, 3.6, 0.55);
    deck(11.5, 2.1, 0.5);
    // The first deck's four glazed pavilions — the restaurants and galleries
    // that have stood on it since 1889 — one set in along each side.
    for (const [ox, oz, ry] of [[0, 2.55, 0], [0, -2.55, 0], [2.55, 0, Math.PI / 2], [-2.55, 0, Math.PI / 2]] as const) {
      group.add(matBlock(3.4, 0.85, 1.0, ox, 6.43, oz, ironLt, ry));
      group.add(matBlock(3.6, 0.12, 1.2, ox, 6.92, oz, ironDk, ry));
    }
    // Top gallery, the round lantern-cupola over it, and the antenna to ~330 m.
    group.add(matBlock(1.7, 0.26, 1.7, 0, 27.73, 0, ironDk));
    group.add(matBlock(1.95, 0.12, 1.95, 0, 27.5, 0, iron));
    for (let i = 0; i < 16; i++) {
      const th = (i / 16) * Math.PI * 2;
      group.add(matBlock(0.05, 0.34, 0.05, Math.cos(th) * 0.8, 28.03, Math.sin(th) * 0.8, ironDk));
    }
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.8, 14), ironLt);
    lantern.position.set(0, 28.28, 0);
    group.add(lantern);
    const cupola = new THREE.Mesh(
      new THREE.SphereGeometry(0.52, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      iron,
    );
    cupola.position.set(0, 28.66, 0);
    group.add(cupola);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.17, 2.3, 8), ironDk);
    mast.position.set(0, 29.8, 0);
    group.add(mast);
    for (let i = 0; i < 5; i++) { // the broadcast aerials clustered up the mast
      const th = (i / 5) * Math.PI * 2;
      group.add(matBlock(0.04, 0.9, 0.04, Math.cos(th) * 0.17, 30.35, Math.sin(th) * 0.17, ironDk));
    }
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.75, 8), ironDk);
    tip.position.set(0, 31.15, 0);
    group.add(tip);
  } else if (model === 'arc-triomphe') {
    // The Arc de Triomphe (Chalgrin, 1806-1836) - one colossal Lutetian-
    // limestone block pierced by TWO real barrel vaults that cross at its
    // heart: the great axial arch (14.6 m wide, crown 29 m) and the transverse
    // arch through the flanks (8.4 m wide, crown 18.7 m). Both are extruded
    // profiles, so daylight passes through and you can look up into a coffered
    // vault from underneath. Over that: the four monumental sculpture groups
    // (La Marseillaise and her sisters) carved on the pier faces, six attic
    // bas-reliefs, the continuous frieze of marching armies under the cornice,
    // and the attic's ring of thirty victory shields. 1 unit ~ 5 m:
    // 9 wide (45 m), 4.4 deep (22 m), 9.9 tall (49 m).
    // Model +Z is a great-arch face - the fit turns it down the Champs-Elysees.
    // (No Tomb of the Unknown Soldier: that is 1921 furniture under a monument
    // the globe raises in 1836, and nothing here is date-gated yet.)
    ground = '#7d7a6c';
    const lime = '#cdc3a9';
    const limeLo = '#bfb499';
    const limeHi = '#d9d1bb';
    const limeWorn = '#b3a88d'; // the weathered lower courses and plinth
    const H = 7.5; // main cornice line (~37.5 m)
    const gHW = 1.46; // great arch half-width (14.6 m wide)
    const gSpring = 4.39; // its spring line (crown at 5.85 = 29 m)
    const tHW = 0.84; // transverse arch half-width (8.4 m)
    const tSpring = 2.9; // its spring (crown 3.74 = 18.7 m)
    const MID_Z = 0.85; // half-depth of the crossing bay (the transverse tunnel)
    const MID_BASE = 3.95; // solid stone starts above the transverse vault
    // Carved figures are SMOOTH, never stone-textured - a rusticated statue
    // reads as a crate (craft book). The wall behind them keeps its grain, so
    // the sculpture lifts off the masonry exactly as the real marble does.
    const sculpt = new THREE.MeshStandardMaterial({ color: '#7f6c4f', roughness: 0.74, metalness: 0 });
    const sculptDk = new THREE.MeshStandardMaterial({ color: '#715e45', roughness: 0.8, metalness: 0 });
    const rnd = (i: number, k = 0) => {
      const s = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453;
      return s - Math.floor(s);
    };
    // A wall slab pierced by a round-headed arch, extruded and centred.
    const archSlab = (w: number, h: number, hw: number, spring: number, depth: number): THREE.ExtrudeGeometry => {
      const s = new THREE.Shape();
      s.moveTo(-w / 2, 0);
      s.lineTo(w / 2, 0);
      s.lineTo(w / 2, h);
      s.lineTo(-w / 2, h);
      s.closePath();
      const hole = new THREE.Path();
      hole.moveTo(-hw, 0);
      hole.lineTo(-hw, spring);
      hole.absarc(0, spring, hw, Math.PI, 0, true);
      hole.lineTo(hw, 0);
      hole.closePath();
      s.holes.push(hole);
      const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 16 });
      g.translate(0, 0, -depth / 2);
      return g;
    };
    const slabRect = (w: number, h: number, depth: number): THREE.ExtrudeGeometry => {
      const s = new THREE.Shape();
      s.moveTo(-w / 2, 0);
      s.lineTo(w / 2, 0);
      s.lineTo(w / 2, h);
      s.lineTo(-w / 2, h);
      s.closePath();
      const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
      g.translate(0, 0, -depth / 2);
      return g;
    };
    // ---- One shared unit figure (~1 tall, standing on y=0, facing +Z) -------
    // Cloned ~140 times for the frieze and the sculpture groups; six-sided
    // limbs read as chisel facets rather than tubes.
    const bodyGeo = new THREE.CylinderGeometry(0.13, 0.17, 0.78, 6);
    bodyGeo.translate(0, 0.39, 0);
    const headGeo = new THREE.SphereGeometry(0.1, 8, 6);
    headGeo.translate(0, 0.9, 0);
    const shieldGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.05, 10);
    shieldGeo.rotateX(Math.PI / 2);
    /** A carved figure of height h, based at (x,y,z), facing local +Z. */
    const figure = (h: number, x: number, y: number, z: number, mat: THREE.Material, ry = 0): THREE.Group => {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(bodyGeo, mat));
      g.add(new THREE.Mesh(headGeo, mat));
      g.position.set(x, y, z);
      g.scale.setScalar(h);
      g.rotation.y = ry;
      return g;
    };
    /** A winged genius - figure plus two swept wings and a raised sword arm. */
    const genius = (h: number, x: number, y: number, z: number, mat: THREE.Material): THREE.Group => {
      const g = figure(h, x, y, z, mat);
      for (const s of [-1, 1] as const) {
        const w = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.34, 0.07), mat);
        w.position.set(s * 0.42, 0.78, -0.14);
        w.rotation.z = s * 0.34;
        w.rotation.y = s * 0.62; // swept back, not held out
        w.rotation.x = 0.12;
        g.add(w);
      }
      g.add(strut(new THREE.Vector3(0.1, 0.72, 0.1), new THREE.Vector3(0.46, 1.22, 0.16), 0.07, mat));
      return g;
    };
    // ---- Plinth: the broad stepped socle the whole mass stands on ----------
    // Kept INSIDE the cornice line (9.44) so the manifest footprint - and with
    // it the globe's true-metre scaling - does not shift.
    group.add(block(9.44, 0.1, 4.84, 0, -0.05, 0, limeWorn));
    group.add(block(9.18, 0.13, 4.6, 0, -0.165, 0, limeWorn));
    // ---- The two main facades, each carrying the great arch ----------------
    const faceGeo = archSlab(9, H, gHW, gSpring, 1.36);
    for (const s of [-1, 1] as const) {
      const f = new THREE.Mesh(faceGeo, stoneMat(lime));
      f.position.z = s * 1.52;
      group.add(f);
    }
    // ---- The crossing bay ---------------------------------------------------
    // The transverse tunnel is a TRUE BARREL, not a flat soffit: two arch-
    // profile blocks extruded ALONG X fill each pier between the great tunnel
    // and the outside, so the vault seen from the flank is the vault you stand
    // under. (It used to be a slab with a flat ceiling at 14.75 m while the
    // outer arch head reached 18.7 m - the opening read stunted for it.)
    const barrelGeo = archSlab(2 * MID_Z, MID_BASE + 0.1, tHW, tSpring, 4.5 - gHW);
    for (const s of [-1, 1] as const) {
      const b = new THREE.Mesh(barrelGeo, stoneMat(limeLo));
      b.rotation.y = Math.PI / 2;
      b.position.x = s * (gHW + (4.5 - gHW) / 2);
      group.add(b);
    }
    // Solid stone above the transverse vault, with the great arch's crown
    // carved up into it. It overlaps the barrel blocks by 0.1 so no two faces
    // ever come to rest in the same plane.
    const mid = new THREE.Shape();
    mid.moveTo(-4.5, MID_BASE);
    mid.lineTo(-gHW, MID_BASE);
    mid.lineTo(-gHW, gSpring);
    mid.absarc(0, gSpring, gHW, Math.PI, 0, true);
    mid.lineTo(gHW, MID_BASE);
    mid.lineTo(4.5, MID_BASE);
    mid.lineTo(4.5, H);
    mid.lineTo(-4.5, H);
    mid.closePath();
    const midGeo = new THREE.ExtrudeGeometry(mid, { depth: 2 * MID_Z, bevelEnabled: false, curveSegments: 16 });
    midGeo.translate(0, 0, -MID_Z);
    group.add(new THREE.Mesh(midGeo, stoneMat(limeLo)));
    // ---- Flanks: ONE full-height facade to the cornice ---------------------
    // (Was a 4.32 x 4.7 panel that stopped mid-wall and left a ledge running
    // right round the building at 23 m - the seam the flank renders showed.)
    const sideGeo = archSlab(4.4, H, tHW, tSpring, 0.5);
    for (const s of [-1, 1] as const) {
      const f = new THREE.Mesh(sideGeo, stoneMat(lime));
      f.rotation.y = s * (Math.PI / 2);
      f.position.x = s * 4.31;
      group.add(f);
    }
    // ---- Coffered vaults ----------------------------------------------------
    // The great barrel: seven ribs running the tunnel's length crossed by five
    // arch ribs, a rosette bossed in every cell. All sit PROUD into the tunnel
    // (r 1.43 against the 1.46 intrados) so nothing is coplanar.
    const ribArc = new THREE.TorusGeometry(1.43, 0.05, 6, 20, Math.PI);
    for (const z of [-1.76, -0.88, 0, 0.88, 1.76]) {
      const t = new THREE.Mesh(ribArc, stoneMat(limeHi));
      t.position.set(0, gSpring, z);
      group.add(t);
    }
    const ribLong = new THREE.BoxGeometry(0.13, 0.05, 4.36);
    for (let i = 1; i <= 7; i++) {
      const th = (i / 8) * Math.PI;
      const r = new THREE.Mesh(ribLong, stoneMat(limeHi));
      r.position.set(1.43 * Math.cos(th), gSpring + 1.43 * Math.sin(th), 0);
      r.rotation.z = th - Math.PI / 2;
      group.add(r);
    }
    const rosetteGeo = new THREE.CylinderGeometry(0.075, 0.09, 0.05, 8);
    for (let i = 0; i < 8; i++)
      for (const z of [-1.32, -0.44, 0.44, 1.32]) {
        const th = ((i + 0.5) / 8) * Math.PI;
        const d = new THREE.Mesh(rosetteGeo, stoneMat(limeHi));
        d.position.set(1.435 * Math.cos(th), gSpring + 1.435 * Math.sin(th), z);
        d.rotation.z = th - Math.PI / 2;
        group.add(d);
      }
    // The transverse barrel gets its own ribs, two in each stub.
    const tRib = new THREE.TorusGeometry(0.815, 0.04, 6, 16, Math.PI);
    for (const s of [-1, 1] as const)
      for (const dx of [2.15, 3.55]) {
        const t = new THREE.Mesh(tRib, stoneMat(limeHi));
        t.position.set(s * dx, tSpring, 0);
        t.rotation.y = Math.PI / 2;
        group.add(t);
      }
    // ---- The generals' tablets, inside the great tunnel --------------------
    // 558 names are cut into these pier walls; at globe range they read as
    // ruled courses inside a raised frame.
    for (const sx of [-1, 1] as const)
      for (const sz of [-1, 1] as const) {
        const x = sx * 1.44;
        const z = sz * 1.5;
        const fr = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.72, 1.06), stoneMat(limeHi));
        fr.position.set(x, 1.86, z);
        group.add(fr);
        for (let i = 0; i < 6; i++)
          group.add(block(0.03, 0.055, 0.86, x - sx * 0.03, 1.2 + i * 0.24, z, limeLo));
      }
    // ---- The four great sculpture groups -----------------------------------
    // Le Depart de 1792 (La Marseillaise), Le Triomphe de 1810, La Resistance
    // and La Paix - a winged genius over a press of soldiers, in a moulded
    // recess on each pier face. These were four blank rectangles before.
    for (const sz of [-1, 1] as const)
      for (const sx of [-1, 1] as const) {
        const g = new THREE.Group();
        g.position.set(sx * 2.95, 2.5, sz * 2.2);
        g.rotation.y = sz > 0 ? 0 : Math.PI;
        const seed = (sx + 2) * 7 + (sz + 2) * 31;
        // Sunken back plate in darker, still-textured wall stone...
        const plate = new THREE.Mesh(new THREE.BoxGeometry(2.02, 2.72, 0.05), stoneMat(limeLo));
        plate.position.set(0, 1.36, 0.03);
        g.add(plate);
        // ...inside a proud moulded frame.
        g.add(block(2.26, 0.15, 0.17, 0, 2.79, 0.06, limeHi));
        g.add(block(2.26, 0.13, 0.15, 0, -0.06, 0.06, limeHi));
        for (const s of [-1, 1] as const) g.add(block(0.14, 2.9, 0.15, s * 1.06, 1.4, 0.06, limeHi));
        // The genius crowning the group, wings spread over the soldiers.
        g.add(genius(1.12, 0.06, 1.42, 0.17, sculpt));
        // The press of volunteers below - shields and spears.
        const men: Array<[number, number, number, number]> = [
          [-0.82, 0.16, 0.06, 0.82],
          [-0.58, 0.05, 0.17, 0.98],
          [-0.3, 0.16, 0.08, 0.86],
          [-0.12, 0.0, 0.24, 1.08],
          [0.2, 0.02, 0.27, 1.12],
          [0.44, 0.14, 0.09, 0.9],
          [0.66, 0.04, 0.2, 1.0],
          [0.88, 0.18, 0.07, 0.82],
        ];
        men.forEach(([x, y, z, h], i) => {
          g.add(figure(h, x, y, z, sculpt, (rnd(seed + i, 1) - 0.5) * 0.5));
          if (i % 2 === 0) {
            const sh = new THREE.Mesh(shieldGeo, sculptDk);
            sh.position.set(x - 0.17, y + h * 0.42, z + 0.14);
            sh.scale.setScalar(0.9 + rnd(seed + i, 2) * 0.25);
            g.add(sh);
          } else {
            g.add(strut(
              new THREE.Vector3(x + 0.12, y + h * 0.2, z + 0.1),
              new THREE.Vector3(x + 0.3, y + h * 1.5, z + 0.08),
              0.045, sculptDk,
            ));
          }
        });
        // The short string course the group stands on.
        g.add(block(2.34, 0.16, 0.22, 0, -0.22, 0.05, limeHi));
        group.add(g);
      }
    // ---- Renommees in the spandrels of the great arch -----------------------
    for (const sz of [-1, 1] as const)
      for (const sx of [-1, 1] as const) {
        const g = genius(0.66, 0, 0, 0, sculpt);
        g.position.set(sx * 1.95, 4.86, sz * 2.24);
        g.rotation.y = sz > 0 ? 0 : Math.PI;
        group.add(g);
      }
    // ---- The six attic bas-reliefs ------------------------------------------
    // Four on the main faces (over the sculpture groups), one on each flank:
    // Marceau's funeral, Aboukir, Jemappes, Arcole, Alexandria.
    const relief = (w: number, x: number, y: number, z: number, ry: number, seed: number) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.rotation.y = ry;
      const plate = new THREE.Mesh(new THREE.BoxGeometry(w, 1.1, 0.05), stoneMat(limeLo));
      plate.position.set(0, 0.55, 0.03);
      g.add(plate);
      g.add(block(w + 0.2, 0.11, 0.14, 0, 1.16, 0.05, limeHi));
      g.add(block(w + 0.2, 0.11, 0.14, 0, -0.06, 0.05, limeHi));
      for (const s of [-1, 1] as const) g.add(block(0.11, 1.28, 0.13, s * (w / 2 + 0.05), 0.55, 0.05, limeHi));
      const n = Math.max(4, Math.round(w / 0.21));
      for (let i = 0; i < n; i++) {
        const fx = -w / 2 + 0.15 + (i * (w - 0.3)) / Math.max(1, n - 1);
        g.add(figure(0.5 + rnd(seed + i, 3) * 0.16, fx, 0.13, 0.01 + rnd(seed + i, 4) * 0.03, sculpt,
          (rnd(seed + i, 5) - 0.5) * 0.7));
      }
      group.add(g);
    };
    for (const sz of [-1, 1] as const)
      for (const sx of [-1, 1] as const)
        relief(1.94, sx * 2.95, 5.44, sz * 2.22, sz > 0 ? 0 : Math.PI, (sx + 3) * 11 + (sz + 3) * 5);
    for (const sx of [-1, 1] as const)
      relief(2.5, sx * 4.57, 5.44, 0, sx * (Math.PI / 2), 71 + sx * 17);
    // ---- The frieze: the armies march right round the building -------------
    // Depart des armees on one face, Retour on the other - ~100 cloned figures
    // in a continuous band under the cornice, where a blank slab used to be.
    const frieze = new THREE.Mesh(slabRect(9.14, 0.6, 4.54), stoneMat(limeLo));
    frieze.position.y = 6.75;
    group.add(frieze);
    for (const sz of [-1, 1] as const)
      for (let i = 0; i < 52; i++) {
        const x = -4.3 + (i * 8.6) / 51;
        group.add(figure(0.4 + rnd(i, sz + 6) * 0.05, x, 6.85, sz * 2.26, sculptDk, sz > 0 ? 0 : Math.PI));
      }
    for (const sx of [-1, 1] as const)
      for (let i = 0; i < 26; i++) {
        const z = -2.08 + (i * 4.16) / 25;
        group.add(figure(0.4 + rnd(i, sx + 9) * 0.05, sx * 4.56, 6.85, z, sculptDk, sx * (Math.PI / 2)));
      }
    // ---- Cornice, attic, thirty victory shields, crowning cornice ----------
    group.add(block(9.44, 0.34, 4.84, 0, H + 0.17, 0, limeHi));
    const attic = new THREE.Mesh(slabRect(8.7, 1.75, 4.1), stoneMat(lime));
    attic.position.y = H + 0.34;
    group.add(attic);
    const shieldDisc = new THREE.CylinderGeometry(0.3, 0.3, 0.09, 14);
    const shieldRim = new THREE.TorusGeometry(0.3, 0.045, 6, 16);
    /** One bouclier - a named victory - laid flat against the attic wall. */
    const bouclier = (x: number, z: number, axis: 'x' | 'z') => {
      const d = new THREE.Mesh(shieldDisc, stoneMat(limeHi));
      const r = new THREE.Mesh(shieldRim, stoneMat(limeLo));
      d.position.set(x, 8.72, z);
      r.position.set(x, 8.72, z);
      if (axis === 'z') {
        d.rotation.x = Math.PI / 2; // disc axis along Z - faces the main front
      } else {
        d.rotation.z = Math.PI / 2; // disc axis along X - faces the flank
        r.rotation.y = Math.PI / 2;
      }
      group.add(d);
      group.add(r);
    };
    for (const sz of [-1, 1] as const)
      for (let i = 0; i < 10; i++) bouclier(-3.9 + i * 0.8667, sz * 2.095, 'z');
    for (const sx of [-1, 1] as const)
      for (let i = 0; i < 5; i++) bouclier(sx * 4.395, -1.6 + i * 0.8, 'x');
    group.add(block(8.9, 0.22, 4.3, 0, H + 2.09 + 0.11, 0, limeHi));
    // The viewing terrace on the roof, inside its parapet.
    group.add(block(7.9, 0.06, 3.32, 0, 9.84, 0, limeWorn));
    for (const s of [-1, 1] as const) {
      group.add(block(8.3, 0.17, 0.19, 0, 9.89, s * 1.72, limeHi));
      group.add(block(0.19, 0.17, 3.64, s * 4.14, 9.89, 0, limeHi));
    }
  } else if (model === 'louvre') {
    // The Louvre — three long classical stone ranges (regular window bays
    // under slate mansard roofs, punctuated by taller square pavilions)
    // forming a U around the Cour Napoléon, with I. M. Pei's translucent
    // glass pyramid — edge ribs and all — centred in the court, attended by
    // its three pyramidlets. 1 unit ≈ 10 m; the U opens toward +Z (the fit
    // turns that side west, to the Tuileries).
    ground = '#8f8874';
    const stone = '#c9bfa4';
    const stoneLo = '#b9ae92';
    const trim = '#d7cfb8';
    const slate = '#7a8087';
    const win = '#46463d';
    const slateMat = stoneLike({ color: slate, flatShading: true });
    /** A long palace range running along local Z: stone body, two rows of
     * window bays down both faces, and a slate mansard roof. */
    const rangeGroup = (len: number): THREE.Group => {
      const g = new THREE.Group();
      const W = 3.2;
      const RH = 2.0;
      g.add(block(W, RH, len, 0, RH / 2, 0, stone));
      const tz = new THREE.Shape(); // mansard: steep trapezoid cross-section
      tz.moveTo(-W / 2 - 0.09, 0);
      tz.lineTo(W / 2 + 0.09, 0);
      tz.lineTo(W / 2 - 0.85, 0.85);
      tz.lineTo(-W / 2 + 0.85, 0.85);
      tz.closePath();
      const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(tz, { depth: len, bevelEnabled: false }), slateMat);
      roof.position.set(0, RH, -len / 2);
      g.add(roof);
      const nBays = Math.floor(len / 1.1);
      for (let i = 0; i < nBays; i++) {
        const z = -len / 2 + (i + 0.5) * (len / nBays);
        for (const s of [-1, 1] as const) {
          g.add(block(0.08, 0.78, 0.34, s * (W / 2 + 0.01), 0.72, z, win)); // tall ground-floor bay
          g.add(block(0.08, 0.48, 0.3, s * (W / 2 + 0.01), 1.56, z, win)); // upper row
        }
      }
      // Pale string course between the floors, and the eaves cornice line.
      g.add(block(W + 0.05, 0.09, len, 0, 1.22, 0, trim));
      g.add(block(W + 0.08, 0.1, len, 0, RH - 0.02, 0, trim));
      return g;
    };
    /** A taller square pavilion with a steep truncated mansard — the Louvre's
     * signature punctuation marks along the wings. */
    const pavilion = (hBoost = 0): THREE.Group => {
      const g = new THREE.Group();
      const S = 4.0;
      const PH = 2.5 + hBoost;
      g.add(block(S, PH, S, 0, PH / 2, 0, stoneLo));
      for (const s of [-1, 1] as const)
        for (const yy of [0.9, PH - 0.6]) {
          g.add(block(0.08, 1.0, 1.6, s * (S / 2 + 0.01), yy, 0, win));
          g.add(block(1.6, 1.0, 0.08, 0, yy, s * (S / 2 + 0.01), win));
        }
      const r = new THREE.Mesh(new THREE.CylinderGeometry(S * 0.3, S * 0.74, 1.4, 4), slateMat);
      r.rotation.y = Math.PI / 4;
      r.position.y = PH + 0.7;
      g.add(r);
      g.add(block(S * 0.36, 0.12, S * 0.36, 0, PH + 1.46, 0, trim)); // proud crest platform
      return g;
    };
    const place = (g: THREE.Group, x: number, z: number, ry = 0) => {
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      group.add(g);
    };
    // The U: two court arms running along Z, closed by the east range at −Z.
    const armX = 13.4;
    place(rangeGroup(26.8), -armX, 1.6);
    place(rangeGroup(26.8), armX, 1.6);
    place(rangeGroup(30), 0, -13.4, Math.PI / 2); // east (closed) range
    // Pavilions: the far arm ends, the two junction corners, mid-arm pairs,
    // and the taller Pavillon de l'Horloge at the centre of the east range.
    for (const sx of [-1, 1] as const) {
      place(pavilion(), sx * armX, 13.6);
      place(pavilion(), sx * armX, -13.4);
      place(pavilion(), sx * armX, 0.5);
      place(pavilion(0.3), sx * 6.8, -13.4);
    }
    place(pavilion(0.7), 0, -13.4);
    // Court paving — a smooth pale plaza slab the pyramid stands on (plain
    // material: the stone canvas at this size reads as rubble, not paving).
    const plazaMat = new THREE.MeshStandardMaterial({ color: '#c7bfab', roughness: 0.95 });
    group.add(matBlock(22.8, 0.06, 25.2, 0, 0.03, 1.2, plazaMat));
    // I. M. Pei's glass pyramid (35 m square, 21.6 m high) + edge ribs.
    const glassMat = new THREE.MeshStandardMaterial({
      color: '#b8d4e6', metalness: 0.25, roughness: 0.15, transparent: true, opacity: 0.5,
    });
    const ribMat = new THREE.MeshStandardMaterial({ color: '#e8eef2', metalness: 0.7, roughness: 0.3 });
    const glassPyramid = (side: number, h: number, x: number, z: number, ribs: boolean) => {
      const p = new THREE.Mesh(new THREE.ConeGeometry(side / Math.SQRT2, h, 4), glassMat);
      p.rotation.y = Math.PI / 4;
      p.position.set(x, h / 2 + 0.06, z);
      group.add(p);
      if (!ribs) return;
      const apex = new THREE.Vector3(x, h + 0.06, z);
      const C: Array<[number, number]> = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      for (let i = 0; i < 4; i++) {
        const [sx, sz] = C[i];
        const [nx, nz] = C[(i + 1) % 4];
        const c0 = new THREE.Vector3(x + sx * side / 2, 0.06, z + sz * side / 2);
        const c1 = new THREE.Vector3(x + nx * side / 2, 0.06, z + nz * side / 2);
        group.add(strut(c0, apex, 0.06, ribMat)); // corner rib to the apex
        group.add(strut(c0, c1, 0.05, ribMat)); // base frame
        for (const f of [0.36, 0.68]) { // horizontal glazing bars
          const q0 = c0.clone().lerp(apex, f);
          const q1 = c1.clone().lerp(apex, f);
          group.add(strut(q0, q1, 0.04, ribMat));
        }
      }
    };
    glassPyramid(3.54, 2.16, 0, 0.5, true);
    glassPyramid(0.7, 0.45, -3.2, 0.5, false); // the three pyramidlets
    glassPyramid(0.7, 0.45, 3.2, 0.5, false);
    glassPyramid(0.7, 0.45, 0, -2.6, false);
  } else if (model === 'tower-bridge') {
    // Tower Bridge — the two neo-Gothic towers standing in the river, the central
    // roadway between them (the twin bascule leaves), the two high-level walkways
    // linking the tower tops, and the suspension chains sweeping from each tower
    // to its bank abutment. Deck runs along local X (the fit lays it across the
    // Thames); front = local +Z (the broadside you photograph).
    ground = '#3f5138';
    const gran = '#a7a091'; // Cornish granite piers
    const dress = '#cfc7b6'; // Portland-stone dressings
    const towerRoof = '#4f6f77'; // the famous blue-grey pointed roofs
    const deckC = '#464b53';
    const road = '#3a3f47';
    const chainMat = new THREE.MeshStandardMaterial({ color: '#8f98a6', metalness: 0.6, roughness: 0.4 });
    const towerX = 6; // half-distance between the two towers
    const bankX = 14; // bank abutments
    const deckY = 3.0;
    const roadHalfZ = 1.4; // roadway half-width in Z
    const chainZ = 1.7; // chains run just outside the deck edges
    // A faint river band under the whole bridge (the real Thames is in the
    // imagery on terrain; this keeps the neutral workshop view from floating).
    const river = new THREE.Mesh(
      new THREE.CircleGeometry(bankX + 4, 48),
      new THREE.MeshStandardMaterial({ color: '#2f6f93', roughness: 0.3, metalness: 0.05, transparent: true, opacity: 0.7 }),
    );
    river.rotation.x = -Math.PI / 2;
    river.position.y = 0.05;
    river.scale.z = 0.5; // the river runs across the span
    river.userData.noShadow = true;
    group.add(river);
    // The deck: side spans from bank to tower, and the central bascule span.
    group.add(block(bankX * 2, 0.4, roadHalfZ * 2 + 0.5, 0, deckY, 0, deckC));
    group.add(block(bankX * 2, 0.12, roadHalfZ * 2, 0, deckY + 0.26, 0, road));
    for (const s of [-1, 1] as const) {
      // — a main tower straddling the roadway (piers on both ±Z sides). —
      const tx = s * towerX;
      const pierZ = roadHalfZ + 0.9;
      for (const pz of [pierZ, -pierZ]) {
        group.add(block(2.6, deckY + 2.4, 1.6, tx, (deckY + 2.4) / 2, pz, gran)); // pier up past the deck
      }
      const bodyY0 = deckY + 2.4;
      const bodyH = 4.2;
      group.add(block(3.0, bodyH, pierZ * 2 + 1.6, tx, bodyY0 + bodyH / 2, 0, dress)); // upper body over the arch
      // Tall gothic window slots on the +Z/−Z faces.
      for (const fz of [1, -1] as const)
        for (const dz of [-0.8, 0.8])
          group.add(block(0.7, 2.6, 0.14, tx + dz, bodyY0 + bodyH / 2, fz * (pierZ + 0.85), '#2f3742'));
      const topY = bodyY0 + bodyH;
      // Steep pyramidal roof + four corner turrets with their own conical caps.
      const roofMat = stoneLike({ color: towerRoof, flatShading: true });
      const roofCone = new THREE.Mesh(new THREE.ConeGeometry(2.4, 3.2, 4), roofMat);
      roofCone.rotation.y = Math.PI / 4;
      roofCone.position.set(tx, topY + 1.6, 0);
      group.add(roofCone);
      for (const cx of [-1, 1] as const) for (const cz of [-1, 1] as const) {
        const turr = block(0.8, 1.6, 0.8, tx + cx * 1.2, topY + 0.8, cz * (pierZ + 0.4), dress);
        group.add(turr);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.3, 6), roofMat);
        cap.position.set(tx + cx * 1.2, topY + 2.2, cz * (pierZ + 0.4));
        group.add(cap);
      }
      // — suspension chains: tower top → sagging mid → bank abutment. —
      for (const cz of [chainZ, -chainZ]) {
        const A = new THREE.Vector3(tx, topY - 0.4, cz);
        const B = new THREE.Vector3(s * 10, deckY + 1.3, cz);
        const C = new THREE.Vector3(s * bankX, deckY + 2.6, cz);
        group.add(strut(A, B, 0.22, chainMat));
        group.add(strut(B, C, 0.22, chainMat));
        // vertical hangers down to the deck
        for (let k = 1; k <= 4; k++) {
          const f = k / 5;
          const p = A.clone().lerp(B, f);
          group.add(strut(p, new THREE.Vector3(p.x, deckY + 0.3, cz), 0.06, chainMat));
        }
      }
      // Bank abutment tower.
      group.add(block(2.2, deckY + 3.2, roadHalfZ * 2 + 1.4, s * bankX, (deckY + 3.2) / 2, 0, gran));
    }
    // — two high-level walkways linking the tower tops. —
    const walkY = deckY + 2.4 + 4.2 - 0.6;
    for (const wz of [0.9, -0.9]) {
      group.add(block(towerX * 2, 0.5, 1.0, 0, walkY, wz, dress));
      for (let i = 0; i <= 6; i++) group.add(block(0.1, 1.1, 0.1, -towerX + i * (towerX * 2 / 6), walkY + 0.8, wz, '#2f3742')); // glazing posts
    }
    group.add(block(towerX * 2, 0.3, 2.6, 0, walkY + 1.4, 0, towerRoof)); // walkway roof
  } else if (model === 'st-pauls') {
    // St Paul's Cathedral — Wren's masterpiece: the great lead dome on a
    // colonnaded drum crowned by the golden-ball lantern, the twin baroque west
    // towers and the columned west portico with its pediment, over a cruciform
    // body. Nave runs along local Z; front = local +Z = the west front.
    ground = '#54604a';
    const stone = '#dcd6c8';
    const stoneSh = '#ccc6b8';
    const lead = '#8b95a2';
    const trim = '#e8e2d4';
    const win = '#39404a';
    const bodyH = 4.4;
    // Cruciform body: long nave/choir along Z, transepts along X at the crossing.
    group.add(block(5.4, bodyH, 12.5, 0, bodyH / 2, -0.8, stone)); // nave + choir
    group.add(block(11.5, bodyH, 4.6, 0, bodyH / 2, -1.0, stoneSh)); // transepts
    group.add(block(5.8, 0.4, 12.9, 0, bodyH + 0.2, -0.8, trim)); // nave balustrade
    group.add(block(11.9, 0.4, 5.0, 0, bodyH + 0.2, -1.0, trim));
    // Aisle windows down the flanks.
    for (let i = 0; i < 6; i++) {
      const z = -6.4 + i * 2.2;
      for (const sx of [-1, 1] as const) group.add(block(0.14, 2.2, 0.7, sx * 2.72, 2.4, z, win));
    }
    // Semicircular transept porticoes (north & south).
    for (const sx of [-1, 1] as const) {
      const porch = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 3.2, 16, 1, false, -Math.PI / 2, Math.PI), stoneLike({ color: stone }));
      porch.position.set(sx * 5.75, 1.6, -1.0);
      porch.rotation.y = sx > 0 ? 0 : Math.PI;
      group.add(porch);
    }
    // — the west front: twin towers + a two-storey columned portico. —
    const wz = 5.0;
    // Portico: paired columns under a pediment, projecting at +Z.
    group.add(block(6.2, 3.4, 1.2, 0, 1.7, wz + 0.7, stoneSh));
    for (const cx of [-2.2, -1.3, 1.3, 2.2]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 3.2, 12), stoneLike({ color: trim }));
      col.position.set(cx, 1.6, wz + 1.5);
      group.add(col);
    }
    const pedS = new THREE.Shape();
    pedS.moveTo(-3.2, 0); pedS.lineTo(3.2, 0); pedS.lineTo(0, 1.4); pedS.closePath();
    const ped = new THREE.Mesh(new THREE.ExtrudeGeometry(pedS, { depth: 1.0, bevelEnabled: false }), stoneMat(trim));
    ped.position.set(0, 3.5, wz + 0.4);
    group.add(ped);
    // Twin baroque towers flanking the front.
    for (const sx of [-1, 1] as const) {
      const txp = sx * 3.6;
      group.add(block(2.4, 6.2, 2.4, txp, 3.1, wz - 0.4, stone)); // square base
      group.add(block(2.7, 0.4, 2.7, txp, 6.3, wz - 0.4, trim));
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 2.6, 12), stoneLike({ color: stoneSh }));
      upper.position.set(txp, 7.7, wz - 0.4);
      group.add(upper); // circular upper stage
      for (let c = 0; c < 8; c++) { // a little peristyle round the upper stage
        const a = (c / 8) * Math.PI * 2;
        const pc = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.4, 6), stoneLike({ color: trim }));
        pc.position.set(txp + Math.cos(a) * 1.02, 7.7, wz - 0.4 + Math.sin(a) * 1.02);
        group.add(pc);
      }
      // Baroque lead cupola (a dome, not a spike) with a gilt pineapple finial.
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(1.0, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: lead, roughness: 0.5, metalness: 0.2 }),
      );
      cap.scale.y = 1.25;
      cap.position.set(txp, 9.1, wz - 0.4);
      group.add(cap);
      const fin = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), GOLD);
      fin.position.set(txp, 10.5, wz - 0.4);
      group.add(fin);
      group.add(block(0.1, 0.6, 0.1, txp, 11.0, wz - 0.4, '#d4af37')); // finial spike
    }
    // — the dome over the crossing (z ≈ −1). —
    const domeCx = 0, domeCz = -1.0;
    // Drum with a peristyle of columns.
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.1, 2.4, 32), stoneLike({ color: stone }));
    drum.position.set(domeCx, bodyH + 1.2, domeCz);
    group.add(drum);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.4, 8), stoneLike({ color: trim }));
      col.position.set(domeCx + Math.cos(a) * 3.45, bodyH + 1.2, domeCz + Math.sin(a) * 3.45);
      group.add(col);
    }
    group.add(block(7.4, 0.4, 7.4, domeCx, bodyH + 2.6, domeCz, trim)); // colonnade entablature (square-ish cap)
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 0.6, 32), stoneLike({ color: trim }));
    ring.position.set(domeCx, bodyH + 2.7, domeCz);
    group.add(ring);
    // The lead dome.
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(3.1, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: lead, roughness: 0.5, metalness: 0.2 }),
    );
    dome.position.set(domeCx, bodyH + 3.0, domeCz);
    group.add(dome);
    // Golden-ball lantern + cross.
    const lanternBase = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.0, 1.4, 12), stoneLike({ color: trim }));
    lanternBase.position.set(domeCx, bodyH + 6.4, domeCz);
    group.add(lanternBase);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.4, 6), stoneLike({ color: trim }));
      col.position.set(domeCx + Math.cos(a) * 0.9, bodyH + 6.4, domeCz + Math.sin(a) * 0.9);
      group.add(col);
    }
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 12), GOLD);
    ball.position.set(domeCx, bodyH + 7.6, domeCz);
    group.add(ball);
    group.add(block(0.12, 0.9, 0.12, domeCx, bodyH + 8.4, domeCz, '#d4af37'));
    group.add(block(0.5, 0.12, 0.12, domeCx, bodyH + 8.3, domeCz, '#d4af37'));
  } else if (model === 'tower-of-london') {
    // The Tower of London as the CONCENTRIC FORTRESS, told as the dated phases
    // the timeline swaps (buildFrac): (1) c.1070 a timber corner-fort in the
    // angle of the Roman city wall; (2) c.1100 the White Tower keep alone;
    // (3) c.1240 the stone INNER ward wraps it (Henry III); (4) c.1285 the OUTER
    // ward, the water-filled MOAT, the river water-gate and the western barbican
    // make it concentric (Edward I); (5) 1843+ the moat is drained to grass —
    // today's plan the satellite shows. River (Thames) on the +Z (south) side.
    ground = '#6f7d54';
    const stone = '#d9d7cc', stoneSh = '#c9c7bc', roofLead = '#8b95a2', win = '#39404a';
    const timberCol = '#6b4f34', earthCol = '#7a6a49', romanCol = '#b7a98c';
    const waterMat = new THREE.MeshStandardMaterial({ color: '#3a5f70', roughness: 0.35, metalness: 0.12 });
    const f = buildFrac ?? 1;
    const P = f < 0.18 ? 1 : f < 0.42 ? 2 : f < 0.66 ? 3 : f < 0.88 ? 4 : 5;

    // The island the fortress stands on, and the Thames along the south (+Z).
    const island = new THREE.Mesh(new THREE.CylinderGeometry(13.8, 13.8, 0.35, 16), stoneMat(earthCol));
    island.scale.set(1, 1, 0.95);
    island.position.y = 0.17;
    group.add(island);
    const river = new THREE.Mesh(new THREE.BoxGeometry(46, 0.24, 16), waterMat);
    river.position.set(-1, 0.12, 22);
    river.userData.noShadow = true;
    group.add(river);

    // A curtain wall + a drum tower at each vertex of a polygon plan.
    const curtain = (poly: Array<[number, number]>, wallH: number, wallT: number, towerR: number, coneH: number, wallCol = stoneSh) => {
      for (let i = 0; i < poly.length; i++) {
        const [ax, az] = poly[i]; const [bx, bz] = poly[(i + 1) % poly.length];
        const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz), ang = -Math.atan2(dz, dx);
        const w = new THREE.Mesh(new THREE.BoxGeometry(len, wallH, wallT), stoneMat(wallCol));
        w.position.set((ax + bx) / 2, wallH / 2, (az + bz) / 2); w.rotation.y = ang;
        group.add(w);
        const n = Math.max(2, Math.round(len / 1.0)); // crenellations
        for (let k = 0; k <= n; k++) if (k % 2 === 0) group.add(block(0.42, 0.42, wallT + 0.06, ax + dx * (k / n), wallH + 0.24, az + dz * (k / n), stone, ang));
      }
      for (const [vx, vz] of poly) {
        const t = new THREE.Mesh(new THREE.CylinderGeometry(towerR, towerR * 1.08, wallH + 1.2, 12), stoneLike({ color: stone }));
        t.position.set(vx, (wallH + 1.2) / 2, vz); group.add(t);
        const c = new THREE.Mesh(new THREE.ConeGeometry(towerR * 1.18, coneH, 12), stoneLike({ color: roofLead, flatShading: true }));
        c.position.set(vx, wallH + 1.2 + coneH / 2, vz); group.add(c);
      }
    };
    const inner: Array<[number, number]> = [
      [-7.2, 6.0], [-1.0, 6.6], [7.0, 5.8], [7.8, -1.2], [4.6, -6.6], [-1.2, -7.0], [-5.8, -6.4], [-8.0, -0.6],
    ];
    const outer: Array<[number, number]> = [
      [-11.2, 9.8], [-1.0, 10.6], [11.0, 9.4], [12.0, -1.4], [7.4, -10.6], [-1.4, -11.0], [-8.8, -10.2], [-12.4, -0.8],
    ];

    // ---- The White Tower keep (from Phase 2 on) ----
    if (P >= 2) {
      const KW = 6.2, KD = 5.6, KH = 4.9;
      group.add(block(KW, KH, KD, 0, KH / 2, 0, stone)); // the keep
      group.add(block(KW + 0.3, 0.4, KD + 0.3, 0, 0.2, 0, stoneSh)); // splayed plinth
      for (const [fx, fz, ry] of [[0, 1, 0], [0, -1, 0], [1, 0, Math.PI / 2], [-1, 0, Math.PI / 2]] as const) {
        const face = fz !== 0 ? KD : KW;
        for (let i = -1; i <= 1; i++) {
          const off = i * (face * 0.3);
          const px = fx !== 0 ? fx * (KW / 2 + 0.06) : off;
          const pz = fz !== 0 ? fz * (KD / 2 + 0.06) : off;
          group.add(block(0.3, KH - 0.4, 0.14, px, KH / 2, pz, stoneSh, ry)); // pilaster strip
          group.add(block(0.5, 0.9, 0.12, px, KH - 1.3, pz, win, ry)); // upper window
        }
      }
      const merlon = (x: number, z: number) => group.add(block(0.55, 0.7, 0.55, x, KH + 0.35, z, stoneSh));
      for (let i = 0; i <= 10; i++) { const x = -KW / 2 + i * (KW / 10); if (i % 2 === 0) { merlon(x, KD / 2); merlon(x, -KD / 2); } }
      for (let i = 0; i <= 9; i++) { const z = -KD / 2 + i * (KD / 9); if (i % 2 === 0) { merlon(KW / 2, z); merlon(-KW / 2, z); } }
      const turrTop = KH + 2.4;
      const leadMat = new THREE.MeshStandardMaterial({ color: roofLead, roughness: 0.5, metalness: 0.2 });
      const ogeeGeo = new THREE.LatheGeometry(
        ([[0.5, 0], [0.73, 0.2], [0.8, 0.48], [0.65, 0.88], [0.42, 1.22], [0.22, 1.55], [0.08, 1.85], [0, 2.02]] as const)
          .map(([x, y]) => new THREE.Vector2(x, y)),
        20,
      );
      for (const cx of [-1, 1] as const) for (const cz of [-1, 1] as const) {
        const tx = cx * (KW / 2 - 0.1), tz = cz * (KD / 2 - 0.1);
        const round = cx > 0 && cz > 0; // the round NE turret
        if (round) {
          const t = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, turrTop, 16), stoneLike({ color: stone }));
          t.position.set(tx, turrTop / 2, tz); group.add(t);
        } else {
          group.add(block(1.7, turrTop, 1.7, tx, turrTop / 2, tz, stone));
        }
        const sc = round ? 1.02 : 1.14;
        const cup = new THREE.Mesh(ogeeGeo, leadMat);
        cup.scale.setScalar(sc); cup.position.set(tx, turrTop, tz); group.add(cup);
        const finial = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), GOLD);
        finial.position.set(tx, turrTop + 2.02 * sc + 0.12, tz); group.add(finial);
        group.add(block(0.05, 0.55, 0.05, tx, turrTop + 2.02 * sc + 0.5, tz, '#d4af37')); // vane rod
        const vane = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.3, 0.46), GOLD);
        vane.position.set(tx, turrTop + 2.02 * sc + 0.55, tz + 0.1); group.add(vane);
      }
    }

    if (P === 1) {
      // ---- c.1070: a timber-and-earth fort in the angle of the Roman wall ----
      group.add(block(13, 2.1, 0.8, 0.5, 1.05, 6.2, romanCol));  // Roman city wall — south
      group.add(block(0.8, 2.1, 11, 6.6, 1.05, 0.6, romanCol));  // Roman city wall — east
      const pal = (x: number, z: number) => group.add(block(0.34, 1.7, 0.34, x, 0.85, z, timberCol));
      for (let i = 0; i <= 13; i++) pal(-6.5 + i, -6.0);          // timber palisade — north
      for (let i = 0; i <= 11; i++) pal(-6.5, -6.0 + i);          // timber palisade — west
      group.add(block(4, 2.2, 3, 1.8, 1.1, 1.4, timberCol));      // the timber hall
      group.add(block(4.5, 0.6, 3.5, 1.8, 2.5, 1.4, '#553d26'));  // its roof
    } else if (P === 2) {
      // ---- c.1100: the White Tower alone within a timber palisade bailey ----
      const palRing: Array<[number, number]> = [[-5, 5], [5, 5], [5.6, -0.5], [4, -5.2], [-4, -5.2], [-5.6, -0.5]];
      for (let i = 0; i < palRing.length; i++) {
        const [ax, az] = palRing[i]; const [bx, bz] = palRing[(i + 1) % palRing.length];
        const dx = bx - ax, dz = bz - az, steps = Math.max(2, Math.round(Math.hypot(dx, dz) / 0.5));
        for (let k = 0; k <= steps; k++) group.add(block(0.3, 1.6, 0.3, ax + dx * (k / steps), 0.8, az + dz * (k / steps), timberCol));
      }
    }

    if (P >= 3) {
      // ---- c.1240: the stone INNER ward (Henry III) wraps the keep ----
      curtain(inner, 3.2, 0.7, 1.0, 1.5);
      for (const sx of [-1, 1] as const) { // an inner gatehouse on the river side
        const g = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 4.4, 12), stoneLike({ color: stone }));
        g.position.set(sx * 1.6, 2.2, 6.3); group.add(g);
      }
      group.add(block(1.4, 2.4, 0.6, 0, 1.2, 6.6, win)); // inner gate arch
    }

    if (P >= 4) {
      // ---- c.1285: the OUTER ward, the MOAT, the water-gate and barbican ----
      curtain(outer, 2.5, 0.65, 0.95, 1.3);
      if (P === 4) { // the moat runs with water until it is drained (Phase 5)
        const moat = new THREE.Mesh(new THREE.RingGeometry(11.6, 13.4, 44), waterMat);
        moat.rotation.x = -Math.PI / 2; moat.position.y = 0.34;
        moat.userData.noShadow = true; group.add(moat);
      }
      group.add(block(1.6, 1.8, 0.7, 0, 0.9, 10.2, win)); // river water-gate (Traitors' Gate)
      group.add(block(3.4, 0.5, 1.8, -13, 0.4, 0, stoneSh)); // western barbican causeway
      const lion = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 3.4, 12), stoneLike({ color: stone }));
      lion.position.set(-14.2, 1.7, 0); group.add(lion); // the Lion Tower / Middle Tower
      const lc = new THREE.Mesh(new THREE.ConeGeometry(1.3, 1.5, 12), stoneLike({ color: roofLead, flatShading: true }));
      lc.position.set(-14.2, 4.15, 0); group.add(lc);
    }
  } else if (model === 'shard') {
    // The Shard — Renzo Piano's tapering glass spire: eight sloping glass facets
    // ("shards") leaning inward and rising to STAGGERED tips that don't meet,
    // leaving the fractured open top. Pale-blue glass, fine horizontal glazing.
    // Rotationally near-symmetric; front = local +Z.
    ground = '#59606a';
    const glassMat = new THREE.MeshStandardMaterial({
      color: '#b9d3e6', metalness: 0.35, roughness: 0.12, transparent: true, opacity: 0.62, side: THREE.DoubleSide,
    });
    const glassMat2 = new THREE.MeshStandardMaterial({
      color: '#a9c6dd', metalness: 0.35, roughness: 0.12, transparent: true, opacity: 0.62, side: THREE.DoubleSide,
    });
    const mullion = new THREE.MeshStandardMaterial({ color: '#dfe8ef', metalness: 0.5, roughness: 0.35 });
    const N = 8;
    const rB = 2.8; // base radius
    // Base perimeter, slightly irregular so the plan reads as the Shard's.
    const baseP: THREE.Vector3[] = [];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2 + 0.2;
      const r = rB * (0.9 + 0.18 * ((i % 2) === 0 ? 1 : 0));
      baseP.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
    }
    const topH = [30, 23.5, 28, 22, 29.5, 24.5, 26.5, 21.5]; // strongly staggered — the tips never meet
    const kTop = 0.17; // how far the tips pull toward the centre (leaves the open, fractured top)
    const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, mat: THREE.Material) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
        a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z,
        a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z,
      ]), 3));
      g.computeVertexNormals();
      return new THREE.Mesh(g, mat);
    };
    for (let i = 0; i < N; i++) {
      const b0 = baseP[i];
      const b1 = baseP[(i + 1) % N];
      const h0 = topH[i], h1 = topH[(i + 1) % N];
      const t0 = new THREE.Vector3(b0.x * kTop, h0, b0.z * kTop);
      const t1 = new THREE.Vector3(b1.x * kTop, h1, b1.z * kTop);
      group.add(quad(b0, b1, t1, t0, i % 2 ? glassMat2 : glassMat)); // the sloping facet
      // Leaning corner mullions.
      group.add(strut(b0, t0, 0.08, mullion));
      // Horizontal glazing floor-lines up the facet.
      const floors = 22;
      for (let f = 1; f < floors; f++) {
        const fr = f / floors;
        const p0 = b0.clone().lerp(t0, fr);
        const p1 = b1.clone().lerp(t1, fr);
        group.add(strut(p0, p1, 0.035, mullion));
      }
    }
  } else if (model === 'gherkin') {
    // 30 St Mary Axe (the Gherkin) — the bullet-shaped diagrid tower: a curved
    // profile bulging widest above mid-height and tapering to a rounded glass
    // apex, wrapped in the spiralling diamond diagrid with its six dark helical
    // light-wells. Rotationally symmetric; front = local +Z.
    ground = '#5b626c';
    const H = 21; // height in units
    // The bullet profile: radius as a function of height fraction.
    const prof: THREE.Vector2[] = [
      new THREE.Vector2(1.9, 0),
      new THREE.Vector2(2.5, 2.2),
      new THREE.Vector2(2.95, 6),
      new THREE.Vector2(3.05, 10.5),
      new THREE.Vector2(2.85, 14),
      new THREE.Vector2(2.2, 17.5),
      new THREE.Vector2(1.2, 19.8),
      new THREE.Vector2(0.35, 20.7),
      new THREE.Vector2(0.001, H),
    ];
    const radiusAt = (y: number) => {
      for (let i = 0; i < prof.length - 1; i++) {
        if (y >= prof[i].y && y <= prof[i + 1].y) {
          const f = (y - prof[i].y) / (prof[i + 1].y - prof[i].y || 1);
          return prof[i].x + (prof[i + 1].x - prof[i].x) * f;
        }
      }
      return 0.01;
    };
    // The glass skin (lathe of the profile).
    const skin = new THREE.Mesh(
      new THREE.LatheGeometry(prof, 48),
      new THREE.MeshStandardMaterial({ color: '#9fc0b4', metalness: 0.35, roughness: 0.14, transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
    );
    group.add(skin);
    // The apex lens (the glass dome cap with its bar).
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 10), new THREE.MeshStandardMaterial({ color: '#cfe0da', metalness: 0.3, roughness: 0.1, transparent: true, opacity: 0.7 }));
    lens.scale.y = 0.5;
    lens.position.y = H - 0.1;
    group.add(lens);
    // The diagrid: two families of helices crossing to form diamonds.
    const steel = new THREE.MeshStandardMaterial({ color: '#7f8894', metalness: 0.6, roughness: 0.4 });
    const dark = new THREE.MeshStandardMaterial({ color: '#3a4650', metalness: 0.3, roughness: 0.5 });
    const nHel = 16;
    const segs = 9;
    const turns = 0.7; // fraction of a full turn over the height
    const yTop = 20.4; // diagrid stops just below the apex
    for (let h = 0; h < nHel; h++) {
      const a0 = (h / nHel) * Math.PI * 2;
      for (const dir of [1, -1] as const) {
        for (let s = 0; s < segs; s++) {
          const y0 = (s / segs) * yTop, y1 = ((s + 1) / segs) * yTop;
          const an0 = a0 + dir * (y0 / H) * turns * Math.PI * 2;
          const an1 = a0 + dir * (y1 / H) * turns * Math.PI * 2;
          const r0 = radiusAt(y0) + 0.05, r1 = radiusAt(y1) + 0.05;
          const p0 = new THREE.Vector3(Math.cos(an0) * r0, y0, Math.sin(an0) * r0);
          const p1 = new THREE.Vector3(Math.cos(an1) * r1, y1, Math.sin(an1) * r1);
          group.add(strut(p0, p1, 0.07, steel));
        }
      }
    }
    // Six dark spiralling light-wells twisting up the face.
    for (let h = 0; h < 6; h++) {
      const a0 = (h / 6) * Math.PI * 2;
      for (let s = 0; s < segs; s++) {
        const y0 = (s / segs) * yTop, y1 = ((s + 1) / segs) * yTop;
        const an0 = a0 + (y0 / H) * turns * Math.PI * 2;
        const an1 = a0 + (y1 / H) * turns * Math.PI * 2;
        const r0 = radiusAt(y0) + 0.09, r1 = radiusAt(y1) + 0.09;
        const p0 = new THREE.Vector3(Math.cos(an0) * r0, y0, Math.sin(an0) * r0);
        const p1 = new THREE.Vector3(Math.cos(an1) * r1, y1, Math.sin(an1) * r1);
        group.add(strut(p0, p1, 0.28, dark));
      }
    }
    // A slim base collar where it meets the plaza.
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 2.0, 0.6, 48), steel);
    collar.position.y = 0.3;
    group.add(collar);
  } else if (model === 'opera-house') {
    // The Sydney Opera House — Utzon's precast "sails" on Bennelong Point. Two
    // main clusters of interlocking white spherical-section shells step DOWN in
    // size along a shared axis (Concert Hall + Joan Sutherland Theatre), each on
    // a raised granite podium, with a smaller separate shell set (the Bennelong
    // restaurant) to one side. The grand Monumental Steps are on the land-facing
    // front (+Z); the sails open toward the harbour (−Z). Water is the globe's.
    ground = '#5b7f8c';
    // Warm pink Tarana granite — SMOOTH (no stone map, which reads as brown wood).
    const gran = new THREE.MeshStandardMaterial({ color: '#c6b0a6', roughness: 0.72, metalness: 0.02 });
    const granDk = new THREE.MeshStandardMaterial({ color: '#a08a80', roughness: 0.78, metalness: 0.02 });
    const granLt = new THREE.MeshStandardMaterial({ color: '#d3c1b7', roughness: 0.66, metalness: 0.02 });
    // Two tile tones alternate per shell so each sail reads separately.
    const tileA = new THREE.MeshStandardMaterial({ color: '#eef0ea', roughness: 0.33, metalness: 0.05, side: THREE.DoubleSide });
    const tileB = new THREE.MeshStandardMaterial({ color: '#e2e6df', roughness: 0.4, metalness: 0.04, side: THREE.DoubleSide });
    const tileFor = (i: number) => (i % 2 ? tileB : tileA);

    // --- The peninsula plinth + stepped podium platform. The main platform's
    // REAR face is pulled forward to z=-20, leaving the low plinth as an open
    // harbour terrace behind it for the podium colonnade to stand on. ---
    group.add(matBlock(33, 1.2, 47, 0, 0.6, -3, granDk)); // low plinth skirting the point (rear terrace to z≈-26)
    group.add(matBlock(29.5, 2.3, 36, 0, 1.75, -2, gran)); // main podium platform, rear face at z=-20
    const podTop = 2.9; // top of the main platform
    group.add(matBlock(24.5, 1.3, 28, 0, podTop + 0.65, -5, granLt)); // raised inner podium the halls stand on
    const base = podTop + 1.3; // shells spring from here
    // The grand Monumental Steps, full width, cascading to the water on the front.
    const nSteps = 9;
    for (let s = 0; s < nSteps; s++) {
      const f = s / nSteps;
      const y = podTop * (1 - f);
      const z = 16 + s * 0.85;
      group.add(matBlock(29.5 - s * 0.4, podTop / nSteps + 0.12, 1.0, 0, y - podTop / (2 * nSteps) + 0.1, z, s % 2 ? gran : granLt));
    }

    // --- A cluster of sails: shells stepping down in size toward the land (+Z),
    // each a full-bellied spherical petal soaring to a fine apex. width = mouth
    // spread, height = apex, depth = how far the belly billows along the axis. ---
    type Sail = { mz: number; width: number; height: number; depth: number; glass?: boolean };
    const cluster = (cx: number, rotY: number, sails: Sail[]) => {
      sails.forEach((sh, i) => {
        const s = operaShell(sh.width, sh.height, sh.depth, tileFor(i), sh.glass);
        s.position.set(cx, base, sh.mz);
        s.rotation.y = rotY;
        group.add(s);
      });
    };
    // Concert Hall — the taller western cluster. (Depths kept shallow enough that
    // the rearmost mouth clears z≈-21, leaving the harbour terrace free.)
    cluster(-7, -0.06, [
      { mz: -15.5, width: 15.5, height: 16.5, depth: 11, glass: true },
      { mz: -11, width: 13.5, height: 13.5, depth: 10, glass: true },
      { mz: -7, width: 11.2, height: 10.2, depth: 9 },
      { mz: -3, width: 8.8, height: 6.8, depth: 7.5 },
    ]);
    // Joan Sutherland Theatre — the slightly smaller eastern cluster, staggered.
    cluster(6.8, 0.06, [
      { mz: -13, width: 13.2, height: 13.5, depth: 10.5, glass: true },
      { mz: -9, width: 11.2, height: 10.6, depth: 9.5 },
      { mz: -5, width: 8.8, height: 7.4, depth: 8 },
    ]);
    // The Bennelong restaurant — a small separate shell set off to one side (east),
    // toward the land end, its own little cluster of sails opening to the harbour.
    cluster(12, 0.18, [
      { mz: -1.5, width: 6.6, height: 6, depth: 6.5 },
      { mz: 2, width: 5.4, height: 4.4, depth: 5 },
      { mz: 5, width: 4.2, height: 3.0, depth: 4 },
    ]);

    // --- The monumental podium colonnade: an arcade of real arches along the
    // podium's REAR harbour terrace (the far −Z edge, behind the sails). The
    // arches stand FREE on the plinth terrace, a deep open loggia between them
    // and the pulled-back podium wall, so daylight falls through every opening —
    // extruded arch holes, not flat boxes (the aqueduct/amphitheatre technique). ---
    const opArch = (w: number, h: number, hwFrac: number, springFrac: number, dep: number): THREE.ExtrudeGeometry => {
      const sp = new THREE.Shape();
      sp.moveTo(-w / 2, 0);
      sp.lineTo(w / 2, 0);
      sp.lineTo(w / 2, h);
      sp.lineTo(-w / 2, h);
      sp.closePath();
      const hw = w * hwFrac;
      const spring = h * springFrac;
      const hole = new THREE.Path();
      hole.moveTo(-hw, 0);
      hole.lineTo(-hw, spring);
      hole.absarc(0, spring, hw, Math.PI, 0, true);
      hole.lineTo(hw, 0);
      hole.closePath();
      sp.holes.push(hole);
      const eg = new THREE.ExtrudeGeometry(sp, { depth: dep, bevelEnabled: false, curveSegments: 18 });
      eg.translate(0, 0, -dep / 2);
      return eg;
    };
    const arcSpan = 27;
    const arcBays = 9;
    const arcBayW = arcSpan / arcBays;
    const arcH = 5.0;
    const arcY = 1.2; // stands on the plinth terrace
    const arcZ = -24; // out at the harbour edge, a deep loggia in front of the podium wall
    const arcGeo = opArch(arcBayW + 0.05, arcH, 0.4, 0.5, 1.7);
    for (let i = 0; i < arcBays; i++) {
      const ax = -arcSpan / 2 + arcBayW * (i + 0.5);
      const p = new THREE.Mesh(arcGeo, i % 2 ? gran : granLt);
      p.position.set(ax, arcY, arcZ);
      group.add(p);
    }
    // A slim cornice capping the colonnade, tying the bays into one arcade.
    group.add(matBlock(arcSpan + 1.4, 0.55, 2.1, 0, arcY + arcH + 0.25, arcZ, granDk));
  } else if (model === 'machu-picchu') {
    ground = '#3d5a2c';
    buildMachuPicchu(group, ruined);
  } else if (model === 'edinburgh-castle') {
    // Castle Rock and the castle on it, through its history (edinburghCastle.ts).
    ground = '#4f6236';
    buildEdinburghCastle(group, buildFrac, stoneMat);
  } else if (model === 'neuschwanstein') {
    // King Ludwig II's castle on its ridge, through its history (neuschwanstein.ts).
    ground = '#3d5a2c';
    buildNeuschwanstein(group, buildFrac, stoneMat);
  } else if (model === 'nottingham-castle') {
    // Castle Rock and what stood on it, through its history (nottinghamCastle.ts).
    ground = '#4f6236';
    buildNottinghamCastle(group, buildFrac, stoneMat);
  } else if (model === 'bolsover-castle') {
    // The Little Castle, the Terrace Range, the Riding House range and the
    // Fountain Garden, through their history (bolsoverCastle.ts).
    ground = '#5f7340';
    buildBolsoverCastle(group, buildFrac, stoneMat);
  } else if (model === 'crooked-spire') {
    // Chesterfield's parish church and its twisted spire, through its history (crookedSpire.ts).
    ground = '#55693c';
    buildCrookedSpire(group, buildFrac);
  } else if (model === 'royal-mile') {
    // The Royal Mile from the Castle Esplanade to the Netherbow, through its
    // history (royalMile.ts). A representation, not a survey.
    ground = '#5f7a3d';
    buildRoyalMile(group, buildFrac, stoneMat);
  } else if (isGwSectionModel(model)) {
    // A Great Wall section on its surveyed ridge, through its history
    // (greatWallSections.ts): the OSM line, towers and gates, true metres.
    ground = GW_SPECS[GW_SECTION_MODELS[model]].land === 'gobi' ? '#9a8560' : '#55603a';
    buildGreatWallSection(group, model, buildFrac, ruined);
  } else if (model === 'canongate') {
    // The lower Royal Mile: the Canongate from the Netherbow to Holyroodhouse
    // and Holyrood Abbey, through its history (canongate.ts). A representation.
    ground = '#5f7a3d';
    buildCanongate(group, buildFrac, stoneMat);
  } else if (model === 'chatsworth') {
    // Chatsworth House and the garden beside it, through its history (chatsworth.ts).
    ground = '#74914b';
    buildChatsworth(group, buildFrac, stoneMat);
  } else if (model === 'hardwick-hall') {
    // Hardwick Hall and the Old Hall beside it, through their history (hardwickHall.ts).
    ground = '#6f8c48';
    buildHardwickHall(group, buildFrac, stoneMat);
  } else if (model === 'wollaton-hall') {
    // Wollaton Hall, Nottingham, through its history (wollatonHall.ts).
    ground = '#6f8f45';
    buildWollatonHall(group, buildFrac, stoneMat);
  } else if (model === 'derby-cathedral') {
    // Derby Cathedral: the 16th-century tower and James Gibbs's church, through
    // its history (derbyCathedral.ts). A representation.
    ground = '#6d8247';
    buildDerbyCathedral(group, buildFrac);
  } else if (model === 'peveril-castle') {
    // Peveril Castle on its crag at Castleton, through its history, to the
    // fragmentary ruin of today (peverilCastle.ts). A representation.
    ground = '#6f8a49';
    buildPeverilCastle(group, buildFrac);
    // It builds its own ruin (the last stage): never the generic collapse.
    group.userData.selfRuined = true;
  } else if (model === 'haddon-hall') {
    // Haddon Hall on its slope above the Wye, from the medieval house to the
    // long gallery and terraced garden (haddonHall.ts). A representation. It
    // stands roofed today: it never builds a ruin.
    ground = '#6d8d48';
    buildHaddonHall(group, buildFrac);
    group.userData.selfRuined = true;
  } else if (model === 'hadrians-wall') {
    // Hadrian's Wall at Sewingshields, AD 122 to today (hadriansWall.ts): the
    // OSM line, turrets and milecastles in true metres. A representation. It
    // builds its own ruin (today's consolidated remains).
    ground = '#6c7a46';
    buildHadriansWall(group, buildFrac, ruined);
  } else if (model === 'white-house') {
    // The White House, Washington, D.C., from Hoban's house (1792) to the new
    // East Wing under construction (2026), through its history (whiteHouse.ts).
    // A representation; the new wing is a massing of what is reported built.
    ground = '#6f8f47';
    buildWhiteHouse(group, buildFrac);
    // Never a generic ruin: its burned stage (1814) is built by the model.
    group.userData.selfRuined = true;
  } else if (model.startsWith('meso-')) {
    // A whole-site temple measured off OpenStreetMap (scripts/build-meso-site.mjs).
    const spec = (MESO_TEMPLES as MesoTemple[]).find((t) => t.model === model);
    if (spec) {
      ground = '#4f5d38';
      group.add(buildMesoTemple(spec, ruined));
      if (ruined) group.userData.selfRuined = true;
    }
  } else if (model === 'terracotta-army') {
    ground = '#8a7556';
    buildTerracottaArmy(group, ruined);
  } else if (isPrecursorModel(model)) {
    // Below the surface, in true metres (lib/precursorMesh.ts — the same mesh
    // scripts/build-precursor-models.mjs writes for the globe): the claimed
    // Ravne tunnels under the ground, Bimini's beachrock and Yonaguni's
    // natural stepped rock under the sea. The viewer keeps them BELOW its
    // ground and turns that ground see-through (belowSurface).
    const m = precursorMesh(model);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(m.positions, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(m.normals, 3));
    g.setAttribute('color', new THREE.BufferAttribute(m.colors, 3));
    g.setIndex(new THREE.BufferAttribute(m.indices, 1));
    group.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })));
    ground = PRECURSOR_SETTING[model] === 'sea' ? '#2f6f86' : '#6f6a4a';
    group.userData.belowSurface = PRECURSOR_SETTING[model];
  } else if (isLandmarkModel(model)) {
    // 3D monuments batch 2, in true metres (lib/landmarkMesh.ts — the same
    // mesh scripts/build-landmark-models.mjs writes for the globe). A build
    // fraction picks the matching dated stage (-b30 at 0.3 and so on), so the
    // render harness can show them (BUILD_FRAC=0.3).
    const bStage = buildFrac != null && buildFrac < 1
      ? (LANDMARK_STAGES[model] ?? []).filter((s) => /^-b\d+$/.test(s) && +s.slice(2) <= buildFrac * 100 + 1e-6).pop() ?? ''
      : '';
    const m = landmarkMesh(model, bStage);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(m.positions, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(m.normals, 3));
    g.setAttribute('color', new THREE.BufferAttribute(m.colors, 3));
    g.setIndex(new THREE.BufferAttribute(m.indices, 1));
    group.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })));
    ground = model === 'pompeys-pillar' ? '#b8a27c' : '#8a8a78';
  } else {
    // The honest generic ruin — megaliths, stone circles, and anything
    // without a handcrafted model: weathered standing stones and a fallen
    // slab on a low platform. (The old fallback was three stacked tiers,
    // which quietly turned every unmodelled monument into a ziggurat —
    // the Captain kept meeting them and finally caught it.)
    group.add(block(11, 0.7, 8, 0, 0.35, 0, STONE));
    const n = 7;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const s = block(
        1.1,
        2.6 + (i % 3) * 0.5,
        0.8,
        Math.cos(a) * 3.4,
        2.0,
        Math.sin(a) * 2.6,
        '#9a8f80',
        -a,
      );
      weather(s, 0.12);
      group.add(s);
    }
    const fallen = block(2.6, 0.6, 1.0, 1.2, 1.05, 0.4, '#8a7f70');
    fallen.rotation.z = 0.15;
    group.add(fallen);
  }

  return { group, ground };
}

/* ------------------------------------------------------------------ *
 * Real terrain: stitch a 3×3 patch of Esri World Imagery tiles centred
 * on the site into one texture for the ground disc.
 * ------------------------------------------------------------------ */
/** Ground offset (scene units) that puts the requested lat/lon at the scene
 * origin: the 3×3 tile patch is centred on the middle TILE, and a site can sit
 * anywhere inside that tile — up to half a tile off-centre. Monuments looked
 * displaced from their real footprints (the Captain caught the Parthenon
 * standing beside itself) until the ground is shifted by this. */
export interface GroundShift { x: number; z: number }

export function loadSatelliteGround(
  lat: number,
  lon: number,
  onReady: (tex: THREE.CanvasTexture, shift: GroundShift) => void,
  zoom = 16,
) {
  // Esri has no imagery at high zoom for some rural/jungle sites (Tikal,
  // Olympia): it returns a near-uniform "map data not yet available"
  // placeholder WITH HTTP 200, so onerror never fires and the monument stood
  // on a blank disc. Detect a near-featureless result by pixel variance and
  // step the zoom down until real imagery appears (bottoming out at z12).
  const MIN_ZOOM = 12;
  const attempt = (z: number) => {
    const n = 2 ** z;
    const latR = (lat * Math.PI) / 180;
    const xf = ((lon + 180) / 360) * n; // continuous tile coords of the site
    const yf = ((1 - Math.log(Math.tan(latR) + 1 / Math.cos(latR)) / Math.PI) / 2) * n;
    const xt = Math.floor(xf);
    const yt = Math.floor(yf);
    // Where the site sits relative to the patch centre (the middle tile's
    // centre), in scene units. Tile x grows east (+X); tile y grows south (+Z).
    const unitsPerTile = 80 / 3;
    const shift: GroundShift = { x: -(xf - (xt + 0.5)) * unitsPerTile, z: -(yf - (yt + 0.5)) * unitsPerTile };

    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 768;
    const ctx = canvas.getContext('2d')!;
    let loaded = 0;
    let settled = false;
    // Esri's placeholder tile at this zoom, sampled once it loads (null when
    // it can't be read — then only the variance check below applies).
    let missingRef: number[] | null = null;

    const finish = () => {
      if (settled) return;
      settled = true;
      let flat = false;
      try {
        // A patch only PARTLY off the imagery (the Nazca Hummingbird sits on
        // such an edge) still varies plenty overall, so the variance test
        // alone kept grey placeholder tiles around the monument. Check each
        // of the nine tiles against the placeholder too.
        for (let ty = 0; ty < 3 && !flat; ty++) {
          for (let tx = 0; tx < 3 && !flat; tx++) {
            const tile = ctx.getImageData(tx * 256, ty * 256, 256, 256).data;
            if (isMissingTile(sampleTile(tile), missingRef)) flat = true;
          }
        }
        // Luminance spread over a sparse sample — placeholder tiles are
        // near-uniform; any real imagery (even open desert) varies far more.
        const d = ctx.getImageData(0, 0, 768, 768).data;
        let sum = 0;
        let sum2 = 0;
        let count = 0;
        for (let y = 8; y < 768; y += 24) {
          for (let x = 8; x < 768; x += 24) {
            const i = (y * 768 + x) * 4;
            const l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
            sum += l;
            sum2 += l * l;
            count++;
          }
        }
        const sd = Math.sqrt(Math.max(0, sum2 / count - (sum / count) ** 2));
        flat = sd < 7;
      } catch {
        /* tainted canvas etc. — just use what we have */
      }
      if (flat && z > MIN_ZOOM) {
        attempt(z - 1);
        return;
      }
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      onReady(tex, shift);
    };

    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          ctx.drawImage(img, (dx + 1) * 256, (dy + 1) * 256, 256, 256);
          loaded++;
          if (loaded === 10) finish();
        };
        img.onerror = () => {
          // A missing tile at this zoom — retry the whole patch a level out
          // (offline still ends at MIN_ZOOM and keeps the flat-colour ground).
          if (!settled && z > MIN_ZOOM) {
            settled = true;
            attempt(z - 1);
          }
        };
        img.src = esriTileUrl(z, yt + dy, xt + dx);
      }
    }

    const ref = new Image();
    ref.crossOrigin = 'anonymous';
    ref.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = c.height = 256;
        const rc = c.getContext('2d')!;
        rc.drawImage(ref, 0, 0, 256, 256);
        missingRef = sampleTile(rc.getImageData(0, 0, 256, 256).data);
      } catch {
        /* tainted — fall back to the variance check */
      }
      loaded++;
      if (loaded === 10) finish();
    };
    ref.onerror = () => {
      loaded++;
      if (loaded === 10) finish();
    };
    ref.src = esriMissingTileUrl(z);
  };
  attempt(zoom);
}

/**
 * Monument3D — a procedural 3D impression of an ancient site standing on real
 * satellite terrain, under a slow day/night cycle. Drag to orbit.
 */
/** Stonehenge's three building phases (its phase bar; buildModel's `phase` 1-3). */
const STONEHENGE_CHIPS: PhaseChip[] = [
  { year: 'c. 3000 BCE', label: 'Earthwork' },
  { year: 'c. 2500 BCE', label: 'Bluestones' },
  { year: 'c. 2400 BCE', label: 'Sarsens' },
];

export default function Monument3D({ model, title, lat, lon, year, onClose }: Monument3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  // Stonehenge grew over ~1,500 years; this picks which construction phase to
  // show (3 = complete). Only surfaced for the stonehenge model.
  const [phase, setPhase] = useState(3);

  // Monuments that changed through time (Nottingham Castle) open on the life-
  // phase in force at the timeline's year; a bar steps through the others.
  const phases = phasesFor(title);
  const [lifeIdx, setLifeIdx] = useState(() => (phases ? phaseIndexAt(phases, year ?? 2026) : 0));
  const effModel = phases ? phases[lifeIdx].model : model;
  const burning = phases?.[lifeIdx].state === 'burning';
  const ruined = phases?.[lifeIdx].state === 'ruin';
  const libertyView = useRef<OrbitControls | null>(null);
  const adjustView = (azimuth: number, elevation: number, zoom = 1) => {
    const orbit = libertyView.current;
    if (!orbit) return;
    const offset = orbit.object.position.clone().sub(orbit.target);
    const view = new THREE.Spherical().setFromVector3(offset);
    view.theta += THREE.MathUtils.degToRad(azimuth);
    view.phi = THREE.MathUtils.clamp(view.phi - THREE.MathUtils.degToRad(elevation), 0.01, orbit.maxPolarAngle);
    view.radius *= zoom;
    orbit.object.position.copy(orbit.target).add(offset.setFromSpherical(view));
    orbit.update();
  };

  // Sky/sun state, driven by the SkyDial. Opens on today, mid-morning, gently
  // auto-advancing so the day still passes on its own until you grab the dial.
  const [sky, setSky] = useState<SkyState>(() => ({ date: new Date(), solarHours: 9, auto: true, moonPhase: 0.5, temperature: 18, cloud: 0.1 }));
  const skyRef = useRef<SkyState>(sky);
  const latVal = lat ?? 45;
  useEffect(() => { skyRef.current = sky; }, [sky]);

  // Auto "watch a day pass" — advance local solar time until the user takes over.
  useEffect(() => {
    if (!sky.auto) return;
    const id = setInterval(() => {
      setSky((s) => ({ ...s, solarHours: (s.solarHours + 0.03) % 24 }));
    }, 80);
    return () => clearInterval(id);
  }, [sky.auto]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const { group, ground } = buildModel(effModel, phase, title, phases?.[lifeIdx]?.sea, phases?.[lifeIdx]?.build, ruined);
    if (ruined && !group.userData.selfRuined) ruinify(group);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#10151f');
    // Fade the ground GRADUALLY to a far horizon (not a near ring), so the flat
    // apron reads as an expansive plain hazing into the distance rather than a
    // small curved ball whose edge dips away right past the monument.
    scene.fog = new THREE.Fog('#10151f', 90, 720);

    const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 1500);
    camera.position.set(0, 9, 20);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    // Lite mode (weak PCs, phones): one pixel per CSS pixel, no shadows.
    renderer.setPixelRatio(isLite() ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = !isLite();
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Environment lighting: reflected fill from every direction, so stone
    // faces away from the sun still read as material instead of flat shadow.
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    scene.environment = envTex;
    scene.environmentIntensity = 0.35;

    const controls = new OrbitControls(camera, renderer.domElement);
    if (effModel === 'liberty') libertyView.current = controls;
    controls.enableDamping = true;
    // The camera holds still; the visitor drags to look around at their pace.
    controls.autoRotate = false;
    controls.target.set(0, 2.5, 0);
    controls.maxPolarAngle = Math.PI / 2.05;
    controls.minDistance = 8;
    controls.maxDistance = 170;

    const hemi = new THREE.HemisphereLight(0xcfe3ff, 0x40402f, 1.0);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffffff, 1.5);
    sun.position.set(20, 30, 15);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    // Shadow box covers the whole 40-radius ground disc, so dawn/dusk
    // shadows can stretch right across it as the sun orbits.
    sun.shadow.camera.left = -45;
    sun.shadow.camera.right = 45;
    sun.shadow.camera.top = 45;
    sun.shadow.camera.bottom = -45;
    sun.shadow.camera.near = 5;
    sun.shadow.camera.far = 130;
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias = -0.0002;
    sun.shadow.normalBias = 0.4;
    scene.add(sun);

    const groundMat = new THREE.MeshStandardMaterial({ color: ground, roughness: 1 });
    // Real dry-earth maps fade in under the monument (the satellite drape
    // below still wins if it arrives — it carries the actual site).
    {
      const gl = new THREE.TextureLoader();
      gl.load(`${import.meta.env.BASE_URL}textures/ground_diff.jpg`, (t) => {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(7, 7);
        t.colorSpace = THREE.SRGBColorSpace;
        if (!groundMat.map) {
          groundMat.map = t;
          groundMat.color.set('#cfc4ae');
          groundMat.needsUpdate = true;
        }
      });
      gl.load(`${import.meta.env.BASE_URL}textures/ground_rough.jpg`, (t) => {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(7, 7);
        groundMat.roughnessMap = t;
        groundMat.needsUpdate = true;
      });
    }
    // A crater carries its own ground, dug below this one: leave it a hole.
    const holeR = group.userData.groundHoleR as number | undefined;
    const groundMesh = new THREE.Mesh(holeR ? new THREE.RingGeometry(holeR, 40, 48, 1) : new THREE.CircleGeometry(40, 48), groundMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);
    // A broad ground apron reaching well past the satellite disc, so the monument
    // sits on an expansive flat plain that hazes into the horizon under the fog —
    // instead of perching on a tiny curved "planet" whose edge dips away on every
    // side (the "alignment still off" the Captain kept seeing once the tilt was
    // fixed). Sits just under the imagery so the real tiles still read on top.
    const apron = new THREE.Mesh(
      new THREE.CircleGeometry(1000, 96),
      new THREE.MeshStandardMaterial({ color: ground, roughness: 1 }),
    );
    apron.rotation.x = -Math.PI / 2;
    apron.position.y = -0.04;
    apron.receiveShadow = true;
    scene.add(apron);
    // A model below the surface (precursorMesh): the ground — or the sea, tinted
    // blue — goes see-through so the tunnels or the seabed show beneath it.
    const below = group.userData.belowSurface as 'sea' | 'ground' | undefined;
    if (below) {
      for (const m of [groundMat, apron.material as THREE.MeshStandardMaterial]) {
        m.transparent = true;
        m.opacity = below === 'sea' ? 0.3 : 0.4;
        m.depthWrite = false;
        if (below === 'sea') m.color.set('#3d8fae');
      }
    }
    // Orient, size & frame Stonehenge to the real summer-solstice sunrise. The
    // Heel Stone sits on local +Z; we aim that axis at the true sunrise bearing
    // (scene north = +Z) so the sun rises straight over it, shrink the ring to
    // its real ~33 m on the tightened imagery, and stand the camera on the
    // opposite (south-west) side, behind the great trilithon, looking NE along
    // the axis — the classic view of the sun rising through the tallest stones.
    let groundZoom = 16;
    if (model === 'stonehenge') {
      const A = solsticeSunriseAzimuth(latVal) * (Math.PI / 180);
      const vx = Math.sin(A), vz = Math.cos(A); // sunrise bearing, scene north +Z
      group.rotation.y = A;
      group.scale.setScalar(0.71); // ~33 m ring to match the z18 satellite patch
      // Low and to the SW, looking NE across the ring toward the Heel Stone and
      // the rising sun — near eye level so the sun clears the stones, not the top.
      camera.position.set(-vx * 16, 3.4, -vz * 16);
      controls.target.set(vx * 6, 2.4, vz * 6);
      controls.update();
      groundZoom = 18; // tighter imagery so the real ring marries the real site
    } else {
      // Every other monument fits itself to the real world: measure its
      // footprint, scale it to its true width, pull the satellite in to match,
      // and turn it to face the right way. The camera then frames whatever size
      // that produces (a squat pyramid or a tall pagoda alike).
      const fpBox = new THREE.Box3();
      group.traverse((o) => {
        if (o instanceof THREE.Mesh && !o.userData.noShadow) fpBox.expandByObject(o);
      });
      const fpSize = fpBox.getSize(new THREE.Vector3());
      const footprint = Math.max(fpSize.x, fpSize.z) || 10;
      const { widthM, facingDeg } = fitFor(title, effModel);
      const fit = computeFit(footprint, widthM, latVal);
      group.scale.setScalar(fit.scale);
      group.rotation.y = facingDeg * (Math.PI / 180);
      groundZoom = fit.zoom;
      // Frame the model from its scaled bounds — a steady 3/4 view.
      group.updateMatrixWorld(true);
      const sBox = new THREE.Box3();
      group.traverse((o) => {
        if (o instanceof THREE.Mesh && !o.userData.noShadow) sBox.expandByObject(o);
      });
      // Seat the model on the ground. Most archetypes are built base-at-y=0,
      // but a few pivot off it — the leaning tower tilts about its base and dips
      // below zero — so drop (or lift) the whole group until its lowest point
      // rests on the terrain. No-op for models already grounded.
      // (Not a model that lies BELOW the surface: it keeps its true depth.)
      if (!group.userData.belowSurface) group.position.y -= sBox.min.y;
      const sSize = sBox.getSize(new THREE.Vector3());
      const maxDim = Math.max(sSize.x, sSize.y, sSize.z) || 20;
      // Flat, wide models (the Richat's rings, stone circles) would be missed by
      // the tall-monument framing — the camera would aim at empty air above them.
      // When the footprint dwarfs the height, aim near the ground and pull in.
      // The Giza scene is wide too, but it has TALL pyramids — the low flat
      // camera tips its ground onto its edge, so it keeps the normal 3/4 view.
      const flat = effModel !== 'giza' && sSize.y < 0.4 * Math.max(sSize.x, sSize.z);
      if (flat) {
        // Flat, wide models (the Richat's rings, stone circles): a low, pulled-in
        // camera so the footprint fills the view rather than empty air above it.
        const dist = maxDim * 1.15 + 6;
        camera.position.set(0, maxDim * 0.4 + 2, dist);
        controls.target.set(0, sSize.y * 0.6, 0);
      } else {
        // Everything with real height: frame the bounding sphere from a FIXED ~30°
        // elevation. The old formula derived the angle from proportions, so a tall
        // model (a tower, the London Eye, Stonehenge) put the camera only ~10° up
        // and the ground fell away edge-on — the "90° off" tilt. A fixed elevation
        // keeps the terrain reading as a floor for squat and tall alike.
        const R = 0.5 * Math.hypot(sSize.x, sSize.y, sSize.z);
        const el = (30 * Math.PI) / 180; // elevation above the ground
        const az = (28 * Math.PI) / 180; // swing to the side for a 3/4 view
        const dist = (R / Math.tan((48 * Math.PI) / 180 / 2)) * 1.05; // 48° = camera FOV
        const ty = sSize.y * 0.42;
        camera.position.set(
          Math.sin(az) * Math.cos(el) * dist,
          ty + Math.sin(el) * dist,
          Math.cos(az) * Math.cos(el) * dist,
        );
        controls.target.set(0, ty, 0);
      }
      // Look down at a below-surface model's middle, not the empty air above it.
      if (group.userData.belowSurface) controls.target.y = (sBox.min.y + sBox.max.y) / 2;
      controls.update();
    }
    scene.add(group);
    // Every stone casts and catches shadows; sky objects (the comet) opt out.
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh && !obj.userData.noShadow) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });

    // A screen-corner COMPASS (DOM overlay, so nothing in the 3D scene can ever
    // hide it — the earlier in-scene marker was never visible to the Captain).
    // The needle tracks the camera as you orbit. CALIBRATED against real
    // Westminster imagery: the satellite tile puts real north at world −Z and
    // real east at +X, so the red needle points along −Z. On screen that is a
    // rotation of exactly the camera's azimuthal angle — and east then sits 90°
    // clockwise of north, like a real map compass.
    container.style.position = 'relative';
    const compassEl = document.createElement('div');
    compassEl.title = 'Compass — red points true north on the satellite imagery';
    compassEl.style.cssText =
      'position:absolute;left:12px;bottom:44px;width:64px;height:64px;z-index:6;pointer-events:none;';
    compassEl.innerHTML =
      '<svg viewBox="-32 -32 64 64" width="64" height="64" style="display:block">' +
      '<circle r="30" fill="rgba(10,16,24,0.72)" stroke="rgba(255,255,255,0.4)" stroke-width="1.5"/>' +
      '<g class="m3d-rose">' +
      '<polygon points="0,-25 6,2 -6,2" fill="#ff3b2d"/>' + // red needle → true north
      '<polygon points="0,25 6,2 -6,2" fill="#c9d2da"/>' + // pale tail → south
      '<rect x="14" y="-2" width="11" height="4" rx="1" fill="#37c55f"/>' + // green tick → east
      '<text x="0" y="-13" text-anchor="middle" font-size="11" font-weight="800" fill="#fff" font-family="system-ui,sans-serif">N</text>' +
      '</g></svg>';
    container.appendChild(compassEl);
    const roseEl = compassEl.querySelector('.m3d-rose') as SVGGElement;

    // A 'burning' life-phase (Nottingham's 1831 fire): flames licking the walls
    // and smoke rolling off, as children of the already-scaled building.
    const fireSprites: Array<{ s: THREE.Sprite; kind: 'flame' | 'smoke'; by: number; bx: number; seed: number; sc: number }> = [];
    const fireTextures: THREE.Texture[] = [];
    if (burning) {
      const flameTex = makeGlowTexture(['#fff6c0', '#ffcf5a', '#ff7a1a', 'rgba(255,80,10,0)']);
      const smokeTex = makeGlowTexture(['rgba(70,64,58,0.85)', 'rgba(45,42,38,0.5)', 'rgba(30,28,26,0)']);
      fireTextures.push(flameTex, smokeTex);
      const addFx = (tex: THREE.Texture, kind: 'flame' | 'smoke', x: number, y: number, z: number, sc: number) => {
        const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, blending: kind === 'flame' ? THREE.AdditiveBlending : THREE.NormalBlending });
        const sp = new THREE.Sprite(mat);
        sp.scale.set(sc, sc, 1);
        sp.position.set(x, y, z);
        sp.userData.noShadow = true;
        group.add(sp);
        fireSprites.push({ s: sp, kind, by: y, bx: x, seed: Math.random() * 10, sc });
      };
      // A model that knows where it burns says so ([x, y, z, size] in its own
      // units: Nottingham Castle's mansion stands off-centre on top of its
      // rock); the generic boxes burn round their middle.
      const firePts = group.userData.firePoints as Array<[number, number, number, number]> | undefined;
      if (firePts) {
        firePts.forEach(([x, y, z, sc], i) => {
          addFx(flameTex, 'flame', x, y, z, sc);
          if (i % 2 === 0) addFx(smokeTex, 'smoke', x, y + sc * 1.4, z, sc * 2.4);
        });
      } else {
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          addFx(flameTex, 'flame', Math.cos(a) * 5, 1.6 + Math.random() * 4.5, Math.sin(a) * 3, 2 + Math.random() * 1.2);
        }
        for (let i = 0; i < 6; i++) addFx(smokeTex, 'smoke', (Math.random() - 0.5) * 9, 6.5 + Math.random() * 2, (Math.random() - 0.5) * 4, 4.5);
      }
    }

    // Drop in the real satellite ground once the tiles arrive. The shift slides
    // the imagery so the monument's true lat/lon sits exactly under the model
    // (the patch is tile-aligned, so unshifted sites stood up to half a tile
    // from their real footprints — the Captain caught the Parthenon beside itself).
    let groundTex: THREE.CanvasTexture | null = null;
    if (lat !== undefined && lon !== undefined) {
      loadSatelliteGround(lat, lon, (tex, shift) => {
        groundTex = tex;
        groundMat.map = tex;
        groundMat.color.set('#d8d8d8');
        groundMat.needsUpdate = true;
        groundMesh.position.set(shift.x, 0, shift.z);
      }, groundZoom);
    }

    const resize = () => {
      const w = container.clientWidth || 1;
      const h = container.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    if (import.meta.env.DEV) {
      (window as unknown as { __mon3d?: object }).__mon3d = { renderer, scene, camera };
    }

    // --- Day/night: the sun is where it really is, for the site's latitude,
    // the chosen date and the chosen local solar time (all set on the dial). ---
    const DAY_SKY = new THREE.Color('#87add0');
    const DUSK_SKY = new THREE.Color('#b86a3e');
    const NIGHT_SKY = new THREE.Color('#070b16');
    const skyColor = new THREE.Color();

    // A visible sun disc that crosses the sky (the directional light itself is
    // invisible). Soft radial glow, unfogged so it reads at sky distance.
    const sunSprite = (() => {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const g = c.getContext('2d')!;
      const grad = g.createRadialGradient(64, 64, 3, 64, 64, 64);
      grad.addColorStop(0, 'rgba(255,255,244,1)');
      grad.addColorStop(0.16, 'rgba(255,241,196,0.96)');
      grad.addColorStop(0.5, 'rgba(255,201,112,0.34)');
      grad.addColorStop(1, 'rgba(255,180,90,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, 128, 128);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
      const sp = new THREE.Sprite(mat);
      sp.scale.set(28, 28, 1);
      return sp;
    })();
    scene.add(sunSprite);

    // The moon: a real sphere lit by a dedicated light aimed from the sun's
    // direction, so its phase is modelled by actual illumination. That light
    // sits on its own layer (1) so it lights ONLY the moon, never the ground.
    const moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(5, 24, 24),
      new THREE.MeshStandardMaterial({ color: '#d9d9e4', roughness: 1, emissive: '#0b0b14', emissiveIntensity: 0.16 }),
    );
    moonMesh.layers.enable(1);
    const moonLight = new THREE.DirectionalLight(0xfffdf5, 2.6);
    moonLight.layers.set(1);
    scene.add(moonMesh, moonLight);
    // A faint cool wash on the scene when the moon is up and the sun is down.
    const moonGlow = new THREE.DirectionalLight(0x9fb6e0, 0);
    scene.add(moonGlow);

    let raf = 0;
    const animate = () => {
      const { date, solarHours } = skyRef.current;
      const dir = sunDirection(date, solarHours, latVal);
      const s = dir.y; // sine of the sun's altitude: >0 day, <0 night
      // Scene frame matches the satellite ground: east +X, up +Y, north +Z.
      const sx = dir.x, sy = dir.y, sz = dir.z;
      sun.position.set(sx * 40, sy * 40, sz * 40);
      const cl = skyRef.current.cloud ?? 0;
      sun.intensity = Math.max(0, s) * 2.4 * (1 - cl * 0.65);
      sun.color.setHSL(0.085, Math.min(1, Math.max(0, 0.9 - s)), 0.62 + 0.3 * Math.max(0, s));
      hemi.intensity = (0.3 + Math.max(0, s) * 1.0) * (1 - cl * 0.35);
      // The visible sun rides a far sky-dome along the same bearing.
      sunSprite.position.set(sx * 180, sy * 180, sz * 180);
      sunSprite.visible = s > -0.06;
      const warm = Math.max(0, Math.min(1, (0.32 - s) / 0.5)); // redder near the horizon
      (sunSprite.material as THREE.SpriteMaterial).color.setHSL(0.12 - warm * 0.07, 0.85, 0.72);

      // The moon lags the sun by its phase; the moon-light comes from the sun's
      // direction so the visible sphere shows the right phase. A cool glow lifts
      // the scene out of pitch black on a moonlit night.
      const mp = Number.isFinite(skyRef.current.moonPhase) ? skyRef.current.moonPhase : 0.5;
      const moonHours = ((solarHours + mp * 24) % 24 + 24) % 24;
      const md = sunDirection(date, moonHours, latVal);
      moonMesh.position.set(md.x * 178, md.y * 178, md.z * 178);
      moonMesh.visible = md.y > -0.03;
      moonLight.position.set(sx, sy, sz); // lit from the sun → correct phase
      moonGlow.position.set(md.x, md.y, md.z);
      moonGlow.intensity = s < 0.04 && md.y > 0 ? 0.28 * Math.min(1, md.y * 2.5) : 0;

      // Sky: night below horizon, warm band near it, blue when high.
      if (s < -0.18) skyColor.copy(NIGHT_SKY);
      else if (s < 0.22) {
        const k = (s + 0.18) / 0.4;
        skyColor.copy(NIGHT_SKY).lerp(DUSK_SKY, Math.min(1, k * 1.6));
        if (k > 0.62) skyColor.lerp(DAY_SKY, (k - 0.62) / 0.38);
      } else skyColor.copy(DAY_SKY);
      skyColor.lerp(new THREE.Color(0x69747f), cl * 0.7); // cloud greys the sky
      (scene.background as THREE.Color).copy(skyColor);
      scene.fog!.color.copy(skyColor);

      // Flicker the flames and roll the smoke upward (the 1831 fire).
      if (fireSprites.length) {
        const ft = performance.now() / 1000;
        for (const f of fireSprites) {
          if (f.kind === 'flame') {
            const fl = 0.7 + 0.4 * Math.abs(Math.sin(ft * 7 + f.seed) * Math.sin(ft * 11 + f.seed * 1.7));
            f.s.scale.set(f.sc * fl, f.sc * fl * 1.3, 1);
            f.s.position.y = f.by + 0.3 * Math.sin(ft * 6 + f.seed);
          } else {
            f.s.position.y += 0.02;
            f.s.position.x = f.bx + 0.6 * Math.sin(ft * 0.5 + f.seed);
            const rise = f.s.position.y - f.by;
            (f.s.material as THREE.SpriteMaterial).opacity = Math.max(0, 1 - rise / 6);
            if (rise > 6) f.s.position.y = f.by;
          }
        }
      }

      controls.update();
      // Keep the compass needle on true north (−Z) as the camera orbits.
      roseEl?.setAttribute('transform', `rotate(${THREE.MathUtils.radToDeg(controls.getAzimuthalAngle()).toFixed(1)})`);
      renderer.render(scene, camera);
      raf = requestAnimationFrame(animate);
    };
    animate();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey);
      ro.disconnect();
      libertyView.current = null;
      controls.dispose();
      renderer.dispose();
      envTex.dispose();
      groundTex?.dispose();
      groundMat.dispose();
      sunSprite.material.map?.dispose();
      sunSprite.material.dispose();
      moonMesh.geometry.dispose();
      (moonMesh.material as THREE.Material).dispose();
      fireSprites.forEach((f) => (f.s.material as THREE.Material).dispose());
      fireTextures.forEach((t) => t.dispose());
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
      if (compassEl.parentNode === container) container.removeChild(compassEl);
    };
    // lifeIdx is included so a phase change ALWAYS rebuilds — Atlantis's phases
    // share the 'rings' model and differ only in sea level, which would otherwise
    // never re-render.
  }, [model, effModel, burning, ruined, lifeIdx, lat, lon, phase, onClose]);

  return (
    <div className="bv-overlay" role="dialog" aria-label={`${title} in 3D`}>
      <div className="bv-window">
        <header className="bv-header" onPointerDown={startWindowDrag} title="Drag to move">
          <div>
            <h2>{title}</h2>
            <p>A reconstruction on real satellite terrain — watch a day pass.</p>
          </div>
          <button className="info-close" onClick={onClose} aria-label="Close 3D view">
            ×
          </button>
        </header>
        {model === 'stonehenge' && (
          <PhaseBar
            label="Stonehenge construction phase"
            chips={STONEHENGE_CHIPS}
            selected={phase - 1}
            onSelect={(i) => setPhase(i + 1)}
          />
        )}
        {phases && (
          <PhaseBar
            label={`${title} through time`}
            chips={phases.map((p) => ({ year: p.yearLabel, label: p.label }))}
            selected={lifeIdx}
            onSelect={setLifeIdx}
          />
        )}
        {phases?.[lifeIdx].note && <div className="bv-phase-note" aria-live="polite">{phases[lifeIdx].note}</div>}
        {effModel === 'liberty' && (
          <div className="liberty-view" role="group" aria-label="Statue of Liberty camera">
            <button onClick={() => adjustView(-20, 0)}>Orbit left</button>
            <button onClick={() => adjustView(20, 0)}>Orbit right</button>
            <button onClick={() => adjustView(0, 15)}>View higher</button>
            <button onClick={() => adjustView(0, -15)}>View lower</button>
            <button onClick={() => adjustView(0, 0, 0.8)}>Zoom in</button>
            <button onClick={() => adjustView(0, 0, 1.25)}>Zoom out</button>
          </div>
        )}
        <div className="bv-stage bv-stage-3d">
          <div
            className="battle3d"
            ref={containerRef}
            role={effModel === 'liberty' ? 'img' : undefined}
            aria-label={effModel !== 'liberty' ? undefined : ruined
              ? 'The weathered statue holds her tablet above Fort Wood. Her crown is broken and the torch lies below.'
              : 'Above eleven-pointed Fort Wood and a granite balcony, Liberty wears flowing green copper robes and a seven-ray crown. Her right hand raises a golden flame and her left arm cradles a tablet.'}
          />
          <div className="bv-3d-hint">Drag to orbit · scroll to zoom · a stylised reconstruction, not exact</div>
          <SkyDial
            date={sky.date}
            solarHours={sky.solarHours}
            auto={sky.auto}
            moonPhase={sky.moonPhase}
            temperature={sky.temperature}
            cloud={sky.cloud}
            latitude={latVal}
            title={title}
            onChange={(next) => setSky((s) => ({ ...s, ...next }))}
          />
        </div>
      </div>
    </div>
  );
}
