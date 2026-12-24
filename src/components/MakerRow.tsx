/** Device-local review and placement tools for the globe panel. */
import { lazy, Suspense, useEffect, useState } from 'react';
import {
  getLocalMaker,
  loadReview,
  reviewWithDrafts,
  saveReviewDraft,
  downloadReviewDrafts,
  type ReviewRecord,
  saveLocalTransform,
  loadLocalTransforms,
  type ModelTransform,
  type ReviewData,
  type ReviewStatus,
} from '../lib/review';
import { applyLiveTransform, placementKeyFor } from '../lib/globeModels';
import { sitePlanKeyFor, type SitePlan } from '../lib/sitePlan';

// A workbench few visitors open, so it is not in the first download.
const SiteBuilder = lazy(() => import('./SiteBuilder'));

// One shared copy of the review file per app session.
let shared: ReviewData | null = null;
let sharedLoading: Promise<ReviewData> | null = null;
async function sharedReview(): Promise<ReviewData> {
  if (shared) return shared;
  sharedLoading ??= loadReview().then((d) => (shared = d));
  return sharedLoading;
}

const BADGE: Record<string, string> = {
  approved: 'Approved',
  allowed: 'Allowed for now',
  rejected: 'Rejected',
};

interface MakerRowProps {
  reviewKey: string;
  /** When present, the ⟠ Adjust reins appear: live move / rotate / scale /
   * lift of this monument standing on the globe. */
  place?: { model: string; lat: number; lon: number };
}

export default function MakerRow({ reviewKey, place }: MakerRowProps) {
  const [unlocked, setUnlocked] = useState(false);
  const [, bump] = useState(0);
  const [msg, setMsg] = useState('');
  const [adjusting, setAdjusting] = useState(false);
  const [building, setBuilding] = useState(false);

  useEffect(() => {
    if (!getLocalMaker()) return;
    let alive = true;
    void sharedReview().then(() => { if (alive) setUnlocked(true); });
    return () => { alive = false; };
  }, []);

  if (!unlocked || !shared) return null;
  const rec = reviewWithDrafts(shared)[reviewKey] ?? {};

  const persist = (key: string, change: Partial<ReviewRecord>) => {
    const saved = saveReviewDraft(key, change);
    bump((n) => n + 1);
    setMsg(saved ? 'Draft saved on this device.' : 'Draft kept for this visit. Download it before closing.');
  };

  const setStatus = (v: ReviewStatus) => {
    persist(reviewKey, { status: rec.status === v ? undefined : v });
  };

  return (
    <div className="maker-row" title={`Maker review · ${reviewKey}`}>
      <span className={`maker-badge ${rec.status ?? ''}`}>
        {rec.status ? BADGE[rec.status] : rec.rework ? 'Rework queued' : 'Unreviewed'}
      </span>
      <div className="maker-btns">
        <button className={rec.status === 'approved' ? 'on' : ''} aria-pressed={rec.status === 'approved'} onClick={() => setStatus('approved')} aria-label="Approve" title="Approve">✓</button>
        <button className={rec.status === 'allowed' ? 'on' : ''} aria-pressed={rec.status === 'allowed'} onClick={() => setStatus('allowed')} aria-label="Allow for now" title="Allow for now">~</button>
        <button className={rec.status === 'rejected' ? 'on' : ''} aria-pressed={rec.status === 'rejected'} onClick={() => setStatus('rejected')} aria-label="Reject" title="Reject">✕</button>
        <button
          title="Queue for rework next session"
          aria-label="Queue for rework"
          onClick={() => persist(reviewKey, { rework: true })}
        >
          🛠
        </button>
        {place && (
          <button
            className={adjusting ? 'on' : ''}
            aria-label="Adjust placement"
            aria-expanded={adjusting}
            title="Adjust this monument's placement on the globe"
            onClick={() => setAdjusting((v) => !v)}
          >
            🧭
          </button>
        )}
        {place && (
          <button
            className={building ? 'on' : ''}
            aria-label="Site builder"
            aria-expanded={building}
            title="Build this site: place and trace buildings, walls and water on the satellite"
            onClick={() => setBuilding((v) => !v)}
          >
            🏗
          </button>
        )}
      </div>
      <input
        className="maker-note"
        aria-label="Review note"
        key={reviewKey}
        placeholder="note for the modeller…"
        defaultValue={rec.note ?? ''}
        onBlur={(e) => {
          const v = e.currentTarget.value.trim();
          if ((rec.note ?? '') === v) return;
          persist(reviewKey, { note: v || undefined });
        }}
      />
      <button className="btn maker-export" onClick={() => setMsg(downloadReviewDrafts())}>Download review drafts</button>
      <span role="status" className="maker-msg">{msg}</span>
      {adjusting && place && (
        <AdjustReins
          place={place}
          onStatus={setMsg}
          persist={(t) => {
            const key = placementKeyFor(place.model, place.lat, place.lon);
            const trim = Object.keys(t).length ? t : undefined;
            // Always keep this device's copy so the alignment survives reload.
            saveLocalTransform(key, trim);
            persist(key, { transform: trim });
          }}
        />
      )}
      {building && place && (
        <Suspense fallback={<p role="status">Loading the site builder…</p>}><SiteBuilder
          siteKey={sitePlanKeyFor(placementKeyFor(place.model, place.lat, place.lon))}
          origin={{ lat: place.lat, lon: place.lon }}
          onStatus={setMsg}
          onPublish={(plan: SitePlan) => {
            const key = sitePlanKeyFor(placementKeyFor(place.model, place.lat, place.lon));
            persist(key, { siteplan: plan.parts.length ? plan : undefined });
          }}
        /></Suspense>
      )}
    </div>
  );
}

