/**
 * globeBattles.ts — battles fought on the living Earth.
 *
 * Stages a battle's choreography (curated battle-views, or synthesized for
 * any other battle) directly ON the Cesium globe at the real battlefield:
 * army units as ground-clamped icon billboards in each side's colour, phase
 * movements animated smoothly, attack arrows as ground-hugging arrow
 * polylines — and the field breathes: marching units kick up dust (ships
 * cut white wakes), and every clash point burns with flickering fire and
 * smoke. Billboard sprites only — the one primitive this Cesium build
 * renders reliably (see disasterFx.ts).
 *
 * GRID → GROUND: the choreography grid is x 0..100 (west→east) by
 * y 0..70 (top→bottom, i.e. north→south — matching the 2D battle view
 * where y grows downward). The grid spans FIELD_M metres of real ground
 * centred on the battle's coordinates.
 */
import * as Cesium from 'cesium';
import { readableLabel } from './labelStyle';
import type { BattleUnit, BattleView } from './types';
import { getViewer } from './globeModels';
import { clampDensity, headgearForYear, keepFraction, unitFigures } from './battleMath';
import type { Helmet } from './types';
import type { BattleTerrainGrid } from './battleScene';
import { addAmbience } from './hastings/ambience';
import { fieldHeight, type FieldPosition } from './battleField';

/** Real ground the 100-wide choreography grid spans (metres). */
const FIELD_M = 3000;
/** How long a phase movement takes on screen (ms). */
const ANIM_MS = 1600;

/**
 * How crowded the formations are, from the viewer's setting. A unit is drawn
 * as a BLOCK of little figures rather than one marker, so this is the dial
 * between "readable on a machine with no graphics card" and a crowded field.
 * Read when a battle is staged; changing it restages.
 */
let figureDensity = 1;

export function setBattleFigureDensity(d: number): void {
  figureDensity = clampDensity(d);
}

/** Effects shrink as you pull back so the terrain always stays readable
 * (the Captain's D-Day was disappearing under its own smoke). */
function fxScaleByDistance(): Cesium.NearFarScalar {
  return new Cesium.NearFarScalar(1_500, 1, 18_000, 0.3);
}
function fxFadeByDistance(): Cesium.NearFarScalar {
  return new Cesium.NearFarScalar(9_000, 1, 30_000, 0);
}

/* ---- sprite artwork (tiny canvases, built lazily so tests never touch DOM) ---- */

function glowCanvas(inner: string, outer: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(48, 48, 3, 48, 48, 46);
  grad.addColorStop(0, inner);
  grad.addColorStop(1, outer);
  g.fillStyle = grad;
  g.fillRect(0, 0, 96, 96);
  return c;
}

const sprites: Record<string, HTMLCanvasElement> = {};
function sprite(kind: 'dust' | 'wake' | 'fire' | 'smoke'): HTMLCanvasElement {
  if (!sprites[kind]) {
    sprites[kind] =
      kind === 'dust'
        ? glowCanvas('rgba(190,160,115,0.85)', 'rgba(190,160,115,0)')
        : kind === 'wake'
          ? glowCanvas('rgba(240,248,255,0.9)', 'rgba(240,248,255,0)')
          : kind === 'fire'
            ? glowCanvas('rgba(255,225,130,0.95)', 'rgba(255,80,20,0)')
            : glowCanvas('rgba(95,95,100,0.75)', 'rgba(95,95,100,0)');
  }
  return sprites[kind];
}

const icons = new Map<string, HTMLCanvasElement>();

/**
 * Figures are drawn this many times larger than they display. At 1:1 a 15px
 * man is mostly outline — the stroke closes the gap between his legs and eats
 * his head, leaving a blob. Drawn 3× and let down by the GPU, the same
 * proportions survive as a figure. The billboard scales back by 1/this.
 */
const FIGURE_SS = 3;

/** Canvas the figure is drawn on, per arm — tall for men, wide for machines. */
const FIGURE_BOX: Record<NonNullable<BattleUnit['shape']> | 'block', [number, number]> = {
  block: [15, 22],
  cavalry: [22, 21],
  ship: [24, 24],
  vehicle: [22, 17],
  plane: [24, 22],
  gun: [22, 15],
};

/** Spare canvas above a man's head, for whatever he is wearing on it. */
const HELMET_ROOM = 6;

/**
 * Put a helmet on a figure's head — armies are known by their headgear, and
 * at this size the outline above the shoulders is the most legible thing
 * about a man. Drawn around a head centred (hx, hy) of radius r.
 */
