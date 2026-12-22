import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Gem } from 'lucide-react';
import { pop } from './flow/variants';
import { Button } from './ui/Button';
import { PrizeChip } from './PrizeChip';
import { StandingCallout } from './StandingCallout';
import { useCompetitionPhase } from '../hooks/useCompetitionPhase';
import { useGemEra } from '../hooks/useGemEra';
import { useMyStanding } from '../hooks/useMyStanding';
import { GEM_ERA, TOP_PRIZE, WEEKLY_PRIZES, competitionStatusText, formatGemStartDate, formatPrize } from '../lib/leaderboardConfig';

const ORDINAL = { 1: '1st', 2: '2nd', 3: '3rd' } as const;
const GEM_LABEL = ['1st', '2nd to 3rd', '4th to 10th'];
const topGems = Math.max(...GEM_ERA.awards.map((a) => a.gems));

/**
 * Home promo for the weekly leaderboard rewards: cash until the first gem week (with a heads-up),
 * then gems. The status line and personal standing follow the shared competition phase.
 */
export function WeeklyPrizesCard(_props: { streak?: number } = {}) {
  const navigate = useNavigate();
  const phase = useCompetitionPhase();
  const gemEra = useGemEra();
  const live = phase === 'live';
  const { me } = useMyStanding(live);

  return (
    <section aria-label={gemEra ? 'Weekly gem rewards' : 'Weekly leaderboard prizes'} className="bg-surface rounded-sheet border border-line shadow-card overflow-hidden font-ui">
      <div className="flex items-center justify-between gap-2 px-5 pt-5">
        <p className="text-xs font-semibold text-ink-500 uppercase tracking-wider">{gemEra ? 'Weekly gem rewards' : 'Weekly prizes'}</p>
        <p className="text-xs font-medium text-ink-500">{gemEra ? `Top ${GEM_ERA.topN} win` : competitionStatusText(phase)}</p>
      </div>

      <div className="px-5 pt-3 pb-5">
        <h2 className="font-display text-heading font-bold text-ink-900 leading-snug">
          {gemEra ? `Earn up to ${topGems} gems every week` : `Win up to ${formatPrize(TOP_PRIZE)} every week`}
        </h2>
        <p className="text-sm text-ink-500 mt-2 leading-relaxed">
          {gemEra
            ? 'The top 10 on the weekly leaderboard win gems. Spend them on badges, profile frames and rewards you can\'t buy anywhere else.'
            : live
              ? 'The top 3 on the weekly leaderboard take the prizes.'
              : 'Earn XP, climb the ranks and get paid for learning.'}
        </p>
      </div>

      <div className="grid grid-cols-3 divide-x divide-line border-y border-line">
        {gemEra
          ? GEM_ERA.awards.map((a, i) => (
              <motion.div key={a.from} variants={pop} className="px-2 py-5 text-center flex flex-col items-center gap-1.5">
                <p className="text-xs font-medium text-ink-500">{GEM_LABEL[i]}</p>
                <PrizeChip place={i === 2 ? 4 : i + 1} amount={a.gems} unit="gems" size="md" />
              </motion.div>
            ))
          : WEEKLY_PRIZES.map((p) => (
              <motion.div key={p.place} variants={pop} className="px-2 py-5 text-center">
                <p className="text-xs font-medium text-ink-500">{ORDINAL[p.place]}</p>
                <p className="text-lg font-bold text-ink-900 tabular-nums mt-1">{formatPrize(p.amount)}</p>
              </motion.div>
            ))}
      </div>

      <div className="p-5 flex flex-col gap-4">
        {!gemEra && (
          <p className="flex items-start gap-2 rounded-control bg-gold-50 px-3 py-2 text-xs text-ink-900 leading-5">
            <Gem size={14} className="home-wiggle flex-shrink-0 mt-0.5 text-ember-500" aria-hidden="true" />
            <span>
              <span className="font-bold">From {formatGemStartDate()}</span> the top 10 each week win gems instead of cash.
            </span>
          </p>
        )}
        {live && me && <StandingCallout me={me} />}
        <Button onClick={() => navigate('/leaderboard')} className="w-full py-3.5">
          View leaderboard
        </Button>
      </div>
    </section>
  );
}
