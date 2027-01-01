import type { Result as ExamResult } from '../examCentre/paper';
import type { JambProgress } from '../jamb/progress';
import type { Progress as Mysteries } from '../mysteries/progress';
import type { ReadingProgress } from '../reading/progress';
import type { StudyPlan } from '../study/plan';

// How the database copy and this device's copy become one. `local` wins ties.

export function mergeJamb(remote: JambProgress, local: JambProgress): JambProgress {
  const practice = { ...remote.practice };
  for (const [topic, mine] of Object.entries(local.practice) as [keyof JambProgress['practice'], JambProgress['practice'][keyof JambProgress['practice']]][]) {
    const theirs = practice[topic];
    if (mine && (!theirs || mine.sets > theirs.sets || (mine.sets === theirs.sets && (mine.on ?? '') >= (theirs.on ?? '')))) {
      practice[topic] = mine;
    }
  }
  // Keys may come back from the database in another order, so compare what matters.
  const papers = new Map([...remote.papers, ...local.papers].map((p) => [`${p.date}:${p.right}:${p.of}:${Object.keys(p.topics).sort().map((k) => `${k}${p.topics[k as keyof typeof p.topics]!.right}`).join()}`, p]));
  return { practice, papers: [...papers.values()].sort((a, b) => a.date.localeCompare(b.date)).slice(-20) };
}

export const mergeReading = (remote: ReadingProgress, local: ReadingProgress): ReadingProgress => ({ ...remote, ...local });

export function mergePlan(remote: StudyPlan | null, local: StudyPlan | null): StudyPlan | null {
  if (!remote || !local) return local ?? remote;
  const [newer, older] = (local.changed ?? 0) >= (remote.changed ?? 0) ? [local, remote] : [remote, local];
  const sameDay = newer.changed === older.changed && newer.today && older.today?.date === newer.today.date;
  const later = !sameDay && newer.changed === older.changed && (older.today?.date ?? '') > (newer.today?.date ?? '');
  return {
    ...newer,
    today: sameDay
      ? { ...newer.today!, ticked: [...new Set([...older.today!.ticked, ...newer.today!.ticked])] }
      : later ? older.today : newer.today,
    completed: [...new Set([...remote.completed, ...local.completed])].sort(),
  };
}

/** A case solved on either phone stays solved, with the best clue count. */
export function mergeMysteries(remote: Mysteries, local: Mysteries): Mysteries {
  const merged = { ...remote };
  for (const [id, mine] of Object.entries(local)) {
    const theirs = merged[id];
    merged[id] = { solved: mine.solved || !!theirs?.solved, clues: Math.max(mine.clues, theirs?.clues ?? 0) };
  }
  return merged;
}

/** Every paper sat on either phone, newest first. The last 20 are kept. */
export function mergeExams(remote: ExamResult[], local: ExamResult[]): ExamResult[] {
  const all = new Map([...remote, ...local].map((r) => [r.at, r]));
  return [...all.values()].sort((a, b) => b.at - a.at).slice(0, 20);
}
