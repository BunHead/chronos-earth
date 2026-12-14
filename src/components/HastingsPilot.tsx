import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useModalDialog } from '../lib/modalDialog';
import type { BattleScene, BattleTerrainGrid } from '../lib/battleScene';
import { fetchData } from '../lib/fetchData';
import { cameras, formationsFor, stageOffsets, stages, type Camera, type Quality } from '../lib/hastings/presentation';
import type { CameraMove } from './HastingsField';
import './hastings-pilot.css';

const Field = lazy(() => import('./HastingsField').catch(() => ({
  default: function UnavailableField({ onFailure }: { onFailure: () => void }) {
    useEffect(onFailure, [onFailure]);
    return <></>;
  },
})));
const motionQuery = '(prefers-reduced-motion: reduce)';
const date = '14 October 1066 (Julian)';
const base = import.meta.env.BASE_URL;
const still = (index: number) => `${base}battle-art/hastings/stage-${index + 1}.jpg`;

async function asset<T>(file: string): Promise<T> {
  const response = await fetchData(`${base}data/battle-scenes/${file}`);
  if (!response.ok) throw new Error(`Hastings asset unavailable: ${file}`);
  return response.json() as Promise<T>;
}

async function loadBattlefield() {
  const [record, terrain] = await Promise.all([
    asset<BattleScene>('hastings-1066.json'),
    asset<BattleTerrainGrid>('hastings-1066-terrain.json'),
  ]);
  const formations = formationsFor(record);
  return { record, terrain, formations, poses: stageOffsets(record, formations) };
}

interface Props {
  onClose: () => void;
  lite: boolean;
  reduceMotion: boolean;
}

