import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * The Colossus of Rhodes — a REPRESENTATION, rebuilt from scratch (Dec 2026),
 * through its short life and its long time on the ground.
 *
 * WHY. The old 'colossus' archetype was a 56 KB sketch standing astride the
 * mouth of Mandraki harbour, a foot on each mole. No ancient writer says that.
 * The straddling picture is a much later legend, and a 33 m bronze could not
 * have spanned the harbour mouth. So this model stands UPRIGHT on one base.
 *
 * SOURCES (classical texts, by passage; every date hedged).
 *  - Pliny the Elder, Natural History 34.41 (c. 77 CE): 70 cubits high (about
 *    33 m); made by Chares of Lindos; 12 years in the making; it fell in an
 *    earthquake 56 years after it was set up; even lying down it is a marvel:
 *    few people can get their arms round the thumb; where limbs have broken
 *    off there are huge hollows inside, with great rocks in them that were put
 *    there to weigh it down.
 *  - Strabo, Geography 14.2.5 (c. 20 BCE): it lies on the ground, thrown down
 *    by an earthquake and broken at the knees; an oracle forbade raising it.
 *  - Philo of Byzantium, "On the Seven Wonders" (date and author uncertain): a
 *    base of WHITE MARBLE; the feet fixed on it first; the bronze put on in
 *    courses, plate by plate, over a frame of iron bars and squared stone
 *    blocks; an earth mound heaped round the work as it rose.
 *  - Theophanes the Confessor, Chronographia (9th century), for 654 CE: the
 *    Arabs who took Rhodes sold the bronze to a merchant, who carried it off on
 *    900 camels. Written long after, so the sale is TRADITIONAL.
 *  - Rhodian coins show Helios young and beardless, with flowing hair and a
 *    crown of sun rays. That is the only part of his look the sources give.
 *
 * DATES (all "about", all traditional). Built about 292–280 BCE (Pliny's 12
 * years before the usual 280 BCE); standing about 280–226 BCE; thrown down by
 * the earthquake of about 226 BCE (227 or 224 BCE by other reckonings of
 * Pliny's 56 years); left lying until the scrap sale of about 654 CE.
 *
 * NOT IN ANY SOURCE, so shown plainly and called a guess:
 *  - The pose. A calm standing figure, weight on the right leg; the right arm
 *    raised, the hand open at head height; the left arm down, holding a cloak
 *    that falls to the base (tall bronzes needed a support like that).
 *  - The base's HEIGHT. Philo gives only its white marble; no height survives.
 *    It is shown 10 m high, a middling guess.
 *  - The plate size. The courses are drawn every 1.6 m, the panels in six.
 *  - The paved apron (it keeps one scale through every stage), which way the
 *    figure faces, and which way it fell (laid face up so it can be seen).
 *  - The place. Where it stood is DISPUTED: by Mandraki harbour, at the site of
 *    the Fort of St Nicholas, by the later Palace of the Grand Master, or on
 *    the acropolis in the sanctuary of Helios have all been argued. It is put
 *    on the pin, in the harbour area of Rhodes town, and labelled as disputed.
 *
 * FRAME. Metres from the pin, which is the middle of the base: x = east,
 * z = south (north = −Z), y = up. The figure's front is +Z. Scaled by U.
 *
 * BUILT TO BE LIGHT. Every piece of the figure is one merged geometry per
 * material (bronze, iron, stone), built once and CACHED, so all four stages
 * use the very same geometries, only moved; the plate seams are vertex
 * colours on the bronze (no texture), so they survive the .glb export.
 *
 * THROUGH TIME (buildFrac, the phase bar and the globe's dated stages):
 *  < 0.45  -b30  c. 292 BCE  building: bronze up to the hips, the iron and stone
 *                            frame above, the earth mound round it
 *  < 0.80  -b60  c. 226 BCE  thrown down: broken at the knees, the body on the
 *                            ground, rocks and frame showing at the breaks
 *  ≥ 0.80  ''    c. 280 BCE  standing (the base model)
 *  ruined  -ruin c. 200 BCE  the remains: the same pieces, weathered dark,
 *                            settled and half buried, until about 654 CE
 */
export type ColossusStage = 'building' | 'standing' | 'toppled' | 'remains';

export function colossusStage(buildFrac: number | undefined, ruined: boolean): ColossusStage {
  if (ruined) return 'remains';
  const f = buildFrac ?? 1;
  return f < 0.45 ? 'building' : f < 0.8 ? 'toppled' : 'standing';
}

/** The measurements the tests (and the notes) rely on, in metres. */
export const COLOSSUS = {
  /** Soles to the top of the head: 70 cubits. */
  statueM: 33,
  /** The marble base's top, above the apron (a guess: no height survives). */
  pedestalM: 10,
  /** The paved apron: the same in every stage. */
  apronM: 50,
  apronH: 0.8,
  /** The apron's middle, off the pin to the south-east, so the fallen body lies on it. */
  apronAt: 7,
  /** The bronze courses (Philo: put on course by course). */
  courseM: 1.6,
  /** Metres to model units. */
  U: 0.25,
};

// ---------------------------------------------------------------------------
// The figure's geometry, in its standing frame (soles at y = 0, front +Z).
// ---------------------------------------------------------------------------

type PieceName = 'feet' | 'thighs' | 'torso' | 'head' | 'armR' | 'armL' | 'cloak';
type Mat = 'bronze' | 'iron' | 'stone';
type Pieces = Record<PieceName, Partial<Record<Mat, THREE.BufferGeometry>>>;

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Plate shade (vertex colour) for the bronze: plates, seams, hair, crown. */
const SHADE = { plate: 1, seam: 0.62, panel: 0.8, hair: 0.78, crown: 1 };

/** Strip a geometry to position + normal + color so it merges. */
function tidy(g: THREE.BufferGeometry, shade?: number): THREE.BufferGeometry {
  g.deleteAttribute('uv');
  if (shade != null) {
    const n = g.attributes.position.count;
    const c = new Float32Array(n * 3).fill(shade);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  }
  return g;
}

/**
 * A limb (or trunk) as a lathe from a to b with a radius profile, the bronze
 * plates drawn on it: a thin dark ring every courseM along it, and six faint
 * panel seams running down it. `flat` squashes the cross-section (sx, sz).
 */
function lathe(
  a: THREE.Vector3, b: THREE.Vector3, prof: Array<[number, number]>,
  { radial = 12, flat = [1, 1] as [number, number], shade = SHADE.plate, seams = true } = {},
): THREE.BufferGeometry {
  const L = a.distanceTo(b);
  const rAt = (h: number) => {
    const t = h / L;
    for (let i = 1; i < prof.length; i++) {
      if (t <= prof[i][0]) {
        const [t0, r0] = prof[i - 1], [t1, r1] = prof[i];
        const u = (t - t0) / Math.max(1e-6, t1 - t0);
        const s = u * u * (3 - 2 * u);
        return r0 + (r1 - r0) * s;
      }
    }
    return prof[prof.length - 1][1];
  };
  // Rows: every 1.4 m, plus four at each seam (light, dark, dark, light) so
  // the seam is a crisp 0.18 m band, not a smear.
  const rows = new Set<number>();
  for (let h = 0; h <= L; h += 1.4) rows.add(+h.toFixed(3));
  rows.add(+L.toFixed(3));
  const dark = new Set<number>();
  const C = COLOSSUS.courseM;
  if (seams) {
    for (let h = C; h < L - 0.3; h += C) {
      for (const d of [-0.02, 0, 0.18, 0.2]) rows.add(+(h + d).toFixed(3));
      dark.add(+h.toFixed(3));
      dark.add(+(h + 0.18).toFixed(3));
    }
  }
  const hs = [...rows].sort((p, q) => p - q);
  const pts = [new THREE.Vector2(0.001, 0), ...hs.map((h) => new THREE.Vector2(Math.max(0.02, rAt(h)), h)), new THREE.Vector2(0.001, L)];
  const g = new THREE.LatheGeometry(pts, radial);
  // Colours: lathe vertices run segment by segment, point by point.
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  const per = pts.length;
  const panelEvery = Math.max(1, Math.round(radial / 6));
  for (let v = 0; v < n; v++) {
    const seg = Math.floor(v / per), j = v % per;
    const h = pts[j].y;
    let s = shade;
    if (seams && dark.has(+h.toFixed(3))) s = shade * SHADE.seam;
    else if (seams && seg % panelEvery === 0) s = shade * SHADE.panel;
    col[v * 3] = col[v * 3 + 1] = col[v * 3 + 2] = s;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.deleteAttribute('uv');
  g.scale(flat[0], 1, flat[1]);
  const dir = new THREE.Vector3().subVectors(b, a).normalize();
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir));
  g.translate(a.x, a.y, a.z);
  return g;
}

function ellipsoid(c: THREE.Vector3, rx: number, ry: number, rz: number, shade = SHADE.plate, rot?: THREE.Euler): THREE.BufferGeometry {
  const g = tidy(new THREE.SphereGeometry(1, 10, 7), shade);
  g.scale(rx, ry, rz);
  if (rot) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(rot));
  g.translate(c.x, c.y, c.z);
  return g;
}

