import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { ArrowLeft, Coins, Gem, Lock, Star } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { PageHero } from '../../components/PageHero';
import { PotShop } from '../../components/wordpot/PotShop';
import { useAuth } from '../../contexts/AuthContext';
import { LEVELS, servedWords, stars, titleFor, twistsFor, type Game } from '../../lib/wordPot/engine';
import { loadProgress, saveProgress, type PotProgress, type Win } from '../../lib/wordPot/progress';
import { usePrefersReducedMotion } from '../../lib/useReducedMotionPref';
import { finishPotLevel, getWordPot, type PotState } from '../../services/wordPot';
import { syncXpAndNotify } from '../../services/xp';
import { WordPotGame } from './WordPotGame';
import '../../components/page-skin.css';
import './wordpot.css';

/** Word Pot: the level map, and the level being played on top of it. */
export function WordPotPage() {
  const { user } = useAuth();
  const userId = user?.id ?? 'guest';
  const navigate = useNavigate();
  const reduceMotion = usePrefersReducedMotion();
  const [progress, setProgress] = useState<PotProgress>(() => loadProgress(userId));
  const [pot, setPot] = useState<PotState | null>(null);
  /** `run` changes on a retry so the level starts fresh. */
  const [playing, setPlaying] = useState<{ index: number; run: number } | null>(null);
  const sending = useRef(false);

  const keep = useCallback((change: (p: PotProgress) => PotProgress) => {
    setProgress((p) => {
      const next = change(p);
      saveProgress(userId, next);
      return next;
    });
  }, [userId]);

  /** Sends cleared levels the server hasn't got, oldest level first. Failures wait for next time. */
  const sync = useCallback(async () => {
    if (sending.current) return;
    sending.current = true;
    const sent: Win[] = [];
    let awarded = false;
    for (const win of [...loadProgress(userId).pending].sort((a, b) => a.level - b.level)) {
      try {
        const xp = await finishPotLevel(win.level, win.words, win.stars, win.helped);
        awarded ||= xp.awarded > 0;
        sent.push(win);
      } catch (e) {
        console.warn('finishPotLevel failed', e);
        break;
      }
    }
    sending.current = false;
    if (!sent.length) return;
    keep((p) => ({ ...p, pending: p.pending.filter((w) => !sent.some((s) => s.level === w.level && s.stars === w.stars)) }));
    if (awarded) syncXpAndNotify();
  }, [userId, keep]);

  // Testing only, and left out of the live build: /play/word-pot?coins=250 adds coins on this device.
  const granted = useRef(false);
  useEffect(() => {
    if (!import.meta.env.DEV || !user || granted.current) return;
    const url = new URL(window.location.href);
    const extra = Number(url.searchParams.get('coins'));
    if (!(extra > 0)) return;
    granted.current = true;
    keep((p) => ({ ...p, coins: p.coins + extra }));
    url.searchParams.delete('coins');
    window.history.replaceState(window.history.state, '', url);
  }, [user, keep]);

  useEffect(() => {
    getWordPot()
      .then((state) => {
        setPot(state);
        keep((p) => {
          // The server's record plus wins still waiting to be sent. A win it can't be told about is replayed,
          // otherwise every level after it would be refused.
          const merged: Record<number, number> = {};
          for (const [level, won] of Object.entries(state.stars)) merged[+level] = won;
          for (const win of p.pending) merged[win.level] = Math.max(win.stars, merged[win.level] ?? 0);
          return { ...p, stars: merged };
        });
        void sync();
      })
      .catch((e) => console.warn('getWordPot failed', e));
  }, [keep, sync]);

  const finish = useCallback((game: Game) => {
    const level = game.level.level;
    const won = stars(game);
    keep((p) => {
      if (!won) return { ...p, coins: game.coins };
      return {
        ...p,
        coins: game.coins,
        stars: { ...p.stars, [level]: Math.max(won, p.stars[level] ?? 0) },
        pending: [...p.pending.filter((w) => w.level !== level), { level, words: servedWords(game), stars: won, helped: game.helpers.length > 0 }],
      };
    });
    if (won) window.setTimeout(() => void sync(), 0);
  }, [keep, sync]);

  const open = (index: number) => setPlaying((p) => ({ index, run: (p?.run ?? 0) + 1 }));
  const unlocked = (i: number) => i === 0 || !!progress.stars[LEVELS[i - 1].level];
  const total = Object.values(progress.stars).reduce((a, b) => a + b, 0);
  const toggle = (key: string) => keep((p) => ({ ...p, off: p.off.includes(key) ? p.off.filter((k) => k !== key) : [...p.off, key] }));
  const level = playing ? LEVELS[playing.index] : null;
  /** `coins` is what is left after paying. */
  const buyWithCoins = (key: string, coins: number) => keep((p) => ({ ...p, coins, bag: { ...p.bag, [key]: (p.bag[key] ?? 0) + 1 } }));
  const spendFromBag = (key: string) => keep((p) => ({ ...p, bag: { ...p.bag, [key]: Math.max(0, (p.bag[key] ?? 0) - 1) } }));
  const toShop = () => document.getElementById('word-pot')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });

  return (
    <AppShell title="Word Pot">
      <MotionConfig reducedMotion={reduceMotion ? 'always' : 'never'}>
        <div className="page-skin py-5 w-full flex flex-col gap-6 font-ui">
          <button type="button" onClick={() => navigate('/play')} className="self-start inline-flex items-center gap-1.5 text-sm font-semibold text-ink-500 hover:text-ink-900 min-h-10">
            <ArrowLeft size={16} />Play
          </button>
          <PageHero
            caption="Word Pot"
            title="Don't burn the"
            accent="pot"
            sub="Spell words from the letters and fill every plate before the fire wins. Every few levels the kitchen gets meaner."
            bubble="Think fast. The pot won't wait."
            mood="excited"
          />

          <div className="flex flex-wrap items-center justify-between gap-3 text-sm font-bold">
            <span className="inline-flex items-center gap-1.5 text-ink-900 tabular-nums"><Star size={15} className="text-gold-500 fill-current" />{total} of {LEVELS.length * 3} stars</span>
            <span className="flex gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-50 px-3 py-1 text-gold-700 tabular-nums"><Coins size={14} />{progress.coins} coins</span>
              {pot && <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-50 px-3 py-1 text-gold-700 tabular-nums"><Gem size={14} />{pot.wallet.balance} gems</span>}
            </span>
          </div>

          {pot && (
            <button type="button" onClick={toShop} className="ps-chip self-start px-4 min-h-10 text-xs font-bold inline-flex items-center gap-1.5">
              <Gem size={13} />Get kitchen helpers
            </button>
          )}

          <ol className="grid grid-cols-2 md:grid-cols-4 gap-2.5" aria-label="Levels">
            {LEVELS.map((l, i) => {
              const isOpen = unlocked(i);
              const won = progress.stars[l.level] ?? 0;
              const twists = twistsFor(l);
              return (
                <li key={l.level}>
                  <button
                    type="button"
                    disabled={!isOpen}
                    onClick={() => open(i)}
                    className="w-full h-full min-h-28 rounded-card bg-surface border border-line shadow-card p-2.5 flex flex-col items-start gap-1 text-left transition-transform enabled:hover:-translate-y-0.5 enabled:active:scale-[0.98] disabled:opacity-55"
                  >
                    <span className="flex w-full items-center justify-between">
                      <span className="font-display text-2xl font-bold text-ink-900">{l.level}</span>
                      {!isOpen && <Lock size={14} className="text-ink-500" aria-label="Locked" />}
                    </span>
                    <span className="text-[11px] font-semibold text-ink-500 leading-tight">{titleFor(l.level)} · {l.time}s</span>
                    {!!twists.length && <span className="text-[10px] font-semibold text-ember-600 leading-tight">{twists.join(' · ')}</span>}
                    <span className="mt-auto flex gap-0.5" role="img" aria-label={`${won} of 3 stars`}>
                      {[1, 2, 3].map((n) => <Star key={n} size={13} className={n <= won ? 'text-gold-500 fill-current' : 'text-line-strong'} />)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          {pot
            ? <PotShop state={pot} onBought={setPot} off={progress.off} onToggle={toggle} coins={{ balance: progress.coins, bag: progress.bag, onBuy: buyWithCoins }} />
            : <p className="text-xs text-ink-500 text-center">Gem helpers can't be reached right now. You can still play every level.</p>}
        </div>

        {playing && level && (
          <WordPotGame
            key={playing.run}
            level={level}
            coins={progress.coins}
            pot={pot}
            off={progress.off}
            bag={progress.bag}
            onCoinBuy={buyWithCoins}
            onBagUse={spendFromBag}
            onPot={setPot}
            onFinish={finish}
            onExit={(coins) => { keep((p) => ({ ...p, coins })); setPlaying(null); }}
            onRetry={(coins) => { keep((p) => ({ ...p, coins })); open(playing.index); }}
            onShop={(coins) => { keep((p) => ({ ...p, coins })); setPlaying(null); window.setTimeout(toShop, 60); }}
            onNext={playing.index + 1 < LEVELS.length ? () => open(playing.index + 1) : null}
          />
        )}
      </MotionConfig>
    </AppShell>
  );
}
