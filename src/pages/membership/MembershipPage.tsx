import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, BookOpenText, MessagesSquare, GraduationCap, Search, CalendarDays, Camera, Library, ScrollText, Users, Lightbulb, ClipboardCheck, Baby } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { Button } from '../../components/ui/Button';
import { PlusBadge } from '../../components/PlusBadge';
import { useToast } from '../../components/ui/Toast';
import { usePlanAccess } from '../../hooks/usePlanAccess';
import { openPlanBilling, startPlanCheckout, startPlusTrial } from '../../services/planAccess';
import { formatNaira, PLAN_PRICES, PRICE_LABELS, TIER_RANK, type BillingInterval, type Tier } from '../../lib/planConfig';
import { Skeleton } from '../../components/ui/Skeleton';
import { cn } from '../../lib/utils';

const PERKS = [
  { icon: MessagesSquare, title: 'Talk with Curi', body: '3 conversations a day instead of 1 a week, practise your own real situation, and replay earlier Real Talk and Spot the Blunder games.' },
  { icon: BookOpenText, title: 'Goal Packs', body: '30 days of words and ready-made lines for an interview, campus, work or a speech, with a scored challenge.' },
  { icon: GraduationCap, title: 'Exam Drill', body: 'Ten exam-style English questions every day instead of once a week, each one explained.' },
  { icon: Search, title: 'Curi Mysteries', body: 'A detective story you solve by asking the right way. The first case is free; Plus opens the rest.' },
];

const PRO_PERKS = [
  { icon: CalendarDays, title: 'My Study Plan', body: 'Set a goal and a date, and Curi tells you what to practise each day.' },
  { icon: Camera, title: 'Snap & Understand', body: 'Photograph your notes to have them explained, quizzed and turned into flashcards. Up to 5 pages a day.' },
  { icon: Library, title: 'Reading Room', body: 'Stories and ideas a chapter at a time, with audio, simple summaries and questions.' },
  { icon: ScrollText, title: 'JAMB English prep', body: 'Lessons, timed papers, a report on your weak areas and a Curi certificate.' },
];

const MAX_PERKS = [
  { icon: Users, title: 'Four seats', body: 'Up to four people, each with their own account and streak. Daily AI limits are shared.' },
  { icon: Baby, title: 'Curi Kids', body: 'Picture words, games and letter tracing for ages 6 to 12, with parent progress and time limits.' },
  { icon: Lightbulb, title: 'Curi Tutor', body: 'An AI teacher for any school subject, step by step. Up to 20 questions a day.' },
  { icon: ClipboardCheck, title: 'All-Subject Exam Centre', body: 'Timed mock exams in Maths, Biology, Economics and Government, with your weak topics.' },
];

const COPY: Record<Tier, { name: string; line: string; perks: typeof PERKS }> = {
  plus: { name: 'Curi Plus', line: 'Everything in Curi, plus four things that make daily learning stick.', perks: PERKS },
  pro: { name: 'Curi Pro', line: 'Everything in Plus, with 6 conversations a day, and four things that help you study for a result.', perks: PRO_PERKS },
  max: { name: 'Curi Max', line: 'Everything in Pro for up to four people, plus help with every school subject.', perks: MAX_PERKS },
};

const PAYABLE_INTERVALS: BillingInterval[] = ['monthly', 'quarterly', 'yearly'];

const dateLabel = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });

