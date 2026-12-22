import { motion } from 'framer-motion';
import { Gem, Gift, ArrowRight } from 'lucide-react';
import { pop } from './flow/variants';
import { useNavigate } from 'react-router-dom';
import { PrizeChip } from './PrizeChip';
import { WeekCountdown } from './WeekCountdown';
import { useGemEra } from '../hooks/useGemEra';
import {
  COMPETITION,
  GEM_ERA,
  TOP_PRIZE,
  formatPrize,
  formatGemStartDate,
  formatStoreOpenDate,
  competitionStatusText,
  formatStartDate,
  type CompetitionPhase,
  type LeaderboardPrize,
} from '../lib/leaderboardConfig';

const ORDINAL = { 1: '1st', 2: '2nd', 3: '3rd' } as const;
const MEDAL = { 1: '🥇', 2: '🥈', 3: '🥉' } as const;

interface PrizeBannerProps {
  prizes: LeaderboardPrize[];
  phase: CompetitionPhase;
  /** Start of the competition while upcoming, end of the week once live. */
  countdownTo: Date | null;
}

const rangeLabel = (from: number, to: number) => {
  const o = (n: number) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`;
  return from === to ? o(from) : `${o(from)} to ${o(to)}`;
};

/** Weekly rewards card: cash until the first gem week (with a heads-up about gems), then the gem table. */
export function PrizeBanner({ prizes, phase, countdownTo }: PrizeBannerProps) {
  const gemEra = useGemEra();
  const navigate = useNavigate();
  const upcoming = phase === 'upcoming';

  if (gemEra) {
    const storeOpen = Date.now() >= GEM_ERA.storeOpensAt.getTime();
    return (
      <div className="bg-surface rounded-card border border-line shadow-card p-4 font-ui flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-500 uppercase tracking-wider">
            <Gem size={13} className="text-ember-500" />
            Weekly gem rewards
          </p>
          <span className="text-[11px] font-semibold text-gold-700 bg-gold-50 px-2 py-0.5 rounded-full">Top {GEM_ERA.topN} win</span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {GEM_ERA.awards.map((a, i) => (
            <motion.div variants={pop} key={a.from} className="rounded-control bg-paper border border-line px-2 py-3 flex flex-col items-center gap-1.5 text-center">
              <span className="home-wiggle text-xl leading-none" aria-hidden="true">{i === 0 ? '🥇' : i === 1 ? '🥈' : '🏅'}</span>
              <span className="text-[11px] font-semibold text-ink-500">{rangeLabel(a.from, a.to)}</span>
              <PrizeChip place={i === 2 ? 4 : i + 1} amount={a.gems} unit="gems" size="md" />
            </motion.div>
          ))}
        </div>

        <div className="flex flex-col gap-1.5">
          <WeekCountdown endsAt={countdownTo} label="Ends in" />
          <p className="text-xs text-ink-500 leading-5">
            Earn at least {COMPETITION.minWeeklyXp} XP to qualify. Winners also get a Champion badge. Gems buy status and exclusive rewards in the Gem Store, and expire after {GEM_ERA.expiryWeeks} weeks.
          </p>
        </div>

        <button
          onClick={() => navigate('/store')}
          className="self-start inline-flex items-center gap-1.5 rounded-full px-3.5 min-h-10 text-xs font-bold text-ink-900 bg-gold-50 border border-gold-500/40 hover:brightness-95 transition"
        >
          <Gem size={13} aria-hidden="true" />
          {storeOpen ? 'Open the Gem Store' : `Gem Store opens ${formatStoreOpenDate()}`}
          <ArrowRight size={13} aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div className="bg-surface rounded-card border border-line shadow-card p-4 font-ui flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-500 uppercase tracking-wider">
          <Gift size={13} className="text-gold-500" />
          Weekly prizes
        </p>
        <span className="text-[11px] font-semibold text-gold-700 bg-gold-50 px-2 py-0.5 rounded-full">{competitionStatusText(phase)}</span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {prizes.map((p) => (
          <motion.div variants={pop} key={p.place} className="rounded-control bg-paper border border-line px-2 py-3 flex flex-col items-center gap-1.5 text-center">
            <span className="home-wiggle text-xl leading-none" aria-hidden="true">{MEDAL[p.place]}</span>
            <span className="text-[11px] font-semibold text-ink-500">{ORDINAL[p.place]}</span>
            <PrizeChip place={p.place} amount={p.amount} size="md" />
          </motion.div>
        ))}
      </div>

      <div className="flex flex-col gap-1.5">
        <WeekCountdown endsAt={countdownTo} label={upcoming ? 'Prizes start in' : 'Ends in'} />
        <p className="text-xs text-ink-500 leading-5">
          {upcoming
            ? `Prizes start ${formatStart()}, 12:00 AM Lagos time. Only XP earned from then counts toward the prizes.`
            : `Top 3 win every week. Earn at least ${COMPETITION.minWeeklyXp} XP to qualify, then climb for up to ${formatPrize(TOP_PRIZE)}.`}
        </p>
      </div>

      <p className="flex items-start gap-2 rounded-control bg-gold-50 px-3 py-2 text-xs text-ink-900 leading-5">
        <Gem size={14} className="flex-shrink-0 mt-0.5 text-ember-500" aria-hidden="true" />
        <span>
          <span className="font-bold">Big change from {formatGemStartDate()}:</span> the top 10 each week win gems instead of cash. Gems unlock badges, profile frames and rewards you can't buy anywhere else.
        </span>
      </p>
    </div>
  );

  function formatStart() {
    return formatStartDate();
  }
}
