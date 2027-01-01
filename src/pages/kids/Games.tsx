import { useEffect, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { say } from '../../lib/kids/say';
import { scramble, shuffled, type KidWord, type Theme } from '../../lib/kids/words';
import { cn } from '../../lib/utils';

const tile = 'rounded-card bg-surface border border-line shadow-card';

export function PictureWords({ theme, stars }: { theme: Theme; stars: Record<string, number> }) {
  return (
    <ul className="grid grid-cols-2 sm:grid-cols-3 gap-3">
      {theme.words.map((w) => (
        <li key={w.word}>
          <button onClick={() => say(`${w.word}. ${w.line}`)} className={cn(tile, 'w-full p-4 flex flex-col items-center gap-1 active:scale-95 transition-transform')}>
            <span className="text-6xl" aria-hidden>{w.picture}</span>
            <span className="text-xl font-bold text-ink-900">{w.word}</span>
            <span className="text-xs text-ink-500">{w.line}</span>
            <span className="text-sm" aria-label={`${stars[w.word] ?? 0} stars`}>{'⭐'.repeat(stars[w.word] ?? 0) || ' '}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

const ROUNDS = 5;

function Finished({ right, onAgain }: { right: number; onAgain: () => void }) {
  return (
    <div className={cn(tile, 'p-6 flex flex-col items-center gap-3')} role="status">
      <span className="text-6xl" aria-hidden>🎉</span>
      <p className="text-xl font-bold text-ink-900">You got {right} of {ROUNDS} first time!</p>
      <Button onClick={onAgain}>Play again</Button>
    </div>
  );
}

/** Runs five words and counts the ones got without a mistake. */
function useRounds(theme: Theme, onStar: (word: string) => void) {
  const [words, setWords] = useState(() => shuffled(theme.words).slice(0, ROUNDS));
  const [at, setAt] = useState(0);
  const [right, setRight] = useState(0);
  return {
    word: words[at] as KidWord | undefined,
    at,
    right,
    done(clean: boolean) {
      if (clean) {
        onStar(words[at].word);
        setRight((n) => n + 1);
      }
      setAt((n) => n + 1);
    },
    again() {
      setWords(shuffled(theme.words).slice(0, ROUNDS));
      setAt(0);
      setRight(0);
    },
  };
}

export function FindIt({ theme, choices, onStar }: { theme: Theme; choices: number; onStar: (word: string) => void }) {
  const round = useRounds(theme, onStar);
  const { word } = round;
  const [options, setOptions] = useState<KidWord[]>([]);
  const [wrong, setWrong] = useState<string[]>([]);

  useEffect(() => {
    if (!word) return;
    setOptions(shuffled([word, ...shuffled(theme.words.filter((w) => w.word !== word.word)).slice(0, choices - 1)]));
    setWrong([]);
    say(`Find the ${word.word}`);
  }, [word, theme, choices]);

  if (!word) return <Finished right={round.right} onAgain={round.again} />;

  function pick(o: KidWord) {
    if (o.word === word!.word) {
      say('Yes!');
      round.done(wrong.length === 0);
    } else {
      setWrong([...wrong, o.word]);
      say(`That is ${o.word}. Find the ${word!.word}`);
    }
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <button onClick={() => say(`Find the ${word.word}`)} className="flex items-center gap-2 text-2xl font-bold text-ink-900">
        <Volume2 size={24} /> Find the {word.word}
      </button>
      <div className="grid grid-cols-2 gap-3 w-full max-w-sm">
        {options.map((o) => (
          <button key={o.word} onClick={() => pick(o)} disabled={wrong.includes(o.word)} aria-label={o.word} className={cn(tile, 'aspect-square text-7xl disabled:opacity-30')}>
            {o.picture}
          </button>
        ))}
      </div>
      <p className="text-xs text-ink-500">{round.at + 1} of {ROUNDS}</p>
    </div>
  );
}

export function SpellIt({ theme, longest, onStar }: { theme: Theme; longest: number; onStar: (word: string) => void }) {
  const fitting = { ...theme, words: theme.words.filter((w) => w.word.length <= longest) };
  const round = useRounds(fitting, onStar);
  const { word } = round;
  const [letters, setLetters] = useState<string[]>([]);
  const [used, setUsed] = useState<number[]>([]);
  const [slipped, setSlipped] = useState(false);

  useEffect(() => {
    if (!word) return;
    setLetters(scramble(word.word));
    setUsed([]);
    setSlipped(false);
    say(word.word);
  }, [word]);

  if (!word) return <Finished right={round.right} onAgain={round.again} />;

  function tap(i: number) {
    if (letters[i] !== word!.word[used.length]) {
      setSlipped(true);
      say('Try another letter');
      return;
    }
    const next = [...used, i];
    if (next.length === word!.word.length) {
      say(`${word!.word}. Well done!`);
      round.done(!slipped);
    } else {
      setUsed(next);
      say(letters[i]);
    }
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <button onClick={() => say(word.word)} aria-label="Hear the word" className="flex flex-col items-center gap-1">
        <span className="text-7xl">{word.picture}</span>
        <Volume2 size={22} className="text-ink-500" />
      </button>
      <p className="text-4xl font-bold tracking-[0.35em] text-ink-900" aria-live="polite">
        {[...word.word].map((_, i) => (i < used.length ? word.word[i] : '_')).join('')}
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        {letters.map((l, i) => (
          <button key={i} onClick={() => tap(i)} disabled={used.includes(i)} className={cn(tile, 'w-14 h-14 text-3xl font-bold text-ink-900 disabled:opacity-25')}>
            {l}
          </button>
        ))}
      </div>
      <p className="text-xs text-ink-500">{round.at + 1} of {ROUNDS}</p>
    </div>
  );
}
