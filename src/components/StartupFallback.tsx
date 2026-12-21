import { stages } from '../lib/deepTime';
import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { formatTime, getEra, OLDEST_BP, parseYear, posToYearsBP, yearToYearsBP, yearsBPToPos, yearsBPToYear } from '../lib/timeScale';
import { lifeDateLabel, lifeMilestoneBP, lifeMilestonesAt, lifeMilestonesBetween } from '../lib/palaeozoicLife';
import type { Fauna, TimelineEvent } from '../lib/types';

export class GlobeBoundary extends Component<{ children: ReactNode; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: unknown) {
    console.warn('Globe startup failed:', error);
    this.props.onFailure();
  }
  render() { return this.state.failed ? null : this.props.children; }
}

interface StatusProps {
  offline: boolean;
  dataUnavailable: boolean;
  globeFailed: boolean;
  onDismissDataNotice: () => void;
}

export function StartupStatus({ offline, dataUnavailable, globeFailed, onDismissDataNotice }: StatusProps) {
  const [ready, setReady] = useState(false);
  useEffect(() => { setReady(true); }, []);
  return <div className="startup-status">
    <div role="status" aria-live="polite">
      {ready && offline && <p>You're offline. Showing saved content where available.</p>}
      {ready && dataUnavailable && <p>Some history data couldn't load. Showing what's available.</p>}
      {ready && globeFailed && <p>The 3D globe can't start on this device. You can still explore history below.</p>}
    </div>
    {ready && dataUnavailable && <button type="button" onClick={onDismissDataNotice}>Dismiss data notice</button>}
  </div>;
}

interface TextProps extends StatusProps {
  trails?: ReactNode;
  yearsBP: number;
  onChange: (bp: number) => void;
  events: TimelineEvent[];
  fauna: Fauna[];
  onGlobe?: () => void;
}

export function TextHistory({ trails, yearsBP, onChange, events, fauna, onGlobe, ...status }: TextProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);
  const [date, setDate] = useState('');
  const [dateError, setDateError] = useState(false);
  const year = Math.round(yearsBPToYear(yearsBP));
  const margin = Math.max(25, Math.round(yearsBP * 0.002));
  const nearby = useMemo(() => events.filter(e =>
    e.startYear <= year + margin && (e.endYear ?? e.startYear) >= year - margin
  ).sort((a, b) => Math.abs(a.startYear - year) - Math.abs(b.startYear - year) || a.name.localeCompare(b.name)), [events, year, margin]);
  const creatures = fauna.filter(f => yearsBP / 1e6 <= f.fromMa && yearsBP / 1e6 >= f.toMa);
  // Deep Time's turning points across the whole geological period shown, so
  // the Great Dying is listed (and one button away) anywhere in the Permian.
  const era = getEra(yearsBP);
  const lifeHere = era?.kind === 'geological' ? lifeMilestonesBetween(era.startBP, era.endBP) : [];
  const lifeNow = new Set(lifeMilestonesAt(yearsBP).map(m => m.id));
  const [limit, setLimit] = useState(50);
  const change = (bp: number) => { setLimit(50); onChange(bp); };

  return <main className="text-history">
    <h1 id="text-history-heading" ref={heading} tabIndex={-1}>Chronos Earth — text view</h1>
    <StartupStatus {...status} />
    {onGlobe && <button type="button" onClick={onGlobe}>Return to globe</button>}
    <details>
      <summary>Deep Time — before the Cambrian</summary>
      <p>Ga means billion years ago. The Cambrian begins 538.8 million years ago.</p>
      <ol>{stages.map(([start, age, name]) => <li key={start}>{age} — {name}</li>)}</ol>
    </details>
    <h2>Explore a time</h2>
    <label htmlFor="text-time">Timeline: {formatTime(yearsBP)}</label>
    <input id="text-time" type="range" min="0" max="1" step="0.0001" value={yearsBPToPos(yearsBP)}
      aria-valuetext={formatTime(yearsBP)} onChange={e => change(posToYearsBP(Number(e.target.value)))} />
    <form onSubmit={e => {
      e.preventDefault();
      const parsed = parseYear(date);
      if (parsed === null || yearToYearsBP(parsed) < 0 || yearToYearsBP(parsed) > OLDEST_BP) {
        setDateError(true); return;
      }
      setDateError(false); change(yearToYearsBP(parsed));
    }}>
      <label htmlFor="text-year">Jump to a calendar year (e.g. 1066 or 44 BCE)</label>
      <div className="text-date-row">
        <input id="text-year" value={date} onChange={e => { setDate(e.target.value); setDateError(false); }}
          aria-invalid={dateError} aria-describedby={dateError ? 'text-date-error' : undefined} />
        <button type="submit">Go</button>
      </div>
      <p id="text-date-error" role="status">{dateError ? "Enter a valid year within the timeline." : ""}</p>
    </form>
    {trails}
    <h2>Events around {formatTime(yearsBP)}</h2>
    <p>Available records worldwide, within {margin.toLocaleString()} years of the selected time (including overlapping date ranges). This is a selection, not the complete archive.</p>
    {nearby.length === 0 ? <p>No loaded event records for this time. Try another date.</p> :
      <ul>{nearby.slice(0, limit).map(e => <li key={e.id}>
        <strong>{e.name}</strong> — {formatTime(yearToYearsBP(e.startYear))}
        {e.endYear !== undefined && e.endYear !== e.startYear && <> to {formatTime(yearToYearsBP(e.endYear))}</>}
        {' · '}{e.category}
        {e.attestation && <> · {e.attestation}</>}
        {e.dateNote && <p>{e.dateNote}</p>}
        {e.wikidataId && <> · <a href={'https://www.wikidata.org/wiki/' + encodeURIComponent(e.wikidataId)}>Wikidata record for {e.name}</a></>}
      </li>)}</ul>}
    {nearby.length > limit && <button type="button" onClick={() => setLimit(n => n + 50)}>Show 50 more events</button>}
    {lifeHere.length > 0 && era && <><h2>Turning points of life in the {era.name}</h2><ul>{lifeHere.map(m => <li key={m.id}>
      <strong>{m.label}</strong>{lifeNow.has(m.id) && <> (now)</>} — {lifeDateLabel(m)}. {m.summary}{' '}
      <button type="button" onClick={() => change(lifeMilestoneBP(m))}>Go to {m.label}</button>{' '}
      <a href={m.sourceUrl}>Source: {m.sourceLabel}</a>
    </li>)}</ul></>}
    {creatures.length > 0 && <><h2>Prehistoric life at this time</h2><ul>{creatures.map(f => <li key={f.id}>{f.name} — {f.region} ({f.fromMa} to {f.toMa} million years ago)</li>)}</ul></>}
  </main>;
}