export function MembershipPage() {
  const { access, loading, refresh } = usePlanAccess();
  const { toast } = useToast();
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [params] = useSearchParams();
  const [picked, setPicked] = useState<Tier | null>(null);
  // Until one is picked, show the plan they asked for or already have.
  const asked = params.get('plan');
  const tier: Tier = picked ?? (asked === 'pro' || asked === 'max' ? asked : (access.active && access.plan) || 'plus');
  const { name, line, perks } = COPY[tier];
  const isAdmin = access.status === 'admin';
  const hasThis = access.active && (isAdmin || access.plan === tier);
  const inMax = access.active && (isAdmin || access.plan === 'max');
  // A family seat is paid for by someone else, so there is nothing to buy or manage here.
  const onFamilySeat = access.active && access.status === 'family';
  const held = access.active && !isAdmin ? access.plan : null;
  const hasHigher = !!held && TIER_RANK[held] > TIER_RANK[tier];
  const upgrading = !!held && TIER_RANK[held] < TIER_RANK[tier];

  async function buy(interval: BillingInterval) {
    setBusyAction(interval);
    try {
      window.location.assign(await startPlanCheckout(tier, interval));
    } catch (e) {
      toast.error('We could not start your payment', (e as Error).message);
      setBusyAction(null);
    }
  }

  async function tryTrial() {
    setBusyAction('trial');
    try {
      await startPlusTrial();
      await refresh();
    } catch (e) {
      toast.error('We could not start your trial', (e as Error).message);
    } finally {
      setBusyAction(null);
    }
  }

  async function manage() {
    setBusyAction('manage');
    try {
      window.location.assign(await openPlanBilling());
    } catch (e) {
      toast.error('We could not open your billing page', (e as Error).message);
      setBusyAction(null);
    }
  }

  return (
    <AppShell title="Membership">
      <div className="py-5 w-full flex flex-col gap-8 font-ui max-w-2xl mx-auto">
        {inMax && (
          <Link to="/family" className="rounded-card bg-surface border border-line p-4 text-sm font-semibold text-ink-900">
            Your family seats →
          </Link>
        )}

        <div className="flex gap-2" role="tablist" aria-label="Plan">
          {(Object.keys(COPY) as Tier[]).map((key) => (
            <button
              key={key}
              role="tab"
              aria-selected={tier === key}
              onClick={() => setPicked(key)}
              className={cn('rounded-control border px-4 py-2 text-sm font-semibold text-ink-900', tier === key ? 'bg-ember-50 border-ember-500' : 'bg-surface border-line')}
            >
              {COPY[key].name}
            </button>
          ))}
        </div>

        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-display font-bold text-ink-900">{name}</h1>
            <PlusBadge label={tier === 'pro' ? 'Pro' : tier === 'max' ? 'Max' : undefined} />
          </div>
          <p className="mt-1 text-sm text-ink-500 leading-6">{line}</p>
        </div>

        {loading ? (
          <Skeleton className="h-64 w-full" />
        ) : (
          <>
            <ul className="grid sm:grid-cols-2 gap-4">
              {perks.map(({ icon: Icon, title, body }) => (
                <li key={title} className="rounded-card bg-surface border border-line shadow-card p-4 flex gap-3">
                  <span className="w-9 h-9 rounded-full bg-ember-50 text-ember-600 flex items-center justify-center flex-shrink-0">
                    <Icon size={18} />
                  </span>
                  <div>
                    <p className="font-semibold text-ink-900 text-sm">{title}</p>
                    <p className="text-xs text-ink-500 mt-0.5 leading-5">{body}</p>
                  </div>
                </li>
              ))}
            </ul>

            {onFamilySeat ? (
              <p className="rounded-card bg-moss-50 border border-moss-600/20 p-5 text-sm text-ink-900">
                You're on a family's Curi Max, which includes all of this.
              </p>
            ) : hasThis ? (
              <div className="rounded-card bg-moss-50 border border-moss-600/20 p-5 flex flex-col gap-3">
                <p className="font-semibold text-ink-900">
                  {isAdmin
                    ? "You have every plan as an admin."
                    : access.status === 'trialing' && access.trialEndsAt
                      ? `Your free trial ends ${dateLabel(access.trialEndsAt)}.`
                      : access.status === 'past_due'
                        ? 'Your last payment did not go through. Update your card to keep access.'
                        : access.renews && access.periodEnd
                          ? `Renews on ${dateLabel(access.periodEnd)}.`
                          : access.periodEnd
                            ? `Your membership ends ${dateLabel(access.periodEnd)}.`
                            : "You're a member."}
                </p>
                {access.status === 'trialing' ? (
                  <Prices tier={tier} busy={busyAction} onBuy={buy} />
                ) : !isAdmin ? (
                  <Button onClick={manage} isLoading={busyAction === 'manage'} disabled={!!busyAction} className="w-full sm:w-auto">
                    Manage membership
                  </Button>
                ) : null}
              </div>
            ) : hasHigher ? (
              <p className="rounded-card bg-moss-50 border border-moss-600/20 p-5 text-sm text-ink-900">
                You have {COPY[held!].name}, which includes everything in {name}.
              </p>
            ) : (
              <div className="flex flex-col gap-4">
                {upgrading && (
                  <p className="rounded-control bg-ember-50 px-4 py-2.5 text-sm text-ink-900">
                    {name} starts as soon as you pay and your {COPY[held!].name} renewal stops. Unused days are not refunded.
                  </p>
                )}
                {tier === 'plus' && access.trialEligible && (
                  <Button onClick={tryTrial} isLoading={busyAction === 'trial'} disabled={!!busyAction} className="w-full">
                    Try Plus free for 7 days — no card needed
                  </Button>
                )}

                <Prices tier={tier} busy={busyAction} onBuy={buy} />

                {PLAN_PRICES[tier].student_monthly !== null && (
                <div className="rounded-card border border-line bg-surface p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-ink-900">Student price</p>
                    <p className="text-xs text-ink-500">{formatNaira(PLAN_PRICES[tier].student_monthly!)}/month — needs verification first</p>
                  </div>
                  <button
                    onClick={() => buy('student_monthly')}
                    disabled={!!busyAction}
                    className="flex items-center gap-1.5 text-sm font-semibold text-ember-600 hover:text-ember-700 disabled:opacity-60 flex-shrink-0"
                  >
                    {busyAction === 'student_monthly' ? 'Checking…' : <><Check size={14} /> Verify</>}
                  </button>
                </div>
                )}

                <p className="text-center text-xs text-ink-500">Secure card payment by Paystack. Plans renew until you cancel.</p>
              </div>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}

function Prices({ tier, busy, onBuy }: { tier: Tier; busy: string | null; onBuy: (interval: BillingInterval) => void }) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {PAYABLE_INTERVALS.map((interval) => (
        <button
          key={interval}
          onClick={() => onBuy(interval)}
          disabled={!!busy}
          className={cn(
            'rounded-card border p-4 text-left transition-colors disabled:opacity-60',
            interval === 'yearly' ? 'border-ember-500/40 bg-ember-50' : 'border-line bg-surface hover:border-line-strong',
          )}
        >
          <p className="text-xs font-bold uppercase tracking-wider text-ink-500">{PRICE_LABELS[interval]}</p>
          <p className="mt-1 font-display text-title font-bold text-ink-900">
            {busy === interval ? '…' : formatNaira(PLAN_PRICES[tier][interval]!)}
          </p>
        </button>
      ))}
    </div>
  );
}
