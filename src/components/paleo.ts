/**
 * paleo.ts — continental drift rendering.
 *
 * When the timeline is older than a few million years we hide the modern
 * satellite imagery and show the RECONSTRUCTED Earth instead. Scrubbing
 * through time cross-fades between the two nearest 5-million-year maps, so
 * the landmasses visibly drift, split and re-assemble into Pangea.
 *
 * THE MAPS ARE DRAWN (9 Oct 2026): shaded relief painted from Scotese's
 * PALEOMAP elevation models by scripts/build-paleo-relief.mjs — deep ocean,
 * shallow seas, lowlands, mountains and high snow — one small WebP per epoch
 * in /public/data/paleo-relief. They replaced flat green coastlines that the
 * browser had to rasterise itself (a main-thread cost on every new epoch);
 * now each epoch is just an image to load. Imagery layers are the single most
 * robust thing Cesium draws, and cross-fading is an opacity tween.
 */
import * as Cesium from 'cesium';
import { adaptiveLayerCap } from '../lib/gpuBudget';
import { livingGlobeLimits } from '../lib/liteMode';
import { globeEase, livingGlobeEnabled, reducedMotion } from '../lib/motion';
import { mayWorkAhead } from '../lib/renderTier';
import { requestFrame, nudgeFrames } from '../lib/renderLease';

/** Continents are essentially modern within the last few million years. */
const ACTIVE_MA = 4;
const MODERN_BLEND_START_MA = 3;

export function paleoBlend(fraction: number, lite: boolean, reduced: boolean, legacy = false): number {
  if (legacy) return Math.min(1, Math.max(0, (fraction - 0.3) / 0.4));
  if (reduced) return fraction < 0.5 ? 0 : 1;
  const margin = lite ? 0.3 : 0.2;
  return globeEase((fraction - margin) / (1 - 2 * margin));
}

export function modernPaleoBlend(ma: number, reduced: boolean): number {
  return reduced ? Number(ma >= ACTIVE_MA) :
    globeEase((ma - MODERN_BLEND_START_MA) / (ACTIVE_MA - MODERN_BLEND_START_MA));
}
/** The deep-ocean tone of the relief maps, for the globe's base colour. */
const OCEAN_CSS = '#10305a';
const OCEAN_COLOR = Cesium.Color.fromCssColorString(OCEAN_CSS);
const DESERT_COLOR = Cesium.Color.fromCssColorString('#8a7d63');
const FULL_GLOBE = Cesium.Rectangle.fromDegrees(-180, -90, 180, 90);

interface FrameEntry {
  timeMa: number;
  file: string;
}

export class PaleoController {
  private viewer: Cesium.Viewer;
  private baseUrl: string;
  private frames: FrameEntry[] = [];
  private layers = new Map<number, Cesium.ImageryLayer>();
  private loading = new Set<number>();
  private ready = false;
  private pendingMa: number | undefined;
  private pendingBase: Cesium.ImageryLayer[] | undefined;
  private disposed = false;
  private lite: boolean;
  private startup = true;
  private primed = false;
  private playing = false;
  private lookAhead?: number;
  private readonly legacy = !livingGlobeEnabled();
  private failed = new Map<number, number>();

  private showModern: boolean | undefined;
  private arrival?: { time: number; start: number; fallback?: number };
  private arrivalFrame?: number;
  private lastModernCount = -1;

  constructor(viewer: Cesium.Viewer, baseUrl: string, lite: boolean) {
    this.viewer = viewer;
    this.baseUrl = baseUrl;
    this.lite = lite;
    void this.init();
  }

  private async init() {
    try {
      const res = await fetch(`${this.baseUrl}data/paleo-relief/manifest.json`);
      if (!res.ok) throw new Error(`manifest HTTP ${res.status}`);
      const manifest = (await res.json()) as { frames: FrameEntry[] };
      if (this.disposed) return;
      this.frames = manifest.frames ?? [];
      this.ready = true;
      if (this.pendingMa !== undefined) this.update(this.pendingMa, this.pendingBase);
    } catch (err) {
      console.warn('Paleogeography data unavailable; continental drift disabled.', err);
    }
  }

  private floorFrame(ma: number): number {
    let best = this.frames[0]?.timeMa ?? 0;
    for (const f of this.frames) {
      if (f.timeMa <= ma) best = f.timeMa;
      else break;
    }
    return best;
  }

  /** The user's "fast time travel" setting — a generous GPU window, or lean. */
  private gpuCacheOn = true;
  setGpuCache(on: boolean): void {
    this.gpuCacheOn = on;
    this.evictFarEpochs(this.pendingMa ?? 0);
  }

  setLite(): void {
    this.lite = true;
    if (this.pendingMa !== undefined) this.update(this.pendingMa, this.pendingBase);
  }

  setPlaying(playing: boolean): void {
    this.playing = playing;
    if (this.pendingMa !== undefined) this.update(this.pendingMa, this.pendingBase);
  }

  private layerCap(): number {
    const cap = adaptiveLayerCap(this.gpuCacheOn);
    return this.lite ? Math.min(cap, livingGlobeLimits.litePaleoLayerCap) : cap;
  }

