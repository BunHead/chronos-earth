import * as THREE from 'three';
import { Kit, apron, rnd, rubble } from './wonderKit';
import { PLANT, bronzeScrew, dried, lowPalm, lowPine, lowTree } from './gardenPlants';

/**
 * The Hanging Gardens of Babylon — a REPRESENTATION, and the most uncertain
 * of the Wonders (Dec 2026; reworked 06 Dec 2026 to the Captain's chosen
 * layout). No Babylonian text mentions them and no trace has been found at
 * Babylon; many scholars now think they were Sennacherib's palace garden at
 * Nineveh (see ninevehGarden.ts, the second variant), others that they were
 * never real. Koldewey's vaulted building at Babylon, once thought to be the
 * gardens, is now generally read as storerooms.
 *
 * THE LAYOUT (the Captain's pick, from an artist's reconstruction): a big
 * HORSESHOE of stepped, planted tiers, five high, curving round a large central
 * POOL; stairways down the tiers to a small pier with boats; arched galleries
 * on every tier face; sand-coloured mud brick throughout (no blue glaze); a
 * massive buttressed RIVER WALL with towers along the Euphrates in front; the
 * royal PALACE as big flat-roofed stepped blocks on the left (west); and an
 * arched AQUEDUCT with its water channel coming in on the right (east).
 * It is an artist's picture of the Greek and Roman accounts, not a plan.
 *
 * SOURCES (links in the PR).
 *  - Diodorus Siculus 2.10 (1st century BCE, after Cleitarchus and Ctesias): a
 *    square about 4 plethra (about 120 m) a side; terraces rising one above
 *    another so that it "recalled the shape of a theater"; the uppermost
 *    gallery 50 cubits (about 25 m); brick walls 22 ft (6.7 m) thick; soil deep
 *    enough for great trees; water from the Euphrates. The 120 m and 25 m are
 *    kept: the whole fits a 128 m ground slab and the top tier is 25 m.
 *  - Strabo 16.1.5: water raised from the Euphrates by screws, and a stairway.
 *  - Josephus quoting Berossus: Nebuchadnezzar II built it for his Median queen;
 *    "very high walls, supported by stone pillars".
 *  - Dalley and Archaeology magazine (Nov/Dec 2025): the Nineveh reliefs show a
 *    pillared walkway with layered roofing and trees; Sennacherib's text says
 *    bronze water-lifters (so the screws are bronze).
 *
 * DATES (all hedged; none is a record of the gardens themselves). Building from
 * 605 BCE, the gardens from c. 600 BCE (the pin's date), neglected from a
 * guessed 275 BCE, a ruined mound from a guessed c. 100 CE; not shown after
 * 1899. NOT IN ANY SOURCE, so a guess: the horseshoe, the pool, the number of
 * tiers (five), the river wall and its towers, the palace blocks, the aqueduct,
 * the pier and boats, the colonnade, the trees' kinds, and every stage but the
 * finished one.
 *
 * FRAME. Metres from the pin: x = east, z = south (north = −Z), y = up. The
 * tiers rise toward the north (−Z); the horseshoe opens south to the river
 * wall. Scaled by U. Trees are low-poly (few sides) so the stage stays light.
 *
 * THROUGH TIME (buildFrac, the phase bar and the globe's dated stages):
 *  < 0.45  -b30  605 BCE    building: three tiers of bare brick, scaffolding,
 *                           a dry pool, the river wall half raised
 *  < 0.80  -b60  275 BCE    neglected: trees thinned and brown, the pool low,
 *                           screws broken, some arches fallen in
 *  ≥ 0.80  ''    c. 600 BCE the gardens
 *  ruined  -ruin c. 100 CE  a weathered mud-brick mound, until 1899
 */
export type GardensStage = 'building' | 'complete' | 'neglected' | 'remains';

export function gardensStage(buildFrac: number | undefined, ruined: boolean): GardensStage {
  if (ruined) return 'remains';
  const f = buildFrac ?? 1;
  return f < 0.45 ? 'building' : f < 0.8 ? 'neglected' : 'complete';
}

/** The measurements the tests (and the notes) rely on, in metres. */
export const GARDENS = {
  /** Diodorus: each side about 4 plethra (a plethron about 30 m). */
  sideM: 120,
  /** The ground slab under it all, the same in every stage (it carries the scale). */
  apronM: 128,
  apronH: 0.8,
  /** Diodorus: the uppermost gallery 50 cubits (a cubit about 0.5 m). */
  topM: 25,
  /** Diodorus: brick walls 22 ft thick. */
  wallM: 6.7,
  /** Five tiers, each 5 m high (a guess). */
  terraces: 5,
  /** The pool's middle and its half-widths, and each tier's width (guesses). */
  poolX: 4,
  poolZ: 16,
  poolA: 22,
  poolB: 20,
  tierA: 4.5,
  tierB: 8,
  /** How far the horseshoe wraps round, each side of north (radians): it opens south. */
  wrap: (108 * Math.PI) / 180,
  /** The river wall, standing on the Euphrates' north bank (the river is south of it, to the slab's edge). */
  wallZ0: 44,
  wallZ1: 50,
  /** Metres to model units. */
  U: 0.06,
};

const BRICK = '#cfae7c'; // sand-coloured mud brick
const BRICK_DK = '#b4925f';
const BRICK_LT = '#dcc08f';
const SOIL = '#6b5236';
const TOPGREEN = '#6f8f3e';
const GALLERY = '#2a231c';
const WATER = '#4d7b84';
const TIMBER = '#7a5a38';
const GROUND = '#d6c9ad'; // baked-brick paving between the beds
const SAIL = '#e8dfc8';

type V3 = [number, number, number];

/** Push one triangle, turned so that it faces `hint`. */
function tri(out: number[], p: V3, q: V3, r: V3, hint: V3): void {
  const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2];
  const vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  if (nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) out.push(...p, ...r, ...q);
  else out.push(...p, ...q, ...r);
}
function quad(out: number[], a: V3, b: V3, c: V3, d: V3, hint: V3): void {
  tri(out, a, b, c, hint);
  tri(out, a, c, d, hint);
}
const geo = (pos: number[]): THREE.BufferGeometry => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
};

/** A point on an ellipse round the pool's middle: phi = 0 is north, going round by the east. */
function ep(cx: number, cz: number, a: number, b: number, phi: number): [number, number] {
  return [cx + a * Math.sin(phi), cz - b * Math.cos(phi)];
}

/**
 * One tier of the horseshoe: a ring sector between an inner and an outer ellipse
 * (it wraps `wrap` each side of north), from yb up to yt. Returns the planted top
 * and the brick walls as two geometries, so each can be coloured on its own.
 */
