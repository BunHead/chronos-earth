import * as C from 'cesium';
import { reducedMotion } from '../lib/motion';
import type { Stop } from './LifeTrail';

// Original silhouettes. Keep the dark keyline and light ground over any imagery.
const vehicles: Record<string, string> = {
  longship: `<path d="M23 7v33M12 11h24q-7 10 0 20H12q-7-10 0-20" fill="#bb3025"/>
    <path d="M17 12q-6 10 0 18m10-18q-6 10 0 18" stroke="#fff2cd" stroke-width="4"/>
    <path d="M8 29q-5-6-5 1 2 15 20 14 16 0 21-13Q23 42 6 33" fill="#72361c"/>
    <path d="M15 39h1m6 0h1m6 0h1" stroke="#ffd573" stroke-width="4"/> `,
  caravel: `<path d="M21 40V5l10 3-10 3M34 37V15" fill="#bb3025"/>
    <path d="M10 13h19q-5 10 0 17H9q-4-8 1-17M34 16l10 14-10 2Z" fill="white"/>
    <path stroke="#b22e20" stroke-width="3" d="M18 16v11m-5-6h10"/>
    <path d="M4 33l26 4v-3h12l-6 9H13Z" fill="#72361c"/>`,
  carrack: `<g transform="translate(2.9 2.9) scale(.88)"><path d="M23 36V4l9 3-9 3M10 33V13M37 33V13" fill="#bb3025"/>
    <path d="M14 12h18q-4 9 0 18H14q-4-9 0-18M37 14l8 14h-8ZM5 17h8q-2 5 0 10H5q-2-5 0-10" fill="white"/>
    <path stroke="#b22e20" stroke-width="3" d="M23 16v10m-5-5h10"/>
    <path d="M3 28h8v5h23v-7h11l-4 17H10Z" fill="#72361c"/></g>`,
  brig: `<g transform="translate(2.9 2.9) scale(.88)"><path d="M15 36V4M32 36V4M41 32l6-5" fill="none"/>
    <path d="M10 6h10l1 8H9ZM8 16h14l1 14H7ZM27 6h10l1 8H26ZM25 16h14l1 14H24Z" fill="white"/>
    <path d="M2 32h42l-5 11H8Z" fill="#231b16"/>
    <path stroke="#ffd573" stroke-width="3" d="M8 36h31"/></g>`,
  dhow: `<g transform="translate(2.9 2.9) scale(.88)"><path d="M20 37V8" fill="none"/>
    <path d="M6 30L36 3q7 16 2 27Z" fill="white"/>
    <path d="M5 31L37 2" fill="none" stroke="#72361c" stroke-width="3"/>
    <path d="M3 30l9 4h22l12-5-9 14H11Z" fill="#72361c"/></g>`,
  camel: `<g transform="translate(2.9 2.9) scale(.88)"><path d="M11 24v20h3l2-13h13l2 13h3V26q5 0 6-6l1-6h5V9h-8q-3 2-3 9-1 4-4 3-2-11-7-11t-6 9q-6 0-7 5l-4 9" fill="#c98a3d"/>
    <path d="M17 16h12l2 11H15Z" fill="#bb3025"/>
    <path stroke="#ffd573" d="M16 23h14"/></g>`,
  horse: `<g transform="translate(2.9 2.9) scale(.88)"><path d="M10 22L8 44h4l5-13h12l3 13h4l-2-18 4-9 6 3 2-4-7-9V3l-4 4q-6 3-8 13H15q-8-2-11 13" fill="#8a4a25"/>
    <path d="M17 19h9v9h-9Z" fill="#bb3025"/>
    <path stroke="#ffd573" d="M17 25h9"/></g>`,
};

export interface GlobeTrail { stops: Stop[]; vehicle: string }

