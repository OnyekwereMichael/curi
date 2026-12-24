import { useEffect, useState } from 'react';
import { animate, motion } from 'framer-motion';
import { Share2, Shield, Check, Award, Zap } from 'lucide-react';
import { createMilestoneImage, shareMilestone } from '../lib/milestoneShare';
import { getNextTier, getStreakTier } from '../lib/streakTiers';
import { usePrefersReducedMotion } from '../lib/useReducedMotionPref';
import { feedback } from '../lib/feedback';
import { useAuth } from '../contexts/AuthContext';
import { MILESTONE_XP } from '../services/xp';
import { Modal } from './ui/Modal';
import { Confetti } from './home/Confetti';
import { StreakArt } from './streak/StreakArt';

const SHOW_DELAY_MS = 1200; // lets them see their quiz result first
// Which milestones have a badge, and which of those pay XP (see the badges table).
const BADGE_DAYS = [3, 7, 14, 30, 60, 100, 365];
const XP_DAYS = [7, 30, 60, 100];

interface Props {
  milestone: number | null; // the streak length when a milestone was just reached
  shieldEarned: boolean;
  onClose: () => void;
}

type ShareState = 'idle' | 'working' | 'copied' | 'failed';

export function MilestoneModal({ milestone, shieldEarned, onClose }: Props) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (milestone === null) {
      setVisible(false);
      return;
    }
    const timer = setTimeout(() => setVisible(true), SHOW_DELAY_MS);
    return () => clearTimeout(timer);
  }, [milestone]);

  return (
    <Modal open={visible && milestone !== null} onClose={onClose} label={`${milestone} day streak`} dismissOnBackdrop={false}>
      {milestone !== null && <Celebration days={milestone} shieldEarned={shieldEarned} onClose={onClose} />}
    </Modal>
  );
}

/** Counts up to the streak number. */
function BigNumber({ days }: { days: number }) {
  const reduce = usePrefersReducedMotion();
  const [shown, setShown] = useState(reduce ? days : 0);
  useEffect(() => {
    if (reduce) return;
    const run = animate(0, days, { duration: 1, delay: 0.35, ease: 'easeOut', onUpdate: (v) => setShown(Math.round(v)) });
    return () => run.stop();
  }, [days, reduce]);
  return <>{reduce ? days : shown}</>;
}