function drawHelmet(
  g: CanvasRenderingContext2D,
  ink: () => void,
  helmet: Helmet,
  hx: number,
  hy: number,
  r: number,
): void {
  const dome = (lift = 0.4, wide = 0.6) => {
    g.beginPath();
    g.arc(hx, hy - lift, r + wide, Math.PI, 0);
    g.closePath();
    ink();
  };
  switch (helmet) {
    case 'crest': {
      // Corinthian: the helm covers the face, under a high fore-and-aft crest.
      dome(0.2, 0.7);
      g.beginPath();
      g.moveTo(hx - r - 0.4, hy - 0.2);
      g.lineTo(hx + r + 0.4, hy - 0.2);
      g.lineTo(hx + r, hy + r * 0.8);
      g.lineTo(hx - r, hy + r * 0.8);
      g.closePath();
      ink();
      g.beginPath(); // the crest itself
      g.moveTo(hx - r - 0.3, hy - r - 0.4);
      g.quadraticCurveTo(hx, hy - r - 5.2, hx + r + 0.3, hy - r - 0.4);
      g.quadraticCurveTo(hx, hy - r - 2, hx - r - 0.3, hy - r - 0.4);
      g.closePath();
      ink();
      break;
    }
    case 'cap':
      // Soft cap or tiara — rounded, no hard brim, slightly forward.
      g.beginPath();
      g.arc(hx, hy - 0.8, r + 0.3, Math.PI * 1.05, Math.PI * 1.95);
      g.closePath();
      ink();
      break;
    case 'roman':
      dome();
      g.beginPath(); // cheek flanges
      g.moveTo(hx - r - 0.6, hy - 0.4);
      g.lineTo(hx - r + 0.6, hy - 0.4);
      g.lineTo(hx - r + 0.9, hy + r);
      g.lineTo(hx - r - 0.4, hy + r);
      g.closePath();
      ink();
      g.beginPath();
      g.moveTo(hx + r - 0.6, hy - 0.4);
      g.lineTo(hx + r + 0.6, hy - 0.4);
      g.lineTo(hx + r + 0.4, hy + r);
      g.lineTo(hx + r - 0.9, hy + r);
      g.closePath();
      ink();
      g.beginPath(); // low transverse crest
      g.moveTo(hx - r * 0.7, hy - r - 0.6);
      g.lineTo(hx + r * 0.7, hy - r - 0.6);
      g.lineTo(hx + r * 0.5, hy - r - 2.4);
      g.lineTo(hx - r * 0.5, hy - r - 2.4);
      g.closePath();
      ink();
      break;
    case 'conical':
      // Spangenhelm: a cone with a nasal bar down the face.
      g.beginPath();
      g.moveTo(hx - r - 0.5, hy + 0.4);
      g.lineTo(hx, hy - r - 3);
      g.lineTo(hx + r + 0.5, hy + 0.4);
      g.closePath();
      ink();
      g.beginPath();
      g.moveTo(hx - 0.5, hy);
      g.lineTo(hx + 0.5, hy);
      g.lineTo(hx + 0.5, hy + r);
      g.lineTo(hx - 0.5, hy + r);
      g.closePath();
      ink();
      break;
    case 'greathelm':
      // A flat-topped cylinder swallowing the whole head.
      g.beginPath();
      g.moveTo(hx - r - 0.7, hy - r - 1.6);
      g.lineTo(hx + r + 0.7, hy - r - 1.6);
      g.lineTo(hx + r + 0.5, hy + r + 0.4);
      g.lineTo(hx - r - 0.5, hy + r + 0.4);
      g.closePath();
      ink();
      break;
    case 'morion':
      dome(0.6, 0.5);
      g.beginPath(); // brim turned up fore and aft
      g.moveTo(hx - r - 2.4, hy - 0.2);
      g.quadraticCurveTo(hx, hy + 1.6, hx + r + 2.4, hy - 0.2);
      g.quadraticCurveTo(hx, hy + 0.4, hx - r - 2.4, hy - 0.2);
      g.closePath();
      ink();
      g.beginPath(); // the comb
      g.moveTo(hx - r * 0.8, hy - r - 0.6);
      g.quadraticCurveTo(hx, hy - r - 2.8, hx + r * 0.8, hy - r - 0.6);
      g.closePath();
      ink();
      break;
    case 'tricorne':
      g.beginPath();
      g.moveTo(hx - r - 2.6, hy - 0.6);
      g.lineTo(hx, hy - r - 2.6);
      g.lineTo(hx + r + 2.6, hy - 0.6);
      g.quadraticCurveTo(hx, hy + 0.8, hx - r - 2.6, hy - 0.6);
      g.closePath();
      ink();
      break;
    case 'shako':
      // Tall cylinder, a touch wider at the crown, with a peak and a plume.
      g.beginPath();
      g.moveTo(hx - r - 0.2, hy + 0.2);
      g.lineTo(hx - r - 0.7, hy - r - 4);
      g.lineTo(hx + r + 0.7, hy - r - 4);
      g.lineTo(hx + r + 0.2, hy + 0.2);
      g.closePath();
      ink();
      g.beginPath();
      g.moveTo(hx - r - 1.6, hy + 0.2);
      g.lineTo(hx + r + 0.4, hy + 0.2);
      g.lineTo(hx + r + 0.2, hy + 1.1);
      g.lineTo(hx - r - 1.4, hy + 1.1);
      g.closePath();
      ink();
      break;
    case 'bearskin':
      // A tall rounded fur cap, wider than the head and taller than a shako.
      g.beginPath();
      g.moveTo(hx - r - 0.6, hy + 0.4);
      g.quadraticCurveTo(hx - r - 1.6, hy - r - 4.2, hx, hy - r - 5.2);
      g.quadraticCurveTo(hx + r + 1.6, hy - r - 4.2, hx + r + 0.6, hy + 0.4);
      g.closePath();
      ink();
      break;
    case 'casque':
      // Crested metal helmet: a dome, a high comb and a mane down the back.
      dome(0.5, 0.6);
      g.beginPath();
      g.moveTo(hx - r * 0.9, hy - r - 0.4);
      g.quadraticCurveTo(hx + 0.4, hy - r - 3.4, hx + r + 0.6, hy - r * 0.6);
      g.lineTo(hx + r + 1.8, hy + r * 0.9);
      g.lineTo(hx + r + 0.6, hy + r * 0.9);
      g.lineTo(hx + r * 0.2, hy - r * 0.2);
      g.closePath();
      ink();
      break;
    case 'czapka':
      // Lancer cap: a skull cap under a flaring square top.
      g.beginPath();
      g.moveTo(hx - r * 0.7, hy - 0.2);
      g.lineTo(hx + r * 0.7, hy - 0.2);
      g.lineTo(hx + r * 0.5, hy - r - 1.4);
      g.lineTo(hx - r * 0.5, hy - r - 1.4);
      g.closePath();
      ink();
      g.beginPath();
      g.moveTo(hx - r - 1.2, hy - r - 1.4);
      g.lineTo(hx + r + 1.2, hy - r - 1.4);
      g.lineTo(hx + r + 0.8, hy - r - 3.2);
      g.lineTo(hx - r - 0.8, hy - r - 3.2);
      g.closePath();
      ink();
      break;
    case 'pickelhaube':
      dome(0.5, 0.6);
      g.beginPath(); // the spike
      g.moveTo(hx - 0.6, hy - r - 0.9);
      g.lineTo(hx + 0.6, hy - r - 0.9);
      g.lineTo(hx, hy - r - 3.4);
      g.closePath();
      ink();
      break;
    case 'dish':
      // Brodie: a shallow bowl on a wide flat brim.
      g.beginPath();
      g.arc(hx, hy - 0.9, r * 0.85, Math.PI, 0);
      g.closePath();
      ink();
      g.beginPath();
      g.moveTo(hx - r - 2.4, hy - 1.2);
      g.lineTo(hx + r + 2.4, hy - 1.2);
      g.lineTo(hx + r + 2, hy - 0.1);
      g.lineTo(hx - r - 2, hy - 0.1);
      g.closePath();
      ink();
      break;
    case 'coal':
      // Stahlhelm: domed crown flaring to a skirt over neck and ears.
      dome(0.6, 0.5);
      g.beginPath();
      g.moveTo(hx - r - 0.6, hy - 0.8);
      g.lineTo(hx + r + 0.6, hy - 0.8);
      g.lineTo(hx + r + 1.2, hy + 1.4);
      g.lineTo(hx - r - 1.2, hy + 1.4);
      g.closePath();
      ink();
      break;
    case 'ushanka':
      dome(0.7, 0.8);
      g.beginPath(); // ear flaps
      g.moveTo(hx - r - 1.1, hy - 0.6);
      g.lineTo(hx - r + 0.5, hy - 0.6);
      g.lineTo(hx - r + 0.5, hy + r * 0.9);
      g.lineTo(hx - r - 1.1, hy + r * 0.9);
      g.closePath();
      ink();
      g.beginPath();
      g.moveTo(hx + r - 0.5, hy - 0.6);
      g.lineTo(hx + r + 1.1, hy - 0.6);
      g.lineTo(hx + r + 1.1, hy + r * 0.9);
      g.lineTo(hx + r - 0.5, hy + r * 0.9);
      g.closePath();
      ink();
      break;
    case 'none':
    default:
      break;
  }
}

