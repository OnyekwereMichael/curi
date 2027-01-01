import { useState, type ReactNode } from 'react';
import { cn } from '../lib/utils';
import { shuffled } from '../lib/shuffle';
import type { Row } from '../lib/exam/bank';

/**
 * One multiple-choice question. With `reveal`, the right answer and the reason show once
 * something is chosen; without it (a timed paper), the choice can still be changed.
 * Give it a key per question, so the options are reshuffled only for a new one.
 */
export function QuestionCard({ row, heading, hint, chosen, onChoose, reveal, children, options: order }: {
  row: Row;
  heading: string;
  hint?: string;
  chosen: string | undefined;
  onChoose: (option: string) => void;
  reveal: boolean;
  children?: ReactNode;
  /** Pass to keep the same order when a question is returned to. */
  options?: string[];
}) {
  const [ask, answer, w1, w2, w3, why] = row;
  const [options] = useState(() => order ?? shuffled([answer, w1, w2, w3]));
  const shown = reveal && chosen !== undefined;

  return (
    <section className="rounded-card bg-surface border border-line shadow-card p-4 flex flex-col gap-3" aria-label="Question">
      <p className="text-xs font-bold uppercase tracking-wider text-ink-500">{heading}</p>
      {hint && <p className="text-xs text-ink-500">{hint}</p>}
      <p className="text-sm font-semibold text-ink-900 leading-6">{ask}</p>
      {options.map((option) => (
        <button
          key={option}
          disabled={shown}
          aria-pressed={option === chosen}
          onClick={() => onChoose(option)}
          className={cn(
            'w-full text-left rounded-control border px-4 py-2.5 text-sm leading-6 text-ink-900',
            shown
              ? option === answer ? 'bg-surface border-moss-600' : option === chosen ? 'bg-ember-50 border-ember-500' : 'bg-paper border-line'
              : option === chosen ? 'bg-ember-50 border-ember-500' : 'bg-paper border-line-strong',
          )}
        >
          {option}
        </button>
      ))}
      {shown && (
        <div role="status" className="flex flex-col gap-1">
          <p className={cn('text-sm font-semibold', chosen === answer ? 'text-moss-600' : 'text-ink-900')}>
            {chosen === answer ? "That's right." : `Not quite. The answer is: ${answer}`}
          </p>
          <p className="text-xs text-ink-500">{why}</p>
        </div>
      )}
      {children}
    </section>
  );
}
