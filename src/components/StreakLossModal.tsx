import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield } from 'lucide-react';
import { getStreakLossCopy } from '../lib/streakLogic';
import { Otter } from './Otter';
import { PlusBadge } from './PlusBadge';
import { shouldShowUpsell, markUpsellShown } from '../lib/upsellOnce';
import type { StreakRepairResult } from '../services/streakRepair';

interface Props {
  lostStreak: number;
  missedDays: number;
  shieldCount: number;
  onRestore: () => Promise<boolean>;
  onStartFresh: () => Promise<void>;
  /** Curi Plus only: true when shields can't cover the gap but a monthly repair still can. */
  streakRepairAvailable: boolean;
  planActive: boolean;
  onUseRepair: () => Promise<StreakRepairResult>;
}

export function StreakLossModal({
  lostStreak, missedDays, shieldCount, onRestore, onStartFresh, streakRepairAvailable, planActive, onUseRepair,
}: Props) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const open = lostStreak > 0 && missedDays > 0;
  const copy = getStreakLossCopy(lostStreak, missedDays, shieldCount);
  const canUseRepair = streakRepairAvailable && !copy.canRestore;
  const showRepairUpsell = open && !copy.canRestore && !canUseRepair && !planActive && shouldShowUpsell('streak-repair-upsell');

  useEffect(() => {
    if (showRepairUpsell) markUpsellShown('streak-repair-upsell');
  }, [showRepairUpsell]);

  async function handleRestore() {
    setBusy(true);
    setError(null);
    const ok = await onRestore();
    setBusy(false);
    if (!ok) setError('Something went wrong. Please try again.');
  }

  async function handleStartFresh() {
    setBusy(true);
    setError(null);
    await onStartFresh();
    setBusy(false);
  }

  async function handleUseRepair() {
    setBusy(true);
    setError(null);
    const result = await onUseRepair();
    setBusy(false);
    if (!result.ok) setError("That didn't work. Please try again.");
  }

  // No close button and no tap-outside: they pick one of the two choices, and
  // if they just leave the app, this is waiting for them next time.
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-ink-900/50"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="streak-loss-title"
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 340, damping: 28 }}
            className="w-full max-w-sm bg-paper rounded-sheet border border-line shadow-raised p-6 font-ui text-center flex flex-col items-center"
          >
            <Otter mood="supportive" size={80} className="mb-4" />

            <h2 id="streak-loss-title" className="font-display text-title font-bold text-ink-900 mb-2">
              {copy.title}
            </h2>
            <p className="text-sm text-ink-900/80 leading-relaxed mb-4">{copy.body}</p>

            <div
              className={`flex items-start gap-2.5 rounded-control px-4 py-3 text-sm mb-5 w-full text-left ${
                copy.canRestore ? 'bg-moss-50 text-moss-600' : 'bg-ink-900/5 text-ink-500'
              }`}
            >
              <Shield size={16} className="flex-shrink-0 mt-0.5" />
              <span>{copy.restoreNote}</span>
            </div>

            {error && <p className="text-sm text-ember-600 mb-3">{error}</p>}

            {copy.canRestore ? (
              <>
                <button
                  type="button"
                  autoFocus
                  disabled={busy}
                  onClick={handleRestore}
                  className="w-full py-3 rounded-control bg-ember-600 text-on-ember text-sm font-semibold hover:brightness-105 disabled:opacity-50 transition-all"
                >
                  {copy.restoreLabel}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleStartFresh}
                  className="w-full mt-2 py-3 rounded-control text-sm font-medium text-ink-500 hover:text-ink-900 hover:bg-ink-900/5 disabled:opacity-50 transition-colors"
                >
                  Start fresh
                </button>
                <p className="text-xs text-ink-500 text-center mt-1">Starting fresh can't be undone.</p>
              </>
            ) : canUseRepair ? (
              <>
                <button
                  type="button"
                  autoFocus
                  disabled={busy}
                  onClick={handleUseRepair}
                  className="w-full py-3 rounded-control bg-ember-600 text-on-ember text-sm font-semibold hover:brightness-105 disabled:opacity-50 transition-all"
                >
                  Use your monthly streak repair
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleStartFresh}
                  className="w-full mt-2 py-3 rounded-control text-sm font-medium text-ink-500 hover:text-ink-900 hover:bg-ink-900/5 disabled:opacity-50 transition-colors"
                >
                  Start fresh
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  autoFocus
                  disabled={busy}
                  onClick={handleStartFresh}
                  className="w-full py-3 rounded-control bg-ember-600 text-on-ember text-sm font-semibold hover:brightness-105 disabled:opacity-50 transition-all"
                >
                  Start fresh
                </button>
                {showRepairUpsell && (
                  <button
                    type="button"
                    onClick={() => navigate('/membership')}
                    className="w-full mt-3 py-2.5 rounded-control bg-gold-50 border border-gold-500/30 text-sm font-semibold text-gold-700 hover:brightness-105 transition-all flex items-center justify-center gap-1.5"
                  >
                    <PlusBadge label="Plus" /> members get one streak repair a month
                  </button>
                )}
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}