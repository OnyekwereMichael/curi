import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PlusBadge } from '../PlusBadge';
import { FACT, NARRATION_URL } from '../../lib/storyVideo';

/**
 * What a free (non-Plus) user sees on /stories: no animated scenes, no interaction — just the
 * narration played straight through, plus the fact itself. Nothing paywalled is hidden here;
 * this is the real free allowance (see the paid-plans doc: "Free users get audio-only story mode").
 */
export function AudioOnlyStory() {
  const navigate = useNavigate();

  return (
    <div className="page-skin py-5 w-full flex flex-col gap-8 font-ui">
      <div>
        <h1 className="font-display text-display font-bold text-ink-900">Stories</h1>
        <p className="mt-1 text-sm text-ink-500 leading-6 max-w-xl">
          Any fact, told as a 45-second story you'll want to finish. Audio-only mode — the fact is always said out loud.
        </p>
      </div>

      <div className="rounded-card bg-surface border border-line shadow-card p-6 flex flex-col gap-5 max-w-lg">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-ink-500">Today's fact · {FACT.topic}</p>
          <h2 className="mt-2 font-display text-title font-bold text-ink-900 leading-snug">{FACT.statement}</h2>
          <p className="mt-2 text-sm text-ink-500 leading-6">{FACT.detail}</p>
        </div>

        <audio controls className="w-full" src={NARRATION_URL}>
          Your browser doesn't support inline audio playback.
        </audio>

        <div className="rounded-card bg-gold-50 border border-gold-500/30 p-4 flex items-start gap-3">
          <PlusBadge />
          <div className="flex-1">
            <p className="text-sm font-semibold text-ink-900">Unlock the full story experience</p>
            <p className="mt-0.5 text-xs text-ink-500 leading-5">
              Curi Plus members get animated scenes, a character you can tap, and the full Stories library.
            </p>
          </div>
          <button
            onClick={() => navigate('/membership')}
            className="flex items-center gap-1 text-sm font-semibold text-ember-600 hover:text-ember-700 flex-shrink-0 self-center"
          >
            Upgrade <ArrowRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
