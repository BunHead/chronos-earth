import { useEffect, useMemo, useRef, useState } from 'react';
import { generatedPattern, loadGeneratedTrail, loadTrailIndex, trailIndex, useTrailIndex, type AdditionalPlace, type GeneratedTrailData } from './generatedTrails';
import TrailPicker from './TrailPicker';
import { fetchWikiSummary, wikiPageUrl } from '../lib/wikiImage';
import { formatTime, yearToYearsBP } from '../lib/timeScale';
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
  dateUnknown?: boolean;
  category?: string;
  placeQid?: string;
  additionalSources?: { source: string; url: string }[];
}

const files = import.meta.glob<Stop[]>('../data/trails/*.json', { eager: true, import: 'default' });
// Earliest birth first, whatever order the catalog lists them in.
export const people = Object.entries(catalog).map(([id, person]) => ({
  ...person, id, stops: files[`../data/trails/${id}.json`],
})).sort((a, b) => a.start - b.start);

const curatedPicks = people.map(({ id, name, start, stops }) => ({ id, name, start, end: stops[stops.length - 1].year }));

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
  const picker = useRef<HTMLInputElement>(null);
  const list = useTrailIndex();
  const pickerPeople = useMemo(() => [...curatedPicks, ...list.people].sort((a, b) => a.start - b.start), [list.people]);
  const [id, select] = useState('');
  const [dismissed, dismiss] = useState('');
  const [step, setStep] = useState(-1);
  const [playing, play] = useState(false);
  const [loaded, setLoaded] = useState<{ id: string; data: GeneratedTrailData }>();
  const [loadError, setLoadError] = useState('');
  const request = useRef(0);
  const rounded = Math.round(year);
  const inRange = people.filter(p => rounded >= p.start && rounded <= p.stops[p.stops.length - 1].year);
  const generatedMeta = useMemo(() => list.people.find(p => p.id === id), [list.people, id]);
  const generatedPerson = useMemo(() => generatedMeta && loaded?.id === generatedMeta.id
    ? { ...generatedMeta, stops: loaded.data.stops, additionalPlaces: loaded.data.additionalPlaces }
    : undefined, [generatedMeta, loaded]);
  const person = generatedMeta
    ? (generatedPerson && stopAt(generatedPerson.stops, rounded) >= 0 ? generatedPerson : undefined)
    : inRange.find(p => p.id === id) ?? inRange[0];
  const visible = person && person.id !== dismissed;
  const pending = !!generatedMeta && !person && dismissed !== generatedMeta.id;
  useEffect(() => {
    if (dismissed && dismissed !== (generatedMeta?.id ?? person?.id)) dismiss('');
  }, [person, dismissed, generatedMeta]);
  const selected = generatedMeta ? generatedPerson : textMode ? people.find(p => p.id === id) : person;
  const stops = selected?.stops ?? [];
  const additionalPlaces: AdditionalPlace[] = generatedPerson?.additionalPlaces ?? [];
  const style = generatedPerson?.generatedStyle;
  const progress = selected && stops.length ? routeProgress(stops,
    Math.max(selected.start, Math.min(year, stops[stops.length - 1].year))) : 0;
  const stepping = !playbackBlocked && stops[step]?.year === year;
  const index = textMode ? stopAt(stops, rounded, step) : stepping ? step : Math.floor(progress);
  const active = stops[index];
  const open = (key: string) => {
    const token = ++request.current;
    play(false);
    dismiss('');
    setStep(-1);
    select(key);
    setLoadError('');
    setLoaded(undefined);
    const chosen = people.find(p => p.id === key);
    if (chosen) {
      seek(chosen.start);
      if (!textMode) frameRoute(chosen.stops);
      return;
    }
    const generated = trailIndex().people.find(p => p.id === key);
    if (generated) {
      loadGeneratedTrail(key).then(data => {
        if (token !== request.current) return;
        setLoaded({ id: key, data });
        seek(generated.start);
        if (!textMode) frameRoute([...data.stops, ...data.additionalPlaces.map(place => ({ ...place, year: generated.start }))]);
      }).catch(() => {
        if (token === request.current) setLoadError(key);
      });
    }
  };

  const go = (i: number) => {
    setStep(i);
    seek(stops[i].year);
  };
  // Native disabled drops keyboard focus when a step reaches the end.
  // Keep focus on the button and guard activation at both boundaries.
  const stepTo = (i: number) => {
    if (i < 0 || i >= stops.length) return;
    play(false);
    go(i);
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
    <TrailPicker label={textMode ? 'Life Trails: find a person' : 'Find a person'} people={pickerPeople}
      selected={pickerPeople.find(p => p.id === (generatedMeta?.id ?? selected?.id))} status={list.status}
      inputRef={picker} onLoad={() => { loadTrailIndex().catch(() => {}); }} onPick={open} />
    {generatedMeta && !selected && <div role="status" aria-atomic="true">
      {loadError === generatedMeta.id ? <>
        <p>Could not load the Life Trail for {generatedMeta.name}.</p>
        <button type="button" onClick={() => {
          picker.current?.focus();
          open(generatedMeta.id);
        }}>Try again</button>
      </> : <p>Loading the Life Trail for {generatedMeta.name}…</p>}
    </div>}
    {selected && <>
      {style && <div className="generated-trail-key">
        <svg width="112" height="28" viewBox="0 0 112 28" aria-hidden="true" focusable="false">
          <line x1="4" y1="14" x2="78" y2="14" stroke="white" strokeWidth="8"
            strokeLinecap="round" strokeDasharray={generatedPattern(style).dash} />
          <line x1="4" y1="14" x2="78" y2="14" stroke={style.color} strokeWidth="5"
            strokeLinecap="round" strokeDasharray={generatedPattern(style).dash} />
          <path transform="translate(84 2) scale(.75)" d={generatedPattern(style).shape}
            fill="none" stroke="white" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
          <path transform="translate(84 2) scale(.75)" d={generatedPattern(style).shape}
            fill="none" stroke={style.color} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span><strong>{selected.name}</strong><br />
          {style.colorName} · {generatedPattern(style).marker}
        </span>
      </div>}
      <div role="status" aria-atomic="true">
        {active ? <>
            <strong>{active.dateUnknown ? 'Date unknown' : <>{active.approximate && 'c. '}{yearLabel(active.year)}</>} · {active.place}</strong>
            <p><b>{active.evidence}</b> {active.label}</p>
            Stop {index + 1} of {stops.length} · {active.year === rounded ? "Timeline" : "Last known stop by"} {yearLabel(rounded)}
          </> : 'Outside this lifetime. Play to start at birth.'}
      </div>
      {stops.length > 0 && <div className="trail-actions">
        <button aria-disabled={index <= 0} onClick={() => stepTo(index - 1)}>Previous</button>
        <button onClick={() => {
          if (!playing) go(index < 0 || index === stops.length - 1 ? 0 : index);
          play(!playing);
        }}>{playing ? 'Pause' : 'Play'} trail</button>
        <button aria-disabled={index === stops.length - 1} onClick={() => stepTo(index + 1)}>Next</button>
      </div>}
      {active && <small>Routes are approximate. <a href={active.url}>{active.source}</a>
          {active.additionalSources?.map((source, i) => <span key={i}> · <a href={source.url}>{source.source}</a></span>)}
        </small>}
        {style && <>
          <p><small>Automatically collected from Wikidata and Wikipedia; this is not a complete record of every journey.</small></p>
          <details className="generated-trail-details">
            <summary>All stops and sources</summary>
            <ol>
              {stops.map((stop, i) => <li key={i}>
                <button type="button" aria-current={i === index ? 'step' : undefined} onClick={() => { play(false); go(i); }}>
                  {stop.dateUnknown ? 'Date unknown' : <>{stop.approximate && 'c. '}{yearLabel(stop.year)}</>} · {stop.place}
                </button>
                <p>{stop.evidence}: {stop.label} <a href={stop.url}>{stop.source}</a></p>
              </li>)}
            </ol>
            {additionalPlaces.length > 0 && <>
              <p><strong>Other recorded places with unknown dates</strong></p>
              <p>These places appear as separate triangle markers on the map. They are not connected to the route because their order is unknown.</p>
              <ul>{additionalPlaces.map((place, i) => <li key={i}>
                {place.evidence}: {place.label} <a href={place.url}>{place.source}</a>
              </li>)}</ul>
            </>}
            <p><small>Data: <a href="https://www.wikidata.org/wiki/Wikidata:Licensing">Wikidata (CC0)</a> and
              {' '}<a href="https://en.wikipedia.org/wiki/Wikipedia:Copyrights">Wikipedia contributors (CC BY-SA 4.0)</a>.</small></p>
          </details>
        </>}
    </>}
  </section>;

  const pick = (key?: string) => {
    if (!key || ![...people, ...trailIndex().people].some(p => p.id === key)) return false;
    open(key);
    return true;
  };
  const close = () => {
    request.current++;
    if (generatedMeta && !loaded) select('');
    play(false);
    setStep(-1);
    dismiss(generatedMeta?.id ?? person?.id ?? '');
    document.querySelector<HTMLElement>('.timeline [role=slider]')?.focus();
  };
  return { controls, picker, close, pending, person: visible ? person : undefined,
    progress: stepping ? step : progress, pick };
}
