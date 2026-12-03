import * as THREE from 'three';

/**
 * The Colossus of Rhodes — a REPRESENTATION, through its short life and its
 * long time on the ground.
 *
 * WHY ITS OWN MODEL. The old 'colossus' archetype stood astride the mouth of
 * Mandraki harbour, a foot on each mole. No ancient writer says that. The
 * straddling picture is a much later legend (it is first drawn in the Middle
 * Ages and the Renaissance), and a 33 m bronze could not have spanned the
 * harbour mouth anyway. The pin's own text already calls it a myth. So this
 * model keeps the pose CONSERVATIVE: a standing figure, feet together on one
 * white marble pedestal.
 *
 * SOURCES (classical texts, by passage; all dates hedged).
 *  - Pliny the Elder, Natural History 34.41 (c. 77 CE): 70 cubits high (about
 *    33 m); made by Chares of Lindos; 12 years in the making; it fell in an
 *    earthquake 56 years after it was set up; "even lying on the ground it is
 *    a marvel": few people can get their arms round the thumb; where limbs have
 *    broken off you can see huge hollows inside, with great rocks in them that
 *    were put there to weigh it down.
 *  - Strabo, Geography 14.2.5 (c. 20 BCE): it lies on the ground, thrown down
 *    by an earthquake and broken at the knees; an oracle forbade the Rhodians
 *    to set it up again.
 *  - Philo of Byzantium, "On the Seven Wonders" (date and author uncertain):
 *    a base of white marble; the feet fixed first; the bronze built upward in
 *    courses round a frame of iron bars and squared stone; a great mound of
 *    earth heaped round the work as it rose, so the workers could reach it.
 *  - Theophanes the Confessor, Chronographia (9th century), for the year 654
 *    CE: the Arabs who took Rhodes sold the bronze to a merchant, who carried
 *    it off on 900 camels. Written about 150 years after the event, so the
 *    sale date and the camels are TRADITIONAL, not certain.
 *  - Rhodian coins show Helios with a crown of sun rays; that is the only
 *    part of his look the sources give us.
 *
 * DATES (all hedged, "traditionally"). Built about 292–280 BCE (Pliny's 12
 * years before the usual 280 BCE); standing about 280–226 BCE; thrown down by
 * the earthquake of about 226 BCE (some reckon 227 or 224 BCE from Pliny's 56
 * years); left lying until the scrap sale of about 654 CE.
 *
 * NOT IN ANY SOURCE, so shown as a guess and kept plain: the pose (a calm
 * standing figure, right arm down, a cloak hanging from the left forearm to
 * the base as a support, as tall bronzes often had); the pedestal's height
 * (about 10 m) and shape; the paved apron round it; which way it faces; which
 * way it fell (it is laid down falling back, face up, so it can be seen); and
 * the exact place. The pin is not moved.
 *
 * FRAME. Metres from the pin, which is the middle of the pedestal: x = east,
 * z = south (north = −Z), y = up from the ground. The figure's front is +Z.
 * Scaled by U at the end. Every stage keeps the same 50 m apron, so the
 * footprint (and so the true-metre scale) never moves.
 *
 * THROUGH TIME (buildFrac, the phase bar and the globe's dated stages):
 *  < 0.45  -b30  c. 292 BCE  under construction: legs and hips up, a frame of
 *                            stone and iron above, the earth mound round it
 *  < 0.80  -b60  c. 226 BCE  thrown down: snapped at the knees, the body on the
 *                            ground, fresh bronze, rocks spilled from inside
 *  ≥ 0.80  ''    c. 280 BCE  standing (the base model)
 *  ruined  -ruin c. 200 BCE  the fallen remains as Strabo and Pliny saw them:
 *                            in pieces, dark with weather, half sunk in the ground
 */
export type ColossusStage = 'building' | 'standing' | 'toppled' | 'remains';

export function colossusStage(buildFrac: number | undefined, ruined: boolean): ColossusStage {
  if (ruined) return 'remains';
  const f = buildFrac ?? 1;
  return f < 0.45 ? 'building' : f < 0.8 ? 'toppled' : 'standing';
}

/** The measurements the tests (and the notes) rely on, in metres. */
export const COLOSSUS = {
  /** Feet to the top of the head: 70 cubits. */
  statueM: 33,
  /** The marble pedestal's top, above the apron. */
  pedestalM: 10,
  /** The paved apron round it: the same in every stage. */
  apronM: 50,
  apronH: 0.4,
  /** The apron's middle, off the pin to the south-east, so the fallen body
   * lies on it. */
  apronAt: 7,
  /** Metres to model units. */
  U: 0.25,
};

