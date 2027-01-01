import { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { ROUNDS, type Round } from '../../lib/realLife/blunders';
import { cn } from '../../lib/utils';
import { card, DailyPage, ShareButton } from './DailyPage';

const SECONDS = 40;

export function BlunderPage() {
  return (
    <DailyPage title="Spot the Blunder" intro="Some messages in this chat have a mistake. Tap them before time runs out." items={ROUNDS}>
      {(round) => <Play round={round} />}
    </DailyPage>
  );
}

function Play({ round }: { round: Round }) {
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [left, setLeft] = useState(SECONDS);
  const [picked, setPicked] = useState<number[]>([]);
  const done = finished || left === 0;

  useEffect(() => {
    if (!started || done) return;
    const timer = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(timer);
  }, [started, done, left]);

  const mistakes = round.lines.filter((l) => l.fix).length;
  const caught = picked.filter((i) => round.lines[i].fix).length;
  const wrong = picked.length - caught;
  const seconds = SECONDS - left;

  function restart() {
    setStarted(false);
    setFinished(false);
    setLeft(SECONDS);
    setPicked([]);
  }

  if (!started) {
    return (
      <div className={cn(card, 'flex flex-col items-start gap-3')}>
        <p className="text-sm text-ink-900">{round.lines.length} messages, {SECONDS} seconds. Some are wrong.</p>
        <Button onClick={() => setStarted(true)}>Start</Button>
      </div>
    );
  }

  return (
    <>
      {!done && (
        <div className="flex items-center justify-between text-xs text-ink-500">
          <span>{picked.length} tapped</span>
          <span className="tabular-nums font-semibold text-ink-900" role="timer">{left}s</span>
        </div>
      )}
      <ul className="flex flex-col gap-2">
        {round.lines.map((line, i) => {
          const on = picked.includes(i);
          return (
            <li key={line.text}>
              <button
                disabled={done}
                aria-pressed={on}
                onClick={() => setPicked(on ? picked.filter((p) => p !== i) : [...picked, i])}
                className={cn(
                  'w-full text-left rounded-card border px-4 py-2.5',
                  !done && (on ? 'bg-ember-50 border-ember-500' : 'bg-surface border-line'),
                  done && (line.fix ? 'bg-ember-50 border-line' : 'bg-surface border-line'),
                )}
              >
                <span className="block text-xs text-ink-500">{line.who}</span>
                <span className={cn('block text-sm leading-6 text-ink-900', done && line.fix && 'line-through text-ink-500')}>{line.text}</span>
                {done && line.fix && (
                  <>
                    <span className="block text-sm leading-6 font-semibold text-ink-900">{line.fix}</span>
                    <span className="block text-xs text-ink-500">{line.why}</span>
                    <span className={cn('mt-1 flex items-center gap-1 text-xs font-semibold', on ? 'text-moss-600' : 'text-ink-500')}>
                      {on ? <Check size={13} /> : <X size={13} />} {on ? 'You caught it' : 'You missed it'}
                    </span>
                  </>
                )}
                {done && !line.fix && on && <span className="mt-1 block text-xs font-semibold text-ink-500">This one was correct</span>}
              </button>
            </li>
          );
        })}
      </ul>

      {done ? (
        <section className={cn(card, 'flex flex-col gap-3')} aria-label="Your result">
          <p className="font-display text-display font-bold text-ink-900 tabular-nums">{caught}/{mistakes}</p>
          <p className="text-sm text-ink-900">
            {caught === mistakes && !wrong ? `All caught in ${seconds} seconds.` : `Mistakes caught.${wrong ? ` Wrong taps: ${wrong}.` : ''}`}
          </p>
          <div className="flex flex-wrap gap-2">
            <ShareButton text={`I caught ${caught} of ${mistakes} blunders in ${seconds} seconds on Curi. Can you beat it?`} />
            <Button variant="secondary" onClick={restart}>Play again</Button>
          </div>
        </section>
      ) : (
        <Button onClick={() => setFinished(true)}>Check my answers</Button>
      )}
    </>
  );
}
