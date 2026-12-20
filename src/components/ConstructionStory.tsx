import type { ReactNode } from 'react';
import PhaseBar from './PhaseBar';
import HooverDam from './HooverDam';
import './construction.css';

interface Phase {
  start: number;
  label: string;
  caption: string;
  alt: string;
  scene: ReactNode;
}

// Register phases in chronological order. Each persists until the next start.
export const stories: Partial<Record<string, Phase[]>> = {
  'cur-hoover-dam': [
    {
      start: 1931, label: 'Tunnels', scene: <HooverDam stage="tunnels" />,
      caption: 'Crews cut four diversion tunnels through the walls of Black Canyon to reroute the Colorado River.',
      alt: 'Dark tunnel portals flank the river at the foot of steep canyon walls.',
    },
    {
      start: 1932, label: 'Cofferdams', scene: <HooverDam stage="cofferdams" />,
      caption: 'With the river diverted, crews built temporary barriers upstream and downstream to dry out the work site.',
      alt: 'Two rock embankments enclose a bare stretch of riverbed.',
    },
    {
      start: 1933, label: 'Concrete', scene: <HooverDam stage="blocks" />,
      caption: 'Crews poured concrete in interlocking blocks. Pipes carried cooling water through the fresh concrete.',
      alt: 'A cable lowers a bucket over stepped rows of concrete blocks.',
    },
    {
      start: 1935, label: 'Dam crest', scene: <HooverDam stage="dam" />,
      caption: 'The concrete dam reached its full height. President Roosevelt dedicated it on 30 September 1935.',
      alt: 'A curved concrete wall spans the canyon above the river.',
    },
    {
      start: 1936, label: 'Lake Mead', scene: <HooverDam stage="lake" />,
      caption: 'Lake Mead continued to rise behind the dam. Filling began in February 1935, before the dedication.',
      alt: 'Blue reservoir water spreads between the cliffs behind the dam crest.',
    },
  ],
};

export function phaseAt(phases: Phase[], year: number) {
  const next = phases.findIndex(phase => phase.start > year);
  return next < 0 ? phases.length - 1 : Math.max(0, next - 1);
}

interface Props {
  eventId: string;
  year: number;
  onSeek: (year: number) => void;
}

export default function ConstructionStory({ eventId, year, onSeek }: Props) {
  const phases = stories[eventId];
  if (!phases?.length) return null;
  const index = phaseAt(phases, year);
  const phase = phases[index];
  return (
    <section className="construction" aria-label="Construction timeline">
      <div className="construction-art" role="img" aria-label={phase.alt}>
        {phases.map((p, i) => (
          <div key={p.start} aria-hidden="true" className={i === index ? 'visible' : ''}>{p.scene}</div>
        ))}
      </div>
      {/* Stack captions so the slider stays under the pointer as text wraps. */}
      <div className="construction-caption" role="status" aria-atomic="true">
        {phases.map((p, i) => (
          <div key={p.start} style={{ visibility: i === index ? 'visible' : 'hidden' }}>
            <strong>{p.start} · {p.label}</strong> — {p.caption}
          </div>
        ))}
      </div>
      <input type="range" aria-label="Construction year" min={phases[0].start}
        max={phases[phases.length - 1].start} value={year}
        onChange={e => onSeek(e.currentTarget.valueAsNumber)} />
      <PhaseBar label="Jump to construction phase" selected={index}
        chips={phases.map(p => ({ year: String(p.start), label: p.label }))}
        onSelect={i => onSeek(phases[i].start)} />
    </section>
  );
}
