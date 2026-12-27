import { useEffect, useRef, useState } from 'react';
import { fetchWikiSummary, wikiPageUrl } from '../lib/wikiImage';
import { formatTime, yearToYearsBP } from '../lib/timeScale';
import catalog from '../data/trails.json';
import { trailStyle } from './trailStyle';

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
// Earliest birth first, whatever order the catalog lists them in.
export const people = Object.entries(catalog).map(([id, person]) => ({
  ...person, id, stops: files[`../data/trails/${id}.json`],
})).sort((a, b) => a.start - b.start);

const yearLabel = (year: number) => formatTime(yearToYearsBP(year));

// Where to point the camera for a whole trail. One view cannot hold a voyage
// around the world, so those open on the birthplace.
export function trailCentre(stops: Stop[]) {
  const middle = (axis: 'lat' | 'lon') => {
    const values = stops.map(stop => stop[axis]);
    return { mid: (Math.min(...values) + Math.max(...values)) / 2, span: Math.max(...values) - Math.min(...values) };
  };
  const lon = middle('lon');
  return lon.span > 150 ? { lat: stops[0].lat, lon: stops[0].lon } : { lat: middle('lat').mid, lon: lon.mid };
}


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

function Portrait({ name }: { name: string }) {
  const [thumbnail, setThumbnail] = useState<string>();
  const [fullSize, setFullSize] = useState(true);
  useEffect(() => {
    let cancelled = false;
    fetchWikiSummary(name).then(({ thumb }) => {
      if (!cancelled) setThumbnail(thumb);
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [name]);
  const src = fullSize ? thumbnail?.replace(/\/\d+px-/, '/960px-') : thumbnail;
  return <figure>
    {src && <img src={src} alt={`Historical depiction of ${name}`} onError={() => {
      if (src !== thumbnail) setFullSize(false);
      else setThumbnail(undefined);
    }} />}
    <figcaption><a href={wikiPageUrl(name)}>{name} on Wikipedia</a></figcaption>
  </figure>;
}

export function useLifeTrail(year: number, seek: (year: number) => void, playbackBlocked: boolean,
  textMode: boolean, frameRoute: (stops: Stop[]) => void) {
  const picker = useRef<HTMLSelectElement>(null);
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
  const selected = textMode ? people.find(p => p.id === id) : person;
  const stops = selected?.stops ?? [];
  const progress = selected ? routeProgress(stops,
    Math.max(selected.start, Math.min(year, stops[stops.length - 1].year))) : 0;
  const stepping = !playbackBlocked && stops[step]?.year === year;
  const index = textMode ? stopAt(stops, rounded, step) : stepping ? step : Math.floor(progress);
  const active = stops[index];
  const open = (key: string) => {
    play(false);
    dismiss('');
    setStep(-1);
    select(key);
    const chosen = people.find(p => p.id === key);
    if (chosen) {
      seek(chosen.start);
      if (!textMode) frameRoute(chosen.stops);
    }
  };

  const go = (i: number) => {
    setStep(i);
    seek(stops[i].year);
  };
  useEffect(() => {
    if (!stepping) {
      setStep(-1);
      play(false);
    } else if (playing) {
      if (index === stops.length - 1) return play(false);
      const timer = window.setTimeout(() => go(index + 1), Math.max(6000, stops[index].label.split(/\s+/).length * 300));
      return () => window.clearTimeout(timer);
    }
  }, [stepping, step, playing, stops, index]);

  const controls = <section className="life-trail" aria-label="Life Trails">
    {!textMode && selected && <Portrait key={selected.id} name={selected.name} />}
    <label>{textMode ? 'Life Trails' : 'Person'}
      <select ref={picker} value={selected?.id ?? ''} onChange={e => open(e.target.value)}>
        {textMode && <option value="">Choose a person</option>}
        {people.map(({ id: key, name }) => <option key={key} value={key}>{name}</option>)}
      </select>
    </label>
    {selected && <>
      <div className="trail-key">
        <svg width="84" height="21" viewBox="0 0 112 28" aria-hidden="true" focusable="false">
          <line x1="4" y1="14" x2="78" y2="14" stroke={trailStyle(selected.id).color} strokeWidth="5"
            strokeLinecap="round" strokeDasharray={trailStyle(selected.id).pattern.dash} />
          <path transform="translate(84 2) scale(.75)" d={trailStyle(selected.id).pattern.shape}
            fill="none" stroke={trailStyle(selected.id).color} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span><strong>{selected.name}</strong><br />
          {trailStyle(selected.id).name} · {trailStyle(selected.id).pattern.name} · {trailStyle(selected.id).pattern.marker}
        </span>
      </div>
      <div role="status" aria-atomic="true">
        {active ? <>
            <strong>{active.approximate && 'c. '}{yearLabel(active.year)} · {active.place}</strong>
            <p><b>{active.evidence}</b> {active.label}</p>
            Stop {index + 1} of {stops.length} · {active.year === rounded ? "Timeline" : "Last known stop by"} {yearLabel(rounded)}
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
  const close = () => {
    play(false);
    setStep(-1);
    dismiss(person?.id ?? '');
    document.querySelector<HTMLElement>('.timeline [role=slider]')?.focus();
  };
  return { controls, picker, close, person: visible ? person : undefined,
    progress: stepping ? step : progress, pick };
}
