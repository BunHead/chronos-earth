import * as C from 'cesium';

const R = C.Ellipsoid.WGS84.maximumRadius;
const tau = Math.PI * 2;

export function ease(x: number) {
  const u = C.Math.clamp(x, 0, 1);
  return u*u*(3-2*u);
}

export const moonRadius = .2724 * R;
export const impactAngle = 1.15;
const orbitRadius = 3.2;

// Cesium's 60° field of view spans the longer dimension. Leave room
// around the Moon at both extremes of the shorter dimension.
export function orbitCameraHeight(aspect: number) {
  const halfSpan = orbitRadius * R + moonRadius * 2;
  return halfSpan * Math.max(aspect, 1/aspect) / Math.tan(Math.PI/6) - R;
}

// Project the original grazing contact onto the +X camera's sky plane.
const launchAngle = Math.atan2(.53, 1.18 * Math.sin(impactAngle));
function lunarAngle(t: number) {
  return launchAngle - (t - 19) * .48;
}

function polar(angle: number, radius: number, x: number, out: C.Cartesian3) {
  return C.Cartesian3.fromElements(x * R, Math.cos(angle) * radius * R,
    Math.sin(angle) * radius * R, out);
}

export function moonCentre(t: number) {
  return polar(lunarAngle(t), orbitRadius, 0, new C.Cartesian3());
}

// Spread around the orbit and gather on the moving Moon. Interpolating
// angles keeps the debris outside Earth even as the Moon rounds the limb.
export function ejecta(t: number, phase: number, spread: number, out: C.Cartesian3) {
  const age = t - 19;
  const lift = ease(age / (1.1 + phase * 1.2));
  const gather = ease((age - 2.25) / 2.75);
  const arc = (phase - .5) * tau * lift * (1 - gather);
  const plume = Math.sin(Math.PI * lift);
  const radius = .92 + (orbitRadius - .92) * lift + spread * .24 * plume * (1 - gather);
  return polar(lunarAngle(t) + arc, radius, .42 * (1 - lift) + plume * .55, out);
}

// Small generated textures share one Cesium atlas for the entire introduction.
export function impactEffects(scene: C.Scene) {
  let seed = 91;
  let textureId = 0;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function texture(size: number, paint: (ctx: CanvasRenderingContext2D) => void) {
    const canvas = document.createElement('canvas');
    canvas.id = "impact-" + textureId++;
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.scale(size/2, size/2);
    ctx.translate(1, 1);
    paint(ctx);
    return canvas;
  }
  function glow(ctx: CanvasRenderingContext2D, colors: string[]) {
    const gradient = ctx.createRadialGradient(0,0,0,0,0,1);
    colors.forEach((color,i) => gradient.addColorStop((i/(colors.length-1))**2, color));
    ctx.fillStyle = gradient;
    ctx.fillRect(-1,-1,2,2);
  }
  const sky = texture(1024, ctx => {
    ctx.fillStyle = '#030915';
    ctx.fillRect(-1,-1,2,2);
    for (let i=0; i<220; i++) {
      ctx.save();
      const x = random()*2-1;
      ctx.translate(x, .22*Math.sin(x*8)+random()*.35-.18);
      ctx.scale(.04+random()*.17,.08);
      glow(ctx,['#467cb016','#296daa08','#19466400']);
      ctx.restore();
    }
    for (let i=0; i<14500; i++) {
      const size = .001+random()**6*.003;
      ctx.globalAlpha = .18+random()*.8;
      ctx.fillStyle = i%6 ? '#c2e2ff' : '#ffd9af';
      ctx.fillRect(random()*2-1,random()*2-1,size,size);
    }
  });
  const sun = texture(256, ctx => {
    glow(ctx,['white','white','#fff','#99d6ffdc','#488cff55','#387bda00']);
    for (let i=0; i<48; i++) {
      ctx.rotate(tau/48);
      ctx.fillStyle = '#e0faff50';
      ctx.beginPath();
      ctx.moveTo(.08,-.016);
      ctx.lineTo(.22+random()*.46,0);
      ctx.lineTo(.08,.016);
      ctx.fill();
    }
  });
  const fire = texture(256, ctx => glow(ctx,['white','white','#ffffae','#ffb314ed','#ff540089','#ff350000']));
  const streak = texture(128, ctx => glow(ctx,['white','#fffacf','#ffac5499','#ff852600']));
  const rocks = Array.from({length:12}, () => texture(48, ctx => {
    const edge = ctx.createLinearGradient(-.45,-.55,.36,.6);
    edge.addColorStop(0,'#def5ff');
    edge.addColorStop(.14,'#506278');
    edge.addColorStop(.28,'#171f2a');
    edge.addColorStop(1,'#020308');
    ctx.fillStyle = edge;
    for (let j=0; j<10; j++) {
      const a = tau*j/10, r = .52+.46*random();
      ctx.lineTo(r*Math.cos(a),r*Math.sin(a));
    }
    ctx.fill();
  }));
  // A fine incandescent spray underneath the individual ballistic particles.
  const spray = texture(512, ctx => {
    ctx.globalCompositeOperation = 'lighter';
    for (let i=0; i<5800; i++) {
      const u = random();
      const x = u*1.8-.94;
      const y = .29-.52*u+(random()+random()+random()-1.5)*(.08+.46*u);
      ctx.globalAlpha = (1-u)*.85;
      ctx.fillStyle = random()>u ? '#ffe373' : '#ff6912';
      const size = .004+.014*random()**4;
      ctx.fillRect(x,y,size,size);
    }
  });
  const batch: C.BillboardCollection = scene.primitives.add(new C.BillboardCollection());
  function sprite(image: HTMLCanvasElement, x: number, y: number, z: number, w: number, h=w): C.Billboard {
    // Keep packed billboard dimensions small and apply the world size via scale.
    const item = batch.add({position:new C.Cartesian3(x*R,y*R,z*R),
      width:2048,height:2048*h/w,scale:w*R/2048,sizeInMeters:true});
    item.setImage(image.id, image);
    return item;
  }
  // +X faces the impact camera. The far field stays behind the orbital plane.
  sprite(sky,-5,0,0,16);
  sprite(sun,-1,2.9,-.85,2.5);
  const flash = sprite(fire,.55,.84,.41,1.55);
  const jet = sprite(spray,.55,1.59,.65,1.66);
  const flare = sprite(streak,.56,.84,.41,4,.048);
  const fragments = Array.from({length: 48}, (_, i) => ({
    item: sprite(rocks[i % rocks.length], 0, 0, 0, .016 + .055 * random()**2),
    phase: random(), spread: random()*2 - 1,
  }));
  const position = new C.Cartesian3();
  const tint = new C.Color();
  function update(t: number, strength: number) {
    batch.show = t>=16 && t<24;
    if (!batch.show) return;
    jet.color = flash.color = flare.color = C.Color.fromAlpha(C.Color.WHITE,strength,tint);
    for (const {item, phase, spread} of fragments) {
      item.show = t > 19;
      if (!item.show) continue;
      item.position = ejecta(t, phase, spread, position);
      item.color = C.Color.fromAlpha(C.Color.WHITE, Math.min(1, (t-19)*4, 24-t), tint);
    }
  };
  return {update, destroy: () => scene.primitives.remove(batch)};
}
