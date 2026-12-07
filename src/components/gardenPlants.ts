import * as THREE from 'three';
import { Kit, rnd } from './wonderKit';

/**
 * gardenPlants — the trees and garden parts the two Hanging Garden models
 * share (hangingGardens.ts for Babylon, ninevehGarden.ts for Nineveh).
 *
 * Every part is written into the Kit (vertex colours, one mesh per finish), so
 * a whole stage stays a few pieces however many kinds of tree it has.
 *
 * WHICH TREES. The kinds are a GUESS drawn from what the sources name, not a
 * plant list from either site. Diodorus: "trees" deep-rooted in soil on every
 * terrace. Sennacherib's own text (as read by Dalley): a park of fruit trees
 * and aromatic plants, made like a mountain landscape, with vines and cypress
 * and pine named among the trees brought in. The British Museum reliefs of
 * Ashurbanipal's garden (BM 124939) show pines or cypress, palms and vines.
 * The date palm is the one tree that every Mesopotamian garden had.
 * Fig, pomegranate and grape are the fruit trees Dalley and others name.
 */

export const PLANT = {
  leaf: ['#3a612b', '#45702f', '#4f7b33', '#2f5626', '#5b7f36'],
  palm: '#4f7a32',
  trunk: '#6a4b2f',
  pine: '#2b4a2a',
  pine2: '#35582f',
  fig: '#6c8c4a',
  pome: '#4d7a31',
  red: '#b0392c',
  grape: '#5b3b72',
  vine: '#4a7a2e',
  date: '#9a5a2a',
  timber: '#7a5a38',
  dry: '#8a7a45',
};

/** A colour pulled toward dry brown by `dry` (0 healthy, 1 dead). */
export function dried(c: THREE.ColorRepresentation, dry: number): number {
  return new THREE.Color(c).lerp(new THREE.Color(PLANT.dry), dry).getHex();
}

/** A date palm: leaning trunk, a crown of drooping fronds, a few date bunches. */
export function palm(kit: Kit, x: number, y: number, z: number, t: number, h: number, dry = 0, s = 1): void {
  const lean = (rnd(t, 8) - 0.5) * 0.14;
  kit.put(new THREE.CylinderGeometry(0.26 * s, 0.4 * s, h, 6), PLANT.trunk, 'matte', x, y + h / 2, z, lean, 0, lean * 0.7);
  const topX = x - Math.sin(lean * 0.7) * h * 0.5, topZ = z + Math.sin(lean) * h * 0.5;
  const fr = dried(PLANT.palm, dry);
  const len = (3.6 - dry * 1.2) * s;
  for (let f = 0; f < 10; f++) {
    const a = (f / 10) * Math.PI * 2 + rnd(t, 10);
    const droop = 0.35 + (f % 3) * 0.2;
    kit.put(new THREE.BoxGeometry(len, 0.12, 0.7 * s), fr, 'matte',
      topX + Math.cos(a) * len * 0.45, y + h - 0.2 - droop * 0.9, topZ + Math.sin(a) * len * 0.45, 0, -a, -droop);
  }
  if (dry < 0.5) {
    for (let d = 0; d < 3; d++) {
      const a = rnd(t, 30 + d) * Math.PI * 2;
      kit.put(new THREE.SphereGeometry(0.34 * s, 5, 4), PLANT.date, 'matte', topX + Math.cos(a) * 0.5, y + h - 0.9, topZ + Math.sin(a) * 0.5, 0, 0, 0, 1, 1.5, 1);
    }
  }
}

