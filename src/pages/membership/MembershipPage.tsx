import { useState } from 'react';
import { Check, BookOpenText, Brain, Shield, WifiOff } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { Button } from '../../components/ui/Button';
import { PlusBadge } from '../../components/PlusBadge';
import { useToast } from '../../components/ui/Toast';
import { usePlanAccess } from '../../hooks/usePlanAccess';
import { openPlanBilling, startPlanCheckout, startPlusTrial } from '../../services/planAccess';
import { formatNaira, PLUS_PRICES, PLUS_PRICE_LABELS, type BillingInterval } from '../../lib/planConfig';
import { Skeleton } from '../../components/ui/Skeleton';
import { cn } from '../../lib/utils';

const PERKS = [
  { icon: Brain, title: 'AI sentence coach', body: '10 checks a day instead of 3 — write your own sentence, get feedback and a more natural rephrasing.' },
  { icon: BookOpenText, title: 'Full Stories', body: 'The complete animated story experience, not just audio.' },
  { icon: Shield, title: 'Bigger Streak Guard', body: '5 shields instead of 2, plus one streak repair a month even if you run out.' },
  { icon: WifiOff, title: 'Offline mode', body: "Download today's word, fact and story on Wi-Fi, use them with no connection." },
];

const PAYABLE_INTERVALS: BillingInterval[] = ['monthly', 'quarterly', 'yearly'];

const dateLabel = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });

export function MembershipPage() {
  const { access, loading, refresh } = usePlanAccess();
  const { toast } = useToast();
  const [busyAction, setBusyAction] = useState<string | null>(null);

  async function buy(interval: BillingInterval) {
    setBusyAction(interval);
    try {
      window.location.assign(await startPlanCheckout(interval));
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
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-display font-bold text-ink-900">Curi Plus</h1>
            <PlusBadge />
          </div>
          <p className="mt-1 text-sm text-ink-500 leading-6">
            Everything in Curi, plus four things that make daily learning stick.
          </p>
        </div>

        {loading ? (
          <Skeleton className="h-64 w-full" />
        ) : (
          <>
            <ul className="grid sm:grid-cols-2 gap-4">
              {PERKS.map(({ icon: Icon, title, body }) => (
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

            {access.active ? (
              <div className="rounded-card bg-moss-50 border border-moss-600/20 p-5 flex flex-col gap-3">
                <p className="font-semibold text-ink-900">
                  {access.status === 'admin'
                    ? "You're Plus as an admin."
                    : access.status === 'trialing' && access.trialEndsAt
                      ? `Your free trial ends ${dateLabel(access.trialEndsAt)}.`
                      : access.status === 'past_due'
                        ? 'Your last payment did not go through. Update your card to keep access.'
                        : access.renews && access.periodEnd
                          ? `Renews on ${dateLabel(access.periodEnd)}.`
                          : access.periodEnd
                            ? `Your membership ends ${dateLabel(access.periodEnd)}.`
                            : "You're a Plus member."}
                </p>
                {access.status === 'trialing' ? (
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    {PAYABLE_INTERVALS.map((interval) => (
                      <Button
                        key={interval}
                        variant="secondary"
                        onClick={() => buy(interval)}
                        isLoading={busyAction === interval}
                        disabled={!!busyAction}
                        className="flex-col h-auto py-3"
                      >
                        <span className="font-bold">{formatNaira(PLUS_PRICES[interval])}</span>
                        <span className="text-xs font-normal text-ink-500">{PLUS_PRICE_LABELS[interval]}</span>
                      </Button>
                    ))}
                  </div>
                ) : access.status !== 'admin' ? (
                  <Button onClick={manage} isLoading={busyAction === 'manage'} disabled={!!busyAction} className="w-full sm:w-auto">
                    Manage membership
                  </Button>
                ) : null}
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {access.trialEligible && (
                  <Button onClick={tryTrial} isLoading={busyAction === 'trial'} disabled={!!busyAction} className="w-full">
                    Try Plus free for 7 days — no card needed
                  </Button>
                )}

                <div className="grid gap-3 sm:grid-cols-3">
                  {PAYABLE_INTERVALS.map((interval) => (
                    <button
                      key={interval}
                      onClick={() => buy(interval)}
                      disabled={!!busyAction}
                      className={cn(
                        'rounded-card border p-4 text-left transition-colors disabled:opacity-60',
                        interval === 'yearly' ? 'border-ember-500/40 bg-ember-50' : 'border-line bg-surface hover:border-line-strong'
                      )}
                    >
                      <p className="text-xs font-bold uppercase tracking-wider text-ink-500">{PLUS_PRICE_LABELS[interval]}</p>
                      <p className="mt-1 font-display text-title font-bold text-ink-900">
                        {busyAction === interval ? '…' : formatNaira(PLUS_PRICES[interval])}
                      </p>
                    </button>
                  ))}
                </div>

                <StudentCard busy={busyAction === 'student_monthly'} onBuy={() => buy('student_monthly')} disabled={!!busyAction} />

                <p className="text-center text-xs text-ink-500">Secure payment by Paystack. Pay by card or bank transfer where available.</p>
              </div>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}

function StudentCard({ busy, onBuy, disabled }: { busy: boolean; onBuy: () => void; disabled: boolean }) {
  return (
    <div className="rounded-card border border-line bg-surface p-4 flex items-center justify-between gap-3">
      <div>
        <p className="text-sm font-semibold text-ink-900">Student price</p>
        <p className="text-xs text-ink-500">{formatNaira(PLUS_PRICES.student_monthly)}/month — needs verification first</p>
      </div>
      <button
        onClick={onBuy}
        disabled={disabled}
        className="flex items-center gap-1.5 text-sm font-semibold text-ember-600 hover:text-ember-700 disabled:opacity-60 flex-shrink-0"
      >
        {busy ? 'Checking…' : <><Check size={14} /> Verify</>}
      </button>
    </div>
  );
}
