import { useEffect, useState } from 'react';

function fullscreenMode() {
  if (document.fullscreenElement) return 'api';
  return matchMedia('(display-mode: fullscreen)').matches ? 'browser' : 'window';
}

export function useGlobeView(skyOpen: boolean, toggleSky: () => void) {
  const [mode, setMode] = useState(fullscreenMode);
  const [collapsed, setCollapsed] = useState(false);
  const [restored, setRestored] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => {
    const media = matchMedia('(display-mode: fullscreen)');
    function sync() {
      setMode(fullscreenMode());
      setRestored(false);
      setMessage('');
    }
    media.addEventListener('change', sync);
    document.addEventListener('fullscreenchange', sync);
    sync();
    return () => {
      media.removeEventListener('change', sync);
      document.removeEventListener('fullscreenchange', sync);
    };
  }, []);

  const fullscreen = mode !== 'window';
  const immersive = fullscreen && !restored;
  const hidden = collapsed || immersive;
  async function toggle() {
    try {
      if (mode === 'api') await document.exitFullscreen();
      else if (mode === 'browser') {
        // Only the browser can exit F11. Allow immediate access to the UI.
        setRestored(!restored);
        setMessage(restored ? '' : 'Press F11 to exit browser fullscreen.');
      } else await document.documentElement.requestFullscreen();
    } catch {
      setMessage('Fullscreen unavailable. Try F11 or your browser menu.');
    }
  }
  const label = mode === 'browser'
    ? (restored ? 'Hide controls' : 'Restore controls (F11 to exit)')
    : mode === 'api' ? 'Exit fullscreen' : 'Enter fullscreen';
  const bars = collapsed ? 'Show top bars' : 'Hide top bars';
  const controls = (
    <div className="view-controls" role="group" aria-label="Globe view">
      {!immersive && <button type="button" aria-expanded={!hidden} aria-label={bars} title={bars}
        onClick={() => setCollapsed(!collapsed)}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20">
          <path d={collapsed ? 'M4 7l6 6 6-6' : 'M4 13l6-6 6 6'} />
        </svg>
      </button>}
      <button type="button" aria-label={label} title={label} onClick={toggle}>
        {immersive ? label : (
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20">
            <path d="M3 8V3h5m4 0h5v5m0 4v5h-5m-4 0H3v-5" />
          </svg>
        )}
      </button>
      {immersive && <button type="button" data-sky-toggle aria-expanded={skyOpen} onClick={toggleSky}>Sky &amp; Weather</button>}
      <span role="status">{message}</span>
    </div>
  );
  return { controls, fullscreen, immersive, hidden };
}
