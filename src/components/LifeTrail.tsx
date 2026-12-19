import { useEffect, useMemo, useRef, useState } from 'react';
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

const loaders = import.meta.glob<Stop[]>('../data/trails/*.json', { import: 'default' });

// Scrubbing shows the last recorded stop that year. Stepping can visit each landfall.
export function stopAt(stops: Stop[], year: number, step = -1) {
  if (!stops.length || year < stops[0].year || year > stops[stops.length - 1].year) return -1;
  if (stops[step]?.year === year) return step;
  const next = stops.findIndex(s => s.year > year);
  return next < 0 ? stops.length - 1 : next - 1;
}

export function useLifeTrail(year: number, seek: (year: number) => void, timelinePlaying: boolean) {
  const [id, select] = useState('');
  const [stops, setStops] = useState<Stop[]>([]);
  const [failed, setFailed] = useState(false);
  const [step, setStep] = useState(-1);
  const [playing, play] = useState(false);
  const picker = useRef<HTMLSelectElement>(null);
  const index = stopAt(stops, year, step);
  const active = stops[index];
  const path = useMemo(() => stops.slice(0, index + 1), [stops, index]);
  const open = (key: string) => {
    play(false);
    setStep(-1);
    setFailed(false);
    if (key !== id) setStops([]);
    select(key);
    if (key) seek(catalog[key as keyof typeof catalog].start);
  };

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    loaders[`../data/trails/${id}.json`]().then(data => {
      if (!cancelled) setStops(data);
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [id]);

  const go = (i: number) => {
    setStep(i);
    seek(stops[i].year);
  };
  useEffect(() => {
    if (timelinePlaying || stops[step]?.year !== year) {
      setStep(-1);
      play(false);
    } else if (playing) {
      if (index === stops.length - 1) return play(false);
      const timer = window.setTimeout(() => go(index + 1), 4000);
      return () => window.clearTimeout(timer);
    }
  }, [year, step, playing, stops, timelinePlaying, index]);

  const controls = <section className="life-trail" aria-label="Life Trails">
    <label>Life Trails
      <select ref={picker} value={id} onChange={e => open(e.target.value)}>
        <option value="">Choose a person</option>
        {Object.entries(catalog).map(([key, person]) =>
          <option key={key} value={key}>{person.name}</option>)}
      </select>
    </label>
    {id && <>
      <div role="status" aria-atomic="true">
        {failed ? 'Could not load stops. Choose again to retry.' : !stops.length ? 'Loading…' :
          active ? <>
            <strong>{active.approximate && 'c. '}{active.year} · {active.place}</strong>
            <p><b>{active.evidence}</b> {active.label}</p>
            Stop {index + 1} of {stops.length} · {active.year === year ? "Timeline" : "Last known stop by"} {year} CE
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
    const found = key && Object.prototype.hasOwnProperty.call(catalog, key);
    open(found ? key : '');
    return Boolean(found);
  };
  return { id, controls, path, picker, open, pick };
}