export function drawTrail(viewer: C.Viewer, { stops, vehicle }: GlobeTrail, initial: number) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="-4 -4 56 56"
    stroke="#231b16" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
    <circle cx="24" cy="24" r="26" fill="#ffedbb"/>${vehicles[vehicle]}</svg>`;
  const marker = viewer.entities.add({
    id: 'life-trail-location',
    billboard: { image: 'data:image/svg+xml,' + encodeURIComponent(svg), width: 44, height: 44, pixelOffset: new C.Cartesian2(0, -33) },
  });
  const lines = viewer.scene.primitives.add(new C.PolylineCollection()) as C.PolylineCollection;
  const crosses = viewer.scene.primitives.add(new C.BillboardCollection()) as C.BillboardCollection;
  const cross = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 32 32"
    fill="none" stroke-linecap="round">
    <path id="x" d="M6 5Q14 15 26 26M5 25Q16 17 25 6" stroke="white" stroke-width="8"/>
    <path d="M6 5Q14 15 26 26M5 25Q16 17 25 6" stroke="#961421" stroke-width="5"/>
  </svg>`;
  const coords = stops.map(s => C.Cartographic.fromDegrees(s.lon, s.lat));
  const legs = coords.slice(1).map((end, i) => new C.EllipsoidGeodesic(coords[i], end));
  function position(at: number) {
    const i = Math.floor(at);
    const leg = legs[i];
    const u = at - i;
    const p = leg?.surfaceDistance && u ? leg.interpolateUsingFraction(u) : coords[i];
    const surface = C.Cartesian3.fromRadians(p.longitude, p.latitude, 8000);
    if (!u || !leg.surfaceDistance) return surface;
    // Bow smoothly across the great-circle plane. The ship follows the same ink.
    const normal = C.Cartesian3.cross(C.Cartesian3.fromRadians(coords[i].longitude, coords[i].latitude),
      C.Cartesian3.fromRadians(coords[i+1].longitude, coords[i+1].latitude), new C.Cartesian3());
    C.Cartesian3.normalize(normal, normal);
    C.Cartesian3.multiplyByScalar(normal, .065 * leg.surfaceDistance * Math.sin(Math.PI*u), normal);
    const bowed = C.Cartographic.fromCartesian(C.Cartesian3.add(surface, normal, surface));
    return C.Cartesian3.fromRadians(bowed.longitude, bowed.latitude, 8000);
  }
  const marks = stops.map((_, i) => crosses.add({
    position: position(i), image: 'data:image/svg+xml,' + encodeURIComponent(cross), width: 22, height: 22,
  }));
  const ink = () => C.Material.fromType('PolylineOutline', {
    color: C.Color.fromCssColorString('#961421'), outlineColor: C.Color.WHITE, outlineWidth: 2,
  });
  const dashes: { at: number; line: C.Polyline }[] = [];
  legs.forEach((leg, i) => {
    const count = Math.ceil(leg.surfaceDistance / 245000);
    for (let j = 0; j < count; j++) {
      const at = i + (j + .5) / count;
      const positions = [-.33, 0, .33].map(offset => position(at + offset/count));
      dashes.push({ at, line: lines.add({ positions, width: 5, material: ink() }) });
    }
  });

  let current = initial;
  let frame = 0;
  function paint(at: number) {
    current = at;
    marker.position = new C.ConstantPositionProperty(position(at));
    for (const dash of dashes) dash.line.show = dash.at <= at;
    marks.forEach((mark, i) => { mark.show = i <= at; });
    viewer.scene.requestRender();
  }
  paint(initial);
  return {
    move(target: number) {
      cancelAnimationFrame(frame);
      const from = current;
      if (reducedMotion() || target === from) return paint(target);
      const start = performance.now();
      const duration = Math.min(1200, 180 + Math.abs(target - from) * 180);
      function tick(now: number) {
        const t = Math.max(0, (now - start) / duration);
        if (t >= 1) return paint(target);
        paint(from + (target - from) * t);
        frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
    },
    remove() {
      cancelAnimationFrame(frame);
      if (viewer.isDestroyed()) return;
      viewer.entities.remove(marker);
      viewer.scene.primitives.remove(lines);
      viewer.scene.primitives.remove(crosses);
      viewer.scene.requestRender();
    },
  };
}
