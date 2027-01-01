import { useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { PlusRow } from '../../components/PlusRow';
import { Button } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { usePlanAccess } from '../../hooks/usePlanAccess';
import { DAYS, PACKS } from '../../lib/goals/packs';
import { card } from '../talk/DailyPage';
import { useGoalProgress } from './useGoalProgress';
import { cn } from '../../lib/utils';

export function GoalsPage() {
  const navigate = useNavigate();
  const { access, loading } = usePlanAccess();
  const { rows, error, reload } = useGoalProgress();

  return (
    <AppShell title="Goal Packs">
      <div className="py-5 w-full max-w-2xl mx-auto flex flex-col gap-5 font-ui">
        <div>
          <h1 className="font-display text-display font-bold text-ink-900">Goal Packs</h1>
          <p className="mt-1 text-sm text-ink-500 leading-6">
            Pick what you are preparing for. A few words a day for {DAYS} days, lines you can use now, and a score that shows how far you came.
          </p>
        </div>

        {error && (
          <div role="alert" className="flex items-center justify-between gap-3 rounded-control bg-ember-50 px-4 py-2.5 text-sm text-ink-900">
            {error}
            <Button variant="secondary" onClick={reload}>Try again</Button>
          </div>
        )}

        {loading || (access.active && !rows && !error) ? (
          <Skeleton className="h-64 w-full" />
        ) : !access.active ? (
          <ul className="flex flex-col gap-3">
            {PACKS.map((p) => (
              <li key={p.id}><PlusRow title={p.title} body={p.goal} /></li>
            ))}
          </ul>
        ) : (
          <ul className="flex flex-col gap-3">
            {PACKS.map((p) => {
              const done = rows?.find((r) => r.pack === p.id)?.days_done ?? 0;
              return (
                <li key={p.id}>
                  <button onClick={() => navigate(`/goals/${p.id}`)} className={cn(card, 'w-full text-left flex items-center justify-between gap-3')}>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-ink-900">{p.title}</span>
                      <span className="block mt-0.5 text-xs text-ink-500">{p.goal}</span>
                      <span className="block mt-2 text-xs font-semibold text-ink-900 tabular-nums">
                        {done === 0 ? 'Not started' : done >= DAYS ? 'Finished' : `Day ${done} of ${DAYS} done`}
                      </span>
                    </span>
                    <ChevronRight size={18} className="text-ink-500 flex-shrink-0" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </AppShell>
  );
}
