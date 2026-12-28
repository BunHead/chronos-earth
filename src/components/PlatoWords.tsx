/**
 * PlatoWords — what Plato actually wrote, beside the vision imagined from it.
 *
 * Benjamin Jowett's translation (public domain), word for word; "…" marks a
 * cut. Checked against the Project Gutenberg texts of the same translation.
 */
const TIMAEUS = 'https://classics.mit.edu/Plato/timaeus.html';
const CRITIAS = 'https://classics.mit.edu/Plato/critias.html';

const QUOTES: Array<{ about: string; text: string; work: string; at: string; url: string }> = [
  {
    about: 'The end of Atlantis',
    text: 'But afterwards there occurred violent earthquakes and floods; and in a single day and night of misfortune … the island of Atlantis in like manner disappeared in the depths of the sea. For which reason the sea in those parts is impassable and impenetrable, because there is a shoal of mud in the way',
    work: 'Timaeus', at: '25c–d', url: TIMAEUS,
  },
  {
    about: 'The rings',
    text: 'there were two of land and three of water, which he turned as with a lathe, each having its circumference equidistant every way from the centre',
    work: 'Critias', at: '113d', url: CRITIAS,
  },
  {
    about: 'The bridges and the stone',
    text: 'placing towers and gates on the bridges where the sea passed in. … One kind was white, another black, and a third red',
    work: 'Critias', at: '116a', url: CRITIAS,
  },
  {
    about: 'The walls',
    text: 'The entire circuit of the wall, which went round the outermost zone, they covered with a coating of brass, and the circuit of the next wall they coated with tin, and the third, which encompassed the citadel, flashed with the red light of orichalcum.',
    work: 'Critias', at: '116b–c', url: CRITIAS,
  },
  {
    about: 'The mountains and their streams',
    text: 'This part of the island looked towards the south, and was sheltered from the north. The surrounding mountains were celebrated for their number and size and beauty … It received the streams which came down from the mountains',
    work: 'Critias', at: '118a–d', url: CRITIAS,
  },
];

export default function PlatoWords() {
  return (
    <details className="plato-words">
      <summary>Plato's own words</summary>
      {QUOTES.map((q) => (
        <figure key={q.about}>
          <figcaption>
            {q.about} <span>(<cite>{q.work}</cite> {q.at})</span>
          </figcaption>
          <blockquote cite={q.url}>“{q.text}”</blockquote>
        </figure>
      ))}
      <p>
        Translated by Benjamin Jowett. In the last passage, “it” is the great ditch round the plain. Read in full:{' '}
        <a href={TIMAEUS} target="_blank" rel="noopener noreferrer"><cite>Timaeus</cite><span className="sr-only"> (opens in a new tab)</span></a>
        {' · '}
        <a href={CRITIAS} target="_blank" rel="noopener noreferrer"><cite>Critias</cite><span className="sr-only"> (opens in a new tab)</span></a>
      </p>
    </details>
  );
}
