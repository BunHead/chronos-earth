import { EVIDENCE_MARK, type Evidence } from '../lib/evidence';

/**
 * A small evidence label under a record's date (lib/evidence.ts): how sure it
 * is, with a source to check. "Why?" opens the reason and how exact the date
 * and map point are. A native <details>, so it works by keyboard (Enter or
 * Space on the summary) and with screen readers, with no script and no motion
 * (Lite-safe). The label is text plus a shape, never colour alone.
 */
export default function EvidenceLabel({ evidence }: { evidence: Evidence }) {
  const { level, label, why, date, place, source } = evidence;
  return (
    <div className={`evidence evidence--${level}`}>
      <details className="evidence-details">
        <summary className="evidence-summary">
          <span className="sr-only">Evidence: </span>
          <span className="evidence-chip">
            <span className="evidence-mark" aria-hidden="true">{EVIDENCE_MARK[level]}</span>
            {label}
          </span>
          <span className="evidence-why">Why?</span>
        </summary>
        <div className="evidence-body">
          <p>{why}</p>
          <p>
            <span className="evidence-key">Date:</span> {date}
          </p>
          <p>
            <span className="evidence-key">Map point:</span> {place}
          </p>
        </div>
      </details>
      {source && (
        <a className="evidence-source" href={source.url} target="_blank" rel="noopener noreferrer">
          Source: {source.label}
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      )}
    </div>
  );
}
