import { useEffect, useRef, useState } from 'react';
import { newQuiz, resultLine, type QuizRound } from '../lib/eraQuiz';
import { ERA_SCENES, playEraSound, type EraSound } from '../lib/eraSound';
import { wikiPageUrl } from '../lib/wikiImage';

/**
 * EraExplore — "Discover this era", under the picture in the right-hand panel:
 * the Era Discovery Quiz and the era sound switch. It always lives inside the
 * panel, never in a window of its own (the Captain's standing rule).
 */

/** Era sound: off until asked for, on every visit. It follows the panel's era,
 * and stops when the panel closes or the tab is hidden, so sound never plays
 * without its switch in reach (WCAG 1.4.2). */
export function useEraSound(era: string, panelOpen: boolean) {
  const player = useRef<EraSound>();
  const [on, setOn] = useState(false);
  const [failed, setFailed] = useState(false);

  const stop = () => {
    player.current?.stop();
    player.current = undefined;
    setOn(false);
  };
  useEffect(() => { player.current?.change(ERA_SCENES[era]); }, [era]);
  useEffect(() => { if (!panelOpen) stop(); }, [panelOpen]);
  useEffect(() => {
    const hide = () => { if (document.hidden) stop(); };
    document.addEventListener('visibilitychange', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      player.current?.stop();
      player.current = undefined;
    };
  }, []);

  const toggle = async () => {
    if (player.current) return stop();
    setFailed(false);
    let context: AudioContext | undefined;
    let mine: EraSound | undefined;
    try {
      context = new AudioContext();
      mine = playEraSound(context, ERA_SCENES[era]);
      player.current = mine;
      setOn(true);
      await context.resume();
    } catch {
      if (mine && mine !== player.current) return; // already switched off
      if (!mine) void context?.close();
      stop();
      setFailed(true);
    }
  };
  return { on, failed, toggle };
}

type Sound = Pick<ReturnType<typeof useEraSound>, 'on' | 'failed'> & { toggle: () => void };

export default function EraExplore({ era, sound }: { era: string; sound: Sound }) {
  // The quiz keeps the era it began with, even if the timeline plays on.
  const [quiz, setQuiz] = useState<{ era: string; rounds: QuizRound[] } | null>(null);
  const start = useRef<HTMLButtonElement>(null);
  const closing = useRef(false);
  useEffect(() => {
    if (quiz || !closing.current) return;
    closing.current = false;
    start.current?.focus();
  }, [quiz]);
  const begin = (name: string) => setQuiz({ era: name, rounds: newQuiz(name) });

  return (
    <section className="era-explore" aria-label="Discover this era">
      <h3 className="info-h3">Discover this era: {era}</h3>
      <div className="era-actions">
        {!quiz && (
          <button ref={start} className="era-btn" onClick={() => begin(era)}>
            Start the {era} quiz
          </button>
        )}
        <button className="era-btn" aria-pressed={sound.on} onClick={sound.toggle}>
          Era sounds <span aria-hidden="true">{sound.on ? 'on' : 'off'}</span>
        </button>
      </div>
      {sound.on && <p className="era-note">Imagined, not a recording: {ERA_SCENES[era].description}.</p>}
      <div role="status">{sound.failed && <p className="era-note">Era sounds are not available in this browser.</p>}</div>
      {quiz && (
        <Quiz
          key={quiz.rounds.map((r) => r.options.join()).join()}
          era={quiz.era}
          rounds={quiz.rounds}
          onAgain={() => begin(quiz.era)}
          onClose={() => { closing.current = true; setQuiz(null); }}
        />
      )}
    </section>
  );
}

function Quiz({ era, rounds, onAgain, onClose }: {
  era: string; rounds: QuizRound[]; onAgain: () => void; onClose: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  // Each new question, and the result, takes the keyboard and screen reader with it.
  useEffect(() => { heading.current?.focus(); }, [index]);

  const round = rounds[index];
  const choose = (option: string) => {
    if (picked !== null) return;
    setPicked(option);
    if (option === round.answer) setScore(score + 1);
  };

  return (
    <div className="era-quiz" role="group" aria-label={`${era} quiz`}>
      {round ? (
        <>
          <p className="era-note">{era} quiz: question {index + 1} of {rounds.length}</p>
          <h4 ref={heading} tabIndex={-1}>{round.question}</h4>
          <ul>
            {round.options.map((option) => {
              const right = picked !== null && option === round.answer;
              const wrong = option === picked && option !== round.answer;
              return (
                <li key={option}>
                  {/* aria-disabled, not disabled: disabling the button in use would drop keyboard focus. */}
                  <button
                    className={`era-btn${right ? ' right' : ''}${wrong ? ' wrong' : ''}`}
                    aria-disabled={picked !== null}
                    onClick={() => choose(option)}
                  >
                    {option}
                    {right && <strong> ✓ Right answer</strong>}
                    {wrong && <strong> ✗ Your answer</strong>}
                  </button>
                </li>
              );
            })}
          </ul>
          <div role="status">
            {picked !== null && (
              <p>
                <strong>{picked === round.answer ? 'Yes, that’s right!' : `Not quite. The answer is: ${round.answer}.`}</strong>{' '}
                {round.why}
              </p>
            )}
          </div>
          {picked !== null && (
            <p className="era-note">
              <a href={wikiPageUrl(round.source)} target="_blank" rel="noopener noreferrer">
                Find out more: {round.source} on Wikipedia ↗
              </a>
            </p>
          )}
        </>
      ) : (
        <>
          <h4 ref={heading} tabIndex={-1}>You got {score} out of {rounds.length}</h4>
          <p>{resultLine(score, rounds.length)}</p>
        </>
      )}
      <div className="era-actions">
        {round && picked !== null && (
          <button className="era-btn" onClick={() => { setPicked(null); setIndex(index + 1); }}>
            {index + 1 < rounds.length ? 'Next question' : 'See my score'}
          </button>
        )}
        {!round && <button className="era-btn" onClick={onAgain}>Play again</button>}
        <button className="era-btn" onClick={onClose}>Close quiz</button>
      </div>
    </div>
  );
}
