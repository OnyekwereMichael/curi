import { TOPICS, type TopicKey } from '../jamb/content';
import { percent, type JambProgress } from '../jamb/progress';

export type GoalKey = 'jamb' | 'waec' | 'interview' | 'speech' | 'english';

export const GOALS: { key: GoalKey; title: string }[] = [
  { key: 'jamb', title: 'JAMB' },
  { key: 'waec', title: 'WAEC or NECO' },
  { key: 'interview', title: 'A job interview' },
  { key: 'speech', title: 'A speech or presentation' },
  { key: 'english', title: 'Better everyday English' },
];

export type Task =
  | { kind: 'topic'; topic: TopicKey }
  | { kind: 'paper' }
  | { kind: 'drill' }
  | { kind: 'pack'; pack: 'interview' | 'speaking' }
  | { kind: 'talk' };

export const taskId = (t: Task) => (t.kind === 'topic' ? `topic-${t.topic}` : t.kind === 'pack' ? `pack-${t.pack}` : t.kind);

export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

/** Topics never practised come first (rotating daily), then the lowest latest scores. */
export function weakTopics(jamb: JambProgress, day: number): TopicKey[] {
  const keys = TOPICS.map((t) => t.key);
  const turned = keys.map((_, i) => keys[(i + day) % keys.length]);
  const score = (k: TopicKey) => (jamb.practice[k] ? percent(jamb.practice[k]!) : -1);
  return turned.sort((a, b) => score(a) - score(b));
}

/** What to practise today. */
export function tasksFor(goal: GoalKey, daysLeft: number, jamb: JambProgress, today: string): Task[] {
  const day = Math.floor(Date.parse(today) / 86_400_000);
  const [first, second] = weakTopics(jamb, day);
  const topic = (t: TopicKey): Task => ({ kind: 'topic', topic: t });

  if (goal === 'jamb' || goal === 'waec') {
    // A full paper once a week, and every other day in the last week.
    const paperDay = daysLeft <= 7 ? daysLeft % 2 === 1 : daysLeft % 7 === 0;
    return paperDay ? [{ kind: 'paper' }, topic(first)] : [topic(first), topic(second), { kind: 'drill' }];
  }
  if (goal === 'interview' || goal === 'speech') {
    return [{ kind: 'pack', pack: goal === 'interview' ? 'interview' : 'speaking' }, { kind: 'talk' }, topic('gap')];
  }
  return [topic(first), { kind: 'drill' }, { kind: 'talk' }];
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
    return JSON.parse(localStorage.getItem(key(userId)) ?? 'null') as StudyPlan | null;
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
