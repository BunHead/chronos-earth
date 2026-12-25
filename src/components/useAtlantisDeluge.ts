/**
 * useAtlantisDeluge: runs the six stages while the Atlantis vision is on. It
 * joins four things that must agree: the timeline, the Play and stage buttons,
 * the flood on the globe, and Sky & Weather.
 *
 * SKY & WEATHER are borrowed, not taken. Each stage writes its own cloud and
 * temperature into the same settings the dial shows. When the vision goes off,
 * every setting that still holds what the stages wrote goes back to what the
 * visitor had. One the visitor changed meanwhile is theirs, and stays.
 */
import { useCallback, useEffect, useRef, useState, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import { DELUGE_STAGES, stageAt, stageForYear, yearForStage } from '../lib/atlantisDeluge';
import { advance, moving, pause, play, scrubTo, START, stepTo, type DelugeMode, type Playhead } from '../lib/atlantisPlayhead';
import type { DelugeScene } from '../lib/atlantisDelugeScene';
import { ATLANTIS_CENTRE } from '../lib/atlantisVision';
import { reducedMotion } from '../lib/motion';
import { playFrameMs } from '../lib/renderTier';
import { yearsBPToYear, yearToYearsBP } from '../lib/timeScale';

export interface BorrowedSky { cloud: number; temperature: number; solarHours: number; auto: boolean }
/** Late morning: high sun, with enough slant to show the terraces. */
const CALM_HOUR = 11;
const KEYS = ['cloud', 'temperature', 'solarHours', 'auto'] as const;

/** Hand back only what the stages wrote and nobody has touched since. */
export function returnSky<S extends BorrowedSky>(now: S, wrote: BorrowedSky, had: BorrowedSky): S {
  const back: Partial<BorrowedSky> = {};
  for (const k of KEYS) if (now[k] === wrote[k]) Object.assign(back, { [k]: had[k] });
  return { ...now, ...back };
}

interface Options<S extends BorrowedSky> {
  on: boolean;
  yearsBP: number;
  setYearsBP: (yearsBP: number) => void;
  /** Stop the timeline's own play loop: two drivers would fight. */
  stopTimeline: () => void;
  sky: S;
  setSky: Dispatch<SetStateAction<S>>;
  /** The longitude the dial's solar clock is pinned to. */
  solarLon: MutableRefObject<number>;
  /** Finish the vision's opening at once (the sea, and its camera flight). */
  settle: () => void;
  /** False while something else holds the camera (the Time Rift). */
  cameraFree: boolean;
}

export interface AtlantisDeluge {
  stage: number;
  mode: DelugeMode;
  /** Rain and lightning held still by the visitor. */
  weatherStill: boolean;
  playPause: () => void;
  goTo: (stage: number) => void;
  toggleWeather: () => void;
}

export function useAtlantisDeluge<S extends BorrowedSky>(o: Options<S>): AtlantisDeluge {
  const latest = useRef(o);
  latest.current = o;
  const head = useRef<Playhead>(START);
  const [stage, setStage] = useState(0);
  const [mode, setMode] = useState<DelugeMode>('rest');
  const [weatherStill, setWeatherStill] = useState(false);
  const scene = useRef<DelugeScene | null>(null);
  const clock = useRef(0);
  const raf = useRef(0);
  /** The stage the timeline is known to show, so our own writes are not taken
   * for the visitor's hand. */
  const yearStage = useRef(0);
  /** Do the buttons drive the timeline (they do) or it them (a scrub)? */
  const drives = useRef(false);
  /** The visitor has taken the camera since the last button press. */
  const grabbed = useRef(false);
  const lastStage = useRef(0);

  const apply = useCallback((next: Playhead) => {
    head.current = next;
    const now = stageAt(next.p);
    scene.current?.update(next.p, clock.current);
    setMode(next.mode);
    if (now === lastStage.current) return;
    lastStage.current = now;
    setStage(now);
    if (!drives.current) return;
    yearStage.current = now;
    latest.current.setYearsBP(yearToYearsBP(yearForStage(now)));
    if (!grabbed.current && latest.current.cameraFree) scene.current?.view(now);
  }, []);

  const run = useCallback(() => {
    if (raf.current) return;
    let last = performance.now();
    const gap = playFrameMs();
    const tick = (t: number) => {
      if (t - last < gap) { raf.current = requestAnimationFrame(tick); return; }
      // A long stall (a hidden tab, a slow first frame) must not skip a stage.
      const dt = Math.min(0.5, Math.max(0, (t - last) / 1000));
      last = t;
      clock.current += dt;
      apply(advance(head.current, dt, reducedMotion()));
      raf.current = moving(head.current) ? requestAnimationFrame(tick) : 0;
    };
    raf.current = requestAnimationFrame(tick);
  }, [apply]);

  // Switched on: borrow the sky, fetch the flood. Switched off: give it all back.
  useEffect(() => {
    if (!o.on) return;
    let alive = true;
    head.current = START;
    lastStage.current = 0;
    yearStage.current = 0;
    drives.current = false;
    grabbed.current = false;
    setStage(0);
    setMode('rest');
    setWeatherStill(false);
    const { sky, solarLon } = latest.current;
    const had: BorrowedSky = { cloud: sky.cloud, temperature: sky.temperature, solarHours: sky.solarHours, auto: sky.auto };
    const hadLon = solarLon.current;
    solarLon.current = ATLANTIS_CENTRE.lon;
    latest.current.setSky((s) => ({ ...s, solarHours: CALM_HOUR, auto: false }));
    void import('../lib/atlantisDelugeScene')
      .then((m) => m.createDelugeScene(() => alive))
      .then((made) => {
        if (!made) return;
        if (!alive) { made.dispose(); return; }
        scene.current = made;
        made.update(head.current.p, clock.current);
      })
      .catch((e) => console.warn('Atlantis deluge: the flood could not be drawn', e));
    // A drag or a wheel turn on the globe: stop moving the camera for them.
    const grab = (e: Event) => { if ((e.target as Element | null)?.closest?.('.globe')) grabbed.current = true; };
    window.addEventListener('pointerdown', grab, true);
    window.addEventListener('wheel', grab, { capture: true, passive: true });
    return () => {
      alive = false;
      cancelAnimationFrame(raf.current);
      raf.current = 0;
      window.removeEventListener('pointerdown', grab, true);
      window.removeEventListener('wheel', grab, true);
      scene.current?.dispose();
      scene.current = null;
      const wrote: BorrowedSky = { ...DELUGE_STAGES[lastStage.current].sky, solarHours: CALM_HOUR, auto: false };
      latest.current.setSky((s) => returnSky(s, wrote, had));
      if (solarLon.current === ATLANTIS_CENTRE.lon) solarLon.current = hadLon;
    };
  }, [o.on]);

  // Each stage brings its own sky.
  useEffect(() => {
    if (o.on) latest.current.setSky((s) => ({ ...s, ...DELUGE_STAGES[stage].sky }));
  }, [o.on, stage]);

  // The earthquake: a short, small shake of the picture. Never with reduced motion.
  useEffect(() => {
    if (!o.on || stage !== 1 || reducedMotion()) return;
    const globe = document.querySelector('.globe');
    globe?.classList.add('atlantis-quake');
    const stop = window.setTimeout(() => globe?.classList.remove('atlantis-quake'), 2600);
    return () => { window.clearTimeout(stop); globe?.classList.remove('atlantis-quake'); };
  }, [o.on, stage]);

  // The timeline moved into another stage's stretch, and it was not us.
  useEffect(() => {
    if (!o.on) return;
    const to = stageForYear(yearsBPToYear(o.yearsBP));
    if (to === yearStage.current) return;
    yearStage.current = to;
    drives.current = false;
    apply(scrubTo(head.current, to));
    run();
  }, [o.on, o.yearsBP, apply, run]);

  const press = useCallback((next: Playhead) => {
    latest.current.stopTimeline();
    latest.current.settle();
    drives.current = true;
    grabbed.current = false;
    // Replaying or resuming within the stage on screen still owns the timeline.
    const now = stageAt(next.p);
    if (yearStage.current !== now) {
      yearStage.current = now;
      latest.current.setYearsBP(yearToYearsBP(yearForStage(now)));
    }
    const same = now === lastStage.current;
    apply(next);
    if (same && latest.current.cameraFree) scene.current?.view(now);
    run();
  }, [apply, run]);

  return {
    stage, mode, weatherStill,
    playPause: () => {
      if (head.current.mode === 'playing') apply(pause(head.current));
      else press(play(head.current));
    },
    goTo: (n) => press(stepTo(head.current, n, reducedMotion())),
    toggleWeather: () => setWeatherStill((x) => !x),
  };
}
