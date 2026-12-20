import '../page-skin.css';
import { useState } from 'react';
import { Check, Lock, Sparkles } from 'lucide-react';
import { Button } from '../ui/Button';
import { useToast } from '../ui/Toast';
import { SCENE_COMPONENTS } from './StoryScenes';
import { formatNaira, STORIES_PRICE_NGN } from '../../lib/storiesConfig';
import { startStoriesCheckout } from '../../services/storiesAccess';

const PERKS = [
  'Stories told with a real narrator, a gentle score and a character you can tap',
  'Guess the answer before it is revealed, then lock it in with a quick check',
  'The fact is always spoken, shown on screen and repeated, so you never miss it',
];

/** What a non-member sees at /stories: a locked first frame and one clear way in. */
export function StoriesPaywall({ error, onRetry }: { error: string | null; onRetry: () => void }) {
  const { toast } = useToast();
  const [paying, setPaying] = useState(false);
  const Hook = SCENE_COMPONENTS.hook;

  const subscribe = async () => {
    setPaying(true);
    try {
      window.location.assign(await startStoriesCheckout());
    } catch (e) {
      toast.error('We could not start your payment', (e as Error).message);
      setPaying(false);
    }
  };

  return (
    <div className="page-skin py-5 w-full flex flex-col gap-8 font-ui">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="font-display text-display font-bold text-ink-900">Stories</h1>
          <span className="inline-flex items-center gap-1 rounded-full bg-gold-50 text-gold-700 text-[11px] font-bold uppercase tracking-wider px-2.5 py-1">
            <Sparkles size={12} /> Premium
          </span>
        </div>
        <p className="mt-1 text-sm text-ink-500 leading-6 max-w-xl">Any fact, told as a story you’ll want to finish.</p>
      </div>

      <section className="grid gap-8 lg:grid-cols-[340px_1fr] items-start" aria-label="Subscribe to Stories">
        {/* locked first frame */}
        <div className="relative w-full max-w-[340px] mx-auto aspect-[9/16] overflow-hidden rounded-sheet bg-night shadow-raised ring-1 ring-ink-900/10" aria-hidden="true">
          <div className="absolute inset-0 scale-105 blur-[3px] brightness-75">
            <Hook />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/30" />
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-center px-8">
            <span className="w-16 h-16 rounded-full bg-cream/95 text-night flex items-center justify-center shadow-raised">
              <Lock size={26} />
            </span>
            <p className="font-display font-bold text-xl text-cream leading-tight">Pip’s Reef Check-up</p>
            <p className="text-xs text-cream/80">Subscribe to watch</p>
          </div>
        </div>

        {/* offer */}
        <div className="flex flex-col gap-5 max-w-lg">
          <div className="rounded-card bg-surface border border-line shadow-card p-6">
            <p className="text-xs font-bold uppercase tracking-wider text-ink-500">Stories</p>
            <p className="mt-2 flex items-baseline gap-1.5">
              <span className="font-display font-bold text-display text-ink-900">{formatNaira(STORIES_PRICE_NGN)}</span>
              <span className="text-sm text-ink-500">/ month</span>
            </p>
            <p className="mt-1 text-sm text-ink-500">Renews monthly. Cancel any time and keep access until the month you paid for ends.</p>

            <ul className="mt-5 flex flex-col gap-3">
              {PERKS.map((p) => (
                <li key={p} className="flex items-start gap-2.5 text-sm text-ink-900 leading-6">
                  <Check size={18} className="text-moss-600 mt-0.5 shrink-0" strokeWidth={2.5} />
                  {p}
                </li>
              ))}
            </ul>

            <Button className="mt-6 w-full" onClick={subscribe} isLoading={paying}>
              {paying ? 'Taking you to payment' : `Subscribe for ${formatNaira(STORIES_PRICE_NGN)} a month`}
            </Button>
            <p className="mt-3 text-center text-xs text-ink-500">Secure payment by Paystack. Pay by card or bank transfer where available.</p>
          </div>

          {error && (
            <div role="alert" className="rounded-card border border-ember-500/40 bg-ember-50 p-4 text-sm text-ink-900 flex items-center justify-between gap-3">
              <span>{error}</span>
              <button onClick={onRetry} className="font-semibold text-ember-700 underline underline-offset-2 shrink-0">
                Try again
              </button>
            </div>
          )}

          <button onClick={onRetry} className="self-start text-sm text-ink-500 hover:text-ink-900 underline underline-offset-4">
            Already paid? Refresh my access
          </button>
        </div>
      </section>
    </div>
  );
}
