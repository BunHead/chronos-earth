import { useEffect, useState } from 'react';
import { useModalDialog } from '../lib/modalDialog';
import { stages } from '../lib/hastings/presentation';

export default function HastingsMapCards({ onClose, still }: { onClose: () => void; still: boolean }) {
  const dialog = useModalDialog(onClose, '#hastings-map-title');
  const [card, setCard] = useState(0);
  const [paused, setPaused] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const stage = stages[card];
  const last = card === stages.length - 1;
  useEffect(() => {
    setAnnouncement(`Stage ${card + 1} of ${stages.length}. ${stage.name}.`);
  }, [card, stage]);
  useEffect(() => {
    if (still || paused || last) return;
    const timer = window.setTimeout(() => setCard(card + 1), 4200);
    return () => window.clearTimeout(timer);
  }, [card, last, paused, still]);
  return <dialog className="hastings-dialog hastings-map-cards" ref={dialog} aria-labelledby="hastings-cards-heading">
    <header className="hastings-header">
      <h2 id="hastings-cards-heading">Battle of Hastings</h2>
      <button type="button" data-modal-focus onClick={onClose}>Skip title cards</button>
    </header>
    <img src={`${import.meta.env.BASE_URL}battle-art/hastings/stage-${card + 1}.jpg`} alt="" />
    <div className="hastings-card-copy">
      <p role="status" className="sr-only">{announcement}</p>
      <h3>{card + 1}. {stage.name}</h3>
      <p>{stage.part}, 14 October 1066 (Julian)</p>
      <p>{stage.caption}</p>
      <div className="hastings-actions">
        <button type="button" disabled={card === 0} onClick={() => setCard(card - 1)}>Previous</button>
        <button type="button" onClick={last ? onClose : () => setCard(card + 1)}>{last ? 'Return to map' : 'Continue'}</button>
        {!still && !last && <button type="button" onClick={() => setPaused(!paused)}>{paused ? 'Resume cards' : 'Pause cards'}</button>}
      </div>
    </div>
  </dialog>;
}
