import { COMPETITION, GEM_ERA, WEEKLY_PRIZES, formatPrize, gemsFor, gemsForPlace, isGemEra, prizeFor, prizeForPlace } from './leaderboardConfig';
import type { LeaderboardMe } from '../services/leaderboard';

export interface Standing {
  /** Short, upbeat line. */
  headline: string;
  /** Supporting detail with the numbers. */
  detail: string;
  /** True when the user is currently in a prize position. */
  winning: boolean;
}

const THIRD_PLACE = WEEKLY_PRIZES.length;

/** What the user's weekly position means for prizes — shared by the leaderboard, rank bar and Home card. */
export function describeStanding(me: LeaderboardMe): Standing {
  const { rank, xp } = me;
  const needToQualify = Math.max(0, COMPETITION.minWeeklyXp - xp);

  if (isGemEra()) {
    if (rank <= GEM_ERA.topN) {
      const gems = gemsFor(rank, xp);
      if (gems != null) {
        return {
          headline: rank === 1 ? `You're in the lead: on track for ${gems} gems` : `You're on track to earn ${gems} gems`,
          detail: rank === 1 ? 'Keep earning XP to hold your spot.' : `You're #${rank}. Climb higher for more gems.`,
          winning: true,
        };
      }
      return {
        headline: `Earn ${needToQualify} more XP to qualify`,
        detail: `You're #${rank}. Gems need at least ${COMPETITION.minWeeklyXp} XP this week.`,
        winning: false,
      };
    }
    const need = Math.max(me.xpToTop10 ?? 0, needToQualify);
    const last = gemsForPlace(GEM_ERA.topN);
    return {
      headline: `You're #${rank} this week`,
      detail: `${need.toLocaleString()} XP to reach the top ${GEM_ERA.topN}${last != null ? ` and earn ${last} gems` : ''}.`,
      winning: false,
    };
  }

  if (rank <= THIRD_PLACE) {
    const prize = prizeFor(rank, xp);
    if (prize != null) {
      return {
        headline: rank === 1 ? `You're in the lead — on track to win ${formatPrize(prize)}` : `You're on track to win ${formatPrize(prize)}`,
        detail: rank === 1 ? 'Keep earning XP to hold your spot.' : `You're #${rank}. Climb higher for a bigger prize.`,
        winning: true,
      };
    }
    return {
      headline: `Earn ${needToQualify} more XP to qualify`,
      detail: `You're #${rank}. Prizes need at least ${COMPETITION.minWeeklyXp} XP this week.`,
      winning: false,
    };
  }

  const thirdPrize = prizeForPlace(THIRD_PLACE);
  const xpNeeded = Math.max(me.xpToPodium ?? 0, needToQualify);
  return {
    headline: `You're #${rank} this week`,
    detail: `${xpNeeded.toLocaleString()} XP to reach the top 3${thirdPrize != null ? ` and win ${formatPrize(thirdPrize)}` : ''}.`,
    winning: false,
  };
}
