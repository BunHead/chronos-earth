import ConstructionStory from './ConstructionStory';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import MakerRow from './MakerRow';
import type { ExternalLink, MergedRecord, PanelContent } from '../lib/types';
import { flagUrlFor } from '../lib/flags';
import { hydrateEvent } from '../lib/detail';
import { eventToPanel, sourceLabel, yearLabel } from '../lib/panel';
import { gizaCapNote } from '../lib/gizaCap';
import { stonehengeNote } from '../lib/stonehengeNote';
import { buckinghamNote } from '../lib/buckinghamNote';
import { westminsterNote } from '../lib/westminsterNote';
import { peverilNote } from '../lib/peverilNote';
import { haddonNote } from '../lib/haddonNote';
import { hadriansWallNote } from '../lib/hadriansWallNote';
import { whiteHouseNote } from '../lib/whiteHouseNote';
import { iconNote } from '../lib/iconNote';
import { operaHouseNote } from '../lib/operaHouseNote';
import EvidenceLabel from './EvidenceLabel';
import { landmarkNote } from '../lib/landmarkMesh';
import { archetypeNote } from '../lib/archetypeNote';
import AtlantisDelugeControls from './AtlantisDeluge';
import type { AtlantisDeluge } from './useAtlantisDeluge';
import { applyTone, type ToneId } from '../lib/tone';
import { clampPanelWidth, onEnterOrSpace, panelOffset } from '../lib/keyboard';
import { fetchWikiSummary, pictureAlt, wikiImageTitleFor, wikiPageUrl } from '../lib/wikiImage';
import CommanderFaces from './CommanderFaces';
import PlatoWords from './PlatoWords';

interface InfoPanelProps {
  year: number;
  onSeekYear: (year: number) => void;
  trail?: React.ReactNode;
  content: PanelContent | null;
  /** The reader's chosen register — Explorer, Scholar or Curious Reader. */
  tone: ToneId;
  onClose: () => void;
  onFly: (content: PanelContent) => void;
  onZoomToBattle: (battleId: string) => void;
  onViewMonument: (monument: NonNullable<PanelContent['monument3d']>) => void;
  /** The Richat's "Plato's Atlantis, imagined" switch. `reveal` counts the
   * times a search turned it on: the panel then scrolls to it. */
  atlantis?: { on: boolean; reveal: number; onToggle: (monument: NonNullable<PanelContent['monument3d']>) => void };
  /** The battle map, when this panel's battle is the one on the field.
   * Rendered inline here by default; `onPopOutMap` floats it instead. */
  battleMap?: ReactNode;
  onPopOutMap?: () => void;
  /** The Atlantis vision's six-stage destruction (shown only while it is on). */
  deluge?: AtlantisDeluge;
}

function LinkList({ links }: { links: ExternalLink[] }) {
  return (
    <ul className="links">
      {links.map((link) => (
        <li key={link.url}>
          <a href={link.url} target="_blank" rel="noopener noreferrer">
            {link.label} ↗
          </a>
        </li>
      ))}
    </ul>
  );
}

/**
 * InfoPanel
 * ---------
 * Slides in from the right for any selected thing (ancient site, political
 * entity, or battle). Shows the mainstream content first, then — if present —
 * a clearly-flagged alternative hypothesis.
 */
/** A merged record's lead picture, fetched from Wikipedia when it has an article. */
function RecordThumb({ title }: { title?: string }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    if (!title) return;
    let live = true;
    fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (live) setSrc(j?.thumbnail?.source ?? null); })
      .catch(() => { /* no picture is fine */ });
    return () => { live = false; };
  }, [title]);
  return src ? <img className="record-thumb" src={src} alt={title ?? ''} loading="lazy" /> : null;
}

/** The REAL picture for a site with no honest 3D model (a map, say): the
 * Wikipedia article's lead image, hosted on Wikimedia Commons, with a plain
 * caption, its licence, and a link to the file page. */
