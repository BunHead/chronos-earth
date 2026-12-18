import { useEffect, useRef, useState } from 'react';
import { stages, stageAt } from '../lib/deepTime';
import { reducedMotion } from '../lib/motion';
import './DeepTime.css';

export function useIntro(enabled: () => boolean) {
  const [stage, setStage] = useState(0);
  const [paused, setPaused] = useState(reducedMotion);
  // Each request owns a stable stage callback. A fresh callback restarts the
  // formation effect even when replaying the original start time.
  const request = (start: number) => ({ start, onStage: (index: number) => setStage(index) });
  const [intro, setIntro] = useState(() => enabled() ? request(0) : null);
  function seek(start: number, pause = reducedMotion()) {
    setStage(stageAt(start));
    setPaused(pause);
    setIntro(request(start));
  }
  return { intro, setIntro, stage, paused, setPaused, seek };
}

function StageList({ current, select }: { current?: number; select: (start: number) => void }) {
  const rail = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const list = rail.current;
    // Keep the active step visible without scrolling away from keyboard focus.
    if (!list || current === undefined || list.contains(document.activeElement)) return;
    const step = list.querySelector<HTMLButtonElement>('[aria-current]');
    if (step) list.scrollLeft = step.offsetLeft - (list.clientWidth - step.offsetWidth) / 2;
  }, [current]);
  return <div ref={rail} className="deep-stages" role="group" aria-label="Deep time stages" onKeyDown={event => {
    const buttons = Array.from(event.currentTarget.querySelectorAll('button'));
    const index = buttons.indexOf(event.target as HTMLButtonElement);
    const next = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: buttons.length - 1 };
    if (!Object.prototype.hasOwnProperty.call(next, event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    buttons[(next[event.key as keyof typeof next] + buttons.length) % buttons.length]?.focus();
  }}>
    {stages.map(([start, age, name], index) =>
      <button type="button" key={name} aria-current={index === current ? 'step' : undefined}
        onClick={() => select(start)}>
        {current === undefined && <span className="deep-art" aria-hidden="true"
          style={{ backgroundPosition: `${index % 4 * 100 / 3}% ${index < 4 ? 0 : 100}%` }} />}
        <b>{age}</b>{name}
      </button>)}
  </div>;
}

export function IntroControls({ stage, paused, seek, toggle, orbit, skip, text }: {
  stage: number; paused: boolean; seek: (start: number, pause: boolean) => void;
  toggle: () => void; orbit: (degrees: number) => void; skip: () => void; text: () => void;
}) {
  const [start, age, name] = stages[stage];
  return <section className="formation-controls" aria-label="Earth formation" data-playing={!paused}>
    <span role="status">{stage + 1} / {stages.length} · {age} · {name}</span>
    <StageList current={stage} select={time => seek(time, true)} />
    <button type="button" aria-label="Orbit left" onClick={() => orbit(15)}>↶</button>
    <button type="button" onClick={toggle}>{paused ? 'Play' : 'Pause'}</button>
    <button type="button" aria-label="Orbit right" onClick={() => orbit(-15)}>↷</button>
    <button type="button" onClick={() => seek(start, false)}>Restart stage</button>
    <button type="button" onClick={skip}>Skip</button>
    <button type="button" onClick={text}>Text view</button>
  </section>;
}

export default function DeepTime({ play }: { play: (seconds: number) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return <>
    <button type="button" className="deep-toggle" aria-haspopup="dialog" aria-controls="deep-time"
      aria-label="Deep time, 4.6 billion years ago to the Cambrian" onClick={() => dialog.current?.showModal()}>
      ‹ Deep time
    </button>
    <dialog id="deep-time" ref={dialog} aria-label="Deep time">
      <strong>Explore Earth before the Cambrian</strong>
      <p>Choose a stage to begin. Ga means billion years ago.</p>
      <StageList select={start => { dialog.current?.close(); play(start); }} />
      <button type="button" onClick={() => dialog.current?.close()}>Close</button>
    </dialog>
  </>;
}
