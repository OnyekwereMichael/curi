import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUp, Gem, X } from 'lucide-react';
import { COMPETITION, GEM_ERA, formatGemStartDate, formatStoreOpenDate, isGemEra } from '../lib/leaderboardConfig';
import './gem-announce.css';

type Phase = 'before' | 'live' | 'store';
const HIDE_KEY = 'curi_gem_strip_hidden';
/** Set the first time someone taps the button themselves: the pointing arrow is for people who have not yet. */
const TAPPED_KEY = 'curi_gem_explainer_tapped';
/** Session flag: the explainer opens on its own once each time someone comes back to the app. */
const AUTO_KEY = 'curi_gem_explainer_auto';
const TWO_WEEKS = 14 * 24 * 60 * 60 * 1000;

/** Which announcement to show now. After two weeks of the store being open, nothing: it has stopped being news. */
function currentPhase(now = Date.now()): Phase | null {
  if (!isGemEra(now)) return 'before';
  if (now < GEM_ERA.storeOpensAt.getTime()) return 'live';
  if (now < GEM_ERA.storeOpensAt.getTime() + TWO_WEEKS) return 'store';
  return null;
}

function messages(phase: Phase): string[] {
  const start = formatGemStartDate();
  const open = formatStoreOpenDate();
  if (phase === 'before') {
    return [
      'Big update: weekly cash prizes are being replaced by gems',
      `The last cash week closes ${start}. After that, the top 10 each week win gems`,
      'Spend gems in the new Gem Store: profile frames, rare cards, a say in what we build',
      'Tap "What\'s changing" to see exactly how it works',
    ];
  }
  if (phase === 'live') {
    return [
      'Gems are here: the top 10 each week now win gems instead of cash',
      `The Gem Store opens ${open}. Start saving`,
      'Tap "What\'s changing" to see what gems can do',
    ];
  }
  return [
    'The Gem Store is open: frames, rare Vault cards, Word of the Day and more',
    'Top 10 each week win gems. Tap "What\'s changing" for the full list',
  ];
}

function flag(store: 'local' | 'session', key: string, set?: string): string | null {
  try {
    const st = store === 'local' ? localStorage : sessionStorage;
    if (set !== undefined) st.setItem(key, set);
    return st.getItem(key);
  } catch {
    return null;
  }
}

function hiddenToday(): boolean {
  try {
    return localStorage.getItem(HIDE_KEY) === new Date().toDateString();
  } catch {
    return false;
  }
}

/** Marquee strip for the top of Home, plus the explainer it opens. Closing the strip hides it until tomorrow. */
export function GemAnnouncement() {
  const phase = currentPhase();
  const [hidden, setHidden] = useState(hiddenToday);
  const [open, setOpen] = useState(false);
  const [tapped, setTapped] = useState(() => flag('local', TAPPED_KEY) === '1');

  // Opens by itself once per visit, a moment after Home appears, so people who never tap the button still see the news.
  // If another popup is on screen it waits and tries again. Someone who hid the strip today has already seen it, so no popup.
  useEffect(() => {
    if (!phase || hidden || flag('session', AUTO_KEY)) return;
    let tries = 0;
    const timer = window.setInterval(() => {
      tries += 1;
      if (document.documentElement.dataset.modalOpen && tries < 6) return;
      window.clearInterval(timer);
      if (!document.documentElement.dataset.modalOpen) {
        flag('session', AUTO_KEY, '1');
        setOpen(true);
      }
    }, tries === 0 ? 1200 : 1500);
    return () => window.clearInterval(timer);
  }, [phase, hidden]);

  if (!phase || hidden) return null;

  const items = messages(phase);
  const dur = Math.max(30, items.join('').length * 0.45);

  function hide() {
    try { localStorage.setItem(HIDE_KEY, new Date().toDateString()); } catch { /* storage unavailable */ }
    setHidden(true);
  }

  return (
    <>
      <div className="ga-strip" role="region" aria-label="Announcement: cash prizes are becoming gems">
        <Gem size={16} className="shrink-0" style={{ color: '#F2D24F' }} aria-hidden="true" />
        <div className="ga-viewport">
          <div className="ga-track" style={{ ['--ga-dur' as string]: `${dur}s` }}>
            {items.map((t, i) => <span key={i} className="ga-item">{t}</span>)}
            {items.map((t, i) => <span key={`d${i}`} className="ga-item ga-dup" aria-hidden="true">{t}</span>)}
          </div>
        </div>
        <span className="ga-btnwrap">
          <button type="button" className="ga-btn" onClick={() => { flag('local', TAPPED_KEY, '1'); setTapped(true); setOpen(true); }}>What's changing</button>
          {!tapped && (
            <span className="ga-arrow" aria-hidden="true">
              <ArrowUp size={18} strokeWidth={3} />
              <span>Tap here</span>
            </span>
          )}
        </span>
        <button type="button" className="ga-x" onClick={hide} aria-label="Hide this until tomorrow"><X size={16} aria-hidden="true" /></button>
      </div>
      <GemExplainer open={open} phase={phase} onClose={() => setOpen(false)} />
    </>
  );
}

