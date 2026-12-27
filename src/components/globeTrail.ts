import * as C from 'cesium';
import { reducedMotion } from '../lib/motion';
import type { Stop } from './LifeTrail';
import { generatedPattern, type AdditionalPlace, type GeneratedStyle } from './generatedTrails';

// Original silhouettes. Keep the dark keyline and light ground over any imagery.
export const vehicles: Record<string, string> = {
  telescope: `<path d="M11 42l13-21 13 21M24 21v21" fill="none" stroke-width="4"/>
    <g transform="rotate(-25 24 19)">
      <path d="M4 16h16v6H4Z" fill="#72361c"/>
      <path d="M13 14h27v10H13Z" fill="#d9a22b"/>
      <path d="M35 12h6v14h-6ZM14 14v10" fill="#ffd573"/>
    </g><circle cx="24" cy="23" r="3" fill="#bb3025"/>`,
  'tesla-coil': `<path d="M19 14h10v24H19Z" fill="#c76432"/>
    <path d="M19 21l10-2m-10 7 10-2m-10 7 10-2m-10 7 10-2"/>
    <path d="M10 37h28v5H10Z" fill="#72361c"/>
    <rect x="11" y="7" width="26" height="9" rx="4.5" fill="#a9c5da"/>
    <path d="M12 12 4 23h6l-3 10 9-14h-6Zm24 0 8 11h-6l3 10-9-14h6Z" fill="#ffd573"/>`,
  junk: `<path d="M9 13l11-5v22H7q4-8 2-17M23 5l14 4q4 11 0 22H23Z" fill="#bb3025"/>
    <path d="M9 19h11M8 25h12m3-14h15M23 18h16M23 25h16" stroke="#ffd573"/>
    <path d="M4 32l5 3h27l8-6-4 13H11Z" fill="#72361c"/>`,
  galley: `<path d="M23 6v27M11 9h24v14q-12 6-24 0Z" fill="#7a3f8f"/>
    <path d="M14 38l-5 6m12-6-5 6m12-6-5 6m12-6-5 6"/>
    <path d="M5 21q-4 9 3 17h28l10-3-8-4H12q-6-3-7-10Z" fill="#d9a22b"/>`,
  elephant: `<path d="M7 22q2-10 15-10h7q3-5 9-3 7 3 6 13l-1 11q0 4-4 3l1-11-4-1v16h-6v-9H17v9h-6V29q-5-1-4-7Z" fill="#8d95a0"/>
    <path d="M29 13q-4 9 3 11 5-3 4-10Z" fill="#b9c0c9"/><path d="M14 12h12v7H14Z" fill="#bb3025"/>`,
  collier: `<path d="M12 34V8m12 26V4m12 30V9" />
    <path d="M7 11h10l1 7H6ZM6 20h12l1 8H5ZM19 8h10l1 8H18ZM18 18h12l1 10H17ZM32 12h8l1 7H31ZM31 21h10l1 7H30Z" fill="white"/>
    <path d="M3 31h42l-5 11H9Z" fill="#72361c"/><path d="M7 35h35" stroke="#ffd573"/>`,
  'flying-machine': `<path d="M24 14Q12 5 2 18l5 1 1 6 6-2 3 6 7-5 7 5 3-6 6 2 1-6 5-1Q36 5 24 14Z" fill="#d9a22b"/>
    <path d="M24 14 7 19m17-5-10 9m10-9 17 5m-17-5 10 9"/>
    <path d="M21 14h6l-1 21-2 6-2-6Z" fill="#72361c"/>`,
  lantern: `<path d="M15 13q0-9 9-9t9 9" fill="none"/><path d="M14 18l5-6h10l5 6Z" fill="#72361c"/>
    <path d="M15 18h18v19H15Z" fill="#ffd573"/><path d="M24 22q-7 8 0 12 7-4 0-12Z" fill="#bb3025"/>
    <path d="M12 37h24v5H12Z" fill="#72361c"/>`,
  'x-ray-car': `<path d="M5 14h24v21H5ZM29 20h9l6 8v7H29Z" fill="#8d95a0"/><path d="M32 23h5l3 5h-8Z" fill="white"/>
    <path d="M17 18v11m-6-6h12" stroke="#b22e20" stroke-width="4"/>
    <circle cx="13" cy="37" r="5" fill="#231b16"/><circle cx="36" cy="37" r="5" fill="#231b16"/>`,
  monoplane: `<path d="M21 17 3 21v6l18 1 1 10-6 3v3h16v-3l-6-3 1-10 18-1v-6l-18-4q0-10-3-12-3 2-3 12Z" fill="#bb3025"/>
    <path d="M16 5h16" /><path d="M21 17h6v5h-6Z" fill="white"/>`,
  longship: `<path d="M23 7v33M12 11h24q-7 10 0 20H12q-7-10 0-20" fill="#bb3025"/>
    <path d="M17 12q-6 10 0 18m10-18q-6 10 0 18" stroke="#fff2cd" stroke-width="4"/>
    <path d="M8 29q-5-6-5 1 2 15 20 14 16 0 21-13Q23 42 6 33" fill="#72361c"/>
    <path d="M15 39h1m6 0h1m6 0h1" stroke="#ffd573" stroke-width="4"/> `,
  dogsled: `<path d="M5 9v24h22M5 17l20 9M12 20v13M19 23v10" fill="none" stroke="#72361c" stroke-width="4"/>
    <path d="M2 38h27q5 0 5-6" fill="none" stroke-width="3"/>
    <path d="M28 27l5-3" fill="none"/>
    <path d="M32 31l1-9h8l1-5 3 3 2 3-4 3-1 9h-3v-5h-3v5Z" fill="white"/>`,
  steamship: `<path d="M15 13h6v11h-6ZM26 13h6v11h-6Z" fill="#bb3025"/>
    <path d="M18 9q3-5 8-3m3 3q3-5 8-3" fill="none"/>
    <path d="M10 23h27v8H10Z" fill="white"/>
    <path d="M3 30h42l-6 11H9Z" fill="#72361c"/>`,
  carriage: `<path d="M9 12q15-7 30 0l-3 18H12Z" fill="#bb3025"/>
    <path d="M18 15h12v8H18Z" fill="white"/>
    <path d="M36 27h9" fill="none" stroke-width="3"/>
    <circle cx="14" cy="35" r="7" fill="#ffd573"/><circle cx="34" cy="35" r="7" fill="#ffd573"/>
    <path d="M14 28v14m-7-7h14m13-7v14m-7-7h14" fill="none"/>`,
  canoe: `<path d="M2 23q6 5 22 5t22-5q-2 16-22 16T2 23Z" fill="#c98b45"/>
    <path d="M8 32q16 4 32 0" fill="none" stroke="#bb3025" stroke-width="3"/>
    <path d="M32 7L17 33" fill="none" stroke-width="4"/>
    <path d="M36 3q1 8-4 11l-4-3q1-6 8-8Z" fill="#bb3025"/>`,
  rocket: `<path d="M17 29l-8 9 9-1m13-8l8 9-9-1" fill="#bb3025"/>
    <path d="M20 37l4 8 4-8Z" fill="#ffd573"/>
    <path d="M17 37V17Q18 7 24 3q6 4 7 14v20Z" fill="white"/>
    <circle cx="24" cy="18" r="4" fill="#72361c"/>`,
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
  'spirit-of-st-louis': `<path d="M20 19h8l-1 19-3 5-3-5Z" fill="#c3ccd4"/>
    <path d="M1 15h46v8H1Z" fill="#c3ccd4"/><path d="M15 37h18v5H15Z" fill="#c3ccd4"/>
    <path d="M20 8h8v11h-8Z" fill="#d9a22b"/><path d="M14 6h20" stroke-width="3"/>`,
  'lunar-module': `<path d="M14 7h20l5 7-3 10H12L9 14Z" fill="#c3ccd4"/>
    <path d="M14 14l6-3v6Zm20 0-6-3v6Z" fill="#231b16"/><path d="M10 24h28v9H10Z" fill="#d9a22b"/>
    <path d="M12 32 8 41m28-9 4 9M5 41h7m24 0h7" fill="none" stroke-width="3"/><path d="M20 33h8l3 6H17Z" fill="#72361c"/>`,
  sledge: `<path d="M4 34h34q7 0 7-8M9 34v-6m12 6v-6m12 6v-6" fill="none" stroke="#72361c" stroke-width="4"/>
    <path d="M6 18h13v10H6Z" fill="#c98b45"/><path d="M19 14h16v14H19Z" fill="#8d95a0"/>
    <path d="M25 14V3" fill="none"/><path d="M25 3h13l-3 4 3 4H25Z" fill="#bb3025"/>`,
  gripsack: `<path d="M16 16q0-10 8-10t8 10" fill="none" stroke-width="4"/>
    <path d="M10 16h28l6 25H4Z" fill="#72361c"/><path d="M10 16h28l1 6H9Z" fill="#bb3025"/>
    <path d="M20 19h8v7h-8Z" fill="#ffd573"/>`,
  banner: `<path d="M11 45V3" fill="none" stroke-width="4"/>
    <path d="M12 6h32l-9 9 9 9H12Z" fill="white"/>
    <path d="M23 9q-4 5 0 11 4-6 0-11M17 13q0 5 6 5 6 0 6-5M19 20h8" fill="#d9a22b"/>`,
  'eagle-standard': `<path d="M24 45V22" fill="none" stroke="#72361c" stroke-width="4"/>
    <path d="M24 9Q13 1 4 7q2 11 16 13l4 4 4-4Q42 18 44 7 35 1 24 9Z" fill="#d9a22b"/>
    <path d="M21 9q0-6 6-5l3 3-4 2" fill="#d9a22b"/><path d="M14 26h20v10H14Z" fill="#bb3025"/>`,
  bicorne: `<path d="M2 34Q6 10 24 8q18 2 22 26-10-7-22-7T2 34Z" fill="#2c3a57"/>
    <path d="M4 32q8-8 20-8t20 8" fill="none" stroke="#d9a22b" stroke-width="3"/>
    <circle cx="32" cy="17" r="5" fill="#bb3025"/><circle cx="32" cy="17" r="2" fill="white"/>`,
  'montgomery-bus': `<path d="M3 11h38q4 0 4 5v21H3Z" fill="#d9a22b"/>
    <path d="M7 16h7v8H7Zm10 0h7v8h-7Zm10 0h7v8h-7Zm10 0h6v8h-6Z" fill="white"/>
    <path d="M4 29h40" stroke="#bb3025" stroke-width="3"/>
    <circle cx="13" cy="37" r="5" fill="#8d95a0"/><circle cx="35" cy="37" r="5" fill="#8d95a0"/>`,
  'turkish-lamp': `<path d="M17 11q0-7 7-7t7 7" fill="none"/><path d="M15 11h18v5H15Z" fill="#72361c"/>
    <path d="M15 16h18l3 19H12Z" fill="#ffd573"/><path d="M14 22h20M13 29h22" fill="none"/>
    <path d="M24 19q-5 7 0 12 5-5 0-12Z" fill="#bb3025"/><path d="M11 35h26v7H11Z" fill="#72361c"/>`,
  playhouse: `<path d="M5 20l19-9 19 9v22H5Z" fill="white"/><path d="M3 21 24 10l21 11v4L24 15 3 25Z" fill="#c98b45"/>
    <path d="M13 21v21m22-21v21M5 31h38" stroke="#72361c" stroke-width="3"/>
    <path d="M19 42V32h10v10Z" fill="#72361c"/><path d="M24 11V2" fill="none"/><path d="M24 2h11l-3 3 3 3H24Z" fill="#bb3025"/>`,
  'sailing-dinghy': `<path d="M23 34V3" fill="none" stroke-width="3"/><path d="M26 5q14 11 15 25H26Z" fill="white"/>
    <path d="M20 9v21H7Q9 18 20 9Z" fill="#bb3025"/><path d="M3 33h42q-4 10-12 10H13Q6 42 3 33Z" fill="#72361c"/>
    <path d="M9 38h30" stroke="#ffd573"/>`,
  'ox-cart': `<path d="M3 13q10-7 20 0v4H3Z" fill="#bb3025"/><path d="M5 17v11m16-11v11" fill="none" stroke-width="3"/>
    <path d="M2 26h22l5-3" fill="none" stroke="#72361c" stroke-width="4"/>
    <path d="M27 22h11l3-5q6 0 6 6l-4 4-1 13h-4v-8h-6v8h-4V27Z" fill="#8a4a25"/><path d="M40 17q-3-3-1-6m5 6q3-2 2-6" fill="none"/>
    <circle cx="13" cy="33" r="9" fill="#ffd573"/><path d="M13 24v18m-9-9h18" fill="none"/>`,
  apple: `<path d="M24 15Q14 8 8 17 3 27 12 38q6 7 12 3 6 4 12-3 9-11 4-21-6-9-16-2Z" fill="#bb3025"/>
    <path d="M24 15q-1-6 2-11" fill="none" stroke="#72361c" stroke-width="4"/><path d="M27 9q5-8 13-5-3 8-13 5Z" fill="#4c7a34"/>
    <path d="M13 21q-3 5 0 10" fill="none" stroke="white" stroke-width="3"/>`,
  quill: `<g transform="translate(4 2.5) scale(.84)"><path d="M17 34Q15 14 43 3q3 20-14 25l-9 4Z" fill="white"/><path d="M38 9Q22 18 14 41" fill="none" stroke="#72361c" stroke-width="3"/>
    <path d="M4 31h15v-4H8v4M4 31q-3 6-1 13h19q2-7-2-13Z" fill="#2c3a57"/><path d="M6 37h13" stroke="#ffd573" stroke-width="3"/></g>`,
};

