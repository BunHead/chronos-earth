import { trailCentre, useLifeTrail } from './components/LifeTrail';
import { loadTrailIndex, trailIndex } from './components/generatedTrails';
import { useGlobeView } from './components/ViewControls';
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { GlobeBoundary, TextHistory, StartupStatus } from './components/StartupFallback';
import { DATA_FAILURE_EVENT } from './lib/fetchData';
import Globe, { type GlobeHandle } from './components/Globe';
import { livingGlobeEnabled, reducedMotion } from './lib/motion';
import { altitudeFor, placeIn, yearToShow, type CountryRow } from './lib/countryIndex';
import {
  cellKeysForRect,
  loadRegionChunk,
  loadRegionIndex,
  type RegionIndex,
} from './lib/regionChunks';
import Timeline from './components/Timeline';
import InfoPanel from './components/InfoPanel';
import { useIntro } from './components/DeepTime';
import { hasSeenIntro, markIntroSeen, shouldPlayIntro } from './lib/deepTime';
import { stageAtHour } from './lib/hastings/presentation';
import { directedBattle, stageHour, type DirectedBattle, type DirectedScene } from './lib/battleDirector';
import { isLite } from './lib/liteMode';
import LayersPanel from './components/LayersPanel';
import BattleHud from './components/BattleHud';
import SearchBox from './components/SearchBox';
import Welcome, { hasSeenWelcome, markWelcomeSeen } from './components/Welcome';
import Tours from './components/Tours';
import AppMenu from './components/AppMenu';
import CompassFrame from './components/CompassFrame';
import WeatherOverlay from './components/WeatherOverlay';
import SeaLevelFrame from './components/SeaLevelFrame';
import { useAtlantisDeluge } from './components/useAtlantisDeluge';
import { DELUGE_STAGES } from './lib/atlantisDeluge';
import { ensurePlacement, setAtlantisVision } from './lib/globeModels';
import { atlantisInView, atlantisSeaSteps, ATLANTIS_PITCH_DEG, ATLANTIS_SEA_M, ATLANTIS_VIEW_M } from './lib/atlantisVision';
import {
  showBattleOnGlobe,
  setGlobeBattlePhase,
  endGlobeBattle,
  setBattleFigureDensity,
} from './lib/globeBattles';
import BattleMapFrame from './components/BattleMapFrame';
import BattleMapSvg from './components/BattleMapSvg';
import { clampDensity, inferLoser } from './lib/battleMath';
import { casualtyScale } from './lib/synthBattle';
import { budgetTier, heavyThrottleMs, playFrameMs } from './lib/renderTier';
import { parseBattleDate, seasonalTemperature } from './lib/battleSky';
import { fitFor, viewPitchFor } from './lib/monumentFit';
import { OLDEST_BP, ZOOM_SPANS, posToYearsBP, yearsBPToPos, yearsBPToYear, yearToYearsBP, type Era } from './lib/timeScale';
import { useThrottledValue } from './lib/useThrottledValue';
import { loadAncientSites, loadBattles, loadBattleViews, loadTours, loadEvents, loadFauna, mergeNewEvents } from './lib/data';
import { loadVideos, relatedFor, watchUrl, timestampLabel, type VideoPin } from './lib/videos';
import { loadSearchIndex, rowToEvent } from './lib/searchIndex';
import { cellsForRect } from './lib/eventIndex';
import { bucketsForWindow, bucketFor } from './lib/buckets';
import { createTileScheduler, sortTilesByDistance, type TileScheduler } from './lib/tileQueue';
import { loadTileManifest, loadHeadline, loadTile, tilesToLoad, tileKey, type TileManifest } from './lib/coreTiles';
import { useEscape } from './lib/escapeStack';
import { fetchByName } from './lib/liveFetch';
import { loadLiveCache, addToLiveCache } from './lib/liveCache';
import { initPortraits } from './lib/portraits';
import { battleCandidates } from './lib/battleMatch';
import { battleToPanel, siteToPanel, eventToPanel, faunaToPanel, BATTLE_FLY_ALTITUDE } from './lib/panel';
import { faunaMidMa } from './lib/faunaTrack';
import { synthesizeBattleView } from './lib/synthBattle';
import { buildSceneUrl, readSceneState, type SceneLayerKey } from './lib/sceneState';
import { registerReset } from './lib/gpuRecovery';
import { countSubKinds } from './lib/subLayers';
import { applySkin, loadSkin, saveSkin, type SkinId } from './lib/skin';
import { getTone, setTone as persistTone, type ToneId } from './lib/tone';
import { showEnabled, buildShowScript, showFrameAt, showDuration } from './lib/showReel';
import type {
  AncientSite,
  Battle,
  BattleView as BattleViewData,
  Fauna,
  PanelContent,
  TimelineEvent,
  Tour,
} from './lib/types';

// Panels nobody sees on first paint load on demand, so a phone downloads and
// parses less JavaScript before the globe appears.
const About = lazy(() => import('./components/About'));
const ShipsManifest = lazy(() => import('./components/ShipsManifest'));
const CompareMode = lazy(() => import('./components/CompareMode'));
const SkyDial = lazy(() => import('./components/SkyDial'));

/**
 * At speed 1×, the playhead takes this many seconds to travel the entire bar
 * (250 Mya → present). Because the scale is logarithmic, deep time whizzes by
 * and recent history unfolds slowly.
 */
const FULL_TRAVERSAL_SECONDS = 60;
const PALEO_YEARS_PER_SECOND = 8_000_000;

/**
 * When zoomed in, the playhead advances linearly at this fraction of the
 * visible window per second (at 1× speed) — so a window of any size takes a
 * steady ~12 seconds to cross before it pages onward.
 */
const ZOOMED_FRACTION_PER_SEC = 0.08;

/** Used only if a tour step somehow has neither `year` nor `ma`. */
const PRESENT_FALLBACK_YEAR = 2026;

interface TimeRiftState {
  snapshot: string;
  leftYearsBP: number;
  split: number;
}

