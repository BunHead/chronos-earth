/**
 * The deluge's controls in the Atlantis panel: play, pause and replay the six
 * stages, or go to any one of them. Beside them, always, the line that says
 * this is no evidence.
 */
import { DELUGE_STAGES } from '../lib/atlantisDeluge';
import type { AtlantisDeluge } from './useAtlantisDeluge';
import './atlantisDeluge.css';

export default function AtlantisDelugeControls({ deluge }: { deluge: AtlantisDeluge }) {
  const { stage, mode, weatherStill } = deluge;
  const now = DELUGE_STAGES[stage];
  const playing = mode === 'playing';
  const last = DELUGE_STAGES.length - 1;
  return (
    <section className="deluge" aria-labelledby="deluge-title">
      <h4 id="deluge-title">The destruction, in six stages</h4>
      <button type="button" className="btn deluge-play" onClick={deluge.playPause}>
        <span aria-hidden="true">{playing ? '❚❚ ' : mode === 'ended' ? '↻ ' : '▶ '}</span>
        {playing ? 'Pause the destruction' : mode === 'ended' ? 'Replay the destruction' : mode === 'paused' ? 'Continue the destruction' : 'Play the destruction'}
      </button>
      <ol className="deluge-stages" aria-label="Stages">
        {DELUGE_STAGES.map((s, i) => (
          <li key={s.title}>
            <button type="button" className="btn" aria-current={i === stage ? 'step' : undefined}
              aria-label={`Stage ${i + 1}: ${s.title}, ${s.yearLabel}`} title={`${s.yearLabel}: ${s.title}`}
              onClick={() => deluge.goTo(i)}>{i + 1}</button>
          </li>
        ))}
      </ol>
      <div className="deluge-now" role="status">
        <p><strong>{stage + 1} of {last + 1} · {now.yearLabel} · {now.title}</strong></p>
        <p>{now.text}</p>
        <p>Sky: {now.skyLabel}.</p>
      </div>
      <p className="deluge-note">
        The timeline moves it too: drag from 9600 to 9598 BCE. Zoom the timeline in (+) to the 100-year view for fine
        control.
      </p>
      {/* Always there, so nothing below it moves and focus is never lost. */}
      <button type="button" className="btn deluge-still" aria-pressed={weatherStill} onClick={deluge.toggleWeather}>
        Hold rain and lightning still
      </button>
      <p className="deluge-note">
        <strong>A representation, not evidence.</strong> Plato writes of earthquakes and floods, “a single day and night
        of misfortune” and a shoal of mud (<em>Timaeus</em> 25c–d). The northern lake, its breach and the path of the
        water are our own invention. Nothing like them has been found here.
      </p>
    </section>
  );
}
