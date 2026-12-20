import { cambrianPosition, formationPosition, stages, stageAt, timelineTarget } from '../lib/deepTime';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ERAS,
  OLDEST_BP,
  ZOOM_SPANS,
  formatTime,
  getEra,
  yearsBPToPos,
  yearToYearsBP,
  clamp,
  clampWindow,
  bpToWindowPos,
  windowPosToBP,
  niceTicks,
} from '../lib/timeScale';
import { eraLabelBoxes } from '../lib/eraLabels';
import type { Battle, Fauna, PanelContent, TimelineEvent } from '../lib/types';
import { eventToPanel, faunaToPanel } from '../lib/panel';
import { faunaMidMa, trackPos } from '../lib/faunaTrack';
import { LIFE_MILESTONES, lifeMilestonesAt, lifeToPanel } from '../lib/palaeozoicLife';
import { ELSEWHERE, laneRegionFor, greatCircleKm, viewReachKm } from '../lib/laneRegions';
import { eventPasses } from '../lib/subLayers';
import { clampTimelineHeight, gripKeyHeight, keyboardClick } from '../lib/keyboard';

interface TimelineProps {
  seconds: number | null;
  skip: () => void;
  playDeepTime: (start: number) => void;
  yearsBP: number;
  onChange: (yearsBP: number) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  speed: number;
  onSpeedChange: (speed: number) => void;
  battles: Battle[];
  onJumpToBattle: (battle: Battle) => void;
  /** Double-clicking a mural photo flies the globe to where it happened. */
  onFlyTo?: (lon: number, lat: number) => void;
  /** Imported events + prehistoric creatures, for the zoomed-in photo mural. */
  events: TimelineEvent[];
  fauna: Fauna[];
  /** Event categories currently enabled in the Layers panel (mural filter). */
  enabledEventCats: Set<string>;
  /** Sub-kinds switched off inside a layer (lib/subLayers). */
  offSubs: ReadonlySet<string>;
  /** Whether the prehistoric-life layer is on (filters fauna out of the mural). */
  showFauna: boolean;
  /** The patch of Earth the globe camera is looking at (null = whole world).
   * When set, the mural tells THAT region's story — zoom into Italy and the
   * wall fills with Italy's own people and works. */
  region: { w: number; s: number; e: number; n: number } | null;
  /** The ground directly under the camera. The region test measures distance
   * from HERE, so a view over Brazil cannot reach Britain through the corner
   * of a bounding box. */
  viewCentre: { lon: number; lat: number };
  /** Open the info panel for a clicked mural circle. */
  onSelect: (content: PanelContent) => void;
  /** Current zoom level (index into ZOOM_SPANS); lifted to App for the play loop. */
  zoomIdx: number;
  onZoomChange: (idx: number) => void;
  /** Report which events the mural is showing (so the globe can match them), or
   * null when not zoomed in (globe falls back to its own "current era" window). */
  onVisibleEvents?: (eventIds: string[] | null) => void;
  /** Frozen left-hand date while the Time Rift comparison is active. */
  compareLeftBP?: number;
  onToggleCompare: () => void;
}

/** How far a single transport "step" nudges the playhead at full zoom (log pos). */
const STEP = 0.015;
/** When zoomed, a step / edge-page moves this fraction of the visible window. */
const STEP_FRACTION = 0.1;

const SPEED_OPTIONS = [0.25, 0.5, 1, 2, 4];
const LAST_ZOOM = ZOOM_SPANS.length - 1;

/** A short human label for the current zoom span ("100 yr view" … "Full range"). */
function zoomLabel(span: number): string {
  if (span >= OLDEST_BP) return 'Full range';
  if (span >= 1_000_000) return `${span / 1_000_000}M-yr view`;
  if (span >= 1_000) return `${span / 1_000}k-yr view`;
  return `${span}-yr view`;
}

const CAT_EMOJI: Record<string, string> = {
  battle: '⚔️', monument: '🏛️', city: '🏙️', disaster: '🌋', invention: '💡', discovery: '🔬', person: '👤', event: '📜',
};
const CAT_COLOR: Record<string, string> = {
  battle: '#ff6b6b', monument: '#f0c860', city: '#6cc0ff', disaster: '#ff9f43', invention: '#7ef08a', discovery: '#c08aff', person: '#5fd0bb', event: '#d4b483',
};
const FAUNA_COLOR = '#9ad36b';
/** Turning points of Deep Time life (lib/palaeozoicLife): warm gold, apart from the green animals. */
const LIFE_COLOR = '#ffd27f';

/**
 * Where each era's name sits on the log minimap, and how much room it may use.
 *
 * The old layout centred every label on its band's midpoint with
 * `white-space: nowrap` and nothing else, and guarded only on the BAND's width
 * (`right - left < 0.04`). But the guard measured the band while the TEXT ran
 * to whatever width it liked, so a long name in a narrow band simply spilled
 * over its neighbour: measured in the live DOM at 11px of overlap between
 * CRETACEOUS and PALEOGENE, and 12px between MEDIEVAL and EARLY MODERN.
 *
 * Clipping each label to its own band fixes the overlap but is too harsh — it
 * truncates STONE AGE, whose band is narrow but whose neighbours are far away
 * and leave plenty of empty rail either side.
 *
 * So each label gets a box CENTRED on its own era and half as wide as the
 * distance to the nearer neighbouring label's midpoint. Because every box is
 * symmetric about its centre and stops short of the midpoint between two
 * centres, no two boxes can ever intersect — while each still claims all the
 * space actually going spare. Anything that still will not fit ellipsises, and
 * `title` keeps the full name a hover away.
 *
 * ERAS and the log scale are both constants, so this is computed ONCE at module
 * load rather than on every timeline render.
 */
const ERA_LABEL_BOXES = eraLabelBoxes(); // see lib/eraLabels.ts

