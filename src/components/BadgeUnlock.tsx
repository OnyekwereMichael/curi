import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BadgeMedal, badgeHint, type BadgeTier } from './BadgeMedal';
import { Modal } from './ui/Modal';
import { Confetti } from './home/Confetti';
import { useAuth } from '../contexts/AuthContext';
import { syncXp, XP_UPDATED_EVENT } from '../services/xp';
import { supabase } from '../lib/superbase';
import { usePrefersReducedMotion } from '../lib/useReducedMotionPref';

/** Tells the bell to look again, so its count matches what was just celebrated. */
export const BADGES_UNLOCKED_EVENT = 'curi:badges-unlocked';

const RECENT_MS = 3 * 24 * 60 * 60 * 1000;
const SHOWN = 6;
const seenKey = (userId: string) => `curi:badges-seen:${userId}`;

interface Unlocked {
  key: string;
  name: string;
  kind: string;
  threshold: number;
  param: string | null;
  color: BadgeTier;
}

function readSeen(userId: string): string[] | null {
  try {
    const raw = localStorage.getItem(seenKey(userId));
    return raw ? (JSON.parse(raw) as string[]) : null;
  } catch {
    return null;
  }
}

function writeSeen(userId: string, keys: string[]) {
  try {
    localStorage.setItem(seenKey(userId), JSON.stringify(keys));
  } catch {
    /* storage unavailable: it may be celebrated again */
  }
}

/** Home screen celebration for badges this device hasn't shown yet. */
export function BadgeUnlock({ hold = false }: { hold?: boolean }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const reduce = usePrefersReducedMotion();
  const [fresh, setFresh] = useState<Unlocked[]>([]);
  const [earned, setEarned] = useState<string[]>([]);
  const [open, setOpen] = useState(false);

  const check = useCallback(async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from('user_badges')
      .select('earned_at, badges(key, name, kind, threshold, param, color)')
      .order('earned_at', { ascending: false });
    if (error) return console.warn('badge check failed', error.message);
    const rows = (data as unknown as { earned_at: string; badges: Unlocked | null }[]).filter((r) => r.badges);
    const seen = readSeen(user.id);
    // First time on this device: only recent ones are news, not a whole back catalogue.
    const news = rows.filter((r) => (seen ? !seen.includes(r.badges!.key) : Date.now() - Date.parse(r.earned_at) < RECENT_MS));
    setEarned(rows.map((r) => r.badges!.key));
    if (news.length) {
      setFresh(news.map((r) => r.badges!));
      window.dispatchEvent(new Event(BADGES_UNLOCKED_EVENT));
    } else if (!seen) {
      writeSeen(user.id, rows.map((r) => r.badges!.key));
    }
  }, [user]);

  useEffect(() => {
    // Badges are only granted when the server syncs, so ask for that first.
    syncXp().then(check);
    window.addEventListener(XP_UPDATED_EVENT, check);
    return () => window.removeEventListener(XP_UPDATED_EVENT, check);
  }, [check]);

  // Wait for any other popup to be closed before celebrating.
  useEffect(() => {
    if (!fresh.length || open || hold) return;
    const timer = setInterval(() => {
      if (!document.querySelector('[aria-modal="true"]')) setOpen(true);
    }, 1000);
    return () => clearInterval(timer);
  }, [fresh, open, hold]);

  function close(view: boolean) {
    if (user) writeSeen(user.id, earned);
    const keys = fresh.map((b) => b.key);
    setOpen(false);
    setFresh([]);
    if (view) navigate('/profile#trophies', { state: { highlight: keys } });
  }

  const many = fresh.length > 1;
  const single = fresh[0];

  return (
    <Modal open={open && !!single} onClose={() => close(false)} label="New badge unlocked">
      {single && (
        <>
          <motion.div
            initial={reduce ? false : { opacity: 0, scale: 0.9, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            className="w-full max-w-sm rounded-sheet bg-surface border-2 border-ink-900 shadow-modal px-6 py-7 text-center font-ui"
          >
            <p className="ps-mono text-ember-600">Achievement unlocked</p>
            <h2 className="mt-1 font-display text-2xl font-bold text-ink-900">
              {many ? `${fresh.length} new badges!` : 'New badge unlocked!'}
            </h2>
            <ul className="mt-5 flex flex-wrap justify-center gap-4">
              {fresh.slice(0, SHOWN).map((b, i) => (
                <motion.li
                  key={b.key}
                  initial={reduce ? false : { scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ delay: 0.2 + i * 0.12, type: 'spring', stiffness: 220, damping: 14 }}
                  className="flex flex-col items-center w-24"
                >
                  <BadgeMedal kind={b.kind} tier={b.color} size={many ? 64 : 120} />
                  <span className="mt-2 text-sm font-bold leading-tight text-ink-900">{b.name}</span>
                  <span className="mt-0.5 text-[11px] leading-snug text-ink-500">{badgeHint(b.kind, b.threshold, b.param)}</span>
                </motion.li>
              ))}
            </ul>
            {fresh.length > SHOWN && <p className="mt-3 text-xs font-semibold text-ink-500">and {fresh.length - SHOWN} more</p>}
            <button
              onClick={() => close(true)}
              className="mt-6 w-full min-h-12 rounded-full border-2 border-ink-900 bg-gold-500 text-sm font-bold text-night"
            >
              {many ? 'See my badges' : 'See my badge'}
            </button>
            <button onClick={() => close(false)} className="mt-2 w-full py-2 text-sm font-semibold text-ink-500 hover:text-ink-900">
              Later
            </button>
          </motion.div>
          <Confetti />
        </>
      )}
    </Modal>
  );
}
