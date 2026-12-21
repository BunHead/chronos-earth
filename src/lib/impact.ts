import * as C from 'cesium';

const R = 6378137;
const tau = Math.PI * 2;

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
  const mist = texture(64, ctx => glow(ctx,['#fff','#ffffffcc','#ffffff00']));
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
  const flash = sprite(fire,1.04,.67,.52,1.55);
  const jet = sprite(spray,.98,1.42,.76,1.66);
  const flare = sprite(streak,1.05,.67,.52,4,.048);
  const ring = Array.from({length:1200}, (_,i) => {
    const dust = i%3 === 0;
    const radius = 1.42+(i%5 === 0 ? .48 : 0)+random()*.42;
    const size = dust ? .21 : .012+.15*random()**5;
    const item = sprite(dust ? mist : rocks[i%rocks.length],0,0,0,size);
    return {item,dust,radius,angle:random()*tau,height:(random()-.5)*(dust ? .09 : .32)};
  });
  const position = new C.Cartesian3();
  const tint = new C.Color();
  function update(t: number, strength: number) {
    batch.show = t>=16 && t<24;
    if (!batch.show) return;
    jet.color = flash.color = flare.color = C.Color.fromAlpha(C.Color.WHITE,strength,tint);
    const opacity = Math.min(1,(24-t)*.7,(t-16)*1.5);
    for (const {item,dust,radius,angle,height} of ring) {
      const a = angle+(t-19)*.58/radius**1.5;
      const x = radius*Math.cos(a), y = radius*Math.sin(a);
      item.position = C.Cartesian3.fromElements(.93*x*R,(.94*y+.11*x)*R,
        (.34*y-.31*x+height)*R,position);
      const light = Math.max(0,1-Math.abs(x-.45)*.85);
      const blue = dust ? .62+.38*light : .38+.62*light;
      tint.red = .77*blue;
      tint.green = .9*blue;
      tint.blue = blue;
      tint.alpha = opacity*(dust ? .04+.43*light**3 : 1);
      item.color = tint;
    }
  };
  return {update, destroy: () => scene.primitives.remove(batch)};
}
