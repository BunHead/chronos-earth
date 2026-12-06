import * as THREE from 'three';
import { Kit, apron, rnd, rubble } from './wonderKit';
import { PLANT, bronzeScrew, dried, lowPalm, lowPine, lowTree, slopeBank } from './gardenPlants';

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
const GROUND = '#c2ab84';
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

  apron(kit, H.apronM, H.apronM, H.apronH, GROUND);
  const G = H.apronH;
  const rise = H.topM / H.terraces; // 5 m
  const ai = (k: number) => H.poolA + k * H.tierA, bi = (k: number) => H.poolB + k * H.tierB;
  const yTier = (k: number) => G + (k + 1) * rise; // the top of tier k
  const yBase = (k: number) => (k === 0 ? G : yTier(k - 1));

  // ---------- THE EUPHRATES, in front of (outside) the river wall, whose foot stands on its bank ----------
  {
    const pts: Array<[number, number]> = [];
    const edge = (x: number) => H.wallZ1 + 4.9 + Math.sin(x * 0.09) * 1.0 + Math.sin(x * 0.21 + 1) * 0.6;
    const sh = new THREE.Shape();
    sh.moveTo(-64, -64); sh.lineTo(64, -64);
    for (let x = 64; x >= -64; x -= 4) pts.push([x, edge(x)]);
    for (const [x, z] of pts) sh.lineTo(x, -z);
    sh.closePath();
    const g = new THREE.ShapeGeometry(sh);
    g.rotateX(-Math.PI / 2);
    g.translate(0, G + 0.15, 0);
    kit.add(g, '#4a7d88', 'marble', undefined, (t) => 0.9 + rnd(t, 9) * 0.2);
    // The bank: a sandy slope from the wall's foot down to the water.
    slopeBank(kit, 126, 2.6, 0.7, 0, H.wallZ1 + 2.3, G + 0.7, '#cdb88c');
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
      pos.setY(v, G + Math.max(0, (1 + 12 * ring * north + gully * 1.1 * (ring > 0 ? 1 : 0.3)) * fall));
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
  const STAIRS = [0, -1.08, 1.08]; // the stairways' bearings round the pool (radians from north)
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
      if (STAIRS.some((s) => Math.abs(phi - s) < 0.07)) continue; // the stairways cut the face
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

  // ---------- THE POOL, the stairways down to it, the pier and boats ----------
  // A big, irregular lake: it fills the horseshoe's bowl and its south lobe comes
  // close to the river wall (the Captain's reference), with a narrow quay between.
  const poolShape = (scale: number, dyn = 0) => {
    const raw: Array<[number, number]> = [];
    for (let i = 0; i <= 14; i++) { // the bowl: the horseshoe's inner ellipse
      const ph = -H.wrap + (i / 14) * 2 * H.wrap;
      raw.push(ep(CX, CZ, H.poolA + 0.4, H.poolB + 0.4, ph));
    }
    const lobe: Array<[number, number]> = [[31, 27], [34.5, 34], [31.5, 40], [22, 42.2], [10, 40.6], [-2, 42.4], [-14, 41], [-24, 40], [-28.5, 33], [-24.5, 27]];
    lobe.forEach(([x, z], i) => raw.push([x + (rnd(i, 61) - 0.5) * 1.6, z + (rnd(i, 62) - 0.5) * 1.4]));
    const cxm = CX, czm = CZ + 14;
    const v3 = raw.map(([x, z]) => new THREE.Vector3(cxm + (x - cxm) * scale, czm + (z - czm) * scale + dyn, 0));
    const curve = new THREE.CatmullRomCurve3(v3, true, 'catmullrom', 0.5);
    const sh = new THREE.Shape();
    curve.getPoints(110).forEach((v, i) => (i ? sh.lineTo(v.x, -v.y) : sh.moveTo(v.x, -v.y)));
    const g = new THREE.ShapeGeometry(sh);
    g.rotateX(-Math.PI / 2);
    return g;
  };
  if (!building) {
    const g = poolShape(neglected ? 0.9 : 1);
    g.translate(0, G + 0.25, 0);
    kit.add(g, neglected ? '#5f7a6a' : WATER, 'marble', undefined, (t) => 0.92 + rnd(t, 8) * 0.14);
    // Three stairways down the tiers; the lowest runs into the water.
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
          kit.add(new THREE.BoxGeometry(3.4, top - yb, run / steps + 0.06), BRICK_LT, 'matte',
            new THREE.Matrix4().makeRotationY(ry).setPosition(fx + ux * d, (yb + top) / 2, fz + uz * d));
        }
      }
    }
    // The landing pier, from the north shore out across the water.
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
    boat(CX - 2, CZ + 22, 1.3, true);
    boat(CX + 16, CZ + 22, 0.2, true);
    boat(CX - 18, CZ + 24, -0.4, false);
  } else {
    // A dry pit where the pool will be: dark, trodden mud.
    const g = poolShape(0.95);
    g.translate(0, G + 0.08, 0);
    kit.add(g, '#6b5a43', 'matte');
  }

  // ---------- THE COLONNADE: a roofed, pillared walkway, trees on its roof ----------
  // Dalley matches this to the lost Layard drawing of a Nineveh relief and to
  // the Greek writers. It stands on the top tier, at the north. Its place and
  // height are a guess; it is kept low so the top stays near Diodorus' 25 m.
  if (!building) {
    const k = H.terraces - 1, y0 = yTier(k);
    const a1 = ai(k) + 0.15 * H.tierA, b1 = bi(k) + 0.15 * H.tierB, a2 = ai(k) + 0.8 * H.tierA, b2 = bi(k) + 0.8 * H.tierB;
    const w = 0.62;
    const ch = 3.2;
    const cols = 15;
    for (let i = 0; i < cols; i++) {
      const phi = -w + (i / (cols - 1)) * 2 * w;
      for (const [aa, bb] of [[a1, b1], [a2, b2]] as const) {
        if (neglected && i > 10 && aa === a2) continue; // a corner fallen in
        const [x, z] = ep(CX, CZ, aa, bb, phi);
        kit.put(new THREE.CylinderGeometry(0.34, 0.4, ch, 6), BRICK_LT, 'matte', x, y0 + 0.2 + ch / 2, z);
      }
    }
    const roof = tierSector(CX, CZ, a1 - 0.3, b1 - 0.3, a2 + 0.3, b2 + 0.3, w + 0.03, y0 + 0.2 + ch, y0 + 0.2 + ch + 0.55, 18, false);
    kit.add(roof.top, neglected ? '#7a6346' : SOIL, 'matte');
    kit.add(roof.wall, BRICK_DK, 'matte');
    const ry = y0 + 0.2 + ch + 0.55;
    for (let i = 0; i < 9; i++) {
      if (neglected && i % 2) continue;
      const phi = -w + 0.08 + (i / 8) * (2 * w - 0.16);
      const [x, z] = ep(CX, CZ, (a1 + a2) / 2, (b1 + b2) / 2, phi);
      if (i % 3 === 1) lowTree(kit, x, ry, z, 300 + i, 1.4, dry);
      else lowPine(kit, x, ry, z, 300 + i, 5, dry);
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
          if (STAIRS.some((s) => Math.abs(here - s) < 0.1)) continue; // the stairways
          if (k === H.terraces - 1 && Math.abs(here) < 0.66 && pass === 0) continue; // the colonnade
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
        if (STAIRS.some((s) => Math.abs(here - s) < 0.07)) continue;
        const out = rnd(t, 18) < 0.6; // over the edge, or just behind it
        const [x, z] = ep(CX, CZ, ai(k) + (out ? -0.15 : 0.9), bi(k) + (out ? -0.15 : 0.9), here);
        kit.put(new THREE.OctahedronGeometry(0.75 + rnd(t, 19) * 0.7, 0), dried(PLANT.leaf[(t + 2) % 5], dry), 'matte', x, yt + (out ? -0.1 : 0.4), z, 0, rnd(t, 20) * 3, 0, 1.5, 0.8, 1.5);
      }
    }
  }

  // ---------- THE RIVER WALL: massive and tall, buttressed, with towers, standing on the Euphrates' bank ----------
  {
    const Z0 = H.wallZ0, Z1 = H.wallZ1, zc = (Z0 + Z1) / 2, wd = Z1 - Z0;
    const wh = building ? 6 : 10, x0 = -62, len = 124 * (building ? 0.5 : 1);
    kit.masonry(len, wd + 1.4, x0 + len / 2, zc, G, G + 2.4, BRICK_DK, 1.2, 'matte', 6, 0, 0.05); // the battered plinth
    kit.masonry(len, wd, x0 + len / 2, zc, G + 2.4, G + wh, BRICK, 1.0, 'matte', 7, 0, 0.07);
    if (!building) {
      kit.box(len + 0.4, 0.8, wd + 1.2, x0 + len / 2, G + wh + 0.4, zc, BRICK_DK); // the cornice
      for (let x = x0 + 1; x < x0 + len; x += 2.6) { // battlements on both faces
        kit.box(1.4, 1.3, 1.0, x, G + wh + 1.45, Z1 + 0.35, BRICK_DK);
        kit.box(1.4, 1.3, 1.0, x, G + wh + 1.45, Z0 - 0.35, BRICK_DK);
      }
      for (let x = x0 + 6; x < x0 + len - 3; x += 6) // blind arches along the pool face
        kit.add(archRecess(2.4, 5.4), GALLERY, 'matte', new THREE.Matrix4().makeRotationY(Math.PI).setPosition(x, G + 2.4, Z0 - 0.7));
    }
    // Buttresses on the river side every 7 m, stepped.
    for (let x = x0 + 3.5; x < x0 + len - 2; x += 7) {
      kit.masonry(3, 2.8, x, Z1 + 1.4 + 0.3, G, G + wh - 2.4, BRICK, 1.0, 'matte', 60 + (Math.round(x) % 5));
      kit.masonry(2.2, 1.6, x, Z1 + 0.8 + 0.3, G + wh - 2.4, G + wh - 0.2, BRICK_DK, 1.0, 'matte', 66);
    }
    // Great towers, every 16.5 m, taller than the wall, with a cap and battlements.
    for (let i = 0; i < 8; i++) {
      const x = -58 + i * 16.6;
      if (x > x0 + len - 3) continue;
      const th = building ? 9 : 16;
      kit.masonry(8.4, wd + 3.6, x, zc + 0.6, G, G + th, BRICK, 1.0, 'matte', 70 + i, 0, 0.06);
      if (!building) {
        kit.box(9.6, 0.9, wd + 4.8, x, G + th + 0.45, zc + 0.6, BRICK_DK);
        for (const sx of [-3.6, -1.2, 1.2, 3.6]) {
          kit.box(1.5, 1.4, 1.0, x + sx, G + th + 1.6, Z1 + 2.4, BRICK_DK);
          kit.box(1.5, 1.4, 1.0, x + sx, G + th + 1.6, Z0 - 1.2, BRICK_DK);
        }
        for (const sz of [-1.2, 1.4]) { kit.box(0.7, 3.4, 0.3, x - 2, G + 10 + sz * 0.5, Z1 + 2.5, GALLERY); kit.box(0.7, 3.4, 0.3, x + 2, G + 10 + sz * 0.5, Z1 + 2.5, GALLERY); }
      }
    }
    // The great gate, midway between two towers, on the river side.
    if (!building) kit.add(archRecess(6.4, 9), GALLERY, 'matte', new THREE.Matrix4().setPosition(0.2, G + 0.3, Z1 + 0.35));
  }

  // ---------- THE ROYAL PALACE: a richer stepped complex of flat-roofed blocks, on the left (west) ----------
  // Several blocks at different heights, stepped up to the north, with recessed
  // panels and a colonnaded front toward the garden. Guessed, after the reference.
  {
    const blocks: Array<[number, number, number, number, number]> = [ // x0, x1, z0, z1, height
      [-62, -47, -46, -8, 11], [-61, -50, -44, -16, 16], [-59, -52, -41, -24, 20], // the north block: three steps
      [-62, -48, -8, 14, 8], [-60, -52, -6, 10, 12], // the middle block, two steps
      [-62, -49, 14, 34, 6], [-61, -54, 16, 28, 9], // the south block, two steps
      [-56, -52, -50, -44, 24], // a tall tower at the north corner
    ];
    const lim = building ? 1 : blocks.length;
    for (let i = 0; i < lim; i++) {
      const [x0, x1, z0, z1, h] = blocks[i];
      const hh = building ? h * 0.55 : h;
      kit.masonry(x1 - x0, z1 - z0, (x0 + x1) / 2, (z0 + z1) / 2, G, G + hh, i % 2 ? BRICK_LT : BRICK, 1.0, 'matte', 120 + i, 0, 0.06);
      if (building) continue;
      kit.box(x1 - x0 + 0.6, 0.55, z1 - z0 + 0.6, (x0 + x1) / 2, G + hh + 0.27, (z0 + z1) / 2, BRICK_DK); // a cornice
      for (let z = z0 + 1; z < z1; z += 2.4) kit.box(1.0, 0.9, 1.0, x1 - 0.5, G + hh + 1.0, z, BRICK_DK); // parapet teeth on the garden side
    }
    if (!building) {
      // Recessed panels in the east faces (the lower blocks and the steps above).
      for (const [fx, z0, z1, hh] of [[-47, -44, -10, 11], [-50, -42, -18, 16], [-48, -6, 12, 8], [-49, 16, 32, 6]] as const)
        for (let z = z0 + 2; z < z1 - 1; z += 4.6) {
          kit.box(0.4, hh * 0.5, 2.2, fx + 0.1, G + hh * 0.5 + 0.6, z, GALLERY);
          kit.box(0.5, 0.5, 2.8, fx + 0.1, G + hh * 0.5 + 0.6 + hh * 0.25 + 0.4, z, BRICK_DK); // a lintel
        }
      // The colonnaded front of the south block: a row of columns under a flat roof.
      for (let i = 0; i < 8; i++) kit.put(new THREE.CylinderGeometry(0.4, 0.46, 5.2, 6), BRICK_LT, 'matte', -46.6, G + 2.6, 15.5 + i * 2.4);
      kit.box(2.4, 0.6, 19, -46.8, G + 5.5, 24.5, BRICK_DK);
      // A colonnaded porch on the middle block, too.
      for (let i = 0; i < 5; i++) kit.put(new THREE.CylinderGeometry(0.36, 0.42, 4.4, 6), BRICK_LT, 'matte', -46.6, G + 2.2, -5 + i * 3.4);
      kit.box(2.2, 0.55, 15, -46.8, G + 4.6, 2.4, BRICK_DK);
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
