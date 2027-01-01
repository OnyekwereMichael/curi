import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { PlusBadge } from '../../components/PlusBadge';
import { Button } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { useAuth } from '../../contexts/AuthContext';
import { ProLock } from '../../components/ProLock';
import { usePlanAccess } from '../../hooks/usePlanAccess';
import { useSyncedProgress } from '../../hooks/useSyncedProgress';
import { mergeJamb, mergePlan } from '../../lib/sync/merge';
import { lagosDate } from '../../lib/goals/progress';
import { PAPER_MINUTES, TOPICS } from '../../lib/jamb/content';
import { readJamb, saveJamb } from '../../lib/jamb/progress';
import { daysBetween, GOALS, readPlan, savePlan, taskId, tasksFor, type GoalKey, type StudyPlan, type Task } from '../../lib/study/plan';
import { getDrillResults } from '../../services/drill';
import { getGoalProgress } from '../../services/goals';
import { cn } from '../../lib/utils';

const card = 'rounded-card bg-surface border border-line shadow-card p-4';
const label = 'text-xs font-bold uppercase tracking-wider text-ink-500';
const field = 'w-full rounded-control border border-line-strong bg-paper px-3 py-2.5 text-sm text-ink-900';

function describe(task: Task): { title: string; body: string; to: string; state?: unknown } {
  switch (task.kind) {
    case 'topic':
      return { title: `Practise ${TOPICS.find((t) => t.key === task.topic)!.title.toLowerCase()}`, body: 'One short set, each answer explained.', to: '/jamb', state: { topic: task.topic } };
    case 'paper':
      return { title: 'Take a timed paper', body: `40 questions in ${PAPER_MINUTES} minutes.`, to: '/jamb' };
    case 'drill':
      return { title: "Today's Exam Drill", body: 'Ten quick questions.', to: '/drill' };
    case 'pack':
      return { title: 'One day of your Goal Pack', body: 'Two new words and lines you can use.', to: `/goals/${task.pack}` };
    case 'talk':
      return { title: 'One conversation with Curi', body: 'Rehearse it out loud or by typing. Tick it when done.', to: '/talk' };
  }
}

