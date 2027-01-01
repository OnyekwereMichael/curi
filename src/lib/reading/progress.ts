/** Chapters finished, as "book:chapter" → right answers. Kept on this device. */
export type ReadingProgress = Record<string, number>;

export const chapterKey = (bookId: string, chapter: number) => `${bookId}:${chapter}`;

const key = (userId: string) => `curi_reading_${userId}`;

export function readReading(userId: string): ReadingProgress {
  try {
    return JSON.parse(localStorage.getItem(key(userId)) ?? '{}') as ReadingProgress;
  } catch {
    return {};
  }
}

export function saveReading(userId: string, progress: ReadingProgress) {
  try {
    localStorage.setItem(key(userId), JSON.stringify(progress));
  } catch {
    // Storage full or private browsing: the book can still be read.
  }
}
