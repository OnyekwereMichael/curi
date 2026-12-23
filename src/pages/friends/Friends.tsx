import { useCallback, useEffect, useState } from 'react';
import { PageHero } from '../../components/PageHero';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { ChevronLeft, Flame, Copy, Check, UserMinus, Users } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { Otter } from '../../components/Otter';
import {
  getFriendsData,
  getInviteCode,
  inviteLink,
  acceptInvite,
  removeFriend,
  setStreakBuddy,
  setHideFromBoard,
  type FriendsData,
} from '../../services/social';
import { cn } from '../../lib/utils';
import '../../components/page-skin.css';
import '../../components/home/home.css';
import { Rise } from '../../components/home/Rise';
import { CountIn } from '../../components/home/CountIn';
import { listRow, spring } from '../../components/home/variants';
import { pop, stagger } from '../../components/flow/variants';
import { SpinTick } from '../../components/flow/Reveal';
import { usePrefersReducedMotion } from '../../lib/useReducedMotionPref';

export function FriendsPage() {
  const navigate = useNavigate();
  const reduceMotion = usePrefersReducedMotion();
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState<FriendsData | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [code, setCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [enterCode, setEnterCode] = useState(params.get('code') ?? '');
  const [accepting, setAccepting] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const load = useCallback(() => {
    getFriendsData()
      .then(setData)
      .catch((e) => {
        console.error('getFriendsData failed', e);
        setLoadFailed(true);
      });
  }, []);

  useEffect(() => {
    load();
    getInviteCode().then(setCode).catch((e) => console.error('getInviteCode failed', e));
  }, [load]);

  async function handleCopy() {
    if (!code) return;
    const link = inviteLink(code);
    try {
      if (navigator.share) await navigator.share({ title: 'Join me on Curi', text: `Be my word buddy on Curi. Code: ${code}`, url: link });
      else await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // user dismissed the share sheet — nothing to do
    }
  }

  async function handleAccept(e: React.FormEvent) {
    e.preventDefault();
    if (!enterCode.trim()) return;
    setAccepting(true);
    setNotice(null);
    try {
      const name = await acceptInvite(enterCode);
      setNotice({ kind: 'ok', text: `You and ${name} are now friends.` });
      setEnterCode('');
      if (params.has('code')) setParams({}, { replace: true });
      load();
    } catch (err) {
      setNotice({ kind: 'error', text: err instanceof Error ? err.message : 'Could not use that code.' });
    } finally {
      setAccepting(false);
    }
  }

  async function run(action: () => Promise<void>, errorText: string) {
    setNotice(null);
    try {
      await action();
      load();
    } catch (err) {
      console.error(errorText, err);
      setNotice({ kind: 'error', text: errorText });
    }
  }

  function handleRemove(id: string, name: string) {
    if (!window.confirm(`Remove ${name} from your friends?`)) return;
    run(() => removeFriend(id), 'Could not remove that friend.');
  }

  return (
    <AppShell title="Friends">
      <MotionConfig reducedMotion={reduceMotion ? 'always' : 'never'}>
      <div className={`page-skin py-5 w-full flex flex-col gap-5 home-page${reduceMotion ? '' : ' home-motion'}`}>
        <div className="flex items-center gap-3">
          <motion.button
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={spring}
            whileTap={{ scale: 0.8, x: -6 }}
            onClick={() => navigate('/profile')}
            aria-label="Back"
            className="text-ink-500 hover:text-ink-900"
          >
            <ChevronLeft size={20} />
          </motion.button>
        </div>

        <PageHero caption="Friends" title="Learn with your" accent="friends" animated />

        <AnimatePresence>
          {notice && (
            <motion.p
              key={notice.text}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1, x: notice.kind === 'error' ? [0, -9, 9, -6, 6, 0] : 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className={cn('text-sm font-ui rounded-control px-3 py-2', notice.kind === 'ok' ? 'bg-moss-50 text-moss-600' : 'bg-ember-50 text-ember-600')}
            >
              {notice.text}
            </motion.p>
          )}
        </AnimatePresence>

        {!data && !loadFailed && (
          <div className="flex flex-col items-center justify-center text-center gap-3 py-16">
            <Otter mood="thinking" size={72} breathe />
            <p className="text-sm text-ink-500">Loading your friends…</p>
          </div>
        )}
        {loadFailed && <p className="text-sm text-ink-500 text-center py-10">Couldn't load your friends. Try again in a moment.</p>}

        {/* Invite */}
        <Rise delay={0.2}>
        <div className="bg-surface rounded-card border border-line shadow-card p-4 flex flex-col gap-3 font-ui">
          <p className="text-sm font-semibold text-ink-900">Invite a friend</p>
          <div className="flex items-center gap-2">
            <span className="flex-1 min-w-0 text-center tracking-[0.2em] font-display text-lg font-bold text-ink-900 bg-ink-900/5 rounded-control py-2">
              {/* The code's characters drop into place one by one. */}
              <motion.span key={code ?? 'waiting'} variants={stagger} initial="hidden" animate="show" aria-label={code ?? undefined}>
                {[...(code ?? '········')].map((c, i) => (
                  <motion.span key={i} className="inline-block" variants={pop} aria-hidden={code ? true : undefined}>
                    {c}
                  </motion.span>
                ))}
              </motion.span>
            </span>
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={handleCopy}
              disabled={!code}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-control bg-ink-900 text-paper text-sm font-semibold disabled:opacity-40"
            >
              <SpinTick key={copied ? 'done' : 'copy'}>{copied ? <Check size={15} /> : <Copy size={15} />}</SpinTick>
              {copied ? 'Copied' : 'Share'}
            </motion.button>
          </div>
          <p className="text-xs text-ink-500">One-time code, good for 14 days. Friends see only your first name and weekly XP.</p>

          <form onSubmit={handleAccept} className="flex gap-2 pt-3 border-t border-line">
            <input
              value={enterCode}
              onChange={(e) => setEnterCode(e.target.value.toUpperCase())}
              maxLength={8}
              placeholder="Got a code? Enter it"
              className="flex-1 min-w-0 bg-surface border border-line-strong rounded-control px-4 py-2.5 text-sm text-ink-900 placeholder:text-ink-500/60 focus:outline-none focus:ring-2 focus:ring-ink-900/20 uppercase"
            />
            <motion.button
              whileTap={{ scale: 0.9 }}
              type="submit"
              disabled={accepting || !enterCode.trim()}
              className="px-4 rounded-control border-2 border-line-strong text-ink-900 text-sm font-semibold disabled:opacity-40"
            >
              Add
            </motion.button>
          </form>
        </div>
        </Rise>

        {data && data.friendsCount === 0 && (
          <div className="text-center py-6 text-ink-500 text-sm font-ui flex flex-col items-center gap-2">
            <motion.div initial={{ scale: 0, rotate: -120 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 14, delay: 0.3 }}>
              <Users size={28} className="text-ink-500/60" />
            </motion.div>
            No friends yet. Share your code to start a weekly board and streak buddies.
          </div>
        )}

        {data && data.friendsCount > 0 && (
          <>
            {data.streakBuddy ? (
              <Rise>
              <div className="bg-surface rounded-card border border-line shadow-card p-4 flex items-center gap-3 font-ui">
                <div className="flex -space-x-2 flex-shrink-0">
                  <motion.div
                    initial={{ x: -28, rotate: -200, opacity: 0 }}
                    whileInView={{ x: 0, rotate: 0, opacity: 1, transition: { ...spring, delay: 0.3 } }}
                    viewport={{ once: true }}
                    className="w-9 h-9 rounded-full bg-ember-600 text-on-ember flex items-center justify-center text-xs font-bold ring-2 ring-surface"
                  >
                    You
                  </motion.div>
                  <motion.div
                    initial={{ x: 28, rotate: 200, opacity: 0 }}
                    whileInView={{ x: 0, rotate: 0, opacity: 1, transition: { ...spring, delay: 0.3 } }}
                    viewport={{ once: true }}
                    className="w-9 h-9 rounded-full bg-moss-600 text-paper flex items-center justify-center text-xs font-bold ring-2 ring-surface"
                  >
                    {data.streakBuddy.name[0]}
                  </motion.div>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-ink-900">Streak buddies with {data.streakBuddy.name}</p>
                  <p className="text-xs text-ink-500">
                    <CountIn value={data.streakBuddy.daysTogether} delay={0.3} /> day{data.streakBuddy.daysTogether !== 1 ? 's' : ''} together
                    {data.streakBuddy.bothDoneToday ? ' · both done today' : ' · finish today\'s quiz to keep it going'}
                  </p>
                </div>
                <button
                  onClick={() => run(() => setStreakBuddy(null), 'Could not end the streak buddy.')}
                  className="text-xs text-ink-500 hover:text-ember-600 flex-shrink-0"
                >
                  End
                </button>
              </div>
              </Rise>
            ) : (
              <p className="text-xs text-ink-500 font-ui text-center">Tap "Be buddies" next to a friend to start a shared streak.</p>
            )}

            <Rise>
            <div>
              <div className="flex items-baseline justify-between mb-2">
                <h2 className="font-display text-heading font-bold text-ink-900">This week</h2>
                <span className="text-xs text-ink-500 font-ui">Resets Monday</span>
              </div>
              <div className="bg-surface rounded-card border border-line shadow-card divide-y divide-line font-ui">
                <AnimatePresence>
                {data.leaderboard.map((f, i) => (
                  <motion.div key={f.id} layout="position" {...listRow(i)} className={cn('flex items-center justify-between gap-2 px-4 py-3', f.isMe && 'bg-ember-50/60')}>
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-xs font-semibold text-ink-500 w-4">{i + 1}</span>
                      <span className="text-sm font-semibold text-ink-900 truncate">{f.isMe ? 'You' : f.name}</span>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <span className="text-sm font-semibold text-ink-900 flex items-center gap-1">
                        <Flame size={13} className="home-flicker text-gold-500" />
                        <CountIn value={f.weeklyXp} delay={0.3} /> XP
                      </span>
                      {!f.isMe && (
                        <>
                          {data.streakBuddy?.id !== f.id && (
                            <motion.button
                              whileTap={{ scale: 0.85 }}
                              onClick={() => run(() => setStreakBuddy(f.id), 'Could not set your streak buddy.')}
                              className="text-xs font-semibold text-ember-600 hover:underline"
                            >
                              Be buddies
                            </motion.button>
                          )}
                          <button onClick={() => handleRemove(f.id, f.name)} aria-label={`Remove ${f.name}`} className="text-ink-500 hover:text-ember-600">
                            <UserMinus size={15} />
                          </button>
                        </>
                      )}
                    </div>
                  </motion.div>
                ))}
                </AnimatePresence>
              </div>
              <p className="text-xs text-ink-500 mt-2">Only people you add. No public rankings.</p>
            </div>
            </Rise>
          </>
        )}

        {data && (
          <Rise>
          <label className="flex items-center justify-between gap-3 text-sm text-ink-900 font-ui bg-surface rounded-card border border-line shadow-card px-4 py-3.5 cursor-pointer">
            <span>
              Hide me from leaderboards
              <span className="block text-xs text-ink-500">
                You won't appear on the global or friends' boards, and you can't win weekly rewards while hidden.
              </span>
            </span>
            <input
              type="checkbox"
              checked={data.hidden}
              onChange={(e) => run(() => setHideFromBoard(e.target.checked), 'Could not save that setting.')}
              className="w-5 h-5 accent-ember-600 flex-shrink-0"
            />
          </label>
          </Rise>
        )}
      </div>
      </MotionConfig>
    </AppShell>
  );
}