/** A pine (or cypress-like conifer): a short trunk and stacked dark cones. */
export function pine(kit: Kit, x: number, y: number, z: number, t: number, h: number, dry = 0): void {
  const r = h * 0.22;
  kit.put(new THREE.CylinderGeometry(0.22, 0.38, h * 0.4, 5), PLANT.trunk, 'matte', x, y + h * 0.2, z);
  const c1 = dried(PLANT.pine, dry), c2 = dried(PLANT.pine2, dry);
  const tiers: Array<[number, number, number]> = [[1, 0.3, 0.42], [0.76, 0.5, 0.36], [0.5, 0.7, 0.3]];
  tiers.forEach(([k, yy, hh], i) => {
    kit.put(new THREE.ConeGeometry(r * k, h * hh, 7), i % 2 ? c2 : c1, 'matte', x, y + h * yy + (h * hh) / 2, z, 0, rnd(t, 40 + i) * 3);
  });
}

/** A tall narrow cypress. */
export function cypress(kit: Kit, x: number, y: number, z: number, t: number, h: number, dry = 0): void {
  kit.put(new THREE.CylinderGeometry(0.2, 0.3, 1.6, 5), PLANT.trunk, 'matte', x, y + 0.8, z);
  kit.put(new THREE.ConeGeometry(h * 0.1, h * 0.85, 6), dried(PLANT.pine, dry), 'matte', x, y + 1.2 + (h * 0.85) / 2, z, 0, rnd(t, 41) * 3);
}

/** A fig: a short twisted trunk and a wide, flat, grey-green crown. */
export function fig(kit: Kit, x: number, y: number, z: number, t: number, r: number, dry = 0): void {
  kit.put(new THREE.CylinderGeometry(0.22, 0.38, 2.2, 5), PLANT.trunk, 'matte', x, y + 1.1, z, (rnd(t, 5) - 0.5) * 0.2, 0, (rnd(t, 6) - 0.5) * 0.2);
  const c = dried(PLANT.fig, dry);
  kit.put(new THREE.IcosahedronGeometry(r, 1), c, 'matte', x, y + 2.2 + r * 0.45, z, rnd(t, 5), rnd(t, 6), 0, 1.35, 0.7, 1.35);
  for (let i = 0; i < 2; i++) {
    const a = rnd(t, 50 + i) * 6.28;
    kit.put(new THREE.IcosahedronGeometry(r * 0.55, 0), dried('#7a9a54', dry), 'matte', x + Math.cos(a) * r * 0.9, y + 2.0 + r * 0.4, z + Math.sin(a) * r * 0.9, 0, 0, 0, 1.2, 0.8, 1.2);
  }
}

/** A pomegranate: a small round tree with red fruit. */
export function pomegranate(kit: Kit, x: number, y: number, z: number, t: number, r: number, dry = 0): void {
  kit.put(new THREE.CylinderGeometry(0.16, 0.26, 1.6, 5), PLANT.trunk, 'matte', x, y + 0.8, z);
  kit.put(new THREE.IcosahedronGeometry(r, 1), dried(PLANT.pome, dry), 'matte', x, y + 1.6 + r * 0.8, z, rnd(t, 5), rnd(t, 6), 0, 1, 0.9, 1);
  if (dry < 0.5) {
    for (let i = 0; i < 5; i++) {
      const a = rnd(t, 60 + i) * 6.28, e = rnd(t, 70 + i) * 1.2;
      kit.put(new THREE.SphereGeometry(0.22, 5, 4), PLANT.red, 'matte', x + Math.cos(a) * r * 0.95, y + 1.6 + r * 0.8 + Math.sin(e) * r * 0.6, z + Math.sin(a) * r * 0.95);
    }
  }
}

/** A broad generic tree, kept for variety. */
export function broadTree(kit: Kit, x: number, y: number, z: number, t: number, r: number, dry = 0, tall = false): void {
  kit.put(new THREE.CylinderGeometry(0.25, 0.4, 3, 5), PLANT.trunk, 'matte', x, y + 1.5, z);
  kit.put(new THREE.IcosahedronGeometry(r, 1), dried(PLANT.leaf[t % PLANT.leaf.length], dry), 'matte',
    x, y + 2.6 + r * (tall ? 1.4 : 0.75), z, rnd(t, 5), rnd(t, 6), 0, 1, tall ? 2 : 0.85, 1);
}