export default function HastingsPilot({ onClose, lite, reduceMotion }: Props) {
  const dialog = useModalDialog(onClose, '#chronos-search');
  const heading = useRef<HTMLHeadingElement>(null);
  const [systemReduced, setSystemReduced] = useState(() => matchMedia(motionQuery).matches);
  const reduced = reduceMotion || systemReduced;
  const [quality, setQuality] = useState<Quality>(lite ? 'lite' : 'full');
  const [cards, setCards] = useState(true);
  const [card, setCard] = useState(0);
  const [cardPlayback, setCardPlayback] = useState(true);
  const [stage, setStage] = useState(0);
  const [camera, setCamera] = useState<Camera>('general');
  const [move, setMove] = useState<CameraMove | null>(null);
  const [playing, setPlaying] = useState(false);
  const [labels, setLabels] = useState(true);
  const [layers, setLayers] = useState({ arrows: true, dust: true });
  const [sound, setSound] = useState(false);
  const [failed, setFailed] = useState(false);
  const [data, setData] = useState<Awaited<ReturnType<typeof loadBattlefield>>>();
  const [announcement, setAnnouncement] = useState('');
  const fieldFailure = useCallback(() => { setFailed(true); setPlaying(false); }, []);
  const animate = !reduced && quality === 'full' && !failed;
  const current = stages[stage];
  const cardStage = stages[card];
  const record = data?.record.stages.find((item) => item.stageId === current.id);
  const report = record?.summary.value;
  const cardReport = data?.record.stages.find((item) => item.stageId === cardStage.id)?.summary.value;

  useEffect(() => {
    let active = true;
    void loadBattlefield().then((result) => { if (active) setData(result); }, () => { if (active) fieldFailure(); });
    return () => { active = false; };
  }, [fieldFailure]);

  useEffect(() => {
    const query = matchMedia(motionQuery);
    const apply = () => setSystemReduced(query.matches);
    query.addEventListener('change', apply);
    return () => query.removeEventListener('change', apply);
  }, []);

  useEffect(() => { if (!animate) setPlaying(false); }, [animate]);
  useEffect(() => {
    const stop = () => {
      if (document.hidden) {
        setPlaying(false);
        setCardPlayback(false);
      }
    };
    document.addEventListener('visibilitychange', stop);
    return () => document.removeEventListener('visibilitychange', stop);
  }, []);

  useLayoutEffect(() => { heading.current?.focus({ preventScroll: true }); }, [cards]);
  useEffect(() => {
    setAnnouncement(cards ? `Stage card ${card + 1} of ${stages.length}. ${cardStage.name}.` :
      `Stage ${stage + 1} of ${stages.length}. ${current.name}. ${current.caption}`);
  }, [cards, card, stage, cardStage, current]);

  const nextCard = useCallback(() => {
    if (card >= stages.length - 1) setCards(false);
    else setCard(card + 1);
  }, [card]);

  useEffect(() => {
    if (!cards || !animate || !cardPlayback) return;
    const timer = window.setTimeout(nextCard, 3600);
    return () => window.clearTimeout(timer);
  }, [cards, animate, cardPlayback, nextCard]);

  // Sound is an optional, original cue. A visitor must enable it and start
  // playback. Captions are always present, including with no audio context.
  const audio = useRef<AudioContext | null>(null);
  const toggleSound = () => {
    if (sound) { setSound(false); return; }
    try {
      audio.current ??= new AudioContext();
      void audio.current.resume().then(() => setSound(true), () => setAnnouncement('Sound unavailable.'));
    } catch { setAnnouncement('Sound unavailable.'); }
  };
  useEffect(() => () => { void audio.current?.close().catch(() => {}); }, []);
  useEffect(() => {
    const context = audio.current;
    if (!animate || !playing || !sound || !context) return;
    const timer = window.setInterval(() => {
      const oscillator = context.createOscillator();
      const amplitude = context.createGain();
      const now = context.currentTime;
      oscillator.frequency.value = current.frequency;
      amplitude.gain.setValueAtTime(.03, now);
      amplitude.gain.exponentialRampToValueAtTime(.001, now + .12);
      oscillator.connect(amplitude).connect(context.destination);
      oscillator.addEventListener('ended', () => { oscillator.disconnect(); amplitude.disconnect(); }, { once: true });
      oscillator.start(now);
      oscillator.stop(now + .13);
    }, 520);
    return () => window.clearInterval(timer);
  }, [animate, playing, sound, current]);

  const assetNotice = failed ? 'Live 3D is unavailable. Showing the stage stills and captions.' : 'Loading the battlefield…';
  const fieldStill = <img className="hastings-field-still" src={still(stage)} alt="" />;

  return (
    <dialog className="hastings-dialog" ref={dialog} aria-labelledby="hastings-title">
      <header className="hastings-header">
        <h2 id="hastings-title" ref={heading} tabIndex={-1}>{cards ? 'Battle of Hastings' : current.name}</h2>
        <div className="hastings-actions">
          {!cards && <button type="button" disabled={!animate || !data} onClick={() => setPlaying(!playing)}>
            {playing ? 'Pause stage' : 'Play stage loop'}
          </button>}
          <button type="button" onClick={onClose}>Close<span className="sr-only"> Hastings presentation</span></button>
        </div>
      </header>
      <p className="sr-only" role="status">{announcement}</p>
      {cards ? (
        <article className="hastings-card">
          <img src={still(card)} alt="" />
          <div className="hastings-card-copy">
            <h3>{card + 1}. {cardStage.name}</h3>
            <p>{cardStage.part}, {date} · Stage {card + 1} of {stages.length}</p>
            <p>{cardReport ?? cardStage.caption}</p>
            <div className="hastings-actions">
              <button type="button" onClick={() => setCard(Math.max(0, card - 1))} disabled={card === 0}>Previous</button>
              <button type="button" onClick={nextCard}>{card === stages.length - 1 ? 'Open battlefield' : 'Continue'}</button>
              {animate && <button type="button" onClick={() => setCardPlayback(!cardPlayback)}>{cardPlayback ? 'Pause cards' : 'Play cards'}</button>}
              <button type="button" onClick={() => setCards(false)}>Skip title cards</button>
            </div>
          </div>
        </article>
      ) : (
        <>
          <div className="hastings-layout">
            <div className="hastings-view">
              {data && !failed ? (
                <Suspense fallback={fieldStill}>
                  <Field {...data} camera={camera} quality={quality} playing={animate && playing} stage={stage}
                    lighting={current} layers={layers} move={move} onFailure={fieldFailure} />
                </Suspense>
              ) : (
                <>{fieldStill}<p className="hastings-asset-status" role="status">{assetNotice}</p></>
              )}
              {labels && <span className="hastings-side-label">{cameras[camera]} · English on the ridge · Normans below</span>}
            </div>
            <section className="hastings-caption" aria-label="Stage caption">
              <p><strong>{current.part}, {date} · Stage {stage + 1} of {stages.length}</strong></p>
              <p>{current.caption}</p>
              <p>Illustration · {current.time} local mean time · Sun {current.altitude}° high · Mist and cloud unrecorded.</p>
              {report && <p>{report}</p>}
            </section>
            <aside className="hastings-options" aria-label="Hastings controls">
              <details open>
                <summary>Stages</summary>
                <label>Stage
                  <select aria-label="Stage" value={stage} onChange={(event) => setStage(Number(event.target.value))}>
                    {stages.map((entry, index) => <option key={entry.id} value={index}>{index + 1}. {entry.name}</option>)}
                  </select>
                </label>
                <button type="button" onClick={() => { setPlaying(false); setCard(0); setCards(true); }}>Replay title cards</button>
              </details>
              <details>
                <summary>Camera</summary>
                <label>View
                  <select aria-label="View" value={camera} disabled={failed} onChange={(event) => setCamera(event.target.value as Camera)}>
                    {Object.entries(cameras).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
                  </select>
                </label>
                {camera === 'orbit' && !failed && <div className="hastings-actions">
                  <button type="button" onClick={() => setMove({ yaw: -.24, pitch: 0, zoom: 0 })}>Left</button>
                  <button type="button" onClick={() => setMove({ yaw: .24, pitch: 0, zoom: 0 })}>Right</button>
                  <button type="button" onClick={() => setMove({ yaw: 0, pitch: .16, zoom: 0 })}>Up</button>
                  <button type="button" onClick={() => setMove({ yaw: 0, pitch: -.16, zoom: 0 })}>Down</button>
                  <button type="button" onClick={() => setMove({ yaw: 0, pitch: 0, zoom: -6 })}>Closer</button>
                  <button type="button" onClick={() => setMove({ yaw: 0, pitch: 0, zoom: 6 })}>Farther</button>
                </div>}
              </details>
              <details>
                <summary>Playback</summary>
                <label>Quality
                  <select aria-label="Quality" value={quality} disabled={failed} onChange={(event) => setQuality(event.target.value as Quality)}>
                    <option value="full">Full</option><option value="lite">Lite stills</option>
                  </select>
                </label>
                {!animate && <p>{reduced ? 'Reduced motion uses still views.' : 'Lite and the image fallback use still views.'}</p>}
              </details>
              <details>
                <summary>Layers</summary>
                <label><input type="checkbox" checked={labels} onChange={(event) => setLabels(event.target.checked)} /> Labels</label>
                <label><input type="checkbox" checked={layers.arrows} disabled={!animate} onChange={(event) => setLayers({ ...layers, arrows: event.target.checked })} /> Arrow volleys</label>
                <label><input type="checkbox" checked={layers.dust} disabled={!animate} onChange={(event) => setLayers({ ...layers, dust: event.target.checked })} /> Dust</label>
                <label><input type="checkbox" checked={sound} disabled={!animate} onChange={toggleSound} /> Sound cues</label>
              </details>
            </aside>
          </div>
          <details className="hastings-evidence">
            <summary>Evidence and reconstruction</summary>
            <p>The formations are schematic and the English line is compressed for this view. Norman written sources attest crossbowmen. Their appearance and numbers are unknown. The model figures represent formations.</p>
            <a href={record?.summary.sourceUrl ?? 'https://www.english-heritage.org.uk/visit/places/1066-battle-of-hastings-abbey-and-battlefield/history-and-stories/what-happened-battle-hastings/'}>English Heritage battle account</a>
          </details>
          <p className="hastings-credit">Modern terrain. {data?.record.terrain.attribution ?? 'Contains OS data © Crown copyright and database right'}. <a href={data?.record.terrain.licenceUrl ?? 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/'}>Open Government Licence v3.0</a>.</p>
        </>
      )}
    </dialog>
  );
}
