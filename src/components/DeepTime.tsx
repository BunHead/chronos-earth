import { useState } from 'react';
import { reducedMotion } from '../lib/motion';
import './DeepTime.css';

export function useIntro(enabled: () => boolean) {
  const [intro, setIntro] = useState(() => enabled() ? { start: 0 } : null);
  const [seconds, setSeconds] = useState(0);
  const [paused, setPaused] = useState(reducedMotion);
  function seek(start: number) {
    setSeconds(start);
    setPaused(true);
    setIntro({ start });
  }
  return { intro, setIntro, seconds, setSeconds, paused, setPaused, seek };
}
