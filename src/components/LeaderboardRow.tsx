import type { Ref } from 'react';
import { motion } from 'framer-motion';
import { Flame } from 'lucide-react';
import { Avatar } from './ui/Avatar';
import { cn } from '../lib/utils';
import { ChampionMark } from './ChampionMark';
import { AvatarFrame } from './AvatarFrame';
import { inView, spring } from './home/variants';
import type { LeaderboardEntry } from '../services/leaderboard';

interface LeaderboardRowProps {
  entry: LeaderboardEntry;
  className?: string;
  ref?: Ref<HTMLDivElement>;
  /** Seconds to wait before sliding in, so neighbours arrive one after another. */
  delay?: number;
}

/**
 * One ranked person: rank, avatar, name, XP. Same row styling as the friends
 * board (px-4 py-3, ember tint for "you"); meant to sit inside a
 * `divide-y divide-line` card.
 */
export function LeaderboardRow({ entry, className, ref, delay = 0 }: LeaderboardRowProps) {
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, x: 48 }}
      whileInView={{ opacity: 1, x: 0, transition: { ...spring, delay } }}
      viewport={inView}
      whileTap={{ scale: 0.98 }}
      className={cn('flex items-center justify-between gap-2 px-4 py-3 font-ui', entry.isMe && 'bg-ember-50/60', className)}>
      <div className="flex items-center gap-3 min-w-0">
        <span className="text-xs font-semibold text-ink-500 w-7 text-right tabular-nums">{entry.rank}</span>
        <AvatarFrame frame={entry.frame} pad={2}>
          <Avatar name={entry.name} src={entry.avatarUrl} size="sm" />
        </AvatarFrame>
        <span className="min-w-0">
          <span className="block text-sm font-semibold text-ink-900 truncate">
            {entry.name}
            {entry.isMe && <span className="ml-1.5 text-xs font-medium text-ember-600">You</span>}
          </span>
          {entry.title && <span className="block text-[11px] font-semibold text-ember-600 truncate">{entry.title}</span>}
        </span>
        {entry.badgeRank != null && <ChampionMark rank={entry.badgeRank} weekNo={entry.badgeWeekNo} />}
      </div>
      <span className="text-sm font-semibold text-ink-900 flex items-center gap-1 flex-shrink-0 tabular-nums">
        <Flame size={13} className="text-gold-500" />
        {entry.xp.toLocaleString()} XP
      </span>
    </motion.div>
  );
}