const SPEND = [
  'Profile frames and titles that everyone sees',
  'Share-card themes for your word and fact cards',
  'Rare Vault cards, new every week',
  'Word of the Day: pick the word the whole app learns',
  'Theme Setter: choose the week\'s Fact or Fiction category',
  'Deep Dive pass: the story behind a word',
  'Question Master: write a Fact or Fiction question',
  'Curi Council seat: vote on what we build next',
  'Champion Room: host a public game (for weekly champions)',
  'Limited-edition seasonal frames',
];

function GemExplainer({ open, phase, onClose }: { open: boolean; phase: Phase; onClose: () => void }) {
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);

  const timeline: { when: string; what: string; now: boolean }[] = [
    { when: `Until ${formatGemStartDate()}`, what: 'Weekly cash prizes run as they do today.', now: phase === 'before' },
    { when: `From ${formatGemStartDate()}`, what: 'The top 10 each week win gems instead of cash.', now: phase === 'live' },
    { when: `From ${formatStoreOpenDate()}`, what: 'The Gem Store is open and you can start spending.', now: phase === 'store' },
  ];

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}
        >
          <motion.div
            role="dialog" aria-modal="true" aria-labelledby="gem-explainer-title" onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="relative flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-sheet bg-paper font-ui text-ink-900 shadow-raised sm:rounded-sheet"
          >
            <div className="flex items-start justify-between gap-3 px-6 pb-3 pt-6">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-ember-600">Big update</p>
                <h2 id="gem-explainer-title" className="mt-1 font-display text-2xl font-bold leading-tight">Gems are replacing cash prizes</h2>
              </div>
              <button type="button" onClick={onClose} aria-label="Close" className="shrink-0 rounded-full p-2 text-ink-500 hover:bg-ink-900/5 hover:text-ink-900">
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 pb-4 text-sm leading-relaxed">
              <p className="text-ink-500">
                The weekly reward is changing from cash to gems: something you earn by learning and spend on things you will see and use inside Curi.
                The leaderboard works the same way. Earn XP every day, and finish in the top 10 for the week.
              </p>

              <h3 className="mb-2 mt-5 text-xs font-bold uppercase tracking-wide text-ink-500">When</h3>
              <ol className="flex flex-col gap-2">
                {timeline.map((t) => (
                  <li key={t.when} className={`rounded-control border px-3.5 py-2.5 ${t.now ? 'border-ink-900 bg-surface' : 'border-line'}`}>
                    <p className="font-bold">{t.when}{t.now && <span className="ml-2 rounded-full bg-gold-50 px-2 py-0.5 text-[11px] font-bold text-gold-700">Now</span>}</p>
                    <p className="text-ink-500">{t.what}</p>
                  </li>
                ))}
              </ol>

              <h3 className="mb-2 mt-5 text-xs font-bold uppercase tracking-wide text-ink-500">What you earn each week</h3>
              <ul className="grid grid-cols-3 gap-2 text-center">
                {GEM_ERA.awards.map((a) => (
                  <li key={a.from} className="rounded-control border border-line px-2 py-3">
                    <p className="font-display text-xl font-bold tabular-nums">{a.gems}</p>
                    <p className="text-xs text-ink-500">gems</p>
                    <p className="mt-1 text-xs font-semibold">{a.from === a.to ? `${ordinal(a.from)} place` : `${ordinal(a.from)} to ${ordinal(a.to)}`}</p>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-ink-500">You need at least {COMPETITION.minWeeklyXp} XP that week to qualify.</p>

              <h3 className="mb-2 mt-5 text-xs font-bold uppercase tracking-wide text-ink-500">What you can spend them on</h3>
              <ul className="flex flex-col gap-1.5">
                {SPEND.map((s) => <li key={s} className="flex gap-2"><span aria-hidden="true" className="text-ember-600">◆</span><span>{s}</span></li>)}
              </ul>

              <h3 className="mb-2 mt-5 text-xs font-bold uppercase tracking-wide text-ink-500">Good to know</h3>
              <ul className="flex flex-col gap-1.5 text-ink-500">
                <li>Gems can't be cashed out, gifted or traded.</li>
                <li>Gems last {GEM_ERA.expiryWeeks} weeks after you earn them. Frames, titles and other things you buy are yours to keep.</li>
                <li>Nothing in the Gem Store changes your XP or your rank.</li>
                <li>Cash prizes already won are paid as before.</li>
              </ul>
            </div>

            <div className="flex flex-col gap-2 border-t border-line px-6 py-4 sm:flex-row-reverse">
              <button type="button" onClick={() => { onClose(); navigate('/store'); }} className="ps-chip is-on min-h-11 flex-1 px-5 text-sm font-bold">Preview the Gem Store</button>
              <button type="button" onClick={onClose} className="ps-chip min-h-11 flex-1 px-5 text-sm font-bold">Got it</button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

function ordinal(n: number): string {
  return n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`;
}
