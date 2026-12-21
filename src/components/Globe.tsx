import type { Stop } from './LifeTrail';
import { detailSampler } from '../lib/adaptiveDetail';
import { formEarth } from '../lib/formation';
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { evidenceForBattle, evidenceForEvent, evidenceForSite, hoverEvidence } from '../lib/evidence';
import * as Cesium from 'cesium';
import { readableLabel } from '../lib/labelStyle';
// NOTE: Cesium's widget CSS is NOT imported here. vite-plugin-cesium already
// injects `<link href="cesium/Widgets/widgets.css">` into index.html, so
// importing it again would bundle a second ~30 KB copy into the app's main
// stylesheet (a duplicate download on every page load). Loading it only via the
// plugin keeps the critical CSS lean.
import type { AncientSite, Battle, PanelContent, TimelineEvent } from '../lib/types';
import { eventVisibleAt, EVENT_QUERY_SPAN } from '../lib/eventVisibility';
import { videoVisibleAt, type VideoPin } from '../lib/videos';
import { capitalAt, capitalChangeAt, cityProminence, isPlaceRow, pulseAt } from '../lib/capitals';
import { horizonTest, spreadPick } from '../lib/markerSpread';
import { yearToYearsBP, yearsBPToYear } from '../lib/timeScale';
import { globePinLayer } from '../lib/globeBattles';
import { setModelSolarLighting, loadGlobeModels, updateGlobeModelVisibility, reseatAll } from '../lib/globeModels';
import { loadSitePlans, updateSitePlanVisibility, isBuilderActive } from '../lib/sitePlanRender';
import { buildEventIndex } from '../lib/eventIndex';
import { withFocusedEvent } from '../lib/focusMarker';
import { siteToPanel, placeDossierPanel, battleToPanel, eventToPanel, BATTLE_FLY_ALTITUDE } from '../lib/panel';
import { siteIcon, eventIcon, videoIcon, capitalIcon, ICONS } from '../lib/markerIcons';
import { PaleoController } from './paleo';
import { SeaLevelController } from './seaLevel';
import { OceanDrainController } from './oceanDrain';
import { EclipseShadowController, type EclipseSweepState } from './eclipseShadow';
import { RiversController } from './rivers';
import { BordersController } from './borders';
import { CampaignController } from './campaign';
import { FaunaController, type FaunaEntry } from './fauna';
import { MigrationController, type MigrationSite } from './migration';
import { DisasterFx, CURATED_DISASTERS, CURATED_YEARS, disasterKindFor } from './disasterFx';
import { fetchNearbyHistory } from '../lib/liveFetch';
import { isPhone, renderTier } from '../lib/renderTier';
import { eventFlightSeconds, flightSeconds, globeEase, livingGlobeEnabled, reducedMotion } from '../lib/motion';
import { fpsTooLow, globeSettings, isLite, livingGlobeLimits, markSlowDevice, readLitePref } from '../lib/liteMode';
import { eventPasses } from '../lib/subLayers';
import type { CameraState } from '../lib/sceneState';
import {
  bindRenderLease,
  unbindRenderLease,
  requestFrame,
  nudgeFrames,
  onDemandRenderingEnabled,
  releaseBootLease,
  holdContinuousRender,
} from '../lib/renderLease';
import { watchGpuLoss, type GpuLossReason } from '../lib/gpuRecovery';
import { isSiteTwin } from '../lib/siteTwin';
import { warmGlobeShaders } from '../lib/shaderWarmup';
import { installHorizonCull } from '../lib/horizonCull';
import { ESRI_IMAGERY_URL, MISSING_TILE_PIXELS, esriMissingTileUrl } from '../lib/esriImagery';
import { BATTLE_LABEL_MAX_M, battlePinRange, battlePinShown } from '../lib/battlePins';

/** Markers clamped to terrain sit exactly on the depth surface, so the depth
 * test would bury them in the ground when viewed from above. Within this
 * camera distance (m) the test is skipped — close enough that a marker can
 * never be beyond the horizon, so far-side markers still hide correctly. */
const MARKER_DEPTH_TEST_DISTANCE = 1_000_000;

/** How many imported events show at once, capped per category so cities
 * (which have the most sitelinks) don't crowd out the rest. The caps grow as
 * the camera descends: from orbit only the world-famous; near street level,
 * everything we have. Index = zoom tier (0 orbit … 3 low). */
const EVENT_MAX_VISIBLE_BY_TIER = [34, 64, 100, 150];
const EVENT_PER_CATEGORY_BY_TIER = [10, 16, 25, 42];
// Cities and monuments get more room than the rest below orbit. They are SPREAD
// (see PLACE_MIN_SEPARATION_KM_BY_TIER), so extra slots fill the gaps rather
// than piling up. Measured 25 Sept 2026 over Europe at 2,500 km: capitals took
// 23 of the 25 city slots and only Munich and Istanbul were left for ordinary
// cities, though at that height the spacing had room for far more. Tier 0 is
// unchanged: the whole planet at once is meant to show only the famous.
const PLACE_PER_CATEGORY_BY_TIER = [10, 24, 40, 60];
/** A phone draws 60% as many markers: a smaller screen shows fewer anyway, and
 * every marker handed over is work for a phone CPU. 1 on a PC. */
// Lite mode (lib/liteMode — weak PCs and phones) halves them.
const LITE = isLite();
const LIVING_GLOBE = livingGlobeEnabled();
const LITE_SETTINGS = globeSettings(LITE);
const MARKER_SHARE = LITE ? LITE_SETTINGS.markerShare : isPhone() ? 0.6 : 1;
const markerCap = (n: number) => Math.max(4, Math.round(n * MARKER_SHARE));
// HOW FAR APART PLACE MARKERS PREFER TO SIT, in km, per zoom tier.
//
// Tier 0 is the whole planet in one view, where Paris and London are the same
// dot and spending two of ten slots on them costs the map Cairo and Delhi. As
// you zoom, the separation collapses and the neighbours come straight back.
// See lib/markerSpread.ts — this is the cure for "Europe looks crowded, while
// the rest of the world is bare".
const PLACE_MIN_SEPARATION_KM_BY_TIER = [1500, 600, 200, 50];
// A click this many pixels off a small island still names it (see the click
// handler). Capped, so a click in mid-ocean is not claimed by a distant coast.
const CLICK_SLOP_PX = 14;
const CLICK_SLOP_MAX_KM = 250;
// A coastal city can sit just outside a coarse island outline — Bridgetown
// against a nine-vertex Barbados. This lets it still count as that country's,
// and only when it falls inside NO polity, so it never crosses a land border.
const COASTAL_ALLOWANCE_KM = 30;
/** How empty a deep-zoomed view has to be before we ask Wikidata to fill it in
 * live. Below the lowest tier's marker budget on purpose: if the globe cannot
 * even fill a fraction of what it is allowed to draw here, it genuinely has
 * little to say about this place. */
const LIVE_LOOKUP_WHEN_FEWER_THAN = 12;
/** Reusable marker pool: only ever as many entities as can be shown at once
 * (max visible + focus + headroom), NOT one per import — so the globe's cost is
 * flat whether there are 2,000 events or 200,000. Assigned in the visibility
 * effect; the other 99% of imports stay as cheap plain data until shown. */
