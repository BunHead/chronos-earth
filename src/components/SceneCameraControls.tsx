import { useRef, useState } from 'react';
import { focusField } from '../lib/globeBattles';
import type { DirectorCamera } from '../lib/battleDirector';

/** Camera presets for an on-map battle: buttons only, no drag required. */
export function SceneCameraControls({ cameras, note }: { cameras: DirectorCamera[]; note: string }) {
  const angle = useRef(0);
  const [caption, setCaption] = useState(note);
  return <div className="ridge-camera" role="group" aria-label="Battlefield camera">
    {cameras.map((camera) => <button key={camera.id} type="button" onClick={() => {
      const turn = camera.orbit ? angle.current : 0;
      focusField(camera.view(turn));
      setCaption(camera.caption(turn));
      if (camera.orbit) angle.current = (angle.current + 45) % 360;
    }}>{camera.label}</button>)}
    <span role="status">{caption}</span>
  </div>;
}
