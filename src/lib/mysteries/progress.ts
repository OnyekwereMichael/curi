/** Which cases a learner has closed, and the clues they won. */
export type Progress = Record<string, { solved: boolean; clues: number }>;

const key = (userId: string) => `curi_mysteries_${userId}`;

export function readProgress(userId: string): Progress {
  try {
    return JSON.parse(localStorage.getItem(key(userId)) ?? '{}') as Progress;
  } catch {
    return {};
  }
}

export function saveProgress(userId: string, progress: Progress) {
  try {
    localStorage.setItem(key(userId), JSON.stringify(progress));
  } catch {
    // Private browsing or full storage: the case still plays, it just is not remembered.
  }
}

export type Lock = 'open' | 'plus' | 'earlier';

/** The first episode is free; the rest need Plus and open in order, since the story continues. */
export function lockOf(index: number, ids: string[], progress: Progress, plus: boolean): Lock {
  if (index === 0) return 'open';
  if (!plus) return 'plus';
  return progress[ids[index - 1]]?.solved ? 'open' : 'earlier';
}
