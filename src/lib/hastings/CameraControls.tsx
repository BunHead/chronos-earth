import { useRef, useState } from 'react';
import { focusHastings } from '../globeBattles';
import './camera.css';

export function CameraControls() {
  const angle = useRef(0);
  const [caption, setCaption] = useState('Woodland and marsh are illustrative.');
  return <div className="ridge-camera" role="group" aria-label="Battlefield camera">
    <button onClick={() => {
      focusHastings('overview', angle.current);
      setCaption(`Overview at ${angle.current}°. Select again to orbit 45°.`);
      angle.current = (angle.current + 45) % 360;
    }}>Overview orbit</button>
    <button onClick={() => {
      focusHastings('english', 0);
      setCaption('Looking downhill from the English shield wall on Senlac Ridge.');
    }}>English line</button>
    <button onClick={() => {
      focusHastings('norman', 0);
      setCaption('Looking uphill along the Norman cavalry approach, beside the infantry.');
    }}>Norman charge</button>
    <span role="status">{caption}</span>
  </div>;
}