/** A bed of low shrubs. */
export function shrub(kit: Kit, x: number, y: number, z: number, t: number, r: number, dry = 0): void {
  kit.put(new THREE.IcosahedronGeometry(r, 0), dry > 0.3 ? '#857845' : PLANT.leaf[(t + 1) % PLANT.leaf.length], 'matte',
    x, y + r * 0.7, z, 0, rnd(t, 24) * 3, 0, 1.2, 0.9, 1.2);
}

/**
 * A grape pergola: posts, cross-beams, a green vine roof and hanging purple
 * bunches, along x from x0 to x1 at depth z, standing on y. `w` = its width.
 */
export function pergola(kit: Kit, x0: number, x1: number, y: number, z: number, w: number, t: number, dry = 0): void {
  const len = x1 - x0, cx = (x0 + x1) / 2, h = 2.8;
  const n = Math.max(2, Math.round(len / 3));
  for (let i = 0; i <= n; i++) {
    const x = x0 + (i / n) * len;
    for (const s of [-1, 1]) kit.box(0.22, h, 0.22, x, y + h / 2, z + (s * w) / 2, PLANT.timber);
    kit.box(0.2, 0.2, w + 0.4, x, y + h + 0.1, z, PLANT.timber);
  }
  kit.box(len + 0.4, 0.18, 0.2, cx, y + h + 0.3, z - w / 2, PLANT.timber);
  kit.box(len + 0.4, 0.18, 0.2, cx, y + h + 0.3, z + w / 2, PLANT.timber);
  kit.box(len, 0.32, w + 0.2, cx, y + h + 0.45, z, dried(PLANT.vine, dry * 0.9)); // the leaf roof
  if (dry < 0.5) {
    for (let i = 0; i < n * 2; i++) {
      kit.put(new THREE.SphereGeometry(0.2, 5, 4), PLANT.grape, 'matte',
        x0 + ((i + 0.5) / (n * 2)) * len, y + h - 0.1, z + (rnd(t + i, 80) - 0.5) * w * 0.8, 0, 0, 0, 1, 1.7, 1);
    }
  }
}

/**
 * A sloping planted bank: a wedge whose top edge is at (zTop, yTop) and which
 * falls to yTop - drop at zTop + run (toward +z). Width `w` centred on x.
 * Used to soften a stepped riser into a hillside. Its colour may be shaded
 * lighter at the top, so the bank reads as grass and not a ramp.
 */
export function slopeBank(kit: Kit, w: number, run: number, drop: number, x: number, zTop: number, yTop: number,
  color: THREE.ColorRepresentation, shade?: (tri: number, c: THREE.Vector3) => number, toe = 0): void {
  // `toe` is a short vertical face under the slope's low end (where an arcade stands).
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(run, -drop);
  shape.lineTo(run, -drop - toe);
  shape.lineTo(0, -drop - toe);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false });
  geo.rotateY(-Math.PI / 2); // shape x -> world z, extrusion -> world -x
  geo.translate(x + w / 2, yTop, zTop);
  kit.add(geo, color, 'matte', undefined, shade);
}

/** A straight tube (or beam) between two points, `r` wide: the building block for machines. */
export function between(kit: Kit, a: THREE.Vector3, b: THREE.Vector3, r: number, color: THREE.ColorRepresentation,
  finish: 'matte' | 'metal' = 'matte', sides = 8): void {
  const len = a.distanceTo(b);
  const g = new THREE.CylinderGeometry(r, r, len, sides);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  kit.add(g, color, finish, new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)));
}

/**
 * A water-raising SCREW in bronze: an inclined tube from `a` (bottom, in the
 * water) to `b` (top), with a helical flight winding round it, a crank wheel at
 * the top and a trough at the foot. Strabo says screws; Sennacherib's text
 * (via Dalley) says bronze. The exact form is a guess.
 */