function RealImagePanel({ image }: { image: NonNullable<PanelContent['realImage']> }) {
  const [src, setSrc] = useState<{ thumb: string; file?: string } | null>(null);
  useEffect(() => {
    let live = true;
    setSrc(null);
    fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(image.wikiTitle.replace(/ /g, '_'))}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        const thumb: string | undefined = j?.thumbnail?.source;
        if (!live || !thumb) return;
        // …/commons/thumb/a/ab/File_name.jpg/320px-File_name.jpg → File_name.jpg
        const m = /\/commons\/(?:thumb\/)?[0-9a-f]\/[0-9a-f]{2}\/([^/]+)/.exec(thumb);
        setSrc({ thumb, file: m ? decodeURIComponent(m[1]) : undefined });
      })
      .catch(() => { /* no picture — the caption and link still stand */ });
    return () => { live = false; };
  }, [image.wikiTitle]);
  return (
    <figure className="info-real-image">
      {src && <img className="info-thumb" src={src.thumb} alt={image.caption} loading="lazy" />}
      <figcaption className="info-note">
        {image.caption} {image.licence}.{' '}
        {src?.file ? (
          <a href={`https://commons.wikimedia.org/wiki/File:${encodeURIComponent(src.file)}`} target="_blank" rel="noreferrer">
            Image on Wikimedia Commons
          </a>
        ) : (
          <a href={`https://en.wikipedia.org/wiki/${encodeURIComponent(image.wikiTitle.replace(/ /g, '_'))}`} target="_blank" rel="noreferrer">
            See it on Wikipedia
          </a>
        )}
      </figcaption>
    </figure>
  );
}

/** "One pin for all duplicates": every record merged into this pin, each with
 * its own dates, source, picture and a button to fly to its exact spot. */