/**
 * One FIGURE in a formation — the little man (or horse, ship, tank, plane)
 * a block is built from.
 *
 * SILHOUETTES, not glyphs: at globe range a figure is ten-odd pixels tall,
 * where an emoji is mud and a disc is just a dot. A filled shape in the
 * side's colour under a dark outline still reads as a man with a spear, a
 * horseman, a sail. Drawn from the feet up, since the sprite's BOTTOM is
 * what stands on the ground.
 */
function figureIcon(shape: BattleUnit['shape'], colour: string, helmet: Helmet, simple = false): HTMLCanvasElement {
  const kind = shape ?? 'block';
  const key = `fig|${kind}|${colour}|${simple ? 'simple' : helmet}`;
  const hit = icons.get(key);
  if (hit) return hit;

  const [w, h] = FIGURE_BOX[kind];
  const S = FIGURE_SS;
  // Men wear helmets, so the canvas carries spare room above the head and
  // everything else is drawn shifted down into place. Machines need none.
  const manned = kind === 'block' || kind === 'cavalry';
  const headroom = manned ? HELMET_ROOM : 0;
  const c = document.createElement('canvas');
  c.width = w * S;
  c.height = (h + headroom) * S;
  const g = c.getContext('2d')!;
  g.scale(S, S);
  g.translate(0, headroom);
  g.fillStyle = colour;
  g.strokeStyle = 'rgba(0,0,0,0.75)';
  g.lineWidth = 0.5;
  g.lineJoin = 'round';
  const cx = w / 2;

  /** Fill then outline, so every limb keeps its edge against the ground. */
  const ink = () => {
    g.fill();
    g.stroke();
  };

  if (simple && manned) {
    // One broad outline and a solid head survive downsampling to 8–12px.
    g.lineWidth = 1.6;
    g.strokeStyle = '#101622';
    const body = kind === 'cavalry'
      ? 'M2 10 H7 L8 6 H14 L15 10 L17 4 L21 7 V10 H19 L17 15 V20 H14 L13 16 H7 L6 20 H3 Z'
      : 'M1 10 L5 7 H10 L14 10 L12 17 H10 L11 21 H4 L5 17 H3 Z';
    const outline = new Path2D(body);
    g.fill(outline);
    g.stroke(outline);
    g.beginPath();
    g.arc(cx, 3, 3.5, 0, Math.PI * 2);
    ink();
  } else if (kind === 'block') {
    // Foot, as a bold pawn: head, broad shoulders, body tapering to the
    // ground, and a shouldered spear. Legs are deliberately NOT drawn — at
    // this size the gap between them falls below a pixel and fills in, so
    // they only turn the man back into a blob. Head-shoulders-taper survives.
    g.beginPath();
    g.moveTo(cx + 4.2, 1);
    g.lineTo(cx + 5.4, 1);
    g.lineTo(cx + 5.4, h - 1);
    g.lineTo(cx + 4.2, h - 1);
    g.closePath();
    ink();
    g.beginPath();
    g.arc(cx - 1.2, 4, 3.2, 0, Math.PI * 2);
    ink();
    drawHelmet(g, ink, helmet, cx - 1.2, 4, 3.2);
    g.beginPath();
    g.moveTo(cx - 5, 9); // shoulders — the widest point
    g.lineTo(cx + 2.6, 9);
    g.lineTo(cx + 1.6, 14);
    g.lineTo(cx + 2.4, h - 1); // flares back out to a firm base
    g.lineTo(cx - 4.8, h - 1);
    g.lineTo(cx - 4, 14);
    g.closePath();
    ink();
  } else if (kind === 'cavalry') {
    // Horse in profile with a rider above the withers.
    g.beginPath();
    g.moveTo(3, 13);
    g.lineTo(w - 6, 13);
    g.lineTo(w - 5, 10);
    g.lineTo(w - 2, 6);
    g.lineTo(w - 4.5, 5.5);
    g.lineTo(w - 7, 9.5);
    g.lineTo(4, 10);
    g.closePath();
    ink();
    g.beginPath(); // hind and fore legs
    g.moveTo(4, 13);
    g.lineTo(6, 13);
    g.lineTo(5.6, h - 1);
    g.lineTo(3.6, h - 1);
    g.closePath();
    ink();
    g.beginPath();
    g.moveTo(w - 9, 13);
    g.lineTo(w - 7, 13);
    g.lineTo(w - 7.4, h - 1);
    g.lineTo(w - 9.4, h - 1);
    g.closePath();
    ink();
    g.beginPath(); // rider
    g.arc(w - 10, 3.5, 2.4, 0, Math.PI * 2);
    ink();
    drawHelmet(g, ink, helmet, w - 10, 3.5, 2.4);
    g.beginPath();
    g.moveTo(w - 12.5, 6);
    g.lineTo(w - 7.5, 6);
    g.lineTo(w - 8.5, 10);
    g.lineTo(w - 12, 10);
    g.closePath();
    ink();
  } else if (kind === 'ship') {
    // Hull with a raked mast and a square sail.
    g.beginPath();
    g.moveTo(2, h - 7);
    g.lineTo(w - 2, h - 7);
    g.lineTo(w - 5, h - 2);
    g.lineTo(5, h - 2);
    g.closePath();
    ink();
    g.beginPath();
    g.moveTo(cx - 0.6, 2);
    g.lineTo(cx + 0.6, 2);
    g.lineTo(cx + 0.6, h - 7);
    g.lineTo(cx - 0.6, h - 7);
    g.closePath();
    ink();
    g.beginPath();
    g.moveTo(cx + 1, 3.5);
    g.lineTo(w - 4, 6);
    g.lineTo(w - 4, 12);
    g.lineTo(cx + 1, 13);
    g.closePath();
    ink();
  } else if (kind === 'vehicle') {
    // Tank from the side: hull, turret, gun.
    g.beginPath();
    g.moveTo(2, h - 8);
    g.lineTo(w - 2, h - 8);
    g.lineTo(w - 3, h - 2);
    g.lineTo(3, h - 2);
    g.closePath();
    ink();
    g.beginPath();
    g.moveTo(cx - 5, h - 13);
    g.lineTo(cx + 3, h - 13);
    g.lineTo(cx + 4, h - 8);
    g.lineTo(cx - 6, h - 8);
    g.closePath();
    ink();
    g.beginPath();
    g.moveTo(cx + 3, h - 12);
    g.lineTo(w - 1, h - 11.6);
    g.lineTo(w - 1, h - 10.4);
    g.lineTo(cx + 3, h - 10.8);
    g.closePath();
    ink();
  } else if (kind === 'gun') {
    // Muzzle-loading field gun in profile: trail to the ground, a spoked
    // wheel and the barrel pointing forward.
    g.beginPath(); // trail
    g.moveTo(1.5, h - 1.2);
    g.lineTo(cx, h - 7.2);
    g.lineTo(cx + 1.2, h - 5.8);
    g.lineTo(3, h - 0.2);
    g.closePath();
    ink();
    g.beginPath(); // barrel
    g.moveTo(cx - 2.5, h - 8.6);
    g.lineTo(w - 1, h - 9.6);
    g.lineTo(w - 1, h - 7.4);
    g.lineTo(cx - 2.5, h - 6.4);
    g.closePath();
    ink();
    g.beginPath(); // wheel
    g.arc(cx + 1, h - 5.6, 5, 0, Math.PI * 2);
    ink();
    g.beginPath();
    g.arc(cx + 1, h - 5.6, 1.2, 0, Math.PI * 2);
    g.fillStyle = 'rgba(0,0,0,0.55)';
    g.fill();
    g.fillStyle = colour;
  } else {
    // Aircraft from above: fuselage, swept wings, tailplane.
    g.beginPath();
    g.moveTo(cx, 1);
    g.lineTo(cx + 1.7, 6);
    g.lineTo(cx + 1.7, h - 3);
    g.lineTo(cx - 1.7, h - 3);
    g.lineTo(cx - 1.7, 6);
    g.closePath();
    ink();
    g.beginPath();
    g.moveTo(cx - 1.5, 8);
    g.lineTo(cx + 1.5, 8);
    g.lineTo(w - 1, 13);
    g.lineTo(w - 1, 15);
    g.lineTo(cx + 1.5, 12.5);
    g.lineTo(cx - 1.5, 12.5);
    g.lineTo(1, 15);
    g.lineTo(1, 13);
    g.closePath();
    ink();
    g.beginPath();
    g.moveTo(cx - 1.4, h - 5);
    g.lineTo(cx + 1.4, h - 5);
    g.lineTo(cx + 4.5, h - 2);
    g.lineTo(cx - 4.5, h - 2);
    g.closePath();
    ink();
  }

  icons.set(key, c);
  return c;
}

