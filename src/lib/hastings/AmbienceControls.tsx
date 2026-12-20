import { useEffect, useRef, useState } from 'react';
import { pauseAmbience } from '../globeBattles';
import { soundscape } from './sound';

export function AmbienceControls({ phase, still }: { phase: number; still: boolean }) {
  const audio = useRef<ReturnType<typeof soundscape>>();
  const [enabled, setEnabled] = useState(false);
  const [failed, setFailed] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => { audio.current?.stage(phase); }, [phase]);
  useEffect(() => {
    function hide() {
      if (document.hidden) mute();
    }
    document.addEventListener('visibilitychange', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      audio.current?.stop();
      audio.current = undefined;
    };
  }, []);

  function mute() {
    audio.current?.stop();
    audio.current = undefined;
    setEnabled(false);
  }

  async function toggle() {
    if (audio.current) return mute();
    let context: AudioContext | undefined;
    let player: ReturnType<typeof soundscape> | undefined;
    try {
      setFailed(false);
      context = new AudioContext();
      player = soundscape(context, phase);
      audio.current = player;
      setEnabled(true);
      await context.resume();
    } catch {
      if (player && player !== audio.current) return;
      if (!player) void context?.close();
      mute();
      setFailed(true);
    }
  }

  return <div className="ridge-camera" role="group" aria-label="Battlefield ambience">
    <button aria-pressed={enabled} onClick={toggle}>
      Battle sound <span aria-hidden="true">{enabled ? 'on' : 'off'}</span>
    </button>
    {failed && <span role="alert">Battle sound unavailable.</span>}
    {!still && <button onClick={() => {
      pauseAmbience(!paused);
      setPaused(!paused);
    }}>{paused ? 'Resume' : 'Pause'} scenery</button>}
  </div>;
}
