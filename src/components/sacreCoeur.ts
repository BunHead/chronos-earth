import * as THREE from 'three';
import { Kit } from './wonderKit';
import { archPanelGeo } from './archetypeKit';
import { ARCH_U, SACRE_COEUR } from '../lib/archetypeDims';

/**
 * The Basilica of the Sacré-Cœur, Montmartre, Paris (1875-1914, consecrated
 * 1919), in TRUE METRES (Dec 2026). The Monument Model Audit found the keyword
 * cascade sent it to the Eridu ziggurat: `\bur\b` matched inside "cœur",
 * because JavaScript's `\b` takes "œ" for a non-word character. With that
 * fixed it would have had no model at all, so it gets its own domed basilica.
 *
 * SOURCES. Wikipedia ('Sacré-Cœur, Paris', read Dec 2026): 85 m long and 35 m
 * wide; the great elongated, ovoid cupola 83.33 m high, ringed by four smaller
 * cupolas; the bell tower at the north end; the portico of three arches after
 * Périgueux Cathedral; the white Château-Landon travertine that keeps it
 * white. PROPORTIONED BY EYE from photographs (the info panel says so): the
 * drum, the small cupolas, the apse, the bell tower's stages and the parvis.
 *
 * FRAME. Metres about the middle of the church: x = east, z = south (the
 * portico and its steps face south, over Paris), y = up from the parvis.
 * Scaled by ARCH_U. One piece (vertex colours).
 */
const WHITE = '#f0ece2';
const WHITE_DK = '#d9d3c4';
const SLIT = '#6d6a64'; // a window seen from outside: shadowed glass, not black
const BRONZE = '#4f6656';

/** A half-ellipsoid dome (radius r, rise h) standing on y. */
function dome(kit: Kit, x: number, z: number, y: number, r: number, h: number, color: string): void {
  kit.add(new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), color, 'matte',
    new THREE.Matrix4().makeScale(r, h, r).setPosition(x, y, z), (t) => 0.9 + ((t >> 1) % 2) * 0.08);
}

/** A drum with `n` round-headed windows (dark, a whisker proud), a cupola and a lantern. */
function cupola(kit: Kit, x: number, z: number, y0: number, r: number, drumH: number, domeH: number, lantern: number, n: number): number {
  kit.shaft(r, r, y0, y0 + drumH, 24, x, z, WHITE, 1.4);
  kit.shaft(r * 1.08, r * 1.08, y0 + drumH - 0.6, y0 + drumH, 24, x, z, WHITE_DK); // the cornice
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    kit.box(r * 0.22, drumH * 0.5, 0.25, x + Math.cos(a) * r * 1.01, y0 + drumH * 0.5, z + Math.sin(a) * r * 1.01, SLIT, 'matte', -a + Math.PI / 2);
  }
  dome(kit, x, z, y0 + drumH, r * 1.02, domeH, WHITE);
  const ly = y0 + drumH + domeH * 0.96;
  kit.shaft(r * 0.24, r * 0.24, ly, ly + lantern, 12, x, z, WHITE);
  dome(kit, x, z, ly + lantern, r * 0.27, lantern * 0.5, WHITE_DK);
  return ly + lantern * 1.5;
}

export function buildSacreCoeur(group: THREE.Group): string {
  const { lengthM, widthM, domeTopM } = SACRE_COEUR;
  const root = new THREE.Group();
  root.name = 'sacre-coeur';
  root.scale.setScalar(ARCH_U);
  group.add(root);
  const kit = new Kit();
  const hz = lengthM / 2, hx = widthM / 2;
  // The parvis and the top of the steps, south of the portico.
  kit.box(widthM, 0.8, 9, 0, 0.4, hz - 4.5, WHITE_DK);
  // The body of the church: the nave and transepts as one block, its walls
  // ringed by a cornice, then the raised crossing under the great dome.
  kit.masonry(widthM, 60, 0, -3, 0.8, 26, WHITE, 1.6, 'matte', 1);
  kit.box(widthM + 0.6, 0.8, 60.6, 0, 26, -3, WHITE_DK);
  kit.masonry(24, 24, 0, -2, 26, 34, WHITE, 1.6, 'matte', 2);
  // Tall round-headed windows down each side.
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) kit.box(0.25, 8, 2.2, s * (hx + 0.12), 15, -28 + i * 7.5, SLIT);
  // The apse at the north end, half round.
  kit.add(new THREE.CylinderGeometry(10, 10, 24, 24, 8, false, Math.PI / 2, Math.PI), WHITE, 'matte',
    new THREE.Matrix4().setPosition(0, 12.8, -32), (t) => 0.92 + ((t >> 1) % 2) * 0.06);
  dome(kit, 0, -32, 24.8, 10, 4.5, WHITE_DK);
  // The portico: three arches after Périgueux, a terrace over it.
  kit.add(archPanelGeo(26, 16, 7, 5.2, 9, [-8, 0, 8]), WHITE, 'matte', new THREE.Matrix4().setPosition(0, 0.8, hz - 12.5));
  kit.box(27, 1, 8, 0, 17.3, hz - 12.5, WHITE_DK);
  for (const s of [-1, 1]) kit.masonry(5, 7, s * 10.5, hz - 12.5, 17.8, 24, WHITE, 1.2, 'matte', 3);
  // The two bronze riders over the portico (Joan of Arc, Saint Louis).
  for (const s of [-1, 1]) {
    kit.box(2.2, 2.4, 1, s * 10.5, 26.4, hz - 12.5, BRONZE);
    kit.box(0.8, 1.6, 0.6, s * 10.5, 28.4, hz - 12.5, BRONZE);
  }
  // The four small cupolas round the crossing, and the great dome.
  for (const [x, z] of [[-12.5, -15], [12.5, -15], [-12.5, 10], [12.5, 10]]) cupola(kit, x, z, 26, 3.6, 9, 6, 3, 8);
  // Drum, ovoid cupola and lantern to the published 83.33 m.
  const drumY = 34, drumH = 17, domeH = 21;
  const lantern = (domeTopM - (drumY + drumH + domeH * 0.96)) / 1.5;
  cupola(kit, 0, -2, drumY, 9.5, drumH, domeH, lantern, 16);
  // The bell tower at the north end, behind the apse.
  kit.masonry(10, 10, 0, -hz + 5, 0.8, 52, WHITE, 1.6, 'matte', 6);
  kit.masonry(8, 8, 0, -hz + 5, 52, 64, WHITE, 1.4, 'matte', 7);
  for (const s of [-1, 1]) kit.box(0.25, 6, 2.4, s * 4.12, 58, -hz + 5, SLIT);
  kit.box(2.4, 6, 0.25, 0, 58, -hz + 0.88, SLIT);
  cupola(kit, 0, -hz + 5, 64, 3.4, 4, 5, 2.5, 8);
  kit.flush(root, { matte: { side: THREE.DoubleSide } });
  group.userData.selfRuined = true;
  return '#7c8a5a';
}