function boxG(w: number, h: number, d: number, x: number, y: number, z: number, ry = 0): THREE.BufferGeometry {
  const g = tidy(new THREE.BoxGeometry(w, h, d), 1);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  return g;
}

/** Key points of the pose (standing frame). */
export const POSE = {
  ankR: V(1.4, 1.2, 0.2), kneeR: V(1.25, 9.2, 0.45), hipR: V(1.65, 15.9, 0),
  ankL: V(-1.6, 1.2, 0.9), kneeL: V(-1.7, 9.0, 1.45), hipL: V(-1.65, 15.7, 0.1),
  shR: V(4.0, 25.7, 0), elR: V(6.4, 28.4, 0.9), wrR: V(5.7, 31.9, 2.0),
  shL: V(-4.0, 25.7, 0), elL: V(-4.75, 20.4, 0.2), wrL: V(-5.0, 15.9, 1.2),
  headC: V(0, 30.4, 0.3),
};

let cache: Pieces | null = null;

/** Build (once) every piece of the figure: one merged geometry per material. */
function figurePieces(): Pieces {
  if (cache) return cache;
  const P = POSE;
  const acc: Record<PieceName, Partial<Record<Mat, THREE.BufferGeometry[]>>> = {
    feet: {}, thighs: {}, torso: {}, head: {}, armR: {}, armL: {}, cloak: {},
  };
  const add = (p: PieceName, m: Mat, g: THREE.BufferGeometry) => { (acc[p][m] ??= []).push(g); };

  // --- Feet and lower legs (they stay on the base when it breaks at the knees).
  for (const [ank, knee, fx, fz] of [[P.ankR, P.kneeR, 1.45, 1.0], [P.ankL, P.kneeL, -1.7, 1.7]] as const) {
    add('feet', 'bronze', lathe(V(fx, 0.55, fz - 2.1), V(fx, 0.55, fz + 2.0), [[0, 0.7], [0.25, 0.95], [0.7, 0.85], [1, 0.4]], { flat: [1.15, 0.65], radial: 12 }));
    add('feet', 'bronze', ellipsoid(V(ank.x, ank.y, ank.z - 0.1), 0.85, 1.1, 1.0));
    add('feet', 'bronze', lathe(ank, knee, [[0, 0.72], [0.15, 0.85], [0.45, 1.42], [0.75, 1.2], [1, 1.2]]));
    add('feet', 'bronze', ellipsoid(V(knee.x, knee.y - 0.2, knee.z + 0.2), 1.1, 1.0, 1.0)); // kneecap
    // The frame inside: a squared-stone pier and iron bars, ending at the knee.
    add('feet', 'stone', boxG(1.0, knee.y - 1.6, 1.0, (ank.x + knee.x) / 2, (knee.y + 1.4) / 2, (ank.z + knee.z) / 2 - 0.2));
    add('feet', 'iron', boxG(0.18, 0.18, 2.0, knee.x, knee.y - 0.7, knee.z));
  }
  // --- Thighs, hips and buttocks.
  add('thighs', 'bronze', lathe(P.kneeR, P.hipR, [[0, 1.25], [0.3, 1.6], [0.75, 2.05], [1, 2.2]]));
  add('thighs', 'bronze', lathe(P.kneeL, P.hipL, [[0, 1.25], [0.3, 1.6], [0.75, 2.05], [1, 2.2]]));
  for (const s of [-1, 1]) add('thighs', 'bronze', ellipsoid(V(s * 1.6, 16.2, -1.0), 2.1, 2.0, 1.9)); // buttocks
  add('thighs', 'bronze', ellipsoid(V(0, 15.5, 1.15), 1.1, 1.0, 0.9)); // genitals, discreet
  for (const k of [P.kneeR, P.kneeL]) add('thighs', 'stone', boxG(1.1, 5.5, 1.1, k.x * 1.1, k.y + 2.4, k.z * 0.5));
  add('thighs', 'iron', boxG(3.6, 0.2, 0.2, 0, 13.0, 0.2));

  // --- Torso: a lathe from the crotch to the neck, flattened front to back.
  add('torso', 'bronze', lathe(V(0, 14.9, 0), V(0, 27.3, 0), [
    [0, 1.4], [0.06, 3.2], [0.15, 3.55], [0.3, 3.25], [0.43, 3.0], [0.58, 3.35],
    [0.73, 3.85], [0.85, 4.05], [0.93, 3.6], [0.98, 2.4], [1, 1.4],
  ], { flat: [1, 0.6], radial: 16 }));
  for (const s of [-1, 1]) {
    add('torso', 'bronze', ellipsoid(V(s * 1.6, 24.2, 1.85), 1.75, 1.2, 0.7)); // pectorals
    add('torso', 'bronze', ellipsoid(V(s * 0.95, 21.0, 1.75), 0.85, 1.1, 0.45)); // abdomen
    add('torso', 'bronze', ellipsoid(V(s * 0.95, 19.2, 1.7), 0.8, 0.9, 0.45));
    add('torso', 'bronze', ellipsoid(V(s * 3.95, 25.7, 0), 1.5, 1.45, 1.45)); // deltoids
  }
  add('torso', 'bronze', ellipsoid(V(0, 22.5, -1.85), 2.6, 3.6, 0.7)); // the back
  // Left upper arm to the elbow.
  add('torso', 'bronze', lathe(P.shL, P.elL, [[0, 1.35], [0.35, 1.25], [1, 0.95]]));
  add('torso', 'bronze', ellipsoid(P.elL, 0.95, 0.95, 0.95));
  // The cloak (chlamys) pinned at the left shoulder, falling down the back.
  add('torso', 'bronze', lathe(V(-2.2, 26.4, -1.2), V(-1.6, 17.5, -2.0), [[0, 1.3], [0.4, 2.4], [1, 2.9]], { flat: [1, 0.35], shade: SHADE.hair }));
  add('torso', 'stone', boxG(1.6, 10, 1.6, 0, 20, 0));
  add('torso', 'iron', boxG(5.5, 0.2, 0.2, 0, 25.3, 0));

  // --- Neck and head: young, beardless, flowing hair, the crown of sun rays.
  add('head', 'bronze', lathe(V(0, 26.6, -0.1), V(0, 28.9, 0.2), [[0, 1.55], [0.6, 1.3], [1, 1.35]], { seams: false }));
  const H = P.headC;
  add('head', 'bronze', ellipsoid(H, 1.85, 2.15, 2.0));
  add('head', 'bronze', ellipsoid(V(0, H.y - 1.3, H.z + 0.95), 1.0, 0.75, 0.9)); // jaw and chin
  add('head', 'bronze', ellipsoid(V(0, H.y + 0.45, H.z + 1.55), 1.35, 0.32, 0.5)); // brow
  add('head', 'bronze', ellipsoid(V(0, H.y - 0.25, H.z + 2.0), 0.3, 0.6, 0.45)); // nose
  add('head', 'bronze', ellipsoid(V(0, H.y + 0.5, H.z - 0.45), 2.05, 2.1, 1.95, SHADE.hair)); // hair cap
  for (let i = 0; i < 9; i++) { // flowing locks down the neck and round the face
    const a = Math.PI * (0.35 + (i / 8) * 1.3);
    add('head', 'bronze', ellipsoid(V(Math.cos(a) * 1.75, H.y - 0.9, H.z + Math.sin(a) * -1.6), 0.55, 1.3, 0.55, SHADE.hair));
  }
  const crownC = V(0, H.y + 1.0, H.z - 0.05);
  const band = tidy(new THREE.TorusGeometry(1.98, 0.22, 6, 24), SHADE.crown);
  band.rotateX(Math.PI / 2 - 0.12);
  band.translate(crownC.x, crownC.y, crownC.z);
  add('head', 'bronze', band);
  for (let i = 0; i < 12; i++) {
    const az = (i / 12) * Math.PI * 2;
    const dir = V(Math.sin(az) * 0.85, 0.52, Math.cos(az) * 0.85).normalize();
    const ray = tidy(new THREE.ConeGeometry(0.34, 2.3, 5), SHADE.crown);
    ray.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir));
    const p = crownC.clone().addScaledVector(dir, 3.0);
    ray.translate(p.x, p.y, p.z);
    add('head', 'bronze', ray);
  }

  // --- Right arm, raised, the hand open at head height (a guess).
  add('armR', 'bronze', lathe(P.shR, P.elR, [[0, 1.35], [0.4, 1.25], [1, 0.95]]));
  add('armR', 'bronze', ellipsoid(P.elR, 0.95, 0.95, 0.95));
  add('armR', 'bronze', lathe(P.elR, P.wrR, [[0, 0.95], [0.3, 1.0], [1, 0.68]]));
  add('armR', 'bronze', ellipsoid(V(P.wrR.x - 0.2, P.wrR.y + 1.0, P.wrR.z + 0.15), 0.55, 1.25, 0.95, SHADE.plate, new THREE.Euler(0, 0.3, 0.2))); // open hand
  add('armR', 'stone', boxG(0.9, 4.0, 0.9, (P.shR.x + P.elR.x) / 2, (P.shR.y + P.elR.y) / 2, (P.shR.z + P.elR.z) / 2));

  // --- Left forearm, down, the hand holding the cloak.
  add('armL', 'bronze', lathe(P.elL, P.wrL, [[0, 0.95], [0.3, 1.0], [1, 0.7]]));
  add('armL', 'bronze', ellipsoid(V(P.wrL.x, P.wrL.y - 0.8, P.wrL.z + 0.2), 0.7, 1.15, 0.85));

  // --- The cloak hanging from the left hand to the base: a support.
  const top = V(-5.05, 15.2, 1.35), foot = V(-5.2, 0, 1.05);
  add('cloak', 'bronze', lathe(foot, top, [[0, 2.0], [0.5, 1.6], [1, 0.9]], { flat: [1, 0.5], shade: SHADE.hair, radial: 14 }));
  for (const dx of [-0.9, 0, 0.9]) { // folds down its face
    add('cloak', 'bronze', lathe(V(foot.x + dx * 1.3, 0, foot.z + 0.85), V(top.x + dx * 0.5, top.y - 0.4, top.z + 0.35), [[0, 0.38], [1, 0.22]], { radial: 6, shade: SHADE.hair, seams: false }));
  }

  const out = {} as Pieces;
  for (const name of Object.keys(acc) as PieceName[]) {
    out[name] = {};
    for (const m of Object.keys(acc[name]) as Mat[]) {
      const list = acc[name][m]!;
      if (m !== 'bronze') for (const g of list) g.deleteAttribute('color');
      out[name][m] = mergeGeometries(list, false)!;
    }
  }
  cache = out;
  return out;
}