/**
 * A figure who has fallen: prone on the ground, in his side's colour knocked
 * well back. Simply hiding the dead reads as nothing at all — in a block this
 * tight the sprites overlap, so a vanished back rank is invisible. Leaving
 * bodies where they dropped is what makes a battle look costly.
 */
function fallenIcon(colour: string): HTMLCanvasElement {
  const key = `fallen|${colour}`;
  const hit = icons.get(key);
  if (hit) return hit;

  const [w, h] = FIGURE_BOX.block;
  const S = FIGURE_SS;
  const c = document.createElement('canvas');
  c.width = w * S;
  // Same canvas the standing man uses, headroom and all, so a figure keeps
  // its footing on the ground at the instant it falls.
  c.height = (h + HELMET_ROOM) * S;
  const g = c.getContext('2d')!;
  g.scale(S, S);
  g.translate(0, HELMET_ROOM);
  g.fillStyle = colour;
  g.strokeStyle = 'rgba(0,0,0,0.75)';
  g.lineWidth = 0.5;
  g.lineJoin = 'round';

  // Lying across the bottom of the same box the standing man used, so he
  // drops on the spot rather than jumping.
  g.beginPath();
  g.ellipse(w / 2 + 0.6, h - 3, 5.2, 2.1, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.beginPath();
  g.arc(w / 2 - 5, h - 3.4, 2.2, 0, Math.PI * 2);
  g.fill();
  g.stroke();

  // Knock the whole silhouette back so the living read as the live ones.
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = 'rgba(0,0,0,0.5)';
  g.fillRect(0, 0, w, h);

  icons.set(key, c);
  return c;
}

/**
 * Lay `count` figures out in ranks and files, centred on the unit's grid
 * position. Returned offsets are in GRID units (1 grid unit = FIELD_M/100
 * metres of real ground), so cavalry and ships stand further apart than foot.
 */
function formationOffsets(shape: BattleUnit['shape'], count: number): Array<[number, number]> {
  const cols = Math.max(1, Math.ceil(Math.sqrt(count * 1.6)));
  const rows = Math.ceil(count / cols);
  const sp =
    shape === 'ship' ? 1.6 : shape === 'plane' ? 1.9 : shape === 'vehicle' ? 1.3 : shape === 'cavalry' ? 0.85 : 0.6;
  const out: Array<[number, number]> = [];
  for (let i = 0; i < count; i++) {
    const c = i % cols;
    const r = Math.floor(i / cols);
    // Odd ranks step half a file across so the block reads as a crowd
    // rather than a lattice.
    const stagger = r % 2 ? sp * 0.5 : 0;
    out.push([(c - (cols - 1) / 2) * sp + stagger, (r - (rows - 1) / 2) * sp]);
  }
  return out;
}

/* ---- the staged battle ---- */

/** One man (or ship, or tank) in a formation, with his own place in the ranks. */
interface FigureTrack {
  entity: Cesium.Entity;
  ox: number; // his offset from the formation centre, in grid units
  oy: number;
  from: Cesium.Cartesian3;
  to: Cesium.Cartesian3;
  /** On a scene field: the offset he is moving from, so formations can change shape. */
  fromOx: number;
  fromOy: number;
  /** Once he falls he stays down, and stays where he fell. */
  dead: boolean;
}

interface UnitTrack {
  /** Carries the unit's name; sits at the centre of the block. */
  entity: Cesium.Entity;
  dust: Cesium.Entity;
  figures: FigureTrack[];
  side: 'a' | 'b';
  shape: BattleUnit['shape'];
  colour: string;
  fullCount: number;
  from: Cesium.Cartesian3;
  to: Cesium.Cartesian3;
  t0: number; // performance.now() when the current move started
  fromGrid: [number, number];
  toGrid: [number, number];
  /** On the field in the current phase (a force still marching is not). */
  present: boolean;
}

/**
 * A reconstruction staged on its own relief rather than the globe's surface
 * (Hastings, Waterloo). The scene module owns its ground and formations; this
 * file owns the figures, the moves between stages and the arrows.
 *
 * Every stage's state is a pure function of the stage index: the formations
 * march from wherever they stand towards it, and still mode lands on it at
 * once. So scrubbing forwards or backwards always ends on the same scene.
 */
export interface SceneField {
  terrain: BattleTerrainGrid;
  /** Real ground the 100-wide choreography grid spans, in metres. */
  fieldMetres: number;
  position: FieldPosition;
  /** Lay the scene's own ground (relief, buildings); removed on exit. */
  ground: (viewer: Cesium.Viewer) => Cesium.Primitive[];
  still: () => boolean;
  lite: boolean;
  /** Figure offsets in grid units for a unit in a stage; the same length in every stage. */
  layout: (unitId: string, phase: number) => [number, number][] | undefined;
  /** Display scale of a unit's figures. */
  figureScale: (unitId: string) => number;
  /** Camera distance within which unit names are drawn, in metres. */
  labelRange: number;
  /** 'volley': arcing missile paths. 'attack': arrows along the ground. */
  arrowStyle: 'volley' | 'attack';
  /** Named places drawn as ground labels (the HUD lists them for screen readers). */
  places?: { name: string; east: number; south: number }[];
  /** Standing powder smoke for a stage, as [east, south] metres. Not drawn in Lite. */
  smoke?: (phase: number) => [number, number][];
  /** How long a move between stages takes, in milliseconds. */
  moveMs?: number;
}

let units = new Map<string, UnitTrack>();
let arrows: Cesium.Entity[] = [];
let fires: Cesium.Entity[] = [];
let places: Cesium.Entity[] = [];
let site: { lat: number; lon: number } | null = null;
let renderTick = 0;
let groundPrimitives: Cesium.Primitive[] = [];
let sceneField: SceneField | undefined;
let ambience: ReturnType<typeof addAmbience> | undefined;
export function pauseAmbience(paused: boolean) { ambience?.pause(paused); }

function localPosition(gx: number, gy: number, lift = 0.8): Cesium.Cartesian3 {
  const field = sceneField!;
  const east = (gx - 50) * field.fieldMetres / 100;
  const south = (gy - 35) * field.fieldMetres / 100;
  return field.position(east, south, fieldHeight(field.terrain, east, south) + lift);
}

function trackPosition(track: UnitTrack, fig?: FigureTrack): Cesium.Cartesian3 {
  const p = moveProgress(track);
  return localPosition(
    Cesium.Math.lerp(track.fromGrid[0], track.toGrid[0], p) + (fig ? Cesium.Math.lerp(fig.fromOx, fig.ox, p) : 0),
    Cesium.Math.lerp(track.fromGrid[1], track.toGrid[1], p) + (fig ? Cesium.Math.lerp(fig.fromOy, fig.oy, p) : 0),
  );
}

function groundReference() {
  return sceneField ? Cesium.HeightReference.NONE : Cesium.HeightReference.CLAMP_TO_GROUND;
}

function gridToPosition(gx: number, gy: number): Cesium.Cartesian3 {
  if (sceneField) return localPosition(gx, gy);
  const { lat, lon } = site!;
  const mPerDeg = 111_320;
  const eastM = (gx - 50) * (FIELD_M / 100);
  const southM = (gy - 35) * (FIELD_M / 100);
  return Cesium.Cartesian3.fromDegrees(
    lon + eastM / (mPerDeg * Math.cos((lat * Math.PI) / 180)),
    lat - southM / mPerDeg,
  );
}

function moveProgress(t: UnitTrack): number {
  if (sceneField?.still()) return 1;
  const k = Math.min(1, (performance.now() - t.t0) / (sceneField ? sceneField.moveMs ?? 3200 : ANIM_MS));
  return k * k * (3 - 2 * k); // smoothstep — accelerate, then settle
}

/** The battlefield breathes as long as it is staged: keep frames coming so
 * the callback properties (marching, dust, fire flicker) stay alive. */
function pumpFrames(): void {
  const viewer = getViewer();
  if (!viewer) return;
  cancelAnimationFrame(renderTick);
  const deadline = performance.now() + (sceneField?.moveMs ?? 3200) + 250;
  let last = -Infinity;
  const step = (now: number) => {
    if (!site) return;
    if (sceneField && now > deadline) { viewer.scene.requestRender(); return; }
    if (sceneField && now - last < 42) { renderTick = requestAnimationFrame(step); return; }
    last = now;
    viewer.scene.requestRender();
    renderTick = requestAnimationFrame(step);
  };
  renderTick = requestAnimationFrame(step);
}

let stopBattleView: (() => void) | undefined;

// A parent gate keeps timeline visibility and pooled pin assignments intact.
const pinLayers = new WeakMap<Cesium.Viewer, Cesium.Entity>();
export function globePinLayer(viewer: Cesium.Viewer) {
  let layer = pinLayers.get(viewer);
  if (!layer) {
    layer = new Cesium.Entity();
    pinLayers.set(viewer, layer);
  }
  return layer;
}

/** Raise the armies at the real battlefield, standing in phase 0. */
export function showBattleOnGlobe(lat: number, lon: number, view: BattleView, year = 0, field?: SceneField): void {
  const viewer = getViewer();
  if (!viewer) return;
  endGlobeBattle();
  site = { lat, lon };
  sceneField = field;
  if (field) groundPrimitives = field.ground(viewer);

  // One allocation for the whole battle: where the view gives real strengths,
  // the blocks are shared out in proportion to them.
  const fielded = unitFigures(view.units, figureDensity);
  const eraHelmet = headgearForYear(year);
  const refreshIcons: Array<(simple: boolean) => void> = [];

  for (const u of view.units) {
    const colour = u.color ?? view.sides[u.side].color;
    const start = gridToPosition(u.pos[0][0], u.pos[0][1]);
    const offsets = field?.layout(u.id, 0) ?? formationOffsets(u.shape, fielded.get(u.id) ?? 1);
    const helmet: Helmet = u.helmet ?? eraHelmet;
    const present = u.present?.[0] ?? true;
    const track: UnitTrack = {
      entity: null as unknown as Cesium.Entity,
      dust: null as unknown as Cesium.Entity,
      figures: [],
      side: u.side,
      shape: u.shape,
      colour,
      fullCount: offsets.length,
      from: start,
      to: start,
      t0: 0,
      fromGrid: u.pos[0],
      toGrid: u.pos[0],
      present,
    };
    const position = new Cesium.CallbackPositionProperty(
      () => field ? trackPosition(track) : Cesium.Cartesian3.lerp(track.from, track.to, moveProgress(track), new Cesium.Cartesian3()),
      false,
    );

    // THE BLOCK: one sprite per figure, each holding his own place in the
    // ranks as the whole formation marches. Billboards only — the one
    // primitive this Cesium build renders reliably.
    const figImage = figureIcon(u.shape, colour, helmet);
    if (!u.shape || u.shape === 'block' || u.shape === 'cavalry') {
      const silhouette = figureIcon(u.shape, colour, helmet, true);
      refreshIcons.push(simple => {
        const image = new Cesium.ConstantProperty(simple ? silhouette : figImage);
        for (const fig of track.figures) {
          if (!fig.dead) fig.entity.billboard!.image = image;
        }
      });
    }
    for (const [ox, oy] of offsets) {
      const fig: FigureTrack = {
        entity: null as unknown as Cesium.Entity,
        ox,
        oy,
        fromOx: ox,
        fromOy: oy,
        from: gridToPosition(u.pos[0][0] + ox, u.pos[0][1] + oy),
        to: gridToPosition(u.pos[0][0] + ox, u.pos[0][1] + oy),
        dead: false,
      };
      fig.entity = viewer.entities.add({
        show: present,
        position: new Cesium.CallbackPositionProperty(
          () => field ? trackPosition(track, fig) : Cesium.Cartesian3.lerp(fig.from, fig.to, moveProgress(track), new Cesium.Cartesian3()),
          false,
        ),
        billboard: {
          image: figImage,
          heightReference: groundReference(),
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          // The sprite is drawn oversized for detail; show it at its real size.
          scale: (field ? field.figureScale(u.id) : 1) / FIGURE_SS,
          scaleByDistance: new Cesium.NearFarScalar(2_000, 1, 25_000, 0.5),
        },
      });
      track.figures.push(fig);
    }

    // The unit's NAME rides at the centre of its block (no marker of its
    // own now — the men are the marker).
    track.entity = viewer.entities.add({
      id: `gb-unit-${u.id}`,
      show: present,
      position,
      label: {
        text: u.label,
        font: '600 11px sans-serif',
        fillColor: Cesium.Color.WHITE,
        ...readableLabel(),
        pixelOffset: new Cesium.Cartesian2(0, 12),
        heightReference: groundReference(),
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, field ? field.labelRange : 25_000),
      },
    });
    // The dust (or wake) trails a beat behind the unit and only shows while
    // it marches — progress < 1 means boots (or hulls) are churning ground.
    const trail = new Cesium.CallbackPositionProperty(
      () =>
        Cesium.Cartesian3.lerp(
          track.from,
          track.to,
          Math.max(0, moveProgress(track) - 0.12),
          new Cesium.Cartesian3(),
        ),
      false,
    );
    track.dust = viewer.entities.add({
      id: `gb-dust-${u.id}`,
      position: trail,
      billboard: {
        image: sprite(u.shape === 'ship' ? 'wake' : u.shape === 'plane' ? 'smoke' : 'dust'),
        heightReference: groundReference(),
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        scaleByDistance: fxScaleByDistance(),
        translucencyByDistance: fxFadeByDistance(),
        scale: new Cesium.CallbackProperty(() => {
          const p = moveProgress(track);
          return p >= 1 || field?.lite || !track.present ? 0 : 0.45 + p * 0.7;
        }, false) as unknown as Cesium.Property,
        color: new Cesium.CallbackProperty(() => {
          const p = moveProgress(track);
          return Cesium.Color.WHITE.withAlpha(p >= 1 ? 0 : 0.55 * (1 - p * 0.6));
        }, false) as unknown as Cesium.Property,
      },
    });
    units.set(u.id, track);
  }
  const centre = Cesium.Cartesian3.fromDegrees(lon, lat);
  const pins = globePinLayer(viewer);
  let simple = false;
  const updateView = () => {
    const range = Cesium.Cartesian3.distance(viewer.camera.positionWC, centre);
    pins.show = range > 30_000;
    // Hysteresis prevents image churn while orbiting near a threshold.
    const threshold = field ? 220 : 2_000;
    const next = range > threshold * (simple ? 0.9 : 1);
    if (next === simple) return;
    simple = next;
    for (const refresh of refreshIcons) refresh(simple);
  };
  const remove = viewer.scene.preUpdate.addEventListener(updateView);
  stopBattleView = () => {
    remove();
    pins.show = true;
  };
  updateView();
  // Living Hastings scenery (campfires, smoke, standards) belongs to Hastings only, not Waterloo.
  if (field && units.has('english-housecarl') && units.has('norman-infantry')) {
    ambience = addAmbience(viewer, field.still, localPosition, sprite);
  }
  for (const place of field?.places ?? []) {
    places.push(viewer.entities.add({
      position: field!.position(place.east, place.south, fieldHeight(field!.terrain, place.east, place.south) + 22),
      label: {
        text: place.name,
        font: '700 13px sans-serif',
        fillColor: Cesium.Color.fromCssColorString('#fff3cf'),
        ...readableLabel(),
        verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        // Above the place, clear of the name of any unit standing in it.
        pixelOffset: new Cesium.Cartesian2(0, -14),
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 12_000),
      },
    }));
  }
  setGlobeBattlePhase(view, 0);
  if (!field) pumpFrames();
  if (import.meta.env.DEV) {
    (window as unknown as { __gb?: object }).__gb = {
      density: () => figureDensity,
      locations: () => Object.fromEntries([...units].map(([id, track]) => {
        const point = track.entity.position?.getValue(Cesium.JulianDate.now());
        const location = point && Cesium.Cartographic.fromCartesian(point);
        return [id, location && { lon: location.longitude, lat: location.latitude, height: location.height, shown: track.present }];
      })),
      /** The drawn figure sprites, for checking they read as men not dots. */
      sprites: () => [...icons.entries()].map(([k, c]) => [k, c.toDataURL()]),
      /** [figures standing, figures fielded] per unit — the field, countable. */
      counts: () =>
        [...units.entries()].map(([id, t]) => [id, t.figures.filter((f) => !f.dead).length, t.fullCount]),
    };
  }
}

