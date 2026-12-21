import { Gem } from 'lucide-react';
import { cn } from '../lib/utils';
import { formatPrize } from '../lib/leaderboardConfig';

const TONE: Record<number, string> = {
  1: 'bg-gold-50 text-gold-700 border-gold-500/40',
  2: 'bg-ink-900/5 text-ink-600 border-line-strong',
  3: 'bg-ember-50 text-ember-600 border-ember-600/30',
};

interface PrizeChipProps {
  place: number;
  amount: number;
  /** 'gems' shows "10" with a gem icon instead of a naira amount. */
  unit?: 'cash' | 'gems';
  size?: 'sm' | 'md';
  /** Faded when the prize isn't currently claimable (e.g. below the XP minimum). */
  muted?: boolean;
  className?: string;
}

/** Gold / silver / bronze prize pill: naira in cash weeks, gems in gem weeks. 1st gets a soft shimmer. */
export function PrizeChip({ place, amount, unit = 'cash', size = 'sm', muted, className }: PrizeChipProps) {
  return (
    <span
      className={cn(
        'relative inline-flex items-center gap-1 overflow-hidden rounded-full border font-ui font-bold tabular-nums whitespace-nowrap',
        size === 'md' ? 'px-3 py-1 text-sm' : 'px-2 py-0.5 text-xs',
        TONE[place] ?? 'bg-moss-50 text-moss-600 border-moss-600/30',
        muted && 'opacity-50',
        className
      )}
    >
      {place === 1 && !muted && <span aria-hidden="true" className="absolute inset-0 animate-prize-shimmer" />}
      {unit === 'gems' ? (
        <>
          <Gem size={size === 'md' ? 14 : 12} className="relative" aria-hidden="true" />
          <span className="relative">{amount}<span className="sr-only"> gems</span></span>
        </>
      ) : (
        <span className="relative">{formatPrize(amount)}</span>
      )}
    </span>
  );
}
