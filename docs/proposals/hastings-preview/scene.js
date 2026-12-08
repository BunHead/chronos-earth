(() => {
  const T = window.HastingsThree;
  const heights = window.HastingsElevations;
  const base = Math.min(...heights);
  const segments = 40, pitch = 20, span = segments * pitch;
  const clamp = T.MathUtils.clamp;
  function ground(x, z) {
    const u = clamp((x + span / 2) / pitch, 0, segments - .00001);
    const v = clamp((z + span / 2) / pitch, 0, segments - .00001);
    const i = Math.floor(u), j = Math.floor(v);
    const offset = j * (segments + 1) + i;
    const a = T.MathUtils.lerp(heights[offset], heights[offset + 1], u - i);
    const b = T.MathUtils.lerp(heights[offset + segments + 1], heights[offset + segments + 2], u - i);
    return T.MathUtils.lerp(a, b, v - j) - base;
  }

  const cloth = 0x866047, mail = 0x666967, iron = 0xa9aba0, leather = 0x342a23;
  const skin = 0xc49b77, wood = 0x684b31, gold = 0xc6a460, red = 0x923d31;
  const linen = 0xb7a989, blue = 0x38595b;
  const box = new T.BoxGeometry(1, 1, 1), ball = new T.IcosahedronGeometry(1, 0);
  const torso = new T.CylinderGeometry(.95, 1.11, 1, 6);
  const tube = new T.CylinderGeometry(1, 1, 1, 8), cone = new T.ConeGeometry(1, 1, 8);
  const kite = new T.Shape();
  kite.moveTo(0, -.48); kite.lineTo(-.27, .17); kite.lineTo(-.26, .32);
  kite.quadraticCurveTo(0, .49, .26, .32); kite.lineTo(.27, .17); kite.closePath();
  const kiteBoard = new T.ExtrudeGeometry(kite, {depth: .045, bevelEnabled: false, curveSegments: 3});
  const bow = new T.TorusGeometry(.42, .018, 4, 12, Math.PI * .9);
  bow.rotateZ(Math.PI * .05);
  const material = new T.MeshStandardMaterial({vertexColors: true, roughness: .95});
  const part = (mesh, color, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) =>
    [mesh, color, x, y, z, sx, sy, sz, rx, ry, rz];

  function body(type, offset = 0) {
    const armored = type === 'housecarl' || type === 'knight';
    const mounted = type === 'knight';
    const tunic = armored ? mail : type === 'archer' ? blue : cloth;
    const pieces = [
      part(torso, tunic, 0, 1.24, 0, .224, .48, .166),
      part(torso, tunic, 0, .88, 0, .219, .33, .155),
      part(box, leather, 0, 1.07, 0, .42, .065, .31),
      part(box, leather, -.10, 1.27, -.151, .041, .49, .026, 0, 0, -.44),
      part(ball, skin, 0, 1.59, .03, .135, .17, .13),
      part(cone, armored ? iron : linen, 0, 1.74, 0, .16, .21, .15),
    ];
    if (armored) pieces.push(part(box, iron, 0, 1.59, .147, .032, .14, .026));
    for (const side of [-1, 1]) {
      pieces.push(part(box, leather, side * (mounted ? .27 : .12), .48, 0, .13, .79, .15, 0, 0, mounted ? side * .32 : 0));
      pieces.push(part(box, leather, side * (mounted ? .39 : .12), .085, .05, .15, .16, .25));
      pieces.push(part(box, tunic, side * .265, 1.25, .10, .14, .36, .15, -.58, 0, side * .17));
      pieces.push(part(ball, skin, side * .31, 1.14, .25, .08, .08, .09));
    }
    if (mounted) {
      pieces.push(part(kiteBoard, blue, -.28, 1.04, .31, 1, 1, 1, 0, -.16, .17));
      pieces.push(part(box, linen, -.29, 1.06, .365, .045, .62, .017, 0, -.16, .17));
      pieces.push(part(tube, wood, .33, 1.48, .2, .026, 2.55, .026, -.45, 0, 0));
      pieces.push(part(cone, iron, .33, 2.7, -.39, .066, .26, .066, -.45));
    } else if (type === 'archer') {
      pieces.push(part(bow, wood, -.32, 1.13, .32, 1, 1, 1, 0, .27, 0));
      pieces.push(part(box, linen, -.31, 1.13, .32, .012, .83, .012));
      pieces.push(part(tube, leather, .2, 1.16, -.24, .07, .6, .07, 0, 0, .28));
    } else {
      pieces.push(part(tube, armored ? red : cloth, -.22, 1.16, .36, .38, .066, .38, Math.PI / 2));
      pieces.push(part(ball, iron, -.22, 1.16, .41, .09, .09, .064));
      pieces.push(part(tube, wood, .32, 1.27, .32, .023, 2.42, .023, -.09));
      pieces.push(part(cone, iron, .32, 2.50, .21, .057, .19, .057, -.09));
    }
    for (const p of pieces) p[3] += offset;
    return pieces;
  }
  function horse() {
    const horse = 0x644632;
    const pieces = [
      part(ball, horse, 0, 1.16, -.04, .40, .46, .95),
      part(ball, horse, 0, 1.57, .57, .24, .55, .31, -.5),
      part(ball, horse, 0, 1.95, .92, .19, .24, .38, -.42),
      part(box, leather, 0, 1.87, 1.1, .32, .065, .18, -.42),
      part(box, leather, 0, 1.52, -.06, .64, .12, .62),
      part(box, red, 0, 1.38, -.05, .75, .12, .64),
      part(cone, leather, 0, 1, -1, .065, .85, .065, .48, 0, Math.PI),
    ];
    for (const side of [-1, 1]) {
      pieces.push(part(cone, horse, side * .10, 2.18, .85, .058, .19, .065));
      for (const z of [-.59, .49]) {
        pieces.push(part(tube, horse, side * .25, .69, z, .105, .85, .085, (z > 0 ? 1 : -1) * .15));
        pieces.push(part(box, leather, side * .25, .24, z, .15, .35, .15));
        pieces.push(part(box, leather, side * .25, .08, z + .07, .17, .15, .26));
      }
    }
    return pieces;
  }
  function banner(color) {
    return [
      part(tube, wood, 0, 2, 0, .046, 4, .046),
      part(cone, gold, 0, 4.13, 0, .09, .25, .09),
      part(box, color, .63, 3.55, 0, 1.25, .70, .05),
      part(box, gold, .63, 3.55, .035, 1.17, .075, .022),
      part(box, gold, .50, 3.55, .035, .075, .62, .022),
    ];
  }

  // Bake small original parts into one vertex-coloured geometry per unit type.
  function combine(pieces) {
    const positions = [], normals = [], colors = [];
    const transform = new T.Object3D(), color = new T.Color();
    for (const [source, ink, x, y, z, sx, sy, sz, rx, ry, rz] of pieces) {
      const geometry = source.index ? source.toNonIndexed() : source.clone();
      transform.position.set(x, y, z); transform.scale.set(sx, sy, sz);
      transform.rotation.set(rx, ry, rz); transform.updateMatrix();
      geometry.applyMatrix4(transform.matrix);
      for (const n of geometry.attributes.position.array) positions.push(n);
      for (const n of geometry.attributes.normal.array) normals.push(n);
      color.setHex(ink);
      for (let i = 0; i < geometry.attributes.position.count; i++) colors.push(color.r, color.g, color.b);
      geometry.dispose();
    }
    return new T.BufferGeometry()
      .setAttribute('position', new T.Float32BufferAttribute(positions, 3))
      .setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
      .setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  }

  window.makeHastingsScene = canvas => {
    const renderer = new T.WebGLRenderer({canvas, antialias: false, powerPreference: 'low-power'});
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(56, 1, .18, 1250);
    scene.fog = new T.FogExp2(0xa2a8a2, .0034);
    const sky = new T.Mesh(new T.SphereGeometry(730, 22, 12), new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false,
      uniforms: {sunAt: {value: new T.Vector3(.79, .16, .59).normalize()}},
      vertexShader: 'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform vec3 sunAt; varying vec3 v;
        void main(){vec3 d=normalize(v);float h=max(d.y,0.);
        float cloud=sin(d.x*13.+cos(d.z*13.))+sin(d.z*26.+d.y*11.)*.32;
        vec3 c=mix(vec3(.70,.72,.70),vec3(.34,.40,.44),sqrt(h));
        c+=cloud*.035*max(h,.15); float glow=max(dot(d,sunAt),0.);
        c+=vec3(.23,.16,.075)*pow(glow,14.);
        c+=vec3(.18,.14,.08)*smoothstep(.9994,.99975,glow);gl_FragColor=vec4(c,1.);}`,
    }));
    scene.add(sky);
    scene.add(new T.HemisphereLight(0xd8e0e3, 0x666046, 2.0));
    const sun = new T.DirectionalLight(0xffdb9d, 1.75);
    sun.position.set(79, 16, 59); scene.add(sun);

    const terrain = new T.PlaneGeometry(span, span, segments, segments);
    terrain.rotateX(-Math.PI / 2);
    const vertices = terrain.attributes.position, colors = [];
    const turf = new T.Color(0x66744a);
    for (let i = 0; i < vertices.count; i++) {
      const x = vertices.getX(i), z = vertices.getZ(i);
      vertices.setY(i, ground(x, z));
      const tint = .76 + Math.sin(x * .14 + z * .33) * .13 + Math.cos(z * .062 + x * .09) * .20;
      colors.push(turf.r * tint, turf.g * tint, turf.b * tint);
    }
    terrain.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    terrain.computeVertexNormals();
    scene.add(new T.Mesh(terrain, material));

    const puppet = new T.Object3D();
    const groups = [
      {parts: body('housecarl'), n: 72, columns: 36, x: -39, z: 0, spread: 2.2, rows: 2.0, angle: 0, move: -.07},
      {parts: body('fyrd'), n: 58, columns: 29, x: -49, z: -8, spread: 3.55, rows: 2.5, angle: 0, move: -.16},
      {parts: body('archer'), n: 54, columns: 27, x: -29, z: 42, spread: 2.3, rows: 3.0, angle: Math.PI, move: -1},
      {parts: [...horse(), ...body('knight', .86)], n: 42, columns: 21, x: -46, z: 60, spread: 4, rows: 4.2, angle: Math.PI, move: -1.4},
      {parts: banner(red), n: 3, columns: 3, x: -30, z: -3, spread: 30, rows: 0, angle: 0, move: -.07},
      {parts: banner(blue), n: 3, columns: 3, x: -30, z: 53, spread: 30, rows: 0, angle: Math.PI, move: -1.2},
    ];
    for (const group of groups) {
      group.mesh = new T.InstancedMesh(combine(group.parts), material, group.n);
      group.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      group.mesh.frustumCulled = false; scene.add(group.mesh);
    }
    const fieldMarks = new T.InstancedMesh(new T.ConeGeometry(.12, .63, 3),
      new T.MeshStandardMaterial({color: 0x687c44}), 920);
    for (let i = 0; i < fieldMarks.count; i++) {
      const x = 118 * Math.sin(i * 65.23), z = 99 * Math.sin(i * 18.2);
      puppet.position.set(x, ground(x, z) + .21, z);
      puppet.rotation.set(0, i * .4, .25); puppet.updateMatrix(); fieldMarks.setMatrixAt(i, puppet.matrix);
    }
    scene.add(fieldMarks);
    const dustPositions = new Float32Array(72 * 3);
    const dustGeometry = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(dustPositions, 3));
    const sprite = document.createElement('canvas'); sprite.width = sprite.height = 32;
    const brush = sprite.getContext('2d'), fade = brush.createRadialGradient(16, 16, 0, 16, 16, 16);
    fade.addColorStop(0, 'rgba(255,255,255,0.7)');
    fade.addColorStop(1, 'rgba(255,255,255,0)');
    brush.fillStyle = fade; brush.fillRect(0, 0, 32, 32);
    const dust = new T.Points(dustGeometry, new T.PointsMaterial({
      map: new T.CanvasTexture(sprite), color: 0xd8c7a7, size: 2.1, transparent: true, opacity: .36, depthWrite: false,
    }));
    dust.frustumCulled = false; scene.add(dust);
    const target = new T.Vector3();
    let azimuth, elevation, radius, mode, quality;
    function preset(name) {
      mode = name;
      target.set(0, ground(0, 19) + 2, 19);
      [azimuth, elevation, radius] = name === 'general' ? [-.53, .51, 106] : [.5, .48, 110];
    }
    preset('general');
    function resize(next) {
      quality = next;
      if (!canvas.clientWidth) return;
      renderer.setPixelRatio(next === 'lite' ? Math.min(.85, devicePixelRatio) : Math.min(1.5, devicePixelRatio));
      renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
      camera.aspect = canvas.clientWidth / canvas.clientHeight; camera.updateProjectionMatrix();
    }
    function render(progress, time, still) {
      if (mode === 'front') {
        camera.position.set(-5, ground(-5, -2.2) + 1.67, -2.2);
        camera.lookAt(0, ground(0, 37) + 2.0, 37);
      } else {
        camera.position.set(target.x + Math.sin(azimuth) * Math.cos(elevation) * radius,
          target.y + Math.sin(elevation) * radius, target.z + Math.cos(azimuth) * Math.cos(elevation) * radius);
        camera.position.y = Math.max(camera.position.y, ground(camera.position.x, camera.position.z) + 1.7);
        camera.lookAt(target);
      }
      sky.position.copy(camera.position);
      for (const group of groups) {
        group.mesh.count = quality === 'lite' && group.n > 10 ? Math.floor(group.n * .75) : group.n;
        for (let i = 0; i < group.mesh.count; i++) {
          const x = group.x + (i % group.columns) * group.spread;
          const z = group.z + Math.floor(i / group.columns) * group.rows + progress * group.move;
          const step = still || !progress ? 0 : .06 * Math.sin(time * 9 + i * .9);
          puppet.position.set(x, ground(x, z) + step, z);
          puppet.rotation.set(step * .65, group.angle, 0);
          puppet.updateMatrix(); group.mesh.setMatrixAt(i, puppet.matrix);
        }
        group.mesh.instanceMatrix.needsUpdate = true;
      }
      dust.visible = !still && quality === 'full';
      fieldMarks.count = quality === 'lite' ? 420 : 920;
      if (dust.visible) {
        for (let i = 0; i < dustPositions.length; i += 3) {
          const phase = (i * .021 + time * .16) % 1, x = 41 * Math.sin(i * 412.84) + phase * 7;
          const z = 43 + 12 * Math.sin(i * 23.75) - progress;
          dustPositions.set([x, ground(x, z) + phase * 2.8, z], i);
        }
        dustGeometry.attributes.position.needsUpdate = true;
      }
      renderer.render(scene, camera);
    }
    function rotate(x, y) {
      azimuth += x;
      elevation = clamp(elevation + y, .035, 1.33);
    }
    function pan(x, z) {
      target.x = clamp(target.x + x * Math.cos(azimuth) + z * Math.sin(azimuth), -165, 165);
      target.z = clamp(target.z - x * Math.sin(azimuth) + z * Math.cos(azimuth), -165, 165);
      target.y = ground(target.x, target.z) + 2;
    }
    return {preset, resize, render, rotate, pan, zoom: amount => { radius = clamp(radius + amount, 9, 285); }};
  };
})();
