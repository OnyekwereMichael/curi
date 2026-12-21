import { Award } from 'lucide-react';
import { championName, championTier, championWeek, type ChampionTier } from './BadgeMedal';

const STYLE: Record<ChampionTier, { bg: string; fg: string }> = {
  gold: { bg: 'linear-gradient(135deg,#FFE98A,#D9A514)', fg: '#5E4100' },
  silver: { bg: 'linear-gradient(135deg,#F4F7F9,#A9B4BE)', fg: '#33414B' },
  bronze: { bg: 'linear-gradient(135deg,#F2BE8F,#B06A31)', fg: '#4A2508' },
  top10: { bg: 'linear-gradient(135deg,#BFE3DA,#4F9A8A)', fg: '#10382F' },
};

/** The small Champion badge shown beside a name on the leaderboard. */
export function ChampionMark({ rank, weekNo, className = '' }: { rank: number; weekNo?: number | null; className?: string }) {
  const tier = championTier(rank);
  const s = STYLE[tier];
  const week = championWeek(weekNo);
  const label = week ? `${week} ${championName(tier)}` : championName(tier);
  return (
    <span
      title={label}
      aria-label={label}
      className={`inline-flex flex-shrink-0 items-center gap-0.5 rounded-full border border-ink-900/70 px-1.5 py-px text-[10px] font-extrabold leading-4 ${className}`}
      style={{ background: s.bg, color: s.fg }}
    >
      <Award size={10} strokeWidth={2.6} aria-hidden="true" />
      {tier === 'top10' ? 'Top 10' : tier === 'gold' ? 'Gold' : tier === 'silver' ? 'Silver' : 'Bronze'}
    </span>
  );
}