export function bronzeScrew(kit: Kit, a: THREE.Vector3, b: THREE.Vector3, r = 0.8, broken = false): void {
  const BRONZE = '#a8703a', BRONZE_DK = '#7d5128';
  const axis = b.clone().sub(a);
  const len = axis.length();
  const dir = axis.clone().normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  const useLen = broken ? len * 0.55 : len;
  between(kit, a, a.clone().addScaledVector(dir, useLen), r, BRONZE_DK, 'metal', 10);
  // The helical flight: a tube following a spiral about the axis.
  const turns = Math.max(3, Math.round(useLen / 2.2));
  const pts: THREE.Vector3[] = [];
  const steps = turns * 14;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps, ang = u * turns * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(ang) * (r + 0.12), -useLen / 2 + u * useLen, Math.sin(ang) * (r + 0.12)));
  }
  const flight = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), steps, 0.16, 5, false);
  kit.add(flight, BRONZE, 'metal', new THREE.Matrix4().compose(a.clone().addScaledVector(dir, useLen / 2), q, new THREE.Vector3(1, 1, 1)));
  if (broken) return;
  // A crank wheel at the top, and a trough at the foot.
  const wheel = new THREE.TorusGeometry(r * 1.4, 0.12, 5, 14);
  const wq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0));
  kit.add(wheel, BRONZE, 'metal', new THREE.Matrix4().compose(b.clone().addScaledVector(dir, 0.3), wq, new THREE.Vector3(1, 1, 1)));
  kit.box(r * 3.2, 0.35, r * 3.2, a.x, a.y + 0.1, a.z, BRONZE_DK, 'metal');
}

// ---------------------------------------------------------------------------
// LOW-POLY TREES for the big Babylon crescent (hundreds of them): few sides,
// no detail, so a whole stage stays light for the globe.
// ---------------------------------------------------------------------------

/** A low-poly broad tree: a 4-sided trunk and one flat-shaded lump of leaf. */
export function lowTree(kit: Kit, x: number, y: number, z: number, t: number, r: number, dry = 0): void {
  kit.put(new THREE.CylinderGeometry(0.22, 0.32, r * 1.1, 4), PLANT.trunk, 'matte', x, y + r * 0.55, z);
  kit.put(new THREE.IcosahedronGeometry(r, 0), dried(PLANT.leaf[t % PLANT.leaf.length], dry), 'matte',
    x, y + r * 1.5, z, rnd(t, 5), rnd(t, 6), 0, 1, 0.85, 1);
}

/** A low-poly pine: a thin trunk and two 5-sided cones. */
export function lowPine(kit: Kit, x: number, y: number, z: number, t: number, h: number, dry = 0): void {
  kit.put(new THREE.CylinderGeometry(0.2, 0.3, h * 0.35, 4), PLANT.trunk, 'matte', x, y + h * 0.17, z);
  kit.put(new THREE.ConeGeometry(h * 0.24, h * 0.55, 5), dried(PLANT.pine, dry), 'matte', x, y + h * 0.35 + h * 0.27, z, 0, rnd(t, 41) * 3);
  kit.put(new THREE.ConeGeometry(h * 0.16, h * 0.4, 5), dried(PLANT.pine2, dry), 'matte', x, y + h * 0.7 + h * 0.15, z, 0, rnd(t, 42) * 3);
}

/** A low-poly date palm: a 5-sided trunk and six drooping fronds. */
export function lowPalm(kit: Kit, x: number, y: number, z: number, t: number, h: number, dry = 0): void {
  kit.put(new THREE.CylinderGeometry(0.22, 0.36, h, 5), PLANT.trunk, 'matte', x, y + h / 2, z);
  const fr = dried(PLANT.palm, dry), len = 3.2 - dry;
  for (let f = 0; f < 6; f++) {
    const a = (f / 6) * Math.PI * 2 + rnd(t, 10);
    kit.put(new THREE.BoxGeometry(len, 0.1, 0.6), fr, 'matte', x + Math.cos(a) * len * 0.42, y + h - 0.5, z + Math.sin(a) * len * 0.42, 0, -a, -0.45);
  }
}