export function StudyPlanPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isPro, loading } = usePlanAccess();
  const userId = user?.id ?? '';
  const [today] = useState(() => lagosDate());
  const [plan, keep, planReady] = useSyncedProgress(userId, 'plan', readPlan, savePlan, mergePlan);
  // Scores from another phone decide which topics come up.
  const [jamb, , jambReady] = useSyncedProgress(userId, 'jamb', readJamb, saveJamb, mergeJamb);
  const ready = planReady && jambReady;
  const [editing, setEditing] = useState(false);
  // Tasks done elsewhere in the app, read back so they tick themselves.
  const [elsewhere, setElsewhere] = useState<string[]>([]);

  useEffect(() => {
    if (!user) return;
    let live = true;
    // A failed check only means the task is not ticked automatically.
    Promise.allSettled([getDrillResults(user.id, today), getGoalProgress(user.id)]).then(([drill, goals]) => {
      if (!live) return;
      setElsewhere([
        ...(drill.status === 'fulfilled' && drill.value.some((r) => r.day === today) ? ['drill'] : []),
        ...(goals.status === 'fulfilled' ? goals.value.filter((g) => g.last_done_on === today).map((g) => `pack-${g.pack}`) : []),
      ]);
    });
    return () => {
      live = false;
    };
  }, [user, today]);

  const daysLeft = plan ? daysBetween(today, plan.date) : 0;
  const tasks = !plan || daysLeft < 0 ? [] : plan.today?.date === today ? plan.today.tasks : tasksFor(plan.goal, daysLeft, jamb, today);
  const ticked = plan?.today?.date === today ? plan.today.ticked : [];
  const done = (task: Task) =>
    ticked.includes(taskId(task)) ||
    elsewhere.includes(taskId(task)) ||
    (task.kind === 'topic' && jamb.practice[task.topic]?.on === today) ||
    (task.kind === 'paper' && jamb.papers.some((p) => p.date === today));
  const allDone = tasks.length > 0 && tasks.every(done);

  // Keep today's list, and note the day once everything on it is done.
  useEffect(() => {
    if (!ready || !plan || !isPro || !tasks.length) return;
    const fixed = plan.today?.date === today;
    const counted = plan.completed.includes(today);
    if (fixed && (!allDone || counted)) return;
    const next: StudyPlan = {
      ...plan,
      today: fixed ? plan.today : { date: today, tasks, ticked: [] },
      completed: allDone && !counted ? [...plan.completed, today] : plan.completed,
    };
    keep(next);
  }, [ready, plan, isPro, tasks, allDone, today, keep]);

  const thisWeek = plan?.completed.filter((d) => daysBetween(d, today) < 7).length ?? 0;

  return (
    <AppShell title="My Study Plan">
      <div className="py-5 w-full max-w-2xl mx-auto flex flex-col gap-5 font-ui">
        <button onClick={() => navigate('/talk')} className="self-start flex items-center gap-1 text-sm font-semibold text-ink-500">
          <ChevronLeft size={16} /> Talk with Curi
        </button>
        <div>
          <h1 className="font-display text-display font-bold text-ink-900 flex items-center gap-2 flex-wrap">
            My Study Plan <PlusBadge label="Pro" />
          </h1>
          <p className="mt-1 text-sm text-ink-500 leading-6">Tell Curi what you're preparing for and when. It tells you what to do each day.</p>
        </div>

        {loading || !ready ? (
          <Skeleton className="h-64 w-full" />
        ) : !isPro ? (
          <ProLock text="My Study Plan comes with Curi Pro." />
        ) : !plan || editing ? (
          <Setup
            plan={plan}
            today={today}
            onCancel={plan ? () => setEditing(false) : undefined}
            onSave={(goal, date) => {
              keep({ goal, date, changed: Date.now(), completed: plan?.completed ?? [] });
              setEditing(false);
            }}
          />
        ) : (
          <>
            <div className={card}>
              <p className={label}>{GOALS.find((g) => g.key === plan.goal)!.title}</p>
              <p className="mt-1 font-display text-display font-bold text-ink-900 tabular-nums">
                {daysLeft > 0 ? `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} to go` : daysLeft === 0 ? "It's today" : 'Date passed'}
              </p>
              <p className="text-sm text-ink-500">Plan finished on {thisWeek} of the last 7 days.</p>
              <button onClick={() => setEditing(true)} className="mt-2 text-xs font-semibold text-ember-600">Change goal or date</button>
            </div>

            {tasks.length > 0 && (
              <div className="flex flex-col gap-3">
                <p className={label}>Today</p>
                {allDone && <p className="text-sm font-semibold text-moss-600" role="status">All done for today. Well done.</p>}
                <ul className="flex flex-col gap-3">
                  {tasks.map((task) => {
                    const { title, body, to, state } = describe(task);
                    const finished = done(task);
                    return (
                      <li key={taskId(task)} className={cn(card, 'flex flex-col gap-2')}>
                        <button onClick={() => navigate(to, { state })} className="w-full flex items-center justify-between gap-3 text-left">
                          <span>
                            <span className="block text-sm font-bold text-ink-900">{title}</span>
                            <span className="block text-xs text-ink-500">{body}</span>
                          </span>
                          {finished ? <Check size={18} className="text-moss-600 flex-shrink-0" aria-label="Done" /> : <ChevronRight size={18} className="flex-shrink-0" />}
                        </button>
                        {task.kind === 'talk' && !finished && (
                          <button
                            onClick={() => keep({ ...plan, today: { date: today, tasks, ticked: [...ticked, 'talk'] } })}
                            className="self-start text-xs font-semibold text-ember-600"
                          >
                            Mark as done
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}

function Setup({ plan, today, onSave, onCancel }: {
  plan: StudyPlan | null;
  today: string;
  onSave: (goal: GoalKey, date: string) => void;
  onCancel?: () => void;
}) {
  const [goal, setGoal] = useState<GoalKey>(plan?.goal ?? 'jamb');
  const [date, setDate] = useState(plan?.date ?? '');

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (date >= today) onSave(goal, date);
      }}
      className={cn(card, 'flex flex-col gap-3')}
    >
      <label className="flex flex-col gap-1 text-sm font-semibold text-ink-900">
        What are you preparing for?
        <select value={goal} onChange={(e) => setGoal(e.target.value as GoalKey)} className={field}>
          {GOALS.map((g) => <option key={g.key} value={g.key}>{g.title}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm font-semibold text-ink-900">
        When is it?
        <input type="date" min={today} required value={date} onChange={(e) => setDate(e.target.value)} className={field} />
      </label>
      <div className="flex gap-2">
        <Button type="submit">Make my plan</Button>
        {onCancel && <Button variant="secondary" onClick={onCancel}>Cancel</Button>}
      </div>
    </form>
  );
}
