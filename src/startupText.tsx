import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { TextHistory } from './components/StartupFallback';
import { loadEvents, loadFauna } from './lib/data';
import { readSceneState } from './lib/sceneState';
import type { Fauna, TimelineEvent } from './lib/types';
import './styles.css';

function StartupText() {
  const [yearsBP, setYearsBP] = useState(() => readSceneState(location.search).yearsBP);
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [fauna, setFauna] = useState<Fauna[]>([]);
  const [dataUnavailable, setUnavailable] = useState(false);
  useEffect(() => {
    void loadEvents().then(setEvents, () => setUnavailable(true));
    void loadFauna().then(setFauna, () => setUnavailable(true));
  }, []);
  return <TextHistory yearsBP={yearsBP} onChange={setYearsBP} events={events} fauna={fauna}
    offline={!navigator.onLine} dataUnavailable={dataUnavailable} globeFailed
    onDismissDataNotice={() => setUnavailable(false)} />;
}

createRoot(document.getElementById('root')!).render(<StartupText />);
