import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, PenLine, X } from 'lucide-react';
import { Button } from './ui/Button';
import { PlusBadge } from './PlusBadge';
import { usePlanAccess } from '../hooks/usePlanAccess';
import { checkSentence, SentenceCoachCapError, type SentenceCoachResult } from '../services/sentenceCoach';
import { shouldShowUpsell, markUpsellShown } from '../lib/upsellOnce';
import { cn } from '../lib/utils';

/** Curi Plus: write a sentence using the word you just learned, get it graded. */
export function SentenceCoachCard({ word, definition }: { word: string; definition?: string }) {
  const navigate = useNavigate();
  const { access, refresh } = usePlanAccess();
  const [sentence, setSentence] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<SentenceCoachResult | null>(null);
  const [capped, setCapped] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCheck() {
    if (!sentence.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const r = await checkSentence({ word, definition, sentence });
      setResult(r);
      void refresh(); // picks up the new usedToday count
    } catch (e) {
      if (e instanceof SentenceCoachCapError) {
        setCapped(true);
        if (shouldShowUpsell('ai-coach-cap')) markUpsellShown('ai-coach-cap');
      } else {
        setError(e instanceof Error ? e.message : 'Something went wrong.');
      }
    } finally {
      setBusy(false);
    }
  }

  const { usedToday, dailyLimit } = access.aiCoach;
  const outOfChecks = capped || usedToday >= dailyLimit;

  return (
    <div className="rounded-card bg-surface border border-line p-4 flex flex-col gap-3 font-ui">
      <div className="flex items-center justify-between">
        <p className="text-xs font-bold uppercase tracking-wider text-ink-500 flex items-center gap-1.5">
          <PenLine size={13} /> Try it in a sentence
        </p>
        <span className="text-xs text-ink-500 tabular-nums">{usedToday} of {dailyLimit} checks used today</span>
      </div>

      {result ? (
        <div className="flex flex-col gap-2">
          <p className={cn('flex items-center gap-1.5 text-sm font-semibold', result.correct ? 'text-moss-600' : 'text-ink-900')}>
            {result.correct ? <Check size={16} /> : <X size={16} />}
            {result.correct ? "That's right." : 'Not quite.'}
          </p>
          <p className="text-sm text-ink-500 leading-6">{result.feedback}</p>
          <p className="text-sm text-ink-900/80 italic border-l-2 border-ember-500 pl-3">"{result.rephrase}"</p>
          <button
            onClick={() => { setResult(null); setSentence(''); }}
            className="self-start text-xs font-semibold text-ember-600 hover:text-ember-700"
          >
            Try another sentence
          </button>
        </div>
      ) : outOfChecks ? (
        <div className="flex flex-col gap-2">
          <p className="text-sm text-ink-500">You've used all {dailyLimit} checks for today. They reset tomorrow.</p>
          {!access.active && (
            <button onClick={() => navigate('/membership')} className="self-start flex items-center gap-1.5 text-sm font-semibold text-ember-600 hover:text-ember-700">
              <PlusBadge /> gets 10 checks a day — upgrade
            </button>
          )}
        </div>
      ) : (
        <>
          <textarea
            value={sentence}
            onChange={(e) => setSentence(e.target.value)}
            placeholder={`Write a sentence using "${word}"…`}
            rows={2}
            maxLength={300}
            className="w-full bg-paper border border-line-strong rounded-control px-3 py-2 text-sm text-ink-900 placeholder:text-ink-500/60 focus:outline-none focus:ring-2 focus:ring-ink-900/10 resize-none"
          />
          {error && <p className="text-xs text-ember-600">{error}</p>}
          <Button onClick={handleCheck} isLoading={busy} disabled={!sentence.trim()} variant="secondary" className="self-start">
            Check my sentence
          </Button>
        </>
      )}
    </div>
  );
}
