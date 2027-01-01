import { TOPICS, type TopicKey } from '../jamb/content';
import { percent, type JambProgress } from '../jamb/progress';

export type GoalKey = 'jamb' | 'waec' | 'school' | 'english';

export const GOALS: { key: GoalKey; title: string }[] = [
  { key: 'jamb', title: 'JAMB' },
  { key: 'waec', title: 'WAEC or NECO' },
  { key: 'school', title: 'A school test or exam' },
  { key: 'english', title: 'Better everyday English' },
];

export type Task =
  | { kind: 'topic'; topic: TopicKey }
  | { kind: 'paper' }
  | { kind: 'word' }
  | { kind: 'review' }
  | { kind: 'snap' };

export const taskId = (t: Task) => (t.kind === 'topic' ? `topic-${t.topic}` : t.kind);

export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

/** Topics never practised come first (rotating daily), then the lowest latest scores. */
export function weakTopics(jamb: JambProgress, day: number): TopicKey[] {
  const keys = TOPICS.map((t) => t.key);
  const turned = keys.map((_, i) => keys[(i + day) % keys.length]);
  const score = (k: TopicKey) => (jamb.practice[k] ? percent(jamb.practice[k]!) : -1);
  return turned.sort((a, b) => score(a) - score(b));
}

/** What to practise today. JAMB lessons and papers are only set for people whose plan has them. */
export function tasksFor(goal: GoalKey, daysLeft: number, jamb: JambProgress, today: string, pro: boolean): Task[] {
  const day = Math.floor(Date.parse(today) / 86_400_000);
  const [first, second] = weakTopics(jamb, day);
  const topic = (t: TopicKey): Task => ({ kind: 'topic', topic: t });

  if (pro && (goal === 'jamb' || goal === 'waec')) {
    // A full paper once a week, and every other day in the last week.
    const paperDay = daysLeft <= 7 ? daysLeft % 2 === 1 : daysLeft % 7 === 0;
    return paperDay ? [{ kind: 'paper' }, topic(first)] : [topic(first), topic(second), { kind: 'review' }];
  }
  if (goal === 'english') return [{ kind: 'word' }, { kind: 'review' }, { kind: 'snap' }];
  return [{ kind: 'snap' }, { kind: 'review' }, { kind: 'word' }];
}

export interface StudyPlan {
  goal: GoalKey;
  date: string;
  /** When the goal or date was last chosen, to settle two devices disagreeing. */
  changed?: number;
  /** Today's list is fixed once made, so it does not shift as scores change. */
  today?: { date: string; tasks: Task[]; ticked: string[] };
  /** Dates on which every task was done. */
  completed: string[];
}

const key = (userId: string) => `curi_plan_${userId}`;

export function readPlan(userId: string): StudyPlan | null {
  try {
    const plan = JSON.parse(localStorage.getItem(key(userId)) ?? 'null') as StudyPlan | null;
    // A goal or task from an older version of the app is dropped, not shown broken.
    if (plan && !GOALS.some((g) => g.key === plan.goal)) return null;
    const old = plan?.today?.tasks.some((t) => !['topic', 'paper', 'word', 'review', 'snap'].includes(t.kind));
    return plan && old ? { ...plan, today: undefined } : plan;
  } catch {
    return null;
  }
}

export function savePlan(userId: string, plan: StudyPlan | null) {
  try {
    if (plan) localStorage.setItem(key(userId), JSON.stringify(plan));
    else localStorage.removeItem(key(userId));
  } catch {
    // Storage full or private browsing: the plan works for this visit only.
  }
}