function tierSector(cx: number, cz: number, ai: number, bi: number, ao: number, bo: number, wrap: number,
  yb: number, yt: number, n: number, outerWall: boolean): { top: THREE.BufferGeometry; wall: THREE.BufferGeometry } {
  const top: number[] = [], wall: number[] = [];
  const up: V3 = [0, 1, 0];
  for (let j = 0; j < n; j++) {
    const p0 = -wrap + (2 * wrap * j) / n, p1 = -wrap + (2 * wrap * (j + 1)) / n, pm = (p0 + p1) / 2;
    const [i0x, i0z] = ep(cx, cz, ai, bi, p0), [i1x, i1z] = ep(cx, cz, ai, bi, p1);
    const [o0x, o0z] = ep(cx, cz, ao, bo, p0), [o1x, o1z] = ep(cx, cz, ao, bo, p1);
    quad(top, [i0x, yt, i0z], [o0x, yt, o0z], [o1x, yt, o1z], [i1x, yt, i1z], up);
    const inward: V3 = [-Math.sin(pm) / ai, 0, Math.cos(pm) / bi];
    quad(wall, [i0x, yb, i0z], [i1x, yb, i1z], [i1x, yt, i1z], [i0x, yt, i0z], inward);
    if (outerWall) {
      const outward: V3 = [Math.sin(pm) / ao, 0, -Math.cos(pm) / bo];
      quad(wall, [o0x, yb, o0z], [o1x, yb, o1z], [o1x, yt, o1z], [o0x, yt, o0z], outward);
    }
  }
  for (const s of [-1, 1]) { // the two ends
    const ph = s * wrap;
    const [ix, iz] = ep(cx, cz, ai, bi, ph), [ox, oz] = ep(cx, cz, ao, bo, ph);
    const T: V3 = [s * ai * Math.cos(ph), 0, s * bi * Math.sin(ph)];
    quad(wall, [ix, yb, iz], [ox, yb, oz], [ox, yt, oz], [ix, yt, iz], T);
  }
  return { top: geo(top), wall: geo(wall) };
}

/** A tiny arch-shaped dark recess (rectangle + semicircle), proud of a wall face along +z. */
function archRecess(w: number, h: number): THREE.ExtrudeGeometry {
  const sh = new THREE.Shape();
  const r = w / 2;
  sh.moveTo(-r, 0); sh.lineTo(r, 0); sh.lineTo(r, h - r);
  sh.absarc(0, h - r, r, 0, Math.PI, false);
  sh.lineTo(-r, 0);
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.45, bevelEnabled: false });
  g.translate(0, 0, -0.12);
  return g;
}