/** Where an attack arrow runs on a scene field, lifted clear of the ground. */
function fieldArrowPath(a: { from: [number, number]; to: [number, number] }, arc: number) {
  return (p: number) => localPosition(
    Cesium.Math.lerp(a.from[0], a.to[0], p),
    Cesium.Math.lerp(a.from[1], a.to[1], p),
    2 + Math.sin(p * Math.PI) * arc,
  );
}

/** March every unit to its place in phase `idx`, draw that phase's arrows,
 * and set the clash points burning. */
export function setGlobeBattlePhase(view: BattleView, idx: number): void {
  const viewer = getViewer();
  if (!viewer || !site) return;
  const now = performance.now();
  // How far through the battle we are — the ranks thin as it wears on, and
  // the beaten side thins roughly twice as fast.
  const frac = Math.min(1, idx / Math.max(1, view.phases.length - 1));
  for (const u of view.units) {
    const track = units.get(u.id);
    if (!track) continue;
    const p = u.pos[Math.min(idx, u.pos.length - 1)];
    // Freeze wherever the unit currently stands, then march from there.
    const held = moveProgress(track);
    const present = u.present?.[Math.min(idx, u.present.length - 1)] ?? true;
    // A force arriving on the field appears where it enters, rather than
    // marching in from wherever it was parked while absent.
    const arriving = !track.present && present;
    track.from = arriving ? gridToPosition(p[0], p[1]) : Cesium.Cartesian3.lerp(track.from, track.to, held, new Cesium.Cartesian3());
    track.to = gridToPosition(p[0], p[1]);
    track.fromGrid = arriving ? p : [
      Cesium.Math.lerp(track.fromGrid[0], track.toGrid[0], held),
      Cesium.Math.lerp(track.fromGrid[1], track.toGrid[1], held),
    ];
    track.toGrid = p;
    track.t0 = now;
    track.present = present;
    track.entity.show = present;

    if (sceneField) {
      // Formations change shape between stages (line, column, square).
      const shape = sceneField.layout(u.id, idx);
      track.figures.forEach((fig, i) => {
        const [ox, oy] = shape?.[i] ?? [fig.ox, fig.oy];
        fig.fromOx = arriving ? ox : Cesium.Math.lerp(fig.fromOx, fig.ox, held);
        fig.fromOy = arriving ? oy : Cesium.Math.lerp(fig.fromOy, fig.oy, held);
        fig.ox = ox;
        fig.oy = oy;
        fig.entity.show = present;
      });
      continue;
    }

    // BATTLES COST MEN. The living march on to the new position; the fallen
    // drop where they stood and stay there, so the ground each side gave up
    // is littered with what it cost them.
    const standing = Math.max(
      2,
      Math.round(track.fullCount * keepFraction(frac, view.loser === track.side, view.severity)),
    );
    for (let i = 0; i < track.figures.length; i++) {
      const fig = track.figures[i];
      if (fig.dead) continue; // he is where he fell, and stays there
      const here = Cesium.Cartesian3.lerp(fig.from, fig.to, held, new Cesium.Cartesian3());
      if (i >= standing) {
        fig.dead = true;
        fig.from = here;
        fig.to = here;
        fig.entity.billboard!.image = fallenIcon(track.colour) as unknown as Cesium.Property;
        continue;
      }
      fig.from = here;
      fig.to = gridToPosition(p[0] + fig.ox, p[1] + fig.oy);
    }
  }

  for (const a of arrows) viewer.entities.remove(a);
  for (const f of fires) viewer.entities.remove(f);
  arrows = [];
  fires = [];
  const phaseArrows = view.phases[idx]?.arrows ?? [];
  for (const a of phaseArrows) {
    const colour = Cesium.Color.fromCssColorString(a.color ?? (a.side ? view.sides[a.side].color : '#ffffff'));
    if (sceneField) {
      const volley = sceneField.arrowStyle === 'volley';
      const path = fieldArrowPath(a, volley ? 13 : 3);
      arrows.push(viewer.entities.add({
        polyline: volley
          ? { positions: Array.from({ length: 13 }, (_, j) => path(j / 12)), width: 2,
            material: Cesium.Color.fromCssColorString('#fff0bd').withAlpha(.65),
            arcType: Cesium.ArcType.NONE }
          : { positions: Array.from({ length: 17 }, (_, j) => path(j / 16)), width: 12,
            material: new Cesium.PolylineArrowMaterialProperty(colour.withAlpha(0.92)),
            arcType: Cesium.ArcType.NONE },
      }));
      if (!sceneField.still()) for (let i = 0; i < 4; i++) {
        const progress = () => Math.max(0, Math.min(1, (performance.now() - now - i * 230) / 1050));
        arrows.push(viewer.entities.add({
          position: new Cesium.CallbackPositionProperty(() => path(progress()), false),
          point: { pixelSize: 5, color: Cesium.Color.fromCssColorString('#fff4b8'),
            show: new Cesium.CallbackProperty(() => progress() > 0 && progress() < 1, false) },
        }));
      }
      continue;
    }
    arrows.push(
      viewer.entities.add({
        polyline: {
          positions: [gridToPosition(a.from[0], a.from[1]), gridToPosition(a.to[0], a.to[1])],
          clampToGround: true,
          width: 14,
          material: new Cesium.PolylineArrowMaterialProperty(colour.withAlpha(0.9)),
        },
      }),
    );
    // Where the arrow strikes, the fighting burns: flickering fire under a
    // slower curl of smoke, phased differently per clash point.
    const seed = Math.abs(a.to[0] * 7 + a.to[1] * 13);
    const at = gridToPosition(a.to[0], a.to[1]);
    fires.push(
      viewer.entities.add({
        position: at,
        billboard: {
          image: sprite('fire'),
          heightReference: groundReference(),
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
          scaleByDistance: fxScaleByDistance(),
          translucencyByDistance: fxFadeByDistance(),
          scale: new Cesium.CallbackProperty(
            () => 0.45 + 0.15 * Math.sin(performance.now() / 90 + seed),
            false,
          ) as unknown as Cesium.Property,
          color: new Cesium.CallbackProperty(
            () => Cesium.Color.WHITE.withAlpha(0.55 + 0.25 * Math.sin(performance.now() / 130 + seed * 2)),
            false,
          ) as unknown as Cesium.Property,
        },
      }),
      viewer.entities.add({
        position: at,
        billboard: {
          image: sprite('smoke'),
          heightReference: groundReference(),
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
          pixelOffset: new Cesium.Cartesian2(5, -12),
          scaleByDistance: fxScaleByDistance(),
          translucencyByDistance: fxFadeByDistance(),
          scale: new Cesium.CallbackProperty(
            () => 0.8 + 0.25 * Math.sin(performance.now() / 700 + seed),
            false,
          ) as unknown as Cesium.Property,
          color: new Cesium.CallbackProperty(
            () => Cesium.Color.WHITE.withAlpha(0.2 + 0.1 * Math.sin(performance.now() / 900 + seed)),
            false,
          ) as unknown as Cesium.Property,
        },
      }),
    );
  }
  // Standing powder smoke: static sprites (no motion), and none in Lite.
  if (sceneField?.smoke && !sceneField.lite) {
    for (const [east, south] of sceneField.smoke(idx)) {
      fires.push(viewer.entities.add({
        position: sceneField.position(east, south, fieldHeight(sceneField.terrain, east, south) + 14),
        billboard: {
          image: sprite('smoke'),
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
          scale: 1.6,
          scaleByDistance: new Cesium.NearFarScalar(600, 1.6, 6_000, 0.7),
          color: Cesium.Color.WHITE.withAlpha(0.32),
        },
      }));
    }
  }
  if (sceneField && !sceneField.still()) pumpFrames();
  else if (sceneField) viewer.scene.requestRender();
}

