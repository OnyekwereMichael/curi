import { TOPICS, type Item, type TopicKey } from './content';

export interface Score {
  right: number;
  of: number;
}

export interface JambProgress {
  /** Topic practice: how many sets done, and the latest score. */
  practice: Partial<Record<TopicKey, Score & { sets: number; on?: string }>>;
  papers: (Score & { date: string; topics: Partial<Record<TopicKey, Score>> })[];
}

export const emptyProgress = (): JambProgress => ({ practice: {}, papers: [] });

const key = (userId: string) => `curi_jamb_${userId}`;

export function readJamb(userId: string): JambProgress {
  try {
    return { ...emptyProgress(), ...JSON.parse(localStorage.getItem(key(userId)) ?? '{}') };
  } catch {
    return emptyProgress();
  }
}

export function saveJamb(userId: string, progress: JambProgress) {
  try {
    localStorage.setItem(key(userId), JSON.stringify(progress));
  } catch {
    // Storage full or private browsing: the session still works, it just is not remembered.
  }
}

/** Unanswered questions count as wrong, as they do in the exam. */
export function byTopic(items: Item[], answers: (string | undefined)[]): Partial<Record<TopicKey, Score>> {
  const out: Partial<Record<TopicKey, Score>> = {};
  items.forEach((item, i) => {
    const score = (out[item.topic] ??= { right: 0, of: 0 });
    score.of += 1;
    if (answers[i] === item.row[1]) score.right += 1;
  });
  return out;
}

export const percent = ({ right, of }: Score) => (of ? Math.round((right / of) * 100) : 0);

export function weakest(topics: Partial<Record<TopicKey, Score>>): TopicKey | null {
  const scored = TOPICS.flatMap((t) => (topics[t.key] ? [{ key: t.key, p: percent(topics[t.key]!) }] : []));
  const low = scored.sort((a, b) => a.p - b.p)[0];
  return low && low.p < 100 ? low.key : null;
}

export const PASS_MARK = 50;

/** What is still left before the certificate. */
export function certificateNeeds(progress: JambProgress): string[] {
  const topicsLeft = TOPICS.filter((t) => !progress.practice[t.key]).length;
  const passed = progress.papers.some((p) => percent(p) >= PASS_MARK);
  return [
    ...(topicsLeft ? [`Practise ${topicsLeft} more ${topicsLeft === 1 ? 'topic' : 'topics'}`] : []),
    ...(passed ? [] : [`Score ${PASS_MARK}% or more on a timed paper`]),
  ];
}