/** A datable thing that can sit on the mural — built from an event or a creature. */
interface MuralSource {
  id: string;
  title: string;
  /** Older edge & younger edge in years before present (equal for a point). */
  olderBP: number;
  youngerBP: number;
  /** Where on Earth it happened — sorts the mural into labelled regional lanes. */
  lat: number;
  lon: number;
  wikiTitle: string;
  notability: number;
  /** Category key, for balancing the mural mix (event category, or 'fauna'). */
  cat: string;
  emoji: string;
  color: string;
  toPanel: () => PanelContent;
  /** Worldwide (a mass extinction): no single place, so it belongs in every
   * region's story and has nowhere to fly to. */
  global?: boolean;
}

/** In-memory cache of Wikipedia lead-image thumbnails, keyed by article title. */
const thumbCache = new Map<string, string | null | Promise<string | null>>();
function loadThumb(title: string): Promise<string | null> {
  const cached = thumbCache.get(title);
  if (cached !== undefined) return cached instanceof Promise ? cached : Promise.resolve(cached);
  const p = fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`)
    .then((r) => (r.ok ? r.json() : null))
    .then((j) => {
      const src = (j && j.thumbnail && j.thumbnail.source) || null;
      thumbCache.set(title, src);
      return src;
    })
    .catch(() => {
      thumbCache.set(title, null);
      return null;
    });
  thumbCache.set(title, p);
  return p;
}

/** The painted wall behind the minimap: one scene per age — dinosaur through
 * to rocket — each anchored at its true place in time and fading into its
 * neighbours, like the school-corridor history mural that inspired the app. */
const BACKDROP_SCENES: { wiki: string; bp: number }[] = [
  { wiki: 'Tyrannosaurus', bp: 100_000_000 },
  { wiki: 'Smilodon', bp: 2_500_000 },
  { wiki: 'Woolly mammoth', bp: 50_000 },
  { wiki: 'Great Pyramid of Giza', bp: 4_500 },
  { wiki: 'Carcassonne', bp: 800 },
  { wiki: 'Steam locomotive', bp: 180 },
  { wiki: 'Apollo 11', bp: 55 },
];

/** Extra scenes for the zoomed-in detail rail — denser through history, so
 * whatever century you land on has era-true artwork behind the ribbon. */
const DETAIL_SCENES: { wiki: string; bp: number }[] = [
  ...BACKDROP_SCENES,
  { wiki: 'Stegosaurus', bp: 150_000_000 },
  { wiki: 'Megalodon', bp: 15_000_000 },
  { wiki: 'Australopithecus', bp: 3_000_000 },
  { wiki: 'Lascaux', bp: 19_000 },
  { wiki: 'Göbekli Tepe', bp: 11_500 },
  { wiki: 'Great Wall of China', bp: 2_246 },
  { wiki: 'Terracotta Army', bp: 2_236 },
  { wiki: 'Parthenon', bp: 2_464 },
  { wiki: 'Colosseum', bp: 1_946 },
  { wiki: 'Hagia Sophia', bp: 1_489 },
  { wiki: 'Oseberg Ship', bp: 1_206 },
  { wiki: 'Bayeux Tapestry', bp: 960 },
  { wiki: 'Notre-Dame de Paris', bp: 863 },
  { wiki: 'Machu Picchu', bp: 576 },
  { wiki: 'Watt steam engine', bp: 250 },
  { wiki: 'RMS Titanic', bp: 114 },
  { wiki: 'Battle of the Somme', bp: 110 },
  { wiki: 'Supermarine Spitfire', bp: 86 },
];

/** The zoomed detail rail's own painted wall: scenes whose moment falls
 * inside the visible window, anchored to their true spot. */
function DetailBackdrop({ win }: { win: { centerBP: number; span: number } }) {
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  // Declutter: at coarse zooms every scene of human history piles onto the
  // young edge — keep at most 5, well spaced, nearest the middle first.
  const candidates = DETAIL_SCENES
    .map((s) => ({ s, pos: bpToWindowPos(s.bp, win) }))
    .filter((v) => v.pos > -0.1 && v.pos < 1.1)
    .sort((a, b) => Math.abs(a.pos - 0.5) - Math.abs(b.pos - 0.5));
  const visible: typeof candidates = [];
  for (const c of candidates) {
    if (visible.length >= 5) break;
    if (visible.some((v) => Math.abs(v.pos - c.pos) < 0.14)) continue;
    visible.push(c);
  }
  const key = visible.map((v) => v.s.wiki).join('|');
  useEffect(() => {
    let ok = true;
    for (const v of visible) {
      void loadThumb(v.s.wiki).then((src) => {
        if (ok && src) setThumbs((t) => (t[v.s.wiki] ? t : { ...t, [v.s.wiki]: src }));
      });
    }
    return () => {
      ok = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return (
    <>
      {visible.map(({ s, pos }) => (
        <div
          key={s.wiki}
          className={thumbs[s.wiki] ? 'backdrop-scene detail loaded' : 'backdrop-scene detail'}
          style={{
            left: `${pos * 100}%`,
            backgroundImage: thumbs[s.wiki] ? `url(${thumbs[s.wiki]})` : undefined,
          }}
          aria-hidden="true"
        />
      ))}
    </>
  );
}

function MuralBackdrop() {
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  useEffect(() => {
    let ok = true;
    for (const s of BACKDROP_SCENES) {
      void loadThumb(s.wiki).then((src) => {
        if (ok && src) setThumbs((t) => ({ ...t, [s.wiki]: src }));
      });
    }
    return () => {
      ok = false;
    };
  }, []);
  return (
    <>
      {BACKDROP_SCENES.map((s) => (
        <div
          key={s.wiki}
          className={thumbs[s.wiki] ? 'backdrop-scene loaded' : 'backdrop-scene'}
          style={{
            left: `${yearsBPToPos(s.bp) * 100}%`,
            backgroundImage: thumbs[s.wiki] ? `url(${thumbs[s.wiki]})` : undefined,
          }}
          aria-hidden="true"
        />
      ))}
    </>
  );
}

/** Each labelled lane wears its own hue — label, rule and ring agree. */
const LANE_COLORS = ['#f2c74a', '#7fd0f2', '#9be07f', '#f29bd0', '#c9a2ff'];

/** One photo-circle on the mural: a placeholder icon that fades into a live,
 * pencil-sketched Wikipedia photo once it loads. */
function MuralCircle({
  item,
  index,
  onSelect,
  onFlyTo,
}: {
  item: MuralSource & { anchor: number; row: number };
  /** Position in this window's cast — staggers the pop-in into a cascade. */
  index: number;
  onSelect: (c: PanelContent) => void;
  /** Double-click: the globe flies to where this happened. */
  onFlyTo?: (lon: number, lat: number) => void;
}) {
  const [thumb, setThumb] = useState<string | null | undefined>(() => {
    const c = thumbCache.get(item.wikiTitle);
    return c === undefined || c instanceof Promise ? undefined : c;
  });
  useEffect(() => {
    let ok = true;
    loadThumb(item.wikiTitle).then((s) => ok && setThumb(s));
    return () => {
      ok = false;
    };
  }, [item.wikiTitle]);
  const label = item.title.length > 18 ? item.title.slice(0, 17) + '…' : item.title;
  // The famous get bigger circles; hand-curated marquee events wear a gold ring.
  const fame = Math.min(1, item.notability / 350);
  const marquee = item.id.startsWith('e-cur-');
  return (
    <button
      className={marquee ? 'mural-circle marquee' : 'mural-circle'}
      data-row={item.row}
      style={
        {
          left: `${item.anchor * 100}%`,
          bottom: `calc(100% + ${16 + item.row * 66}px)`,
          // Stem runs the full drop to the ribbon — the photo hangs from its date.
          '--stem-h': `${18 + item.row * 66}px`,
          '--mc-size': `${40 + Math.round(22 * fame)}px`,
          animationDelay: `${Math.min(index * 70, 900)}ms`,
        } as React.CSSProperties
      }
      title={item.global ? item.title : `${item.title} — double-click to fly there`}
      aria-label={item.title}
      onPointerDown={(e) => {
        e.stopPropagation();
        onSelect(item.toPanel());
      }}
      onClick={keyboardClick(() => onSelect(item.toPanel()))}
      onDoubleClick={(e) => {
        e.stopPropagation();
        if (!item.global) onFlyTo?.(item.lon, item.lat);
      }}
    >
      <span className="mc-disc" style={{ borderColor: item.color }}>
        {thumb ? <img src={thumb} alt="" loading="lazy" /> : <span className="mc-ph">{item.emoji}</span>}
      </span>
      <span className="mc-label">{label}</span>
    </button>
  );
}

export default function Timeline({
  seconds, skip, playDeepTime,
  yearsBP,
  onChange,
  isPlaying,
  onTogglePlay,
  speed,
  onSpeedChange,
  battles,
  onJumpToBattle,
  events,
  fauna,
  enabledEventCats,
  offSubs,
  showFauna,
  region,
  viewCentre,
  onSelect,
  onFlyTo,
  zoomIdx,
  onZoomChange,
  onVisibleEvents,
  compareLeftBP,
  onToggleCompare,
}: TimelineProps) {
  const timelineRef = useRef<HTMLDivElement>(null);
  const [heightPercent, setHeightPercent] = useState(0);
  useEffect(() => {
    const timeline = timelineRef.current!;
    const measure = () => setHeightPercent(Math.min(100, Math.round(100 * timeline.offsetHeight / window.innerHeight)));
    const observer = new ResizeObserver(measure);
    observer.observe(timeline);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);
  const minimapRef = useRef<HTMLDivElement | null>(null);
  /** Re-render after height drags so the mural can claim the new space. */
  const [, setHeightBump] = useState(0);
  /** Double-click the grip: the timeline folds to a sliver (full-screen
   * globe), double-click again to bring it back at its previous height. */
  const [collapsed, setCollapsed] = useState(false);
  const prevHeightRef = useRef('176px');
  const toggleCollapsed = () => {
    const root = document.documentElement;
    setCollapsed((prev) => {
      if (!prev) {
        const h = getComputedStyle(root).getPropertyValue('--timeline-height').trim();
        // Never memorise the collapsed sliver as the height to restore.
        prevHeightRef.current = h && h !== '18px' ? h : '176px';
        root.style.setProperty('--timeline-height', '18px');
        return true;
      }
      root.style.setProperty('--timeline-height', prevHeightRef.current);
      return false;
    });
  };
  /** Drag the timeline's top edge to grow/shrink it — the CSS variable drives
   * the whole layout, so the globe reflows with it. */
  const startHeightDrag = (e: React.PointerEvent) => {
    e.preventDefault();
    const root = document.documentElement;
    const startH =
      parseFloat(getComputedStyle(root).getPropertyValue('--timeline-height')) || 176;
    const sy = e.clientY;
    const move = (ev: PointerEvent) => {
      // Full range: from a slim strip to covering the globe entirely.
      const h = clampTimelineHeight(startH + (sy - ev.clientY), window.innerHeight);
      root.style.setProperty('--timeline-height', `${h}px`);
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      setHeightBump((b) => b + 1); // more height → more mural rows
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };
  /** Keyboard version of the grip: Enter/Space folds, arrows resize. */
  const onGripKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggleCollapsed();
      return;
    }
    if (collapsed) return;
    const root = document.documentElement;
    const cur = parseFloat(getComputedStyle(root).getPropertyValue('--timeline-height')) || 176;
    const h = gripKeyHeight(e.key, cur, window.innerHeight);
    if (h === null) return;
    e.preventDefault();
    root.style.setProperty('--timeline-height', `${h}px`);
    setHeightBump((b) => b + 1);
  };
  const detailRef = useRef<HTMLDivElement | null>(null);
  // While a drag is active this holds the function that maps a clientX to time.
  const dragRef = useRef<((clientX: number) => void) | null>(null);
  const lastWheel = useRef(0);

  const span = ZOOM_SPANS[zoomIdx];
  const zoomedIn = zoomIdx < LAST_ZOOM;

  // The linear detail window. Its centre normally tracks the playhead, but is
  // its own state so a drag/play can move the playhead within a steady window.
  const [centerBP, setCenterBP] = useState(yearsBP);
  const win = clampWindow({ centerBP, span });

  const [expanded, setExpanded] = useState(seconds !== null);
  const [tapped, setTapped] = useState(false);
  const forming = seconds !== null;
  useEffect(() => {
    if (!forming) setTapped(false);
  }, [forming]);
  const outer = !zoomedIn && (expanded || forming);
  const boundary = outer ? cambrianPosition : 0;
  const pos = forming ? formationPosition(seconds) : boundary + (1 - boundary) * yearsBPToPos(yearsBP);
  const chapter = forming ? stages[stageAt(seconds)] : null;

  // A single pointer capture can travel back and forth between renderers.
  const scrub = useCallback((p: number) => {
    const target = timelineTarget(p, outer);
    if (target.seconds !== undefined) playDeepTime(target.seconds);
    else onChange(target.yearsBP);
  }, [outer, onChange, playDeepTime]);
  const latestScrub = useRef(scrub);
  latestScrub.current = scrub;
  const detailPos = bpToWindowPos(yearsBP, win); // playhead on the linear rail
  const era = getEra(yearsBP);

  // Keep the playhead on screen: if it drifts off the window (play, a far
  // scrub, search, a tour), page the window so it reappears at the near edge.
  useEffect(() => {
    const p = bpToWindowPos(yearsBP, win);
    if (p >= 0 && p <= 1) return; // playhead already on screen — leave the window
    let target: number;
    if (p < -0.5 || p > 1.5) {
      // A deliberate jump (search, tour, minimap) — centre the window on it.
      target = clampWindow({ centerBP: yearsBP, span }).centerBP;
    } else {
      // A gentle drift off one edge while playing — page so the playhead
      // reappears at the opposite edge and keeps sweeping.
      const nudge = span * (0.5 - STEP_FRACTION);
      target = clampWindow({ centerBP: yearsBP + (p > 1 ? -nudge : nudge), span }).centerBP;
    }
    if (Math.abs(target - centerBP) > 1) setCenterBP(target);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [yearsBP, zoomIdx, centerBP]);

  // One continuous "mural" gradient for the log minimap: each era holds its
  // colour, blending softly into its neighbour at the boundary.
  const muralGradient = useMemo(() => {
    const blend = 2.2; // wide soft edges — eras bleed into each other like wet paint
    const stops: string[] = [];
    for (const e of ERAS) {
      const left = yearsBPToPos(e.startBP) * 100;
      const right = yearsBPToPos(e.endBP) * 100;
      const mid = (left + right) / 2;
      stops.push(`${e.color} ${Math.max(0, Math.min(left + blend, mid)).toFixed(2)}%`);
      stops.push(`${e.color} ${Math.min(100, Math.max(right - blend, mid)).toFixed(2)}%`);
    }
    return `linear-gradient(90deg, ${stops.join(', ')})`;
  }, []);

  // Era segments mapped linearly across the detail window, with softly
  // bleeding boundaries to match the minimap's wet-paint look.
  const detailGradient = useMemo(() => {
    if (!zoomedIn) return undefined;
    const blend = 1.5;
    const stops: string[] = [];
    for (const e of ERAS) {
      const l = clamp(bpToWindowPos(e.startBP, win), 0, 1) * 100; // older edge → left
      const r = clamp(bpToWindowPos(e.endBP, win), 0, 1) * 100; // younger edge → right
      if (r <= l) continue;
      const mid = (l + r) / 2;
      stops.push(
        `${e.color} ${Math.min(l + blend, mid).toFixed(2)}%`,
        `${e.color} ${Math.max(r - blend, mid).toFixed(2)}%`,
      );
    }
    return stops.length ? `linear-gradient(90deg, ${stops.join(', ')})` : undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoomedIn, win.centerBP, win.span]);

  const ticks = useMemo(
    () => (zoomedIn ? niceTicks(win) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [zoomedIn, win.centerBP, win.span],
  );

  // --- The photo mural: events + creatures as datable sources. ---
  // When the globe is zoomed into a region, the wall tells that region's own
  // story: everything within the view's own reach of the ground under the
  // camera. A CIRCLE, not the bounding box this used to use — see
  // `viewReachKm` for why the box put Britain on Brazil's wall. The dateline
  // stops mattering too, since a great circle does not care where 180° is.
  const inRegion = useMemo(() => {
    if (!region) return () => true;
    const reachKm = viewReachKm(region);
    const { lat: cLat, lon: cLon } = viewCentre;
    return (lat: number, lon: number) => greatCircleKm(cLat, cLon, lat, lon) <= reachKm;
  }, [region, viewCentre]);

  const eventItems = useMemo<MuralSource[]>(
    () =>
      events
        .filter((e) => eventPasses(e, enabledEventCats, offSubs))
        .map((e) => ({
          id: 'e-' + e.id,
          title: e.name,
          olderBP: yearToYearsBP(e.startYear),
          youngerBP: e.endYear !== undefined ? yearToYearsBP(e.endYear) : yearToYearsBP(e.startYear),
          lat: e.lat,
          lon: e.lon,
          wikiTitle: e.wikiTitle ?? e.name,
          notability: e.notability ?? 0,
          cat: e.category,
          emoji: CAT_EMOJI[e.category] ?? '•',
          color: CAT_COLOR[e.category] ?? '#cccccc',
          toPanel: () => eventToPanel(e),
        })),
    [events, enabledEventCats, offSubs],
  );
  // The moment a circle is clicked, read at click time (not when the mural
  // was built), so the panel's "Fly here" finds the animal where it stands.
  const yearsRef = useRef(yearsBP);
  yearsRef.current = yearsBP;
  const faunaItems = useMemo<MuralSource[]>(
    () =>
      (showFauna ? fauna : []).map((f) => {
        // Its find site where it lay at the middle of its time, so the
        // region lanes and double-click fly match the drifting globe.
        const [lon, lat] = trackPos(f, faunaMidMa(f));
        return {
          id: 'f-' + f.id,
          title: f.name,
          olderBP: f.fromMa * 1_000_000,
          youngerBP: f.toMa * 1_000_000,
          lat,
          lon,
          wikiTitle: f.wiki,
          notability: 45,
          cat: 'fauna',
          emoji: f.emoji,
          color: FAUNA_COLOR,
          toPanel: () => faunaToPanel(f, yearsRef.current / 1_000_000),
        };
      }),
    [fauna, showFauna],
  );
  // Deep Time's turning points ride with the Prehistoric life layer.
  const lifeItems = useMemo<MuralSource[]>(
    () =>
      (showFauna ? LIFE_MILESTONES : []).map((m) => {
        const at = m.paleo ?? m.site;
        return {
          id: 'l-' + m.id,
          title: m.label,
          olderBP: m.startBP,
          youngerBP: m.endBP,
          lat: at?.lat ?? 0,
          lon: at?.lon ?? 0,
          global: !at,
          wikiTitle: m.wiki,
          notability: 300,
          cat: 'life',
          emoji: m.emoji,
          color: LIFE_COLOR,
          toPanel: () => lifeToPanel(m),
        };
      }),
    [showFauna],
  );

  // A taller timeline holds more mural rows — expand it and the wall fills.
  const tlHeightPx = (() => {
    const v = parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue('--timeline-height'),
    );
    return Math.max(320, isNaN(v) ? 176 : v);
  })();
  const maxRows = Math.max(2, Math.min(8, Math.floor((tlHeightPx - 160) / 80)));

  // Pick the most-notable items that fit the window without overlapping, in
  // staggered rows above the ribbon (adaptive declutter). On a tall timeline
  // the rows become labelled regional lanes — Italy's history above England's,
  // read side by side like a wall-chart.
  const mural = useMemo(() => {
    const none = {
      items: [] as Array<MuralSource & { anchor: number; row: number; lp: number; rp: number; isSpan: boolean }>,
      lanes: [] as Array<{ name: string; row: number }>,
      regionActive: false,
    };
    if (!zoomedIn) return none;
    const REGION_MIN = 10; // fewer region events than this in-window → widen out
    const windowed = [...eventItems, ...faunaItems, ...lifeItems]
      .map((it) => {
        const lp = bpToWindowPos(it.olderBP, win);
        const rp = bpToWindowPos(it.youngerBP, win);
        return { it, lp, rp, anchor: clamp((lp + rp) / 2, 0.02, 0.98), regionHit: !region || !!it.global || inRegion(it.lat, it.lon) };
      })
      .filter((c) => c.rp > -0.05 && c.lp < 1.05);
    // Region mode tells the place's own story — but if that's too sparse in this
    // window (a quiet corner in a quiet century), widen to the wider world so
    // the wall never looks bare. Region events keep priority via `regionHit`.
    const regionCount = windowed.filter((c) => c.regionHit).length;
    const inWindow = region && regionCount >= REGION_MIN
      ? windowed.filter((c) => c.regionHit)
      : windowed;
    // Balance categories so cities (highest sitelinks) don't crowd out the rest.
    const byCat = new Map<string, typeof inWindow>();
    for (const c of inWindow) {
      const list = byCat.get(c.it.cat) ?? [];
      list.push(c);
      byCat.set(c.it.cat, list);
    }
    const candidates: typeof inWindow = [];
    const perCat = 9 + (maxRows - 2) * 4;
    const byPriority = (a: typeof inWindow[number], b: typeof inWindow[number]) =>
      Number(b.regionHit) - Number(a.regionHit) || b.it.notability - a.it.notability;
    for (const list of byCat.values()) {
      list.sort(byPriority);
      candidates.push(...list.slice(0, perCat));
    }
    candidates.sort(byPriority);

    // Lane mode: on a tall wall, give the busiest regions their own labelled
    // row (bottom-up) with everything else in a catch-all lane on top. Falls
    // back to plain density rows when one region dominates the window (e.g.
    // zoomed to Derbyshire) — lanes only pay off when history runs parallel.
    let lanes: Array<{ name: string; row: number }> = [];
    if (maxRows >= 3) {
      const counts = new Map<string, number>();
      for (const c of candidates) {
        const name = c.it.global ? ELSEWHERE : laneRegionFor(c.it.lat, c.it.lon);
        counts.set(name, (counts.get(name) ?? 0) + 1);
      }
      const ranked = [...counts.entries()]
        .filter(([name]) => name !== ELSEWHERE)
        .sort((a, b) => b[1] - a[1]);
      if (ranked.length >= 2 && ranked[1][1] >= 3) {
        const names = ranked.slice(0, maxRows - 1).map(([name]) => name);
        lanes = names.map((name, i) => ({ name, row: i }));
        lanes.push({ name: ELSEWHERE, row: names.length });
      }
    }
    const laneRow = new Map(lanes.map((l) => [l.name, l.row]));

    const rowIndices = Array.from({ length: maxRows }, (_, i) => i);
    const placed: Array<{ pos: number; row: number }> = [];
    const free = (r: number, pos: number) =>
      !placed.some((p) => p.row === r && Math.abs(p.pos - pos) < 0.05);
    const out: Array<MuralSource & { anchor: number; row: number; lp: number; rp: number; isSpan: boolean }> = [];
    for (const c of candidates) {
      let row = -1;
      if (lanes.length > 0) {
        const name = c.it.global ? ELSEWHERE : laneRegionFor(c.it.lat, c.it.lon);
        const r = laneRow.get(name) ?? laneRow.get(ELSEWHERE)!;
        if (free(r, c.anchor)) row = r;
      } else {
        for (const r of rowIndices) {
          if (free(r, c.anchor)) {
            row = r;
            break;
          }
        }
      }
      if (row === -1) continue; // no room — declutter away
      placed.push({ pos: c.anchor, row });
      out.push({
        ...c.it,
        anchor: c.anchor,
        row,
        lp: c.lp,
        rp: c.rp,
        isSpan: c.it.olderBP !== c.it.youngerBP && c.rp - c.lp > 0.03,
      });
      if (out.length >= 14 * maxRows) break;
    }
    return { items: out, lanes, regionActive: !!(region && regionCount >= REGION_MIN) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoomedIn, win.centerBP, win.span, eventItems, faunaItems, lifeItems, maxRows, region, inRegion]);
  const muralItems = mural.items;

  // In region mode the mural's own photos become the frame's backdrop — the
  // wall of that place's history, washed faint behind the circles.
  const collageStyle = useMemo<React.CSSProperties | undefined>(() => {
    if (!mural.regionActive) return undefined;
    const thumbs: string[] = [];
    for (const m of muralItems) {
      const t = thumbCache.get(m.wikiTitle);
      if (typeof t === 'string') thumbs.push(t);
      if (thumbs.length >= 6) break;
    }
    if (thumbs.length === 0) return undefined;
    const n = thumbs.length;
    return {
      backgroundImage: thumbs.map((u) => `url(${u})`).join(', '),
      backgroundPosition: thumbs
        .map((_, i) => `${n === 1 ? 50 : Math.round((i * 100) / (n - 1))}% 50%`)
        .join(', '),
      backgroundSize: `${Math.max(24, Math.ceil(110 / n))}% auto`,
      backgroundRepeat: 'no-repeat',
    };
  }, [mural.regionActive, muralItems]);

  // Tell the globe exactly which events the mural is showing, so every timeline
  // circle has a matching map marker (null = not zoomed → globe uses its own era).
  useEffect(() => {
    if (!onVisibleEvents) return;
    onVisibleEvents(
      zoomedIn ? muralItems.filter((m) => m.id.startsWith('e-')).map((m) => m.id.slice(2)) : null,
    );
  }, [muralItems, zoomedIn, onVisibleEvents]);

  // --- Scrubbing (shared drag plumbing for both rails) ---
  const startDrag = useCallback(
    (e: React.PointerEvent, trackRef: React.RefObject<HTMLDivElement>, apply: (p: number) => void) => {
      const move = (clientX: number) => {
        const track = trackRef.current;
        if (!track) return;
        const rect = track.getBoundingClientRect();
        const p = clamp((clientX - rect.left) / rect.width, 0, 1);
        apply(p);
      };
      dragRef.current = move;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      move(e.clientX);
    },
    [],
  );

  const onDragMove = useCallback((e: React.PointerEvent) => {
    dragRef.current?.(e.clientX);
  }, []);

  const onDragEnd = useCallback((e: React.PointerEvent) => {
    dragRef.current = null;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  }, []);

  // --- Zoom ---
  const setZoom = useCallback(
    (idx: number) => {
      if (idx > LAST_ZOOM) {
        setExpanded(true);
        return;
      }
      if (outer) {
        setExpanded(false);
        if (forming) skip();
        return;
      }
      const next = clamp(idx, 0, LAST_ZOOM);
      if (next === zoomIdx) return;
      onZoomChange(next);
      setCenterBP(yearsBP); // centre the new zoom level on the current moment
    },
    [zoomIdx, onZoomChange, yearsBP, outer, forming, skip],
  );

  const onWheel = useCallback(
    (e: React.WheelEvent) => {
      if (e.timeStamp - lastWheel.current < 220) return; // one step per gesture
      lastWheel.current = e.timeStamp;
      setZoom(zoomIdx + (e.deltaY > 0 ? 1 : -1)); // down = out, up = in
    },
    [zoomIdx, setZoom],
  );

  // Transport step: linear within a zoomed window, logarithmic at full zoom.
  // `factor` scales the nudge — 1 for a normal step, larger for a Page-key leap.
  const stepTime = useCallback(
    (olderDir: number, factor = 1) => {
      if (zoomedIn) {
        onChange(clamp(yearsBP + olderDir * span * STEP_FRACTION * factor, 0, OLDEST_BP));
      } else {
        if (!outer && yearsBP === OLDEST_BP && olderDir > 0) {
          setExpanded(true);
          playDeepTime(stages[stages.length - 1][0]);
        } else if (outer && factor === 1 && (forming || (olderDir > 0 && yearsBP === OLDEST_BP))) {
          const next = (forming ? stageAt(seconds) : stages.length) - olderDir;
          if (next >= stages.length) onChange(OLDEST_BP);
          else playDeepTime(stages[Math.max(0, next)][0]);
        } else {
          scrub(clamp(pos - olderDir * STEP * factor, 0, 1));
        }
      }
    },
    [zoomedIn, yearsBP, span, onChange, outer, forming, seconds, playDeepTime, scrub, pos],
  );

  // Keyboard scrubbing for the timeline slider (the playhead is the thumb).
  // Left/Down = older (back in time, toward the left), Right/Up = younger; Page
  // keys leap; Home = the oldest edge, End = the present.
  const onPlayheadKey = useCallback(
    (e: React.KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowLeft': case 'ArrowDown': e.preventDefault(); stepTime(1); break;
        case 'ArrowRight': case 'ArrowUp': e.preventDefault(); stepTime(-1); break;
        case 'PageDown': e.preventDefault(); stepTime(1, 8); break;
        case 'PageUp': e.preventDefault(); stepTime(-1, 8); break;
        case 'Home': e.preventDefault(); scrub(0); break;
        case 'End': e.preventDefault(); onChange(0); break;
        default: return;
      }
    },
    [stepTime, onChange, scrub],
  );
  const timeLabel = chapter ? chapter[1] : yearsBP === OLDEST_BP ? "538.8 Mya" : formatTime(yearsBP);
  // The turning point of Deep Time life under the playhead, if any: the
  // shortest (most specific) when two overlap.
  const life = forming ? undefined : lifeMilestonesAt(yearsBP)
    .sort((a, b) => (a.startBP - a.endBP) - (b.startBP - b.endBP))[0];
  const valueText = chapter ? `${chapter[1]}, ${chapter[2]}` : `${timeLabel}${era ? `, ${era.name} ${era.kind === 'geological' ? 'era' : 'age'}` : ''}${life ? `, ${life.label}` : ''}`;

  return (
    <div
      className={`timeline${zoomedIn && !collapsed ? ' zoomed' : ''}${collapsed ? ' collapsed' : ''}`}
      ref={timelineRef}
      data-outer={outer}
      data-intro={forming}
      data-tapped={tapped}
      onPointerDown={e => {
        if (forming && e.pointerType === 'touch') setTapped(true);
      }}
      data-playing={isPlaying}
      role="region"
      aria-label="Timeline"
    >
      <div
        className="timeline-grip"
        title="Drag to resize · double-click to hide/show"
        onPointerDown={collapsed ? undefined : startHeightDrag}
        onDoubleClick={toggleCollapsed}
        role="separator"
        aria-valuenow={heightPercent}
        aria-valuetext={collapsed ? "Collapsed" : `${heightPercent}% of screen height`}
        aria-orientation="horizontal"
        aria-label="Timeline size: Up and Down arrows resize, Enter hides or shows"
        tabIndex={0}
        onKeyDown={onGripKey}
      />
      {collapsed ? null : (
      <>
      <div className="timeline-top">
        <div className="timeline-readout">
          <span className="time">{timeLabel}</span>
          <span className="era">
            {chapter ? chapter[2] : era ? (
              <>
                <b>
                  {era.icon} {era.name}
                </b>{' '}
                · {era.kind === 'geological' ? 'Geological era' : 'Historical era'}
              </>
            ) : (
              'Unknown era'
            )}
          </span>
          {life && (
            <button
              type="button"
              className="life-chip"
              title={`${life.label}: open the details`}
              aria-label={`Life milestone: ${life.label}. Open the details`}
              onClick={() => onSelect(lifeToPanel(life))}
            >
              <span aria-hidden="true">{life.emoji}</span> {life.label}
            </button>
          )}
        </div>

        <div className="transport">
          <button className="btn" title="Step back in time" aria-label="Step back in time" onClick={() => stepTime(1)}>
            ⏮ Back
          </button>
          <button className="btn primary" onClick={onTogglePlay} aria-label={isPlaying ? 'Pause' : 'Play'}>
            {isPlaying ? '⏸ Pause' : '▶ Play'}
          </button>
          <button className="btn" title="Step forward in time" aria-label="Step forward in time" onClick={() => stepTime(-1)}>
            Fwd ⏭
          </button>
          {forming ? <button className="btn" onClick={() => {
            skip();
            minimapRef.current?.querySelector<HTMLElement>('[role=slider]')?.focus();
          }}>Skip</button> : <button
            className={`btn compare-btn${compareLeftBP !== undefined ? ' active' : ''}`}
            title="Freeze this view and compare it with another date"
            aria-pressed={compareLeftBP !== undefined}
            onClick={onToggleCompare}
          >
            {compareLeftBP !== undefined ? '× Rift' : '◐ Compare'}
          </button>}
        </div>

        <div className="zoom-controls" title="Zoom the timeline (or scroll over it)">
          <button
            className="btn zoom-btn"
            onClick={() => setZoom(zoomIdx - 1)}
            disabled={zoomIdx === 0}
            aria-label="Zoom in for finer detail"
          >
            ＋
          </button>
          <span className="zoom-label">
            {outer ? '4.6 Ga – Modern' : zoomLabel(span)}
            {mural.regionActive && <span className="region-chip" title="Showing this region's own story — zoom the globe out for the whole world">🔍 region</span>}
          </span>
          <button
            className="btn zoom-btn"
            onClick={() => setZoom(zoomIdx + 1)}
            disabled={outer}
            aria-label="Zoom out"
          >
            －
          </button>
        </div>

        {!forming && <div className="speed">
          <label htmlFor="speed">Speed</label>
          <select id="speed" value={speed} onChange={(e) => onSpeedChange(Number(e.target.value))}>
            {SPEED_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}×
              </option>
            ))}
          </select>
        </div>}
      </div>

      <div className="track-wrap" onWheel={onWheel}>
        {/* --- Overview "minimap": formation chapters and logarithmic mural --- */}
        <div
          className="track minimap"
          ref={minimapRef}
          onPointerDown={(e) => startDrag(e, minimapRef, p => latestScrub.current(p))}
          onPointerMove={onDragMove}
          onPointerUp={onDragEnd}
          onPointerCancel={onDragEnd}
        >
          {outer && <div className="formation-dates" aria-hidden="true">
            <span>4.6 Ga</span><span>538.8 Mya</span><span>Modern</span>
          </div>}
          {outer && <div className="formation-strip" aria-hidden="true" style={{ width: `${boundary * 100}%` }}>
            {stages.map(([start, age, name], i) => (
              <span key={start} title={`${age} · ${name}`}
                style={{ backgroundPosition: `${i % 4 * 100 / 3}% ${i < 4 ? 0 : 100}%` }} />
            ))}
          </div>}
          <div className="history-strip" style={{ left: `${boundary * 100}%` }}>
            <div className="rail" style={{ background: muralGradient }} />
            <MuralBackdrop />

            {ERA_LABEL_BOXES.map((b) => (
              <div
                key={b.name}
                className="era-label"
                style={{ left: `${b.left * 100}%`, width: `${b.width * 100}%` }}
                title={b.name}
              >
                {b.name}
              </div>
            ))}

            {!forming && enabledEventCats.has('battle') &&
              battles.map((battle) => {
                const bpos = yearsBPToPos(yearToYearsBP(battle.year));
                // Flare red while this battle is "current" (matches the globe's window).
                const hot =
                  yearsBP <= yearToYearsBP(battle.year) && yearsBP >= yearToYearsBP(battle.year + 3);
              return (
                <button
                  key={battle.id}
                  className={hot ? 'battle-pin hot' : 'battle-pin'}
                  style={{ left: `${bpos * 100}%` }}
                  title={`${battle.name} (${battle.dateLabel})`}
                  aria-label={`${battle.name} (${battle.dateLabel})`}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onJumpToBattle(battle);
                  }}
                  onClick={keyboardClick(() => onJumpToBattle(battle))}
                >
                  ⚔
                </button>
              );
            })}

            {/* The slice the detail rail is showing. */}
            {zoomedIn && (
              <div
                className="zoom-window"
                style={{
                  left: `${yearsBPToPos(win.centerBP + win.span / 2) * 100}%`,
                  width: `${Math.max(
                    yearsBPToPos(win.centerBP - win.span / 2) - yearsBPToPos(win.centerBP + win.span / 2),
                    0.004,
                  ) * 100}%`,
                }}
                aria-hidden="true"
              />
            )}

          </div>
          <div className="playline" style={{ left: `${pos * 100}%` }} />
          <div
            className={isPlaying ? 'playhead playing' : 'playhead'}
            style={{ left: `${pos * 100}%` }}
            role="slider"
            tabIndex={0}
            aria-label="Timeline — arrow keys travel through time, Home for the deepest past, End for the present"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(pos * 100)}
            aria-valuetext={valueText}
            onKeyDown={onPlayheadKey}
          />
          {compareLeftBP !== undefined && (
            <div
              className="compare-anchor"
              style={{ left: `${(boundary + (1 - boundary) * yearsBPToPos(compareLeftBP)) * 100}%` }}
              title={`Frozen comparison date: ${formatTime(compareLeftBP)}`}
              aria-label={`Frozen comparison date: ${formatTime(compareLeftBP)}`}
            />
          )}
        </div>

        {/* --- Linear, to-scale detail rail (only when zoomed in) --- */}
        {zoomedIn && (
          <div
            className="track detail"
            ref={detailRef}
            onPointerDown={(e) => startDrag(e, detailRef, (p) => onChange(windowPosToBP(p, win)))}
            onPointerMove={onDragMove}
            onPointerUp={onDragEnd}
            onPointerCancel={onDragEnd}
          >
            {collageStyle && <div className="mural-collage" style={collageStyle} aria-hidden="true" />}
            <div className="detail-rail" style={{ background: detailGradient }} />
            <DetailBackdrop win={win} />

            {ticks.map((t) => {
              const p = bpToWindowPos(t.yearsBP, win);
              if (p < -0.0001 || p > 1.0001) return null;
              return (
                <div key={t.yearsBP} className="tick-mark" style={{ left: `${p * 100}%` }}>
                  <span className="tick-label">{t.label}</span>
                </div>
              );
            })}

            {/* Labelled regional lanes (tall wall only): a rule under each
                row, the name pinned at the left. The name is a SEPARATE
                sibling because the rule's low z-index made any child label
                unwinnable against the circles (stacking context). */}
            {mural.lanes.map((l) => (
              <div
                key={'lane-' + l.row}
                className="mural-lane"
                style={
                  {
                    bottom: `calc(100% + ${8 + l.row * 66}px)`,
                    '--lane-color': LANE_COLORS[l.row % LANE_COLORS.length],
                  } as React.CSSProperties
                }
                aria-hidden="true"
              />
            ))}
            {mural.lanes.map((l) => (
              <span
                key={'lname-' + l.row}
                className="lane-name"
                style={
                  {
                    bottom: `calc(100% + ${14 + l.row * 66}px)`,
                    '--lane-color': LANE_COLORS[l.row % LANE_COLORS.length],
                  } as React.CSSProperties
                }
                aria-hidden="true"
              >
                {l.name}
              </span>
            ))}

            {/* Span bars on the ribbon (monument construction, reigns, eras). */}
            {muralItems
              .filter((m) => m.isSpan)
              .map((m) => {
                const left = clamp(m.lp, 0, 1) * 100;
                const width = (clamp(m.rp, 0, 1) - clamp(m.lp, 0, 1)) * 100;
                return (
                  <div
                    key={'span-' + m.id}
                    className="mural-span"
                    title={m.title}
                    style={{
                      left: `${left}%`,
                      width: `${width}%`,
                      ['--span-color' as string]: m.color,
                    }}
                  >
                    {width > 5 && (
                      <span className="mural-span-tag">
                        {m.emoji} {m.title}
                      </span>
                    )}
                  </div>
                );
              })}

            {/* The photo-circle mural above the ribbon. */}
            {muralItems.map((m, i) => (
              <MuralCircle key={m.id} item={m} index={i} onSelect={onSelect} onFlyTo={onFlyTo} />
            ))}

            <div className="playline" style={{ left: `${clamp(detailPos, 0, 1) * 100}%` }} />
            <div
              className={isPlaying ? 'playhead playing' : 'playhead'}
              style={{ left: `${clamp(detailPos, 0, 1) * 100}%` }}
            />
          </div>
        )}
      </div>
      </>
      )}
    </div>
  );
}