export default function App() {
  const { intro, setIntro, seconds, setSeconds, paused, setPaused, seek } = useIntro(() =>
    shouldPlayIntro(location.search, showEnabled(), hasSeenIntro()));
  // Explicit replay takes precedence over a saved close-up and date.
  const initialScene = useRef(readSceneState(intro === null ? location.search : '')).current;
  const layerStartsOn = (key: SceneLayerKey) => initialScene.layers?.has(key) ?? true;
  const [yearsBP, setYearsBP] = useState<number>(initialScene.yearsBP);
  // The globe's heavy per-tick work (markers, borders, drift) follows a
  // throttled timeline value — ~10×/second instead of the play loop's 60 — so
  // playback stays smooth. The playhead + readout still use the raw `yearsBP`.
  // How hard the globe is allowed to work while time is moving depends on the
  // machine — a flat 100 ms meant ten full rebuilds a second on a laptop
  // drawing every pixel with its CPU. See lib/renderTier.ts: the globe idles at
  // 60 fps on such a machine and collapses only once the timeline moves, so the
  // fix belongs here rather than in the renderer.
  const heavyMs = useRef(heavyThrottleMs()).current;
  const heavyYearsBP = useThrottledValue(yearsBP, heavyMs);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  // Timeline zoom level (index into ZOOM_SPANS). Default = full range (classic
  // log overview, detail rail hidden). Lifted here so the play loop can pace.
  const [zoomIdx, setZoomIdx] = useState(initialScene.zoomIdx);

  // Content + layer state.
  const [sites, setSites] = useState<AncientSite[]>([]);
  const [battles, setBattles] = useState<Battle[]>([]);
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [offline, setOffline] = useState(() => !navigator.onLine);
  const [dataUnavailable, setDataUnavailable] = useState(false);
  const [globeFailed, setGlobeFailed] = useState(false);
  const textViewButton = useRef<HTMLButtonElement>(null);
  const returningToGlobe = useRef(false);
  const [textMode, setTextMode] = useState(() => new URLSearchParams(window.location.search).get('text') === '1');
  useEffect(() => {
    const connectivity = () => setOffline(!navigator.onLine);
    const unavailable = () => setDataUnavailable(true);
    window.addEventListener('online', connectivity);
    window.addEventListener('offline', connectivity);
    window.addEventListener(DATA_FAILURE_EVENT, unavailable);
    return () => {
      window.removeEventListener('online', connectivity);
      window.removeEventListener('offline', connectivity);
      window.removeEventListener(DATA_FAILURE_EVENT, unavailable);
    };
  }, []);
  useEffect(() => {
    if (textMode || globeFailed || !returningToGlobe.current) return;
    returningToGlobe.current = false;
    textViewButton.current?.focus();
  }, [textMode, globeFailed]);
  const dismissDataNotice = () => {
    setDataUnavailable(false);
    if (textMode || globeFailed) document.getElementById('text-history-heading')?.focus();
    else textViewButton.current?.focus();
  };
  const openText = () => {
    setIsPlaying(false);
    if (intro) endIntro();
    setTextMode(true);
    setViewRegion(null);
  };
  const failGlobe = () => {
    setGlobeFailed(true);
    openText();
  };
  const [fauna, setFauna] = useState<Fauna[]>([]);
  const [videos, setVideos] = useState<VideoPin[]>([]);
  const [showSites, setShowSites] = useState(layerStartsOn('sites'));
  const [showBorders, setShowBorders] = useState(layerStartsOn('borders'));
  const [showFlags, setShowFlags] = useState(layerStartsOn('flags'));
  const [showBattles, setShowBattles] = useState(layerStartsOn('battles'));
  const [showCampaigns, setShowCampaigns] = useState(layerStartsOn('campaigns'));
  const [showFauna, setShowFauna] = useState(layerStartsOn('fauna'));
  // Videos are a small, curated layer and they are ON by default: there are a
  // handful, they never crowd anything, and a film the Captain chose is worth
  // more screen than the twelfth castle in view.
  const [showVideos, setShowVideos] = useState(layerStartsOn('videos'));
  const [showSeaLevel, setShowSeaLevel] = useState(layerStartsOn('seas'));
  const [showRivers, setShowRivers] = useState(layerStartsOn('rivers'));
  // Imported-event categories — each gets its own Layers switch. Battles fold
  // into "Wars & battles" (showBattles) and monuments into "Ancient sites"
  // (showSites); cities, disasters and science get their own toggles below.
  const [showCities, setShowCities] = useState(layerStartsOn('cities'));
  const [showDisasters, setShowDisasters] = useState(layerStartsOn('disasters'));
  const [showEvents, setShowEvents] = useState(layerStartsOn('events'));
  const [showScience, setShowScience] = useState(layerStartsOn('science'));
  const [showPeople, setShowPeople] = useState(layerStartsOn('people'));
  // Sub-layer filters — the kinds switched OFF inside a layer (see
  // lib/subLayers). Opt-out by design: an empty set means "show everything",
  // so a disaster type the classifier has never met can never be hidden by a
  // checkbox nobody added. Remembered between visits, like the layer switches.
  const [offSubs, setOffSubs] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem('ce_off_subs');
      return new Set<string>(raw ? (JSON.parse(raw) as string[]) : []);
    } catch {
      return new Set<string>();
    }
  });
  // Stable (useCallback), so the memoised LayersPanel skips the re-render
  // the play loop would otherwise give it every frame.
  const toggleSub = useCallback((kind: string, on: boolean) => {
    setOffSubs((prev) => {
      const next = new Set(prev);
      if (on) next.delete(kind);
      else next.add(kind);
      try {
        localStorage.setItem('ce_off_subs', JSON.stringify([...next]));
      } catch {
        /* storage blocked — the choice just won't stick between visits */
      }
      return next;
    });
  }, []);
  // Counts shown beside each sub-row, so the panel is honest about what is
  // actually in the data rather than implying an even spread.
  const subCounts = useMemo(() => countSubKinds(events), [events]);
  const enabledEventCats = useMemo(() => {
    const s = new Set<string>();
    if (showBattles) s.add('battle');
    if (showSites) s.add('monument');
    if (showCities) s.add('city');
    if (showDisasters) s.add('disaster');
    if (showScience) {
      s.add('invention');
      s.add('discovery');
    }
    if (showPeople) s.add('person');
    // Treaties, conferences, summits — the imported 'event' category (the
    // Captain caught these ignoring the panel: they had no toggle).
    if (showEvents) s.add('event');
    return s;
  }, [showBattles, showSites, showCities, showDisasters, showEvents, showScience, showPeople]);
  // Which events the zoomed-in mural is showing, so the globe shows the same set
  // (null = not zoomed → globe uses its own "current era" window).
  const [muralEventIds, setMuralEventIds] = useState<string[] | null>(null);
  // Harvested long-tail history streams in by 20° cell as the camera settles
  // over a region (see lib/regionChunks + scripts/harvest-world.mjs). The
  // index is fetched once; missing index = harvest not run yet = feature off.
  // Held as the promise, so pans made while it is still downloading share one fetch.
  const regionIndexRef = useRef<Promise<RegionIndex | null> | null>(null);
  const loadedCellsRef = useRef(new Set<string>());
  // Tiled-skeleton state (docs/plan-spatial-tiling.md).
  const tileManifestRef = useRef<Promise<TileManifest | null> | null>(null);
  const loadedTilesRef = useRef(new Set<string>());
  // The patch of Earth the camera is looking at (null = orbit / whole globe);
  // when set, the timeline tells that region's own story.
  const [viewRegion, setViewRegion] = useState<{ w: number; s: number; e: number; n: number } | null>(null);
  // The globe's camera zoom tier (0 orbit .. 3 below 1,200 km), reported with the
  // view region. Step B: tiers 1 and 2 stream major tiles only; tier 3 adds the rest.
  const [viewZoomTier, setViewZoomTier] = useState(0);
  // The ground directly under the camera — where you are STANDING, as opposed
  // to the patch of Earth in shot. The Sky and Weather dial runs off this: its
  // sun altitude, its solar clock, and above all the eclipse finder, which asks
  // "what is the next eclipse visible from HERE". Using the view rectangle's
  // centre instead put "here" at 0°N 0°E in the Gulf of Guinea the moment the
  // whole globe was on screen — which is the app's own opening view — so the
  // Eclipses row served up an event in the South Atlantic and the shadow duly
  // crossed an ocean nobody was looking at.
  const [viewCentre, setViewCentre] = useState<{ lon: number; lat: number }>({ lon: -0.12, lat: 51.5 });
  useEffect(() => {
    if (!viewRegion) return;
    void (async () => {
      regionIndexRef.current ??= loadRegionIndex(import.meta.env.BASE_URL);
      const idx = await regionIndexRef.current;
      if (!idx) return;
      const keys = cellKeysForRect(viewRegion).filter(
        (k) => idx.cells[k] && !loadedCellsRef.current.has(k),
      );
      if (keys.length === 0) return;
      for (const k of keys) loadedCellsRef.current.add(k);
      const fresh = (
        await Promise.all(keys.map((k) => loadRegionChunk(import.meta.env.BASE_URL, k, () => loadedCellsRef.current.delete(k))))
      ).flat();
      // Merged even if the view has moved on since: these keys are already
      // marked loaded, so dropping the result would lose them for the visit.
      if (fresh.length) setEvents((prev) => mergeNewEvents(prev, fresh));
    })();
  }, [viewRegion]);
  // Tiled skeleton: stream the core-index tiles the current view + timeline
  // window need, mirroring the region-chunk loader above but keyed on the 10° cell
  // grid and era buckets. Tiles go through a small scheduler (lib/tileQueue.ts): at
  // most MAX_TILE_FETCHES at once, nearest the view centre first, and tiles that
  // have not started when the view changes are dropped (and un-marked, so they are
  // requested again if the camera returns). A tile already in flight is still merged.
  const tileSchedulerRef = useRef<TileScheduler | null>(null);
  const tileRequestRef = useRef(0);
  const tileBufferRef = useRef<TimelineEvent[]>([]);
  const tileFlushRef = useRef<number | null>(null);
  useEffect(() => {
    if (!viewRegion) return;
    const requestId = ++tileRequestRef.current;
    void (async () => {
      tileManifestRef.current ??= loadTileManifest(import.meta.env.BASE_URL);
      const manifest = await tileManifestRef.current;
      // A newer view arrived while the manifest was loading: it will do the work.
      if (!manifest || requestId !== tileRequestRef.current) return;
      tileSchedulerRef.current ??= createTileScheduler(
        (t) => loadTile(import.meta.env.BASE_URL, t.cell, t.bucket, () => {
          window.setTimeout(() => loadedTilesRef.current.delete(tileKey(t.cell, t.bucket, t.layer)), 10_000);
        }, t.layer ?? 'major'),
        (fresh) => {
          // Batched: one state update per ~100 ms instead of one per tile.
          tileBufferRef.current.push(...fresh);
          tileFlushRef.current ??= window.setTimeout(() => {
            tileFlushRef.current = null;
            const batch = tileBufferRef.current;
            tileBufferRef.current = [];
            if (batch.length) setEvents((prev) => mergeNewEvents(prev, batch));
          }, 100);
        },
      );
      const scheduler = tileSchedulerRef.current;
      // The view changed: whatever has not started is stale. Un-mark it first so
      // tilesToLoad can ask for it again if it is still wanted.
      for (const t of scheduler.dropPending()) loadedTilesRef.current.delete(tileKey(t.cell, t.bucket, t.layer));
      const cells = cellsForRect(viewRegion, 10, 10); // one-cell margin, seamless pan
      const buckets = bucketsForWindow({ centerBP: heavyYearsBP, span: ZOOM_SPANS[zoomIdx] });
      const need = tilesToLoad(manifest, cells, buckets, loadedTilesRef.current, viewZoomTier >= 3);
      if (need.length === 0) return;
      const lonSpan = viewRegion.e >= viewRegion.w ? viewRegion.e - viewRegion.w : 360 - (viewRegion.w - viewRegion.e);
      let lon = viewRegion.w + lonSpan / 2;
      if (lon > 180) lon -= 360;
      scheduler.enqueue(sortTilesByDistance(
        need,
        { lat: (viewRegion.s + viewRegion.n) / 2, lon },
        bucketFor(yearsBPToYear(heavyYearsBP)),
      ));
    })();
  }, [viewRegion, heavyYearsBP, zoomIdx, viewZoomTier]);
  // The imported event you just picked (search/click) — its globe marker stays
  // visible even when the declutter caps would have hidden it.
  // The searched-for / flown-to event — kept as the OBJECT, because a quiet
  // one picked from the search index is not among the events in memory.
  const [focusEvent, setFocusEvent] = useState<TimelineEvent | null>(null);
  const [campaignLabel, setCampaignLabel] = useState<string | null>(null);
  const [selection, setPanel] = useState<PanelContent | null>(null);
  // Globe, search, timeline and shared links all land here. Recheck a
  // selection made before the curated data arrived, before panel hydration.
  const panel = useMemo(() => {
    if (selection?.event?.category !== 'battle') return selection;
    const matches = battleCandidates(selection.event, battles);
    return matches.length === 1 ? battleToPanel(matches[0]) : selection;
  }, [selection, battles]);
  const closePanel = () => {
    setPanel(null);
    setFocusEvent(null);
  };
  // Escape closes the info panel (when nothing opened later is on top of it).
  useEscape(closePanel, !!panel);
  const panelRef = useRef(panel);
  panelRef.current = panel;
  const [toast, setToast] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((t) => (t === msg ? null : t)), 3600);
  };
  // Bumped whenever a directed battle starts loading or is abandoned, so a
  // slow load cannot stage itself over whatever the visitor did next.
  const sceneRequest = useRef(0);
  const [battleViews, setBattleViews] = useState<Record<string, BattleViewData>>({});
  // A battle currently staged ON the globe (armies standing at the real site).
  const [globeBattle, setGlobeBattle] = useState<{
    id: string;
    view: BattleViewData;
    phase: number;
    /** An on-map reconstruction run by the Battle Director (battleDirector.ts). */
    directed?: { def: DirectedBattle; scene: DirectedScene };
  } | null>(null);
  const [showAbout, setShowAbout] = useState(false);
  const [showManifest, setShowManifest] = useState(false);

  const [skyOpen, setSkyOpen] = useState(false);
  const toggleSky = () => setSkyOpen(open => !open);
  const view = useGlobeView(skyOpen, toggleSky);
  // Entering fullscreen opens Sky & Weather ONCE, whatever is on the globe.
  // Keyed to real fullscreen, not to `immersive`: restoring the controls under
  // F11 is not leaving, so it must not reopen a panel the visitor closed.
  const fullscreenRef = useRef(view.fullscreen);
  fullscreenRef.current = view.fullscreen;
  const skyAutoOpened = useRef(false);
  const introDone = intro === null;
  useEffect(() => {
    if (!view.fullscreen) skyAutoOpened.current = false;
    else if (introDone && !skyAutoOpened.current) {
      skyAutoOpened.current = true;
      setSkyOpen(true);
    }
  }, [view.fullscreen, introDone]);
  // The × and Escape remove the panel from under the keyboard: hand focus back
  // to whichever control opens it again.
  const closeSky = () => {
    if (document.querySelector('.app-sky')?.contains(document.activeElement)) {
      ['[data-sky-toggle]', '.app-menu-btn', '.view-controls button']
        .flatMap((s) => Array.from(document.querySelectorAll<HTMLElement>(s)))
        .find((el) => el.getClientRects().length > 0)?.focus();
    }
    setSkyOpen(false);
  };
  // Refit whenever the header returns (including after Intro or Text view).
  const brandRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = document.documentElement;
    const fit = () => {
      const brand = brandRef.current;
      const vw = window.innerWidth;
      let level = 0;
      if (brand && vw > 760) {
        const searchLeft = document.querySelector('.search-box')?.getBoundingClientRect().left ?? 0;
        for (; level < 4; level++) {
          root.dataset.barFit = String(level);
          if (brand.getBoundingClientRect().right + 12 <= searchLeft) break;
        }
      }
      root.dataset.barFit = String(level);
      if (brand) root.style.setProperty('--below-brand', (brand.getBoundingClientRect().bottom + 8) + 'px');
    };
    fit();
    window.addEventListener('resize', fit);
    void document.fonts?.ready.then(fit);
    return () => window.removeEventListener('resize', fit);
  }, [intro, textMode, globeFailed, view.hidden]);
  const [showWelcome, setShowWelcome] = useState(() => intro === null && !hasSeenWelcome());
  const endIntro = useCallback(() => {
    setIntro(null);
    markIntroSeen();
    markWelcomeSeen();
  }, []);
  useEscape(endIntro, intro !== null);
  // The floating frames over the globe (⋯ menu toggles): Weather & Sky for
  // everyone — it lights the REAL globe by the real sun — and the compass.
  // Escape closes Sky and Weather too (keyboard users have no other quick way out).
  useEscape(closeSky, skyOpen);
  // In fullscreen every other panel is hidden, so Escape must not go to one of them.
  useEscape(closeSky, skyOpen && view.immersive);
  const [compassOpen, setCompassOpen] = useState(false);
  const [seaOpen, setSeaOpen] = useState(false);
  const [sky, setSky] = useState({
    date: new Date(),
    solarHours: 12,
    auto: false,
    moonPhase: 0.5,
    temperature: 18,
    cloud: 0.15,
  });
  // The eclipse standing on the globe (queue item 9): the instant of greatest
  // eclipse we have travelled to, whether its shadow is currently sweeping, and
  // how much of the sun is covered where we are looking — which is what turns
  // the dial's sun into a corona.
  const [eclipseSweep, setEclipseSweep] = useState<{
    peak: Date;
    playing: boolean;
    obscuration: number;
  } | null>(null);
  // "Reduce motion" (in the ⋮ menu) sets a root attribute; CSS then stills the
  // app's transitions and animations for anyone who finds movement distracting.
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    document.documentElement.toggleAttribute('data-reduce-motion', reduceMotion);
  }, [reduceMotion]);
  // The ship's colours (⋯ menu → Settings). main.tsx has already painted the
  // saved choice before first render; this only carries it into the UI and
  // repaints when the Captain picks another.
  const [skin, setSkinState] = useState<SkinId>(loadSkin);
  // Reading register (⋯ → Settings): Explorer, Scholar or Curious Reader. One
  // set of facts, three voices — lib/tone.ts retells each panel on its way to
  // the screen. Casual also bumps the type scale via a root attribute.
  // ── "Play all of history" (roadmap 12), behind ?show=1, DEFAULT OFF ──────
  // The engine lives in lib/showReel.ts: a pacing curve over the log timeline,
  // per-chapter layer orchestration, and screen time shared by how much there
  // actually is to see. This is only the wiring that drives the app from it.
  // UNFINISHED BY DESIGN — the roadmap says the final pacing wants the
  // Captain's live eye, so this lands the engine and stops.
  const showMode = useRef(showEnabled()).current;
  const [showRunning, setShowRunning] = useState(false);
  const [showCaption, setShowCaption] = useState<string | null>(null);
  const showScript = useMemo(
    () => (showMode ? buildShowScript(events.map((e) => yearToYearsBP(e.startYear))) : []),
    [showMode, events],
  );

  const [tone, setToneState] = useState<ToneId>(getTone);
  const changeTone = (id: ToneId) => {
    setToneState(id);
    persistTone(id);
  };
  const changeSkin = (id: SkinId) => {
    setSkinState(id);
    applySkin(id);
    saveSkin(id);
  };
  // "GPU border cache" (⋯ menu → Settings): keep a generous window of border
  // frames resident on the GPU so time-travel is instant, or run lean on a
  // constrained machine. Defaults ON and remembers the choice per device.
  const [gpuBorderCache, setGpuBorderCache] = useState(() => {
    try {
      return localStorage.getItem('ce_gpu_borders') !== '0';
    } catch {
      return true;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem('ce_gpu_borders', gpuBorderCache ? '1' : '0');
    } catch {
      /* storage blocked — the choice just won't stick */
    }
    globeRef.current?.setGpuBorderCache(gpuBorderCache);
  }, [gpuBorderCache]);

  // ARMY DENSITY (⋯ menu → Settings): each unit is a BLOCK of figures on the
  // globe, and this is how crowded those blocks are. Defaults off the render
  // tier so a machine with no graphics card gets sparse ranks without anyone
  // having to know why, then remembers whatever the viewer chooses.
  const [figureDensity, setFigureDensity] = useState(() => {
    try {
      const saved = localStorage.getItem('ce_figure_density');
      if (saved) return clampDensity(parseFloat(saved));
    } catch {
      /* storage blocked — fall through to the machine's own default */
    }
    const tier = budgetTier(); // a phone starts sparse, like a CPU renderer
    return tier === 'software' ? 0.4 : tier === 'modest' ? 0.8 : 1;
  });
  useEffect(() => {
    try {
      localStorage.setItem('ce_figure_density', String(figureDensity));
    } catch {
      /* storage blocked — the choice just won't stick */
    }
    setBattleFigureDensity(figureDensity);
  }, [figureDensity]);

  // The schematic map. It lives in the battle's side panel by default and
  // pops out into a movable window over the globe on request.
  const [battleMapOpen, setBattleMapOpen] = useState(true);
  const [battleMapPopped, setBattleMapPopped] = useState(false);

  // Changing the density restages whatever is already on the field, so the
  // ranks visibly fill out (or thin) while you drag the control.
  const changeFigureDensity = (d: number) => {
    const v = clampDensity(d);
    setFigureDensity(v);
    setBattleFigureDensity(v);
    if (globeBattle && !globeBattle.directed) {
      const b = battles.find((x) => x.id === globeBattle.id);
      if (b) {
        showBattleOnGlobe(b.lat, b.lon, globeBattle.view, b.year);
        setGlobeBattlePhase(globeBattle.view, globeBattle.phase);
      }
    }
  };
  // A newer build has been deployed since this tab loaded — offer a refresh.
  const [newVersion, setNewVersion] = useState(false);

  useEffect(() => {
    // The build baked into THIS running code. If the server's version.json
    // reports a different build, the tab is stale — even if it loaded old
    // bytes to begin with (the case a "changed-while-open" check would miss).
    const running = typeof __BUILD_ID__ === 'number' ? __BUILD_ID__ : 0;
    const check = () =>
      fetch(`${import.meta.env.BASE_URL}version.json`, { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((j: { build?: number } | null) => {
          if (!j?.build) return;
          if (running && j.build !== running) setNewVersion(true);
        })
        .catch(() => {
          /* offline or dev — no toast */
        });
    void check();
    const timer = window.setInterval(check, 10 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, []);
  const [, setPortraitsReady] = useState(false);
  const [tours, setTours] = useState<Tour[]>([]);
  const [activeTour, setActiveTour] = useState<Tour | null>(null);
  const [tourStep, setTourStep] = useState(0);

  const globeRef = useRef<GlobeHandle | null>(null);
  const [timeRift, setTimeRift] = useState<TimeRiftState | null>(null);

  const captureRiftLeft = () => {
    const snapshot = globeRef.current?.captureFrame();
    if (!snapshot) {
      showToast('This map imagery cannot be captured here. Try the modern or Natural Earth view.');
      return;
    }
    setIsPlaying(false);
    setTimeRift((current) => ({
      snapshot,
      // The globe follows the throttled value, so label the frozen frame with
      // the exact moment that was actually rendered rather than a playhead
      // that may be a few milliseconds ahead during playback.
      leftYearsBP: heavyYearsBP,
      split: current?.split ?? 50,
    }));
  };

  const closeTimeRift = () => {
    setTimeRift(null);
  };

  const toggleTimeRift = () => {
    if (timeRift) closeTimeRift();
    else captureRiftLeft();
  };

  const enabledLayerKeys = (): SceneLayerKey[] => {
    const keys: SceneLayerKey[] = [];
    if (showSites) keys.push('sites');
    if (showBorders) keys.push('borders');
    if (showFlags) keys.push('flags');
    if (showBattles) keys.push('battles');
    if (showCampaigns) keys.push('campaigns');
    if (showFauna) keys.push('fauna');
    if (showVideos) keys.push('videos');
    if (showSeaLevel) keys.push('seas');
    if (showRivers) keys.push('rivers');
    if (showCities) keys.push('cities');
    if (showDisasters) keys.push('disasters');
    if (showEvents) keys.push('events');
    if (showScience) keys.push('science');
    if (showPeople) keys.push('people');
    return keys;
  };

  const shareScene = async () => {
    const url = buildSceneUrl(window.location.href, {
      yearsBP,
      zoomIdx,
      layers: enabledLayerKeys(),
      feature: panel?.feature,
      // Restore WHERE you're looking, not just WHEN — so a link to a battle
      // seen from 300 m up reopens at 300 m over that field, not in orbit.
      camera: globeRef.current?.getCamera() ?? null,
    });
    try {
      await navigator.clipboard.writeText(url);
      return 'Link copied';
    } catch {
      window.history.replaceState(null, '', url);
      return 'Copy the link from the address bar.';
    }
  };

  // THE GRAPHICS CARD RESET (see lib/gpuRecovery). The globe can never draw
  // again, so save this moment into the URL and reload straight back to it —
  // unless it keeps happening, when a reload loop would be worse than asking.
  const [gpuLost, setGpuLost] = useState<{ url: string; auto: boolean } | null>(null);
  const handleGraphicsLost = () => {
    const url = buildSceneUrl(window.location.href, {
      yearsBP: yearsBPRef.current,
      zoomIdx,
      layers: enabledLayerKeys(),
      camera: globeRef.current?.getCamera() ?? null,
    });
    const auto = registerReset();
    setIsPlaying(false);
    setGpuLost({ url, auto });
    if (auto) window.setTimeout(() => window.location.replace(url), 1500);
  };

  const yearsBPRef = useRef(yearsBP);
  useEffect(() => {
    yearsBPRef.current = yearsBP;
  }, [yearsBP]);

  // Keep an open "on the map" dossier honest as the timeline moves: rebuild it
  // for the new year so the ruling polity and its flag follow history instead of
  // freezing at the year you clicked. Gated on the current panel (read via ref so
  // this fires only on year change, never in a setPanel loop); closing the panel
  // or opening another one naturally stops the updates. Throttled year keeps it
  // cheap during playback.
  useEffect(() => {
    const p = panelRef.current;
    if (!p || !p.fly || !p.kicker?.startsWith('On the map')) return;
    const { lat, lon } = p.fly;
    const apply = () => {
      const cur = panelRef.current;
      // Only if it's still the same open dossier (user hasn't closed/moved on).
      if (!cur || !cur.fly || !cur.kicker?.startsWith('On the map')) return null;
      if (cur.fly.lat !== lat || cur.fly.lon !== lon) return null;
      const next = globeRef.current?.rebuildDossier(lat, lon);
      if (next) setPanel(next);
      return next ?? null;
    };
    const next = apply();
    // Border frames for a freshly-scrubbed year load async — if the polity
    // wasn't cached yet the rebuild comes back flagless; try once more shortly so
    // the flag isn't left blank after the timeline settles. (Superseded by the
    // next scrub via the cleanup.)
    if (next && !next.flag) {
      const t = window.setTimeout(apply, 500);
      return () => window.clearTimeout(t);
    }
  }, [heavyYearsBP]);

  useEffect(() => {
    loadAncientSites()
      .then(setSites)
      .catch((err) => console.error('Could not load ancient sites:', err));
    loadBattles()
      .then(setBattles)
      .catch((err) => console.error('Could not load battles:', err));
    // Fold in any places you found live on earlier visits.
    const foldCache = (evs: TimelineEvent[]) => {
      const cached = loadLiveCache();
      if (!cached.length) return setEvents((prev) => mergeNewEvents(prev, evs));
      const ids = new Set(evs.map((e) => e.id));
      setEvents((prev) => mergeNewEvents(prev, [...evs, ...cached.filter((e) => !ids.has(e.id))]));
    };
    // The headline LOD tier loads first + fast so the globe is never empty;
    // per-cell/era tiles then stream via the viewRegion effect. The full
    // monolithic index is only a fallback for a missing headline file.
    loadHeadline(import.meta.env.BASE_URL)
      .then((head) => (head.length ? foldCache(head) : loadEvents().then(foldCache)))
      .catch((err) => console.error('Could not load headline tier:', err));
    loadFauna()
      .then(setFauna)
      .catch((err) => console.error('Could not load fauna:', err));
    // One small file and a handful of rows, and it makes the videos searchable
    // from the first keystroke — so it rides along here rather than waiting
    // for idle like the battle choreography below.
    loadVideos(import.meta.env.BASE_URL)
      .then(setVideos)
      .catch((err) => console.error('Could not load videos:', err));
    // BATTLE CHOREOGRAPHY IS NOT A COLD-START COST. battle-views.json is 290 KB
    // and rising — the choreographer routine added 2,635 lines in a single week
    // — and its only consumer is visitBattle(), which cannot run until someone
    // has found a battle and clicked it. Fetching it in the boot race made every
    // visitor pay for a file most never open, on a connection and a CPU that
    // were already busy drawing the globe.
    //
    // Deferred to idle, so it is almost certainly resident long before anyone
    // reaches a battle. If someone is quicker than that, visitBattle already
    // falls back to a synthesised view — the same thing that happens today
    // whenever the fetch is simply slow, so this adds no new failure.
    // Called ON window, not as a bare reference: a detached Web API function
    // invoked with an undefined `this` throws "Illegal invocation" in Chrome,
    // and the throw here is silent — the fetch simply never happens and every
    // battle quietly falls back to synthesised choreography. Caught by
    // measuring, which is the only way it ever would have been.
    const w = window as unknown as {
      requestIdleCallback?: (c: () => void, o?: { timeout: number }) => void;
    };
    const idle = (cb: () => void) =>
      typeof w.requestIdleCallback === 'function'
        ? w.requestIdleCallback(cb, { timeout: 4000 })
        : window.setTimeout(cb, 1200);
    idle(() => {
      loadBattleViews()
        .then(setBattleViews)
        .catch((err) => console.error('Could not load battle views:', err));
    });
    loadTours()
      .then(setTours)
      .catch((err) => console.error('Could not load tours:', err));
    // Portrait manifest; the state bump re-renders any open panel with images.
    initPortraits().then(() => setPortraitsReady(true));
  }, []);

  // Jump the timeline to a battle, fly the camera there, and open its panel.
  const handleJumpToBattle = (battle: Battle) => {
    setIsPlaying(false);
    setYearsBP(yearToYearsBP(battle.year));
    setPanel(battleToPanel(battle));
    globeRef.current?.flyTo(battle.lon, battle.lat, BATTLE_FLY_ALTITUDE);
  };

  // The dial drives the REAL sun: solar time at a reference longitude converts
  // to UTC, and Cesium lights the day/night line accordingly.
  //
  // THAT REFERENCE IS PINNED, NOT LIVE, and the difference is worth spelling
  // out. If it tracks the camera, then "13:00" means one o'clock *wherever you
  // happen to be looking* — so panning west quietly winds the clock back, and
  // the terminator slides round the globe chasing you. The Captain caught it
  // straight away: "the dark side of the planet seems to follow me."
  //
  // Pinned, the dial names one real moment in time. Fly from London to Tokyo
  // and that moment holds still: the terminator stays where it belongs and you
  // arrive in Tokyo's night, which is the truth. The dial's own readouts
  // (sun altitude, the eclipse finder) still follow the camera — they answer
  // "what is the sky like HERE", which is a different and equally real
  // question. Re-pinned when the frame is opened and when an eclipse is jumped
  // to, so the dial always opens on a sensible local hour.
  const solarRefLonRef = useRef(viewCentre.lon);
  useEffect(() => {
    if (skyOpen) solarRefLonRef.current = globeBattle?.directed?.def.centre.lon ?? viewCentre.lon;
    // Deliberately NOT depending on viewCentre.lon: opening the frame is what
    // re-pins the reference, not every drag of the globe afterwards.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skyOpen]);

  useEffect(() => {
    if (!skyOpen) {
      if (!globeBattle?.directed) globeRef.current?.setSunLighting(false);
      return;
    }
    // While the eclipse sweep is running it owns Cesium's clock — the shadow
    // and the terminator have to march to the same time, and two writers would
    // just fight each other.
    if (eclipseSweep?.playing) return;
    globeRef.current?.setSunTime(sky.date, sky.solarHours, solarRefLonRef.current);

    // AND THE MOON GOES WITH IT. The dial is a time control, so both shadows on
    // screen must obey it — the Earth's own night, and the moon's. Before this
    // the shadow was painted once, when the eclipse was chosen, and never
    // again: you could wind the sun across the sky and the umbra sat there like
    // a sticker. Now it is recomputed for whatever instant the dial is naming.
    //
    // The instant is derived exactly as setSunTime derives it, from the same
    // pinned reference longitude, so landing on an eclipse and not touching the
    // dial reproduces its peak to the second.
    //
    // If no shadow touches Earth at that moment `setEclipseShadow` clears it,
    // which is the honest answer: wind two hours past a five-hour eclipse and
    // there is nothing there any more.
    if (!eclipseSweep) return;
    const utcMs =
      Date.UTC(sky.date.getUTCFullYear(), sky.date.getUTCMonth(), sky.date.getUTCDate()) +
      (sky.solarHours - solarRefLonRef.current / 15) * 3_600_000;
    globeRef.current?.setEclipseShadow(new Date(utcMs));
  }, [skyOpen, sky.date, sky.solarHours, eclipseSweep, eclipseSweep?.playing]);

  // The show's own clock. Separate from the timeline's `isPlaying` loop on
  // purpose: that one scrubs at a chosen speed, this one follows a script and
  // switches layers as it goes. They must never both drive the playhead, so
  // starting the show stops the scrubber.
  useEffect(() => {
    if (!showRunning || showScript.length === 0) return;
    const startedAt = performance.now();
    let raf = 0;
    // Same weak-machine throttle as the Play loop below.
    const minStep = playFrameMs();
    let lastPaint = 0;
    const step = (now: number) => {
      if (minStep > 0 && now - lastPaint < minStep) {
        raf = requestAnimationFrame(step);
        return;
      }
      lastPaint = now;
      const frame = showFrameAt(showScript, (performance.now() - startedAt) / 1000);
      if (!frame) return;
      setYearsBP(frame.yearsBP);
      setShowCaption(frame.beat.caption);
      // Layers follow the chapter: drift belongs to deep time, borders and
      // battles do not exist before there are states and armies.
      setShowBorders(frame.beat.layers.borders);
      setShowBattles(frame.beat.layers.battles);
      setShowSites(frame.beat.layers.sites);
      setShowFauna(frame.beat.layers.fauna);
      if (frame.done) {
        setShowRunning(false);
        setShowCaption(null);
        return;
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [showRunning, showScript]);

  // Closing the Weather & Sky frame packs the eclipse away with it — the shadow
  // belongs to the dial that found it.
  useEffect(() => {
    if (skyOpen) return;
    globeRef.current?.stopEclipse();
    setEclipseSweep(null);
  }, [skyOpen]);

  // Both direct scrubbing and the dial's automatic clock drive the field.
  useEffect(() => {
    if (!skyOpen || !globeBattle?.directed) return;
    const phase = stageAtHour(sky.solarHours, globeBattle.directed.scene.stages.map(stageHour));
    if (phase === globeBattle.phase) return;
    setGlobeBattlePhase(globeBattle.view, phase);
    setGlobeBattle({ ...globeBattle, phase });
  }, [skyOpen, sky.solarHours, globeBattle]);

  // The dial's play button: the day rolls on while it's unpaused.
  useEffect(() => {
    if (!skyOpen || !sky.auto) return;
    const t = window.setInterval(
      () => setSky((s) => ({ ...s, solarHours: (s.solarHours + 0.12) % 24 })),
      250,
    );
    return () => window.clearInterval(t);
  }, [skyOpen, sky.auto]);

  // THE GLOBE IS THE VIEWER: no pop-up scene. Place the monument's model at
  // its real site, make sure the timeline sits in an era where it stands,
  // switch the Sites layer on, and dive the camera down to it.
  const visitMonument = (m: NonNullable<PanelContent['monument3d']>) => {
    setIsPlaying(false);
    // Nudge to the year the model is ACTUALLY born on the globe (a curated
    // placement's build year, not the event's looser date) so it stands the
    // instant you arrive — the Eye no longer waits a year to appear.
    const placedYear = ensurePlacement(m) ?? m.builtYear;
    setShowSites(true);
    if (placedYear != null && yearsBP > yearToYearsBP(placedYear)) {
      setYearsBP(yearToYearsBP(placedYear));
    }
    globeRef.current?.flyToMonument(m.lon, m.lat, fitFor(m.title, m.model).widthM, viewPitchFor(m.model));
  };

  // PLATO'S ATLANTIS, IMAGINED (the Captain, 15 Oct 2026). A toggle in the
  // Richat panel — the real landform stays the default view. Switching it on
  // rises high over West Africa, raises the sea +200 m with the SAME manual
  // sea engine the Sea level frame drives (a fixed handful of steps, all
  // timers cancelled on the way out — no self-re-arming update, see PR #4),
  // then dives onto the city. Off, or leaving the site, hands the sea back
  // exactly as the visitor had it.
  const [atlantisOn, setAtlantisOn] = useState(false);
  /** Bumped when a search turns the vision on, so the panel scrolls to it. */
  const [atlantisReveal, setAtlantisReveal] = useState(0);
  /** The sea level the visitor last chose in the Sea level frame (null = today). */
  const userSeaRef = useRef<number | null>(null);
  const atlantisTimers = useRef<number[]>([]);
  const clearAtlantisTimers = () => {
    for (const t of atlantisTimers.current) window.clearTimeout(t);
    atlantisTimers.current = [];
  };
  const setUserSea = (m: number | null) => {
    userSeaRef.current = m;
    clearAtlantisTimers(); // the visitor's own hand on the water wins
    globeRef.current?.setManualSea(m);
  };
  const startAtlantis = (m: NonNullable<PanelContent['monument3d']>) => {
    clearAtlantisTimers();
    setIsPlaying(false);
    setAtlantisOn(true);
    setAtlantisVision(true);
    setYearsBP(yearToYearsBP(ensurePlacement(m) ?? DELUGE_STAGES[0].year));
    setShowSites(true);
    // High enough to see the Atlantic come in (the sea painting is a
    // world-scale layer, shown above ~300 km).
    globeRef.current?.flyTo(m.lon, m.lat, 3_000_000);
    // One step, not a rising tide, on weak machines and for reduced motion.
    const still = budgetTier() === 'software' || reducedMotion();
    const steps = atlantisSeaSteps(userSeaRef.current, ATLANTIS_SEA_M, still ? 1 : 8);
    const STEP_MS = 550;
    const t0 = 2200;
    steps.forEach((sea, i) => {
      atlantisTimers.current.push(window.setTimeout(() => globeRef.current?.setManualSea(sea), t0 + i * STEP_MS));
    });
    atlantisTimers.current.push(window.setTimeout(() => {
      atlantisTimers.current = [];
      globeRef.current?.flyToMonument(m.lon, m.lat, ATLANTIS_VIEW_M, ATLANTIS_PITCH_DEG);
    }, t0 + steps.length * STEP_MS + 1200));
  };
  const stopAtlantis = () => {
    clearAtlantisTimers();
    setAtlantisOn(false);
    setAtlantisVision(false);
    globeRef.current?.setManualSea(userSeaRef.current);
  };
  // Leaving the site (closing the panel or opening another) ends the vision.
  useEffect(() => {
    if (atlantisOn && panel?.monument3d?.model !== 'rings') stopAtlantis();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panel, atlantisOn]);
  useEffect(() => () => clearAtlantisTimers(), []);
  // Its destruction in six stages: the timeline, the panel's Play and stage
  // buttons, the flood and the sky, all kept in step.
  const deluge = useAtlantisDeluge({
    on: atlantisOn, yearsBP, setYearsBP, sky, setSky,
    stopTimeline: () => setIsPlaying(false),
    solarLon: solarRefLonRef,
    cameraFree: !timeRift,
    settle: () => {
      if (!atlantisTimers.current.length) return; // it has opened already
      clearAtlantisTimers();
      globeRef.current?.setManualSea(ATLANTIS_SEA_M);
    },
  });
  // Its storm shows at any height the city does, with the dial open or shut.
  const delugeNow = atlantisOn && atlantisInView(viewZoomTier, viewCentre) ? DELUGE_STAGES[deluge.stage] : null;

  // THE GLOBE IS THE BATTLEFIELD: nudge the timeline to the day, dive to
  // the real ground, and raise the armies where they actually fought.
  const visitBattle = (id: string, fly = true) => {
    const directed = directedBattle(id);
    if (directed) { void openDirectedBattle(directed, fly); return; }
    sceneRequest.current++;
    const battle = battles.find((b) => b.id === id);
    if (!battle) return;
    const raw = battleViews[id] ?? synthesizeBattleView(battle);
    // MOST CURATED VIEWS PREDATE `loser` AND `severity` — 17 of 28 carry
    // neither, so without this every formation on the field thinned at the
    // victor's gentle rate and the beaten side never visibly broke. Read the
    // loser off the victor string and the toll off the casualty record, the
    // same way the old 2D view did before the globe became the battlefield.
    const view = {
      ...raw,
      loser: raw.loser ?? inferLoser(battle.victor, raw.sides.a.name, raw.sides.b.name),
      severity: raw.severity ?? casualtyScale(battle.casualties),
    };
    setIsPlaying(false);
    setYearsBP(yearToYearsBP(battle.year));
    if (fly) globeRef.current?.flyToMonument(battle.lon, battle.lat, 900);
    showBattleOnGlobe(battle.lat, battle.lon, view, battle.year);
    setGlobeBattle({ id, view, phase: 0 });
    // The sky over the field is the sky of the day: the dial opens set to
    // the battle's real season, a morning sun, and a temperature that fits
    // the latitude and month. Each phase then wears the day on.
    const date = parseBattleDate(battle.dateLabel) ?? new Date(Date.UTC(2026, 6, 15));
    setSky((s) => ({
      ...s,
      date,
      solarHours: 9.5,
      auto: false,
      temperature: seasonalTemperature(battle.lat, date),
    }));
    // In fullscreen it opened on the way in; if it is shut now, the visitor shut it.
    if (!fullscreenRef.current) setSkyOpen(true);
  };

  // Move keyboard focus to the staged battle's title once its HUD is committed.
  // A single animation frame can run before React commits the new HUD (seen
  // with the #272 Sky toggle state), which left focus on <body>.
  const directedKey = globeBattle?.directed?.def.key;
  useEffect(() => {
    if (!directedKey) return;
    const frame = requestAnimationFrame(() => document.getElementById(directedKey + '-map-title')?.focus());
    return () => cancelAnimationFrame(frame);
  }, [directedKey]);

  const sceneStill = () => isLite() || reducedMotion();
  // The Sun stands where it did at the stage's local mean time on the day.
  const sceneLight = (def: DirectedBattle, scene: DirectedScene, index: number) => {
    const hours = stageHour(scene.stages[index]);
    // The dial may already be open (fullscreen), pinned to somewhere else.
    solarRefLonRef.current = def.centre.lon;
    setSky((current) => ({ ...current, date: def.skyDay, solarHours: hours, auto: false }));
    globeRef.current?.setSunLighting(true);
    globeRef.current?.setSunTime(def.skyDay, hours, def.centre.lon);
  };

  const openDirectedBattle = async (def: DirectedBattle, fly: boolean) => {
    const request = ++sceneRequest.current;
    try {
      const scene = await def.load(sceneStill, isLite());
      if (request !== sceneRequest.current) return;
      setIsPlaying(false);
      setYearsBP(yearToYearsBP(def.year));
      setZoomIdx(ZOOM_SPANS.length - 1);
      if (!fullscreenRef.current) setSkyOpen(false);
      closePanel();
      setBattleMapOpen(false);
      setBattleMapPopped(true);
      showBattleOnGlobe(def.centre.lat, def.centre.lon, scene.view, def.year, scene.field);
      setGlobeBattle({ id: def.battleId, view: scene.view, phase: 0, directed: { def, scene } });
      sceneLight(def, scene, 0);
      requestAnimationFrame(() => document.getElementById(`${def.key}-map-title`)?.focus());
      if (fly) globeRef.current?.flyToMonument(def.centre.lon, def.centre.lat, def.fly.width, def.fly.pitch);
    } catch {
      showToast(`The ${battles.find((b) => b.id === def.battleId)?.name ?? 'battlefield'} terrain could not load. The battle account remains available.`);
    }
  };

  // Search picks: jump to a site or an era.
  // Found by another name ("Atlantis" → the Richat)? Then show what was asked
  // for: the imagined city, not just the landform with a switch to hunt for.
  const handlePickSite = (site: AncientSite, viaAlias = false) => {
    setIsPlaying(false);
    setYearsBP(yearToYearsBP(site.builtYear));
    const content = siteToPanel(site);
    setPanel(content);
    if (viaAlias && content.monument3d?.model === 'rings') {
      setAtlantisReveal((n) => n + 1);
      // Already on: the sea is up, so just return to the city.
      if (atlantisOn) globeRef.current?.flyToMonument(site.lon, site.lat, ATLANTIS_VIEW_M, ATLANTIS_PITCH_DEG);
      else startAtlantis(content.monument3d);
      return;
    }
    if (content.fly) globeRef.current?.flyTo(content.fly.lon, content.fly.lat, content.fly.altitude);
  };

  const handlePickEra = (era: Era) => {
    setIsPlaying(false);
    setPanel(null);
    setYearsBP((era.startBP + era.endBP) / 2);
  };

  // Type a date/year in the search box and land on it. For historical years we
  // also drop into a tighter linear window so the year is legible, not lost in
  // the deep-time overview.
  const handlePickYear = (year: number) => {
    setIsPlaying(false);
    setPanel(null);
    setYearsBP(yearToYearsBP(year));
    if (year > -12000) setZoomIdx(1); // ~1,000-year window
  };

  // Explicit event seeks stop playback. Ordinary scrubs only update time.
  const seekEvent = (bp: number) => {
    setIsPlaying(false);
    setYearsBP(bp);
  };

  const trail = useLifeTrail(yearsBPToYear(yearsBP), year => {
    setActiveTour(null);
    handlePickYear(year);
    setZoomIdx(0);
  }, isPlaying || !!panel || !!activeTour || view.hidden, textMode || globeFailed, stops => {
    // Only explicit selections move the camera. Scrubbing leaves it alone.
    const centre = trailCentre(stops);
    globeRef.current?.flyTo(centre.lon, centre.lat, 10500000);
  });
  const trailRef = useRef(trail);
  trailRef.current = trail;
  const showTrail = (!!trail.person || trail.pending) && !panel && !view.hidden && !activeTour && !textMode && !globeFailed;
  useEscape(trail.close, showTrail);
  const selectPanel = (content: PanelContent) => {
    const id = content.event?.id;
    if (trail.pick(id)) return true;
    setPanel(content);
    if (id && content.event?.category === 'person' && trailIndex().status !== 'ready') {
      // The first person opened fetches the list of Life Trails. Swap to the
      // trail if it arrives promptly and nothing else has been opened since.
      const asked = performance.now();
      loadTrailIndex().then(list => {
        if (!list.some(p => p.id === id) || panelRef.current !== content || performance.now() - asked > 4000) return;
        setPanel(null);
        trailRef.current.pick(id);
      }).catch(() => {});
    }
    return false;
  };

  const handlePickTrail = useCallback((id: string) => {
    setPanel(null);
    setFocusEvent(null);
    setActiveTour(null);
    setIsPlaying(false);
    trailRef.current.pick(id);
  }, []);

  // Search picks from the imported world: jump the timeline, fly there, open the panel.
  const handlePickEvent = (e: TimelineEvent) => {
    seekEvent(yearToYearsBP(e.startYear));
    const selectedTrail = selectPanel(eventToPanel(e));
    setFocusEvent(e);
    if (!selectedTrail) globeRef.current?.flyToEvent(e.lon, e.lat);
  };

  // Search picks a COUNTRY: show a year it is on the map, fly to it, and open the
  // same "On the map" dossier a click opens. The dossier is built inside the
  // globe from the border snapshot — which, after a timeline jump, is still
  // loading — so it is re-applied a few times until the country's name lands.
  // Superseded the moment the visitor opens anything else.
  const countryTimers = useRef<number[]>([]);
  const handlePickCountry = (c: CountryRow, frames: number[]) => {
    setIsPlaying(false);
    countryTimers.current.forEach((t) => window.clearTimeout(t));
    countryTimers.current = [];
    const current = Math.round(yearsBPToYear(yearsBPRef.current));
    const year = yearToShow(c, frames, current);
    if (year !== current) setYearsBP(yearToYearsBP(year));
    // That year's own point: Rome in 500 BCE is not where Rome in 200 BCE is.
    const at = { ...c, ...placeIn(c, frames, year) };
    globeRef.current?.flyTo(at.lon, at.lat, altitudeFor(at));
    const open = (first: boolean) => {
      const cur = panelRef.current;
      // After the first, stop if the visitor has since opened something else.
      if (!first && !(cur?.kicker?.startsWith('On the map') && cur.fly?.lat === at.lat && cur.fly?.lon === at.lon)) return;
      // The name is passed as a hint: we KNOW which country was picked, and the
      // border snapshot that would otherwise name it may still be loading.
      const next = globeRef.current?.rebuildDossier(at.lat, at.lon, c.name);
      if (next) setPanel(next);
    };
    open(true);
    // Re-applied as the snapshot arrives, so the dossier's own list of that
    // country's events fills in. Generous, because a slow machine is slow.
    for (const ms of [500, 1500, 3000, 5000, 8000]) countryTimers.current.push(window.setTimeout(() => open(false), ms));
  };

  // "Look it up online": fetch a place we don't have from Wikidata, add it as a
  // live event (marker + panel), and remember it for next time.
  const handleWebSearch = async (query: string) => {
    showToast(`Searching the web for “${query}”…`);
    const found = await fetchByName(query);
    if (!found.length) {
      showToast(`Couldn't find “${query}” online.`);
      return;
    }
    const ev = found[0];
    // ALREADY ON THE GLOBE? The check below only sees what is in memory, and
    // most of the globe is not: "Chatsworth House" is a monument dated 1553,
    // and looking it up online added a second pin — an 'event' at the 1700
    // fallback year (26 Sept 2026). Ask the whole index first, and open the
    // row we already have; it is better than anything a name search returns.
    {
      const indexRows = await loadSearchIndex(import.meta.env.BASE_URL);
      // By Wikidata id, or — for curated rows, which carry none (cur-chatsworth)
      // — by the same name within 10 km.
      const same = (x: string) => x.toLowerCase().replace(/[^a-z0-9]+/g, '');
      const near = (r: { lat: number; lon: number }) =>
        Math.hypot((r.lat - ev.lat) * 111, (r.lon - ev.lon) * 111 * Math.cos((ev.lat * Math.PI) / 180)) < 10;
      const row =
        (ev.wikidataId && indexRows.find((r) => rowToEvent(r).wikidataId === ev.wikidataId)) ||
        indexRows.find((r) => same(r.name) === same(ev.name) && near(r));
      const known = row ? rowToEvent(row) : null;
      if (known) {
        handlePickEvent(eventById.get(known.id) ?? known);
        showToast(`${known.name} is already on the globe`);
        return;
      }
    }
    setEvents((prev) =>
      prev.some((e) => e.id === ev.id || (ev.wikidataId && e.wikidataId === ev.wikidataId))
        ? prev
        : [...prev, ev],
    );
    addToLiveCache(ev);
    handlePickEvent(ev);
    showToast(`Added ${ev.name} · ${ev.startYear < 0 ? `${-ev.startYear} BCE` : `${ev.startYear} CE`}`);
  };

  // Every event currently in memory, for the video panel's cross-reference.
  // Built from `events`, so a covered row that has not streamed in yet simply
  // does not appear — `relatedFor` skips it rather than listing a dead row.
  const eventById = useMemo(() => new Map(events.map((e) => [e.id, e])), [events]);

  /**
   * Open a video pin.
   *
   * The cross-reference is the point: `related` turns the video's `covers`
   * into clickable rows, so you can walk from a film about the Picts straight
   * to the battle it turns on without leaving the globe.
   */
  const videoPanel = async (v: VideoPin): Promise<PanelContent> => {
    // Resolve the cross-reference against the WHOLE globe, not just what is in
    // memory. Both events the Picts film covers sit below the headline tier's
    // cut-off, so checking loaded events alone produced an empty list every
    // time — a cross-reference that works only for the most famous few hundred
    // rows is not one. `loadSearchIndex` shares a single promise with the
    // search box, and the visitor got here by searching, so in practice this
    // is already resolved and returns instantly.
    const indexRows = await loadSearchIndex(import.meta.env.BASE_URL);
    const byIndex = new Map(indexRows.map((r) => [r.id, r]));
    const resolve = (id: string) => {
      const loaded = eventById.get(id);
      if (loaded) return loaded;
      const row = byIndex.get(id);
      return row ? rowToEvent(row) : undefined;
    };
    const span = v.endYear && v.endYear !== v.year
      ? `${v.year < 0 ? `${-v.year} BCE` : `${v.year} CE`} – ${v.endYear < 0 ? `${-v.endYear} BCE` : `${v.endYear} CE`}`
      : v.year < 0 ? `${-v.year} BCE` : `${v.year} CE`;
    return {
      feature: `video:${v.id}`,
      kicker: '📺 Video',
      title: v.title,
      date: span,
      summary: `${v.author} · YouTube`,
      sections: v.placeNote ? [{ heading: 'Why it is shown here', body: v.placeNote }] : undefined,
      links: [
        {
          label: v.startSeconds ? `Watch from ${timestampLabel(v.startSeconds)}` : 'Watch on YouTube',
          url: watchUrl(v),
        },
        ...(v.authorUrl ? [{ label: `More from ${v.author}`, url: v.authorUrl }] : []),
      ],
      related: relatedFor(v, resolve, handlePickEvent),
      fly: { lon: v.lon, lat: v.lat, altitude: 600_000 },
    };
  };

  const handlePickVideo = async (v: VideoPin) => {
    setIsPlaying(false);
    setYearsBP(yearToYearsBP(v.year));
    setPanel(await videoPanel(v));
    globeRef.current?.flyTo(v.lon, v.lat, 600_000);
  };

  // Restore only the panel. Normal pick handlers would move the camera and
  // seek to the feature's date, overwriting the shared view.
  const pendingFeature = useRef(initialScene.feature);
  useEffect(() => {
    const key = pendingFeature.current;
    if (!key) return;
    const kind = key.slice(0, key.indexOf(':'));
    const id = key.slice(kind.length + 1);
    const open = (content?: PanelContent) => {
      if (!content || pendingFeature.current !== key) return;
      pendingFeature.current = undefined;
      if (content.event) setFocusEvent(content.event);
      setPanel(content);
    };
    if (panel) {
      pendingFeature.current = undefined;
    } else if (kind === 'site') {
      const site = sites.find(s => s.id === id);
      if (site) open(siteToPanel(site));
    } else if (kind === 'battle') {
      const battle = battles.find(b => b.id === id);
      if (battle) open(battleToPanel(battle));
    } else if (kind === 'fauna') {
      const animal = fauna.find(f => f.id === id);
      if (animal) open(faunaToPanel(animal));
    } else if (kind === 'event') {
      const event = eventById.get(id);
      if (event) open(eventToPanel(event));
      else if (events.length) {
        let cancelled = false;
        void loadSearchIndex(import.meta.env.BASE_URL).then(rows => {
          if (cancelled) return;
          const row = rows.find(r => r.id === id);
          if (row) open(eventToPanel(rowToEvent(row)));
        }).catch(() => {}); // A streamed event may still arrive offline.
        return () => { cancelled = true; };
      }
    } else if (kind === 'video') {
      const video = videos.find(v => v.id === id);
      if (video) void videoPanel(video).then(open).catch(() => {});
    } else if (kind === 'place' && events.length) {
      const coords = id.split(',');
      const [lat, lon] = coords.map(Number);
      if (coords.length === 2 && coords.every(Boolean) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
        open(globeRef.current?.rebuildDossier(lat, lon));
      }
    } else if (kind === 'migration') {
      void globeRef.current?.migrationPanel(id).then(open);
    }
  }, [panel, sites, battles, fauna, videos, eventById, events]);

  const handlePickFauna = (f: Fauna) => {
    setIsPlaying(false);
    setYearsBP(faunaMidMa(f) * 1_000_000);
    const panel = faunaToPanel(f);
    setPanel(panel);
    // Where the marker stands at that moment, not the modern find site.
    if (panel.fly) globeRef.current?.flyTo(panel.fly.lon, panel.fly.lat, panel.fly.altitude);
  };

  // Apply the current tour stop: move the timeline, fly the camera, open panels.
  useEffect(() => {
    if (!activeTour) return;
    const s = activeTour.steps[tourStep];
    if (!s) return;
    setIsPlaying(false);
    setYearsBP(s.ma !== undefined ? s.ma * 1_000_000 : yearToYearsBP(s.year ?? PRESENT_FALLBACK_YEAR));
    globeRef.current?.flyTo(s.lon, s.lat, s.altitude ?? 2_000_000);
    if (s.battleId) {
      const battle = battles.find((b) => b.id === s.battleId);
      setPanel(battle ? battleToPanel(battle) : null);
    } else {
      setPanel(null);
    }
  }, [activeTour, tourStep, battles]);

  // The play loop. At full zoom it advances logarithmically (deep time whizzes
  // by, recent history unfolds slowly). When zoomed in it advances linearly, so
  // the playhead crosses the visible window at an even, readable pace.
  useEffect(() => {
    if (!isPlaying) return;

    let raf = 0;
    let last = performance.now();
    const zoomedIn = zoomIdx < ZOOM_SPANS.length - 1;
    // On a weak machine, don't re-render the whole tree sixty times a second
    // for a readout that has moved by a pixel. Capable machines update every frame.
    const minStep = playFrameMs();
    const livingGlobe = livingGlobeEnabled();
    // Leave at least one sampled blend step even at the slowest globe throttle.
    const paleoRate = Math.min(PALEO_YEARS_PER_SECOND, 1_500_000_000 / heavyMs);
    let lastPaint = 0;

    const tick = (now: number) => {
      if (minStep > 0 && now - lastPaint < minStep) {
        raf = requestAnimationFrame(tick);
        return;
      }
      lastPaint = now;
      const dt = (now - last) / 1000;
      last = now;

      if (zoomedIn) {
        const next = yearsBPRef.current - ZOOM_SPANS[zoomIdx] * ZOOMED_FRACTION_PER_SEC * dt * speed;
        if (next <= 0) {
          setYearsBP(0);
          setIsPlaying(false);
          return;
        }
        setYearsBP(next);
      } else {
        // Gentle brake near the present: the log scale would otherwise sprint
        // through the last decades in a blink.
        const pos = yearsBPToPos(yearsBPRef.current);
        const brake = 1 - 0.78 * Math.min(1, Math.max(0, (pos - 0.88) / 0.12));
        // …and slow down through the drifting continents (older than 2.6 Mya):
        // they flew past in about fifteen seconds, too fast to watch Pangaea
        // break up (the Captain, 27 Sept 2026). 40% speed makes it ~35 s.
        const drift = yearsBPRef.current > 2_600_000 ? 0.4 : 1;
        const nextPos = pos + (dt / FULL_TRAVERSAL_SECONDS) * speed * brake * drift;
        const nextBP = posToYearsBP(nextPos);
        // At the oldest end, a logarithmic step can cross several 5 Ma maps
        // during one globe update. Leave enough time to load and see each fade
        // at normal speed. A blocked frame also cannot spend its backlog here.
        const currentBP = yearsBPRef.current;
        const pacedBP = livingGlobe && currentBP > 2_600_000
          ? Math.max(nextBP, currentBP - paleoRate * Math.min(dt, 0.1) * speed) : nextBP;
        if (pacedBP <= 0) {
          setYearsBP(posToYearsBP(1));
          setIsPlaying(false);
          return;
        }
        setYearsBP(pacedBP);
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, speed, zoomIdx, heavyMs]);

  const handleTogglePlay = () => {
    // At full zoom, restarting from the present jumps back to the start.
    if (!isPlaying && zoomIdx === ZOOM_SPANS.length - 1 && yearsBPToPos(yearsBPRef.current) >= 0.999) {
      setYearsBP(OLDEST_BP);
    }
    setIsPlaying((p) => !p);
  };

  if (textMode || globeFailed) {
    return <TextHistory trails={trail.controls} yearsBP={yearsBP} onChange={setYearsBP} events={events} fauna={fauna}
      offline={offline} dataUnavailable={dataUnavailable} globeFailed={globeFailed}
      onDismissDataNotice={dismissDataNotice}
      onGlobe={globeFailed ? undefined : () => {
        returningToGlobe.current = true;
        setTextMode(false);
      }} />;
  }

  return (
    <div data-forming={intro !== null} data-bars-hidden={!intro && view.hidden} data-immersive={!intro && view.immersive} className={`app${timeRift ? ' compare-active' : ''}`}>
      {intro === null && view.controls}
      {intro === null && !view.hidden && <a className="skip-link" href="#chronos-search">Skip to search</a>}
      <GlobeBoundary onFailure={failGlobe}>
      <Globe
        ref={globeRef}
        currentYearsBP={heavyYearsBP}
        lifeTrail={trail.person}
        trailProgress={trail.progress}
        timelinePlaying={isPlaying}
        cameraLocked={Boolean(timeRift)}
        intro={intro} paused={paused} onProgress={setSeconds} endIntro={endIntro}
        sites={sites}
        battles={battles}
        stagedSceneBattleId={globeBattle?.directed ? globeBattle.id : undefined}
        showSites={showSites}
        showBorders={showBorders}
        showFlags={showFlags}
        showBattles={showBattles}
        showCampaigns={showCampaigns}
        showFauna={showFauna}
        videos={videos}
        showVideos={showVideos}
        onPickVideo={handlePickVideo}
        showSeaLevel={showSeaLevel}
        showRivers={showRivers}
        events={events}
        enabledEventCats={enabledEventCats}
        offSubs={offSubs}
        muralEventIds={muralEventIds}
        focusEventId={focusEvent?.id ?? null}
        focusEvent={focusEvent}
        onSelect={selectPanel}
        onCampaignLabel={setCampaignLabel}
        onGraphicsLost={handleGraphicsLost}
        onSeek={seekEvent}
        onViewRegion={(rect, tier) => { setViewRegion(rect); setViewZoomTier(tier ?? 0); }}
        onViewCentre={setViewCentre}
        initialCamera={initialScene.camera}
        onDive={(t) => {
          if (intro !== null) return;
          // The dive: zooming right down onto a marker — make sure the
          // monument is standing there on the globe when you arrive.
          if (t.kind === 'battle') {
            // Already diving by hand — raise the armies without a camera fight.
            if (globeBattle?.id !== t.id) visitBattle(t.id, false);
            return;
          }
          if (t.kind === 'event') {
            const ev = events.find((e) => e.id === t.id);
            const m = ev && eventToPanel(ev).monument3d;
            if (m) ensurePlacement(m);
            return;
          }
          const site = sites.find((s) => s.id === t.id);
          const m = site && siteToPanel(site).monument3d;
          if (m) ensurePlacement(m);
        }}
      />
      </GlobeBoundary>

      {intro === null && <>
      {timeRift && (
        <Suspense fallback={null}><CompareMode
          snapshot={timeRift.snapshot}
          leftYearsBP={timeRift.leftYearsBP}
          rightYearsBP={yearsBP}
          split={timeRift.split}
          onSplitChange={(split) => setTimeRift((current) => current && { ...current, split })}
          onCaptureLeft={captureRiftLeft}
          onClose={closeTimeRift}
        /></Suspense>
      )}

      {campaignLabel && <div className="campaign-banner">⚑ {campaignLabel}</div>}

      {newVersion && (
        <button className="version-toast" onClick={() => window.location.reload()}>
          ✨ A new version has landed — tap to refresh
        </button>
      )}

      {/* The legend explains the border STATUS colours, and the red "war" stroke
          is drawn from the campaign front lines. With War Front Lines switched
          off there is no red on the globe, so the key was describing something
          the viewer could not see — it now goes away with the layer it belongs
          to. */}
      <div className="map-notices">
        <StartupStatus offline={offline} dataUnavailable={dataUnavailable} globeFailed={false}
          onDismissDataNotice={dismissDataNotice} />
        {showBorders && showCampaigns && (
          <div className="border-legend">
            <span>
              <i className="bl-swatch bl-peace" /> Peace
            </span>
            <span>
              <i className="bl-swatch bl-soon" /> Changing soon
            </span>
            <span>
              <i className="bl-swatch bl-war" /> War
            </span>
          </div>
        )}
      </div>

      </>}
      <div className="brand" role="banner" ref={brandRef}>
        <div className="brand-text">
          <h1>Chronos Earth</h1>
          <p>4.6 billion years of history · drag the timeline to travel</p>
        </div>
        <button ref={textViewButton} className="text-route-button" type="button" onClick={openText}>Text view</button>
        {intro === null && <AppMenu
          onTrails={() => {
            closePanel();
            trail.pick(trail.person?.id ?? 'q42838');
            requestAnimationFrame(() => trail.picker.current?.focus());
          }}
          tours={tours}
          onStartTour={(tour) => { setActiveTour(tour); setTourStep(0); }}
          onShare={shareScene}
          onAbout={() => setShowAbout(true)}
          onManifest={() => setShowManifest(true)}
          skyOpen={skyOpen}
          onToggleSky={toggleSky}
          compassOpen={compassOpen}
          onToggleCompass={() => setCompassOpen((v) => !v)}
          seaOpen={seaOpen}
          onToggleSea={() => {
            setSeaOpen((v) => {
              if (v) globeRef.current?.setManualSea(null); // closing hands the water back
              return !v;
            });
          }}
          skin={skin}
          tone={tone}
          onTone={changeTone}
          onSkin={changeSkin}
          reduceMotion={reduceMotion}
          onReduceMotion={setReduceMotion}
          gpuBorderCache={gpuBorderCache}
          onGpuBorderCache={setGpuBorderCache}
          figureDensity={figureDensity}
          onFigureDensity={changeFigureDensity}
        />}
      </div>
      {intro === null && <>

      <SearchBox
        sites={sites}
        battles={battles}
        events={events}
        fauna={fauna}
        onPickBattle={handleJumpToBattle}
        onPickSite={handlePickSite}
        onPickEra={handlePickEra}
        onPickEvent={handlePickEvent}
        onPickYear={handlePickYear}
        onPickFauna={handlePickFauna}
        onWebSearch={handleWebSearch}
        videos={videos}
        onPickVideo={handlePickVideo}
        onPickCountry={handlePickCountry}
        onPickTrail={handlePickTrail}
        baseUrl={import.meta.env.BASE_URL}
      />

      <LayersPanel
        showSites={showSites}
        onToggleSites={setShowSites}
        showBorders={showBorders}
        onToggleBorders={setShowBorders}
        showFlags={showFlags}
        onToggleFlags={setShowFlags}
        showBattles={showBattles}
        onToggleBattles={setShowBattles}
        showCampaigns={showCampaigns}
        onToggleCampaigns={setShowCampaigns}
        showFauna={showFauna}
        onToggleFauna={setShowFauna}
        showVideos={showVideos}
        onToggleVideos={setShowVideos}
        showSeaLevel={showSeaLevel}
        onToggleSeaLevel={setShowSeaLevel}
        showRivers={showRivers}
        onToggleRivers={setShowRivers}
        offSubs={offSubs}
        onToggleSub={toggleSub}
        subCounts={subCounts}
        showCities={showCities}
        onToggleCities={setShowCities}
        showDisasters={showDisasters}
        showEvents={showEvents}
        onToggleEvents={setShowEvents}
        onToggleDisasters={setShowDisasters}
        showScience={showScience}
        onToggleScience={setShowScience}
        showPeople={showPeople}
        onTogglePeople={setShowPeople}
      />

      {showWelcome && (
        <Welcome
          onClose={() => { setShowWelcome(false); markWelcomeSeen(); }}
          onTakeTour={tours.length > 0 ? () => {
            setShowAbout(false);
            setActiveTour(tours[0]);
            setTourStep(0);
          } : undefined}
        />
      )}
      {showAbout && (
        <Suspense fallback={null}>
          <About
            onClose={() => setShowAbout(false)}
            onReplayWelcome={() => setShowWelcome(true)}
            onOpenManifest={() => setShowManifest(true)}
          />
        </Suspense>
      )}
      {showManifest && <Suspense fallback={null}><ShipsManifest onClose={() => setShowManifest(false)} /></Suspense>}

      {/* Roadmap 12, behind ?show=1 only. Deliberately plain: the engine is
          what landed, the presentation is for the Captain to call. */}
      {showMode && (
        <div className="show-reel">
          <button
            className="show-reel-btn"
            onClick={() => {
              if (showRunning) {
                setShowRunning(false);
                setShowCaption(null);
                return;
              }
              setIsPlaying(false); // the scrubber and the show must not both drive time
              setZoomIdx(ZOOM_SPANS.length - 1);
              setShowRunning(true);
            }}
          >
            {showRunning ? '⏹ Stop the show' : '🎬 Play all of history'}
          </button>
          {showCaption && <p className="show-reel-caption">{showCaption}</p>}
          {!showRunning && showScript.length > 0 && (
            <p className="show-reel-note">
              {Math.round(showDuration(showScript))}s · {showScript.length} chapters
            </p>
          )}
        </div>
      )}
      {skyOpen && (
        // Escape inside the panel closes this panel, whatever opened after it.
        <div className="app-sky" onKeyDown={(e) => {
          if (e.key !== 'Escape' || e.defaultPrevented) return;
          e.preventDefault();
          closeSky();
        }}><Suspense fallback={null}>
        <SkyDial
          date={sky.date}
          solarHours={sky.solarHours}
          auto={sky.auto}
          moonPhase={sky.moonPhase}
          temperature={sky.temperature}
          cloud={sky.cloud}
          latitude={viewCentre.lat}
          longitude={viewCentre.lon}
          timelineYear={Math.round(yearsBPToYear(yearsBP))}
          title="the globe"
          onClose={closeSky}
          eclipsePlaying={eclipseSweep?.playing ?? false}
          eclipseObscuration={eclipseSweep?.obscuration ?? 0}
          canPlayEclipse={!!eclipseSweep}
          onPlayEclipse={() => {
            if (!eclipseSweep) return;
            if (eclipseSweep.playing) {
              globeRef.current?.stopEclipse();
              setEclipseSweep((e) => (e ? { ...e, playing: false, obscuration: 0 } : e));
              return;
            }
            const lonRef = viewCentre.lon;
            // The sweep runs at 20 fps inside the controller; React only needs
            // the dial to keep up, so state is nudged about five times a second.
            let lastPush = 0;
            const ok = globeRef.current?.playEclipse(eclipseSweep.peak, (t) => {
              const now = t.date.getTime();
              if (!t.done && now - lastPush < 200) return;
              lastPush = now;
              const solarHours =
                (t.date.getUTCHours() + t.date.getUTCMinutes() / 60 + lonRef / 15 + 24) % 24;
              setSky((s) => ({ ...s, date: new Date(t.date), solarHours, auto: false }));
              setEclipseSweep((e) =>
                e ? { ...e, playing: !t.done, obscuration: t.obscurationHere } : e,
              );
            });
            if (ok) setEclipseSweep((e) => (e ? { ...e, playing: true } : e));
            else showToast('That eclipse never touches the ground here.');
          }}
          onGoToEclipse={(hit) => {
            // Travel to the moment: put the timeline on its year, set the dial
            // to the day and the local solar hour of greatest eclipse, and fly
            // to the centreline point if the eclipse has one.
            const y = hit.peak.getUTCFullYear();
            setIsPlaying(false);
            setYearsBP(yearToYearsBP(y));
            if (y > -12000) setZoomIdx(1);
            const lonForSolar = hit.centre?.lon ?? viewCentre.lon;
            // Re-pin the solar clock to the same longitude the dial's hour is
            // being derived from, so the round trip through solar time lands
            // back on the eclipse's own instant rather than an hour or two off.
            solarRefLonRef.current = lonForSolar;
            const solarHours =
              (hit.peak.getUTCHours() + hit.peak.getUTCMinutes() / 60 + lonForSolar / 15 + 24) % 24;
            setSky((s) => ({ ...s, date: new Date(hit.peak), solarHours, auto: false }));
            // Stand the shadow on the globe at its greatest moment, ready to
            // be watched crossing — and THEN aim the camera at where it
            // actually landed.
            globeRef.current?.stopEclipse();
            const standing = globeRef.current?.setEclipseShadow(hit.peak) ?? null;
            // FLY TO THE SHADOW, NOT TO THE CENTRELINE. These are two different
            // places and the difference is why the shadow kept going missing.
            // `hit.centre` is the point of GLOBAL greatest eclipse; `hit.peak`
            // is the instant the eclipse is deepest AT YOUR SPOT, and the
            // shadow is painted for that instant. For an eclipse you can see
            // properly the two nearly coincide, but for a glancing one — "0%
            // covered", "below the horizon here" — they drift a quarter of the
            // planet apart. Measured on the 8 Apr 2005 hit from North America:
            // the camera flew to 119W 11S while the shadow stood at 73W 8.5N,
            // which put it at pixel (1629, 92) of a 1920x694 canvas — jammed in
            // the top corner, on the limb, edge-on. Present and invisible.
            const aim = standing ?? hit.centre;
            if (aim) globeRef.current?.flyTo(aim.lon, aim.lat, 9_000_000);
            setEclipseSweep({ peak: new Date(hit.peak), playing: false, obscuration: hit.obscuration });
            showToast(
              `${hit.kind === 'total' ? 'Totality' : hit.kind === 'annular' ? 'Annular eclipse' : 'Partial eclipse'} · ${Math.round(hit.obscuration * 100)}% covered${hit.pathApproximate ? ' · path approximate' : ''}`,
            );
          }}
          onChange={(next) => {
            setSky((s) => ({ ...s, ...next }));
            // The sun commands the field: dragging time forward or back
            // marches the battle to the phase that hour belongs to.
            if (globeBattle && !globeBattle.directed && next.solarHours != null) {
              const idx = Math.max(
                0,
                Math.min(
                  globeBattle.view.phases.length - 1,
                  Math.round((next.solarHours - 9.5) / 1.5),
                ),
              );
              if (idx !== globeBattle.phase) {
                setGlobeBattlePhase(globeBattle.view, idx);
                setGlobeBattle({ ...globeBattle, phase: idx });
              }
            }
          }}
        />
        </Suspense></div>
      )}

      {/* The dial's weather, painted over the air when you're down low. */}
      {atlantisOn && <div className="atlantis-storm" aria-hidden="true" style={{ backgroundColor: delugeNow?.shade ?? 'transparent' }} />}
      <WeatherOverlay
        temperature={sky.temperature}
        cloud={sky.cloud}
        active={delugeNow ? delugeNow.rain : skyOpen && !!viewRegion && viewRegion.n - viewRegion.s < 4}
        // Reduced motion still sees that it rains: one picture, nothing moving.
        reduceMotion={reduceMotion && !delugeNow}
        still={!!delugeNow && (reducedMotion() || deluge.weatherStill || deluge.mode === 'paused')}
        bolts={!!delugeNow?.lightning}
      />

      {seaOpen && (
        <SeaLevelFrame
          onSea={setUserSea}
          onClose={() => setSeaOpen(false)}
        />
      )}

      {compassOpen && (
        <CompassFrame
          getHeading={() => globeRef.current?.getHeading() ?? 0}
          onResetNorth={() => globeRef.current?.resetNorth()}
          onClose={() => setCompassOpen(false)}
        />
      )}

      {toast && <div className="app-toast">{toast}</div>}
      <div role="alert">
        {gpuLost && (
          <div className="gpu-reset">
            <strong>Your graphics card reset.</strong>
            {gpuLost.auto ? (
              <span>Bringing the globe back where you were…</span>
            ) : (
              <>
                <span>
                  It has happened a few times in a row. Switching on <b>Light graphics</b> in ⋯ → Settings
                  usually stops it.
                </span>
                <button type="button" onClick={() => window.location.replace(gpuLost.url)}>
                  Reload here
                </button>
              </>
            )}
          </div>
        )}
      </div>

      <Tours
        active={activeTour}
        step={tourStep}
        onStep={setTourStep}
        onExit={() => setActiveTour(null)}
      />

      <InfoPanel
        trail={showTrail ? trail.controls : null}
        year={Math.round(yearsBPToYear(yearsBP))}
        onSeekYear={year => seekEvent(yearToYearsBP(year))}
        content={panel}
        tone={tone}
        deluge={deluge}
        onClose={showTrail ? trail.close : closePanel}
        onFly={(c) => {
          if (!c.fly) return;
          // Flying to an event always shows its pin, however quiet it is.
          if (c.event) setFocusEvent(c.event);
          globeRef.current?.flyTo(c.fly.lon, c.fly.lat, c.fly.altitude);
        }}
        onZoomToBattle={visitBattle}
        onViewMonument={visitMonument}
        atlantis={{ on: atlantisOn, reveal: atlantisReveal, onToggle: (m) => (atlantisOn ? stopAtlantis() : startAtlantis(m)) }}
        // Only the panel for the battle actually on the field gets the map.
        battleMap={
          globeBattle && battleMapOpen && !battleMapPopped && panel?.battleId === globeBattle.id ? (
            <BattleMapSvg
              view={globeBattle.view}
              phase={globeBattle.phase}
              getHeading={() => globeRef.current?.getHeading() ?? 0}
            />
          ) : undefined
        }
        onPopOutMap={() => setBattleMapPopped(true)}
      />


      {globeBattle && battleMapOpen && battleMapPopped && (
        <BattleMapFrame
          view={globeBattle.view}
          phase={globeBattle.phase}
          getHeading={() => globeRef.current?.getHeading() ?? 0}
          onDock={() => setBattleMapPopped(false)}
        />
      )}

      {globeBattle && (
        <BattleHud
          director={globeBattle.directed ? { ...globeBattle.directed, still: reducedMotion(), skyOpen, toggleSky } : undefined}
          mapOpen={battleMapOpen}
          onToggleMap={() => setBattleMapOpen((v) => !v)}
          view={globeBattle.view}
          phase={globeBattle.phase}
          onPhase={(i) => {
            setGlobeBattlePhase(globeBattle.view, i);
            // The day wears on with the fighting — stepping forward moves
            // the sun; the dial (and the real day/night line) follow.
            if (globeBattle.directed) sceneLight(globeBattle.directed.def, globeBattle.directed.scene, i);
            else if (i > globeBattle.phase) {
              setSky((s) => ({ ...s, solarHours: (s.solarHours + 1.5) % 24 }));
            }
            setGlobeBattle({ ...globeBattle, phase: i });
          }}
          onClose={() => {
            endGlobeBattle();
            if (globeBattle.directed) globeRef.current?.setSunLighting(skyOpen);
            setGlobeBattle(null);
          }}
        />
      )}


      </>}
      {!globeBattle?.directed && <Timeline
        seconds={intro ? seconds : null}
        skip={endIntro}
        playDeepTime={(start) => {
          if (intro) return seek(start);
          sceneRequest.current++;
          if (globeBattle) {
            endGlobeBattle();
            setGlobeBattle(null);
          }
          setSkyOpen(false);
          globeRef.current?.setSunLighting(false);
          setActiveTour(null);
          setShowRunning(false);
          closeTimeRift();
          closePanel();
          setIsPlaying(false);
          setYearsBP(OLDEST_BP);
          setZoomIdx(ZOOM_SPANS.length - 1);
          seek(start);
        }}
        yearsBP={yearsBP}
        onChange={(v) => {
          if (intro) endIntro();
          setIsPlaying(false);
          setYearsBP(v);
        }}
        isPlaying={intro ? !paused : isPlaying}
        onTogglePlay={intro ? () => setPaused(!paused) : handleTogglePlay}
        speed={speed}
        onSpeedChange={setSpeed}
        battles={battles}
        onJumpToBattle={handleJumpToBattle}
        onFlyTo={(lon, lat) => globeRef.current?.flyTo(lon, lat, 400_000)}
        events={events}
        fauna={fauna}
        enabledEventCats={enabledEventCats}
        offSubs={offSubs}
        showFauna={showFauna}
        region={viewRegion}
        viewCentre={viewCentre}
        onSelect={selectPanel}
        zoomIdx={zoomIdx}
        onZoomChange={setZoomIdx}
        onVisibleEvents={setMuralEventIds}
        compareLeftBP={timeRift?.leftYearsBP}
        onToggleCompare={toggleTimeRift}
      />}
    </div>
  );
}
