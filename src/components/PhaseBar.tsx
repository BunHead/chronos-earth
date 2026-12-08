/**
 * The row of phase buttons above a monument's 3D view (Stonehenge's building
 * phases, and every "through time" model's dated stages).
 *
 * Accessibility (WCAG 2.2 AA; Data's review of PR #212):
 *  - Native buttons: Tab reaches each one, Enter or Space picks it.
 *  - The chosen phase is told to assistive technology with aria-current, not
 *    by colour alone; on screen it also gets a full-contrast ring.
 *  - The row wraps onto more lines when the window is narrow (down to 320 CSS
 *    px), so no button is cut off or needs sideways scrolling.
 *  - Each button's name reads "<date> <label>" (a space between the two).
 * The look is in styles.css (.bv-phase-bar, .bv-phase).
 */
export interface PhaseChip {
  /** The date, shown bold (e.g. "by 1086"). */
  year: string;
  /** What the phase is (e.g. "The Norman castle"). */
  label: string;
}

export interface PhaseBarProps {
  /** What the group of buttons is, for assistive technology. */
  label: string;
  chips: PhaseChip[];
  /** Index of the chosen phase. */
  selected: number;
  onSelect: (index: number) => void;
}

export default function PhaseBar({ label, chips, selected, onSelect }: PhaseBarProps) {
  return (
    <div className="bv-phase-bar" role="group" aria-label={label}>
      {chips.map((c, i) => (
        <button
          type="button"
          key={i}
          className={`bv-phase${selected === i ? ' active' : ''}`}
          aria-current={selected === i ? 'true' : undefined}
          onClick={() => onSelect(i)}
        >
          <strong>{c.year}</strong> <span>{c.label}</span>
        </button>
      ))}
    </div>
  );
}
