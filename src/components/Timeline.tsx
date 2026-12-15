import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ERAS,
  OLDEST_BP,
  ZOOM_SPANS,
  formatTime,
  getEra,
  posToYearsBP,
  yearsBPToPos,
  yearToYearsBP,
  clamp,
  clampWindow,
  bpToWindowPos,
  windowPosToBP,
  niceTicks,
} from '../lib/timeScale';
import { eraRibbon } from '../lib/eraRibbon';
import type { Battle, Fauna, PanelContent, TimelineEvent } from '../lib/types';
import { eventToPanel, faunaToPanel } from '../lib/panel';
import { ELSEWHERE, laneRegionFor, greatCircleKm, viewReachKm } from '../lib/laneRegions';
import { eventPasses } from '../lib/subLayers';
import { clampTimelineHeight, gripKeyHeight, keyboardClick } from '../lib/keyboard';

interface TimelineProps {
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

const OVERVIEW_RIBBON = eraRibbon(yearsBPToPos);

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

const ageArtwork = [
  'Cambrian explosion', 'Ordovician', 'Silurian', 'Dunkleosteus', 'Carboniferous rainforest collapse',
  'Dimetrodon', 'Triassic', 'Stegosaurus', 'Tyrannosaurus', 'Eocene', 'Megalodon', 'Woolly mammoth',
  'Lascaux', 'Bronze Age', 'Hillfort', 'Parthenon', 'Carcassonne', 'Age of Sail', 'Apollo 11',
];

function AgeBackdrop({ age }: { age: NonNullable<ReturnType<typeof getEra>> }) {
  const [photo, setPhoto] = useState<{ name: string; url: string; credit: string }>();
  const title = ageArtwork[ERAS.indexOf(age)];
  useEffect(() => {
    let active = true;
    if (title) void loadThumb(title).then((url) => {
      if (!active || !url) return;
      const source = new URL(url, location.href);
      const parts = source.pathname.split('/').filter(Boolean);
      // Commons hosts freely licensed media. English Wikipedia also serves
      // local fair-use files, so those images are left out of the backdrop.
      if (source.origin !== 'https://upload.wikimedia.org' || parts[0] !== 'wikipedia' || parts[1] !== 'commons') return;
      const file = parts[2] === 'thumb' ? parts[5] : parts[4];
      if (file) setPhoto({ name: title, url, credit: `https://commons.wikimedia.org/wiki/File:${file}` });
    });
    return () => { active = false; };
  }, [title]);
  const art = photo?.name === title ? photo : undefined;
  return <div className="age-backdrop" style={{ '--age-paint': age.color } as React.CSSProperties}>
    {art && <>
      <img src={art.url} alt="" />
      <a href={art.credit}>Artwork and licence</a>
    </>}
  </div>;
}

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
      title={`${item.title} — double-click to fly there`}
      aria-label={item.title}
      onPointerDown={(e) => {
        e.stopPropagation();
        onSelect(item.toPanel());
      }}
      onClick={keyboardClick(() => onSelect(item.toPanel()))}
      onDoubleClick={(e) => {
        e.stopPropagation();
        onFlyTo?.(item.lon, item.lat);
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

  const [railWidth, setRailWidth] = useState(0);
  const [battleCluster, setBattleCluster] = useState<Battle[] | null>(null);
  const clusterSelect = useRef<HTMLSelectElement>(null);
  useEffect(() => {
    const rail = minimapRef.current;
    if (!rail) return;
    const observer = new ResizeObserver(() => setRailWidth(rail.clientWidth));
    observer.observe(rail);
    return () => observer.disconnect();
  }, [collapsed]);
  useEffect(() => { if (battleCluster) clusterSelect.current?.focus(); }, [battleCluster]);
  const slotCount = Math.max(1, Math.floor(railWidth / 36));
  const battleSlots = useMemo(() => {
    const slots = new Map<number, Battle[]>();
    for (const battle of battles) {
      const index = Math.min(slotCount - 1, Math.floor(yearsBPToPos(yearToYearsBP(battle.year)) * slotCount));
      const records = slots.get(index);
      if (records) records.push(battle);
      else slots.set(index, [battle]);
    }
    return Array.from(slots, ([index, records]) => ({ index, records })).sort((a, b) => a.index - b.index);
  }, [battles, slotCount]);

  // The linear detail window. Its centre normally tracks the playhead, but is
  // its own state so a drag/play can move the playhead within a steady window.
  const [centerBP, setCenterBP] = useState(yearsBP);
  const win = clampWindow({ centerBP, span });

  const pos = yearsBPToPos(yearsBP); // playhead on the log minimap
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

  const detailRibbon = useMemo(() => zoomedIn
    ? eraRibbon((bp) => bpToWindowPos(bp, { centerBP: win.centerBP, span: win.span }))
    : null, [zoomedIn, win.centerBP, win.span]);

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
  const faunaItems = useMemo<MuralSource[]>(
    () =>
      (showFauna ? fauna : []).map((f) => ({
        id: 'f-' + f.id,
        title: f.name,
        olderBP: f.fromMa * 1_000_000,
        youngerBP: f.toMa * 1_000_000,
        lat: f.lat,
        lon: f.lon,
        wikiTitle: f.wiki,
        notability: 45,
        cat: 'fauna',
        emoji: f.emoji,
        color: FAUNA_COLOR,
        toPanel: () => faunaToPanel(f),
      })),
    [fauna, showFauna],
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
    const windowed = [...eventItems, ...faunaItems]
      .map((it) => {
        const lp = bpToWindowPos(it.olderBP, win);
        const rp = bpToWindowPos(it.youngerBP, win);
        return { it, lp, rp, anchor: clamp((lp + rp) / 2, 0.02, 0.98), regionHit: !region || inRegion(it.lat, it.lon) };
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
        const name = laneRegionFor(c.it.lat, c.it.lon);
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
        const name = laneRegionFor(c.it.lat, c.it.lon);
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
  }, [zoomedIn, win.centerBP, win.span, eventItems, faunaItems, maxRows, region, inRegion]);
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
    (e: React.PointerEvent, trackRef: React.RefObject<HTMLDivElement>, toBP: (p: number) => number) => {
      const move = (clientX: number) => {
        const track = trackRef.current;
        if (!track) return;
        const rect = track.getBoundingClientRect();
        const p = clamp((clientX - rect.left) / rect.width, 0, 1);
        onChange(toBP(p));
      };
      dragRef.current = move;
      (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
      move(e.clientX);
    },
    [onChange],
  );

  const onDragMove = useCallback((e: React.PointerEvent) => {
    dragRef.current?.(e.clientX);
  }, []);

  const onDragEnd = useCallback((e: React.PointerEvent) => {
    dragRef.current = null;
    (e.target as HTMLElement).releasePointerCapture?.(e.pointerId);
  }, []);

  // --- Zoom ---
  const setZoom = useCallback(
    (idx: number) => {
      const next = clamp(idx, 0, LAST_ZOOM);
      if (next === zoomIdx) return;
      onZoomChange(next);
      setCenterBP(yearsBP); // centre the new zoom level on the current moment
    },
    [zoomIdx, onZoomChange, yearsBP],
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
        const newPos = clamp(yearsBPToPos(yearsBP) - olderDir * STEP * factor, 0, 1);
        onChange(posToYearsBP(newPos));
      }
    },
    [zoomedIn, yearsBP, span, onChange],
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
        case 'Home': e.preventDefault(); onChange(OLDEST_BP); break;
        case 'End': e.preventDefault(); onChange(0); break;
        default: return;
      }
    },
    [stepTime, onChange],
  );
  const valueText = `${formatTime(yearsBP)}${era ? `, ${era.name} ${era.kind === 'geological' ? 'era' : 'age'}` : ''}`;

  return (
    <div
      className={`timeline${zoomedIn && !collapsed ? ' zoomed' : ''}${collapsed ? ' collapsed' : ''}`}
      role="region"
      aria-label="Timeline"
    >
      <div
        className="timeline-grip"
        title="Drag to resize · double-click to hide/show"
        onPointerDown={collapsed ? undefined : startHeightDrag}
        onDoubleClick={toggleCollapsed}
        role="separator"
        aria-orientation="horizontal"
        aria-label="Timeline size: Up and Down arrows resize, Enter hides or shows"
        tabIndex={0}
        onKeyDown={onGripKey}
      />
      {collapsed ? null : (
      <>
      <div className="timeline-top">
        <div className="timeline-readout">
          <span className="time">{formatTime(yearsBP)}</span>
          <span className="era">
            {era ? (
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
          <button
            className={`btn compare-btn${compareLeftBP !== undefined ? ' active' : ''}`}
            title="Freeze this view and compare it with another date"
            aria-pressed={compareLeftBP !== undefined}
            onClick={onToggleCompare}
          >
            {compareLeftBP !== undefined ? '× Rift' : '◐ Compare'}
          </button>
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
            {zoomLabel(span)}
            {mural.regionActive && <span className="region-chip" title="Showing this region's own story — zoom the globe out for the whole world">🔍 region</span>}
          </span>
          <button
            className="btn zoom-btn"
            onClick={() => setZoom(zoomIdx + 1)}
            disabled={zoomIdx === LAST_ZOOM}
            aria-label="Zoom out"
          >
            －
          </button>
        </div>

        <div className="speed">
          <label htmlFor="speed">Speed</label>
          <select id="speed" value={speed} onChange={(e) => onSpeedChange(Number(e.target.value))}>
            {SPEED_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}×
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="track-wrap" onWheel={onWheel}>
        {zoomedIn && era && <AgeBackdrop age={era} />}
        <div className="timeline-overview-index">
          <label>Timeline ages <select value={era?.name ?? ''} onChange={(event) => {
            const selected = ERAS.find((entry) => entry.name === event.target.value);
            if (selected) onChange((selected.startBP + selected.endBP) / 2);
          }}>
            {([
              ['Palaeozoic', ERAS.slice(0, 6)],
              ['Mesozoic', ERAS.slice(6, 9)],
              ['Cenozoic', ERAS.slice(9, 12)],
              ['Human history', ERAS.slice(12)],
            ] as const).map(([name, ages]) => (
              <optgroup key={name} label={name}>
                {ages.map((age) => <option key={age.name}>{age.name}</option>)}
              </optgroup>
            ))}
          </select></label>
          {!!battleCluster && <label>Battle group <select ref={clusterSelect} value="" onChange={(event) => {
            const battle = battleCluster.find((entry) => entry.id === event.target.value);
            if (battle) onJumpToBattle(battle);
          }}>
            <option value="">Choose a battle</option>
            {battleCluster.map((battle) => <option key={battle.id} value={battle.id}>{battle.name} · {battle.dateLabel}</option>)}
          </select></label>}
        </div>
        {/* --- Overview "minimap": the whole 250-My log mural --- */}
        <div
          className="track minimap"
          ref={minimapRef}
          onPointerDown={(e) => startDrag(e, minimapRef, posToYearsBP)}
          onPointerMove={onDragMove}
          onPointerUp={onDragEnd}
          onPointerCancel={onDragEnd}
        >
          <div className="rail" style={{ background: OVERVIEW_RIBBON.background }} aria-hidden="true" />

          {!zoomedIn && enabledEventCats.has('battle') && (
            <div className="overview-battle-pins">
              {battleSlots.map(({ index, records }) => (
                <button key={index} type="button"
                  style={{ left: `${(index + .5) / slotCount * 100}%` }}
                  data-cluster-size={records.length}
                  aria-label={records.length === 1 ? records[0].name : `${records.length} battles. Choose a battle`}
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={() => {
                    if (records.length === 1) onJumpToBattle(records[0]);
                    else setBattleCluster(records);
                  }}
                >{records.length === 1 ? '⚔' : records.length}</button>
              ))}
            </div>
          )}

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
              style={{ left: `${yearsBPToPos(compareLeftBP) * 100}%` }}
              title={`Frozen comparison date: ${formatTime(compareLeftBP)}`}
              aria-label={`Frozen comparison date: ${formatTime(compareLeftBP)}`}
            />
          )}
        </div>

        {/* --- Linear, to-scale detail rail (only when zoomed in) --- */}
        {detailRibbon && (
          <div
            className="track detail"
            ref={detailRef}
            onPointerDown={(e) => startDrag(e, detailRef, (p) => windowPosToBP(p, win))}
            onPointerMove={onDragMove}
            onPointerUp={onDragEnd}
            onPointerCancel={onDragEnd}
          >
            {collageStyle && <div className="mural-collage" style={collageStyle} aria-hidden="true" />}
            <div className="detail-rail" style={{ background: detailRibbon.background }} aria-hidden="true" />
            {detailRibbon.bands.filter((band) => band.right - band.left >= .19).map((band) => (
              <div
                key={band.name}
                className="detail-age-label"
                style={{ left: `${band.left * 100}%`, width: `${(band.right - band.left) * 100}%` }}
              >
                <span>{band.name}</span>
              </div>
            ))}

            {ticks.map((t) => {
              const p = bpToWindowPos(t.yearsBP, win);
              if (p < -0.0001 || p > 1.0001) return null;
              return (
                <div key={t.yearsBP} className={p > .93 ? "tick-mark trailing" : "tick-mark"} style={{ left: `${p * 100}%` }}>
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
