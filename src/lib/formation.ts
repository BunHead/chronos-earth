import { impactEffects } from './impact';
import { globeEase, reducedMotion } from './motion';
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
  float growth = smoothstep(6.,16.,t);
  if (t < 16. &&
      dot(p,normalize(czm_viewerPositionWC)) < 1. - growth*1.2 + n*.025) discard;
  float heat = smoothstep(12.,21.,t) - smoothstep(27.,41.,t);
  float grit = sin(q.x*2.7)*cos(q.z*3.2)+sin(q.y*5.);
  float vein = abs(n+.09*grit);
  float lava = exp(-vein*21.) + .25*exp(-vein*3.);
  vec3 crust = vec3(.09,.055,.05) + .022*n + .028*grit;
  float impact = smoothstep(18.85,19.25,t) * (1.-smoothstep(19.6,22.,t));
  float d = distance(p,normalize(vec3(.54,.67,.52)));
  float rim = pow(1.-abs(dot(p,normalize(czm_viewerPositionWC-p*6378137.))),4.);
  vec3 land = crust + heat*(vec3(1.5,.37,.025)*lava + vec3(1.8,.46,.05)*rim);
  land += impact * (vec3(1.7,.4,.04)*exp(-d*d*3.) + vec3(2.,1.6,.65)*exp(-d*d*14.));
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
  change: (index: number) => void, finish: () => void, polarCaps: C.Primitive[] = [],
  progress?: (seconds: number) => void,
  seek?: { current: ((seconds: number) => void) | null }) {
  const { scene } = viewer;
  const previous = scene.globe.material;
  const material = new C.Material({ fabric: { type: 'ChronosFormation', uniforms: { seconds: start }, source } });
  scene.globe.material = material;
  const dust = scene.primitives.add(new C.PointPrimitiveCollection()) as C.PointPrimitiveCollection;
  const { globe, skyAtmosphere } = scene;
  const effects = impactEffects(scene);
  const capVisibility = polarCaps.map(cap => cap.show);
  polarCaps.forEach(cap => { cap.show = false; });
  const globeVisible = globe.show;
  const groundVisible = globe.showGroundAtmosphere;
  const skyVisible = skyAtmosphere?.show;
  function showEarth(visible: boolean) {
    globe.show = visible && globeVisible;
    globe.showGroundAtmosphere = visible && groundVisible;
    if (skyAtmosphere) skyAtmosphere.show = visible && !!skyVisible;
  }

  // Reuse one batch across the disc, 48 sixteen-point trails and the ejecta.
  const grains = Array.from({ length: 768 }, () => dust.add());
  const gold = C.Color.fromCssColorString('#ffc36d');
  const ember = C.Color.fromCssColorString('#ff5316');
  const whiteHot = C.Color.fromCssColorString('#fff8cc');
  const scratch = new C.Cartesian3();
  const tint = new C.Color();
  function ease(x: number) {
    const u = C.Math.clamp(x, 0, 1);
    return u*u*(3-2*u);
  }
  // Cylindrical coordinates in Earth radii.
  function orbit(angle: number, r: number, z = 0, out = new C.Cartesian3()) {
    return C.Cartesian3.fromElements(Math.cos(angle)*r*6378137, Math.sin(angle)*r*6378137, z*6378137, out);
  }
  let t = start;
  const body = (position: () => C.Cartesian3, radius: number, color: C.Color) =>
    viewer.entities.add({
      position: new C.CallbackPositionProperty(position, false),
      ellipsoid: { radii: new C.Cartesian3(radius, radius, radius), material: color,
        stackPartitions: 24, slicePartitions: 32 },
    });
  const sun = body(() => C.Cartesian3.ZERO, 2200000, gold);
  // Theia grazes the upper limb at 19s. Match the shader hotspot above.
  const impactAngle = .89;
  const theia = body(() => orbit(impactAngle + (19-t)*.35, 1.12+(19-t)*.43, .69), 1900000, gold);
  const moonAngle = () => impactAngle - (t-19)*.48;
  const moon = body(() => orbit(moonAngle(), 1.53, .28), 1100000, C.Color.SILVER);
  const moonRadii = new C.ConstantProperty(new C.Cartesian3());
  moon.ellipsoid!.radii = moonRadii;
  const stills = [4, 13, 19.35, 27, 36, 46, 53];
  let elapsed = start;
  let lastStage = -1;
  function point(grain: C.PointPrimitive, a: number, r: number, z: number, size: number, color: C.Color, alpha: number) {
    grain.show = true;
    grain.position = orbit(a, r, z, scratch);
    grain.pixelSize = size;
    grain.color = C.Color.fromAlpha(color, alpha, tint);
  }
  let arrival: Animation | undefined;
  function draw() {
    const stage = stageAt(elapsed);
    const quiet = reducedMotion();
    if (quiet && stage === lastStage && t === stills[stage]) return;
    t = quiet ? stills[stage] : elapsed;
    showEarth(stage !== 0);
    material.uniforms.seconds = t;
    effects.update(t, ease((t-18.85)/.4)*(1-ease((t-19.6)/2.4)));
    sun.show = stage === 0;
    theia.show = t >= 16 && t < 20;
    moon.show = t > 22 && t < 55;
    if (moon.show) {
      const radius = 1100000 * ease((t-22)/2);
      moonRadii.setValue(C.Cartesian3.fromElements(radius, radius, radius, scratch));
    }
    function drawGrain(grain: C.PointPrimitive, i: number) {
      const f = (i * .618034) % 1;
      const spread = Math.sin(i*17);
      if (stage === 0) {
        const r = .4 + 2.5*f;
        point(grain, i*1.37 + t*.75/r, r, spread*.07, 2+i%4, i%3 ? gold : ember, .8);
      } else if (stage === 1 || (stage === 4 && i < 96)) {
        const stream = Math.floor(i/16);
        const tail = i%16;
        const phase = (t*(.39 + stream%5*.05) + stream*.618034)%1;
        // Two translucent points surround each incandescent head.
        const u = Math.max(0, phase - Math.max(0, tail-2)*.01);
        const z = Math.sin(stream*13)*.72;
        const radius = Math.sqrt(1-z*z) + 1.9*(1-u*u);
        const flare = ease((phase-.85)/.15);
        const angle = stream*2.4 + u*.53;
        if (tail === 1 || tail === 2) {
          point(grain, angle, radius, z, (tail === 1 ? 18 : 30)*(1+flare), ember, .14*ease(u*5));
          return;
        }
        point(grain, angle, radius, z, tail ? 9-tail*.5 : 8+flare*10,
          tail === 0 ? whiteHot : tail < 5 ? gold : ember, (1-tail/16)*ease(u*5));
      } else if (t >= 19 && t < 24) {
        const age = t-19;
        const gather = ease((age-1)/3.5);
        const reach = (1-Math.exp(-age*4))*f*f;
        const scatter = Math.sin(i*i*31.7)*(.045+.32*reach);
        const angle = .89 + reach*.42 + spread*.18;
        point(grain, angle+(moonAngle()-angle)*gather,
          1.02+reach*1.32+(.51-reach*1.32)*gather,
          .28+(.29+.37*reach+scatter)*(1-gather),
          (i%8 ? 1+i%3 : 8+f*12)*(1-.7*gather),
          f<.45 ? whiteHot : i%3 ? ember : gold,
          (i%8 ? .95 : .1)*(1-ease((age-4))));
      } else {
        grain.show = false;
      }
    }
    grains.forEach(drawGrain);
    if (stage !== lastStage) {
      change(stage);
      arrival?.cancel();
      if (!quiet) {
        arrival = viewer.canvas?.animate([{ opacity: .65 }, { opacity: 1 }],
          { duration: 480, easing: 'ease-out' });
      }
      // Frame the wide disc and lunar debris, then move closer as Earth cools.
      const aspect = viewer.canvas.clientWidth / viewer.canvas.clientHeight || 1;
      const heights = [32, 24, Math.max(30, 29/aspect), 24, 22, 20, 18];
      viewer.camera?.flyTo({
        destination: C.Cartesian3.fromDegrees(
          stage === 2 ? 0 : 10 + stage * 4, stage === 2 ? 0 : 25, heights[stage] * 1e6),
        duration: quiet ? 0 : 1.2,
        easingFunction: globeEase,
      });
    }
    lastStage = stage;
    scene.requestRender();
  }
  draw();
  let last = performance.now();
  // Keep the material, particles and camera alive throughout a drag.
  if (seek) seek.current = seconds => {
    elapsed = seconds;
    last = performance.now();
    draw();
  };
  let frame = 0;
  function tick(now: number) {
    if (viewer.isDestroyed()) return;
    if (paused() || document.hidden) last = now;
    else if (now-last >= 40) {
      // A stalled renderer or a suspended tab must not skip whole stages.
      elapsed += Math.min(2, (now-last)/1000);
      last = now;
      if (elapsed >= duration) { finish(); return; }
      progress?.(elapsed);
      draw();
    }
    frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);
  return () => {
    if (seek) seek.current = null;
    cancelAnimationFrame(frame);
    arrival?.cancel();
    if (viewer.isDestroyed()) return;
    viewer.camera?.cancelFlight();
    polarCaps.forEach((cap, i) => { cap.show = capVisibility[i]; });
    showEarth(true);
    scene.globe.material = previous;
    effects.destroy();
    scene.primitives.remove(dust);
    for (const entity of [sun, theia, moon]) viewer.entities.remove(entity);
    scene.requestRender();
  };
}
