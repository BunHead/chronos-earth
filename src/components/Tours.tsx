import { useEffect, useState } from 'react';
import type { Tour } from '../lib/types';
import { speak, stopSpeech, speechAvailable } from '../lib/speech';

interface ToursProps {
  active: Tour | null;
  step: number;
  onStep: (step: number) => void;
  onExit: () => void;
}

/**
 * Tours
 * -----
 * While a tour is running, the story card with Prev/Next, a progress dot per
 * stop, and an optional read-aloud toggle. Tours start from the ⋯ menu.
 * Moving the timeline/camera per step is App's job; this is just the UI.
 */
export default function Tours({ active, step, onStep, onExit }: ToursProps) {
  const [narrate, setNarrate] = useState(false);

  const current = active?.steps[step];

  // Read each stop aloud when narration is on.
  useEffect(() => {
    if (active && current && narrate) speak(`${current.title}. ${current.text}`);
    return () => stopSpeech();
  }, [active, current, narrate]);

  // Tours are launched from the ⋮ menu now; this component is just the running
  // story card.
  if (!active || !current) return null;
  const last = step >= active.steps.length - 1;

  return (
    <div className="tour-card" role="region" aria-label={`Tour: ${active.title}`}>
      <div className="tour-head">
        <span className="tour-kicker">
          {active.emoji} {active.title} · stop {step + 1} of {active.steps.length}
        </span>
        <button className="info-close" onClick={onExit} aria-label="End tour">
          ×
        </button>
      </div>
      <h3>{current.title}</h3>
      <p>{current.text}</p>
      {current.source && (
        <p className="tour-source">
          Source:{' '}
          <a href={current.source.url} target="_blank" rel="noopener noreferrer">
            {current.source.label}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          {current.source.licence && <> · {current.source.licence}</>}
        </p>
      )}
      {last && active.sources && active.sources.length > 0 && (
        <div className="tour-sources">
          <h4>Sources for this journey</h4>
          <ul>
            {active.sources.map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer">
                  {s.label}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
                {s.licence && <> · {s.licence}</>}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="tour-controls">
        {speechAvailable() && (
          <button
            className={`btn ${narrate ? 'primary' : ''}`}
            title="Read each stop aloud"
            onClick={() => setNarrate((n) => !n)}
          >
            {narrate ? '🔊 Voice on' : '🔇 Voice off'}
          </button>
        )}
        <div className="tour-nav">
          <button className="btn" disabled={step === 0} onClick={() => onStep(step - 1)}>
            ⏮ Prev
          </button>
          <button className="btn primary" onClick={() => (last ? onExit() : onStep(step + 1))}>
            {last ? '✓ Finish' : 'Next ⏭'}
          </button>
        </div>
      </div>
      <div className="bv-dots">
        {active.steps.map((s, i) => (
          <button
            key={s.title}
            className={`bv-dot ${i === step ? 'active' : ''}`}
            title={s.title}
            aria-label={`Stop ${i + 1}: ${s.title}`}
            aria-current={i === step ? 'step' : undefined}
            onClick={() => onStep(i)}
          />
        ))}
      </div>
    </div>
  );
}