function MergedRecords({ records, onZoom }: { records: MergedRecord[]; onZoom: (r: MergedRecord) => void }) {
  return (
    <div className="merged-records">
      <h3 className="info-h3">Also recorded here ({records.length})</h3>
      <p className="info-note">These entries named the same place within 30 km and are shown as this one pin.</p>
      <ul className="related-list">
        {records.map((r) => (
          <li key={r.id} className="record-row">
            <RecordThumb title={r.wikiTitle} />
            <span className="record-text">
              <span className="related-label">{r.name}</span>
              <span className="related-sub">
                {r.endYear !== undefined ? `${yearLabel(r.startYear)} – ${yearLabel(r.endYear)}` : yearLabel(r.startYear)} · {r.source}
              </span>
            </span>
            <button className="btn record-zoom" onClick={() => onZoom(r)} aria-label={`Zoom to ${r.name} (${r.source})`}>
              Zoom to
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function InfoPanel({ trail, year, onSeekYear, content: rawContent, tone, onClose, onFly, onZoomToBattle, onViewMonument, atlantis, deluge, battleMap, onPopOutMap }: InfoPanelProps) {
  // Skeleton-loaded events arrive without their heavy fields (sides, deaths,
  // the war they belong to…). `content.hydrate` carries the source event; we
  // fetch its per-cell detail lazily and rebuild the panel when it lands. The
  // `source` tag ties the upgrade to the content that asked for it, so a
  // late fetch can never resurrect a closed or replaced panel.
  const [upgraded, setUpgraded] = useState<{ source: PanelContent; content: PanelContent } | null>(null);
  useEffect(() => {
    const ev = rawContent?.hydrate;
    if (!ev) return;
    let cancelled = false;
    // Rebuild even when THIS call fetched nothing new: another consumer may
    // have hydrated the shared event a moment earlier (search does), after
    // the panel content was built — which is how a pin's merged records went
    // missing from its panel (11 Oct 2026).
    void hydrateEvent(ev).then(() => {
      if (!cancelled) setUpgraded({ source: rawContent, content: eventToPanel(ev) });
    });
    return () => {
      cancelled = true;
    };
  }, [rawContent]);
  const built = upgraded && upgraded.source === rawContent ? upgraded.content : rawContent;
  // THE LAST STOP BEFORE THE SCREEN. Every panel in the app is built exactly as
  // it always was and retold here in the reader's chosen register — one set of
  // facts, three voices. Explorer is the identity transform, so the default
  // reader pays nothing for this. See lib/tone.ts for the iron rule: a tone
  // changes how something is said, never what is said.
  // Memoised: during Play the app re-renders every frame, and the Curious
  // Reader rewrite costs ~0.2 ms a time on a desktop (more on a phone).
  const content = useMemo(() => (built ? applyTone(built, tone) : built), [built, tone]);

  const [wiki, setWiki] = useState<{
    status: 'idle' | 'loading' | 'done' | 'error';
    extract?: string;
    thumb?: string;
  }>({ status: 'idle' });
  // A Wikipedia picture that failed to load. Kept as state (not a DOM
  // attribute) so the next panel's picture is not left hidden too.
  const [brokenThumb, setBrokenThumb] = useState<string | null>(null);
  // User-chosen panel width (px), via the left-edge grab bar. Null = CSS default.
  const [panelWidth, setPanelWidth] = useState<number | null>(null);
  const panelRef = useRef<HTMLElement | null>(null);
  const visionRef = useRef<HTMLDivElement | null>(null);
  const reveal = atlantis?.reveal;
  useEffect(() => {
    // Bring the switch and its disclaimer into the reader's view. Scrolls the
    // panel only (scrollIntoView would also drag the page while it slides in),
    // and stops clear of the view buttons that float over it on a phone.
    const box = visionRef.current;
    const scroller = box?.closest('.info-inner');
    if (reveal && box && scroller) scroller.scrollTop += box.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 68;
  }, [reveal]);

  const [adjusting, setAdjusting] = useState(false);
  const dragged = useRef(false);
  const adjustPanel = (dx: number, dy: number, dw = 0) => {
    const el = panelRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const width = dw ? clampPanelWidth(rect.width + dw, window.innerWidth) : rect.width;
    if (dw) setPanelWidth(width);
    el.style.right = el.style.bottom = 'auto';
    el.style.height = `${rect.height}px`;
    el.style.left = `${panelOffset(rect.left + dx, width, window.innerWidth)}px`;
    el.style.top = `${panelOffset(rect.top + dy, rect.height, window.innerHeight)}px`;
  };

  // Drag the panel anywhere by its top pill. The panel normally slides in via
  // a CSS transform, so moving works by switching to explicit left/top — and
  // everything resets when the panel closes, so the slide-in stays intact.
  const startPanelMove = (e: React.PointerEvent) => {
    const el = panelRef.current;
    if (!el) return;
    e.preventDefault();
    const rect = el.getBoundingClientRect();
    el.style.top = `${rect.top}px`;
    el.style.left = `${rect.left}px`;
    el.style.right = 'auto';
    el.style.bottom = 'auto';
    el.style.height = `${rect.height}px`;
    dragged.current = false;
    const sx = e.clientX;
    const sy = e.clientY;
    const move = (ev: PointerEvent) => {
      if (Math.hypot(ev.clientX - sx, ev.clientY - sy) > 4) dragged.current = true;
      el.style.left = `${rect.left + ev.clientX - sx}px`;
      el.style.top = `${Math.max(0, rect.top + ev.clientY - sy)}px`;
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };
  useEffect(() => {
    if (!content && panelRef.current) {
      setAdjusting(false);
      const s = panelRef.current.style;
      s.top = s.left = s.right = s.bottom = s.height = '';
    }
  }, [content]);
  // Click the flag banner → fetch that flag's own story from Wikipedia.
  const [flagStory, setFlagStory] = useState<{
    status: 'closed' | 'loading' | 'done' | 'none';
    extract?: string;
    thumb?: string;
  }>({ status: 'closed' });
  useEffect(() => {
    setFlagStory({ status: 'closed' });
  }, [content?.title, content?.flag?.name]);

  const openFlagStory = (name: string) => {
    if (flagStory.status !== 'closed') {
      setFlagStory({ status: 'closed' }); // second click folds it away
      return;
    }
    setFlagStory({ status: 'loading' });
    // Try the modern country's flag article; strip common historical prefixes.
    const base = name.replace(/^(kingdom|empire|republic|duchy|grand duchy|principality) of /i, '');
    fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent('Flag_of_' + base.replace(/ /g, '_'))}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((j) => setFlagStory({ status: 'done', extract: j.extract, thumb: j.thumbnail?.source }))
      .catch(() => setFlagStory({ status: 'none' }));
  };

  // Fetch the real Wikipedia summary + lead picture on open. Panels that only
  // carry a Wikipedia LINK (no wikiTitle) get the picture alone — their own
  // text is never replaced. Fetches are cached per article (lib/wikiImage.ts).
  const imageTitle = content ? wikiImageTitleFor(content) : null;
  const imageOnly = !!imageTitle && !content?.wikiTitle;
  useEffect(() => {
    if (!imageTitle) {
      setWiki({ status: 'idle' });
      return;
    }
    let cancelled = false;
    setWiki({ status: 'loading' });
    fetchWikiSummary(imageTitle)
      .then((s) => {
        if (!cancelled) setWiki({ status: 'done', extract: imageOnly ? undefined : s.extract, thumb: s.thumb });
      })
      .catch(() => {
        if (!cancelled) setWiki({ status: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [imageTitle, imageOnly]);

  return (
    <aside
      ref={panelRef}
      className={`info-panel ${content || trail ? 'open' : ''}`}
      aria-hidden={!content && !trail}
      aria-label={trail ? 'Life Trails' : content?.title}
      style={panelWidth !== null ? { width: `${panelWidth}px` } : undefined}
    >
      {trail && <div className="info-inner trail-panel">
        <button className="info-close" onClick={onClose} aria-label="Close Life Trails">×</button>
        <h2 className="info-title">Life Trails</h2>
        {trail}
      </div>}
      {content && (
        <div className="info-inner">
          {/* Top pill — drag it to move the whole panel anywhere. */}
          <button className="panel-move" title="Drag to move or click for panel controls"
            aria-label="Move or resize panel" aria-expanded={adjusting}
            onPointerDown={startPanelMove}
            onClick={e => {
              if (!e.detail || !dragged.current) setAdjusting(open => !open);
            }} />
          {adjusting && <div role="group" aria-label="Panel position and size" className="panel-actions">
            <button className="btn" onClick={() => adjustPanel(-24, 0)}>Left</button>
            <button className="btn" onClick={() => adjustPanel(24, 0)}>Right</button>
            <button className="btn" onClick={() => adjustPanel(0, -24)}>Up</button>
            <button className="btn" onClick={() => adjustPanel(0, 24)}>Down</button>
            <button className="btn" onClick={() => adjustPanel(0, 0, -24)}>Narrower</button>
            <button className="btn" onClick={() => adjustPanel(0, 0, 24)}>Wider</button>
          </div>}
          {/* Visible grab bar — drag the panel's left edge to resize it. */}
          <div
            className="panel-grip"
            title="Drag to resize"
            onPointerDown={(e) => {
              e.preventDefault();
              const startX = e.clientX;
              const startW = panelWidth ?? panelRef.current?.offsetWidth ?? 380;
              const move = (ev: PointerEvent) => {
                setPanelWidth(clampPanelWidth(startW + startX - ev.clientX, window.innerWidth));
              };
              const up = () => {
                window.removeEventListener('pointermove', move);
                window.removeEventListener('pointerup', up);
              };
              window.addEventListener('pointermove', move);
              window.addEventListener('pointerup', up);
            }}
          />
          <button className="info-close" onClick={onClose} aria-label="Close panel">
            ×
          </button>

          <span className="info-kicker">{content.kicker}</span>
          <h2 className="info-title">{content.title}</h2>
          {content.date && <div className="info-date">{content.date}</div>}
          {/* How sure this is, and where to check it (lib/evidence.ts). */}
          {/* Keyed to the record, so its "Why?" starts closed on each new one. */}
          {content.evidence && <EvidenceLabel key={`${content.title}|${content.date ?? ''}`} evidence={content.evidence} />}
          {content.event && <ConstructionStory eventId={content.event.id} year={year} onSeek={onSeekYear} />}

          {content.flag &&
            (() => {
              const flagUrl = flagUrlFor(content.flag.name, content.flag.year);
              if (!flagUrl) return null;
              return (
                <>
                  <img
                    className="info-flag"
                    src={flagUrl}
                    alt={`Flag of ${content.flag.name}`}
                    title="Click for this flag's story"
                    role="button"
                    tabIndex={0}
                    onClick={() => openFlagStory(content.flag!.name)}
                    onKeyDown={onEnterOrSpace(() => openFlagStory(content.flag!.name))}
                  />
                  <em className="flag-then">
                    flying in {Math.abs(content.flag.year)} {content.flag.year < 0 ? 'BCE' : 'CE'}
                  </em>
                  {flagStory.status === 'loading' && <p className="flag-story dim">Fetching this flag's story…</p>}
                  {flagStory.status === 'done' && (
                    <div className="flag-story">
                      {/* The banner above shows the flag OF THAT YEAR; this is
                          the country's flag today — captioned so the pair
                          reads as history, not a glitch. */}
                      {flagStory.thumb && (
                        <span className="flag-today">
                          <img src={flagStory.thumb} alt="" />
                          <em>the flag today</em>
                        </span>
                      )}
                      <p>{flagStory.extract}</p>
                    </div>
                  )}
                  {flagStory.status === 'none' && (
                    <p className="flag-story dim">
                      No flag article survives for {content.flag.name} — this banner is our own colours
                      for telling nations apart.
                    </p>
                  )}
                </>
              );
            })()}

          <div className="info-actions">
            {content.battleId && (
              <button className="btn primary" onClick={() => onZoomToBattle(content.battleId!)}>
                ⚔ Zoom to battle
              </button>
            )}
            {content.monument3d && (
              <button
                className="btn primary"
                onClick={() => onViewMonument(content.monument3d!)}
              >
                🌍 Visit on the globe
              </button>
            )}
            {content.monument3d && /giza/i.test(content.monument3d.title) && content.monument3d.model !== 'sphinx' && (
              <p className="model-credit" style={{ fontSize: '0.75em', opacity: 0.8, margin: '4px 0' }}>
                3D pyramids: a reconstruction from the best evidence — published sizes (Lehner 1997,
                Verner 2007), OpenStreetMap footprints and reign dates. The white casing, the courses
                rising and the stripped ruins follow that evidence; how the stone was raised is
                debated, so no ramps are shown.
              </p>
            )}
            {content.monument3d?.model === 'rings' && atlantis && (
              <div ref={visionRef} className={`atlantis-vision${atlantis.on ? ' on' : ''}`}>
                <button
                  className="btn atlantis-toggle"
                  onClick={() => atlantis.onToggle(content.monument3d!)}
                >
                  {atlantis.on ? '✕ Back to the real Richat' : "🏛 Plato's Atlantis, imagined"}
                </button>
                {atlantis.on && deluge && <AtlantisDelugeControls deluge={deluge} />}
                <p className="atlantis-label">
                  <strong>A representation, not evidence.</strong> Imagined with AI logic and the best evidence we have,
                  following Plato's own description (<em>Timaeus</em> 24e–25d, <em>Critias</em> 113c–117e): rings of land
                  and water, red, white and black stone, metal-clad walls, bridges, harbours, Poseidon's temple and a
                  canal to the sea. Geologists agree the Richat is a natural eroded dome, and no trace of a
                  city has ever been found here.
                  {atlantis.on && (
                    <>
                      {' '}<strong>The size is not Plato's.</strong> His ringed city was about 5 km across. Here the rings
                      are scaled up to 16 km to fit the Richat's own inner ridges: the land rings stand on the real rock
                      and the water rings lie in the low ground between. Heights, buildings, trees and ships are drawn
                      larger than life so that they can be seen.{' '}
                      A ship channel runs through every ring to the citadel harbour, with a water gate at each one, so
                      that ships can sail between all the circles. Plato has roofed passages for a single ship.{' '}
                      The northern rivers and the braided falls between them follow real valleys and gullies that are
                      dry today, and the waterfalls stand where those drop off the plateau rim. The outflow, as wide as the Nile, leaves south-west through a
                      real groove in the outer ridge, runs down the east side of the raised plateau, wraps round its
                      southern tip and turns west.{' '}
                      <strong>The water in them is our own invention, not in Plato and not evidence.</strong>{' '}
                      The sea is raised +200 m with the real elevation data, which brings the Atlantic from about 530 km
                      away to about 195 km. Further west the outflow has to cross higher ground, so we imagine a gorge
                      there.
                    </>
                  )}
                </p>
                <PlatoWords />
              </div>
            )}
            {westminsterNote(content.monument3d) && (
              <p className="model-credit westminster-note" style={{ fontSize: '0.75em', opacity: 0.85, margin: '4px 0' }}>
                {westminsterNote(content.monument3d)}
              </p>
            )}
            {buckinghamNote(content.monument3d) && (
              <p className="model-credit buckingham-note" style={{ fontSize: '0.75em', opacity: 0.85, margin: '4px 0' }}>
                {buckinghamNote(content.monument3d)}
              </p>
            )}
            {stonehengeNote(content.monument3d) && (
              <p className="model-credit stonehenge-note" style={{ fontSize: '0.75em', opacity: 0.85, margin: '4px 0' }}>
                {stonehengeNote(content.monument3d)}
              </p>
            )}
            {landmarkNote(content.monument3d) && (
              <p className="model-credit landmark-note" style={{ fontSize: '0.75em', opacity: 0.85, margin: '4px 0' }}>
                {landmarkNote(content.monument3d)}
              </p>
            )}
            {archetypeNote(content.monument3d) && (
              // What the model shows and whether it is a generic stand-in
              // (WCAG 1.1.1). Full-strength text, no opacity: AA contrast.
              <p className="model-credit archetype-note" style={{ fontSize: '0.75em', margin: '4px 0' }}>
                {archetypeNote(content.monument3d)}
              </p>
            )}
            {(() => {
              // Peveril Castle, Haddon Hall, the White House, Hadrian's Wall, the world icons and the
              // Opera House: what the model is, and its data credits as links. Full-strength text (no
              // opacity), so it keeps AA contrast in every skin.
              const pv = peverilNote(content.monument3d) ?? haddonNote(content.monument3d) ?? whiteHouseNote(content.monument3d) ?? hadriansWallNote(content.monument3d) ?? iconNote(content.monument3d) ?? operaHouseNote(content.monument3d);
              return pv && (
                <p className="model-credit peveril-note" style={{ fontSize: '0.75em', margin: '4px 0' }}>
                  {pv.text}{' '}Data:{' '}
                  {pv.credits.map((c, i) => (
                    <span key={c.href}>
                      {i > 0 && ' \u00b7 '}
                      <a className="credit-link" href={c.href} target="_blank" rel="noopener noreferrer">{c.text}</a>
                    </span>
                  ))}
                  .
                </p>
              );
            })()}
            {gizaCapNote(content.monument3d) && (
              <p className="model-credit giza-cap-note" style={{ fontSize: '0.75em', opacity: 0.85, margin: '4px 0' }}>
                ✨ {gizaCapNote(content.monument3d)}
              </p>
            )}
            {content.monument3d?.model === 'sphinx' && (
              <p className="model-credit" style={{ fontSize: '0.75em', opacity: 0.8, margin: '4px 0' }}>
                3D model:{' '}
                <a href="https://sketchfab.com/3d-models/f169dbe7974648babe327179091e0ee3" target="_blank" rel="noreferrer">
                  'The Great Sphinx of Giza - Egypt'
                </a>{' '}
                by Chenzoss, CC BY 4.0
              </p>
            )}
            {/* Real scans standing on the globe (24 Oct 2026) — keyed by site, since
                the 3D viewer keeps the archetype for these two. */}
            {content.monument3d && /g[öo]bekli/i.test(content.monument3d.title) && (
              <p className="model-credit" style={{ fontSize: '0.75em', opacity: 0.8, margin: '4px 0' }}>
                Globe 3D scan:{' '}
                <a href="https://sketchfab.com/3d-models/gobekli-tepe-5a4d25c355ff48d59ab76c36812b9cf3" target="_blank" rel="noreferrer">'Gobekli Tepe'</a>
                {' '}by rmark, CC BY 4.0 (simplified, re-textured)
              </p>
            )}
            {content.monument3d && /puma\s?punku/i.test(content.monument3d.title) && (
              <p className="model-credit" style={{ fontSize: '0.75em', opacity: 0.8, margin: '4px 0' }}>
                Globe 3D scan:{' '}
                <a href="https://sketchfab.com/3d-models/pumapunku-bolivia-855ef2eb94f94587aa4177502ae2949f" target="_blank" rel="noreferrer">'pumaPunku Bolivia'</a>
                {' '}by NeoTec, CC BY 4.0 (simplified)
              </p>
            )}
            {content.monument3d && /karahan/i.test(content.monument3d.title) && (
              <p className="model-credit" style={{ fontSize: '0.75em', opacity: 0.8, margin: '4px 0' }}>
                Globe 3D scan:{' '}
                <a href="https://sketchfab.com/3d-models/karahan-tepe-116f3fe9b4834f3c928ab3d258b0ca61" target="_blank" rel="noreferrer">'Karahan Tepe'</a>
                {' '}by 333DDD-oficial, CC BY 4.0 (simplified)
              </p>
            )}
            {content.monument3d && /hummingbird/i.test(content.monument3d.title) && (
              <p className="model-credit" style={{ fontSize: '0.75em', opacity: 0.8, margin: '4px 0' }}>
                Globe 3D scan:{' '}
                <a href="https://sketchfab.com/3d-models/nazca-lines-bird-peru-c86e38a7d45a461ab0aca7cac10623dc" target="_blank" rel="noreferrer">'Nazca Lines BIRD | PERU'</a>
                {' '}by juanbrualla, CC BY 4.0 (cropped, re-textured, simplified)
              </p>
            )}
            {content.monument3d && /menkaure/i.test(content.monument3d.title) && (
              <p className="model-credit" style={{ fontSize: '0.75em', opacity: 0.8, margin: '4px 0' }}>
                Globe 3D scan (the pyramid as it stands today, shown from 1356 CE):{' '}
                <a href="https://sketchfab.com/3d-models/pyramid-of-menkaure-giza-pyramid-complex-egypt-b03835b1723c4395a50d0a8c54861c6b" target="_blank" rel="noreferrer">'Pyramid of Menkaure'</a>
                {' '}by PolarNick239, CC BY 4.0 (cropped, simplified)
              </p>
            )}
            {content.fly && (
              <button className="btn" onClick={() => onFly(content)}>
                ✈ Fly here
              </button>
            )}
          </div>

          {/* THE PLAN, beside the real ground. Lives here by default; the
              pop-out floats it over the globe as a movable window. */}
          {battleMap && (
            <div className="info-battlemap">
              <div className="info-battlemap-head">
                <span>🗺 Battle map</span>
                {onPopOutMap && (
                  <button
                    className="info-battlemap-pop"
                    onClick={onPopOutMap}
                    aria-label="Pop the map out into its own window"
                    title="Pop out into a movable window"
                  >
                    ⧉
                  </button>
                )}
              </div>
              {battleMap}
            </div>
          )}

          {wiki.thumb && imageTitle && wiki.thumb !== brokenThumb && (
            <figure className="info-wiki-figure">
              <img
                className={`info-thumb${imageOnly || content.kicker === 'Prehistoric life' ? ' info-thumb--contain' : ''}`}
                src={wiki.thumb}
                alt={pictureAlt(content.title)}
                loading="lazy"
                decoding="async"
                onError={() => setBrokenThumb(wiki.thumb ?? null)}
              />
              <figcaption className="info-credit">
                Image:{' '}
                <a
                  href={wikiPageUrl(imageTitle)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Image source: Wikipedia article ${imageTitle} (opens in a new tab)`}
                >
                  Wikipedia
                </a>
              </figcaption>
            </figure>
          )}
          {content.realImage && <RealImagePanel image={content.realImage} />}

          {content.commanders && content.commanders.length > 0 && (
            <CommanderFaces commanders={content.commanders} sideNames={content.sideNames} size="lg" />
          )}

          {content.summaryChecked && content.summary ? (
            <p className="info-summary">{content.summary}</p>
          ) : wiki.status === 'done' && wiki.extract ? (
            <p className="info-summary">{wiki.extract}</p>
          ) : (
            content.summary && <p className="info-summary">{content.summary}</p>
          )}
          {content.sourceUrl && (
            <p className="info-source">
              Source:{' '}
              <a href={content.sourceUrl} target="_blank" rel="noopener noreferrer">
                {sourceLabel(content.sourceUrl)}
              </a>
            </p>
          )}
          {content.credit && (
            <p className="info-source info-credit-line" style={{ fontSize: '0.75em', opacity: 0.8 }}>
              Place data:{' '}
              <a href={content.credit.url} target="_blank" rel="noopener noreferrer">
                {content.credit.label}
              </a>{' '}
              · {content.credit.licence}
            </p>
          )}
          {content.wikiTitle && !content.summaryChecked && wiki.status === 'loading' && (
            <p className="info-loading">Loading the full summary…</p>
          )}
          {content.wikiTitle && !content.summaryChecked && wiki.status === 'error' && (
            <p className="info-note">Couldn't reach Wikipedia just now — the link below has the full article.</p>
          )}

          {content.related && content.related.length > 0 && (
            <ul className="related-list">
              {content.related.map((r, i) => (
                <li key={i}>
                  <button className="related-item" onClick={r.onClick}>
                    <span className="related-label">{r.label}</span>
                    {r.sublabel && <span className="related-sub">{r.sublabel}</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}

          {content.records && content.records.length > 0 && (
            <MergedRecords
              records={content.records}
              onZoom={(r) => onFly({ ...content, fly: { lon: r.lon, lat: r.lat, altitude: 2_500 } })}
            />
          )}

          {content.sections?.map((section) => (
            <div key={section.heading}>
              <h3 className="info-h3">{section.heading}</h3>
              {section.body && <p className="info-summary">{section.body}</p>}
              {section.bullets && (
                <ul className="facts">
                  {section.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}

          {content.links && content.links.length > 0 && (
            <>
              <h3 className="info-h3">Learn more</h3>
              <LinkList links={content.links} />
            </>
          )}

          {content.alternative && (
            <div className="alt-block">
              <div className="alt-flag">⚠ Contested / alternative hypothesis</div>
              <h3 className="info-h3">{content.alternative.proponent}</h3>
              <p className="info-summary">{content.alternative.claim}</p>
              <p className="alt-note">
                <b>Reality check:</b> {content.alternative.note}
              </p>
              <LinkList links={content.alternative.links} />
            </div>
          )}

          {/* The maker's reins over the globe: review any monument or battle
              right here — appears only when the Captain's key is present.
              LAST in the panel: it's a workbench control, not something a
              reader wants between the battle and its history. */}
          {(content.monument3d || content.battleId) && (
            <MakerRow
              // Key per site so the reins RESET when you move to another
              // monument — their state must not follow the old model.
              key={content.battleId ? `battle:${content.battleId}` : `${content.monument3d!.model}@${content.monument3d!.lat},${content.monument3d!.lon}`}
              reviewKey={content.battleId ? `battle:${content.battleId}` : content.monument3d!.model}
              place={
                content.monument3d
                  ? { model: content.monument3d.model, lat: content.monument3d.lat, lon: content.monument3d.lon }
                  : undefined
              }
            />
          )}
        </div>
      )}
    </aside>
  );
}