const EVENT_POOL_SIZE = 180;
/** First index in a startYear-sorted list whose year is >= target. */
function lowerBoundYear(list: TimelineEvent[], target: number): number {
  let lo = 0;
  let hi = list.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (list[mid].startYear < target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Camera height (m) → zoom tier 0..3. */
function zoomTierFor(height: number): number {
  if (height > 9_000_000) return 0;
  if (height > 3_500_000) return 1;
  if (height > 1_200_000) return 2;
  return 3;
}

/** Ease-out-back: a little overshoot so markers pop in with a bounce. */
function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

/** Pins on a phone. Sized for a desktop, they crowded a 390-px screen — Europe
 * at 2,500 km was more pin than map — so below 600 px every marker, and the
 * gap to its label, is drawn at 70% (the Captain's call, 26 Sept 2026). */
// REVISED the same day, on the Captain's screenshot: "icons all too small —
// double the size at least". Now keyed on the DEVICE (isPhone), not the page
// width: in Chrome's "Desktop site" mode a phone lays the page out ~980 px
// wide and shrinks it to fit, so a width test never fires and everything is
// drawn at desktop size and then shrunk. `zoomOut` undoes that shrink.
const zoomOut =
  typeof window !== 'undefined' && isPhone()
    ? Math.max(1, window.innerWidth / Math.min(window.screen.width, window.screen.height))
    : 1;
const PIN = isPhone() ? 1.4 * zoomOut : 1;

/** Lite mode's viewer settings (lib/liteMode): fewer pixels, coarser
 * terrain, and none of the per-pixel decoration — fog, atmosphere, the star
 * skybox, shadows. Safe to call on a live viewer. */
function applyLite(viewer: Cesium.Viewer): void {
  const g = globeSettings(true);
  viewer.resolutionScale = g.resolutionScale;
  viewer.targetFrameRate = 30;
  viewer.container.closest('.app')?.setAttribute('data-lite', '');
  viewer.scene.globe.maximumScreenSpaceError = g.maximumScreenSpaceError;
  viewer.scene.globe.showGroundAtmosphere = g.groundAtmosphere;
  viewer.shadows = g.shadows;
  if (viewer.scene.fog) viewer.scene.fog.enabled = g.fog;
  if (viewer.scene.skyAtmosphere) viewer.scene.skyAtmosphere.show = g.skyAtmosphere;
  if (viewer.scene.skyBox) viewer.scene.skyBox.show = g.skyBox;
  viewer.scene.requestRender();
}

/** Marker scale grows with fame, so Waterloo outranks a skirmish at a glance. */
function fameScale(notability: number | undefined, base: number): number {
  const t = Math.min(1, (notability ?? 0) / 350);
  return base * (0.8 + 0.55 * t);
}


/** Imperative handle so other components (panel, search) can move the camera. */
export interface GlobeHandle {
  flyTo: (lon: number, lat: number, altitude: number) => void;
  flyToEvent: (lon: number, lat: number) => void;
  /** Dive to a monument standing on the globe: oblique approach from the
   * south, framed by the monument's real width in metres. */
  /** pitchDeg: how steeply to look down (default 38, see monumentFit viewPitchFor). */
  flyToMonument: (lon: number, lat: number, widthM: number, pitchDeg?: number) => void;
  /** Weather & Sky dial: light the globe by the real sun at this solar time
   * (solar time at lonRef converts to UTC), or switch real lighting off. */
  setSunTime: (date: Date, solarHours: number, lonRef: number) => void;
  setSunLighting: (on: boolean) => void;
  /** Eclipse (queue item 9): paint the umbra/penumbra where they really fall at
   * this instant, or null to clear. Returns the ground point the shadow was
   * actually painted on — which is what the camera must be aimed at — or null
   * when no shadow touches Earth then. */
  setEclipseShadow: (date: Date | null) => { lon: number; lat: number } | null;
  /** How much of the sun is covered under the camera right now, 0..1. */
  eclipseObscurationHere: () => number;
  /** Watch the shadow cross its real path, ~30 s for the whole ground window. */
  playEclipse: (peak: Date, onTick: (s: EclipseSweepState) => void) => boolean;
  stopEclipse: () => void;
  /** Compass: current camera heading in degrees, and a swing back to north. */
  getHeading: () => number;
  /** Read the current view (position + heading + pitch) for a share link. */
  getCamera: () => CameraState | null;
  resetNorth: () => void;
  orbit: (degrees: number) => void;
  /** Sea level frame: manual sea in metres vs today (null = engine off). */
  setManualSea: (seaM: number | null) => void;
  /** Settings: keep a generous window of border frames on the GPU (fast travel)
   * or run lean on a constrained machine. */
  setGpuBorderCache: (on: boolean) => void;
  /** Freeze the current globe pixels for the Time Rift comparison overlay. */
  captureFrame: () => string | null;
  /** Recompute the open "on the map" dossier for the current year so its ruling
   * polity + flag follow the timeline instead of freezing at the clicked year. */
  /** `polityHint` names the country when the caller already knows it (a search
   * pick) and the border snapshot has not finished loading yet. The snapshot
   * wins whenever it can answer. */
  migrationPanel: (id: string) => Promise<PanelContent | undefined>;
  rebuildDossier: (lat: number, lon: number, polityHint?: string) => PanelContent;
}

interface GlobeProps {
  lifePath?: Stop[];
  /** Current position in time, in years before present. */
  intro?: { start: number } | null;
  paused?: boolean;
  onProgress?: (seconds: number) => void;
  endIntro?: () => void;
  currentYearsBP: number;
  timelinePlaying?: boolean;
  /** Time Rift freezes the camera so its captured left frame stays registered. */
  cameraLocked?: boolean;
  sites: AncientSite[];
  battles: Battle[];
  showSites: boolean;
  showBorders: boolean;
  /** Paint real flag artwork inside borders. */
  showFlags: boolean;
  showBattles: boolean;
  /**
   * A battle whose on-map reconstruction is staged. Its pin steps aside at
   * close range so it does not stand over the troops, and returns as soon as
   * the camera pulls back beyond the field.
   */
  stagedSceneBattleId?: string;
  showCampaigns: boolean;
  showFauna: boolean;
  /** Curated video pins — films about a place, shown while their subject is. */
  videos?: VideoPin[];
  showVideos?: boolean;
  onPickVideo?: (video: VideoPin) => void;
  /** Fade in the Ice Age exposed-shelf land bridges as the seas fall. */
  showSeaLevel: boolean;
  /** Draw the curated great rivers whose courses shifted over time. */
  showRivers: boolean;
  events: TimelineEvent[];
  /** Imported-event categories currently enabled in the Layers panel. */
  enabledEventCats: Set<string>;
  /** Sub-kinds switched off inside a layer (lib/subLayers). */
  offSubs: ReadonlySet<string>;
  /** When zoomed into the mural, the exact event ids it's showing (else null). */
  muralEventIds: string[] | null;
  /** A just-picked event whose marker must show even past the declutter caps. */
  focusEventId: string | null;
  /** The focused event itself — it may not be among `events` (a quiet one
   * picked from the search index), so the id alone can't find it. */
  focusEvent?: TimelineEvent | null;
  onSelect: (content: PanelContent) => void;
  /** Reports the current war-front-line moment (or null) for a banner. */
  onCampaignLabel: (label: string | null) => void;
  /** The graphics card reset (or the render loop threw): the globe cannot draw again. */
  onGraphicsLost?: (why: GpuLossReason) => void;
  /** Move the timeline to a clicked marker's date (globe → timeline sync). */
  onSeek: (yearsBP: number) => void;
  /** The dive: keep zooming onto a 3D-capable marker and this fires once so
   * the app can open its 3D scene. Re-arms when the camera climbs again. */
  onDive: (target: { kind: 'battle' | 'site' | 'event'; id: string }) => void;
  /** Reports the patch of Earth in view once zoomed toward a region (null at
   * orbit) — the timeline uses it to tell that region's own story. */
  onViewRegion: (rect: { w: number; s: number; e: number; n: number } | null, zoomTier?: number) => void;
  /** The ground point directly under the camera, at every height — which is
   * what "where am I looking?" means for the Sky and Weather dial. Distinct
   * from onViewRegion, whose centre degenerates to 0°N 0°E in orbit. */
  onViewCentre: (p: { lon: number; lat: number }) => void;
  /** From a shared "this moment" link: where to point the camera on load,
   * instead of the default whole-globe home view. */
  initialCamera?: CameraState | null;
}

/** Diving below this camera height (m) over a marker opens its 3D scene.
 * Generous: real scroll-wheel zooming decelerates near the ground, so a
 * too-low threshold is never crossed in practice. */
const DIVE_HEIGHT = 75_000;
/** …and climbing above this (m) re-arms the dive. */
const DIVE_REARM_HEIGHT = 250_000;
/** How close (degrees, ~50 km) the camera must be over the marker. */
const DIVE_RADIUS_DEG = 0.45;

/** Deep time (continents drifting) begins at 4 million years before present. */
const PALEO_MA = 4;

function removePin(viewer: Cesium.Viewer, pin: Cesium.Entity) {
  // Cesium keeps a child list independently of the viewer's entity collection.
  pin.parent = undefined;
  viewer.entities.remove(pin);
}

const Globe = forwardRef<GlobeHandle, GlobeProps>(function Globe(
  { lifePath, intro, paused, onProgress, endIntro, currentYearsBP, timelinePlaying = false, cameraLocked = false, sites, battles, stagedSceneBattleId, showSites, showBorders, showFlags, showBattles, showCampaigns, showFauna, videos = [], showVideos = true, onPickVideo, showSeaLevel, showRivers, events, enabledEventCats, offSubs, muralEventIds, focusEventId, focusEvent = null, onSelect, onCampaignLabel, onGraphicsLost, onSeek, onDive, onViewRegion, onViewCentre, initialCamera },
  ref,
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewerRef = useRef<Cesium.Viewer | null>(null);
  const cameraLockedRef = useRef(cameraLocked);
  cameraLockedRef.current = cameraLocked;
  const paleoRef = useRef<PaleoController | null>(null);
  const stopStartupWork = useRef<(() => void) | undefined>(undefined);
  const seaRef = useRef<SeaLevelController | null>(null);
  const oceanRef = useRef<OceanDrainController | null>(null);
  const eclipseRef = useRef<EclipseShadowController | null>(null);
  // While the manual Sea level frame is active it owns the water — the
  // timeline's ice-age overlay stands down until the frame lets go.
  const manualSeaActiveRef = useRef(false);
  const riversRef = useRef<RiversController | null>(null);
  /** Lite switched on mid-visit by the slow-start check (see below). */
  const liteLiveRef = useRef(false);
  const eventFlightActive = useRef(false);
  const setGlobeLighting = useRef<(solar: boolean) => void>(() => {});
  const bordersRef = useRef<BordersController | null>(null);
  const campaignRef = useRef<CampaignController | null>(null);
  const faunaRef = useRef<FaunaController | null>(null);
  const migrationRef = useRef<MigrationController | null>(null);
  const fxRef = useRef<DisasterFx | null>(null);
  /** Disasters already played this session (no reruns on every scrub-past). */
  const playedFxRef = useRef(new Set<string>());
  const onCampaignLabelRef = useRef(onCampaignLabel);
  onCampaignLabelRef.current = onCampaignLabel;
  const onGraphicsLostRef = useRef(onGraphicsLost);
  onGraphicsLostRef.current = onGraphicsLost;
  const polarCaps = useRef<Cesium.Primitive[]>([]);
  /** The modern-Earth imagery layers (Natural Earth fallback + sharp satellite). */
  const modernLayersRef = useRef<Cesium.ImageryLayer[]>([]);
  /** Real-elevation terrain, once loaded, and whether it is currently applied. */
  const terrainRef = useRef<{ provider: Cesium.TerrainProvider | null; active: boolean }>({
    provider: null,
    active: false,
  });
  const yearsBPRef = useRef(currentYearsBP);
  yearsBPRef.current = currentYearsBP;
  const entitiesRef = useRef<Map<string, Cesium.Entity>>(new Map());
  const battleEntitiesRef = useRef<Map<string, Cesium.Entity>>(new Map());
  const eventPoolRef = useRef<Cesium.Entity[]>([]);
  // Which event id currently owns which pooled marker, so a marker keeps its
  // slot (and stays put) as long as its event is on screen.
  const eventAssignRef = useRef<Map<string, Cesium.Entity>>(new Map());
  // Ids of imported events that duplicate a curated battle/site — hidden in the
  // overview, but still built so the zoomed-in mural can match every circle.
  const dupEventIdsRef = useRef<Set<string>>(new Set());
  // For each duplicate, WHICH curated marker replaces it — so the zoomed view
  // only hides the import while its curated twin is actually on screen.
  const dupTwinRef = useRef<Map<string, { kind: 'battle' | 'site'; id: string }>>(new Map());
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const onSeekRef = useRef(onSeek);
  onSeekRef.current = onSeek;
  const onDiveRef = useRef(onDive);
  onDiveRef.current = onDive;
  const onPickVideoRef = useRef(onPickVideo);
  onPickVideoRef.current = onPickVideo;
  /** One entity per curated video, keyed by video id. */
  const videoEntitiesRef = useRef<Map<string, Cesium.Entity>>(new Map());
  /** Bumped per empty-ground click, so a stale live-fetch can't repaint a newer dossier. */
  const dossierSeqRef = useRef(0);
  /** Markers for live-fetched finds — replaced whenever a new area is asked,
   * cleared when the camera leaves that area (anchor below). */
  const liveEntitiesRef = useRef<Map<string, Cesium.Entity>>(new Map());
  const liveAnchorRef = useRef<{ lat: number; lon: number } | null>(null);
  const onViewRegionRef = useRef(onViewRegion);
  onViewRegionRef.current = onViewRegion;
  const onViewCentreRef = useRef(onViewCentre);
  onViewCentreRef.current = onViewCentre;
  /** Last reported sub-camera point, so a still camera reports nothing. */
  const viewCentreKeyRef = useRef('');
  /** True after a dive fired; re-arms once the camera climbs back up. */
  const divedRef = useRef(false);
  const eventsRef = useRef(events);
  eventsRef.current = events;
  /** More markers reveal themselves as the camera descends. */
  const [zoomTier, setZoomTier] = useState(0);
  // Below ~400 km the world-scale paintings (borders fill, rivers, ice-age
  // seas, campaign strokes — all coarse full-globe textures) smear across
  // the ground and hide the terrain. They retire close-up.
  const [closeUp, setCloseUp] = useState(false);
  /** What the camera can see (degrees), so zooming into a region fills THAT
   * region with markers instead of spending the quota worldwide. */
  const [viewRect, setViewRect] = useState<{ w: number; s: number; e: number; n: number } | null>(
    null,
  );
  // Where the camera is, for the horizon test at orbital tiers. Rounded hard:
  // this drives the marker pick, and a value that changed on every drag frame
  // would re-pick constantly.
  const [camPoint, setCamPoint] = useState<{ lon: number; lat: number; height: number } | null>(null);
  const camPointKeyRef = useRef('');
  // The click tolerance an open dossier was created with (see the click handler).
  const dossierToleranceKmRef = useRef(0);
  const viewRectKeyRef = useRef('');

  // Tell the app what region we're looking at (null at orbit / whole globe).
  useEffect(() => {
    onViewRegionRef.current(zoomTier >= 1 ? viewRect : null, zoomTier);
  }, [zoomTier, viewRect]);

  // Crisp borders under zoom: the border engine re-rasterises the viewed
  // region at high resolution once the camera is properly down.
  useEffect(() => {
    bordersRef.current?.setDetailRegion(zoomTier >= 2 && viewRect ? viewRect : null);
  }, [zoomTier, viewRect]);

  /**
   * Linger deep over a region the globe has little to say about, and it quietly
   * asks Wikidata for that region's own history — Derbyshire summons its silk
   * mills, Greece its ancients. The per-area cache means each patch of Earth is
   * only ever asked once.
   *
   * IT NOW ONLY ASKS WHERE THE GLOBE IS ACTUALLY THIN, and that is a change of
   * behaviour worth explaining. This used to fire on EVERY deep zoom anywhere.
   * It was written when the dataset was 3,768 rows and almost anywhere you
   * looked was empty; there are now 23,000, and over Europe the globe already
   * has far more to show than this can add. So the call was being spent where
   * it was least needed — and being spent constantly, which is how it started
   * collecting HTTP 429s from a service that is free and that we are a guest of.
   *
   * Gating on what is genuinely in view keeps the magic exactly where the
   * Captain wants it: the bare parts of the map. Asia, Africa and South America
   * hold 11%, 7% and 3% of the pins, so those are the places a visitor lingers
   * over an empty coastline — and those are now the only places this fires.
   */
  useEffect(() => {
    if (zoomTier < 3 || !viewRect) return;
    const { w, s, e, n } = viewRect;
    const inside = (ev: TimelineEvent) =>
      ev.lat >= s && ev.lat <= n && (e >= w ? ev.lon >= w && ev.lon <= e : ev.lon >= w || ev.lon <= e);
    // Counting is cheap next to a network round trip, and we only need to know
    // whether it is thin — so stop as soon as it plainly is not.
    let held = 0;
    for (const ev of events) {
      if (inside(ev) && ++held >= LIVE_LOOKUP_WHEN_FEWER_THAN) break;
    }
    if (held >= LIVE_LOOKUP_WHEN_FEWER_THAN) return;
    const timer = window.setTimeout(() => {
      const lat = (viewRect.s + viewRect.n) / 2;
      const lon =
        viewRect.e >= viewRect.w
          ? (viewRect.w + viewRect.e) / 2
          : ((((viewRect.w + viewRect.e + 360) / 2 + 180) % 360) - 180);
      void fetchNearbyHistory(lat, lon).then((live) => spawnLiveMarkers(live, { lat, lon }));
    }, 1500);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoomTier, viewRect, events]);
  /**
   * VIDEO PINS. A film is a pin like anything else — it has a place, a date and
   * a reason for being there — so it belongs on the globe, not only in search.
   *
   * There are a handful of these, not thousands, so each gets its own entity
   * and is simply shown or hidden as the timeline moves: no pooling, no
   * per-tier budget, and deliberately OUTSIDE the event marker cull. A curated
   * video is a chosen thing and should not lose its slot to the twelfth-most
   * notable castle in view.
   */
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || viewer.isDestroyed()) return;
    const year = yearsBPToYear(currentYearsBP);
    const live = videoEntitiesRef.current;

    const ids = new Set(videos.map((v) => v.id));
    for (const [id, ent] of [...live]) {
      if (!ids.has(id)) {
        removePin(viewer, ent);
        live.delete(id);
      }
    }

    for (const v of videos) {
      const shouldShow = showVideos && videoVisibleAt(v, year);
      const ent = live.get(v.id);
      if (!ent) {
        if (!shouldShow) continue; // don't build it until it is wanted
        const created = viewer.entities.add({
          parent: globePinLayer(viewer),
          position: Cesium.Cartesian3.fromDegrees(v.lon, v.lat),
          show: false,
          billboard: {
            image: videoIcon(),
            scale: 0.46,
            verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
            // A video is pinned AT the thing it is about, so by design it lands
            // on top of that marker — the Picts film sits exactly on the Battle
            // of Dun Nechtain. Lifting it clear in screen space makes it read as
            // attached to its subject rather than as a badge that has eaten it.
            pixelOffset: new Cesium.Cartesian2(0, -30 * PIN),
            heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
            disableDepthTestDistance: MARKER_DEPTH_TEST_DISTANCE,
          },
          label: {
            text: v.title,
            font: '600 12px "Segoe UI", sans-serif',
            fillColor: Cesium.Color.WHITE,
            ...readableLabel(),
            verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
            pixelOffset: new Cesium.Cartesian2(0, -60 * PIN),
            distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 2_500_000),
            heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
            disableDepthTestDistance: MARKER_DEPTH_TEST_DISTANCE,
          },
        });
        const tagged = created as Cesium.Entity & { chronosVideo?: VideoPin; chronosScale?: number };
        tagged.chronosVideo = v;
        tagged.chronosScale = 0.46 * PIN;
        live.set(v.id, created);
        setShownPop(created, true);
        continue;
      }
      if (Boolean(ent.show) !== shouldShow) setShownPop(ent, shouldShow);
    }
  }, [videos, showVideos, currentYearsBP]);

  // Marker arrivals share one timer, which stops when the last marker settles.
  const popAnimsRef = useRef<Map<Cesium.Entity, { t0: number; base: number; fade: boolean }>>(new Map());
  const popTimerRef = useRef<number | null>(null);
  /** Capitals mid-handover. They breathe until the playhead moves on. */
  const pulsingRef = useRef<Set<Cesium.Entity>>(new Set());
  const pulseTimerRef = useRef<number | null>(null);

  /**
   * The handover glow.
   *
   * A slow scale breath rather than a flash: the globe already pops markers in
   * and flashes disasters, and a third kind of sudden movement would just read
   * as noise. Breathing says "still happening" for as long as the playhead
   * sits near the moment, which is what a handover is — a decade, not an
   * instant.
   *
   * Skipped entirely when the machine has asked for reduced motion.
   */
  useEffect(() => {
    if (LITE || typeof window === 'undefined') return;
    pulseTimerRef.current = window.setInterval(() => {
      const quiet = reducedMotion();
      const t = performance.now() / 900;
      for (const ent of pulsingRef.current) {
        const bb = ent.billboard as unknown as { scale: number } | undefined;
        const base = (ent as Cesium.Entity & { chronosScale?: number }).chronosScale;
        if (!bb || base === undefined || !ent.show) continue;
        // popIn owns the scale while a marker is arriving; leave it alone.
        if (popAnimsRef.current.has(ent)) continue;
        const scale = base * (quiet ? 1 : 1 + 0.16 * Math.sin(t));
        if (ent.billboard?.scale?.getValue() !== scale) bb.scale = scale;
      }
    }, 90);
    return () => {
      if (pulseTimerRef.current !== null) window.clearInterval(pulseTimerRef.current);
      pulseTimerRef.current = null;
    };
  }, []);

  /** Lite fades the icon at its final size, with no stagger or scale bounce. */
  const popIn = (entity: Cesium.Entity, delay = 0) => {
    const bb = entity.billboard;
    if (!bb) return;
    const base = (entity as Cesium.Entity & { chronosScale?: number }).chronosScale ?? 0.4;
    const fade = LITE || liteLiveRef.current;
    const still = reducedMotion();
    bb.scale = new Cesium.ConstantProperty(fade || still ? base : 0.01);
    if (fade) bb.color = new Cesium.ConstantProperty(Cesium.Color.WHITE.withAlpha(still ? 1 : 0.55));
    if (still) {
      requestFrame();
      return;
    }
    popAnimsRef.current.set(entity, { t0: performance.now() + (fade ? 0 : delay), base, fade });
    requestFrame();
    if (popTimerRef.current !== null) return;
    popTimerRef.current = window.setInterval(() => {
      const now = performance.now();
      const skipMotion = reducedMotion();
      let changed = false;
      for (const [ent, a] of popAnimsRef.current) {
        const billboard = ent.billboard;
        if (!billboard || !ent.show) {
          popAnimsRef.current.delete(ent);
          continue;
        }
        const t = skipMotion ? 1 : (now - a.t0) / (a.fade ? 120 : 340);
        if (t < 0) continue;
        if (a.fade) {
          (billboard.color as Cesium.ConstantProperty).setValue(
            Cesium.Color.WHITE.withAlpha(0.55 + 0.45 * globeEase(t)),
          );
        } else {
          (billboard.scale as Cesium.ConstantProperty).setValue(
            t >= 1 ? a.base : Math.max(0.01, a.base * easeOutBack(t)),
          );
        }
        changed = true;
        if (t >= 1) popAnimsRef.current.delete(ent);
      }
      if (changed) requestFrame();
      if (popAnimsRef.current.size === 0 && popTimerRef.current !== null) {
        window.clearInterval(popTimerRef.current);
        popTimerRef.current = null;
      }
    }, fade ? 40 : 33);
  };

  /** Live-fetched finds become globe markers in the house style — category
   * badge, fame-sized, cascading pop-in. Replaces the previous live batch. */
  const spawnLiveMarkers = (live: TimelineEvent[], anchor: { lat: number; lon: number }) => {
    const viewer = viewerRef.current;
    if (!viewer || viewer.isDestroyed() || live.length === 0) return;
    const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
    const have = new Set(eventsRef.current.map((e) => norm(e.name)));
    const fresh = live.filter((ev) => !have.has(norm(ev.name)));
    if (fresh.length === 0) return;
    for (const old of liveEntitiesRef.current.values()) removePin(viewer, old);
    liveEntitiesRef.current.clear();
    liveAnchorRef.current = anchor;
    let order = 0;
    for (const ev of fresh) {
      const scale = fameScale(ev.notability, 0.4);
      const entity = viewer.entities.add({
        parent: globePinLayer(viewer),
        position: Cesium.Cartesian3.fromDegrees(ev.lon, ev.lat),
        show: false,
        billboard: {
          image: eventIcon(ev.category),
          scale,
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          disableDepthTestDistance: MARKER_DEPTH_TEST_DISTANCE,
        },
        label: {
          text: ev.name,
          font: '600 12px "Segoe UI", sans-serif',
          fillColor: Cesium.Color.WHITE,
          ...readableLabel(),
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          pixelOffset: new Cesium.Cartesian2(0, -28 * PIN),
          distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 1_500_000),
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          disableDepthTestDistance: MARKER_DEPTH_TEST_DISTANCE,
        },
      });
      const tagged = entity as Cesium.Entity & { chronosEvent?: TimelineEvent; chronosScale?: number };
      tagged.chronosEvent = ev;
      tagged.chronosScale = scale * PIN;
      setShownPop(entity, true, Math.min(order * 70, 900));
      order++;
      liveEntitiesRef.current.set(ev.id, entity);
    }
  };

  /** Show/hide a marker; a fresh appearance pops in instead of just blinking on.
   * Returns true when the marker newly appeared (so callers can stagger). */
  const setShownPop = (entity: Cesium.Entity, show: boolean, delay = 0): boolean => {
    if (show && !entity.show) {
      entity.show = true;
      popIn(entity, delay);
      return true;
    }
    if (!show && entity.show) entity.show = false;
    return false;
  };

  const flyTo = (lon: number, lat: number, height: number) => {
    if (cameraLockedRef.current) return;
    viewerRef.current?.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(lon, lat, height),
      duration: flightSeconds(2),
    });
  };

  const flyToEvent = (lon: number, lat: number) => {
    const viewer = viewerRef.current;
    if (cameraLockedRef.current || !viewer || viewer.isDestroyed()) return;
    if (!LIVING_GLOBE) {
      flyTo(lon, lat, 600_000);
      return;
    }

    const { camera, scene } = viewer;
    const lite = LITE || liteLiveRef.current;
    const destination = Cesium.Cartesian3.fromDegrees(lon, lat, 600_000);
    const angle = Cesium.Cartesian3.angleBetween(camera.positionWC, destination);
    const duration = eventFlightSeconds(angle, lite, reducedMotion());
    camera.cancelFlight();
    eventFlightActive.current = duration > 0;
    const finish = () => {
      eventFlightActive.current = false;
      scene.requestRender();
    };
    camera.flyTo({
      destination,
      duration,
      easingFunction: lite ? Cesium.EasingFunction.QUADRATIC_OUT : globeEase,
      // Avoid a high orbital arc on close targets or in lite mode.
      maximumHeight: lite || angle < Math.PI / 6
        ? Math.max(camera.positionCartographic.height, 600_000) : undefined,
      complete: finish,
      cancel: finish,
    });
    scene.requestRender();
  };

  useEffect(() => {
    if (cameraLocked && eventFlightActive.current) viewerRef.current?.camera.cancelFlight();
  }, [cameraLocked]);

  const flyToMonument = (lon: number, lat: number, widthM: number, pitchDeg = 38) => {
    const viewer = viewerRef.current;
    if (cameraLockedRef.current || !viewer) return;
    // Dress the ground as early as possible: preload neighbouring tiles and
    // keep more of them cached so revisits arrive fully dressed.
    viewer.scene.globe.preloadSiblings = true;
    viewer.scene.globe.tileCacheSize = 400;
    // Stand off to the south and look north-down at the site, close enough
    // that the model fills the view but stays inside its reveal distance.
    const dist = Math.min(60_000, Math.max(600, widthM * 5));
    // The default 38-degree dive stands dist * 0.9 south, dist * 0.75 up. A
    // steeper pitch keeps the same slant distance and swings the camera up
    // over the site, so it looks down into it (Peveril Castle's roofless keep).
    const steep = pitchDeg !== 38;
    const slant = Math.hypot(0.9, 0.75) * dist;
    const pitch = Cesium.Math.toRadians(pitchDeg);
    const south = steep ? slant * Math.cos(pitch) : dist * 0.9;
    const up = steep ? slant * Math.sin(pitch) : dist * 0.75;
    const offsetLat = lat - south / 111_000;
    // TWO-STAGE DIVE: sprint to a spot high above the target first — the
    // camera is over the destination within a second, so its imagery starts
    // streaming immediately — then make the slow oblique descent onto
    // ground that is already dressing itself.
    viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(lon, lat, Math.max(dist * 8, 60_000)),
      duration: flightSeconds(1.3),
      complete: () => {
        viewer.camera.flyTo({
          destination: Cesium.Cartesian3.fromDegrees(lon, offsetLat, up),
          orientation: { heading: 0, pitch: -pitch, roll: 0 },
          duration: flightSeconds(2.4),
        });
      },
    });
  };

  const setSunLighting = (on: boolean) => {
    const viewer = viewerRef.current;
    if (!viewer || viewer.isDestroyed()) return;
    setGlobeLighting.current(on);
    viewer.scene.requestRender();
  };

  const setSunTime = (date: Date, solarHours: number, lonRef: number) => {
    const viewer = viewerRef.current;
    if (!viewer || viewer.isDestroyed()) return;
    setGlobeLighting.current(true);
    // Solar time at the reference longitude → UTC: the sun is overhead at
    // solar noon, and each 15° of longitude is an hour.
    const utcMs =
      Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) +
      (solarHours - lonRef / 15) * 3_600_000;
    viewer.clock.currentTime = Cesium.JulianDate.fromDate(new Date(utcMs));
    viewer.clock.shouldAnimate = false;
    viewer.scene.requestRender();
  };

  /**
   * Paint the moon's shadow for an instant (null clears it). The date is a real
   * UTC moment — the eclipse's own clock, not the dial's day-of-year.
   */
  const setEclipseShadow = (date: Date | null) => {
    const s = eclipseRef.current?.show(date) ?? null;
    return s ? { lon: s.lon, lat: s.lat } : null;
  };

  /** How much of the sun is covered under the camera right now, 0..1. */
  const eclipseObscurationHere = () => eclipseRef.current?.obscurationHere() ?? 0;

  /** Run the shadow across its real corridor in ~30 s. */
  const playEclipse = (peak: Date, onTick: (s: EclipseSweepState) => void) =>
    eclipseRef.current?.play(peak, onTick) ?? false;

  const stopEclipse = () => {
    eclipseRef.current?.stop();
    eclipseRef.current?.show(null);
  };

  const getHeading = () => {
    const viewer = viewerRef.current;
    return viewer && !viewer.isDestroyed() ? Cesium.Math.toDegrees(viewer.camera.heading) : 0;
  };

  /** Read the current view for a "share this moment" link (null if no viewer). */
  const getCamera = (): CameraState | null => {
    const viewer = viewerRef.current;
    if (!viewer || viewer.isDestroyed()) return null;
    const cam = viewer.camera;
    const carto = cam.positionCartographic;
    return {
      lon: Cesium.Math.toDegrees(carto.longitude),
      lat: Cesium.Math.toDegrees(carto.latitude),
      height: carto.height,
      heading: Cesium.Math.toDegrees(cam.heading),
      pitch: Cesium.Math.toDegrees(cam.pitch),
    };
  };

  const orbit = (degrees: number) => {
    const viewer = viewerRef.current;
    if (!viewer || viewer.isDestroyed() || cameraLockedRef.current) return;
    viewer.camera.cancelFlight();
    viewer.camera.rotateLeft(Cesium.Math.toRadians(degrees));
    viewer.scene.requestRender();
  };

  const resetNorth = () => {
    const viewer = viewerRef.current;
    if (!viewer || viewer.isDestroyed() || cameraLockedRef.current) return;
    const c = viewer.camera.positionCartographic;
    viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromRadians(c.longitude, c.latitude, c.height),
      orientation: { heading: 0, pitch: viewer.camera.pitch, roll: 0 },
      duration: flightSeconds(0.8),
    });
  };

  const captureFrame = (): string | null => {
    const viewer = viewerRef.current;
    if (!viewer || viewer.isDestroyed()) return null;
    try {
      // Cesium normally renders on demand. Force one synchronous frame so the
      // canvas is populated immediately before it is copied.
      viewer.scene.render();
      return viewer.scene.canvas.toDataURL('image/jpeg', 0.9);
    } catch {
      // A third-party imagery provider can make a WebGL canvas non-exportable.
      // Compare mode degrades cleanly instead of breaking the rest of the app.
      return null;
    }
  };

  /** Real mountains only make sense on the modern Earth — deep time (drifting
   * continents) goes back to the smooth ellipsoid, since today's mountain
   * ranges did not exist yet. */
  const applyTerrain = (on: boolean) => {
    const viewer = viewerRef.current;
    const t = terrainRef.current;
    if (!viewer || viewer.isDestroyed() || !t.provider || t.active === on) return;
    t.active = on;
    viewer.terrainProvider = on ? t.provider : new Cesium.EllipsoidTerrainProvider();
    // The ground just moved — re-seat every monument or they keep the OLD
    // ground's height and float ("raised into the heavens", daylight cut).
    reseatAll();
  };

  // The Sea level frame's hand on the water: metres vs today, null = off.
  const setManualSea = (seaM: number | null) => {
    oceanRef.current?.update(seaM);
    // The manual sea replaces the ice-age overlay while it holds the tiller.
    manualSeaActiveRef.current = seaM !== null && seaM !== 0;
  };

  // Rebuild the "on the map" place+time dossier for the CURRENT timeline year.
  // The click handler below builds it once at click time; App calls this as the
  // years scrub so the ruling polity, its flag and the era's nearby events
  // follow history — otherwise the flag "sticks" at whatever year you clicked.
  // Local only (no live Wikidata fetch — that stays on the fresh click). Mirrors
  // the click handler's dossier build; keep the two in step.
  const rebuildDossier = (lat: number, lon: number, polityHint?: string): PanelContent => {
    const year = Math.round(yearsBPToYear(yearsBPRef.current));
    // The same tolerance the original click used, or a dossier opened on
    // Barbados would lose its name the moment the timeline moved.
    const hit =
      bordersRef.current?.hitTest(lon, lat, dossierToleranceKmRef.current) ??
      (polityHint ? { name: polityHint, year } : null);
    const box = eventsRef.current.filter(
      (e) => !dupEventIdsRef.current.has(e.id) && Math.abs(e.lat - lat) < 7 && Math.abs(e.lon - lon) < 9,
    );
    const candidates = hit
      ? box.filter((e) => bordersRef.current?.hitTest(e.lon, e.lat, COASTAL_ALLOWANCE_KM)?.name === hit.name)
      : box.filter((e) => Math.abs(e.startYear - year) <= 150);
    const nearby = candidates
      .sort((a, b) => {
        const dt = Math.abs(a.startYear - year) - Math.abs(b.startYear - year);
        return dt !== 0 ? dt : (b.notability ?? 0) - (a.notability ?? 0);
      })
      .slice(0, 7);
    const openEvent = (ev: TimelineEvent) => {
      onSelectRef.current(eventToPanel(ev));
      onSeekRef.current(yearToYearsBP(ev.startYear));
      flyToEvent(ev.lon, ev.lat);
    };
    return placeDossierPanel(lat, lon, year, hit?.name, nearby, openEvent);
  };

  // One setting governs every historical imagery layer that caches on the GPU:
  // the border frames and the continental-drift epochs.
  const setGpuBorderCache = (on: boolean) => {
    bordersRef.current?.setGpuCache(on);
    paleoRef.current?.setGpuCache(on);
  };

  useImperativeHandle(ref, () => ({ migrationPanel: async (id: string) => migrationRef.current?.panelById(id, yearsBPRef.current), flyTo, flyToEvent, flyToMonument, setSunTime, setSunLighting, getHeading, getCamera, resetNorth, orbit, setManualSea, captureFrame, rebuildDossier, setGpuBorderCache, setEclipseShadow, eclipseObscurationHere, playEclipse, stopEclipse }));

  // --- Create the viewer once. -------------------------------------------
  useEffect(() => {
    if (!containerRef.current) return;

    const viewer = new Cesium.Viewer(containerRef.current, {
      baseLayer: Cesium.ImageryLayer.fromProviderAsync(
        Cesium.TileMapServiceImageryProvider.fromUrl(
          Cesium.buildModuleUrl('Assets/Textures/NaturalEarthII'),
        ),
        {},
      ),
      baseLayerPicker: false,
      geocoder: false,
      timeline: false,
      animation: false,
      homeButton: false,
      sceneModePicker: false,
      navigationHelpButton: false,
      fullscreenButton: false,
      selectionIndicator: false,
      infoBox: false,
      // ALWAYS start continuous, whatever the preference. The one real hazard
      // of render-on-demand is at boot: Cesium asks for terrain and imagery
      // tiles DURING render passes, so a globe that isn't being drawn never
      // asks for the tiles it needs in order to be drawn, and the visitor gets
      // a star field with no Earth. Drawing normally until the globe has
      // actually loaded makes that impossible; the switch to on-demand happens
      // below, once `tilesLoaded` says the Earth is really there.
      requestRenderMode: false,
      maximumRenderTimeChange: Infinity,
    });
    // Torn down with the viewer — see the render-mode handover below.
    let cleanupRenderMode: (() => void) | undefined;
    bindRenderLease(viewer.scene);
    // A driver reset leaves the canvas dead with no error — see gpuRecovery.
    const stopGpuWatch = watchGpuLoss(viewer.scene, (why) => onGraphicsLostRef.current?.(why));
    // The opening frames: base imagery, terrain and the first data all arrive
    // asynchronously over the first few seconds, and under render-on-demand a
    // globe nobody has asked to be drawn is simply black.
    nudgeFrames(6000);
    // Terrain and imagery tiles are REQUESTED during render passes, so a globe
    // that is not being drawn never asks for the tiles it needs to be drawn —
    // it starves itself, and you get a star field with no Earth in front of it
    // (seen live, 2026-07-20). While tiles are in flight, keep drawing; when
    // the queue drains, fall silent again.
    viewer.scene.globe.tileLoadProgressEvent.addEventListener((pending: number) => {
      if (pending > 0) nudgeFrames(700);
    });

    // THE HANDOVER: draw normally until the Earth is genuinely on screen, then
    // — if the visitor wants it — stop redrawing sixty times a second for a
    // globe that is sitting still. Cesium redrawing forever is this app's
    // single biggest cost on an old laptop ("basically unusable", a reviewer,
    // 2026-07-30), but a black globe would be far worse than a slow one, so
    // the saving is only taken once there is something to save.
    // Lite mode always takes the saving; elsewhere the Settings switch decides.
    if (onDemandRenderingEnabled() || (LITE && LITE_SETTINGS.requestRenderMode)) {
      let settled = false;
      const goOnDemand = () => {
        if (settled || viewer.isDestroyed()) return;
        if (!viewer.scene.globe.tilesLoaded) return; // still dressing — wait
        settled = true;
        releaseBootLease();
      };
      // Poll rather than trust one event: tilesLoaded flickers as the camera
      // settles, and we only want the handover after it has genuinely stuck.
      const settleTimer = window.setInterval(() => {
        goOnDemand();
        if (settled) window.clearInterval(settleTimer);
      }, 1000);
      // Belt and braces — hand over regardless after 20s, so a permanently
      // half-loaded globe (offline, blocked tiles) doesn't burn the CPU for
      // the whole visit.
      const failsafe = window.setTimeout(() => {
        if (!settled && !viewer.isDestroyed()) {
          settled = true;
          window.clearInterval(settleTimer);
          releaseBootLease();
        }
      }, 20_000);
      cleanupRenderMode = () => {
        window.clearInterval(settleTimer);
        window.clearTimeout(failsafe);
      };
    }

    // On a machine without a graphics card every pixel is drawn on the CPU, so
    // buy back the fill rate: render below native resolution (the globe is a
    // smooth-shaded sphere and barely shows it) and let terrain be coarser.
    const lightweight = renderTier() === 'software';
    if (lightweight) {
      viewer.resolutionScale = 0.75;
      viewer.scene.globe.maximumScreenSpaceError = 4; // default 2 — a quarter of the tiles
      viewer.scene.globe.showGroundAtmosphere = false;
      // The star field is Cesium's Tycho catalogue skybox: six JPEGs, about
      // 700 KB, downloaded on every cold start and re-drawn behind the globe
      // every frame. It is pure decoration, and on a CPU renderer it is
      // decoration paid for in the frames the visitor actually wants. Plain
      // black space behind the Earth reads perfectly well.
      if (viewer.scene.skyBox) viewer.scene.skyBox.show = false;
      if (viewer.scene.skyAtmosphere) viewer.scene.skyAtmosphere.show = false;
    }

    // A PHONE (lib/renderTier isPhone) keeps full resolution — a sharp screen
    // shows a scaled-down globe at once — but drops the decoration a desktop
    // can afford: the star skybox (~700 KB and a pass every frame), fog and
    // the ground glow (per-pixel), and some terrain detail. PCs never match.
    if (isPhone()) {
      if (viewer.scene.skyBox) viewer.scene.skyBox.show = false;
      if (viewer.scene.fog) viewer.scene.fog.enabled = false;
      viewer.scene.globe.showGroundAtmosphere = false;
      viewer.scene.globe.maximumScreenSpaceError = 3; // default 2
    }

    const globe = viewer.scene.globe;
    const originalShadowDarkness = globe.vertexShadowDarkness;
    const originalFadeIn = globe.lightingFadeInDistance;
    let solarLighting = false;
    setGlobeLighting.current = (solar) => {
      solarLighting = solar;
      setModelSolarLighting(viewer, solar);
      const softLight = LIVING_GLOBE && !solar && !LITE && !liteLiveRef.current &&
        !lightweight && !isPhone();
      globe.enableLighting = solar || softLight;
      globe.vertexShadowDarkness = softLight ? livingGlobeLimits.minimumLight : originalShadowDarkness;
      // Cesium uses the distance fade for ellipsoid tiles without vertex normals.
      globe.lightingFadeInDistance = softLight ? 4 * originalFadeIn : originalFadeIn;
    };
    setGlobeLighting.current(false);
    if (LIVING_GLOBE && !LITE && !lightweight && !isPhone() && viewer.scene.skyAtmosphere) {
      viewer.scene.skyAtmosphere.saturationShift = livingGlobeLimits.skySaturationShift;
      viewer.scene.skyAtmosphere.brightnessShift = livingGlobeLimits.skyBrightnessShift;
    }
    // Bare globe (imagery not yet streamed) reads as DESERT, not ocean —
    // Cesium's default blue base was hiding the ground under Giza whenever
    // tiles lagged, and blue-under-pyramids reads as "sea", not "loading".
    viewer.scene.globe.baseColor = Cesium.Color.fromCssColorString('#8a7d63');
    // Atmosphere and fog are per-pixel work, and the first thing to go when
    // there is no graphics card to do it on.
    if (viewer.scene.skyAtmosphere) viewer.scene.skyAtmosphere.show = !lightweight;
    if (viewer.scene.fog) viewer.scene.fog.enabled = !lightweight && !isPhone();
    if (LITE) applyLite(viewer);

    // Measure actual render throughput in Auto. On-demand may already
    // have stopped drawing a still globe when the sample starts.
    let stopDetail: (() => void) | undefined;
    let stopFpsProbe: (() => void) | undefined;
    if (!LITE && readLitePref() === 'auto' && typeof document !== 'undefined') {
      let frames = 0;
      let sampleStart = 0;
      let finishTimer: number | undefined;
      let releaseProbe: (() => void) | undefined;
      let voided = document.visibilityState !== 'visible';
      const onFrame = () => { if (releaseProbe) frames++; };
      const onVis = () => { if (document.visibilityState !== 'visible') voided = true; };
      viewer.scene.postRender.addEventListener(onFrame);
      document.addEventListener('visibilitychange', onVis);
      const startTimer = window.setTimeout(() => {
        if (voided || viewer.isDestroyed()) {
          stopFpsProbe?.();
          return;
        }
        sampleStart = performance.now();
        releaseProbe = holdContinuousRender();
        finishTimer = window.setTimeout(() => {
          const fps = frames * 1000 / (performance.now() - sampleStart);
          stopFpsProbe?.();
          if (viewer.isDestroyed()) return;
          if (voided || !fpsTooLow(fps)) {
            const sample = detailSampler(viewer.resolutionScale);
            stopDetail = viewer.scene.postRender.addEventListener(() => {
              const scale = sample(performance.now(), !document.hidden);
              if (scale !== undefined) viewer.resolutionScale = scale;
            });
            return;
          }
          markSlowDevice();
          applyLite(viewer);
          liteLiveRef.current = true;
          useRenderDrivenCameraChecks();
          if (pulseTimerRef.current !== null) {
            window.clearInterval(pulseTimerRef.current);
            pulseTimerRef.current = null;
          }
          for (const entity of pulsingRef.current) {
            const base = (entity as Cesium.Entity & { chronosScale?: number }).chronosScale;
            if (entity.billboard && base !== undefined) entity.billboard.scale = new Cesium.ConstantProperty(base);
          }
          pulsingRef.current.clear();
          setGlobeLighting.current(solarLighting);
          paleoRef.current?.setLite();
          riversRef.current?.update(0, false);
        }, 4000);
      }, 2000);
      stopFpsProbe = () => {
        window.clearTimeout(startTimer);
        window.clearTimeout(finishTimer);
        releaseProbe?.();
        releaseProbe = undefined;
        if (!viewer.isDestroyed()) viewer.scene.postRender.removeEventListener(onFrame);
        document.removeEventListener('visibilitychange', onVis);
        stopFpsProbe = undefined;
      };
    }
    (viewer.cesiumWidget.creditContainer as HTMLElement).style.display = 'none';

    // Natural Earth (bundled, low-res) stays as an offline fallback at the
    // bottom. On top we add sharp Esri satellite imagery so flying down to a
    // battle stays crisp instead of blurry. If Esri can't load (offline), the
    // Natural Earth layer underneath still shows.
    const naturalEarth = viewer.imageryLayers.get(0);
    const satellite = Cesium.ImageryLayer.fromProviderAsync(
      Promise.resolve(
        new Cesium.UrlTemplateImageryProvider({
          url: ESRI_IMAGERY_URL,
          maximumLevel: 18,
          // Esri answers "no imagery here" (rural Nazca, jungle) with a grey
          // 200-OK placeholder tile. Discard those so Cesium overzooms the
          // last real parent level instead of greying out landmark close-ups.
          tileDiscardPolicy: new Cesium.DiscardMissingTileImagePolicy({
            missingImageUrl: esriMissingTileUrl(18),
            pixelsToCheck: MISSING_TILE_PIXELS.map(([x, y]) => new Cesium.Cartesian2(x, y)),
            disableCheckIfAllPixelsAreTransparent: true,
          }),
          credit: 'Imagery © Esri, Maxar, Earthstar Geographics',
        }),
      ),
      {},
    );
    viewer.imageryLayers.add(satellite);
    modernLayersRef.current = [naturalEarth, satellite];

    // The satellite tiles are Web-Mercator and stop at ±85° — cap both poles
    // with soft-edged ice so the planet doesn't have holes drilled through it.
    // Registered as modern layers so deep time (drifted continents) hides them.
    {
      // SOLID ice, no gradient — a fade rendered inverted on the first try
      // (glowing rim, black pole). Plain and opaque cannot be upside-down.
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 64;
      const g = c.getContext('2d')!;
      g.fillStyle = '#e7edf1';
      g.fillRect(0, 0, 64, 64);
      const capUrl = c.toDataURL('image/png');
      const addCap = (s: number, n: number) =>
        Cesium.SingleTileImageryProvider.fromUrl(capUrl, {
          rectangle: Cesium.Rectangle.fromDegrees(-180, s, 180, n),
        })
          .then((provider) => {
            if (viewer.isDestroyed()) return;
            const layer = viewer.imageryLayers.addImageryProvider(provider);
            modernLayersRef.current.push(layer);
            paleoRef.current?.update(yearsBPRef.current / 1_000_000, modernLayersRef.current);
            nudgeFrames();
          })
          .catch(() => {});
      void addCap(82.5, 90);
      void addCap(-90, -82.5);

      // The imagery caps can only paint geometry that EXISTS — the ArcGIS
      // terrain is Web-Mercator, so above ~85 deg there is no globe surface
      // at all. Attempt 2 (a camera-facing billboard) depth-fought the
      // terrain rim. Attempt 3: REAL geometry — a flattened ice dome
      // (synchronous Primitive; async ones crash in this build) sunk into
      // each pole: rim hides under the terrain that exists below 85 deg,
      // cap fills the void correctly from every camera angle.
      const capGeometry = new Cesium.EllipsoidGeometry({
        radii: new Cesium.Cartesian3(680_000, 680_000, 60_000),
        vertexFormat: Cesium.PerInstanceColorAppearance.VERTEX_FORMAT,
      });
      polarCaps.current = [];
      for (const lat of [89.999, -89.999]) {
        const center = Cesium.Cartesian3.fromDegrees(0, lat, -20_000);
        polarCaps.current.push(viewer.scene.primitives.add(
          new Cesium.Primitive({
            geometryInstances: new Cesium.GeometryInstance({
              geometry: capGeometry,
              modelMatrix: Cesium.Transforms.eastNorthUpToFixedFrame(center),
              attributes: {
                color: Cesium.ColorGeometryInstanceAttribute.fromColor(
                  Cesium.Color.fromCssColorString('#e7edf1'),
                ),
              },
            }),
            appearance: new Cesium.PerInstanceColorAppearance({ flat: true, closed: true }),
            asynchronous: false, // sync — the async path is unreliable here
          }),
        ));
      }
    }

    // Real mountains and valleys: keyless Esri world-elevation terrain. If it
    // can't load (offline), the globe simply stays smooth — everything else
    // keeps working on the ellipsoid.
    Cesium.ArcGISTiledElevationTerrainProvider.fromUrl(
      'https://elevation3d.arcgis.com/arcgis/rest/services/WorldElevation3D/Terrain3D/ImageServer',
    )
      .then((terrain) => {
        if (viewer.isDestroyed()) return;
        terrainRef.current.provider = terrain;
        applyTerrain(yearsBPRef.current / 1_000_000 < PALEO_MA);
      })
      .catch(() => {
        /* offline — keep the smooth ellipsoid globe */
      });

    paleoRef.current = new PaleoController(viewer, import.meta.env.BASE_URL, LITE || lightweight);
    seaRef.current = new SeaLevelController(viewer);
    oceanRef.current = new OceanDrainController(viewer);
    eclipseRef.current = new EclipseShadowController(viewer);
    riversRef.current = new RiversController(viewer);
    bordersRef.current = new BordersController(viewer, import.meta.env.BASE_URL);
    // Labels and pins past the horizon hide instead of drawing through the Earth.
    const stopHorizonCull = installHorizonCull(viewer);
    // After the first paint has long settled, quietly download every border
    // frame's geojson (~8 MB over ~10s, one file at a time) so time-travel in
    // EITHER direction never waits on the network — only the quick rasterise.
    const warmTimer = window.setTimeout(() => bordersRef.current?.warmAllFrames(), 8000);
    // Paleo warms its real imagery pair. Keep the existing general shader
    // warm-up for other views separate from the Auto FPS probe and from Play.
    const shaderWarmup = new AbortController();
    const shaderTimer = window.setTimeout(() => {
      if (LITE || liteLiveRef.current || lightweight || isPhone() ||
          stopFpsProbe || !viewer.scene.globe.tilesLoaded ||
          (LIVING_GLOBE && yearsBPRef.current >= PALEO_MA * 1_000_000)) return;
      void warmGlobeShaders(viewer, shaderWarmup.signal).then((result) => {
        (window as unknown as { __shaderWarm?: unknown }).__shaderWarm = result;
      });
    }, 6500);
    const stopWarming = () => {
      window.clearTimeout(shaderTimer);
      shaderWarmup.abort();
    };
    stopStartupWork.current = () => {
      stopFpsProbe?.();
      stopWarming();
    };
    fxRef.current = new DisasterFx(viewer, containerRef.current ?? undefined);
    campaignRef.current = new CampaignController(viewer, import.meta.env.BASE_URL);
    campaignRef.current.onActiveLabel = (label) => onCampaignLabelRef.current(label);
    faunaRef.current = new FaunaController(viewer, import.meta.env.BASE_URL);
    migrationRef.current = new MigrationController(viewer, import.meta.env.BASE_URL);
    if (import.meta.env.DEV) {
      const w = window as unknown as {
        __viewer?: Cesium.Viewer;
        __Cesium?: typeof Cesium;
        __borders?: BordersController | null;
        __fx?: DisasterFx | null;
        __paleo?: PaleoController | null;
      };
      w.__viewer = viewer;
      w.__Cesium = Cesium;
      w.__borders = bordersRef.current;
      w.__fx = fxRef.current;
      w.__paleo = paleoRef.current;
    }

    if (initialCamera) {
      // A shared "this moment" link: drop straight to the saved view (instant,
      // no swoop — the year and layers are already being restored too).
      viewer.camera.setView({
        destination: Cesium.Cartesian3.fromDegrees(
          initialCamera.lon,
          initialCamera.lat,
          initialCamera.height,
        ),
        orientation: {
          heading: Cesium.Math.toRadians(initialCamera.heading),
          pitch: Cesium.Math.toRadians(initialCamera.pitch),
          roll: 0,
        },
      });
    } else {
      viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(10, 25, 24_000_000),
        duration: 0,
      });
    }

    // Descending reveals more history: watch the camera height and bucket it
    // into tiers that widen the event caps. Camera.changed does not fire
    // reliably in this build, so Lite schedules checks from rendered frames.
    // Tiny always-on probe so live deployments stay diagnosable (the full dev
    // handles are stripped from production builds).
    (window as unknown as { __chronosCam?: () => { height: number; lon: number; lat: number } }).__chronosCam =
      () => {
        const c = viewer.camera.positionCartographic;
        return {
          height: Math.round(c.height),
          lon: +Cesium.Math.toDegrees(c.longitude).toFixed(3),
          lat: +Cesium.Math.toDegrees(c.latitude).toFixed(3),
        };
      };

    const updateCameraState = () => {
      if (viewer.isDestroyed()) return;
      const carto = viewer.camera.positionCartographic;
      setZoomTier(zoomTierFor(carto.height));

      // World-scale paintings (shifting rivers, ice-age seas) retire when
      // you fly close — their coarse strokes would smear over the ground.
      const worldScale = carto.height > 700_000;
      riversRef.current?.setZoomVisible(worldScale);
      seaRef.current?.setZoomVisible(worldScale);
      oceanRef.current?.setZoomVisible(carto.height > 300_000);
      setCloseUp(carto.height < 400_000);

      // Live-fetched markers pack up once the camera leaves their region
      // (drifted far away, or pulled back to orbit).
      const anchor = liveAnchorRef.current;
      if (anchor && liveEntitiesRef.current.size > 0) {
        const camLat = Cesium.Math.toDegrees(carto.latitude);
        const camLon = Cesium.Math.toDegrees(carto.longitude);
        const drift = Math.hypot(
          (camLon - anchor.lon) * Math.max(0.2, Math.cos(carto.latitude)),
          camLat - anchor.lat,
        );
        if (drift > 9 || carto.height > 9_000_000) {
          for (const ent of liveEntitiesRef.current.values()) removePin(viewer, ent);
          liveEntitiesRef.current.clear();
          liveAnchorRef.current = null;
        }
      }

      // The dive: sink below the threshold right over a 3D-capable marker and
      // its scene opens. One shot — climbing back up re-arms it.
      if (carto.height > DIVE_REARM_HEIGHT) {
        divedRef.current = false;
      } else if (!globePinLayer(viewer).show) {
        // Pins are hidden while the camera is close to a staged battle (#272).
        // Count that as dived, so leaving the battle does not instantly dive
        // back into the same battlefield while the camera is still low.
        divedRef.current = true;
      } else if (!divedRef.current && carto.height < DIVE_HEIGHT) {
        const camLon = Cesium.Math.toDegrees(carto.longitude);
        const camLat = Cesium.Math.toDegrees(carto.latitude);
        const coslat = Math.max(0.2, Math.cos(carto.latitude));
        type DiveKind = 'battle' | 'site' | 'event';
        let best: { kind: DiveKind; id: string; d: number } | null = null;
        const consider = (kind: DiveKind, id: string, lon: number, lat: number, shown: boolean) => {
          if (!shown || !globePinLayer(viewer).show) return;
          const d = Math.hypot((lon - camLon) * coslat, lat - camLat);
          if (d <= DIVE_RADIUS_DEG && (!best || d < best.d)) best = { kind, id, d };
        };
        for (const [id, ent] of entitiesRef.current) {
          const site = (ent as Cesium.Entity & { chronosSite?: AncientSite }).chronosSite;
          if (site) consider('site', id, site.lon, site.lat, ent.show);
        }
        for (const [id, ent] of battleEntitiesRef.current) {
          const battle = (ent as Cesium.Entity & { chronosBattle?: Battle }).chronosBattle;
          if (battle) consider('battle', id, battle.lon, battle.lat, ent.show);
        }
        // Imported monuments are diveable too — every monument is zoomable.
        // Only pool slots currently assigned to a shown monument qualify.
        for (const ent of eventPoolRef.current) {
          const ev = (ent as Cesium.Entity & { chronosEvent?: TimelineEvent }).chronosEvent;
          if (ev && ev.category === 'monument') consider('event', ev.id, ev.lon, ev.lat, ent.show);
        }
        if (best) {
          divedRef.current = true;
          onDiveRef.current({ kind: (best as { kind: DiveKind }).kind, id: (best as { id: string }).id });
        }
      }
      // Track the visible patch of Earth (rounded, so tiny drifts don't churn).
      const rect = viewer.camera.computeViewRectangle();
      if (rect) {
        const deg = (r: number) => Math.round(Cesium.Math.toDegrees(r) * 2) / 2;
        const next = { w: deg(rect.west), s: deg(rect.south), e: deg(rect.east), n: deg(rect.north) };
        const key = `${next.w}|${next.s}|${next.e}|${next.n}`;
        if (key !== viewRectKeyRef.current) {
          viewRectKeyRef.current = key;
          setViewRect(next);
        }
      } else if (viewRectKeyRef.current !== 'space') {
        viewRectKeyRef.current = 'space';
        setViewRect(null); // whole globe (or space) in view
      }
      // The point directly under the camera — "where you are looking", at any
      // height. The rectangle above cannot answer that: once the whole globe
      // is in view it spans −180…180 / −90…90, whose centre is 0°N 0°E in the
      // Gulf of Guinea no matter where the camera actually is.
      const c = viewer.camera.positionCartographic;
      const clat = Math.round(Cesium.Math.toDegrees(c.latitude) * 4) / 4;
      const clon = Math.round(Cesium.Math.toDegrees(c.longitude) * 4) / 4;
      {
        // 2 degrees and 500 km are far coarser than the eye can tell apart at
        // orbit, and they keep this from re-picking markers as you drag.
        const hLon = Math.round(Cesium.Math.toDegrees(c.longitude) / 2) * 2;
        const hLat = Math.round(Cesium.Math.toDegrees(c.latitude) / 2) * 2;
        // Rounded UP, never down: a lower height means a smaller horizon, and
        // rounding 200 km down to 0 would cull markers you can actually see.
        const hH = Math.ceil(c.height / 500_000) * 500_000;
        const key = `${hLon}|${hLat}|${hH}`;
        if (key !== camPointKeyRef.current && Number.isFinite(hLon) && Number.isFinite(hLat)) {
          camPointKeyRef.current = key;
          setCamPoint({ lon: hLon, lat: hLat, height: hH });
        }
      }
      if (Number.isFinite(clat) && Number.isFinite(clon)) {
        const key = `${clon}|${clat}`;
        if (key !== viewCentreKeyRef.current) {
          viewCentreKeyRef.current = key;
          onViewCentreRef.current({ lon: clon, lat: clat });
        }
      }
    };
    let tierTimer: number | undefined;
    let pendingCameraCheck: number | undefined;
    let removeCameraCheck: (() => void) | undefined;
    function useRenderDrivenCameraChecks() {
      window.clearInterval(tierTimer);
      const schedule = () => {
        if (pendingCameraCheck !== undefined) return;
        pendingCameraCheck = window.setTimeout(() => {
          pendingCameraCheck = undefined;
          updateCameraState();
        }, 500);
      };
      removeCameraCheck = viewer.scene.postRender.addEventListener(schedule);
      schedule();
    }
    if (LITE) useRenderDrivenCameraChecks();
    else tierTimer = window.setInterval(updateCameraState, 500);

    // Keep Cesium's render buffer in sync with the container (avoids a 0x0 canvas).
    const resizeObserver = new ResizeObserver(() => {
      if (!viewer.isDestroyed()) viewer.resize();
    });
    resizeObserver.observe(containerRef.current);
    requestAnimationFrame(() => {
      if (!viewer.isDestroyed()) viewer.resize();
    });
    const resizeTimer = window.setTimeout(() => {
      if (!viewer.isDestroyed()) viewer.resize();
    }, 300);

    // Click handler: prefer a marker (ancient site / battle); otherwise, if the
    // borders layer is active, identify the polity under the cursor.
    const canvas = viewer.scene.canvas;
    const interruptEventFlight = (event: PointerEvent) => {
      if (eventFlightActive.current && event.buttons && (event.movementX || event.movementY)) {
        viewer.camera.cancelFlight();
      }
    };
    // Cesium disables controller input during a flight. Cancel before it
    // processes the first drag movement so the visitor can take over.
    canvas.addEventListener('pointermove', interruptEventFlight, true);
    const handler = new Cesium.ScreenSpaceEventHandler(canvas);
    handler.setInputAction((movement: Cesium.ScreenSpaceEventHandler.PositionedEvent) => {
      // While the site builder is tracing, its clicks are ITS OWN — a vertex
      // drop must never also open a place dossier underneath.
      if (isBuilderActive()) return;
      const picked = viewer.scene.pick(movement.position);
      const site: AncientSite | undefined = picked?.id?.chronosSite;
      if (site) {
        onSelectRef.current(siteToPanel(site));
        onSeekRef.current(yearToYearsBP(site.builtYear));
        flyTo(site.lon, site.lat, site.category === 'precursor-hypothesis' ? 3_000_000 : 1_200_000);
        return;
      }
      const battle: Battle | undefined = picked?.id?.chronosBattle;
      if (battle) {
        onSelectRef.current(battleToPanel(battle));
        onSeekRef.current(yearToYearsBP(battle.year));
        flyTo(battle.lon, battle.lat, BATTLE_FLY_ALTITUDE);
        return;
      }
      const fauna: FaunaEntry | undefined = picked?.id?.chronosFauna;
      if (fauna && faunaRef.current) {
        const panel = faunaRef.current.panelFor(fauna);
        onSelectRef.current(panel);
        if (panel.fly) flyTo(panel.fly.lon, panel.fly.lat, panel.fly.altitude);
        return;
      }
      const human: MigrationSite | undefined = picked?.id?.chronosMigration;
      if (human && migrationRef.current) {
        onSelectRef.current(migrationRef.current.panelFor(human, yearsBPRef.current));
        return;
      }
      const video: VideoPin | undefined = picked?.id?.chronosVideo;
      if (video && onPickVideoRef.current) {
        onPickVideoRef.current(video);
        return;
      }
      const event: TimelineEvent | undefined = picked?.id?.chronosEvent;
      if (event) {
        onSelectRef.current(eventToPanel(event));
        onSeekRef.current(yearToYearsBP(event.startYear));
        flyToEvent(event.lon, event.lat);
        // Clicking a disaster replays it where it happened.
        if (event.category === 'disaster') {
          fxRef.current?.play(disasterKindFor(event.name), event.lon, event.lat, 120);
        }
        return;
      }

      // Try to resolve a country/empire by where the click hit the globe.
      // pickEllipsoid is more robust than globe.pick (no dependence on rendered
      // terrain depth) for getting a lon/lat from a screen click.
      const cartesian = viewer.camera.pickEllipsoid(
        movement.position,
        viewer.scene.globe.ellipsoid,
      );
      if (cartesian) {
        const carto = Cesium.Cartographic.fromCartesian(cartesian);
        const lon = Cesium.Math.toDegrees(carto.longitude);
        const lat = Cesium.Math.toDegrees(carto.latitude);
        const year = Math.round(yearsBPToYear(yearsBPRef.current));
        // HOW MUCH GROUND ONE CLICK COVERS. A small island is a few pixels
        // across, so a click that misses it by a hair must still name it. The
        // allowance is what CLICK_SLOP_PX of screen spans at this camera height
        // — generous from orbit, a few km up close — and an exact hit always
        // beats it, so a click inside Spain is never handed to Portugal.
        const camH = viewer.camera.positionCartographic.height;
        const fovy = (viewer.camera.frustum as Cesium.PerspectiveFrustum).fovy ?? Math.PI / 3;
        const kmPerPx = (camH * 2 * Math.tan(fovy / 2)) / 1000 / Math.max(1, viewer.canvas.clientHeight);
        const toleranceKm = Math.min(CLICK_SLOP_MAX_KM, Math.max(2, kmPerPx * CLICK_SLOP_PX));
        dossierToleranceKmRef.current = toleranceKm;
        const hit = bordersRef.current?.hitTest(lon, lat, toleranceKm);
        // On-the-fly dossier: events within range, then kept to the same country
        // you clicked (so France doesn't list London's Big Ben), ranked by
        // notability AND closeness in time so the era's own events rise.
        const box = eventsRef.current.filter(
          (e) =>
            !dupEventIdsRef.current.has(e.id) &&
            Math.abs(e.lat - lat) < 7 &&
            Math.abs(e.lon - lon) < 9,
        );
        // Strictly the clicked country's OWN events — but drift in TIME (not
        // geography): show the ones nearest the set year, so a sparse country
        // reveals its real history from another decade, never a neighbour's.
        const candidates = hit
          ? box.filter((e) => bordersRef.current?.hitTest(e.lon, e.lat, COASTAL_ALLOWANCE_KM)?.name === hit.name)
          : box.filter((e) => Math.abs(e.startYear - year) <= 150);
        const nearby = candidates
          .sort((a, b) => {
            const dt = Math.abs(a.startYear - year) - Math.abs(b.startYear - year);
            return dt !== 0 ? dt : (b.notability ?? 0) - (a.notability ?? 0);
          })
          .slice(0, 7);
        if (hit || nearby.length > 0) {
          const openEvent = (ev: TimelineEvent) => {
            onSelectRef.current(eventToPanel(ev));
            onSeekRef.current(yearToYearsBP(ev.startYear));
            flyToEvent(ev.lon, ev.lat);
          };
          onSelectRef.current(placeDossierPanel(lat, lon, year, hit?.name, nearby, openEvent));

          // Thin local dossier? Ask Wikidata live, right now — extra rows
          // appear a moment later, marked "fetched live". A newer click
          // invalidates the update; offline just means no extras.
          if (nearby.length < 6) {
            const seq = ++dossierSeqRef.current;
            void fetchNearbyHistory(lat, lon).then((live) => {
              if (dossierSeqRef.current !== seq || live.length === 0) return;
              const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
              const have = new Set(nearby.map((e) => norm(e.name)));
              const fresh = live.filter((e) => !have.has(norm(e.name)));
              if (fresh.length === 0) return;
              const merged = [...nearby, ...fresh]
                .sort((a, b) => Math.abs(a.startYear - year) - Math.abs(b.startYear - year))
                .slice(0, 9);
              onSelectRef.current(placeDossierPanel(lat, lon, year, hit?.name, merged, openEvent));

              // The new finds land on the map too — same dress code as
              // everyone else: category badge, fame-sized, cascading pop-in.
              spawnLiveMarkers(live, { lat, lon });
            });
          }
        }
      }
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

    // Hover bubble: know what a marker is before you click it. Picks are
    // throttled — a pick per mousemove would chug on busy eras.
    const tooltip = document.createElement('div');
    tooltip.className = 'globe-tooltip';
    containerRef.current?.appendChild(tooltip);
    let lastHoverPick = 0;
    handler.setInputAction((movement: Cesium.ScreenSpaceEventHandler.MotionEvent) => {
      const now = performance.now();
      if (now - lastHoverPick < 70) return;
      lastHoverPick = now;
      let label: string | null = null;
      try {
        const picked = viewer.scene.pick(movement.endPosition);
        const id = picked?.id as
          | (Cesium.Entity & {
              chronosSite?: AncientSite;
              chronosBattle?: Battle;
              chronosEvent?: TimelineEvent;
            })
          | undefined;
        // The evidence label rides along (lib/evidence.ts): the hover bubble
        // is a hint; the panel, opened by click or keyboard, has the full label.
        const tag = (t: string | null) => (t ? ` · ${t}` : '');
        if (id?.chronosSite) label = id.chronosSite.name + tag(hoverEvidence(evidenceForSite(id.chronosSite)));
        else if (id?.chronosBattle)
          label = `⚔ ${id.chronosBattle.name} · ${id.chronosBattle.dateLabel}` + tag(hoverEvidence(evidenceForBattle(id.chronosBattle)));
        else if (id?.chronosEvent) label = id.chronosEvent.name + tag(hoverEvidence(evidenceForEvent(id.chronosEvent)));
      } catch {
        /* picking mid-render can throw — never break the hover */
      }
      if (label) {
        tooltip.textContent = label;
        tooltip.style.left = `${movement.endPosition.x + 14}px`;
        tooltip.style.top = `${movement.endPosition.y - 12}px`;
        tooltip.style.opacity = '1';
      } else {
        tooltip.style.opacity = '0';
      }
    }, Cesium.ScreenSpaceEventType.MOUSE_MOVE);

    viewerRef.current = viewer;

    // STAGE E — the monuments stand on the Earth itself: the exported .glb
    // fleet, clamped to the ground at true scale and calibrated bearing,
    // revealed as you fly close. Fire-and-forget: no fleet manifest, no
    // models — the globe simply keeps its markers.
    // Lite mode keeps them too, on their small builds (lib/liteMode).
    if (LITE_SETTINGS.models) {
      void loadGlobeModels(viewer);
      void loadSitePlans(viewer); // traced site compositions stand for everyone
    }

    return () => {
      tooltip.remove();
      window.clearTimeout(resizeTimer);
      resizeObserver.disconnect();
      window.clearInterval(tierTimer);
      window.clearTimeout(pendingCameraCheck);
      removeCameraCheck?.();
      if (popTimerRef.current !== null) {
        window.clearInterval(popTimerRef.current);
        popTimerRef.current = null;
      }
      popAnimsRef.current.clear();
      cleanupRenderMode?.();
      stopDetail?.();
      stopStartupWork.current?.();
      stopStartupWork.current = undefined;
      stopGpuWatch();
      unbindRenderLease();
      canvas.removeEventListener('pointermove', interruptEventFlight, true);
      eventFlightActive.current = false;
      handler.destroy();
      faunaRef.current?.dispose();
      faunaRef.current = null;
      migrationRef.current?.dispose();
      migrationRef.current = null;
      paleoRef.current?.dispose();
      seaRef.current?.dispose();
      oceanRef.current?.dispose();
      eclipseRef.current?.dispose();
      eclipseRef.current = null;
      riversRef.current?.dispose();
      window.clearTimeout(warmTimer);
      stopHorizonCull();
      bordersRef.current?.dispose();
      campaignRef.current?.dispose();
      fxRef.current?.dispose();
      fxRef.current = null;
      paleoRef.current = null;
      bordersRef.current = null;
      campaignRef.current = null;
      if (!viewer.isDestroyed()) viewer.destroy();
      viewerRef.current = null;
      entitiesRef.current.clear();
      battleEntitiesRef.current.clear();
      eventPoolRef.current = [];
      eventAssignRef.current.clear();
      liveEntitiesRef.current.clear();
      pulsingRef.current.clear();
    };
  }, []);

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || !lifePath?.length) return;
    const active = lifePath[lifePath.length - 1];
    const marker = viewer.entities.add({
      id: 'life-trail-location',
      position: Cesium.Cartesian3.fromDegrees(active.lon, active.lat, 1500),
      point: {
        pixelSize: 16, color: Cesium.Color.GOLD,
        outlineColor: Cesium.Color.BLACK, outlineWidth: 4,
      },
    });
    const route = lifePath.length > 1 && viewer.entities.add({
      id: 'life-trail-route',
      polyline: {
        positions: lifePath.map(s => Cesium.Cartesian3.fromDegrees(s.lon, s.lat, 1000)),
        width: 6,
        material: new Cesium.PolylineOutlineMaterialProperty({
          color: Cesium.Color.GOLD, outlineColor: Cesium.Color.BLACK, outlineWidth: 2,
        }),
      },
    });
    const destination = Cesium.Cartesian3.fromDegrees(active.lon, active.lat, 10500000);
    let flying = false;
    if (!cameraLockedRef.current) {
      viewer.camera.cancelFlight();
      if (reducedMotion()) viewer.camera.setView({ destination });
      else {
        flying = true;
        const finish = () => { flying = false; };
        viewer.camera.flyTo({ destination, duration: 0.65, complete: finish, cancel: finish });
      }
    }
    viewer.scene.requestRender();
    return () => {
      if (viewer.isDestroyed()) return;
      if (flying) viewer.camera.cancelFlight();
      viewer.entities.remove(marker);
      if (route) viewer.entities.remove(route);
      viewer.scene.requestRender();
    };
  }, [lifePath]);

  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const seekFormation = useRef<((seconds: number) => void) | null>(null);
  const forming = intro != null;
  useEffect(() => {
    if (intro) seekFormation.current?.(intro.start);
  }, [intro]);
  useEffect(() => {
    const viewer = viewerRef.current;
    if (viewer && intro != null && onProgress && endIntro) {
      return formEarth(viewer, intro.start, () => !!pausedRef.current, () => {}, endIntro,
        polarCaps.current, onProgress, seekFormation);
    }
  }, [forming, onProgress, endIntro]);


  // Drive continental drift + historical borders from the timeline.
  useEffect(() => {
    if (timelinePlaying) stopStartupWork.current?.();
    paleoRef.current?.setPlaying(timelinePlaying);
  }, [timelinePlaying]);

  useEffect(() => {
    const ma = currentYearsBP / 1_000_000;
    const year = yearsBPToYear(currentYearsBP);
    applyTerrain(ma < PALEO_MA);
    paleoRef.current?.update(ma, modernLayersRef.current);
    seaRef.current?.update(currentYearsBP, showSeaLevel && ma < PALEO_MA && !closeUp && !manualSeaActiveRef.current);
    riversRef.current?.update(year, showRivers && LITE_SETTINGS.rivers && !liteLiveRef.current && ma < PALEO_MA && !closeUp);
    bordersRef.current?.update(year, showBorders && !closeUp, ma >= PALEO_MA);
    campaignRef.current?.update(year, showCampaigns && ma < PALEO_MA && !closeUp);
    faunaRef.current?.update(ma, showFauna);
    migrationRef.current?.update(currentYearsBP, showFauna);
  }, [currentYearsBP, showBorders, showCampaigns, showFauna, showSeaLevel, showRivers, closeUp]);

  // Flag artwork inside borders on/off — and auto-hidden once you zoom in past a
  // whole-continent view. Flags label the broad picture; from tier 2 (below
  // ~3,500 km up) you're down to a region and the colour wash just clutters the
  // map, so it switches off. A plain zoom cutoff — no per-country geometry test —
  // is predictable and cheap. Only re-rasterise when the visibility flips.
  const flagsAppliedRef = useRef<boolean | null>(null);
  useEffect(() => {
    const borders = bordersRef.current;
    if (!borders) return;
    const want = showFlags && zoomTier < 2;
    if (flagsAppliedRef.current !== want) {
      flagsAppliedRef.current = want;
      borders.setFlags(want);
    }
  }, [showFlags, zoomTier]);

  // Feed the border engine every battle we know of (curated + imported), so
  // the line map can burn its borders red where fighting is current.
  useEffect(() => {
    bordersRef.current?.setWarPoints([
      ...battles.map((b) => ({ lon: b.lon, lat: b.lat, year: b.year })),
      ...events
        .filter((e) => e.category === 'battle')
        .map((e) => ({ lon: e.lon, lat: e.lat, year: e.startYear })),
    ]);
  }, [battles, events]);

  // --- Build marker entities whenever the site list changes. -------------
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;

    for (const entity of entitiesRef.current.values()) removePin(viewer, entity);
    entitiesRef.current.clear();

    for (const site of sites) {
      const entity = viewer.entities.add({
        parent: globePinLayer(viewer),
        position: Cesium.Cartesian3.fromDegrees(site.lon, site.lat),
        billboard: {
          image: siteIcon(site.category),
          scale: 0.46,
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          disableDepthTestDistance: MARKER_DEPTH_TEST_DISTANCE,
        },
        label: {
          text: site.name,
          font: '600 13px "Segoe UI", sans-serif',
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          disableDepthTestDistance: MARKER_DEPTH_TEST_DISTANCE,
          fillColor: Cesium.Color.WHITE,
          ...readableLabel(),
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          pixelOffset: new Cesium.Cartesian2(0, -32 * PIN),
          distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 8_000_000),
        },
      });
      const tagged = entity as Cesium.Entity & { chronosSite?: AncientSite; chronosScale?: number };
      tagged.chronosSite = site;
      tagged.chronosScale = 0.46 * PIN;
      entitiesRef.current.set(site.id, entity);
    }
  }, [sites]);

  // --- Show/hide markers based on the timeline + layer toggle. -----------
  useEffect(() => {
    for (const site of sites) {
      const entity = entitiesRef.current.get(site.id);
      if (!entity) continue;
      // One-off events (impacts, deluges) fade once their fall-out stops being
      // noticeable; monuments stand forever. yearsBP shrinks toward the present,
      // so "after fadeYear" means currentYearsBP < its BP value.
      const born = currentYearsBP <= yearToYearsBP(site.builtYear);
      const faded = site.fadeYear != null && currentYearsBP < yearToYearsBP(site.fadeYear);
      setShownPop(entity, showSites && born && !faded);
    }
    // The 3D fleet obeys the same clock and the same layer switch.
    updateGlobeModelVisibility(currentYearsBP, showSites);
    // …and so do traced site compositions (dated walls, the wet moat).
    updateSitePlanVisibility(yearsBPToYear(currentYearsBP), showSites);
  }, [currentYearsBP, showSites, sites]);

  // --- Build battle markers whenever the battle list changes. ------------
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;

    for (const entity of battleEntitiesRef.current.values()) removePin(viewer, entity);
    battleEntitiesRef.current.clear();

    for (const battle of battles) {
      const entity = viewer.entities.add({
        parent: globePinLayer(viewer),
        position: Cesium.Cartesian3.fromDegrees(battle.lon, battle.lat),
        billboard: {
          image: ICONS.battle(),
          scale: 0.44,
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          disableDepthTestDistance: MARKER_DEPTH_TEST_DISTANCE,
        },
        label: {
          text: battle.name,
          font: '600 12px "Segoe UI", sans-serif',
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          disableDepthTestDistance: MARKER_DEPTH_TEST_DISTANCE,
          fillColor: Cesium.Color.fromCssColorString('#ffd7d7'),
          ...readableLabel(),
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          pixelOffset: new Cesium.Cartesian2(0, -32 * PIN),
          distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, BATTLE_LABEL_MAX_M),
        },
      });
      const tagged = entity as Cesium.Entity & { chronosBattle?: Battle; chronosScale?: number };
      tagged.chronosBattle = battle;
      tagged.chronosScale = 0.44 * PIN;
      battleEntitiesRef.current.set(battle.id, entity);
    }
  }, [battles]);

  // A staged reconstruction's own pin hides inside the field and is back
  // whenever the view is wider (lib/battlePins.ts).
  useEffect(() => {
    for (const [id, entity] of battleEntitiesRef.current) {
      const [near, far] = battlePinRange(id, stagedSceneBattleId);
      if (entity.billboard) {
        entity.billboard.distanceDisplayCondition = new Cesium.ConstantProperty(
          near ? new Cesium.DistanceDisplayCondition(near, far) : undefined,
        );
      }
      if (entity.label) {
        entity.label.distanceDisplayCondition = new Cesium.ConstantProperty(
          new Cesium.DistanceDisplayCondition(near, BATTLE_LABEL_MAX_M),
        );
      }
    }
    viewerRef.current?.scene.requestRender();
  }, [stagedSceneBattleId, battles]);

  // A battle is "current" from its year until 10 years later.
  useEffect(() => {
    const year = yearsBPToYear(currentYearsBP);
    for (const battle of battles) {
      const entity = battleEntitiesRef.current.get(battle.id);
      if (!entity) continue;
      setShownPop(entity, battlePinShown(battle, year, showBattles));
    }
  }, [currentYearsBP, showBattles, battles]);

  // --- Build imported-event markers (category icon badges) when data loads. ---
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;

    // Create the reusable marker pool ONCE. It is never rebuilt when more
    // events are imported — the visibility effect below just reassigns these
    // slots to whichever events are on screen, so cost stays flat.
    if (eventPoolRef.current.length === 0) {
      for (let i = 0; i < EVENT_POOL_SIZE; i++) {
        const ent = viewer.entities.add({
          parent: globePinLayer(viewer),
          position: Cesium.Cartesian3.fromDegrees(0, 0),
          show: false,
          billboard: {
            image: eventIcon('city'),
            scale: 0.4,
            verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
            heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
            disableDepthTestDistance: MARKER_DEPTH_TEST_DISTANCE,
          },
          label: {
            text: '',
            font: '600 12px "Segoe UI", sans-serif',
            fillColor: Cesium.Color.WHITE,
            ...readableLabel(),
            verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
            pixelOffset: new Cesium.Cartesian2(0, -28 * PIN),
            distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 1_500_000),
            heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
            disableDepthTestDistance: MARKER_DEPTH_TEST_DISTANCE,
          },
        });
        eventPoolRef.current.push(ent);
      }
    }

    // Flag imported events that duplicate a curated battle or site (data only):
    // the curated marker wins in the overview, but a duplicate is still shown
    // when the zoomed-in mural asks for it.
    const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
    const findTwin = (ev: TimelineEvent): { kind: 'battle' | 'site'; id: string } | undefined => {
      if (ev.category === 'battle') {
        const evn = norm(ev.name);
        // Same name = same battle (coords from the two sources often differ by
        // tens of km), or a near-identical spot+year as a fallback.
        const twin = battles.find(
          (b) =>
            (norm(b.name) === evn && Math.abs(b.year - ev.startYear) <= 10) ||
            (Math.abs(b.lat - ev.lat) < 0.6 &&
              Math.abs(b.lon - ev.lon) < 0.6 &&
              Math.abs(b.year - ev.startYear) <= 3),
        );
        return twin ? { kind: 'battle', id: twin.id } : undefined;
      }
      if (ev.category === 'monument') {
        const twin = sites.find((s) => isSiteTwin(s, ev));
        return twin ? { kind: 'site', id: twin.id } : undefined;
      }
      return undefined;
    };

    const dups = new Set<string>();
    const twins = new Map<string, { kind: 'battle' | 'site'; id: string }>();
    for (const ev of events) {
      const twin = findTwin(ev);
      if (twin) {
        dups.add(ev.id);
        twins.set(ev.id, twin);
      }
    }
    dupEventIdsRef.current = dups;
    dupTwinRef.current = twins;
  }, [events, sites, battles]);

  const eventById = useMemo(() => {
    const m = new Map<string, TimelineEvent>();
    for (const e of events) m.set(e.id, e);
    return m;
  }, [events]);
  const eventIndex = useMemo(() => buildEventIndex(events), [events]);

  // GROUND-CLAMP THE MARKERS ONLY WHEN THE GROUND CAN BE SEEN. Clamping costs a
  // terrain ray-cast per billboard and per label GLYPH every time a marker is
  // handed to a new event — during playback about a thousand a second, the
  // largest single cost in a profile (26 Sept 2026). From above 1,200 km a few
  // kilometres of mountain is invisible, and the globe does not depth-test
  // against terrain, so a marker at sea level under the Himalaya still draws.
  // Closer in, where it shows, the markers sit on the ground as before.
  useEffect(() => {
    const ref = zoomTier >= 3 ? Cesium.HeightReference.CLAMP_TO_GROUND : Cesium.HeightReference.NONE;
    for (const ent of eventPoolRef.current) {
      (ent.billboard!.heightReference as Cesium.ConstantProperty).setValue(ref);
      (ent.label!.heightReference as Cesium.ConstantProperty).setValue(ref);
    }
  }, [zoomTier]);

  // THE CAMERA-AND-LAYERS HALF OF "WHAT IS ON SCREEN", worked out only when
  // the camera or a layer switch changes — not on every timeline tick. While
  // the timeline plays the camera is still, and this filtering (category and
  // sub-layer switches, the view rectangle, the horizon) was the largest cost
  // on a phone: ~1.8 s of every 10 s of playback (26 Sept 2026). Year-sorted,
  // so the per-tick pass can slice its year window by binary search.
  const spatialPool = useMemo(() => {
    // When zoomed toward a region, the quota is spent on what's IN VIEW —
    // zooming into Kent fills Kent, not the whole planet. (Tier 0 = orbit,
    // where the whole world competes as before.)
    const scopeToView = zoomTier >= 1 && viewRect !== null;
    let viewSet: Set<TimelineEvent> | null = null;
    let mLat = 0, mLon = 0;
    if (scopeToView) {
      const { w, s: south, e, n } = viewRect;
      mLat = Math.max(1, (n - south) * 0.1); // a little margin past the edges
      mLon = Math.max(1, (e >= w ? e - w : 360 - (w - e)) * 0.1);
      viewSet = eventIndex.inView(viewRect, mLat, mLon);
    }
    const inView = (ev: TimelineEvent): boolean => {
      if (!scopeToView) return true;
      const { w, s: south, e, n } = viewRect;
      if (ev.lat < south - mLat || ev.lat > n + mLat) return false;
      return e >= w
        ? ev.lon >= w - mLon && ev.lon <= e + mLon
        : ev.lon >= w - mLon || ev.lon <= e + mLon; // view crosses the dateline
    };
    // Nothing behind the planet, at ANY tier: at 9,000 km the view rectangle
    // IS the whole world, and the Pacific view was spending its slots on
    // Paris, Berlin and Madrid. See markerSpread.withinHorizon.
    const onNearSide = camPoint ? horizonTest(camPoint) : null;
    return eventIndex.sorted.filter(
      (ev) =>
        (!viewSet || viewSet.has(ev)) &&
        // Category switch AND the finer sub-kind switches (lib/subLayers).
        eventPasses(ev, enabledEventCats, offSubs) &&
        inView(ev) &&
        (!onNearSide || onNearSide(ev)),
    );
  }, [eventIndex, enabledEventCats, offSubs, zoomTier, viewRect, camPoint]);

  // Work out which events are on screen (capped to the most notable) and hand
  // the marker pool to them. Everything else stays as plain data — no entity,
  // no per-frame cost — so importing 10× more events costs the globe nothing.
  useEffect(() => {
    const pool = eventPoolRef.current;
    if (!pool.length) return;
    const year = yearsBPToYear(currentYearsBP);
    let visList: TimelineEvent[] = [];
    if (muralEventIds !== null) {
      // Zoomed into the mural — every circle the timeline shows gets a marker.
      // A duplicate of a curated battle/site steps aside ONLY while its curated
      // twin is actually on screen (curated battle markers are brief).
      for (const id of muralEventIds) {
        const twin = dupTwinRef.current.get(id);
        if (twin) {
          const twinEntity =
            twin.kind === 'battle'
              ? battleEntitiesRef.current.get(twin.id)
              : entitiesRef.current.get(twin.id);
          if (twinEntity?.show) continue;
        }
        const ev = eventById.get(id);
        if (ev) visList.push(ev);
      }
    } else {
      // Everything that depends only on the camera and the layer switches was
      // worked out once, in spatialPool, when they last changed. Per tick, only
      // the year remains: slice the year window out of the (year-sorted) pool
      // and ask each row whether it is visible now.
      const lo = lowerBoundYear(spatialPool, year - EVENT_QUERY_SPAN);
      const hi = lowerBoundYear(spatialPool, year + EVENT_QUERY_SPAN + 1);
      const inWindow: TimelineEvent[] = [];
      for (let k = lo; k < hi; k++) {
        const ev = spatialPool[k];
        if (dupEventIdsRef.current.has(ev.id)) continue; // curated twin wins in overview
        // Lite mode pins only the better-known events (cities rank by
        // prominence, so they keep their own rules).
        if (LITE && !isPlaceRow(ev) && (ev.notability ?? 0) < LITE_SETTINGS.minNotability) continue;
        if (eventVisibleAt(ev, year)) inWindow.push(ev);
      }
      const byCat = new Map<string, TimelineEvent[]>();
      for (const ev of inWindow) {
        const list = byCat.get(ev.category) ?? [];
        list.push(ev);
        byCat.set(ev.category, list);
      }
      const picked: TimelineEvent[] = [];
      // Cities rank by PROMINENCE, not raw sitelinks: a capital is important in
      // a way Wikipedia link counts do not measure, and a capital mid-handover
      // is the most interesting thing on the map. Everything else still ranks
      // by notability alone. See lib/capitals.ts for why this exists.
      const rank = (e: TimelineEvent) =>
        isPlaceRow(e) ? cityProminence(e, year) : (e.notability ?? 0);
      // Scored ONCE per row, then sorted by the number: a comparator that
      // re-scores both sides runs the scoring O(n log n) times per tick.
      // Stable, so ties keep their order exactly as before.
      const byRank = (list: TimelineEvent[]): TimelineEvent[] =>
        list
          .map((e, i) => ({ e, r: rank(e), i }))
          .sort((a, b) => b.r - a.r || a.i - b.i)
          .map((x) => x.e);
      // Spacing follows the REAL camera height, not the tier. Tiers are coarse:
      // at 9,000 km the whole disc is still on screen but the tier table gave
      // it 600 km spacing, and Africa's view filled with Berlin, Budapest,
      // Oslo and Kyiv. About a ninth of the height matches the old tier-0 value
      // at the Captain's usual 14,000 km and shrinks smoothly as you descend.
      const placeSeparationKm = camPoint
        ? Math.max(30, Math.min(1600, (camPoint.height / 1000) * 0.11))
        : PLACE_MIN_SEPARATION_KM_BY_TIER[zoomTier];
      for (const [cat, list] of byCat) {
        const ordered = byRank(list);
        // Places get SPREAD across the view; everything else still takes the
        // top N outright. A battle or a discovery is an event at a point in
        // time, and two of them near each other is not the same kind of
        // redundancy as two city dots overlapping at orbital distance.
        const isPlaceCat = cat === 'city' || cat === 'monument';
        const chosen = isPlaceCat
          ? spreadPick(ordered, markerCap(PLACE_PER_CATEGORY_BY_TIER[zoomTier]), placeSeparationKm)
          : ordered.slice(0, markerCap(EVENT_PER_CATEGORY_BY_TIER[zoomTier]));
        picked.push(...chosen);
      }
      visList = byRank(picked).slice(0, markerCap(EVENT_MAX_VISIBLE_BY_TIER[zoomTier]));
    }
    // Whatever the user just searched for / clicked / flew to always keeps its
    // marker — even a quiet event that was never loaded into memory (see
    // lib/focusMarker.ts: the Battle of Tangdao).
    visList = withFocusedEvent(visList, focusEventId, (id) => eventById.get(id), focusEvent, pool.length);

    // Assign the pool with STABLE slots: an event keeps its marker while it
    // stays visible (so markers pop in/out in place, never teleport).
    const assign = eventAssignRef.current;
    const want = new Map(visList.map((ev) => [ev.id, ev] as const));
    // Release slots whose event has left the screen.
    for (const [id, ent] of [...assign]) {
      if (!want.has(id)) {
        ent.show = false;
        popAnimsRef.current.delete(ent);
        pulsingRef.current.delete(ent);
        (ent as Cesium.Entity & { chronosEvent?: TimelineEvent }).chronosEvent = undefined;
        assign.delete(id);
      }
    }
    const assigned = new Set(assign.values());
    const free = pool.filter((e) => !assigned.has(e));
    let appeared = 0;
    for (const [id, ev] of want) {
      if (assign.has(id)) continue; // already on screen in a stable slot
      const ent = free.pop();
      if (!ent) break; // pool exhausted (shouldn't happen within the caps)
      assign.set(id, ent);
      const isBattle = ev.category === 'battle';
      // A capital wears gold, and a capital in the middle of a handover is
      // drawn larger and pulsed — the moment Kyoto hands Japan to Tokyo should
      // be something you SEE happen, not something you find by reading labels.
      const role = isPlaceRow(ev) ? capitalAt(ev, year) : null;
      const handover = role ? capitalChangeAt(ev, year) : null;
      // "Only pulse when they're founded or change" — see lib/capitals.pulseAt.
      const pulsing = isPlaceRow(ev) && pulseAt(ev, year);
      const scale = fameScale(ev.notability, isBattle ? 0.44 : 0.4) * (role ? 1.25 : 1) * (handover ? 1.2 : 1);
      (ent.position as Cesium.ConstantPositionProperty).setValue(Cesium.Cartesian3.fromDegrees(ev.lon, ev.lat));
      const bb = ent.billboard!;
      (bb.image as Cesium.ConstantProperty).setValue(role ? capitalIcon() : eventIcon(ev.category));
      const lbl = ent.label!;
      (lbl.text as Cesium.ConstantProperty).setValue(ev.name);
      (lbl.pixelOffset as Cesium.ConstantProperty).setValue(new Cesium.Cartesian2(0, (isBattle ? -32 : -28) * PIN));
      (lbl.distanceDisplayCondition as Cesium.ConstantProperty).setValue(new Cesium.DistanceDisplayCondition(0, isBattle ? 6_000_000 : 1_500_000));
      const tagged = ent as Cesium.Entity & {
        chronosEvent?: TimelineEvent; chronosScale?: number; chronosPulse?: boolean;
      };
      tagged.chronosEvent = ev;
      tagged.chronosScale = scale * PIN;
      tagged.chronosPulse = pulsing;
      if (tagged.chronosPulse && !LITE && !liteLiveRef.current) pulsingRef.current.add(ent);
      else pulsingRef.current.delete(ent);
      // A capital label has to survive further out than an ordinary city's,
      // or the gold badge appears with nothing to say who it is.
      if (role) (lbl.distanceDisplayCondition as Cesium.ConstantProperty)
        .setValue(new Cesium.DistanceDisplayCondition(0, 6_000_000));
      if (setShownPop(ent, true, Math.min(appeared * 60, 900))) appeared++;
    }
  }, [currentYearsBP, spatialPool, events, muralEventIds, focusEventId, focusEvent, zoomTier, camPoint, eventById]);

  // Catastrophes play themselves where they happened as the timeline sweeps
  // across their moment — the comet finds Chicxulub, Krakatoa goes up.
  // The disasters, picked out once per data change rather than by scanning
  // every loaded event on every timeline tick of playback.
  const disasterEvents = useMemo(() => events.filter((ev) => ev.category === 'disaster'), [events]);
  const prevBPRef = useRef(currentYearsBP);
  useEffect(() => {
    const prev = prevBPRef.current;
    prevBPRef.current = currentYearsBP;
    const fx = fxRef.current;
    if (!fx || prev === currentYearsBP) return;
    const lo = Math.min(prev, currentYearsBP);
    const hi = Math.max(prev, currentYearsBP);
    const span = hi - lo;
    let budget = 3; // a giant timeline jump must not become a fireworks show
    const crossed = (bp: number) =>
      bp > lo && bp <= hi && span < Math.max(400, bp * 0.5);
    for (const d of CURATED_DISASTERS) {
      const bp =
        CURATED_YEARS[d.name] !== undefined ? yearToYearsBP(CURATED_YEARS[d.name]) : d.bp;
      if (budget > 0 && crossed(bp) && !playedFxRef.current.has(d.name)) {
        playedFxRef.current.add(d.name);
        fx.play(d.kind, d.lon, d.lat, d.radiusKm, d.flash);
        budget--;
      }
    }
    for (const ev of disasterEvents) {
      if (budget <= 0) break;
      const bp = yearToYearsBP(ev.startYear);
      if (!crossed(bp) || playedFxRef.current.has(ev.id)) continue;
      playedFxRef.current.add(ev.id);
      const radius = 60 + Math.min(1, (ev.notability ?? 0) / 350) * 140;
      fx.play(disasterKindFor(ev.name), ev.lon, ev.lat, radius);
      budget--;
    }
  }, [currentYearsBP, disasterEvents]);

  return <div className="globe" ref={containerRef} role="main" aria-label="Interactive history globe" />;
});

export default Globe;
