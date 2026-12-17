import * as C from 'cesium';
import { duration, stageAt } from './deepTime';

// Sample in Earth-fixed coordinates so the crust follows the globe across
// tile seams, zoom levels and camera rotations.
const source = `
czm_material czm_getMaterial(czm_materialInput m) {
  czm_material rock = czm_getDefaultMaterial(m);
  vec3 p = normalize((czm_inverseView * vec4(-m.positionToEyeEC,1.)).xyz);
  float t = seconds;
  vec3 q = p * 8.;
  float n = 0.;
  for(int i=0; i<5; i++) {
    n += dot(sin(q + t*.13), cos(q.zxy)) / exp2(float(i));
    q = q.yzx*2.07 + sin(q);
  }
  float growth = smoothstep(3.,16.,t);
  if (t < 3. || (t < 16. &&
      dot(p,normalize(czm_viewerPositionWC)) < 1. - growth*1.2 + n*.025)) discard;
  float heat = smoothstep(12.,21.,t) - smoothstep(27.,41.,t);
  float lava = 1.-smoothstep(.03,.09+heat*.8,abs(n));
  vec3 crust = vec3(.21,.14,.12) + n*.056;
  vec3 fire = mix(vec3(.82,.13,.015),vec3(1.,.87,.32),lava);
  float impact = smoothstep(18.,20.,t) * (1.-smoothstep(20.,24.,t));
  vec3 land = mix(crust,fire,heat*(.35+.65*lava));
  land = mix(land,vec3(1.,.85,.48),impact*smoothstep(.25,.96,dot(p,normalize(vec3(.8,.6,.28)))));
  float sea = smoothstep(38.,48.,t);
  float water = smoothstep(-.3,.2,sea*3.-1.4-n);
  vec3 ocean = mix(vec3(.015,.11,.26),vec3(.04,.52,.57),smoothstep(-2.,1.,n));
  ocean += smoothstep(49.,54.,t)*smoothstep(.45,1.,n)*vec3(.12,.32,.02);
  rock.diffuse = mix(land,ocean,water*sea);
  // Let the underlying Cambrian geography emerge along the cooling crust.
  rock.alpha = 1.-smoothstep(54.,58.,t-clamp(n+1.,0.,2.));
  return rock;
}`;

export function formEarth(viewer: C.Viewer, start: number, paused: () => boolean,
  change: (index: number) => void, finish: () => void) {
  const { scene } = viewer;
  const previous = scene.globe.material;
  const material = new C.Material({ fabric: { type: 'ChronosFormation', uniforms: { seconds: start }, source } });
  scene.globe.material = material;
  const dust = scene.primitives.add(new C.PointPrimitiveCollection()) as C.PointPrimitiveCollection;
  const gold = C.Color.fromCssColorString('#ffc36d');
  const grains = Array.from({ length: 180 }, (_, i) =>
    dust.add({ pixelSize: 2 + i % 4, color: i % 3 ? gold : C.Color.CORAL }));
  // Orbital plane tilted towards the default view. Distances in Earth radii.
  const orbit = (angle: number, radius: number, z = 0) =>
    C.Cartesian3.multiplyByScalar(new C.Cartesian3(Math.cos(angle), Math.sin(angle), z),
      6378137 * radius, new C.Cartesian3());
  let t = start;
  const body = (position: () => C.Cartesian3, radius: number, color: C.Color) =>
    viewer.entities.add({
      position: new C.CallbackPositionProperty(position, false),
      ellipsoid: { radii: new C.Cartesian3(radius, radius, radius), material: color,
        stackPartitions: 24, slicePartitions: 32 },
    });
  const sun = body(() => orbit(-1.24, .25 + t*.21, .2), 2200000, gold);
  const theia = body(() => orbit(1.55 - (t-16)*.22, 2.9-(t-16)*.43, .28), 1900000, C.Color.ORANGERED);
  const moon = body(() => orbit(.65+(t-20)*.32, Math.min(1.53,.7+(t-20)*.14), .18), 1100000, C.Color.SILVER);
  function draw() {
    material.uniforms.seconds = t;
    sun.show = t < 16;
    theia.show = t >= 16 && t < 21;
    moon.show = t >= 21 && t < 55;
    grains.forEach((grain, i) => {
      const f = (i * .618034) % 1;
      const rain = t >= 32;
      grain.show = t < 16 || (t >= 20 && t < 27) || (rain && t < 40 && i < 48);
      if (!grain.show) return;
      const r = rain ? 2.6 - 1.8*((t*.45+f)%1)
        : t < 16 ? (.4+2.5*f)*(1-t/21) : .8+(t-20)*(.06+f*.17);
      grain.position = orbit(i*2.4 + t*(rain ? .04 : .35+f*.2), r,
        Math.sin(i*17)*(rain ? .7 : .08));
    });
    change(stageAt(t));
    scene.requestRender();
  }
  draw();
  let last = performance.now();
  let frame = 0;
  function tick(now: number) {
    if (viewer.isDestroyed()) return;
    if (paused() || document.hidden) last = now;
    else if (now-last >= 40) {
      // A stalled renderer or a suspended tab must not skip whole stages.
      t += Math.min(2, (now-last)/1000);
      last = now;
      if (t >= duration) { finish(); return; }
      draw();
    }
    frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(frame);
    if (viewer.isDestroyed()) return;
    scene.globe.material = previous;
    scene.primitives.remove(dust);
    for (const entity of [sun, theia, moon]) viewer.entities.remove(entity);
    scene.requestRender();
  };
}
