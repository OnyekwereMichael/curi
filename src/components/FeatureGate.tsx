import { Lock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { usePlanAccess } from '../hooks/usePlanAccess';
import { feature, includes, TIER_NAMES, type FeatureId } from '../lib/features';
import { formatNaira, PLAN_PRICES } from '../lib/planConfig';
import { AppShell } from './AppShell';
import { PlusBadge } from './PlusBadge';
import { Button } from './ui/Button';
import { Skeleton } from './ui/Skeleton';

/** What someone sees when they open a feature their plan does not include. */
export function Locked({ id, note }: { id: FeatureId; note?: string }) {
  const navigate = useNavigate();
  const f = feature(id);
  const plan = TIER_NAMES[f.tier];
  return (
    <div className="rounded-card bg-surface border border-line shadow-card p-6 flex flex-col items-center gap-3 text-center">
      <span className="w-14 h-14 rounded-full bg-ember-50 text-ember-600 flex items-center justify-center">
        <Lock size={24} />
      </span>
      <PlusBadge label={plan} />
      <h2 className="font-display text-title font-bold text-ink-900">{f.title} is a paid feature</h2>
      <p className="text-sm text-ink-500 leading-6 max-w-sm">{f.body}</p>
      {note && <p className="text-sm text-ink-900 max-w-sm">{note}</p>}
      <Button onClick={() => navigate(`/membership?plan=${f.tier}`)}>Unlock with Curi {plan}</Button>
      <p className="text-xs text-ink-500">From {formatNaira(PLAN_PRICES[f.tier].monthly!)} a month</p>
    </div>
  );
}

/** Opens the feature if the plan includes it, and the paywall if not. The server checks again. */
export function FeatureGate({ id, children }: { id: FeatureId; children: React.ReactNode }) {
  const { tier, loading } = usePlanAccess();
  const f = feature(id);
  if (!loading && includes(tier, f.tier)) return <>{children}</>;
  return (
    <AppShell title={f.tab}>
      <div className="py-5 w-full max-w-2xl mx-auto font-ui">
        {loading ? <Skeleton className="h-64 w-full" /> : <Locked id={id} />}
      </div>
    </AppShell>
  );
}
