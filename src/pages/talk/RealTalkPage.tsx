import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PlusRow } from '../../components/PlusRow';
import { Button } from '../../components/ui/Button';
import { shuffled } from '../../lib/shuffle';
import { MOMENTS, type Moment, type Option } from '../../lib/realLife/realTalk';
import { cn } from '../../lib/utils';
import { card, DailyPage, ShareButton } from './DailyPage';

export function RealTalkPage() {
  return (
    <DailyPage title="Real Talk" intro="Someone says something. Choose your reply and see how they take it." items={MOMENTS}>
      {(moment, plus) => <Play moment={moment} plus={plus} />}
    </DailyPage>
  );
}

const total = (picks: Option[], key: 'polite' | 'clear' | 'english') => picks.reduce((sum, p) => sum + p[key], 0);

function Play({ moment, plus }: { moment: Moment; plus: boolean }) {
  const navigate = useNavigate();
  const [orders, setOrders] = useState(() => moment.turns.map((t) => shuffled(t.options)));
  const [picks, setPicks] = useState<Option[]>([]);
  const done = picks.length === moment.turns.length;
  const scores = [
    ['Politeness', total(picks, 'polite')],
    ['Clarity', total(picks, 'clear')],
    ['English', total(picks, 'english')],
  ] as const;
  const score = scores.reduce((sum, [, n]) => sum + n, 0);
  const max = moment.turns.length * 6;

  function restart() {
    setPicks([]);
    setOrders(moment.turns.map((t) => shuffled(t.options)));
  }

  return (
    <>
      <p className="text-sm text-ink-900">{moment.setting}</p>
      <ul className="flex flex-col gap-3" aria-live="polite">
        {moment.turns.slice(0, picks.length + 1).map((turn, i) => (
          <li key={turn.says} className="flex flex-col gap-3">
            <Bubble who={moment.who} text={turn.says} />
            {picks[i] && (
              <>
                <Bubble mine text={picks[i].text} />
                <Bubble who={moment.who} text={picks[i].reaction} />
                <p className="text-xs text-ink-500 leading-5">{picks[i].why}</p>
              </>
            )}
          </li>
        ))}
      </ul>

      {!done ? (
        <ul className="flex flex-col gap-2" aria-label="Choose your reply">
          {orders[picks.length].map((option) => (
            <li key={option.text}>
              <button onClick={() => setPicks([...picks, option])} className={cn(card, 'w-full text-left text-sm text-ink-900 leading-6')}>
                {option.text}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <>
          <section className={cn(card, 'flex flex-col gap-3')} aria-label="Your result">
            <p className="text-sm font-semibold text-ink-900">
              {score >= max - 2 ? 'You handled that well.' : score >= max * 0.6 ? 'Not bad at all.' : 'That got a bit awkward.'}
            </p>
            <p className="font-display text-display font-bold text-ink-900 tabular-nums">{score}/{max}</p>
            <dl className="grid grid-cols-3 gap-2">
              {scores.map(([label, n]) => (
                <div key={label}>
                  <dt className="text-xs text-ink-500">{label}</dt>
                  <dd className="text-sm font-semibold text-ink-900 tabular-nums">{n}/{moment.turns.length * 2}</dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-wrap gap-2">
              <ShareButton text={`I scored ${score}/${max} on "${moment.title}" in Curi's Real Talk. Can you beat it?`} />
              <Button variant="secondary" onClick={restart}>Play again</Button>
            </div>
          </section>
          {plus ? (
            <Button onClick={() => navigate('/talk', { state: { situation: moment.practise } })}>Practise this with Curi</Button>
          ) : (
            <PlusRow title="Practise this with Curi" body="Say it in your own words, as a real conversation." />
          )}
        </>
      )}
    </>
  );
}

function Bubble({ who, text, mine }: { who?: string; text: string; mine?: boolean }) {
  return (
    <div className={cn('flex flex-col gap-1 max-w-[85%]', mine ? 'self-end items-end' : 'self-start items-start')}>
      {who && <span className="text-xs text-ink-500">{who}</span>}
      <p className={cn('rounded-card px-4 py-2.5 text-sm leading-6 text-ink-900', mine ? 'bg-ember-50' : 'bg-surface border border-line')}>
        {text}
      </p>
    </div>
  );
}
