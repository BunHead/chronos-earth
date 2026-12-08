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
  const torso = new T.CylinderGeometry(.96, 1.04, 1, 10);
  const head = new T.SphereGeometry(1, 16, 12);
  const muscle = new T.SphereGeometry(1, 12, 8);
  const skirt = new T.LatheGeometry([
    new T.Vector2(1.16,-.50),new T.Vector2(1.13,-.42),new T.Vector2(1.01,-.12),
    new T.Vector2(.92,.18),new T.Vector2(.89,.5),
  ],20);
  const folds = skirt.attributes.position;
  for(let i=0;i<folds.count;i++){
    const x=folds.getX(i),y=folds.getY(i),z=folds.getZ(i), a=Math.atan2(z,x);
    const dr=1+(.5-y)*(.067*Math.cos(a*7+y*3)+.034*Math.cos(a*11-y*6));
    folds.setXYZ(i,x*dr,y+.038*Math.cos(a*3)*(.5-y),z*dr);
  }
  skirt.computeVertexNormals();
  const helmet = new T.LatheGeometry([
    new T.Vector2(0, .79), new T.Vector2(.46,.59), new T.Vector2(.81,.19),
    new T.Vector2(1,-.28), new T.Vector2(1,-.38),
  ], 18);
  const link = new T.RingGeometry(.62, 1, 6);
  const ring = new T.TorusGeometry(1,.10,4,10);
  const shieldRim = new T.TorusGeometry(.373,.018,5,28);
  const tube = new T.CylinderGeometry(1, 1, 1, 8), cone = new T.ConeGeometry(1, 1, 8);
  const kite = new T.Shape();
  kite.moveTo(0, -.48); kite.lineTo(-.27, .17); kite.lineTo(-.26, .32);
  kite.quadraticCurveTo(0, .49, .26, .32); kite.lineTo(.27, .17); kite.closePath();
  const axe = new T.Shape();
  axe.moveTo(-.10, .16); axe.quadraticCurveTo(.07, .12, .30, .29);
  axe.quadraticCurveTo(.37, .03, .24, -.25); axe.quadraticCurveTo(.10, -.08, -.10, -.07); axe.closePath();
  const axeHead = new T.ExtrudeGeometry(axe, {depth: .022, bevelEnabled: true, bevelThickness:.006, bevelSize:.007, bevelSegments:1, curveSegments: 8});
  const kiteBoard = new T.ExtrudeGeometry(kite, {depth: .045, bevelEnabled: false, curveSegments: 3});
  const bow = new T.TorusGeometry(.42, .018, 4, 12, Math.PI * .9);
  bow.rotateZ(Math.PI * .05);
  const material = new T.MeshStandardMaterial({vertexColors: true, roughness: .95});
  const part = (mesh, color, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) =>
    [mesh, color, x, y, z, sx, sy, sz, rx, ry, rz];

  function body(type, offset = 0) {
    const armored = type === 'housecarl' || type === 'knight';
    const mounted = type === 'knight';
    const tunic = armored ? mail : ['archer','crossbow'].includes(type) ? blue : cloth;
    const pieces = [
      part(torso, tunic, 0, 1.24, 0, .224, .48, .166),
      part(skirt, tunic, 0, .875, 0, .199, .42, .146),
      part(box, leather, 0, 1.07, 0, .42, .065, .31),
      part(box, leather, -.10, 1.27, -.151, .041, .49, .026, 0, 0, -.44),
      part(head, skin, 0, 1.59, .022, .106, .139, .109),
      part(helmet, armored ? iron : linen, 0, 1.692, .005, .135, .22, .132),
    ];
    if (armored) pieces.push(part(box, iron, 0, 1.61, .126, .023, .135, .024));
    for (const side of [-1, 1]) {
      pieces.push(part(muscle, leather, side * (mounted ? .27 : .114), .49, side*.056, .073, .416, .085, side*.16, 0, mounted ? side * .32 : side*.044));
      pieces.push(part(muscle, leather, side * (mounted ? .39 : .12), .087, .052+side*.10, .078, .087, .144));
      pieces.push(part(torso, tunic, side * .255, 1.25, .10, .078, .40, .074, -.58, 0, side * .17));
      pieces.push(part(head, skin, side * .304, 1.12, .25, .055, .072, .062));
    }
    if (mounted) {
      pieces.push(part(kiteBoard, blue, -.28, 1.04, .31, 1, 1, 1, 0, -.16, .17));
      pieces.push(part(box, linen, -.29, 1.06, .365, .045, .62, .017, 0, -.16, .17));
      pieces.push(part(tube, wood, .33, 1.48, .2, .026, 2.55, .026, -.45, 0, 0));
      pieces.push(part(cone, iron, .33, 2.7, -.39, .066, .26, .066, -.45));
    } else if (type === 'crossbow') {
      pieces.push(part(bow, wood, -.12, 1.14, .48, .77, .5, 1, Math.PI / 2, 0, .23));
      pieces.push(part(box, wood, -.12, 1.13, .46, .065, .07, .68));
      pieces.push(part(box, iron, -.12, 1.18, .63, .018, .018, .47));
    } else if (type === 'archer') {
      pieces.push(part(bow, wood, -.32, 1.13, .32, 1, 1, 1, 0, .27, 0));
      pieces.push(part(box, linen, -.31, 1.13, .32, .012, .83, .012));
      pieces.push(part(tube, leather, .2, 1.16, -.24, .07, .6, .07, 0, 0, .28));
    } else {
      pieces.push(part(tube, armored ? red : cloth, -.22, 1.16, .36, .38, .066, .38, Math.PI / 2));
      pieces.push(part(ball, iron, -.22, 1.16, .41, .09, .09, .064));
      if (armored) {
        pieces.push(part(tube, wood, .34, 1.40, .22, .018, 1.51, .018, -.24, 0, -.31));
        pieces.push(part(axeHead, 0x777b79, .48, 2.075, .051, .54, .52, .86, -.24, 0, -.31));
        pieces.push(part(box, gold, -.22, 1.17, .411, .52, .033, .012));
      } else {
        pieces.push(part(tube, wood, .32, 1.27, .32, .023, 2.42, .023, -.09));
        pieces.push(part(cone, iron, .32, 2.50, .21, .057, .19, .057, -.09));
      }
    }
    for (const p of pieces) p[3] += offset;
    return pieces;
  }
  function fittings(role) {
    const armored = role === 'housecarl' || role === 'knight';
    const y = role === 'knight' ? .86 : 0;
    const pieces = [
      part(box, gold, .04, y + 1.07, .164, .078, .065, .025),
      part(head, skin, 0, y + 1.572, .125, .026, .039, .034),
      part(head, skin, -.106, y + 1.59, .023, .029, .042, .022),
      part(head, skin, .106, y + 1.59, .023, .029, .042, .022),
      part(box, 0x785047, 0, y + 1.531, .117, .053, .009, .008),
      part(box, leather, -.050, y + 1.621, .143, .032, .016, .014),
      part(box, leather, .050, y + 1.621, .143, .032, .016, .014),
      part(box, linen, 0, y + .694, -.155, .26, .022, .019),
      part(muscle, leather, .14, y + .99, -.15, .073, .102, .048),
      part(muscle, armored ? iron : linen, 0, y + 1.51, -.067, .108, .082, .072),
    ];
    if (armored) {
      for (let row = 0; row < 7; row++) {
        for (let column = 0; column < 7; column++) {
          const x = (column - 3) * .047 + row % 2 * .016;
          const z = .173 - Math.abs(x) * .25;
          pieces.push(part(link, row % 2 ? 0x85877e : 0x525855, x, y + 1.13 + row * .041, -z, .022, .016, .014, .28, Math.PI+x*.8, .18));
          if (column % 2 === 0) pieces.push(part(link, 0x92948a, x, y + 1.13 + row * .041, z, .018, .015, .014, .28, x*.8, -.18));
        }
      }
    }
    return pieces;
  }
  function shieldPaint(role, alternate = false) {
    const trim = 0xd3ab62, pale = 0xe0c38c;
    if (role === 'knight') return [
      part(box, pale, -.29, 1.94, .386, .058,.56,.012,0,-.16,.17),
      part(box, trim, -.284, 2.00, .388, .37,.051,.012,0,-.16,.17),
      part(ring, iron, -.29, 1.99, .411,.081,.081,.047),
    ];
    if (role !== 'housecarl' && role !== 'fyrd') return [];
    if(alternate) return [
      part(shieldRim, trim, -.22,1.16,.406,1,1,1),
      part(box, pale, -.22,1.16,.402,.048,.66,.014,0,0,.68),
      part(box, trim, -.22,1.16,.403,.045,.66,.014,0,0,-.88),
    ];
    return [
      part(shieldRim, trim, -.22,1.16,.406,1,1,1),
      ...[0,1,2,3,4,5].map(i => {
        const a=i*Math.PI/3;
        return part(box, i%2?pale:trim, -.22+Math.cos(a)*.23, 1.16+Math.sin(a)*.23,.399,.19,.028,.014,0,0,a);
      }),
    ];
  }
  function horse() {
    const horse = 0x75513e;
    const pieces = [
      part(muscle, horse, 0, 1.18, -.08, .365, .425, .86),
      part(muscle, horse, 0, 1.56, .54, .224, .57, .311, .49),
      part(muscle, horse, 0, 1.94, .88, .153, .183, .306, .52),
      part(muscle, leather, 0, 1.81, 1.107, .129, .107, .129, .31),
      part(muscle, leather, 0, 1.545, -.09, .34, .103, .342),
      part(muscle, 0x6c3a34, 0, 1.42, -.09, .39, .115, .371),
      part(muscle, leather, 0, .9, -.956, .072, .50, .094, .31),
    ];
    for (const side of [-1, 1]) {
      pieces.push(part(cone, horse, side * .10, 2.18, .85, .058, .19, .065));
      for (const z of [-.59, .49]) {
        pieces.push(part(tube, horse, side * .25, .69, z, .105, .85, .085, (z > 0 ? 1 : -1) * .15));
        pieces.push(part(torso, leather, side * .25, .25, z+.026, .075, .36, .075, -.11));
        pieces.push(part(muscle, leather, side * .25, .077, z + .067, .092, .082, .113));
      }
    }
    pieces.push(part(muscle, leather, 0, 1.80, .46, .076, .49, .185, .52));
    pieces.push(part(muscle, linen, 0, 1.89, 1.059, .163, .024, .111, .52));
    pieces.push(part(ball, leather, -.14, 2.00, .99, .036, .034, .029));
    pieces.push(part(ball, leather, .14, 2.00, .99, .036, .034, .029));
    for (const side of [-1,1]){
      pieces.push(part(tube, leather, side*.158, 1.89, .66, .014, .83, .014, Math.PI/2));
      pieces.push(part(tube, leather, side*.273, 1.29, .016, .022, .44, .018, .05, 0, side*.17));
      pieces.push(part(ring, iron, side*.335, 1.029, .038, .066, .082, .048, 0, Math.PI/2));
    }
    return pieces;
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
    scene.fog = new T.FogExp2(0xc5b8a5, .00185);
    const morning = new T.Vector3(.91,.107,.39).normalize();
    const sky = new T.Mesh(new T.SphereGeometry(730, 22, 12), new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false,
      uniforms: {sunAt: {value: morning}},
      vertexShader: 'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform vec3 sunAt; varying vec3 v;
        void main(){vec3 d=normalize(v);float h=max(d.y,0.);
        float altitude=d.y;
        float air=1.-smoothstep(-.06,.51,altitude);
        vec3 c=mix(vec3(.30,.49,.65),vec3(.85,.73,.59),air);
        float glow=max(dot(d,sunAt),0.);
        c+=vec3(.26,.12,.035)*pow(glow,22.);
        c+=vec3(.36,.22,.09)*pow(glow,690.);
        c=mix(c,vec3(1.,.962,.78),smoothstep(.999945,.999970,glow));gl_FragColor=vec4(c,1.);}`,
    }));
    scene.add(sky);
    scene.add(new T.HemisphereLight(0xc5d5e3, 0x57463b, 1.46));
    const sun = new T.DirectionalLight(0xffc67c, 2.65);
    sun.target.position.set(0,25,22);sun.position.copy(morning).multiplyScalar(237).add(sun.target.position);
    sun.shadow.mapSize.set(1024,1024);
    Object.assign(sun.shadow.camera,{left:-149,right:149,top:120,bottom:-120,near:1,far:420});
    sun.shadow.normalBias=.10;sun.shadow.bias=-.00015;
    scene.add(sun,sun.target);

    const terrain = new T.PlaneGeometry(span, span, 100, 100);
    terrain.rotateX(-Math.PI / 2);
    const vertices = terrain.attributes.position, colors = [];
    const turf = new T.Color(0x66744a);
    for (let i = 0; i < vertices.count; i++) {
      const x = vertices.getX(i), z = vertices.getZ(i);
      vertices.setY(i, ground(x, z));
      const tint = .84 + Math.sin(x * .041 + z * .08) * .11 + Math.cos(z * .022 + x * .04) * .23;
      const track = Math.exp(-((x + 78 - 17 * Math.sin(z * .019)) ** 2) / 32);
      const marsh = Math.exp(-((x - 98) ** 2 + (z - 110) ** 2) / 1800);
      const ink = turf.clone().multiplyScalar(tint).lerp(new T.Color(0x876047), track * .84).lerp(new T.Color(0x3e5042), marsh);
      colors.push(ink.r, ink.g, ink.b);
    }
    terrain.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    terrain.computeVertexNormals();
    const turfMaterial = material.clone();
    turfMaterial.onBeforeCompile = shader => {
      shader.vertexShader = 'varying vec2 fieldCoord;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfieldCoord=position.xz;');
      shader.fragmentShader = 'varying vec2 fieldCoord;\n' + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec2 cell=floor(fieldCoord*15.);
        float grit=fract(sin(dot(cell,vec2(127.1,311.7)))*43758.5453);
        float furrow=sin(fieldCoord.x*3.+sin(fieldCoord.y*.2)*1.4);
        float wear=1.-smoothstep(.6,2.9,abs(fieldCoord.x+78.-17.*sin(fieldCoord.y*.019)));
        float bank=sin(fieldCoord.y*.36+fieldCoord.x*.45)*cos(fieldCoord.x*.31-fieldCoord.y*.3);
        float wornGrass=smoothstep(.21,.66,bank+.27*sin(fieldCoord.y*.083));
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.19,.84,.61),max(.28*wornGrass,.88*wear));
        diffuseColor.rgb*=.87+.21*grit+.023*furrow;`);
    };
    const field=new T.Mesh(terrain,turfMaterial);field.receiveShadow=true;scene.add(field);

    const puppet = new T.Object3D();
    const tunics = [0xe9d8bc,0xa9c0b2,0xe7bca0,0xddd8c1,0xa4a9ba,0xc6b495].map(ink => new T.Color(ink));
    const groups = [
      {role:'housecarl', n: 560, columns: 70, x: -59, z: 0, spread: 1.68, rows: -1.32, angle: 0, move: .10},
      {role:'fyrd', n: 784, columns: 72, x: -64, z: -13, spread: 1.78, rows: -1.48, angle: 0, move: .12},
      {role:'archer', n: 408, columns: 42, x: -69, z: 52, spread: 1.50, rows: 1.48, angle: Math.PI, move: -.93},
      {role:'crossbow', n: 246, columns: 27, x: 13, z: 52, spread: 1.64, rows: 1.55, angle: Math.PI, move: -.94},
      {role:'knight', n: 310, columns: 35, x: -48, z: 77, spread: 2.65, rows: 3.45, angle: Math.PI, move: -1.83},
    ];
    for (const group of groups) {
      const mounted = group.role === 'knight';
      const ink = group.angle ? blue : red;
      // Distant representatives keep a readable human or horse silhouette at a fraction of the detail cost.
      const distant = [
        part(box, ink, 0, mounted ? 2.1 : 1.01, 0, .46, .93, .34),
        part(ball, iron, 0, mounted ? 2.56 : 1.65, 0, .15, .19, .15),
        part(box, leather, 0, .35, 0, .36, .70, .23),
      ];
      if (mounted) distant.push(part(box, wood, 0, 1.04, 0, .66, .68, 1.65), part(ball, wood, 0, 1.64, .77, .22, .36, .44));
      else distant.push(part(box, ink, -.18, .98, .19, .53, .61, .10));
      const detailed = body(group.role, mounted ? .86 : 0);
      const limbs = detailed.splice(6 + (['housecarl','knight'].includes(group.role) ? 1 : 0), 8);
      const count = group.role === 'housecarl' ? 5 : ['knight','fyrd'].includes(group.role) ? 4 : 3;
      const equipment = detailed.splice(-count);
      const make = (pieces, capacity) => {
        const mesh = new T.InstancedMesh(combine(pieces), material, capacity);
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); mesh.count = 0;
        mesh.frustumCulled = false; scene.add(mesh); return mesh;
      };
      const stallion=mounted?horse():[];
      group.far=make(distant,group.n);group.far.castShadow=true;
      group.near=make([...stallion.slice(0,7),...stallion.slice(21),...detailed,...fittings(group.role)],120);
      for (const mesh of [group.near,group.far]) mesh.castShadow=true;
      if (mounted) {
        group.fore=make([...stallion.slice(11,14),...stallion.slice(18,21)],120);
        group.hind=make([...stallion.slice(8,11),...stallion.slice(15,18)],120);
      }
      group.left = make(limbs.slice(0,4),120);
      group.right = make(limbs.slice(4),120);
      group.kit = make([...equipment,...shieldPaint(group.role)],120);
      if(!mounted && group.angle===0){
        const alternate=equipment.map((piece,i)=>i===0?[piece[0],0x526348,...piece.slice(2)]:piece);
        group.alternate=make([...alternate,...shieldPaint(group.role,true)],120);
      }
      group.mounted = mounted;
    }
    const effects = window.makeHastingsEffects(T, scene, ground, material);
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
      const centre = name === 'general' ? 42 : 19;
      target.set(0, ground(0, centre) + 2, centre);
      [azimuth, elevation, radius] = name === 'general' ? [-1.73, .32, 139] : [.5, .48, 110];
    }
    preset('general');
    function resize(next) {
      quality = next;
      renderer.shadowMap.enabled=next==='full';
      sun.castShadow=next==='full';
      if (!canvas.clientWidth) return;
      renderer.setPixelRatio(next === 'lite' ? Math.min(.85, devicePixelRatio) : Math.min(1.5, devicePixelRatio));
      renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
      camera.aspect = canvas.clientWidth / canvas.clientHeight; camera.updateProjectionMatrix();
    }
    function render(progress, time, still, stage = 0) {
      if (mode === 'front') {
        camera.position.set(-4, ground(-4, 5.6) + 1.68, 5.6);
        camera.lookAt(1, ground(1, -1) + 1.39, -1);
      } else if (mode === 'dawn') {
        camera.position.set(-74,ground(-74,5)+4.3,5);
        camera.lookAt(-74+morning.x*42,camera.position.y+1.7,5+morning.z*42);
      } else if (mode === 'follow') {
        const z = still ? 39 : 73 - progress * 1.8;
        camera.position.set(16, ground(16, z + 17) + 8.5, z + 17);
        camera.lookAt(-5, ground(-5, z - 12) + 3, z - 12);
      } else {
        camera.position.set(target.x + Math.sin(azimuth) * Math.cos(elevation) * radius,
          target.y + Math.sin(elevation) * radius, target.z + Math.cos(azimuth) * Math.cos(elevation) * radius);
        camera.position.y = Math.max(camera.position.y, ground(camera.position.x, camera.position.z) + 1.7);
        camera.lookAt(target);
      }
      sky.position.copy(camera.position);
      const active = stage === 2 || stage === 4 || stage === 5;
      const lite = quality === 'lite';
      for (const group of groups) {
        const meshes = [group.far,group.near,group.left,group.right,group.kit];
        if(group.mounted) meshes.push(group.fore,group.hind);
        if(group.alternate) meshes.push(group.alternate);
        for (const mesh of meshes) mesh.count = 0;
        for (let i = 0; i < group.n; i++) {
          const row = Math.floor(i / group.columns), column = i % group.columns;
          if (lite && (column+row)%3!==0) continue;
          const x = group.x + column * group.spread + Math.floor(column/18)*2.0
            + (row%2)*.42 + .40*Math.sin(i*6.19);
          const retreat = stage === 5 && group.angle === 0 ? Math.max(0, progress - 42) * (1 + .5 * Math.sin(i * 3.4)) : 0;
          const z = group.z + row * group.rows + progress * group.move + Math.sin(x * .041) * 2.0 + .49*Math.cos(i*2.19) - retreat;
          const step = still ? 0 : Math.sin(time * (stage === 0 ? 2 : active ? 8 : 5) + i * .61);
          const y = ground(x,z) + step * (stage === 0 ? .018 : group.mounted ? .11 : .055);
          const close = Math.hypot(x-camera.position.x, z-camera.position.z, y-camera.position.y)
            < (lite ? 18 : 38) && group.near.count < (lite ? 32 : 120);
          puppet.scale.setScalar(.93 + (i % 9) * .017);
          puppet.position.set(x,y,z); puppet.rotation.set(step * .032,group.angle,0); puppet.updateMatrix();
          if (!close) {
            group.far.setMatrixAt(group.far.count++,puppet.matrix);
            continue;
          }
          const dyes=tunics[(i + row*3)%tunics.length];
          group.near.setColorAt(group.near.count,dyes);
          group.near.setMatrixAt(group.near.count++,puppet.matrix);
          const kit=group.alternate && i%7<3 ? group.alternate : group.kit;
          kit.setMatrixAt(kit.count++,puppet.matrix);
          if (group.mounted) {
            const gallop=stage===0?0:step*.19;
            puppet.rotation.x=gallop;puppet.position.z=z+gallop*.42;puppet.updateMatrix();
            group.fore.setMatrixAt(group.fore.count++,puppet.matrix);
            puppet.rotation.x=-gallop;puppet.position.z=z-gallop*.42;puppet.updateMatrix();
            group.hind.setMatrixAt(group.hind.count++,puppet.matrix);
          }
          const swing = (stage === 0 ? .022 : active ? .23 : .17) * step;
          puppet.position.z = z + swing;
          puppet.rotation.x = swing * .55; puppet.updateMatrix();
          group.left.setMatrixAt(group.left.count++,puppet.matrix);
          puppet.position.z = z - swing; puppet.rotation.x = -swing * .55; puppet.updateMatrix();
          group.right.setMatrixAt(group.right.count++,puppet.matrix);
          if (active && !still && !group.mounted) {
            puppet.position.set(x,y + Math.max(0, step) * .22,z + step * .25);
            puppet.rotation.set(.32 * step,group.angle,.17 * step); puppet.updateMatrix();
            kit.setMatrixAt(kit.count-1,puppet.matrix);
          }
        }
        for (const mesh of meshes) mesh.instanceMatrix.needsUpdate = true;
        if(group.near.instanceColor) group.near.instanceColor.needsUpdate = true;
      }
      puppet.scale.setScalar(1);
      effects(time, progress, stage, still, lite);
      dust.visible = !still && quality === 'full' && stage > 0;
      fieldMarks.count = quality === 'lite' ? 420 : 920;
      if (dust.visible) {
        for (let i = 0; i < dustPositions.length; i += 3) {
          const phase = (i * .021 + time * .16) % 1, x = 41 * Math.sin(i * 412.84) + phase * 7;
          const z = 81 + 15 * Math.sin(i * 23.75) - progress * 1.8;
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
