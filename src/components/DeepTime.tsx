import { useState } from 'react';
import { stages } from '../lib/deepTime';

function Artwork({ index }: { index: number }) {
  const color = stages[index][3];
  return <svg viewBox="0 0 80 80" width="64" height="64" aria-hidden="true">
    <defs>
      <radialGradient id={'world'+index} cx=".32" cy=".28" r=".75">
        <stop stopColor="#fff5bf"/><stop offset=".38" stopColor={color}/>
        <stop offset="1" stopColor="#17152b"/>
      </radialGradient>
    </defs>
    <circle cx="40" cy="40" r="39" fill="#091126" stroke={color} strokeWidth="2"/>
    <circle cx="40" cy="42" r={index < 2 ? 15 : 26} fill={`url(#world${index})`}/>
    {index < 2 && [22,29,36].map(r => <ellipse key={r} cx="40" cy="42" rx={r} ry={r/4}
      transform="rotate(-26 40 42)" fill="none" stroke={color} strokeWidth="2" strokeDasharray={index ? '3 5' : undefined}/>)}
    {index === 2 && <><circle cx="60" cy="17" r="9" fill="#ddd9cc"/>
      <path d="M15 45Q66 12 54 38L50 26 68 36 54 22Z" fill="#ffe090"/></>}
    {index === 3 && <path d="M21 27L36 32 33 43 52 51 48 63M33 43L23 49M52 51L60 40" fill="none" stroke="#ffb438" strokeWidth="3"/>}
    {index === 4 && [25,39,54].map(x => <path key={x} d={`M${x} ${x-2}l-6 22 15-25Z`} fill="#ffd392"/>)}
    {index === 5 && [35,44,53].map(y => <path key={y} d={`M20 ${y}q10 -8 20 0t20 0`} stroke="white" fill="none" strokeWidth="2"/>)}
    {index === 6 && [28,42,56].map(x => <ellipse key={x} cx={x} cy="42" rx="5" ry="12" transform={`rotate(${x*4} ${x} 42)`} stroke="#daffa5" fill="#146c59" strokeWidth="2"/>)}
  </svg>;
}

export default function DeepTime({ play }: { play: (seconds: number) => void }) {
  const [expanded, toggle] = useState(false);
  return <>
    <button type="button" className="deep-toggle" aria-expanded={expanded} aria-controls="deep-time"
      aria-label="Deep time, 4.6 billion years ago to the Cambrian" onClick={() => toggle(!expanded)}>
      {expanded ? '›' : '‹'}
    </button>
    <section id="deep-time" hidden={!expanded} aria-label="Deep time">
      <strong>4.6 Ga – 538.8 Ma · Explore Earth before the Cambrian</strong>
      <div>{stages.map(([start, age, name], index) =>
        <button type="button" key={name} onClick={() => play(start)}>
          <Artwork index={index}/><b>{age}</b>{name}
        </button>)}</div>
    </section>
  </>;
}