  /** Make space for decoded images while protecting the visible fallback and target pair. */
  private evictFarEpochs(anchorMa: number, reserve = 0): void {
    const cap = this.layerCap() - this.loading.size - reserve;
    if (this.layers.size <= cap) return;
    const victims = [...this.layers.keys()].sort(
      (a, b) => Math.abs(b - anchorMa) - Math.abs(a - anchorMa),
    );
    for (const ma of victims) {
      if (this.layers.size <= cap) break;
      const layer = this.layers.get(ma)!;
      if ((layer.show && layer.alpha > 0) || this.wanted.has(ma)) continue;
      this.viewer.imageryLayers.remove(layer, true);
      this.layers.delete(ma);
    }
  }

  /** Frames the playhead needs at this instant (floor + ceil of the cross-fade). */
  private wanted = new Set<number>();
  private ensureTimer: number | undefined;

  private canLoad(time: number): boolean {
    return !this.layers.has(time) && !this.loading.has(time) &&
      (this.failed.get(time) ?? 0) <= Date.now();
  }

  private missingFrames(): number[] {
    const missing = [...this.wanted].filter((time) => this.canLoad(time));
    if ([...this.wanted].every((time) => this.layers.has(time)) &&
        this.lookAhead !== undefined && this.canLoad(this.lookAhead)) {
      missing.push(this.lookAhead);
    }
    return missing;
  }

  // Prime the initial pair immediately. Throttle subsequent misses so a scrub
  // never queues each epoch it passes through.
  private scheduleEnsure(): void {
    if (this.ensureTimer !== undefined || !this.missingFrames().length) return;
    if (!this.legacy && this.startup && !this.primed && this.wanted.size) {
      this.primed = true;
      for (const t of this.missingFrames()) void this.ensureFrame(t);
      return;
    }
    this.ensureTimer = window.setTimeout(() => {
      this.ensureTimer = undefined;
      for (const t of this.missingFrames()) void this.ensureFrame(t);
    }, !this.lite && mayWorkAhead() ? 120 : 260);
  }

  private async ensureFrame(timeMa: number): Promise<void> {
    if (this.layers.has(timeMa) || this.loading.has(timeMa)) return;
    const file = this.frames.find((f) => f.timeMa === timeMa)?.file;
    if (!file || (this.failed.get(timeMa) ?? 0) > Date.now()) return;
    this.evictFarEpochs(this.pendingMa ?? timeMa, 1);
    if (this.layers.size + this.loading.size >= this.layerCap()) return;
    this.loading.add(timeMa);
    try {
      const provider = await Cesium.SingleTileImageryProvider.fromUrl(
        `${this.baseUrl}data/paleo-relief/${file}`,
        { rectangle: FULL_GLOBE },
      );
      if (this.disposed || this.viewer.isDestroyed() || (!this.wanted.has(timeMa) && this.lookAhead !== timeMa) ||
        this.layers.size >= this.layerCap()) return;
      this.failed.delete(timeMa);
      if (this.wanted.has(timeMa) && !this.legacy && !this.lite && !reducedMotion() &&
          ![...this.wanted].some((time) => this.layers.has(time))) {
        const fallback = [...this.layers].find(([, layer]) => layer.show && layer.alpha === 1)?.[0];
        this.arrival = { time: timeMa, start: performance.now(), fallback };
      }
      const layer = new Cesium.ImageryLayer(provider);
      layer.show = false;
      this.viewer.imageryLayers.add(layer);
      this.layers.set(timeMa, layer);
      nudgeFrames(); // a new epoch has arrived — make sure it is actually drawn
    } catch (err) {
      this.failed.set(timeMa, Date.now() + 5000);
      console.warn(`Failed to load paleo frame ${timeMa} Ma`, err);
    } finally {
      this.loading.delete(timeMa);
      if (!this.disposed && this.pendingMa !== undefined) this.update(this.pendingMa, this.pendingBase);
    }
  }

  /** Called whenever the timeline moves. `ma` is millions of years before present. */
  update(ma: number, modernLayers: Cesium.ImageryLayer[] | undefined) {
    if (this.pendingMa !== undefined && this.pendingMa !== ma) this.startup = false;
    this.pendingMa = ma;
    this.pendingBase = modernLayers;
    if (!this.ready || this.viewer.isDestroyed()) return;

    this.paint(ma, modernLayers);
    this.evictFarEpochs(ma);
    this.scheduleEnsure();
  }

