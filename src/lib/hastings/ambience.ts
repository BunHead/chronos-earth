import * as Cesium from 'cesium';

function campfire(glow: HTMLCanvasElement) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(glow, 0, 0, 64, 64);
  ctx.strokeStyle = '#482719';
  ctx.lineWidth = 7;
  ctx.stroke(new Path2D('M12 49 L52 59 M12 59 L52 49'));
  ctx.fillStyle = '#ed6724';
  ctx.fill(new Path2D('M23 52 Q10 44 22 25 L26 33 Q35 21 31 9 Q58 43 41 52 Z'));
  ctx.fillStyle = '#fff1a3';
  ctx.fill(new Path2D('M26 51 Q21 45 34 29 Q33 36 40 42 L37 51 Z'));
  return canvas;
}
function standard(colour: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 48;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#462817';
  ctx.fillRect(0, 0, 4, 64);
  ctx.fillStyle = colour;
  ctx.strokeStyle = '#ffdf98';
  ctx.lineWidth = 2;
  const cloth = new Path2D('M3 4 Q14 0 26 5 T46 4 L35 15 L46 25 Q36 29 24 24 T3 24 Z');
  ctx.fill(cloth);
  ctx.stroke(cloth);
  ctx.fillStyle = '#ffdf98';
  ctx.fillRect(12, 5, 4, 16);
  ctx.fillRect(7, 11, 14, 4);
  return canvas;
}

// Reuse the troop positions and existing glow textures. Two flags
// and a fixed number of smoke billboards, independent of troop density.
export function addAmbience(viewer: Cesium.Viewer, still: () => boolean,
  position: (x: number, y: number) => Cesium.Cartesian3,
  sprite: (kind: 'fire' | 'smoke') => HTMLCanvasElement) {
  const entities: Cesium.Entity[] = [];
  const updates: ((time: number) => void)[] = [];
  function add(anchor: Cesium.PositionProperty | Cesium.Cartesian3, image: HTMLCanvasElement,
    width: number, height: number) {
    const entity = viewer.entities.add({ position: anchor, billboard: {
      image, width, height, verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
      disableDepthTestDistance: Infinity,
    } });
    entities.push(entity);
    return entity.billboard!;
  }

  for (const [id, colour] of [['english-housecarl', '#a03926'], ['norman-infantry', '#345993']]) {
    const anchor = viewer.entities.getById('gb-unit-' + id)?.position;
    if (!anchor) continue;
    const flag = add(anchor, standard(colour), 16, 26);
    flag.horizontalOrigin = new Cesium.ConstantProperty(Cesium.HorizontalOrigin.LEFT);
    const width = new Cesium.ConstantProperty(16);
    flag.width = width;
    const shift = updates.length * 2;
    updates.push(t => width.setValue(16 + 2 * Math.sin(4 * t + shift) + Math.sin(7 * t)));
  }

  // Illustrative fires just beyond the ranks, in battle grid coordinates.
  const image = campfire(sprite("fire"));
  for (const [x, y] of [[40, 32], [59, 47], [44, 49]]) {
    const anchor = position(x, y);
    const flame = add(anchor, image, 13, 16);
    const height = new Cesium.ConstantProperty(16);
    flame.height = height;
    updates.push(t => height.setValue(16 + 2 * Math.sin(6 * t + x) + Math.sin(10 * t + y)));
    for (let i = 0; i < 4; i++) {
      const puff = add(anchor, sprite('smoke'), 20, 20);
      const offset = new Cesium.ConstantProperty();
      const tint = new Cesium.ConstantProperty();
      puff.pixelOffset = offset;
      puff.color = tint;
      const point = new Cesium.Cartesian2();
      const colour = new Cesium.Color();
      updates.push(t => {
        const age = (t / 5 + i / 4 + x / 17) % 1;
        point.x = age * (12 + 3 * Math.sin(t + y));
        point.y = -4 - 25 * age;
        colour.alpha = .48 * Math.sin(Math.PI * age);
        offset.setValue(point);
        tint.setValue(colour);
      });
    }
  }

  let time = 0;
  let paused = false;
  const draw = () => {
    for (const update of updates) update(time);
    viewer.scene.requestRender();
  };
  draw();
  const timer = window.setInterval(() => {
    if (paused || document.hidden || still()) return;
    time += .1;
    draw();
  }, 100);
  return {
    pause(value: boolean) { paused = value; },
    destroy() {
      window.clearInterval(timer);
      for (const entity of entities) viewer.entities.remove(entity);
    },
  };
}
