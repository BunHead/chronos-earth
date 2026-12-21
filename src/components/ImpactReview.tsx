import { useState } from 'react';
import './ImpactReview.css';

const scenes = [
  ['Golden arc', 'A golden Sun lights a tilted belt of rubble. Molten rock arcs left above Theia as it strikes Earth.', '39% 27%'],
  ['Magma tide', 'A low red Sun silhouettes boulders beside a towering plume. Glowing fissures spread across the near hemisphere.', '47% 20%'],
  ['Ice and fire', 'Blue sunlight traces a narrow ring of fragments below a long, orange spray from the right limb.', '66% 36%'],
  ['Ember crown', 'An amber Sun shines across a broad halo of dust. A curved sheet of ejecta sweeps over Earth’s northern rim.', '46% 23%'],
];

const key = 'chronos.theia.favourite';

export function ImpactReview() {
  const [index, setIndex] = useState(0);
  const [pick, setPick] = useState(() => {
    try { return localStorage.getItem(key); } catch { return null; }
  });
  const [temporary, setTemporary] = useState(false);
  const [title, description, focus] = scenes[index];
  const src = import.meta.env.BASE_URL + 'impact/' + (index + 1) + '.webp';
  function favourite() {
    const next = pick === title ? null : title;
    setPick(next);
    try {
      if (next) localStorage.setItem(key, next);
      else localStorage.removeItem(key);
    } catch { setTemporary(true); }
  }
  return <main className="impact-review">
    <section>
      <strong>Deep Time　 /　 4.5 billion years ago</strong>
      <h1>The Moon-forming impact</h1>
      <img src={src} alt={description} />
    </section>
    <aside className="info-panel open" aria-label="Compare Theia impact concepts">
      <div className="impact-detail"><img src={src} alt="" style={{ transformOrigin: focus }} /></div>
      <div aria-live="polite" aria-atomic="true">
        <strong>Concept {index + 1} of {scenes.length}</strong>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      <div className="impact-steps">
        <button onClick={() => setIndex((index + scenes.length - 1) % scenes.length)}>← Previous</button>
        <button onClick={() => setIndex((index + 1) % scenes.length)}>Next →</button>
      </div>
      <button aria-pressed={title === pick} onClick={favourite}>
        {title === pick ? '★ Favourite' : '☆ Favourite'}
      </button>
      <p role="status">{pick ? 'Favourite' + (temporary ? ' this session' : ' on this device') + ' · ' + pick : 'No favourite selected'}</p>
    </aside>
  </main>;
}
