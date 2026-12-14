import * as T from 'three';
import { makeBattleEffects } from './effects';

// The approved v7 geometry. Build it only after the visitor opens the pilot.
export function makeHastingsScene(canvas, terrainGrid, formations) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'low-power' });
  const heights = terrainGrid.heightsDm.map(value => value / 10);
  const base = Math.min(...heights);
  const segments = terrainGrid.columns - 1, pitch = terrainGrid.spacingMetres, span = segments * pitch;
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
  const torso = new T.CylinderGeometry(1, 1, 1, 10, 5);
  const garment = torso.attributes.position;
  const folds = new Float32Array(garment.count*3);
  for (let i=0;i<garment.count;i++) {
    const x=garment.getX(i), y=garment.getY(i), z=garment.getZ(i);
    const angle=Math.atan2(z,x);
    const fold=Math.cos(5*angle+3*y)*.065+Math.sin(3*angle-6*y)*.039;
    const taper=.90+.085*Math.cos((y-.23)*4)+fold;
    garment.setXYZ(i,x*taper,y,z*taper);
    folds.fill(1+fold*1.65,i*3,i*3+3);
  }
  torso.setAttribute('shade',new T.BufferAttribute(folds,3));
  torso.computeVertexNormals();
  const soft = new T.SphereGeometry(1,12,8);
  const cheapRound = new T.SphereGeometry(1,8,5);
  const boot = new T.CapsuleGeometry(.5,.35,3,8);
  const head = new T.SphereGeometry(1, 16, 12);
  const skirt = new T.LatheGeometry([
    new T.Vector2(1.16,-.50),new T.Vector2(1.13,-.42),new T.Vector2(1.01,-.12),
    new T.Vector2(.92,.18),new T.Vector2(.89,.5),
  ],20);
  const hem = skirt.attributes.position;
  for(let i=0;i<hem.count;i++){
    const x=hem.getX(i),y=hem.getY(i),z=hem.getZ(i), a=Math.atan2(z,x);
    const dr=1+(.5-y)*(.067*Math.cos(a*7+y*3)+.034*Math.cos(a*11-y*6));
    hem.setXYZ(i,x*dr,y+.038*Math.cos(a*3)*(.5-y),z*dr);
  }
  skirt.computeVertexNormals();
  const helmet = new T.LatheGeometry([
    new T.Vector2(0,.73), new T.Vector2(.18,.69), new T.Vector2(.43,.53),
    new T.Vector2(.68,.28), new T.Vector2(.86,.04), new T.Vector2(.98,-.24),
    new T.Vector2(1,-.34), new T.Vector2(.91,-.40),
  ], 18);
  const coif = new T.SphereGeometry(1,12,8,0,Math.PI*2,Math.PI*.29,Math.PI*.57);
  const bridle = new T.TorusGeometry(1,.055,4,12);
  const ring = new T.TorusGeometry(1,.10,4,10);
  const shieldRim = new T.TorusGeometry(.373,.018,5,28);
  const tube = new T.CylinderGeometry(1, 1, 1, 8), cone = new T.ConeGeometry(1, 1, 8);
  const kite = new T.Shape();
  kite.moveTo(0, -.48); kite.lineTo(-.27, .17); kite.lineTo(-.26, .32);
  kite.quadraticCurveTo(0, .49, .26, .32); kite.lineTo(.27, .17); kite.closePath();
  const axe = new T.Shape();
  axe.moveTo(-.042,.046);
  axe.quadraticCurveTo(.045,.046,.172,.112);
  axe.quadraticCurveTo(.214,.014,.155,-.137);
  axe.quadraticCurveTo(.076,-.061,-.042,-.048);
  axe.closePath();
  const axeHead = new T.ExtrudeGeometry(axe, {
    depth:.011, bevelEnabled:true, bevelThickness:.004, bevelSize:.004, bevelSegments:1, curveSegments:5,
  });
  const distantCloth = new T.CylinderGeometry(1,.88,1,6);
  const distantShield = new T.CylinderGeometry(1,1,1,8);
  const distantLeg = new T.CylinderGeometry(.74,1,1,4);
  const axeEye = new T.CylinderGeometry(.027,.028,.083,8);
  const kiteBoard = new T.ExtrudeGeometry(kite, {depth: .045, bevelEnabled: false, curveSegments: 3});
  const bow = new T.TorusGeometry(.42, .018, 4, 12, Math.PI * .9);
  bow.rotateZ(Math.PI * .05);
  const material = new T.MeshStandardMaterial({vertexColors: true, roughness: .95});
  const part = (mesh, color, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) =>
    [mesh, color, x, y, z, sx, sy, sz, rx, ry, rz];

  const isArmoured = type => ['housecarl','knight','infantry'].includes(type);

  function body(type, offset = 0) {
    const armored = isArmoured(type);
    const mounted = type === 'knight';
    const tunic = armored ? mail : ['archer','crossbow'].includes(type) ? blue : cloth;
    const pieces = [
      part(torso, tunic, 0, 1.23, 0, .228, .46, .147),
      part(skirt, tunic, 0, .875, 0, .199, .42, .146),
      part(tube, leather, 0, 1.07, 0, .205, .041, .146),
      part(box, leather, -.10, 1.27, -.151, .041, .49, .026, 0, 0, -.44),
      part(head, skin, 0, 1.56, .022, .091, .112, .092),
      part(helmet, armored ? iron : linen, 0, 1.655, .004, .106, .197, .114),
    ];
    if (armored) pieces.push(part(soft, iron, 0, 1.586, .119, .012, .052, .012));
    for (const side of [-1, 1]) {
      pieces.push(part(torso, leather, side * (mounted ? .27 : .114), .48, 0, .073, .79, .085, 0, 0, mounted ? side * .32 : 0));
      pieces.push(part(boot, leather, side * (mounted ? .39 : .12), .084, .051, .136, .18, .114, Math.PI/2));
      pieces.push(part(torso, tunic, side * .255, 1.25, .10, .078, .40, .074, -.58, 0, side * .17));
      pieces.push(part(cheapRound, skin, side * .299, 1.101, .226, .043, .057, .047));
    }
    if (mounted || type === 'infantry') {
      pieces.push(part(kiteBoard, blue, -.28, 1.04, .31, 1, 1, 1, 0, -.16, .17));
      pieces.push(part(box, linen, -.29, 1.06, .365, .045, .62, .017, 0, -.16, .17));
      if (!mounted) {
        pieces.push(part(tube,wood,.31,1.17,.245,.018,2.15,.018,-.10));
        pieces.push(part(cone,iron,.31,2.29,.132,.047,.19,.044,-.10));
      } else {
        pieces.push(part(tube, wood, .33, 1.48, .2, .026, 2.55, .026, -.45, 0, 0));
        pieces.push(part(cone, iron, .33, 2.7, -.39, .066, .26, .066, -.45));
      }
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
        pieces.push(part(tube, wood, .37, 1.38, .17, .018, 1.44, .019, -.20, 0, -.28));
        pieces.push(part(axeHead, 0x696c69, .559, 2.04, .029, 1, 1, 1, -.20, 0, -.28));
        pieces.push(part(axeEye, 0x555855, .559, 2.04, .034, 1, 1, 1, -.20, 0, -.28));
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
    const armored = isArmoured(role);
    const y = role === 'knight' ? .86 : 0;
    const pieces = [
      part(ring, gold, .04, y+1.07, .146, .029, .024, .04),
      part(cheapRound, skin, 0, y+1.552, .113, .018, .025, .019),
      part(cheapRound, skin, -.087, y+1.555, .022, .017, .027, .016),
      part(cheapRound, skin, .087, y+1.555, .022, .017, .027, .016),
      part(cheapRound, 0x785047, 0, y+1.521, .103, .028, .006, .007),
      part(cheapRound, leather, -.038, y+1.588, .104, .017, .0075, .007),
      part(cheapRound, leather, .038, y+1.588, .104, .017, .0075, .007),
    ];
    if(armored)pieces.push(part(coif,mail,0,y+1.505,-.021,.107,.108,.098));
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
    const coat=0x75513e, dark=0x493126;
    const body=[
      part(soft,coat,0,1.12,-.14,.344,.37,.76),
      part(soft,coat,0,1.16,-.62,.325,.37,.35),
      part(soft,coat,0,1.18,.45,.27,.39,.33),
      part(soft,coat,0,1.54,.57,.207,.46,.26,-.48),
      part(soft,coat,0,1.88,.82,.149,.269,.169,-.63),
      part(cheapRound,dark,0,1.703,.965,.126,.147,.136,-.58),
      part(soft,leather,0,1.488,-.073,.30,.095,.317),
      part(soft,red,0,1.389,-.08,.336,.065,.346),
      part(soft,dark,0,.88,-.91,.043,.40,.058,.25),
      part(soft,dark,0,1.65,.40,.095,.40,.143,-.42),
      part(bridle,leather,0,1.758,.955,.142,.138,.125,-.65,0,0),
    ];
    const fore=[], hind=[];
    for (const side of [-1,1]) {
      body.push(part(cone,coat,side*.079,2.094,.744,.044,.159,.045,-.14,0,side*-.15));
      body.push(part(cheapRound,leather,side*.126,1.941,.849,.018,.017,.022));
      body.push(part(cheapRound,leather,side*.087,1.695,1.057,.021,.017,.013));
      body.push(part(tube,leather,side*.143,1.59,.61,.012,.73,.012,1.12,0,side*.09));
      body.push(part(tube,leather,side*.273,1.29,.016,.013,.44,.016,.05,0,side*.17));
      body.push(part(ring,iron,side*.335,1.029,.038,.053,.065,.040,0,Math.PI/2));
      for (const z of [-.60,.43]) {
        const front=z>0, leg=front?fore:hind, x=side*(front?.192:.23);
        leg.push(part(cheapRound,coat,x,.84,z,.108,.329,.115,front?-.09:-.34));
        leg.push(part(cheapRound,dark,x,.41,z+(front?.02:-.078),.044,.235,.05,front?.04:.30));
        leg.push(part(tube,leather,x,.103,z+.016,.065,.12,.076,-.13));
      }
    }
    return {body,fore,hind};
  }
  // Bake small original parts into one vertex-coloured geometry per unit type.
  function combine(pieces) {
    const positions = [], normals = [], colors = [];
    const transform = new T.Object3D(), color = new T.Color();
    for (const [source, ink, x, y, z, sx, sy, sz, rx, ry, rz] of pieces) {
      const geometry = source.index ? source.toNonIndexed() : source.clone();
      const shade=geometry.getAttribute('shade');
      transform.position.set(x, y, z); transform.scale.set(sx, sy, sz);
      transform.rotation.set(rx, ry, rz); transform.updateMatrix();
      geometry.applyMatrix4(transform.matrix);
      for (const n of geometry.attributes.position.array) positions.push(n);
      for (const n of geometry.attributes.normal.array) normals.push(n);
      color.setHex(ink);
      for (let i = 0; i < geometry.attributes.position.count; i++) {
        const light=shade?shade.getX(i):1;
        colors.push(color.r*light,color.g*light,color.b*light);
      }
      geometry.dispose();
    }
    return new T.BufferGeometry()
      .setAttribute('position', new T.Float32BufferAttribute(positions, 3))
      .setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
      .setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  }

    const scene = new T.Scene(), camera = new T.PerspectiveCamera(56, 1, .18, 1250);
    scene.fog = new T.FogExp2(0xc5b8a5, .00185);
    const morning = new T.Vector3(.91,.107,.39).normalize();
    const sky = new T.Mesh(new T.SphereGeometry(730, 22, 12), new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false,
      uniforms: {sunAt: {value: morning}, clouds: {value: 0}},
      vertexShader: 'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform vec3 sunAt; uniform float clouds; varying vec3 v;
        void main(){vec3 d=normalize(v);float h=max(d.y,0.);
        float late=mix(.0,.68,smoothstep(0.,.40,-sunAt.x));
        vec3 day=mix(vec3(.83,.81,.72),vec3(.90,.64,.45),late);
        vec3 c=mix(day,vec3(.30,.48,.66),pow(h,.44));
        float bank=sin(d.z*19.+sin(d.x*12.)*1.7+d.y*9.)*sin(d.x*10.-d.y*11.);
        float cloud=smoothstep(.25,.85,bank)*clouds*smoothstep(-.18,.11,d.y);
        c=mix(c,vec3(.63,.62,.61),cloud);
        float glow=max(dot(d,sunAt),0.);
        c+=vec3(.26,.12,.035)*pow(glow,22.);
        c+=vec3(.36,.22,.09)*pow(glow,690.);
        c=mix(c,vec3(1.,.962,.78),smoothstep(.999945,.999970,glow));gl_FragColor=vec4(c,1.);}`,
    }));
    scene.add(sky);
    const fill=new T.HemisphereLight(0xc5d5e3, 0x57463b, 1.46);
    scene.add(fill);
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
    const kitTints=[0xe0c2ac,0xb5c7ba,0xe4d6bc,0xe0b3a4,0xbac4d8].map(ink=>new T.Color(ink));
    const groups = formations.map(group => ({ ...group }));
    const cavalry = groups.find(group=>group.role==='knight');
    for (const group of groups) {
      const mounted = group.role === 'knight';
      group.angle=group.side==='norman'?Math.PI:0;
      const ink = group.side==='norman' ? blue : red;
      // Distant representatives keep a readable human or horse silhouette at a fraction of the detail cost.
      const distant = [
        part(distantCloth, ink, 0, mounted ? 2.10 : 1.10, 0, .218, .75, .143),
        part(ball, iron, 0, mounted ? 2.48 : 1.59, 0, .108, .168, .107),
      ];
      const shielded=group.role==='housecarl'||group.role==='fyrd';
      if (mounted) {
        distant.push(part(ball, wood, 0, 1.12, 0, .44, .45, 1.19),
          part(ball, wood, 0, 1.64, .73, .23, .49, .56));
      } else if(group.role==='infantry') {
        distant.push(part(kiteBoard,ink,-.22,1.13,.24,.75,.79,1));
      } else if(shielded) {
        distant.push(part(distantShield, ink, -.22, 1.16, .35, .354, .067, .354, Math.PI/2));
      }
      for(const side of [-1,1]){
        distant.push(part(distantLeg, leather, side*(mounted?.23:.103), .39, 0, .069, .78, .074));
        if(mounted)distant.push(part(distantLeg, wood, side*.23,.39,-.61,.076,.78,.075));
      }
      const detailed = body(group.role, mounted ? .86 : 0);
      const limbs = detailed.splice(6 + (isArmoured(group.role) ? 1 : 0), 8);
      const count = group.role === 'housecarl' ? 6 : ['knight','fyrd','infantry'].includes(group.role) ? 4 : 3;
      const equipment = detailed.splice(-count);
      const make = (pieces, capacity) => {
        const mesh = new T.InstancedMesh(combine(pieces), material, capacity);
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); mesh.count = 0;
        mesh.frustumCulled = false; scene.add(mesh); return mesh;
      };
      const stallion=mounted?horse():null;
      group.far=make(distant,group.n);group.far.castShadow=true;
      group.near=make([...(stallion?.body ?? []),...detailed,...fittings(group.role)],120);
      for (const mesh of [group.near,group.far]) mesh.castShadow=true;
      if (mounted) {
        group.fore=make(stallion.fore,120);
        group.hind=make(stallion.hind,120);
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
    const effects = makeBattleEffects(scene, ground);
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
      const centre = name === 'general' ? 32 : 19;
      target.set(0, ground(0, centre) + 2, centre);
      [azimuth, elevation, radius] = name === 'general' ? [-2.75, .54, 153] : [.5, .48, 110];
    }
    preset('general');
    function resize(next) {
      quality = next;
      renderer.shadowMap.enabled=next==='full';
      sun.castShadow=next==='full';
      if (!canvas.clientWidth) return;
      const cap = next === 'lite' ? 650 : 1100;
      renderer.setPixelRatio(Math.min(next === 'lite' ? .85 : 1.3, devicePixelRatio, cap / Math.max(canvas.clientWidth, canvas.clientHeight)));
      renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
      camera.aspect = canvas.clientWidth / canvas.clientHeight; camera.updateProjectionMatrix();
    }
    function render(offsets, time, still, stage, light, layers) {
      const altitude=T.MathUtils.degToRad(light.altitude), bearing=T.MathUtils.degToRad(light.bearing);
      morning.set(Math.cos(altitude)*Math.sin(bearing),Math.sin(altitude),-Math.cos(altitude)*Math.cos(bearing));
      sun.position.copy(morning).multiplyScalar(237).add(sun.target.position);
      sun.color.setHSL(.075+light.altitude*.0019,.8,.70+light.altitude*.004);
      sun.intensity=1.55+light.altitude*.035-light.clouds*.42;
      fill.intensity=1.15+light.altitude*.027;
      scene.fog.density=.0012+light.mist*.0015;
      sky.material.uniforms.clouds.value=light.clouds;
      const cavalryFront=cavalry.z+offsets.horse;
      const closeRole={shield:'housecarl',knight:'knight',archers:'archer'}[mode];
      if (closeRole) {
        const subject=groups.find(g=>g.role===closeRole);
        const i=closeRole==='housecarl'?20:8;
        const x=subject.x+i*subject.spread+.42*Math.sin(i*6.19);
        const z=subject.z+offsets[subject.lane]+Math.sin(x*.041)*2.8+.42*Math.cos(i*2.37);
        const side=closeRole==='housecarl'?1:-1;
        const mounted=closeRole==='knight';
        const cameraX=x+(mounted?2.6:1.40),cameraZ=z+side*(mounted?3.8:2.6);
        camera.position.set(cameraX,ground(cameraX,cameraZ)+(mounted?1.85:1.46),cameraZ);
        camera.lookAt(x-.28,ground(x,z)+(mounted?1.42:1.04),z);
      } else if (mode === 'follow') {
        const z = cavalryFront;
        camera.position.set(34, ground(34, z + 18) + 8.5, z + 18);
        camera.lookAt(15, ground(15, z - 9) + 3, z - 9);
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
          if(lite && (i + row) % 4 !== 0)continue;
          const x = group.x + (column + (row%2)*.5) * group.spread + .42 * Math.sin(i * 6.19);
          const z = group.z + row * group.rows + offsets[group.lane] + Math.sin(x * .041) * 2.8 + .42*Math.cos(i*2.37);
          const holding=group.side==='english' && stage<5;
          const step = still ? 0 : Math.sin(time * (stage === 0 ? 2 : active ? 8 : 5) + i * .61)*(holding?.14:1);
          const y = ground(x,z) + step * (stage === 0 ? .018 : group.mounted ? .11 : .055);
          const close = Math.hypot(x-camera.position.x, z-camera.position.z, y-camera.position.y)
            < (lite ? 18 : 38) && group.near.count < (lite ? 32 : 120);
          puppet.scale.setScalar(.93 + (i % 9) * .017);
          puppet.position.set(x,y,z); puppet.rotation.set(step*.032,group.angle+(stage===3&&group.mounted?Math.PI:0)+.13*Math.sin(i*4.7),0); puppet.updateMatrix();
          if (!close) {
            group.far.setMatrixAt(group.far.count++,puppet.matrix);
            continue;
          }
          const dyes=tunics[(i + row*3)%tunics.length];
          group.near.setColorAt(group.near.count,dyes);
          group.near.setMatrixAt(group.near.count++,puppet.matrix);
          const kit=group.alternate && i%7<3?group.alternate:group.kit;
          kit.setColorAt(kit.count,kitTints[(i*7+row)%kitTints.length]);
          kit.setMatrixAt(kit.count++,puppet.matrix);
          if (group.mounted) {
            const gallop=stage===0?0:step*.19;
            puppet.rotation.x=gallop;puppet.position.z=z-Math.cos(group.angle)*gallop;puppet.updateMatrix();
            group.fore.setMatrixAt(group.fore.count++,puppet.matrix);
            puppet.rotation.x=-gallop;puppet.position.z=z+Math.cos(group.angle)*gallop;puppet.updateMatrix();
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
        for (const mesh of meshes) {
          mesh.instanceMatrix.needsUpdate = true;
          if(mesh.instanceColor)mesh.instanceColor.needsUpdate = true;
        }
      }
      puppet.scale.setScalar(1);
      effects(time, offsets, cavalryFront, stage, still, lite, light.mist, layers);
      dust.visible = layers.dust && !still && quality === 'full' && [2,3,4,5].includes(stage);
      fieldMarks.count = quality === 'lite' ? 420 : 920;
      if (dust.visible) {
        for (let i = 0; i < dustPositions.length; i += 3) {
          const phase = (i * .021 + time * .16) % 1, x = 23+19*Math.sin(i*412.84)+phase*5;
          const z = cavalryFront+12+9*Math.sin(i*23.75);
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
    function dispose() {
      const geometries = new Set();
      const materials = new Set();
      const textures = new Set();
      scene.traverse((object) => {
        if (object.geometry) geometries.add(object.geometry);
        if (object.isInstancedMesh) object.dispose();
        if (object.material) {
          const list = Array.isArray(object.material) ? object.material : [object.material];
          for (const material of list) {
            materials.add(material);
            for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
          }
        }
      });
      for (const texture of textures) texture.dispose();
      for (const material of materials) material.dispose();
      for (const geometry of geometries) geometry.dispose();
      sun.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    }
    return { preset, resize, render, rotate, dispose, zoom: amount => { radius = clamp(radius + amount, 9, 285); } };
}
