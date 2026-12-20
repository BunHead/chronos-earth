import { useEffect, useState } from 'react';
import catalog from '../data/trails.json';

export interface Stop {
  year: number;
  place: string;
  lat: number;
  lon: number;
  label: string;
  evidence: 'Fact' | 'Theory';
  source: string;
  url: string;
  approximate?: boolean;
}

const files = import.meta.glob<Stop[]>('../data/trails/*.json', { eager: true, import: 'default' });
const people = Object.entries(catalog).map(([id, person]) => ({
  ...person, id, stops: files[`../data/trails/${id}.json`],
}));

// Spread same-year landfalls over the final year of a leg. These fractions
// describe animation progress, not inferred dates.
export function routeProgress(stops: Stop[], year: number) {
  const i = stopAt(stops, year);
  if (i < 0 || i === stops.length - 1) return i;
  const next = stops[i + 1].year;
  const start = stops[i].year;
  if (year <= next - 1) return i + (year - start) / (next - start);
  const before = (next - 1 - start) / (next - start);
  return i + before + (year - next + 1) * (stopAt(stops, next) - i - before);
}

// Scrubbing shows the last recorded stop that year. Stepping can visit each landfall.
export function stopAt(stops: Stop[], year: number, step = -1) {
  if (!stops.length || year < stops[0].year || year > stops[stops.length - 1].year) return -1;
  if (stops[step]?.year === year) return step;
  const next = stops.findIndex(s => s.year > year);
  return next < 0 ? stops.length - 1 : next - 1;
}

export function useLifeTrail(year: number, seek: (year: number) => void, timelinePlaying: boolean) {
  const [id, select] = useState('');
  const [dismissed, dismiss] = useState('');
  const [step, setStep] = useState(-1);
  const [playing, play] = useState(false);
  const rounded = Math.round(year);
  const inRange = people.filter(p => stopAt(p.stops, rounded) >= 0);
  const person = inRange.find(p => p.id === id) ?? inRange[0];
  const visible = person && person.id !== dismissed;
  useEffect(() => {
    if (dismissed && dismissed !== person?.id) dismiss('');
  }, [person, dismissed]);
  const stops = people.find(p => p.id === id)?.stops ?? [];
  const index = stopAt(stops, rounded, step);
  const active = stops[index];
  const open = (key: string) => {
    play(false);
    dismiss('');
    setStep(-1);
    select(key);
    const chosen = people.find(p => p.id === key);
    if (chosen) seek(chosen.start);
  };

  const go = (i: number) => {
    setStep(i);
    seek(stops[i].year);
  };
  useEffect(() => {
    if (timelinePlaying || stops[step]?.year !== rounded) {
      setStep(-1);
      play(false);
    } else if (playing) {
      if (index === stops.length - 1) return play(false);
      const timer = window.setTimeout(() => go(index + 1), 4000);
      return () => window.clearTimeout(timer);
    }
  }, [rounded, step, playing, stops, timelinePlaying, index]);

  const controls = <section className="life-trail" aria-label="Life Trails">
    <label>Life Trails
      <select value={id} onChange={e => open(e.target.value)}>
        <option value="">Choose a person</option>
        {Object.entries(catalog).map(([key, person]) =>
          <option key={key} value={key}>{person.name}</option>)}
      </select>
    </label>
    {id && <>
      <div role="status" aria-atomic="true">
        {active ? <>
            <strong>{active.approximate && 'c. '}{active.year} · {active.place}</strong>
            <p><b>{active.evidence}</b> {active.label}</p>
            Stop {index + 1} of {stops.length} · {active.year === rounded ? "Timeline" : "Last known stop by"} {rounded} CE
          </> : 'Outside this lifetime. Play to start at birth.'}
      </div>
      {stops.length > 0 && <div className="trail-actions">
        <button disabled={index <= 0} onClick={() => { play(false); go(index - 1); }}>Previous</button>
        <button onClick={() => {
          if (!playing) go(index < 0 || index === stops.length - 1 ? 0 : index);
          play(!playing);
        }}>{playing ? 'Pause' : 'Play'} trail</button>
        <button disabled={index === stops.length - 1} onClick={() => { play(false); go(index + 1); }}>Next</button>
      </div>}
      {active && <small>Routes are approximate. <a href={active.url}>{active.source}</a></small>}
    </>}
  </section>;

  const pick = (key?: string) => {
    const chosen = people.find(p => p.id === key);
    if (!chosen) return;
    open(chosen.id);
    return chosen;
  };
  const progress = visible ? routeProgress(person.stops,
    Math.max(person.start, Math.min(year, person.stops[person.stops.length - 1].year))) : 0;
  const stop = visible && person.stops[Math.floor(progress)];
  const caption = stop && <div className="trail-space">
    <div className="trail-caption">
      <span role="status" aria-atomic="true">{person.name} · {stop.approximate && 'c. '}{stop.year} · {stop.place}
        <span className="sr-only">. Approximate route. {stop.evidence}. {stop.label}</span>
      </span>
      <button aria-label="Hide life trail" onClick={() => {
        dismiss(person.id);
        document.querySelector<HTMLElement>('.timeline [role=slider]')?.focus();
      }}>×</button>
    </div>
  </div>;
  return { controls, caption, person: visible ? person : undefined, progress, pick };
}
