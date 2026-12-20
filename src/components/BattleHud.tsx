import { AmbienceControls } from '../lib/hastings/AmbienceControls';
import { isLite } from '../lib/liteMode';
/**
 * BattleHud — the story strip for a battle fought on the globe.
 *
 * Floats over the real battlefield while globeBattles.ts marches the
 * armies: phase name, narration, side colours, ‹ › to step the phases,
 * ▶ to let the battle play itself. Draggable by its header.
 *
 * For a directed battle (an on-map reconstruction, see battleDirector.ts) it
 * is the Battle Director: camera presets, a battle clock to scrub the stages
 * forwards and backwards, the armies' legend, a landmark list and the
 * terrain credits.
 */
import { SceneCameraControls } from './SceneCameraControls';
import { useEffect, useRef, useState } from 'react';
import type { BattleView } from '../lib/types';
import type { DirectedBattle, DirectedScene } from '../lib/battleDirector';
import { focusField } from '../lib/globeBattles';
import { startDrag } from '../lib/windowDrag';
import './sceneMap.css';

interface BattleHudProps {
  view: BattleView;
  phase: number;
  onPhase: (idx: number) => void;
  onClose: () => void;
  /** The schematic map floating alongside the real ground. */
  mapOpen: boolean;
  onToggleMap: () => void;
  /** Present for a directed (on-map) battle. */
  director?: { def: DirectedBattle; scene: DirectedScene; still: boolean; skyOpen: boolean; toggleSky: () => void };
}

const PLAY_MS = 6500; // reading time per phase when the battle plays itself

export default function BattleHud({ view, phase, onPhase, onClose, mapOpen, onToggleMap, director }: BattleHudProps) {
  const [playing, setPlaying] = useState(false);
  const last = view.phases.length - 1;
  const advance = useRef(onPhase);
  advance.current = onPhase;
  const still = director?.still;

  useEffect(() => {
    if (!playing || still) return;
    if (phase >= last) {
      setPlaying(false);
      return;
    }
    const t = window.setTimeout(() => advance.current(phase + 1), PLAY_MS);
    return () => window.clearTimeout(t);
  }, [playing, phase, last, still]);

  const p = view.phases[phase];
  const key = director?.def.key;
  const stages = director?.scene.stages;
  const stage = stages?.[phase];
  return (
    <div
      className={director ? `battle-hud scene-map-hud ${key}-map-hud` : 'battle-hud'}
      role="group"
      aria-label={`${view.title} on the globe`}
    >
      <div className="bh-header" onPointerDown={(e) => startDrag(e, '.battle-hud')} title="Drag to move">
        <span className="bh-title" id={director ? `${key}-map-title` : undefined} tabIndex={director ? -1 : undefined}>⚔ {view.title}</span>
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
      {director?.def.legend ? (
        <ul className="bh-sides bh-legend" aria-label="Armies">
          {director.def.legend.map((army) => (
            <li key={army.name}><i style={{ background: army.color }} aria-hidden="true" /> {army.name}</li>
          ))}
        </ul>
      ) : (
        <div className="bh-sides">
          <span><i style={{ background: view.sides.a.color }} /> {view.sides.a.name}</span>
          <span><i style={{ background: view.sides.b.color }} /> {view.sides.b.name}</span>
        </div>
      )}
      {director?.def.key === 'hastings' && <button type="button" aria-expanded={director.skyOpen} onClick={() => {
        setPlaying(false);
        director.toggleSky();
      }}>Sky &amp; Weather</button>}
      {director?.def.key === 'hastings' && <AmbienceControls phase={phase} still={Boolean(director.still) || isLite()} />}
      {director && <SceneCameraControls cameras={director.scene.cameras} note={director.def.cameraNote} />}
      <div className="bh-phase">
        <button onClick={() => onPhase(Math.max(0, phase - 1))} disabled={phase === 0} aria-label="Previous phase">‹</button>
        <button
          className="bh-play"
          disabled={still}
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
      {stages && stage && (
        <div className="bh-clock">
          <label htmlFor={`${key}-clock`}>Battle clock</label>
          <input
            id={`${key}-clock`}
            type="range"
            min={0}
            max={last}
            step={1}
            value={phase}
            aria-valuetext={`${stage.time}, stage ${phase + 1} of ${stages.length}: ${stage.name}`}
            onChange={(e) => {
              setPlaying(false);
              onPhase(Number(e.currentTarget.value));
            }}
          />
          <ol className="bh-clock-ticks" aria-hidden="true">
            {stages.map((entry, i) => <li key={entry.time + i} className={i === phase ? 'is-current' : undefined}>{entry.time}</li>)}
          </ol>
          <p className="bh-clock-note">{stage.time} local mean time · {stage.timeLabel}</p>
        </div>
      )}
      {p?.narration && <p className="bh-narration" aria-live={director ? 'polite' : undefined}>{p.narration}</p>}
      {director && <div className="bh-extras">
        {still && <p>Still mode. Use Previous and Next, or the battle clock, to change stage.</p>}
        {director.def.credits.map((credit) => credit.href
          ? <a key={credit.text} href={credit.href}>{credit.text}</a>
          : <span key={credit.text}>{credit.text}</span>)}
      </div>}
      {director?.def.landmarks && (
        <details className="bh-landmarks">
          <summary>Landmarks ({director.def.landmarks.length})</summary>
          <ul>
            {director.def.landmarks.map((landmark) => (
              <li key={landmark.name}>
                <strong>{landmark.name}</strong> <span className="bh-evidence">({landmark.evidence})</span>{' '}
                {landmark.role}{' '}
                <a href={landmark.sourceUrl}>Source<span className="sr-only"> for {landmark.name}</span></a>
                {landmark.view && (
                  <button type="button" onClick={() => focusField(landmark.view!)}>
                    Look at<span className="sr-only"> {landmark.name}</span>
                  </button>
                )}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
