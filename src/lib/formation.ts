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
  float lava = 1.-smoothstep(.03,.09+heat*.8,abs(n));
  vec3 crust = vec3(.21,.14,.12) + n*.056;
  vec3 fire = mix(vec3(.82,.13,.015),vec3(1.,.87,.32),lava);
  float impact = smoothstep(18.9,19.25,t) * (1.-smoothstep(19.25,22.,t));
  vec3 land = mix(crust,fire,heat*(.35+.65*lava));
  land = mix(land,vec3(1.,.85,.48),impact*smoothstep(.25,.96,dot(p,normalize(vec3(.408,.913,.45)))));
  float sea = smoothstep(38.,48.,t);
  float water = smoothstep(-.3,.2,sea*3.-1.4-n);
  vec3 ocean = mix(vec3(.015,.11,.26),vec3(.04,.52,.57),smoothstep(-2.,1.,n));
  ocean += smoothstep(49.,54.,t)*smoothstep(.45,1.,n)*vec3(.12,.32,.02);
  float flash = impact * smoothstep(.72,.995,dot(p,normalize(vec3(.408,.913,.45))));
  rock.emission = flash * vec3(1.,.8,.48);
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
  const tau = Math.PI * 2;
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
  const impactAngle = 1.15;
  const theia = body(() => orbit(impactAngle + (19-t)*.35, 1.18+(19-t)*.52, .53), 1900000, ember);
  const moonAngle = () => impactAngle - (t-19)*.48;
  const moon = body(() => orbit(moonAngle(), 1.53, .28), 1100000, C.Color.SILVER);
  const moonRadii = new C.ConstantProperty(new C.Cartesian3());
  moon.ellipsoid!.radii = moonRadii;
  const stills = [4, 13, 21, 27, 36, 46, 53];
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
        const gather = ease((age-2.25)/2.75);
        const lift = ease(age/(1.1+f*1.2));
        // Spread along the orbit, then close on the Moon without crossing Earth.
        const arc = (f-.5)*tau*lift*(1-gather);
        const plume = Math.sin(Math.PI*lift);
        point(grain, moonAngle()+arc, .94+.59*lift + spread*(.24*plume+.055)*(1-gather),
          .42-.14*lift + plume*(.55+.28*spread) + .045*spread*(1-gather),
          2+i%5+plume*4, i%7 ? (i%3 ? gold : ember) : whiteHot, .85*(1-gather));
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
      const heights = [32, 24, 28, 24, 22, 20, 18];
      viewer.camera?.flyTo({
        destination: C.Cartesian3.fromDegrees(10 + stage * 4, 25, heights[stage] * 1e6),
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
    scene.primitives.remove(dust);
    for (const entity of [sun, theia, moon]) viewer.entities.remove(entity);
    scene.requestRender();
  };
}
