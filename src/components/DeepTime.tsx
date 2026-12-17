import { useState } from 'react';
import { stages } from '../lib/deepTime';

export default function DeepTime({ play }: { play: (seconds: number) => void }) {
  const [expanded, toggle] = useState(false);
  return <>
    <button type="button" className="deep-toggle" aria-expanded={expanded} aria-controls="deep-time"
      aria-label="Deep time, 4.6 billion years ago to the Cambrian" onClick={() => toggle(!expanded)}>
      {expanded ? '›' : '‹'}
    </button>
    <section id="deep-time" hidden={!expanded} aria-label="Deep time">
      <strong>4.6 Ga – 538.8 Ma · Explore Earth before the Cambrian</strong>
      <div>{stages.map(([start, age, name], index) =>
        <button type="button" key={name} onClick={() => play(start)}>
          {expanded && <span className="deep-art" aria-hidden="true"
            style={{ backgroundPosition: `${index % 4 * 100 / 3}% ${index < 4 ? 0 : 100}%` }} />}
          <b>{age}</b>{name}
        </button>)}</div>
    </section>
  </>;
}