export function buildHangingGardens(group: THREE.Group, buildFrac: number | undefined, ruined = false): void {
  const stage = gardensStage(buildFrac, ruined);
  const H = GARDENS;
  const root = new THREE.Group();
  root.name = 'hanging-gardens';
  root.scale.setScalar(H.U);
  group.add(root);
  if (stage === 'remains') group.userData.selfRuined = true;
  const kit = new Kit();
  const half = H.sideM / 2;
  const CX = H.poolX, CZ = H.poolZ;

  apron(kit, H.apronM, H.apronM, H.apronH, stage === 'remains' ? '#c2ab84' : GROUND); // paving while it stands; bare earth once ruined
  const G = H.apronH;
  const rise = H.topM / H.terraces; // 5 m
  const ai = (k: number) => H.poolA + k * H.tierA, bi = (k: number) => H.poolB + k * H.tierB;
  const yTier = (k: number) => G + (k + 1) * rise; // the top of tier k
  const yBase = (k: number) => (k === 0 ? G : yTier(k - 1));

  const STAIRS = [0, -1.08, 1.08]; // the stairways' bearings round the pool (radians from north)
  const stairW = (sp: number) => (sp === 0 ? 6 : 3.4); // the middle stair is wide
  const stairHalf = (sp: number) => (sp === 0 ? 6 : 1.9); // the width kept clear: the middle one has a cascade each side
  const nearStair = (phi: number, a: number, b: number, extra: number) =>
    STAIRS.some((sp) => Math.abs(phi - sp) * Math.hypot(a * Math.cos(phi), b * Math.sin(phi)) < stairHalf(sp) + extra);
  // Is a point on the horseshoe of tiers (not the bowl inside it, nor the open south)?
  const inHorseshoe = (x: number, z: number, margin: number) => {
    const ra = (s: number) => H.poolA + s * (ai(5) - H.poolA), rb = (s: number) => H.poolB + s * (bi(5) - H.poolB);
    const f = (s: number) => ((x - CX) / ra(s)) ** 2 + ((z - CZ) / rb(s)) ** 2;
    const sMax = 1 + margin / (ai(5) - H.poolA);
    if (f(0) <= 1 || f(sMax) > 1) return false;
    let lo = 0, hi = sMax;
    for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (f(m) > 1) lo = m; else hi = m; }
    return Math.abs(Math.atan2((x - CX) / ra(lo), -(z - CZ) / rb(lo))) < H.wrap + 0.02;
  };

  // ---------- THE EUPHRATES, outside the river wall: the water runs right up to the wall's foot ----------
  {
    const sh = new THREE.Shape();
    sh.moveTo(-64, -64); sh.lineTo(64, -64); sh.lineTo(64, -(H.wallZ1 - 0.3)); sh.lineTo(-64, -(H.wallZ1 - 0.3));
    sh.closePath();
    const g = new THREE.ShapeGeometry(sh);
    g.rotateX(-Math.PI / 2);
    g.translate(0, G + 0.15, 0);
    kit.add(g, '#4a7d88', 'marble', undefined, (t) => 0.9 + rnd(t, 9) * 0.2);
  }

  // ---------- THE RUIN: a worn mound, aged and not blown up ----------
  if (stage === 'remains') {
    const n = 44;
    const mound = new THREE.PlaneGeometry(H.sideM + 4, H.sideM + 4, n, n);
    mound.rotateX(-Math.PI / 2);
    const pos = mound.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const x = pos.getX(v), z = pos.getZ(v);
      const rx = (x - CX) / (ai(5)), rz = (z - CZ) / (bi(5));
      const rho = Math.sqrt(rx * rx + rz * rz); // 1 at the horseshoe's outer edge
      const edge = Math.max(Math.abs(x), Math.abs(z)) / (half + 2);
      const north = Math.max(0, Math.min(1, (CZ - z) / bi(5) + 0.25)); // higher in the north, where the top tier stood
      const ring = rho > 0.38 && rho < 1.02 ? Math.sin(Math.PI * Math.min(1, (rho - 0.38) / 0.64)) : 0; // the horseshoe, slumped
      const gully = Math.sin(x * 0.19 + z * 0.05) * 0.8 + Math.cos(z * 0.23 - x * 0.07) * 0.6;
      const fall = Math.max(0, 1 - Math.pow(edge, 3));
      pos.setY(v, G + 0.05 + Math.max(0, (1 + 12 * ring * north + gully * 1.1 * (ring > 0 ? 1 : 0.3)) * fall));
    }
    mound.computeVertexNormals();
    kit.add(mound, '#b09474', 'matte', undefined, (_t, c) => 0.85 + 0.2 * Math.min(1, (c.y - G) / 14));
    // The river wall: worn stubs along its line; the palace: a low broken ridge.
    for (let k = 0; k < 10; k++) kit.masonry(6 + rnd(k, 1) * 8, 6, -56 + k * 12.4, (H.wallZ0 + H.wallZ1) / 2, G, G + 1.5 + rnd(k, 2) * 3.5, BRICK_DK, 0.7, 'matte', 20 + k);
    for (let k = 0; k < 5; k++) kit.masonry(8, 7 + rnd(k, 3) * 6, -54, -38 + k * 14, G, G + 1 + rnd(k, 4) * 3, BRICK_DK, 0.7, 'matte', 40 + k);
    for (let k = 0; k < 4; k++) kit.masonry(1.8, 4, 57, -34 + k * 17, G, G + 1.5 + rnd(k, 5) * 3, BRICK_DK, 0.7, 'matte', 50 + k); // aqueduct stumps
    rubble(kit, 60, 0, 0, H.apronM / 2 - 3, 1.2, BRICK_DK, 31, G, (x, z) => Math.max(Math.abs(x), Math.abs(z)) < half - 2 || Math.max(Math.abs(x), Math.abs(z)) > H.apronM / 2 - 2);
    for (let k = 0; k < 16; k++) {
      const x = (rnd(k, 4) - 0.5) * H.sideM * 0.8, z = (rnd(k, 5) - 0.5) * H.sideM * 0.8;
      kit.add(new THREE.SphereGeometry(1.3 + rnd(k, 6), 6, 4), '#7d7a4a', 'matte',
        new THREE.Matrix4().compose(new THREE.Vector3(x, G + 3, z), new THREE.Quaternion(), new THREE.Vector3(1, 0.5, 1)));
    }
    kit.flush(root, { matte: { roughness: 1 } });
    return;
  }

  const building = stage === 'building';
  const neglected = stage === 'neglected';
  const dry = neglected ? 0.6 : 0;
  const built = building ? 3 : H.terraces; // tiers raised so far

  // ===================================================================
  // THE HORSESHOE OF TIERS — stepped, round the pool, open to the south, each
  // face an arcade of arches in sand-coloured brick, each top planted.
  // ===================================================================
  const recess = archRecess(2.2, 3.6);
  for (let k = 0; k < built; k++) {
    const yb = yBase(k), yt = yTier(k);
    const { top, wall } = tierSector(CX, CZ, ai(k), bi(k), ai(k + 1), bi(k + 1), H.wrap, yb, yt - (building ? 1.2 : 0), 56, k === built - 1);
    kit.add(top, building ? SOIL : dried(TOPGREEN, dry), 'matte', undefined, (t) => 0.9 + rnd(t + k * 91, 3) * 0.22);
    kit.add(wall, BRICK, 'matte', undefined, (_t, c) => 1 + (rnd(Math.floor((c.y - G) / 0.9) + k * 13, 3) - 0.5) * 0.14);
    if (building && k === built - 1) continue;
    // The arcade on the tier's face: dark arched recesses between brick piers.
    const arc = Math.PI * (ai(k) + bi(k)) * (H.wrap / Math.PI); // a rough arc length
    const bays = Math.round(arc / 4.4);
    for (let b = 0; b < bays; b++) {
      const phi = -H.wrap + ((b + 0.5) / bays) * 2 * H.wrap;
      if (nearStair(phi, ai(k), bi(k), 0.3)) continue; // the stairways cut the face
      if (neglected && k === 1 && phi > 0.5 && phi < 1.0) continue; // a collapsed stretch
      const [x, z] = ep(CX, CZ, ai(k), bi(k), phi);
      const ry = Math.atan2(-Math.sin(phi) / ai(k), Math.cos(phi) / bi(k));
      kit.add(recess.clone(), GALLERY, 'matte', new THREE.Matrix4().makeRotationY(ry).setPosition(x, yb + 0.15, z));
      // A vine hanging over the lip, between the arches.
      if (!building && b % 2 === 0) {
        const phv = phi + (H.wrap / bays);
        const [vx, vz] = ep(CX, CZ, ai(k), bi(k), phv);
        const vry = Math.atan2(-Math.sin(phv) / ai(k), Math.cos(phv) / bi(k));
        if (!(neglected && b % 4)) {
          kit.add(new THREE.BoxGeometry(0.9, 1.5, 0.35), dried(PLANT.leaf[(b + k) % 5], dry), 'matte',
            new THREE.Matrix4().makeRotationY(vry).setPosition(vx + Math.sin(vry) * 0.15, yt - 0.85, vz + Math.cos(vry) * 0.15));
        }
      }
    }
  }
  // Under-construction: scaffolding poles on the raw top tier, brick stacks and a haul ramp.
  if (building) {
    const k = built - 1;
    for (let i = 0; i < 26; i++) {
      const phi = -H.wrap + (i / 25) * 2 * H.wrap;
      const [x, z] = ep(CX, CZ, ai(k) + 0.3, bi(k) + 0.3, phi);
      kit.box(0.35, 9, 0.35, x, yTier(k) - 1.2 + 3.5, z, TIMBER);
    }
    for (let i = 0; i < 12; i++) kit.masonry(4, 2.5, -36 + (i % 6) * 14, 36 + (i < 6 ? 0 : 6), G, G + 1.2 + (i % 3) * 0.6, BRICK, 0.4, 'matte', 90 + i);
    const [rx, rz] = ep(CX, CZ, ai(3) + 3, bi(3) + 3, 0.0);
    kit.masonry(8, 30, rx, rz - 12, G, G + 8, BRICK_DK, 1.1, 'matte', 95);
  }

  // ---------- THE LAKE, the stairways down to it, the cascade, the pier and boats ----------
  // A big lake with an uneven, natural shore: it fills the horseshoe's bowl,
  // spreads wide in front of the terraces (further to the east than the west),
  // and runs up to the river wall, where the water gate joins it to the Euphrates.
  const LOBE: Array<[number, number]> = [
    [30, 25.5], [36.5, 30], [42.5, 34.5], [42, 40.5], [35, 43.6], [24, 43.9], [12, 43.9], [0, 43.6],
    [-7, 41.6], [-12.5, 38.2], [-18.5, 39.6], [-26, 41.8], [-34, 40], [-37, 35.2], [-30.5, 30], [-23, 26],
  ];
  const lakePts = (scale: number): Array<[number, number]> => {
    const raw: Array<[number, number]> = [];
    for (let i = 0; i <= 14; i++) { // the bowl: the horseshoe's inner ellipse
      const ph = -H.wrap + (i / 14) * 2 * H.wrap;
      raw.push(ep(CX, CZ, H.poolA + 0.4, H.poolB + 0.4, ph));
    }
    LOBE.forEach(([x, z], i) => raw.push([x + (rnd(i, 61) - 0.5) * 1.2, Math.min(43.9, z + (rnd(i, 62) - 0.5) * 1.0)]));
    const cxm = CX, czm = CZ + 14;
    const v3 = raw.map(([x, z]) => new THREE.Vector3(cxm + (x - cxm) * scale, czm + (z - czm) * scale, 0));
    return new THREE.CatmullRomCurve3(v3, true, 'catmullrom', 0.5).getPoints(120).map((v) => [v.x, Math.min(44.2, v.y)] as [number, number]);
  };
  const shoreFull = lakePts(1), shore = neglected ? lakePts(0.9) : shoreFull;
  const lakeGeo = (pts: Array<[number, number]>) => {
    const sh = new THREE.Shape();
    pts.forEach(([x, z], i) => (i ? sh.lineTo(x, -z) : sh.moveTo(x, -z)));
    const g = new THREE.ShapeGeometry(sh);
    g.rotateX(-Math.PI / 2);
    return g;
  };
  const inLake = (x: number, z: number) => { // point in polygon
    let inside = false;
    for (let i = 0, j = shoreFull.length - 1; i < shoreFull.length; j = i++) {
      const [xi, zi] = shoreFull[i], [xj, zj] = shoreFull[j];
      if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
    }
    return inside;
  };
  if (!building) {
    const g = lakeGeo(shore);
    g.translate(0, G + 0.25, 0);
    kit.add(g, neglected ? '#5f7a6a' : WATER, 'marble', undefined, (t) => 0.92 + rnd(t, 8) * 0.14);
    if (neglected) { // the lake has shrunk: a margin of mud and reeds where the water was
      const mud = lakeGeo(shoreFull);
      mud.translate(0, G + 0.12, 0);
      kit.add(mud, '#8a7656', 'matte');
    }
    // Three stairways down the tiers; the lowest runs into the water. The middle one is wide.
    for (const sp of STAIRS) {
      for (let k = 0; k < H.terraces; k++) {
        if (neglected && k >= 3 && sp !== 0) continue;
        const run = 4, steps = 8, yb = yBase(k), yt = yTier(k);
        const nx = -Math.sin(sp) / ai(k), nz = Math.cos(sp) / bi(k), nl = Math.hypot(nx, nz);
        const ux = nx / nl, uz = nz / nl; // the unit way inward, toward the pool
        const [fx, fz] = ep(CX, CZ, ai(k), bi(k), sp);
        const ry = Math.atan2(ux, uz);
        for (let i = 0; i < steps; i++) {
          const d = ((i + 0.5) * run) / steps;
          const top = yt - ((i + 1) * rise) / steps;
          if (top <= yb) break;
          kit.add(new THREE.BoxGeometry(stairW(sp), top - yb, run / steps + 0.06), BRICK_LT, 'matte',
            new THREE.Matrix4().makeRotationY(ry).setPosition(fx + ux * d, (yb + top) / 2, fz + uz * d));
        }
      }
    }
    // The cascade: two runnels either side of the middle stair, falling tier by
    // tier from the top to the lake. Guessed, after the reference.
    const lipZ = (k: number, off: number) => CZ - bi(k) * Math.sqrt(1 - (off / ai(k)) ** 2);
    const fall = neglected ? '#5f7a6a' : '#6d9aa0';
    for (const off of [-4.7, 4.7]) {
      const x = CX + off;
      for (let k = 0; k < H.terraces; k++) {
        const yb = yBase(k), yt = yTier(k), z0 = lipZ(k, off), run = 4;
        const L = Math.hypot(run, rise), a = Math.atan2(rise, run);
        if (!neglected) kit.put(new THREE.BoxGeometry(1.5, 0.12, L), fall, 'marble', x, (yt + yb) / 2 + 0.12, z0 + run / 2, a);
        kit.put(new THREE.BoxGeometry(2.3, 0.5, L + 0.4), BRICK_DK, 'matte', x, (yt + yb) / 2 - 0.15, z0 + run / 2, a);
        // The flat runnel across the tier's top to the next fall.
        const zA = k === H.terraces - 1 ? CZ - bi(k + 1) + 1.2 : lipZ(k + 1, off) + run, zB = z0;
        if (zB > zA) {
          kit.box(2.3, 0.3, zB - zA, x, yt + 0.1, (zA + zB) / 2, BRICK_DK);
          if (!neglected) kit.box(1.5, 0.1, zB - zA, x, yt + 0.28, (zA + zB) / 2, fall, 'marble');
        }
      }
    }
    // The landing pier, from the foot of the middle stair out across the water.
    const pz0 = CZ - H.poolB + 3.5;
    kit.box(3.2, 0.4, 22, CX, G + 0.75, pz0 + 11, TIMBER);
    for (let i = 0; i < 9; i++) for (const sx of [-1.4, 1.4]) kit.box(0.3, 1.2, 0.3, CX + sx, G + 0.35, pz0 + 1 + i * 2.5, TIMBER);
    // Boats: a long low hull, a mast and a sail.
    const boat = (bx: number, bz: number, ry: number, sail: boolean) => {
      kit.put(new THREE.SphereGeometry(1, 8, 4), TIMBER, 'matte', bx, G + 0.55, bz, 0, ry, 0, 4.8, 0.55, 1.2);
      if (sail) {
        kit.box(0.2, 4.2, 0.2, bx, G + 2.4, bz, TIMBER, 'matte', ry);
        kit.box(0.12, 2.8, 2.4, bx, G + 3.3, bz, SAIL, 'matte', ry);
      }
    };
    boat(CX - 12, CZ + 10, 0.3, true);
    boat(CX + 14, CZ + 8, -0.5, false);
    boat(CX - 3, CZ + 21, 1.3, true);
    boat(CX + 15, CZ + 22, 0.2, true);
    boat(CX + 31, CZ + 20, -0.6, false);
    boat(CX - 32, CZ + 22, 0.5, true);
    // Reeds and a few palms along the shore, where it is not under the tiers.
    shore.forEach(([x, z], i) => {
      if (inHorseshoe(x, z, 0.4) || z > 42.6 || i % 3) return;
      if (neglected && i % 2) return;
      kit.put(new THREE.OctahedronGeometry(0.75 + rnd(i, 70) * 0.5, 0), dried(PLANT.leaf[i % 5], dry), 'matte', x, G + 0.45, z, 0, rnd(i, 71) * 3, 0, 1.3, 0.9, 1.3);
      if (i % 12 === 0 && (x < -14 || x > 22)) lowPalm(kit, x + 1.2, G + 0.2, z - 0.6, 400 + i, 7 + rnd(i, 72) * 3, dry);
    });
  } else {
    // A dry pit where the lake will be: dark, trodden mud.
    const g = lakeGeo(lakePts(0.95));
    g.translate(0, G + 0.08, 0);
    kit.add(g, '#6b5a43', 'matte');
  }

  // ---------- THE COLONNADE: a roofed, pillared walkway along the whole top crescent ----------
  // Dalley matches a pillared walkway to the lost Layard drawing of a Nineveh
  // relief and to the Greek writers. Here it runs round the whole top tier, at its
  // back, as in the reference. Its form and height are a guess; it is kept low so
  // the top stays near Diodorus' 25 m.
  if (!building) {
    const k = H.terraces - 1, y0 = yTier(k);
    const a1 = ai(k) + 0.45 * H.tierA, b1 = bi(k) + 0.45 * H.tierB, a2 = ai(k) + 0.93 * H.tierA, b2 = bi(k) + 0.93 * H.tierB;
    const w = H.wrap - 0.03, ch = 3.2;
    for (const [aa, bb] of [[a1, b1], [a2, b2]] as const) {
      let phi = -w, i = 0;
      while (phi <= w + 1e-6) {
        const [x, z] = ep(CX, CZ, aa, bb, phi);
        if (!(neglected && i % 5 === 3)) kit.put(new THREE.CylinderGeometry(0.32, 0.38, ch, 6), BRICK_LT, 'matte', x, y0 + 0.2 + ch / 2, z);
        phi += 3.1 / Math.hypot(aa * Math.cos(phi), bb * Math.sin(phi));
        i++;
      }
    }
    const roof = tierSector(CX, CZ, a1 - 0.4, b1 - 0.4, a2 + 0.3, b2 + 0.3, w, y0 + 0.2 + ch, y0 + 0.2 + ch + 0.55, 60, true);
    kit.add(roof.top, neglected ? '#7a6346' : dried(TOPGREEN, dry), 'matte');
    kit.add(roof.wall, BRICK_DK, 'matte');
    const ry = y0 + 0.2 + ch + 0.55;
    let phi = -w + 0.06, i = 0;
    while (phi < w - 0.04) {
      const [x, z] = ep(CX, CZ, (a1 + a2) / 2, (b1 + b2) / 2, phi);
      phi += 4.2 / Math.hypot(((a1 + a2) / 2) * Math.cos(phi), ((b1 + b2) / 2) * Math.sin(phi));
      i++;
      if (neglected && i % 2) continue;
      if (i % 3 === 1) lowTree(kit, x, ry, z, 300 + i, 1.2, dry);
      else if (i % 3 === 2) lowPine(kit, x, ry, z, 300 + i, 4.2, dry);
      else kit.put(new THREE.OctahedronGeometry(0.8, 0), dried(PLANT.leaf[i % 5], dry), 'matte', x, ry + 0.4, z, 0, i, 0, 1.4, 0.8, 1.4);
    }
  }

  // ---------- THE PLANTING: lush trees and shrubs on every tier (Diodorus) ----------
  // Two dense passes of trees on each tier, of many sizes (small fruit trees to
  // tall palms), shrubs between them, and shrubs spilling over each tier's lip.
  // Low-poly; the kinds are a guess.
  if (!building) {
    let t = 0;
    for (let k = 0; k < H.terraces; k++) {
      const yt = yTier(k);
      for (let pass = 0; pass < 2; pass++) {
        let phi = -H.wrap + 0.04 + pass * 0.03;
        while (phi < H.wrap - 0.04) {
          const r = pass ? 0.55 + rnd(t, 2) * 0.38 : 0.1 + rnd(t, 2) * 0.4;
          const a = ai(k) + r * H.tierA, b = bi(k) + r * H.tierB;
          const sp = Math.hypot(a * Math.cos(phi), b * Math.sin(phi));
          const here = phi;
          phi += (2.3 + rnd(t, 7) * 1.1) / sp;
          t++;
          if (neglected && rnd(t, 11) < 0.55) continue;
          if (nearStair(here, a, b, 1.2)) continue; // the stairways and the cascade
          if (k === H.terraces - 1 && pass === 1) continue; // the colonnade
          const [x, z] = ep(CX, CZ, a, b, here);
          const pick = rnd(t, 14), big = rnd(t, 4);
          const high = k >= 2;
          const sz = big < 0.3 ? 0.65 : big < 0.75 ? 1.1 : 1.7; // small, middle and great trees
          if (pick < (high ? 0.3 : 0.15)) lowPalm(kit, x, yt, z, t, (5 + rnd(t, 3) * 8) * (0.8 + sz * 0.2), dry);
          else if (pick < (high ? 0.52 : 0.3)) lowPine(kit, x, yt, z, t, (3.5 + rnd(t, 3) * 5) * (0.7 + sz * 0.3), dry);
          else if (pick < 0.84) lowTree(kit, x, yt, z, t, 1.1 * sz + 0.25, dry);
          else kit.put(new THREE.OctahedronGeometry(0.9 * sz, 0), dried(PLANT.leaf[t % 5], dry), 'matte', x, yt + 0.5 * sz, z, 0, rnd(t, 24) * 3, 0, 1.3, 0.9, 1.3);
        }
      }
      // Shrubs spilling over the tier's lip (and some on the grass behind it).
      let ph2 = -H.wrap + 0.02;
      while (ph2 < H.wrap - 0.02) {
        const here = ph2;
        const sp = Math.hypot(ai(k) * Math.cos(here), bi(k) * Math.sin(here));
        ph2 += (2.0 + rnd(t, 17) * 0.9) / sp;
        t++;
        if (neglected && rnd(t, 12) < 0.5) continue;
        if (nearStair(here, ai(k), bi(k), 0.4)) continue;
        const out = rnd(t, 18) < 0.6; // over the edge, or just behind it
        const [x, z] = ep(CX, CZ, ai(k) + (out ? -0.15 : 0.9), bi(k) + (out ? -0.15 : 0.9), here);
        kit.put(new THREE.OctahedronGeometry(0.75 + rnd(t, 19) * 0.7, 0), dried(PLANT.leaf[(t + 2) % 5], dry), 'matte', x, yt + (out ? -0.1 : 0.4), z, 0, rnd(t, 20) * 3, 0, 1.5, 0.8, 1.5);
      }
    }
  }

  // ---------- THE RIVER WALL: a long, tall quay wall along the Euphrates ----------
  // The water runs right up to its foot. Dense pilasters, a few towers, and a
  // water gate: an arch through the wall that joins the river to the lake.
  {
    const Z0 = H.wallZ0, Z1 = H.wallZ1, zc = (Z0 + Z1) / 2, wd = Z1 - Z0;
    const wh = building ? 6 : 12, xa = -63.5, xb = 63.5;
    const gx = CX, gw = 10; // the water gate, on the axis of the pier and the central stair
    const towers = [-46, gx - 9.2, gx + 9.2, 46];
    const upTo = building ? 0 : xb; // while building, only the west half is raised
    for (const [s0, s1] of [[xa, gx - gw / 2], [gx + gw / 2, xb]] as const) {
      kit.masonry(s1 - s0, wd + 0.8, (s0 + s1) / 2, zc + 0.1, G, G + 2.4, BRICK_DK, 1.2, 'matte', 6, 0, 0.04); // the plinth, wet at the foot
      const t1 = Math.min(s1, upTo);
      if (t1 > s0) kit.masonry(t1 - s0, wd, (s0 + t1) / 2, zc, G + 2.4, G + wh, BRICK, 1.0, 'matte', 7, 0, 0.05);
    }
    const nearTower = (x: number, d: number) => towers.some((t) => Math.abs(x - t) < d);
    const onWall = (x: number) => x < upTo && Math.abs(x - gx) > gw / 2 + 0.9;
    // Pilasters close together on the river face, from the water to the cornice.
    for (let x = xa + 1.6; x < xb - 1; x += 3.6) {
      if (!onWall(x) || nearTower(x, 5.2)) continue;
      kit.box(1.4, wh - 0.4, 1.1, x, G + (wh - 0.4) / 2, Z1 + 0.75, BRICK_LT);
      if (!building) kit.box(1.0, 1.5, 0.25, x + 1.8, G + wh - 2.2, Z1 + 0.08, GALLERY); // a small window between pilasters
    }
    if (!building) {
      kit.box(xb - xa, 0.7, wd + 1.4, 0, G + wh + 0.35, zc + 0.2, BRICK_DK); // the cornice, over the gate too
      kit.box(xb - xa - 0.4, 1.0, 0.9, 0, G + wh + 1.2, Z1 - 0.2, BRICK); // a plain low parapet, no battlements
      kit.box(xb - xa - 0.4, 1.0, 0.9, 0, G + wh + 1.2, Z0 + 0.2, BRICK);
      for (let x = xa + 6; x < xb - 3; x += 6) { // blind arches along the lake face
        if (Math.abs(x - gx) < gw / 2 + 2 || nearTower(x, 5.5)) continue;
        kit.add(archRecess(2.4, 6), GALLERY, 'matte', new THREE.Matrix4().makeRotationY(Math.PI).setPosition(x, G + 2.4, Z0 - 0.3));
      }
      // The water gate: an arched opening right through the wall.
      const ow = 6.4, spring = 4.6, r = ow / 2, pw = (gw - ow) / 2;
      for (const sx of [-1, 1]) kit.masonry(pw, wd + 0.8, gx + sx * (r + pw / 2), zc + 0.1, G, G + wh, BRICK, 1.0, 'matte', 34, 0, 0); // the gate's piers
      const sh = new THREE.Shape(); // the arch over the opening
      sh.moveTo(-r, spring); sh.lineTo(-r, wh); sh.lineTo(r, wh); sh.lineTo(r, spring);
      sh.absarc(0, spring, r, 0, Math.PI, false);
      const gate = new THREE.ExtrudeGeometry(sh, { depth: wd + 0.8, bevelEnabled: false, curveSegments: 10 });
      gate.translate(gx, G, Z0 - 0.3);
      kit.add(gate, BRICK, 'matte', undefined, (_t, c) => 0.94 + rnd(Math.floor(c.y / 0.8), 33) * 0.12);
      kit.box(ow + 2.2, 0.6, 0.5, gx, G + spring + ow / 2 + 0.9, Z1 + 0.35, BRICK_LT); // a moulding over the arch, river side
      // The channel: river water flowing through the gate into the lake.
      kit.box(ow - 0.2, 0.1, Z1 + 3 - 40.5, gx, G + 0.2, (40.5 + Z1 + 3) / 2, neglected ? '#5f7a6a' : WATER, 'marble');
    }
    // A few great towers standing in the water, two of them flanking the gate.
    for (let i = 0; i < towers.length; i++) {
      const x = towers[i];
      if (x > upTo - 3) continue;
      const th = building ? 9 : 17;
      kit.masonry(8.4, wd + 4, x, zc + 1, G, G + th, BRICK, 1.0, 'matte', 70 + i, 0, 0.05);
      if (building) continue;
      kit.box(9.4, 0.9, wd + 5, x, G + th + 0.45, zc + 1, BRICK_DK);
      for (const sx of [-3.3, -1.1, 1.1, 3.3]) kit.box(1.4, 1.2, 0.9, x + sx, G + th + 1.5, Z1 + 2.6, BRICK_DK);
      for (const sx of [-2, 2]) kit.box(0.7, 3.4, 0.3, x + sx, G + th - 5, Z1 + 3.05, GALLERY);
      for (const sz of [-2, 2]) kit.box(0.3, 3.4, 0.7, x + 4.25, G + th - 5, zc + 1 + sz, GALLERY);
    }
  }

  // ---------- THE ROYAL PALACE: stepped wings of several storeys, on the left (west) ----------
  // Each wing steps up in storeys; each storey has an arcade along its garden and
  // river faces; each roof terrace is planted. Guessed, after the reference.
  {
    const wings: Array<Array<[number, number, number, number, number]>> = [ // storeys: x0, x1, z0, z1, top height
      [[-63, -46, -48, -12, 7], [-62, -50, -45, -16, 13], [-60, -53, -41, -22, 19]], // the north wing, three storeys
      [[-63, -47, -8, 14, 6], [-61, -51, -5, 11, 11]], // the middle wing
      [[-63, -48, 18, 38, 5], [-61, -52.5, 21, 35, 9], [-59.5, -55, 24, 32, 12.5]], // the south wing
    ];
    const arc = archRecess(1.6, 2.6);
    let t = 600;
    wings.forEach((storeys, wi) => {
      const lim = building ? 1 : storeys.length;
      for (let s = 0; s < lim; s++) {
        const [x0, x1, z0, z1, h] = storeys[s];
        const hh = building ? h * 0.55 : h, hPrev = s ? storeys[s - 1][4] : 0;
        kit.masonry(x1 - x0, z1 - z0, (x0 + x1) / 2, (z0 + z1) / 2, G + (building ? 0 : hPrev), G + hh, s % 2 ? BRICK_LT : BRICK, 1.0, 'matte', 120 + wi * 5 + s, 0, 0.05);
        if (building) continue;
        kit.box(x1 - x0 + 0.5, 0.45, z1 - z0 + 0.5, (x0 + x1) / 2, G + h + 0.22, (z0 + z1) / 2, BRICK_DK); // a cornice
        // The arcade: arches along the east (garden) face and the south face.
        const ah = Math.min(3.2, h - hPrev - 1.2), ay = G + hPrev + 0.45;
        for (let z = z0 + 1.6; z < z1 - 1; z += 2.6) kit.add(arc.clone(), GALLERY, 'matte', new THREE.Matrix4().makeRotationY(Math.PI / 2).multiply(new THREE.Matrix4().makeScale(1, ah / 2.6, 1)).setPosition(x1 + 0.02, ay, z));
        for (let x = x0 + 1.6; x < x1 - 1; x += 2.6) kit.add(arc.clone(), GALLERY, 'matte', new THREE.Matrix4().makeScale(1, ah / 2.6, 1).setPosition(x, ay, z1 + 0.02));
        // The roof: a planted terrace inside a low parapet.
        const top = s === storeys.length - 1;
        kit.box(x1 - x0 - 1, 0.2, z1 - z0 - 1, (x0 + x1) / 2, G + h + 0.5, (z0 + z1) / 2, dried(TOPGREEN, dry));
        kit.box(x1 - x0, 0.7, 0.4, (x0 + x1) / 2, G + h + 0.8, z1 - 0.2, BRICK_DK);
        kit.box(0.4, 0.7, z1 - z0, x1 - 0.2, G + h + 0.8, (z0 + z1) / 2, BRICK_DK);
        const up = top ? null : storeys[s + 1];
        // Trees along the exposed strip east of the storey above, and on the top roof.
        const plant = (x: number, z: number) => {
          t++;
          if (neglected && rnd(t, 3) < 0.5) return;
          const p = rnd(t, 4);
          if (p < 0.35) lowTree(kit, x, G + h + 0.6, z, t, 0.9 + rnd(t, 5) * 0.6, dry);
          else if (p < 0.6) lowPalm(kit, x, G + h + 0.6, z, t, 4 + rnd(t, 6) * 2.5, dry);
          else kit.put(new THREE.OctahedronGeometry(0.8, 0), dried(PLANT.leaf[t % 5], dry), 'matte', x, G + h + 1, z, 0, rnd(t, 7) * 3, 0, 1.4, 0.8, 1.4);
        };
        if (up) {
          for (let z = z0 + 2; z < z1 - 1.5; z += 3.4) plant((up[1] + x1) / 2, z);
          for (let x = x0 + 2; x < up[1]; x += 3.4) plant(x, (up[3] + z1) / 2);
        } else {
          for (let z = z0 + 2.5; z < z1 - 2; z += 4.5) for (let x = x0 + 2; x < x1 - 1.5; x += 4) plant(x, z);
          kit.add(new THREE.CylinderGeometry(1.4, 1.4, 0.35, 10), WATER, 'marble', new THREE.Matrix4().setPosition((x0 + x1) / 2, G + h + 0.75, (z0 + z1) / 2)); // a roof pool
        }
      }
    });
    if (building) {
      kit.masonry(6, 5, -55, -48, G, G + 14, BRICK, 1.0, 'matte', 129); // the tower, half raised
    } else {
      kit.masonry(6, 6, -55, -48, G, G + 23, BRICK, 1.0, 'matte', 129, 0, 0.05); // a tall tower at the north corner
      kit.box(6.8, 0.6, 6.8, -55, G + 23.3, -48, BRICK_DK);
      for (const sz of [-1.6, 1.6]) kit.box(0.3, 2.6, 0.8, -51.95, G + 19, -48 + sz, GALLERY);
      // Colonnaded porches in front of the middle and south wings, with planted roofs.
      for (const [z0, z1, ch] of [[-6, 12, 4.4], [19.5, 36.5, 4.8]] as const) {
        const n = Math.round((z1 - z0) / 2.6);
        for (let i = 0; i <= n; i++) kit.put(new THREE.CylinderGeometry(0.36, 0.42, ch, 6), BRICK_LT, 'matte', -44.9, G + ch / 2, z0 + (i * (z1 - z0)) / n);
        kit.box(2.8, 0.5, z1 - z0 + 1.2, -45.6, G + ch + 0.25, (z0 + z1) / 2, BRICK_DK);
        for (let z = z0 + 1; z < z1; z += 3) kit.put(new THREE.OctahedronGeometry(0.6, 0), dried(PLANT.leaf[Math.round(z) & 3], dry), 'matte', -45.4, G + ch + 0.8, z, 0, z, 0, 1.4, 0.8, 1.4);
      }
      // Two small courts between the wings, each a planted bed with trees.
      for (const zc of [-10, 16]) {
        kit.box(15, 0.2, 2.8, -55, G + 0.1, zc, dried(TOPGREEN, dry));
        for (const x of [-60, -55, -50]) lowTree(kit, x, G + 0.2, zc, 700 + x + zc, 1.1, dry);
      }
    }
  }

  // ---------- THE AQUEDUCT: an arched water channel coming in on the right (east) ----------
  {
    const bay = 5, pier = 1.2, ph = 7, aw = 4;
    const sh = new THREE.Shape();
    const w = bay + pier;
    sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, ph); sh.lineTo(-w / 2, ph); sh.closePath();
    const hole = new THREE.Path();
    const sp = ph - bay / 2 - 0.9;
    hole.moveTo(-bay / 2, 0.05); hole.lineTo(-bay / 2, sp);
    hole.absarc(0, sp, bay / 2, Math.PI, 0, true);
    hole.lineTo(bay / 2, 0.05); hole.closePath();
    sh.holes.push(hole);
    const arch = new THREE.ExtrudeGeometry(sh, { depth: aw, bevelEnabled: false });
    arch.translate(0, 0, -aw / 2);
    const bays = building ? 3 : 11, z0 = -42, ax = 57;
    for (let b = 0; b < bays; b++) {
      if (neglected && b > 7) continue;
      kit.add(arch.clone(), BRICK, 'matte', new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(ax, G, z0 + w / 2 + b * w), (_t, c) => 0.92 + rnd(Math.floor(c.y / 0.6) + b * 9, 4) * 0.16);
    }
    const len = bays * w;
    if (!building) {
      kit.masonry(aw, len, ax, z0 + len / 2, G + ph, G + ph + 1.3, BRICK_DK, 0.7, 'matte', 140);
      if (!neglected) {
        kit.box(2.4, 0.14, len, ax, G + ph + 1.28, z0 + len / 2, WATER, 'marble');
        // The channel runs down a sloping chute into the pool.
        const zE = z0 + len, xE = 31;
        const L = Math.hypot(ax - xE, ph + 1), ang = Math.atan2(ph + 1 - 0.2, ax - xE);
        kit.put(new THREE.BoxGeometry(L, 0.14, 2.4), WATER, 'marble', (ax + xE) / 2, G + (ph + 1.3) / 2 + 0.2, zE + 2, 0, 0, ang);
        kit.put(new THREE.BoxGeometry(L, 0.7, 3.4), BRICK_DK, 'matte', (ax + xE) / 2, G + (ph + 1.3) / 2 - 0.2, zE + 2, 0, 0, ang); // the chute's stone bed
        for (let i = 0; i < 4; i++) {
          const xp = ax - 4 - i * ((ax - xE - 6) / 3.3);
          const hy = Math.max(1, (ph + 1) * ((xp - xE) / (ax - xE)));
          kit.masonry(1.6, 3, xp, zE + 2, G, G + hy, BRICK_DK, 0.7, 'matte', 150 + i);
        }
      }
    }
  }

  // ---------- THE GROUNDS: planted beds between paved paths, nothing left bare ----------
  // Between the palace, the lake, the aqueduct and the river wall: a grid of beds
  // (orchards of date palms and fruit trees, shrubs, low crops) with paved walks
  // between them. Layout guessed; the palms follow Babylon's date orchards.
  {
    const cell = 4.6, bed = 3.6;
    const greens = ['#6f8f3e', '#7c9a47', '#62873a', '#86a052'];
    const zE = -42 + 11 * 6.2; // the aqueduct's south end
    const rects: Array<[number, number, number, number]> = [ // the palace's footprints and porches, and its tower
      [-64, -45.5, -48.5, -11.5], [-64, -46.5, -8.5, 14.5], [-64, -47.5, 17.5, 38.5],
      [-46.5, -43.8, -6.8, 12.8], [-46.5, -43.8, 18.7, 37.3], [-58.5, -51.5, -51.5, -44.5],
      [-63, -47, -11.6, -8.4], [-63, -47, 14.4, 17.6], // the courts, already planted
    ];
    const blocked = (x: number, z: number) =>
      inHorseshoe(x, z, 0.5) || inLake(x, z) ||
      rects.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1) ||
      (x > 52.5 && x < 61.5 && z > -45 && z < zE + 1) || // the aqueduct's arches
      (x > 29 && z > zE - 1 && z < zE + 5) || // its chute
      z > 42.8; // the river wall
    let t = 800;
    const taken = new Set<string>();
    const clear = (cx: number, cz: number, hb: number) => ![[0, 0], [-hb, -hb], [hb, -hb], [-hb, hb], [hb, hb]].some(([dx, dz]) => blocked(cx + dx, cz + dz));
    for (let i = 0; cell * (i + 1) <= 126; i++) { // inside the apron's edge
      for (let j = 0; cell * (j + 1) <= 106; j++) {
        const cx = -63 + cell * (i + 0.5), cz = -63 + cell * (j + 0.5);
        t++;
        if (!clear(cx, cz, bed / 2 + 0.3)) continue;
        taken.add(i + ',' + j);
        kit.box(bed, 0.16, bed, cx, G + 0.08, cz, building ? '#7a6247' : dried(greens[t % 4], dry));
        if (building) continue;
        const p = rnd(t, 3);
        if (neglected && rnd(t, 9) < 0.45) continue;
        if (p < 0.3) lowPalm(kit, cx, G + 0.15, cz, t, 6.5 + rnd(t, 4) * 4, dry); // a date palm
        else if (p < 0.58) lowTree(kit, cx, G + 0.15, cz, t, 1.0 + rnd(t, 7) * 0.7, dry); // a fruit tree
        else if (p < 0.68) lowPine(kit, cx, G + 0.15, cz, t, 5 + rnd(t, 10) * 3, dry);
        else if (p < 0.84) kit.put(new THREE.OctahedronGeometry(0.9, 0), dried(PLANT.leaf[t % 5], dry), 'matte', cx, G + 0.6, cz, 0, t, 0, 1.4, 0.8, 1.4);
        else for (const dz of [-1, 1]) kit.box(bed - 0.8, 0.4, 0.7, cx, G + 0.35, cz + dz, dried(PLANT.leaf[(t + 1) % 5], dry)); // low crops in rows
      }
    }
    // Smaller beds and hedges in the narrow places the big beds do not fit.
    const half = cell / 2;
    for (let i = 0; half * (i + 1) <= 126; i++) {
      for (let j = 0; half * (j + 1) <= 106; j++) {
        if (taken.has(Math.floor(i / 2) + ',' + Math.floor(j / 2))) continue;
        const cx = -63 + half * (i + 0.5), cz = -63 + half * (j + 0.5);
        t++;
        if (!clear(cx, cz, half / 2 - 0.25)) continue;
        kit.box(half - 0.6, 0.16, half - 0.6, cx, G + 0.08, cz, building ? '#7a6247' : dried(greens[t % 4], dry));
        if (building || (neglected && t % 2)) continue;
        if (t % 3 === 0) kit.put(new THREE.OctahedronGeometry(0.7, 0), dried(PLANT.leaf[t % 5], dry), 'matte', cx, G + 0.5, cz, 0, t, 0, 1.3, 0.8, 1.3);
      }
    }
  }

  // ---------- THE BRONZE SCREWS: lifting water from the pool up the west end (Strabo; bronze per Sennacherib's text) ----------
  if (!building) {
    // Each screw stands against one tier's face, in front of it, foot at the
    // water or the tier below, head over the lip: a steep machine. Three of them
    // at the horseshoe's two ends. Their form and place are a guess.
    for (const [sp, k] of [[-1.5, 0], [-1.5, 1], [1.5, 0]] as const) {
      const broken = neglected && k >= 1;
      const ux = -Math.sin(sp) / ai(k), uz = Math.cos(sp) / bi(k), ul = Math.hypot(ux, uz);
      const [fx, fz] = ep(CX, CZ, ai(k), bi(k), sp);
      bronzeScrew(kit,
        new THREE.Vector3(fx + (ux / ul) * 2.6, yBase(k) + 0.4, fz + (uz / ul) * 2.6),
        new THREE.Vector3(fx + (ux / ul) * 1.2, yTier(k) + 0.9, fz + (uz / ul) * 1.2), 0.65, broken);
    }
  }
  kit.flush(root);
}
