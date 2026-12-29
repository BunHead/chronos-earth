import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type RefObject } from 'react';
import { formatTime, yearToYearsBP } from '../lib/timeScale';
import { fold } from './SearchBox';

export interface PickerPerson { id: string; name: string; start: number; end: number }

/** Every word must match. Names that start with the search come first, then
 * words that start with it, then anything else. Ties keep their birth order. */
export function searchPeople<T extends { folded: string }>(people: T[], query: string): T[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return people;
  const groups: T[][] = [[], [], []];
  for (const person of people) {
    const name = ' ' + person.folded;
    if (!words.every(word => name.includes(word))) continue;
    groups[person.folded.startsWith(words.join(' ')) ? 0 : words.every(word => name.includes(' ' + word)) ? 1 : 2].push(person);
  }
  return groups.flat();
}

const yearLabel = (year: number) => formatTime(yearToYearsBP(year));
// Rows are added as the list is scrolled, so thousands of people stay quick.
const PAGE = 40;

interface Props {
  label: string;
  people: PickerPerson[];
  selected?: PickerPerson;
  status: 'idle' | 'loading' | 'ready' | 'error';
  inputRef: RefObject<HTMLInputElement>;
  onLoad: () => void;
  onPick: (id: string) => void;
}

export default function TrailPicker({ label, people, selected, status, inputRef, onLoad, onPick }: Props) {
  const id = useId();
  const list = useRef<HTMLUListElement>(null);
  // null means not searching: the box shows whose trail is open.
  const [query, setQuery] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [activeKey, setActiveKey] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const searchable = useMemo(() => people.map(person => ({ ...person, folded: fold(person.name) })), [people]);
  const matches = useMemo(() => open ? searchPeople(searchable, query ?? '') : [], [open, searchable, query]);
  const shown = matches.slice(0, limit);
  const expanded = open && shown.length > 0;
  // Remembered by person, so the choice survives the full list arriving.
  const active = activeKey ? shown.findIndex(person => person.id === activeKey) : -1;
  const activeId = expanded && active >= 0 ? activeKey : undefined;

  useEffect(() => {
    if (activeId) list.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' });
  }, [activeId]);

  const show = () => {
    onLoad();
    if (open) return;
    setOpen(true);
    setActiveKey('');
    setLimit(PAGE);
  };
  const close = () => {
    setOpen(false);
    setQuery(null);
    setActiveKey('');
  };
  const choose = (key: string) => {
    close();
    onPick(key);
  };
  const moveTo = (next: number) => {
    const to = Math.max(0, Math.min(matches.length - 1, next));
    if (to >= limit - 5) setLimit(to + PAGE);
    setActiveKey(matches[to].id);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1, PageDown: 10, PageUp: -10 }[e.key];
    if (step) {
      e.preventDefault();
      if (!open) show();
      else if (matches.length) moveTo(active < 0 ? 0 : active + step);
    } else if (e.key === 'Enter' && open) {
      e.preventDefault();
      const person = shown[active] ?? (query?.trim() ? shown[0] : undefined);
      if (person) choose(person.id);
    } else if (e.key === 'Escape' && open) {
      e.preventDefault();
      close();
    }
  };

  const found = matches.length.toLocaleString('en-GB');
  const message = status === 'error' ? `Could not load the full list. ${people.length} people are available.`
    : status === 'loading' ? 'Loading more people…'
    : !open ? ''
    : !matches.length ? `No Life Trails found for “${query}”.`
    : query?.trim() ? `${found} ${matches.length === 1 ? 'person' : 'people'} found.`
    : `${found} people, earliest first.`;

  return <div className="trail-picker">
    <label htmlFor={id}>{label}</label>
    <input ref={inputRef} id={id} type="text" role="combobox" autoComplete="off" spellCheck={false}
      aria-autocomplete="list" aria-expanded={expanded} aria-controls={expanded ? id + 'list' : undefined}
      aria-activedescendant={activeId ? `${id}-${activeId}` : undefined} aria-describedby={id + 'hint'}
      value={query ?? selected?.name ?? ''}
      onFocus={e => { onLoad(); e.target.select(); }}
      onClick={e => {
        if (!open) e.currentTarget.select();
        show();
      }}
      onChange={e => { show(); setQuery(e.target.value); setActiveKey(''); setLimit(PAGE); }}
      onBlur={close} onKeyDown={onKeyDown} />
    <p id={id + 'hint'} className="trail-picker-hint">Type a name, or use the down arrow key to browse.</p>
    {expanded && <ul ref={list} id={id + 'list'} role="listbox" aria-label="People with Life Trails"
      // Keep focus in the search box while the list is clicked or scrolled.
      onMouseDown={e => e.preventDefault()}
      onScroll={e => {
        const el = e.currentTarget;
        if (limit < matches.length && el.scrollHeight - el.scrollTop - el.clientHeight < 200) setLimit(limit + PAGE);
      }}>
      {shown.map((person, i) => <li key={person.id} id={`${id}-${person.id}`} role="option" data-id={person.id}
        aria-selected={i === active} aria-setsize={matches.length} aria-posinset={i + 1}
        onClick={() => choose(person.id)}>
        <span>{person.name}</span>{' '}
        <small>{yearLabel(person.start)} to {yearLabel(person.end)}</small>
      </li>)}
    </ul>}
    <p className="trail-picker-status" aria-live="polite" aria-atomic="true">{message}</p>
    {status === 'error' && <button type="button" onClick={() => {
      inputRef.current?.focus();
      onLoad();
    }}>Reload list</button>}
  </div>;
}