/**
 * The transform reins: every press moves the model LIVE on the globe, so
 * the Captain lines it up against the real satellite footprint by eye —
 * then 💾 saves the trim and adds it to the review export.
 */
function AdjustReins({
  place,
  persist,
  onStatus,
}: {
  place: { model: string; lat: number; lon: number };
  persist: (t: ModelTransform) => void;
  onStatus: (s: string) => void;
}) {
  const key = placementKeyFor(place.model, place.lat, place.lon);
  // Seed the pad from THIS DEVICE's saved trim first (local maker mode saves
  // there), then the published one — so reopening a monument shows the trim
  // you actually saved, and a new nudge builds on it instead of from zero.
  const [t, setT] = useState<ModelTransform>(() => ({
    ...(shared?.[key]?.transform ?? {}),
    ...(loadLocalTransforms()[key] ?? {}),
  }));

  const change = (delta: Partial<ModelTransform>) => {
    const next: ModelTransform = { ...t };
    for (const [k, v] of Object.entries(delta) as Array<[keyof ModelTransform, number]>) {
      const base = k === 'scale' ? (next[k] ?? 1) : (next[k] ?? 0);
      const val = k === 'scale' ? +(base * v).toFixed(3) : +(base + v).toFixed(1);
      if ((k === 'scale' && Math.abs(val - 1) < 0.001) || (k !== 'scale' && Math.abs(val) < 0.05)) delete next[k];
      else next[k] = val;
    }
    setT(next);
    applyLiveTransform(place.model, place.lat, place.lon, next);
    onStatus('adjusting — 💾 to keep');
  };

  // A compass pad (the Captain's layout): move N/S/E/W around a centre +,
  // turn on the two TOP corners (NW left, NE right), height at SW, scale at
  // SE. Corner steppers show their live readout beneath.
  const stepCorner = (label: string, down: () => void, up: () => void, readout: string, cls: string) => (
    <div className={`adj-corner ${cls}`}>
      <span className="adj-clabel">{label}</span>
      <div className="adj-cbtns">
        <button onClick={down} aria-label={`${label} down`}>−</button>
        <button onClick={up} aria-label={`${label} up`}>＋</button>
      </div>
      <span className="adj-cread">{readout}</span>
    </div>
  );

  return (
    <div className="maker-adjust">
      <div className="adj-pad">
        <button className="adj-corner nw turnbtn" onClick={() => change({ headingDeg: -2.5 })} aria-label="turn left">
          <span className="adj-clabel">turn</span>⟲<span className="adj-cread">{t.headingDeg ?? 0}°</span>
        </button>
        <button className="adj-dir n" onClick={() => change({ northM: 10 })} aria-label="move north">▲<small>N</small></button>
        <button className="adj-corner ne turnbtn" onClick={() => change({ headingDeg: 2.5 })} aria-label="turn right">
          <span className="adj-clabel">turn</span>⟳<span className="adj-cread">{t.headingDeg ?? 0}°</span>
        </button>

        <button className="adj-dir w" onClick={() => change({ eastM: -10 })} aria-label="move west">◀<small>W</small></button>
        <div className="adj-hub">✛</div>
        <button className="adj-dir e" onClick={() => change({ eastM: 10 })} aria-label="move east">▶<small>E</small></button>

        {stepCorner('height', () => change({ upM: -2 }), () => change({ upM: 2 }), `${t.upM ?? 0} m`, 'sw')}
        <button className="adj-dir s" onClick={() => change({ northM: -10 })} aria-label="move south">▼<small>S</small></button>
        {stepCorner('scale', () => change({ scale: 1 / 1.05 }), () => change({ scale: 1.05 }), `×${t.scale ?? 1}`, 'se')}
      </div>
      <div className="adj-actions">
        <button
          onClick={() => {
            setT({});
            applyLiveTransform(place.model, place.lat, place.lon, {});
            persist({});
          }}
        >
          reset
        </button>
        <button className="adj-save" onClick={() => persist(t)}>💾 save placement</button>
      </div>
    </div>
  );
}
