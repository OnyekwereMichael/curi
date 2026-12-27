/**
 * What this device remembers about Word Pot. Stars are also saved on the server; the copy here keeps the
 * game working offline. Coins only ever live here: they are earned in the game and worth nothing outside it.
 */
export interface PotProgress {
  stars: Record<number, number>;
  coins: number;
  /** Looks the player owns but has switched off. */
  off: string[];
  /** Helpers bought with coins and not used yet. */
  bag: Record<string, number>;
  /** Cleared levels the server has not heard about yet. */
  pending: Win[];
}

export interface Win { level: number; words: string[]; stars: number; helped: boolean }

const key = (userId: string) => `curi_wordpot_${userId}`;
const START: PotProgress = { stars: {}, coins: 30, off: [], bag: {}, pending: [] };

export function loadProgress(userId: string): PotProgress {
  try {
    const saved = JSON.parse(localStorage.getItem(key(userId)) ?? 'null') as Partial<PotProgress> | null;
    return { stars: saved?.stars ?? {}, coins: saved?.coins ?? START.coins, off: saved?.off ?? [], bag: saved?.bag ?? {}, pending: saved?.pending ?? [] };
  } catch {
    return START;
  }
}

export function saveProgress(userId: string, p: PotProgress) {
  try {
    localStorage.setItem(key(userId), JSON.stringify(p));
  } catch {
    // storage unavailable: progress lasts for this visit only
  }
}
