import { useState } from 'react';
import { CircleCheck, Hand, Lightbulb, Sparkles } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { StoryPlayer } from '../../components/story/StoryPlayer';
import { StoriesPaywall } from '../../components/story/StoriesPaywall';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { Skeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../components/ui/Toast';
import { useStoriesAccess } from '../../hooks/useStoriesAccess';
import { openStoriesBilling, type StoriesAccess } from '../../services/storiesAccess';
import '../../components/page-skin.css';
import { FACT, STORY_STYLES } from '../../lib/storyVideo';


/** Story Mode (paid, ₦1,200/month): turn a fact into a story video. Members see the stories; everyone else sees the paywall. */
export function StoriesPage() {
  const { access, loading, error, refresh } = useStoriesAccess();

  return (
    <AppShell title="Stories">
      {loading ? (
        <div className="py-5 flex flex-col gap-6" aria-busy="true">
          <Skeleton className="h-10 w-48" />
          <div className="grid gap-8 lg:grid-cols-[340px_1fr]">
            <Skeleton className="aspect-[9/16] w-full max-w-[340px] rounded-sheet" />
            <Skeleton className="h-64 w-full max-w-lg" />
          </div>
        </div>
      ) : access.active ? (
        <StoriesContent access={access} />
      ) : (
        <StoriesPaywall error={error} onRetry={refresh} />
      )}
    </AppShell>
  );
}

const dateLabel = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });

function MembershipStrip({ access }: { access: StoriesAccess }) {
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  if (access.status === 'admin') return null;

  const manage = async () => {
    setBusy(true);
    try {
      window.location.assign(await openStoriesBilling());
    } catch (e) {
      toast.error('We could not open your billing page', (e as Error).message);
      setBusy(false);
    }
  };

  const line =
    access.status === 'past_due'
      ? 'Your last payment did not go through. Update your card to keep access.'
      : access.renews
        ? `Stories member. Renews on ${access.periodEnd ? dateLabel(access.periodEnd) : 'your next billing date'}.`
        : `Your subscription has ended. You can watch until ${access.periodEnd ? dateLabel(access.periodEnd) : 'the end of this period'}.`;

  return (
    <div className="mt-4 rounded-control bg-moss-50 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-sm">
      <span className="text-ink-900">{line}</span>
      <button onClick={manage} disabled={busy} className="font-semibold text-moss-700 underline underline-offset-2 disabled:opacity-60">
        {busy ? 'Opening…' : 'Manage'}
      </button>
    </div>
  );
}

function StoriesContent({ access }: { access: StoriesAccess }) {
  const [styleId, setStyleId] = useState<(typeof STORY_STYLES)[number]['id']>('adventure');
  const style = STORY_STYLES.find((s) => s.id === styleId)!;

  return (
      <div className="page-skin py-5 w-full flex flex-col gap-10 font-ui">
        {/* header */}
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-display font-bold text-ink-900">Stories</h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-gold-50 text-gold-700 text-[11px] font-bold uppercase tracking-wider px-2.5 py-1">
              <Sparkles size={12} /> Premium
            </span>
          </div>
          <p className="mt-1 text-sm text-ink-500 leading-6 max-w-xl">
            Any fact, told as a 45-second story you’ll want to finish. The fun is in the story. The fact is always said out loud and shown on screen.
          </p>
          <MembershipStrip access={access} />
        </div>

        {/* player + side panel */}
        <section className="grid gap-8 lg:grid-cols-[340px_1fr] items-start" aria-label="Preview">
          <StoryPlayer />

          <div className="flex flex-col gap-5">
            <div className="rounded-card bg-surface border border-line shadow-card p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-ink-500">Today’s fact · {FACT.topic}</p>
              <h3 className="mt-2 font-display text-title font-bold text-ink-900 leading-snug">{FACT.statement}</h3>
              <p className="mt-2 text-sm text-ink-500 leading-6">{FACT.detail}</p>
            </div>

            <div className="flex flex-col gap-3">
              <p className="text-xs font-bold uppercase tracking-wider text-ink-500">Story style</p>
              <SegmentedControl
                aria-label="Story style"
                value={styleId}
                onChange={setStyleId}
                options={STORY_STYLES.map((s) => ({ value: s.id, label: s.name }))}
              />
              <div className="rounded-card bg-surface border border-line p-4">
                <p className="font-semibold text-ink-900">{style.tagline}</p>
                <p className="mt-1 text-sm text-ink-500 leading-6">{style.tone}</p>
                <p className="mt-3 text-sm text-ink-900 leading-6 italic border-l-2 border-ember-500 pl-3">“{style.hookExample}”</p>
                {!style.playable && (
                  <p className="mt-3 text-xs font-semibold text-ink-500">
                    Only the Adventure cut is drawn for this preview. Comedy and Mystery follow the same six beats.
                  </p>
                )}
              </div>
            </div>

            <ul className="grid sm:grid-cols-3 gap-3 text-sm">
              {[
                { icon: Hand, t: 'Tap', d: 'Tap Pip, Rocco and Dr. Star. They answer back, and Pip’s eyes follow you.' },
                { icon: Lightbulb, t: 'Guess', d: 'Pick how many hearts before the answer is revealed.' },
                { icon: CircleCheck, t: 'Check', d: 'A one-question quiz at the end locks the fact in.' },
              ].map(({ icon: Icon, t, d }) => (
                <li key={t} className="rounded-card bg-moss-50 p-4">
                  <Icon size={18} className="text-moss-700" />
                  <p className="mt-2 font-semibold text-ink-900">{t}</p>
                  <p className="mt-0.5 text-ink-600 leading-5">{d}</p>
                </li>
              ))}
            </ul>

          </div>
        </section>
      </div>
  );
}