/** Shared geometries used by more than one stage (rocks, sand, plates). */
const shared = {
  rock: new THREE.DodecahedronGeometry(1, 0),
  bank: new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2),
  plate: new THREE.BoxGeometry(1, 0.15, 1),
};

export function buildColossus(group: THREE.Group, buildFrac: number | undefined, ruined = false): void {
  buildStage(group, buildFrac, ruined);
  // Nothing may dip below the apron's underside (y = 0): the export grounds a
  // model by its LOWEST point, so a piece sunk deeper would lift the whole
  // stage off the ground. A sunk piece rests at most 0.78 m into the apron;
  // the sand banked against it does the rest of the burying.
  const root = group.children[group.children.length - 1];
  root.updateMatrixWorld(true);
  const U = COLOSSUS.U;
  for (const c of root.children) {
    const b = new THREE.Box3().setFromObject(c);
    const minM = b.min.y / U;
    if (minM < 0.02) c.position.y += 0.02 - minM;
  }
}

function buildStage(group: THREE.Group, buildFrac: number | undefined, ruined: boolean): void {
  const stage = colossusStage(buildFrac, ruined);
  const { U, apronM, apronH, apronAt, pedestalM } = COLOSSUS;
  const root = new THREE.Group();
  root.scale.setScalar(U);
  group.add(root);
  if (stage === 'remains') group.userData.selfRuined = true;
  const pieces = figurePieces();

  const rnd = (i: number, k = 0) => {
    const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };

  // --- Materials. Smooth bronze with vertex-colour seams; fresh bronze warm
  // and bright, the remains weathered dark brown-green. ---
  const aged = stage === 'remains';
  const mats: Record<Mat, THREE.Material> = {
    bronze: new THREE.MeshStandardMaterial({
      color: aged ? '#6a6644' : '#c48a45', vertexColors: true,
      metalness: aged ? 0.3 : 0.72, roughness: aged ? 0.8 : 0.42,
    }),
    iron: new THREE.MeshStandardMaterial({ color: aged ? '#5a3a26' : '#3d3834', metalness: aged ? 0.2 : 0.55, roughness: 0.7 }),
    stone: new THREE.MeshStandardMaterial({ color: aged ? '#8d877a' : '#a49f92', roughness: 0.95 }),
  };
  // Loose plates and the rim carry no vertex colours: the same bronze, plain.
  const plateMat = new THREE.MeshStandardMaterial({
    color: aged ? '#5f5b3d' : '#b57d3d', metalness: aged ? 0.3 : 0.72, roughness: aged ? 0.8 : 0.42,
  });
  const marble = new THREE.MeshStandardMaterial({ color: aged ? '#cfc6b2' : '#ece7da', roughness: 0.62 });
  const marbleDk = new THREE.MeshStandardMaterial({ color: aged ? '#b9ae97' : '#dcd5c5', roughness: 0.66 });
  const paving = new THREE.MeshStandardMaterial({ color: aged ? '#a99e86' : '#c0b69f', roughness: 0.95 });
  const earth = new THREE.MeshStandardMaterial({ color: '#8c7552', roughness: 1, flatShading: true });
  const timber = new THREE.MeshStandardMaterial({ color: '#6d5236', roughness: 0.9 });
  const sand = new THREE.MeshStandardMaterial({ color: '#b6a57e', roughness: 1, flatShading: true });
  const hollow = new THREE.MeshStandardMaterial({ color: '#1d1a14', roughness: 1 });

  /** A piece of the figure as meshes (bronze always; stone/iron frame only
   * where it shows: in the building stage, and at the breaks). */
  const piece = (name: PieceName, frame: boolean): THREE.Group => {
    const g = new THREE.Group();
    g.name = `colossus-${name}`;
    for (const m of (frame ? ['bronze', 'stone', 'iron'] : ['bronze']) as Mat[]) {
      const geo = pieces[name][m];
      if (geo) g.add(new THREE.Mesh(geo, mats[m]));
    }
    return g;
  };
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material, parent: THREE.Object3D, ry = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    parent.add(m);
    return m;
  };

  // ===================================================================
  // THE APRON — the same 50 m square in every stage (it carries the scale).
  // ===================================================================
  box(apronM, apronH, apronM, apronAt, apronH / 2, apronAt, paving, root);
  const G = apronH;

  // ===================================================================
  // THE BASE — white marble (Philo); its height is a guess (no source).
  // Three steps, a moulded foot, the shaft, a cornice and the top slab.
  // ===================================================================
  box(14, 1, 14, 0, G + 0.5, 0, marbleDk, root);
  box(12.8, 1, 12.8, 0, G + 1.5, 0, marble, root);
  box(11.6, 0.8, 11.6, 0, G + 2.4, 0, marbleDk, root);
  box(10.4, 0.5, 10.4, 0, G + 3.05, 0, marble, root);
  box(9.8, 5.2, 9.8, 0, G + 5.9, 0, marble, root);
  for (let i = 0; i < 4; i++) { // the shaft's courses of marble blocks, faintly proud
    box(9.9, 0.08, 9.9, 0, G + 4.2 + i * 1.3, 0, marbleDk, root);
  }
  box(10.6, 0.5, 10.6, 0, G + 8.75, 0, marbleDk, root);
  box(11.2, 0.75, 11.2, 0, G + 9.62, 0, marble, root);
  const P = G + pedestalM;

  const standing = new THREE.Group();
  standing.position.y = P;
  root.add(standing);

  if (stage === 'standing') {
    for (const n of ['feet', 'thighs', 'torso', 'head', 'armR', 'armL', 'cloak'] as PieceName[]) standing.add(piece(n, false));
    return;
  }

  if (stage === 'building') {
    // Philo: the feet fixed first, the bronze raised course by course over a
    // frame of iron and squared stone, an earth mound heaped round the work.
    standing.add(piece('feet', false), piece('thighs', true));
    const top = 17;
    // The frame above the finished courses: stone piers and iron ties.
    for (const [x, z] of [[-1.5, -0.6], [1.5, -0.6], [0, 1.0], [0, -1.6]] as const) {
      box(1.3, 9, 1.3, x, top + 3.5, z, mats.stone, standing);
    }
    for (let k = 0; k < 4; k++) {
      box(4.2, 0.22, 0.22, 0, top + 0.8 + k * 2.1, -0.6, mats.iron, standing);
      box(0.22, 0.22, 3.2, (k % 2 ? 1 : -1) * 1.5, top + 1.8 + k * 2.1, -0.3, mats.iron, standing);
    }
    // The open top of the hips, where the next course goes on.
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.4, 0.4, 20, 1, true), plateMat);
    rim.scale.set(1, 1, 0.62);
    rim.position.y = 16.4;
    standing.add(rim);
    // A sheerlegs hoist lifting a plate.
    const leg = (a: THREE.Vector3, b: THREE.Vector3) => {
      const d = new THREE.Vector3().subVectors(b, a);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, d.length(), 6), timber);
      m.position.copy(a).addScaledVector(d, 0.5);
      m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
      standing.add(m);
    };
    leg(V(-3.6, 3.6, 4.0), V(0.2, top + 9, 1.5));
    leg(V(3.6, 3.6, 4.0), V(0.2, top + 9, 1.5));
    box(2.4, 0.15, 1.6, 0.2, top + 5.2, 2.4, plateMat, standing); // a plate going up
    // The earth mound: up to the shins, hiding the base, its foot centred 4 m
    // south-east of the pin so it stays on the apron.
    const moundTop = P + 3;
    const mound = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 21.5, moundTop - G, 36, 3), earth);
    mound.position.y = G + (moundTop - G) / 2;
    const pos = mound.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const lean = 0.5 - y / (moundTop - G);
      let x = pos.getX(i), z = pos.getZ(i);
      if (Math.abs(y) < (moundTop - G) / 2 - 0.01) {
        const ang = Math.round(Math.atan2(z, x) * 1000);
        const j = 1 + (rnd(ang, Math.round(y * 10)) - 0.5) * 0.08;
        x *= j; z *= j;
      }
      pos.setX(i, x + 4 * lean);
      pos.setZ(i, z + 4 * lean);
    }
    mound.geometry.computeVertexNormals();
    root.add(mound);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 6.4, 3.2, 24), earth);
    collar.position.y = moundTop + 1.4;
    root.add(collar);
    // Stores on the apron: bronze plates and squared stone.
    for (let i = 0; i < 7; i++) {
      const a = 0.2 + i * 0.19;
      const r = 30.5;
      const isPlate = i % 2 === 0;
      const m = new THREE.Mesh(isPlate ? shared.plate : shared.rock, isPlate ? plateMat : mats.stone);
      m.scale.set(isPlate ? 2.2 : 0.8, isPlate ? 1 : 0.7, isPlate ? 1.5 : 0.8);
      m.position.set(Math.cos(a) * r - 2, G + (isPlate ? 0.1 : 0.5), Math.sin(a) * r - 2);
      m.rotation.y = a;
      root.add(m);
    }
    return;
  }

  // ---- Thrown down, and the remains: broken at the knees (Strabo). ----
  standing.add(piece('feet', true)); // the stone pier shows in the broken legs
  const cloakStub = piece('cloak', false);
  cloakStub.scale.y = 0.42; // the cloak-support snapped low too
  standing.add(cloakStub);
  for (const k of [POSE.kneeR, POSE.kneeL]) { // dark hollow tops
    const h = new THREE.Mesh(new THREE.CircleGeometry(1.05, 14), hollow);
    h.rotation.x = -Math.PI / 2;
    h.position.set(k.x, k.y + 0.82, k.z + 0.2);
    standing.add(h);
  }

  // The body lies face up off the base, head to the south-east of the model
  // frame (+x, +z). Which way it really fell is not recorded.
  const dir = V(1, 0, 1).normalize();
  const up = V(0, 1, 0);
  const side = new THREE.Vector3().crossVectors(dir, up);
  const lay = new THREE.Matrix4().makeBasis(side, dir, up); // standing (x, y, z) → ground
  const knee = V(0, 9.2, 0.5);
  /** Lay a piece down: its standing-frame `knee` lands `along` metres out, at
   * `lift` over the apron, turned `yaw`, rolled `roll`, sunk `sink`. */
  const fallen = (g: THREE.Object3D, along: number, lift: number, yaw = 0, sink = 0, roll = 0, offSide = 0) => {
    const holder = new THREE.Group();
    holder.add(g);
    g.position.set(-knee.x, -knee.y, -knee.z);
    const m = new THREE.Matrix4().makeRotationY(yaw).multiply(lay).multiply(new THREE.Matrix4().makeRotationY(roll));
    holder.quaternion.setFromRotationMatrix(m);
    holder.position.copy(dir).multiplyScalar(along).addScaledVector(side, offSide).setY(G + lift - sink);
    root.add(holder);
    return holder;
  };
  /** The raised right arm, snapped at the shoulder, lying beside the body. */
  const armDown = (sink: number) => {
    const holder = new THREE.Group();
    const arm = piece('armR', true);
    holder.add(arm);
    arm.position.set(-POSE.shR.x, -POSE.shR.y, -POSE.shR.z);
    holder.rotation.set(Math.PI / 2 - 0.25, 0, 0, 'YXZ');
    holder.rotation.y = Math.atan2(dir.x, dir.z) + 0.5;
    const at = dir.clone().multiplyScalar(20).addScaledVector(side, -7.5);
    holder.position.set(at.x, G + 1.0 - sink, at.z);
    root.add(holder);
  };
  const rocks = (n: number, sinkFrac: number) => { // Pliny's rocks from inside
    for (let i = 0; i < n; i++) {
      const p = dir.clone().multiplyScalar(6.4 + rnd(i, 1) * 3.4).addScaledVector(side, (rnd(i, 2) - 0.5) * 7);
      const s = 0.7 + rnd(i, 4) * 0.7;
      const m = new THREE.Mesh(shared.rock, mats.stone);
      m.scale.set(s * 1.2, s * 0.9, s);
      m.position.set(p.x, G + s * (0.9 - sinkFrac), p.z);
      m.rotation.set(rnd(i, 5) * 3, rnd(i, 6) * 3, 0);
      root.add(m);
    }
  };

  if (stage === 'toppled') {
    // Fresh from the fall: one great piece from the knees up, the frame
    // showing at the break; the raised arm and the cloak broken off.
    const body = new THREE.Group();
    body.add(piece('thighs', true), piece('torso', false), piece('head', false), piece('armL', false));
    fallen(body, 7.2, 2.6);
    armDown(0);
    rocks(9, 0);
    for (let i = 0; i < 8; i++) { // plates torn off in the fall
      const a = rnd(i, 7) * Math.PI * 2;
      const r = 7.5 + rnd(i, 8) * 9;
      const m = new THREE.Mesh(shared.plate, plateMat);
      m.scale.set(1.6 + rnd(i, 9), 1, 1.0 + rnd(i, 10));
      m.position.set(Math.cos(a) * r, G + 0.1, Math.sin(a) * r);
      m.rotation.set(0, a, (rnd(i, 11) - 0.5) * 0.4);
      root.add(m);
    }
    return;
  }

  // ---- The remains (c. 200 BCE to c. 654 CE). Aged, not blown up: the same
  // pieces, settled where they fell, weathered dark, half buried. ----
  fallen(piece('thighs', true), 7.3, 2.6, 0.05, 1.0);
  fallen(piece('torso', true), 8.3, 2.6, -0.04, 1.1, 0.22);
  fallen(piece('armL', false), 8.3, 2.6, -0.04, 1.1, 0.22);
  fallen(piece('head', false), 9.4, 2.3, 0.2, 0.8, 1.1, 1.4);
  armDown(0.45);
  rocks(9, 0.45);
  // Blown sand and soil banked against the pieces.
  for (let i = 0; i < 8; i++) {
    const p = dir.clone().multiplyScalar(7 + i * 3.1).addScaledVector(side, (rnd(i, 12) - 0.5) * 3);
    const m = new THREE.Mesh(shared.bank, sand);
    m.scale.set(3.6 + rnd(i, 13) * 1.4, 0.9 + rnd(i, 15) * 0.4, 3.0);
    m.position.set(p.x, G - 0.05, p.z);
    m.rotation.y = Math.atan2(dir.x, dir.z);
    root.add(m);
  }
  // The base weathered: darker stains at its foot, a crack across the top.
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    box(3.2, 1.8, 0.1, Math.sin(a) * 4.98, G + 4.6, Math.cos(a) * 4.98, marbleDk, root, a);
  }
  box(4.2, 0.12, 0.35, 2.6, P + 0.01, -3.4, hollow, root, 0.4);
}