export interface GlobeTrail { stops: Stop[]; vehicle: string; generatedStyle?: GeneratedStyle; additionalPlaces?: AdditionalPlace[] }

export function drawTrail(viewer: C.Viewer, { stops, vehicle, generatedStyle, additionalPlaces = [] }: GlobeTrail, initial: number) {
  const pattern = generatedStyle ? generatedPattern(generatedStyle) : undefined;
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
  const generatedCross = (uncertain: boolean) => {
    const shape = uncertain ? 'M16 4L28 27L4 27Z' : pattern!.shape;
    return '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round">'
      + '<path d="' + shape + '" stroke="#101820" stroke-width="8"/>'
      + '<path d="' + shape + '" stroke="' + generatedStyle!.color + '" stroke-width="5"/></svg>';
  };
  const marks = stops.map((stop, i) => crosses.add({
    position: position(i), image: 'data:image/svg+xml,' + encodeURIComponent(generatedStyle ? generatedCross(stop.evidence === 'Theory') : cross), width: 22, height: 22,
  }));
  if (generatedStyle) {
    for (const place of additionalPlaces) {
      crosses.add({
        position: C.Cartesian3.fromDegrees(place.lon, place.lat, 8000),
        image: 'data:image/svg+xml,' + encodeURIComponent(generatedCross(true)),
        width: 18, height: 18,
      });
    }
  }
  const ink = () => C.Material.fromType('PolylineOutline', {
    color: C.Color.fromCssColorString(generatedStyle?.color ?? '#961421'),
    outlineColor: generatedStyle ? C.Color.fromCssColorString('#101820') : C.Color.WHITE, outlineWidth: 2,
  });
  const dashes: { at: number; line: C.Polyline }[] = [];
  legs.forEach((leg, i) => {
    const count = Math.ceil(leg.surfaceDistance / 245000);
    for (let j = 0; j < count; j++) {
      if (pattern) {
        const uncertain = stops[i + 1].evidence === 'Theory' || stops[i].evidence === 'Theory';
        const segments = uncertain ? [[-.3, -.22], [.0, .08], [.22, .3]] : pattern.segments;
        for (const [start, end] of segments) {
          const at = i + (j + .5 + (start + end) / 2) / count;
          const positions = [start, (start + end) / 2, end].map(offset => position(i + (j + .5 + offset) / count));
          dashes.push({ at, line: lines.add({ positions, width: 5, material: ink() }) });
        }
        continue;
      }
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