  private paint(ma: number, modernLayers: Cesium.ImageryLayer[] | undefined): void {
    const reduced = !this.legacy && reducedMotion();
    const firstPaleo = this.frames.find((frame) => frame.timeMa >= ACTIVE_MA)?.timeMa ?? ACTIVE_MA;
    const bridge = !this.legacy && ma < firstPaleo;
    const opacity = this.legacy ? Number(ma >= ACTIVE_MA) : modernPaleoBlend(ma, reduced);
    const floor = bridge ? firstPaleo : this.floorFrame(ma);
    const floorIndex = this.frames.findIndex((f) => f.timeMa === floor);
    const ceil = bridge ? floor : this.frames[floorIndex + 1]?.timeMa ?? floor;
    const frac = paleoBlend((ma - floor) / (ceil - floor || 1), this.lite, reduced, this.legacy);

    // Start loading just before the blend begins.
    const active = opacity > 0;
    this.wanted = ma >= (this.legacy ? ACTIVE_MA : MODERN_BLEND_START_MA - 0.5) && this.frames.length
      ? new Set([floor, ceil]) : new Set();

    // Play runs toward the present. Prepare only the next younger neighbour,
    // after the active pair is ready and within the same cache/decoding cap.
    const younger = this.frames[floorIndex - 1]?.timeMa;
    this.lookAhead = !this.legacy && !bridge && (this.startup || this.playing) &&
      younger !== undefined && younger >= firstPaleo ? younger : undefined;

    const hasTarget = this.layers.has(floor) || this.layers.has(ceil);
    let fade = 1;
    if (this.arrival) {
      if (!this.lite && !reduced && active && this.wanted.has(this.arrival.time) &&
          (this.arrival.fallback === undefined || !this.wanted.has(this.arrival.fallback))) {
        fade = globeEase((performance.now() - this.arrival.start) / 180);
      }
      if (fade === 1) this.arrival = undefined;
      else if (this.arrivalFrame === undefined) {
        this.arrivalFrame = window.requestAnimationFrame(() => {
          this.arrivalFrame = undefined;
          if (this.pendingMa !== undefined) this.update(this.pendingMa, this.pendingBase);
        });
      }
    }

    const fallback = this.arrival?.fallback;
    const showModern = this.legacy ? !active : opacity < 1 || !hasTarget || (fade < 1 && fallback === undefined);
    let changed = false;
    const count = modernLayers?.length ?? 0;
    if (showModern !== this.showModern || count !== this.lastModernCount) {
      changed = true;
      this.showModern = showModern;
      this.lastModernCount = count;
      for (const [index, layer] of (modernLayers ?? []).entries()) {
        // The bundled offline map remains underneath newly streamed paleo tiles.
        layer.show = showModern || (!this.legacy && index === 0);
      }
      this.viewer.scene.globe.baseColor = showModern ? DESERT_COLOR : OCEAN_COLOR;
    }

    // NEVER A BLANK OCEAN: until the right epoch is drawn, show the nearest one
    // that is — a slightly out-of-date coastline beats none.
    let stand: number | undefined;
    if (active && !hasTarget && (!bridge || this.legacy)) {
      for (const t of this.layers.keys()) {
        if (stand === undefined || Math.abs(t - ma) < Math.abs(stand - ma)) stand = t;
      }
    }

    const lower = this.layers.has(floor) ? floor : stand ?? ceil;
    const upper = lower === floor && ceil !== floor && this.layers.has(ceil) ? ceil : undefined;
    let upperAlpha = upper === undefined ? 0 : frac * fade;
    if (upper !== undefined && this.startup && !this.legacy &&
        !reduced && opacity === 1 && fade === 1) {
      // Cesium selects an alpha shader only for a drawn layer with 0 < alpha < 1.
      // An imperceptible bias warms the exact blend variant on the real startup
      // textures, including in Lite, before Play needs it.
      upperAlpha = Math.max(Number.EPSILON, Math.min(1 - Number.EPSILON, upperAlpha));
    }
    // Together the target pair contributes the fade weight over the fallback.
    const lowerAlpha = upperAlpha === 1 ? 1 : (opacity * fade - upperAlpha) / (1 - upperAlpha);
    const order: Cesium.ImageryLayer[] = [];
    for (const time of [this.lookAhead, fallback, lower, upper]) {
      if (time === undefined || (!active && !this.wanted.has(time))) continue;
      const layer = this.layers.get(time);
      if (layer && !order.includes(layer)) order.push(layer);
    }
    for (const [time, layer] of this.layers) {
      // Keep an invisible target attached to warm its Cesium imagery tiles.
      const show = order.includes(layer);
      if (layer.show !== show) {
        layer.show = show;
        changed = true;
      }
      if (show) {
        const alpha = time === fallback ? 1 : time === upper ? upperAlpha : time === lower ? lowerAlpha : 0;
        if (layer.alpha !== alpha) {
          layer.alpha = alpha;
          changed = true;
        }
      }
    }

    const imagery = this.viewer.imageryLayers;
    if (order.some((layer, index) => imagery.indexOf(layer) !== imagery.length - order.length + index)) {
      for (const layer of order) imagery.raiseToTop(layer);
      changed = true;
    }
    if (changed) requestFrame();
  }

  dispose() {
    this.disposed = true;
    window.clearTimeout(this.ensureTimer);
    if (this.arrivalFrame !== undefined) window.cancelAnimationFrame(this.arrivalFrame);
    this.ensureTimer = undefined;
    this.wanted.clear();
    if (!this.viewer.isDestroyed()) {
      for (const layer of this.layers.values()) this.viewer.imageryLayers.remove(layer, true);
    }
    this.layers.clear();
  }
}
