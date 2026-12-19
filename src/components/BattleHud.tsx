/**
 * BattleHud — the story strip for a battle fought on the globe.
 *
 * Floats over the real battlefield while globeBattles.ts marches the
 * armies: phase name, narration, side colours, ‹ › to step the phases,
 * ▶ to let the battle play itself. Draggable by its header.
 */
import { CameraControls } from '../lib/hastings/CameraControls';
import { useEffect, useRef, useState } from 'react';
import type { BattleView } from '../lib/types';
import { startDrag } from '../lib/windowDrag';

interface BattleHudProps {
  view: BattleView;
  phase: number;
  onPhase: (idx: number) => void;
  onClose: () => void;
  /** The schematic map floating alongside the real ground. */
  mapOpen: boolean;
  onToggleMap: () => void;
  hastings?: { still: boolean; skyOpen: boolean; toggleSky: () => void };
}

const PLAY_MS = 6500; // reading time per phase when the battle plays itself

export default function BattleHud({ view, phase, onPhase, onClose, mapOpen, onToggleMap, hastings }: BattleHudProps) {
  const [playing, setPlaying] = useState(false);
  const last = view.phases.length - 1;
  const advance = useRef(onPhase);
  advance.current = onPhase;

  useEffect(() => {
    if (!playing || hastings?.still) return;
    if (phase >= last) {
      setPlaying(false);
      return;
    }
    const t = window.setTimeout(() => advance.current(phase + 1), PLAY_MS);
    return () => window.clearTimeout(t);
  }, [playing, phase, last, hastings?.still]);

  const p = view.phases[phase];
  return (
    <div className={hastings ? "battle-hud hastings-map-hud" : "battle-hud"} role="group" aria-label={`${view.title} on the globe`}>
      <div className="bh-header" onPointerDown={(e) => startDrag(e, '.battle-hud')} title="Drag to move">
        <span className="bh-title" id={hastings ? "hastings-map-title" : undefined} tabIndex={hastings ? -1 : undefined}>⚔ {view.title}</span>
        <button
          className={`bh-map${mapOpen ? ' is-on' : ''}`}
          onClick={onToggleMap}
          aria-pressed={mapOpen}
          aria-label={mapOpen ? 'Hide the battle map' : 'Show the battle map'}
          title="Battle map"
        >
          🗺
        </button>
        <button className="bh-close" onClick={onClose} aria-label="Leave the battlefield">×</button>
      </div>
      {view.subtitle && <div className="bh-sub">{view.subtitle}</div>}
      <div className="bh-sides">
        <span><i style={{ background: view.sides.a.color }} /> {view.sides.a.name}</span>
        <span><i style={{ background: view.sides.b.color }} /> {view.sides.b.name}</span>
      </div>
      {hastings && <>
        <button type="button" aria-expanded={hastings.skyOpen} onClick={() => {
          setPlaying(false);
          hastings.toggleSky();
        }}>Sky &amp; Weather</button>
        <CameraControls />
      </>}
      <div className="bh-phase">
        <button onClick={() => onPhase(Math.max(0, phase - 1))} disabled={phase === 0} aria-label="Previous phase">‹</button>
        <button
          className="bh-play"
          disabled={hastings?.still}
          onClick={() => setPlaying((v) => !v)}
          aria-label={playing ? 'Pause the battle' : 'Play the battle through'}
        >
          {playing ? '⏸' : '▶'}
        </button>
        <span className="bh-phase-name">
          {phase + 1}/{view.phases.length} · {p?.name}
        </span>
        <button onClick={() => onPhase(Math.min(last, phase + 1))} disabled={phase === last} aria-label="Next phase">›</button>
      </div>
      {p?.narration && <p className="bh-narration" aria-live={hastings ? "polite" : undefined}>{p.narration}</p>}
      {hastings && <div className="bh-extras">
        {hastings.still && <p>Still mode. Use Previous and Next to change stage.</p>}
        <a href="https://github.com/oscarrobertson/Uk-Heightmap-Generator/blob/63bcce68ba59002d1fe1d07ec238a06d99d56284/data/570000-110000.asc">OS Terrain 50</a>
        <span>© Crown copyright and database right · <a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/">OGL v3.0</a></span>
      </div>}
    </div>
  );
}