function Celebration({ days, shieldEarned, onClose }: { days: number; shieldEarned: boolean; onClose: () => void }) {
  const { user } = useAuth();
  // First name only: this goes on an image people post publicly, so never the email.
  const name: string = (user?.user_metadata?.full_name || user?.user_metadata?.name || '').split(' ')[0];
  const tier = getStreakTier(days);
  const next = getNextTier(days);
  const date = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const [image, setImage] = useState<File | null>(null);
  const [shareState, setShareState] = useState<ShareState>('idle');

  useEffect(() => {
    feedback.celebrate();
  }, []);

  // The image is made ahead of time, so tapping Share can open the share sheet
  // instantly. Phones only allow that straight after a tap.
  useEffect(() => {
    let cancelled = false;
    createMilestoneImage(days, name).then((file) => {
      if (!cancelled) setImage(file);
    });
    return () => {
      cancelled = true;
    };
  }, [days, name]);

  async function handleShare() {
    setShareState('working');
    const result = await shareMilestone(days, image);
    setShareState(result === 'copied' || result === 'failed' ? result : 'idle');
  }

  const rise = (delay: number) => ({
    initial: { opacity: 0, y: 16 },
    animate: { opacity: 1, y: 0 },
    transition: { delay, duration: 0.35 },
  });
  const chip = 'inline-flex items-center gap-1.5 rounded-full bg-black/20 px-3 py-1.5 text-xs font-bold';

  return (
    <div
      className="fixed inset-0 overflow-y-auto font-ui text-white"
      style={{ background: `linear-gradient(180deg, ${tier.bg[0]} 0%, ${tier.bg[1]} 55%, ${tier.bg[2]} 100%)` }}
    >
      <Confetti count={48} />
      <div className="mx-auto flex min-h-full max-w-md flex-col items-center px-6 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] text-center">
        <motion.p {...rise(0.05)} className="text-2xl font-extrabold leading-none tracking-tight">curi</motion.p>

        <div className="flex flex-1 flex-col items-center justify-center">
          <motion.div
            initial={{ scale: 0.3, opacity: 0, y: 40 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 220, damping: 13 }}
            className="aspect-[320/340] w-[min(74vw,28vh,320px)]"
          >
            <motion.div className="h-full w-full" animate={{ y: [0, -8, 0] }} transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}>
              <StreakArt tier={tier} />
            </motion.div>
          </motion.div>

          <motion.p
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.3, type: 'spring', stiffness: 260, damping: 14 }}
            className="bg-gradient-to-b from-[#FFF9DC] to-[#FFE58F] bg-clip-text font-extrabold leading-none tracking-tight text-transparent text-[min(34vw,15vh,160px)] tabular-nums"
          >
            <BigNumber days={days} />
          </motion.p>
          <motion.h2 {...rise(0.55)} className="text-3xl font-extrabold leading-tight [@media(max-height:720px)]:text-2xl">day streak</motion.h2>
          <motion.p {...rise(0.7)} className="mt-2 text-sm font-semibold text-white/90 [@media(max-height:720px)]:mt-1 [@media(max-height:720px)]:text-xs">
            <span className="font-extrabold">{tier.title}.</span> {tier.line}
          </motion.p>

          <motion.div {...rise(0.85)} className="mt-3 flex flex-wrap justify-center gap-2 [@media(max-height:720px)]:mt-2">
            {shieldEarned && <span className={chip}><Shield size={14} aria-hidden="true" /> Streak Shield earned</span>}
            {XP_DAYS.includes(days) && <span className={chip}><Zap size={14} aria-hidden="true" /> +{MILESTONE_XP} XP</span>}
            {BADGE_DAYS.includes(days) && <span className={chip}><Award size={14} aria-hidden="true" /> New badge</span>}
          </motion.div>
        </div>

        <motion.div {...rise(1)} className="w-full">
          <div className="mt-3 flex items-center justify-between gap-3 border-b border-white/30 pb-2 text-sm font-bold text-white/75">
            <span className="truncate">{name}</span>
            <span className="shrink-0">{date}</span>
          </div>
          {next && (
            <p className="mt-2 text-xs font-semibold text-white/80">
              Next: {next.title} at {next.days} days, {next.days - days} to go
            </p>
          )}
          <button
            type="button"
            onClick={onClose}
            className="mt-3 w-full cursor-pointer rounded-full bg-white py-3.5 [@media(max-height:720px)]:mt-2 [@media(max-height:720px)]:py-2.5 text-base font-extrabold shadow-[0_4px_0_rgb(0_0_0/0.25)] active:translate-y-0.5"
            style={{ color: tier.bg[2] }}
          >
            Continue
          </button>
          <button
            type="button"
            onClick={handleShare}
            disabled={shareState === 'working'}
            className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border-2 border-white/60 py-3 text-sm font-bold disabled:opacity-60 [@media(max-height:720px)]:mt-2 [@media(max-height:720px)]:py-2"
          >
            {shareState === 'copied' ? <Check size={16} aria-hidden="true" /> : <Share2 size={16} aria-hidden="true" />}
            {shareState === 'working' ? 'Sharing...' : shareState === 'copied' ? 'Copied to clipboard' : 'Share my streak'}
          </button>
          {shareState === 'failed' && (
            <p role="alert" className="mt-2 text-xs font-semibold">Couldn't share from this device. Try again in a moment.</p>
          )}
        </motion.div>
      </div>
    </div>
  );
}
