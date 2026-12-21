/**
 * Weekly-prize competition config — the single place amounts, currency, start
 * date and eligibility live. Components read from here; nothing is hardcoded in UI.
 *
 * Keep in sync with the `leaderboard_config` table (the database uses it to
 * decide which XP counts); the service warns in the console if the start differs.
 */
export interface LeaderboardPrize {
  place: 1 | 2 | 3;
  amount: number;
}

export const COMPETITION = {
  /** Monday 16 Nov 2026, 00:00 Lagos (WAT, UTC+1, no DST). */
  startsAt: new Date('2026-11-16T00:00:00+01:00'),
  timezone: 'Africa/Lagos',
  locale: 'en-NG',
  currency: 'NGN',
  /** Weekly XP needed to be eligible for a prize. */
  minWeeklyXp: 50,
} as const;

export const WEEKLY_PRIZES: LeaderboardPrize[] = [
  { place: 1, amount: 2500 },
  { place: 2, amount: 1500 },
  { place: 3, amount: 1000 },
];

export const LEADERBOARD_COPY = {
  title: 'Leaderboard',
  subtitle: 'Earn XP every day. The top 3 each week win cash prizes.',
} as const;

const currencyFormat = new Intl.NumberFormat(COMPETITION.locale, {
  style: 'currency',
  currency: COMPETITION.currency,
  maximumFractionDigits: 0,
});

/** 2500 → "₦2,500" */
export function formatPrize(amount: number): string {
  return currencyFormat.format(amount);
}

export const TOP_PRIZE = Math.max(...WEEKLY_PRIZES.map((p) => p.amount));

export type CompetitionPhase = 'upcoming' | 'live';

export function getCompetitionPhase(now: number = Date.now()): CompetitionPhase {
  return now >= COMPETITION.startsAt.getTime() ? 'live' : 'upcoming';
}

/** Prize for a finishing position, or null when it's outside the top 3 or below the XP minimum. */
export function prizeFor(rank: number, weeklyXp: number): number | null {
  if (weeklyXp < COMPETITION.minWeeklyXp) return null;
  return WEEKLY_PRIZES.find((p) => p.place === rank)?.amount ?? null;
}

/** Prize amount for a place regardless of eligibility (for display of "what's up for grabs"). */
export function prizeForPlace(place: number): number | null {
  return WEEKLY_PRIZES.find((p) => p.place === place)?.amount ?? null;
}

/** The competition start in Lagos time, e.g. "Monday, Nov 16". */
export function formatStartDate(): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: COMPETITION.timezone,
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  }).format(COMPETITION.startsAt);
}

/** The one status line for both phases — used by the Home banner and the leaderboard. */
export function competitionStatusText(phase: CompetitionPhase): string {
  return phase === 'upcoming' ? `Starts ${formatStartDate()}` : 'Resets every Monday';
}

/* ───────────── Gem era ─────────────
 * From the first gem week the weekly prize is gems, not cash. Keep in sync with the
 * `gem_config` table (the database decides who actually earns what).
 */
export interface GemAward {
  from: number;
  to: number;
  gems: number;
}

export const GEM_ERA = {
  /** Monday 28 Dec 2026, 00:00 Lagos: the first leaderboard week that pays gems. */
  startsAt: new Date('2026-12-28T00:00:00+01:00'),
  /** Monday 4 Jan 2027, 00:00 Lagos: the Gem Store is open and the 8-week expiry clock starts. */
  storeOpensAt: new Date('2027-01-04T00:00:00+01:00'),
  topN: 10,
  awards: [
    { from: 1, to: 1, gems: 10 },
    { from: 2, to: 3, gems: 6 },
    { from: 4, to: 10, gems: 3 },
  ] as GemAward[],
  expiryWeeks: 8,
} as const;

export function isGemEra(now: number = Date.now()): boolean {
  // Testing aid: run localStorage.setItem('curi_gem_preview', '1') in the browser console to see the gem screens early (this browser only).
  try {
    if (typeof localStorage !== 'undefined' && localStorage.getItem('curi_gem_preview') === '1') return true;
  } catch {
    /* storage unavailable */
  }
  return now >= GEM_ERA.startsAt.getTime();
}

/** Gems for a finishing place, ignoring the XP minimum. */
export function gemsForPlace(place: number): number | null {
  return GEM_ERA.awards.find((a) => place >= a.from && place <= a.to)?.gems ?? null;
}

/** Gems for a finishing place, or null below the top 10 or the XP minimum. */
export function gemsFor(rank: number, weeklyXp: number): number | null {
  if (weeklyXp < COMPETITION.minWeeklyXp) return null;
  return gemsForPlace(rank);
}

export function leaderboardSubtitle(now: number = Date.now()): string {
  return isGemEra(now) ? 'Earn XP every day. The top 10 each week win gems.' : LEADERBOARD_COPY.subtitle;
}

/** "Monday, Dec 28" */
export function formatGemStartDate(): string {
  return new Intl.DateTimeFormat('en-US', { timeZone: COMPETITION.timezone, weekday: 'long', month: 'short', day: 'numeric' }).format(GEM_ERA.startsAt);
}

/** "Monday, Jan 4" */
export function formatStoreOpenDate(): string {
  return new Intl.DateTimeFormat('en-US', { timeZone: COMPETITION.timezone, weekday: 'long', month: 'short', day: 'numeric' }).format(GEM_ERA.storeOpensAt);
}