export function buildColossus(group: THREE.Group, buildFrac: number | undefined, ruined = false): void {
  const stage = colossusStage(buildFrac, ruined);
  const { U, apronM, apronH, apronAt, pedestalM } = COLOSSUS;
  const root = new THREE.Group();
  root.scale.setScalar(U);
  group.add(root);
  if (stage === 'remains') group.userData.selfRuined = true;

  const rnd = (i: number, k = 0) => {
    const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };

  // --- Materials. Smooth bronze for the statue (a stone texture on a statue
  // reads as a crate); fresh bronze is warm and bright, the remains dark and
  // brown-green with weather. ---
  const aged = stage === 'remains';
  const bronze = new THREE.MeshStandardMaterial({
    color: aged ? '#5d5a3e' : '#b5803f', metalness: aged ? 0.35 : 0.75, roughness: aged ? 0.78 : 0.4,
  });
  const bronzeDk = new THREE.MeshStandardMaterial({
    color: aged ? '#4a4a33' : '#94622a', metalness: aged ? 0.3 : 0.7, roughness: aged ? 0.82 : 0.48,
  });
  const bronzeLt = new THREE.MeshStandardMaterial({
    color: aged ? '#6b6948' : '#d4a258', metalness: aged ? 0.35 : 0.78, roughness: aged ? 0.75 : 0.36,
  });
  const hollow = new THREE.MeshStandardMaterial({ color: '#1d1a14', roughness: 1 });
  const marble = new THREE.MeshStandardMaterial({ color: aged ? '#c4bba8' : '#e6e0d2', roughness: 0.7 });
  const marbleAlt = new THREE.MeshStandardMaterial({ color: aged ? '#b3a993' : '#d8d1c0', roughness: 0.72 });
  const paving = new THREE.MeshStandardMaterial({ color: aged ? '#a59a82' : '#bdb39c', roughness: 0.95 });
  const rock = new THREE.MeshStandardMaterial({ color: '#8d8a80', roughness: 0.95 });
  const iron = new THREE.MeshStandardMaterial({ color: '#3b3632', metalness: 0.5, roughness: 0.6 });
  const earth = new THREE.MeshStandardMaterial({ color: '#8c7552', roughness: 1, flatShading: true });
  const timber = new THREE.MeshStandardMaterial({ color: '#6d5236', roughness: 0.9 });
  const sand = new THREE.MeshStandardMaterial({ color: '#b3a27c', roughness: 1, flatShading: true });

  const box = (w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material, parent: THREE.Object3D, ry = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    parent.add(m);
    return m;
  };
  /** A tapered limb from a (radius r1) to b (radius r2). */
  const limb = (a: THREE.Vector3, b: THREE.Vector3, r1: number, r2: number, mat: THREE.Material, parent: THREE.Object3D, radial = 14) => {
    const d = new THREE.Vector3().subVectors(b, a);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, d.length(), radial), mat);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    parent.add(m);
    return m;
  };
  const ball = (r: number, x: number, y: number, z: number, mat: THREE.Material, parent: THREE.Object3D, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    parent.add(m);
    return m;
  };
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

  // ===================================================================
  // THE APRON — the same 50 m square in every stage (it carries the scale).
  // Its real size, and whether there was one, are unknown.
  // ===================================================================
  box(apronM, apronH, apronM, apronAt, apronH / 2, apronAt, paving, root);
  const G = apronH; // ground level on the apron

  // ===================================================================
  // THE PEDESTAL — white marble (Philo). Three steps and a plain shaft with
  // a moulded cap; about 10 m high, a guess.
  // ===================================================================
  const ped = new THREE.Group();
  root.add(ped);
  box(13, 1, 13, 0, G + 0.5, 0, marbleAlt, ped);
  box(11.8, 1, 11.8, 0, G + 1.5, 0, marble, ped);
  box(10.6, 0.8, 10.6, 0, G + 2.4, 0, marbleAlt, ped); // base moulding
  box(9.6, 6, 9.6, 0, G + 5.8, 0, marble, ped);        // the shaft
  box(10.2, 0.6, 10.2, 0, G + 9.1, 0, marbleAlt, ped);  // cap moulding
  box(10.6, 0.6, 10.6, 0, G + 9.7, 0, marble, ped);     // the top slab
  const P = G + pedestalM; // the statue's soles stand here

  // ===================================================================
  // THE FIGURE, in its standing frame: soles at y = 0, between the feet,
  // front +Z. 33 m to the top of the head. Built in pieces so the stages can
  // move them: the feet and lower legs (which stay on the pedestal when it
  // snaps at the knees), the thighs, the torso and arms, the head, the left
  // forearm and the hanging cloak.
  // ===================================================================
  const feet = new THREE.Group();
  const thighs = new THREE.Group();
  const torso = new THREE.Group();
  const head = new THREE.Group();
  const forearm = new THREE.Group();
  const cloakTop = new THREE.Group();
  const cloakFoot = new THREE.Group();

  // Feet and lower legs. Weight on the right leg; the left a little forward
  // and relaxed (the usual standing pose of Greek bronzes).
  const ankR = V(1.35, 1.3, 0.2), kneeR = V(1.2, 9.2, 0.4), hipR = V(1.55, 16.6, 0);
  const ankL = V(-1.55, 1.3, 0.9), kneeL = V(-1.6, 9.0, 1.4), hipL = V(-1.55, 16.4, 0.1);
  for (const [ank, knee, fx, fz] of [[ankR, kneeR, 1.4, 0.95], [ankL, kneeL, -1.65, 1.6]] as const) {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.05, 3.8, 12), bronze);
    foot.rotation.x = Math.PI / 2;
    foot.scale.set(1, 1, 0.55);
    foot.position.set(fx, 0.62, fz);
    feet.add(foot);
    ball(0.85, ank.x, ank.y, ank.z, bronze, feet, 1, 1.2, 1.1); // heel and ankle
    limb(ank, knee, 0.8, 1.2, bronze, feet);
    ball(1.15, (ank.x + knee.x) / 2, 5.9, (ank.z + knee.z) / 2 - 0.35, bronze, feet, 1, 1.8, 1); // calf
    ball(1.2, knee.x, knee.y - 0.3, knee.z, bronze, feet, 1, 0.9, 1); // the knee, where it snapped
  }

  // Thighs and hips.
  limb(kneeR, hipR, 1.25, 2.0, bronze, thighs);
  limb(kneeL, hipL, 1.25, 2.0, bronze, thighs);
  ball(3.0, 0, 17.2, 0, bronze, thighs, 1.15, 0.8, 0.85); // pelvis
  ball(1.6, 0, 16.1, 0.9, bronzeDk, thighs, 1, 0.8, 0.7);  // modesty fold of the cloak's hem

  // Torso: belly to chest, broad shoulders.
  limb(V(0, 17.6, 0), V(0, 23.2, 0.1), 2.7, 3.2, bronze, torso, 18);
  ball(3.4, 0, 23.9, 0.15, bronze, torso, 1.25, 0.85, 0.8); // ribcage
  for (const s of [-1, 1]) ball(1.55, s * 1.55, 24.3, 1.55, bronze, torso, 1.1, 0.8, 0.55); // pectorals
  for (const s of [-1, 1]) ball(0.9, s * 0.95, 20.9, 1.95, bronze, torso, 1, 1.1, 0.45);    // belly muscles
  ball(4.2, 0, 26.1, -0.1, bronze, torso, 1.12, 0.38, 0.62); // shoulder yoke
  // Right arm, hanging easy at his side.
  const shR = V(4.15, 25.9, 0), elR = V(4.95, 20.5, -0.3), wrR = V(5.2, 15.7, 0.55);
  ball(1.45, shR.x, shR.y, shR.z, bronze, torso);
  limb(shR, elR, 1.35, 1.0, bronze, torso);
  ball(0.95, elR.x, elR.y, elR.z, bronze, torso);
  limb(elR, wrR, 0.95, 0.7, bronze, torso);
  ball(0.85, wrR.x, wrR.y - 0.9, wrR.z, bronze, torso, 0.7, 1.4, 0.95); // hand
  // Left upper arm, down to the elbow.
  const shL = V(-4.15, 25.9, 0), elL = V(-4.85, 20.6, 0.1);
  ball(1.45, shL.x, shL.y, shL.z, bronze, torso);
  limb(shL, elL, 1.35, 1.0, bronze, torso);
  ball(0.95, elL.x, elL.y, elL.z, bronze, torso);
  // The cloak pinned at the left shoulder, falling down the back.
  const cape = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.2, 8.5, 14, 1, true, Math.PI * 0.65, Math.PI * 0.85), bronzeDk);
  cape.material.side = THREE.DoubleSide;
  cape.position.set(-1.4, 22.3, -0.5);
  torso.add(cape);

  // Neck and head, with the crown of sun rays (the Rhodian coins).
  limb(V(0, 26.6, 0), V(0, 28.6, 0.15), 1.35, 1.25, bronze, head);
  ball(2.05, 0, 30.4, 0.25, bronze, head, 0.92, 1.08, 1.0);
  ball(2.05, 0, 30.85, -0.35, bronzeDk, head, 0.98, 1.0, 0.85); // hair
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.9, 6), bronze);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 30.2, 2.25);
  head.add(nose);
  const band = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.22, 6, 20), bronzeLt);
  band.rotation.x = Math.PI / 2 - 0.12;
  band.position.set(0, 31.4, 0.05);
  head.add(band);
  for (let i = 0; i < 11; i++) {
    const az = (i / 11) * Math.PI * 2;
    const dir = V(Math.sin(az) * 0.82, 0.58, Math.cos(az) * 0.82).normalize();
    const c = V(0, 31.4, 0.05);
    limb(c.clone().addScaledVector(dir, 1.85), c.clone().addScaledVector(dir, 4.1), 0.32, 0.05, bronzeLt, head, 6);
  }

  // Left forearm held forward, the cloak hanging from it to the pedestal.
  const wrL = V(-5.2, 19.6, 4.3);
  limb(elL, wrL, 0.95, 0.7, bronze, forearm);
  ball(0.85, wrL.x, wrL.y, wrL.z + 0.5, bronze, forearm, 0.8, 0.8, 1.3); // hand
  const cloakAt = (y: number) => V(-5.1 + (19 - y) * 0.012, y, 4.0 - (19 - y) * 0.03);
  const drape = (y0: number, y1: number, parent: THREE.Object3D) => {
    const a = cloakAt(y0), b = cloakAt(y1);
    const body = limb(a, b, 1.9 - y0 * 0.045, 1.9 - y1 * 0.045, bronzeDk, parent, 12);
    body.scale.set(1, 1, 0.55); // a flat fall of cloth, not a post
    for (let i = 0; i < 3; i++) { // three deep folds down its face
      const off = V(-0.9 + i * 0.9, 0, 0.75 - Math.abs(i - 1) * 0.15);
      limb(a.clone().add(off), b.clone().add(off.clone().multiplyScalar(0.85)), 0.32, 0.26, bronzeDk, parent, 6);
    }
  };
  drape(0, 7.5, cloakFoot);
  drape(7.5, 18.8, cloakTop);

  // ===================================================================
  // STAGES.
  // ===================================================================
  const standing = new THREE.Group();
  standing.position.y = P;

  if (stage === 'standing') {
    root.add(standing);
    for (const g of [feet, thighs, torso, head, forearm, cloakTop, cloakFoot]) standing.add(g);
    return;
  }

  if (stage === 'building') {
    // Philo: the feet fixed first, the bronze raised in courses round a frame
    // of iron and squared stone, an earth mound heaped up round the work.
    root.add(standing);
    standing.add(feet, thighs);
    // The open top of the hips: the frame shows above the bronze.
    const top = 18.6;
    ball(2.7, 0, top - 0.6, 0, hollow, standing, 1.1, 0.2, 0.8);
    for (const [x, z] of [[-1.4, -0.6], [1.4, -0.6], [0, 1.0]] as const) {
      box(1.3, 7, 1.3, x, top + 2.5, z, rock, standing); // squared-stone columns
      for (let k = 0; k < 3; k++) box(0.25, 0.25, 3.2, x, top + 1 + k * 2.2, z * 0.4, iron, standing); // iron ties
    }
    for (let k = 0; k < 4; k++) box(3.6, 0.22, 0.22, 0, top + 0.5 + k * 1.6, -0.6, iron, standing);
    // A sheerlegs hoist over the work.
    limb(V(-3.5, top - 1, 3.5), V(0, top + 8, 1), 0.2, 0.15, timber, standing, 6);
    limb(V(3.5, top - 1, 3.5), V(0, top + 8, 1), 0.2, 0.15, timber, standing, 6);
    // The earth mound: from the apron up to the shins, hiding the
    // pedestal and the lower legs; a ramp of earth up its south side.
    // Its foot is centred 4 m south-east of the pin so it stays on the apron.
    const moundTop = P + 3;
    const mound = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 21.5, moundTop - G, 40, 3), earth);
    mound.position.y = G + (moundTop - G) / 2;
    root.add(mound);
    // Rough it up a little so it reads as heaped earth, not a cone.
    const pos = mound.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const lean = 0.5 - y / (moundTop - G); // 1 at the foot, 0 at the top
      pos.setX(i, pos.getX(i) + 4 * lean);
      pos.setZ(i, pos.getZ(i) + 4 * lean);
      if (Math.abs(y) > (moundTop - G) / 2 - 0.01) continue;
      const ang = Math.round(Math.atan2(pos.getZ(i), pos.getX(i)) * 1000);
      const j = 1 + (rnd(ang, Math.round(y * 10)) - 0.5) * 0.08;
      pos.setX(i, (pos.getX(i) - 4 * lean) * j + 4 * lean);
      pos.setZ(i, (pos.getZ(i) - 4 * lean) * j + 4 * lean);
    }
    mound.geometry.computeVertexNormals();
    // Earth heaped into the hips' frame level, round the legs (the work face).
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 6.4, 3.2, 24), earth);
    collar.position.y = moundTop + 1.4;
    root.add(collar);
    // Workers' stores on the apron: bronze plates and squared stone.
    for (let i = 0; i < 6; i++) {
      const a = 0.2 + i * 0.22;
      const r = 30.5;
      box(1.6, 0.5 + rnd(i) * 0.6, 1.2, Math.cos(a) * r - 2, G + 0.5, Math.sin(a) * r - 2, i % 2 ? rock : bronzeLt, root, a);
    }
    return;
  }

  // ---- Thrown down (toppled) and the remains: snapped at the knees. ----
  root.add(standing);
  standing.add(feet, cloakFoot);
  // The broken tops of the legs and the cloak: dark hollows.
  for (const k of [kneeR, kneeL]) ball(0.95, k.x, k.y - 0.35, k.z, hollow, standing, 1, 0.12, 1);
  ball(1.2, cloakAt(7.5).x, 7.5, cloakAt(7.5).z, hollow, standing, 1, 0.1, 1);

  // The body lies face up off the pedestal, head away from the base, to the
  // south-east of the model frame (+x, +z). Which way it really fell is not
  // recorded: this way it can be seen.
  const dir = V(1, 0, 1).normalize();
  const up = V(0, 1, 0);
  const side = new THREE.Vector3().crossVectors(dir, up); // the figure's +x
  const lay = new THREE.Matrix4().makeBasis(side, dir, up); // standing (x, y, z) → world
  const knee = V(0, 9.2, 0.5); // the break, in the standing frame
  /** Put a piece of the figure on the ground: its standing-frame point `knee`
   * lands `along` metres out from the pin, `lift` above the apron; then an
   * extra turn about the vertical (yaw) and a sink into the ground. */
  const fallen = (g: THREE.Group, along: number, lift: number, yaw = 0, sink = 0, roll = 0) => {
    const holder = new THREE.Group();
    holder.add(g);
    g.position.set(-knee.x, -knee.y, -knee.z);
    const m = new THREE.Matrix4().makeRotationY(yaw).multiply(lay).multiply(new THREE.Matrix4().makeRotationY(roll));
    holder.quaternion.setFromRotationMatrix(m);
    holder.position.copy(dir).multiplyScalar(along).setY(G + lift - sink);
    root.add(holder);
    return holder;
  };

  /** The left forearm, snapped at the elbow: it was already level, so it
   * only drops to the ground beside the body's left shoulder. */
  const dropForearm = (sink: number) => {
    const holder = new THREE.Group();
    holder.add(forearm);
    forearm.position.set(-elL.x, -elL.y, -elL.z);
    holder.rotation.y = 2.2;
    const at = dir.clone().multiplyScalar(19).add(side.clone().multiplyScalar(-9));
    holder.position.set(at.x, G + 0.75 - sink, at.z);
    root.add(holder);
  };

  if (stage === 'toppled') {
    // Fresh from the fall: one great piece from the knees up, the left
    // forearm and the upper cloak broken off beside it.
    for (const g of [thighs, torso, head]) {
      const h = new THREE.Group();
      h.add(g);
      fallen(h, 7.0, 3.0);
    }
    dropForearm(0);
    // The cloak's upper part fallen beside the pedestal.
    const ct = new THREE.Group();
    ct.add(cloakTop);
    const hc = fallen(ct, 6.0, 1.6, -0.9);
    hc.position.add(side.clone().multiplyScalar(-6.5));
    // Dark hollows at the breaks, and the rocks that weighed it down (Pliny)
    // spilled out of the broken thighs.
    for (let i = 0; i < 9; i++) {
      const r = 6.2 + rnd(i, 1) * 3.5;
      const off = (rnd(i, 2) - 0.5) * 7;
      const p = dir.clone().multiplyScalar(r).add(side.clone().multiplyScalar(off));
      const s = 0.8 + rnd(i, 4) * 0.9;
      box(s * 1.3, s, s, p.x, G + s / 2, p.z, rock, root, rnd(i, 5) * 3);
    }
    // Bronze plates torn off in the fall, on the apron and the pedestal.
    for (let i = 0; i < 7; i++) {
      const a = rnd(i, 7) * Math.PI * 2;
      const r = 7 + rnd(i, 8) * 9;
      const p = V(Math.cos(a) * r, 0, Math.sin(a) * r);
      const plate = box(1.6 + rnd(i, 9), 0.15, 1.0 + rnd(i, 10), p.x, G + 0.1, p.z, bronzeDk, root, a);
      plate.rotation.z = (rnd(i, 11) - 0.5) * 0.4;
    }
    return;
  }

  // ---- The remains (c. 200 BCE to 654 CE): in pieces, weathered, half sunk.
  // Not blown apart: the same pieces, settled where they fell. ----
  // Thighs and hips, nearest the pedestal.
  const gt = new THREE.Group(); gt.add(thighs);
  fallen(gt, 7.2, 3.0, 0.06, 1.0);
  // The torso and right arm, a little apart and rolled.
  const gb = new THREE.Group(); gb.add(torso);
  fallen(gb, 8.4, 3.0, -0.05, 1.1, 0.25);
  // The head, broken from the neck, rolled over on its side.
  const gh = new THREE.Group(); gh.add(head);
  const hh = fallen(gh, 9.6, 2.4, 0.22, 0.8, 1.2);
  hh.position.add(side.clone().multiplyScalar(1.5));
  // The forearm and the cloak, as before but sunk.
  dropForearm(0.35);
  const ct = new THREE.Group(); ct.add(cloakTop);
  const hc = fallen(ct, 6.0, 1.6, -0.9, 0.7);
  hc.position.add(side.clone().multiplyScalar(-6.5));
  // The hollows at the breaks: the inside of the thighs and the neck.
  const brk = (along: number, off: number, r: number) => {
    const p = dir.clone().multiplyScalar(along).add(side.clone().multiplyScalar(off));
    const m = ball(r, p.x, G + 0.9, p.z, hollow, root, 1, 0.5, 1);
    return m;
  };
  brk(7.4, 1.3, 1.0);
  brk(7.4, -1.6, 1.0);
  // The rocks from inside, settled and half buried.
  for (let i = 0; i < 9; i++) {
    const r = 6.2 + rnd(i, 1) * 3.5;
    const off = (rnd(i, 2) - 0.5) * 7;
    const p = dir.clone().multiplyScalar(r).add(side.clone().multiplyScalar(off));
    const s = 0.8 + rnd(i, 4) * 0.9;
    box(s * 1.3, s, s, p.x, G + s * 0.25, p.z, rock, root, rnd(i, 5) * 3);
  }
  // Blown sand and soil drifted against the pieces (low banks, flat shaded).
  for (let i = 0; i < 7; i++) {
    const along = 7 + i * 3.3;
    const p = dir.clone().multiplyScalar(along).add(side.clone().multiplyScalar((rnd(i, 12) - 0.5) * 3));
    const bank = ball(3.6, p.x, G - 0.1, p.z, sand, root, 1.2 + rnd(i, 13) * 0.4, 0.28, 1.0);
    bank.rotation.y = Math.atan2(dir.x, dir.z);
  }
  // A few plates long since carried off; the pedestal's top slab cracked.
  box(3.5, 0.25, 0.4, 2.8, P - 0.1, -3.9, hollow, root, 0.4);
  // Weathering on the pedestal: darker blotches near the ground.
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    box(2.4, 1.6, 0.1, Math.sin(a) * 4.88, G + 3.6 + rnd(i, 14), Math.cos(a) * 4.88, marbleAlt, root, a);
  }
}