/** The field falls silent — remove every unit, arrow, dust cloud and fire. */
export function endGlobeBattle(): void {
  stopBattleView?.();
  stopBattleView = undefined;
  ambience?.destroy();
  ambience = undefined;
  const viewer = getViewer();
  cancelAnimationFrame(renderTick);
  if (viewer) {
    for (const primitive of groundPrimitives) viewer.scene.primitives.remove(primitive);
    for (const t of units.values()) {
      viewer.entities.remove(t.entity);
      viewer.entities.remove(t.dust);
      for (const f of t.figures) viewer.entities.remove(f.entity);
    }
    for (const a of arrows) viewer.entities.remove(a);
    for (const f of fires) viewer.entities.remove(f);
    for (const p of places) viewer.entities.remove(p);
    viewer.scene.requestRender();
  }
  units = new Map();
  arrows = [];
  fires = [];
  places = [];
  site = null;
  groundPrimitives = [];
  sceneField = undefined;
}

/** A camera preset on a scene field: look at (east, south) from a heading, pitch and range. */
export interface FieldView {
  east: number;
  south: number;
  heading: number;
  pitch: number;
  range: number;
}

/** Fly to a preset; instant in still mode. Each press is one move, with no ongoing motion. */
export function focusField({ east, south, heading, pitch, range }: FieldView): void {
  const viewer = getViewer();
  if (!viewer || !sceneField) return;
  const height = fieldHeight(sceneField.terrain, east, south);
  const centre = sceneField.position(east, south, height);
  const aspect = viewer.canvas.clientWidth / Math.max(1, viewer.canvas.clientHeight);
  viewer.camera.cancelFlight();
  viewer.camera.flyToBoundingSphere(new Cesium.BoundingSphere(centre, 1), {
    offset: new Cesium.HeadingPitchRange(Cesium.Math.toRadians(heading),
      Cesium.Math.toRadians(pitch), range * Math.max(1, aspect / 1.65)),
    duration: sceneField.still() ? 0 : 1.15,
    easingFunction: Cesium.EasingFunction.CUBIC_IN_OUT,
  });
}
