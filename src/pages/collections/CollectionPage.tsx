import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Search, Bookmark, ChevronRight, CheckCircle2, Sparkles, X, Clock, BookOpen, Lightbulb } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { AppShell } from '../../components/AppShell';
import { CountUp } from '../../components/CountUp';
import { Skeleton } from '../../components/ui/Skeleton';
import { cn } from '../../lib/utils';
import { fetchSavedWordsWithStatus, fetchSavedFactsWithStatus, type SavedWordRow, type SavedFactRow } from '../../services/collection';
import { getWordLists } from '../../services/collectionLists';
import { type WordList } from '../../services/collectionLists';
import { WordListsTab } from './WordListsTab';
import { ItemPreviewModal, type PreviewItem } from './ItemPreviewModal';
import { fetchReviewOverview, sessionCounts, whenLabel, type ReviewOverview, type Mastery } from '../../services/review';
import empty from '../../assets/empty.svg';
import { Otter } from '../../components/Otter';
import '../../components/page-skin.css';
import '../../components/home/home.css';
import { draw, pop, spinIn, stagger } from '../../components/flow/variants';
import { listRow, scene, word as rising } from '../../components/home/variants';
import { SpinTick } from '../../components/flow/Reveal';
import { usePrefersReducedMotion } from '../../lib/useReducedMotionPref';

type Tab = 'words' | 'facts' | 'lists';
type ReviewFilter = 'all' | 'word' | 'fact';
type StatusKey = 'due' | 'learning' | 'mastered' | 'saved';
type WordFilter = 'all' | StatusKey;

const REFRESH_EVERY_MS = 60_000;

interface Status {
    key: StatusKey;
    label: string;
    detail: string;
}

/**
 * One plain status per item, decided from the same facts the review itself uses:
 *  Review now  → due and a review will ask about it
 *  Learning    → in the review rotation, coming back on a schedule
 *  Mastered    → recalled well enough that it only needs an occasional check
 *  Saved       → kept, but it has no quiz questions yet, so a review can't ask about it
 */
function statusOf(mastery: Mastery, dueAt: string | null, isDue: boolean, reviewable: boolean, now: number): Status {
    if (!reviewable) return { key: 'saved', label: 'Saved', detail: 'No quiz questions yet' };
    if (isDue) return { key: 'due', label: 'Review now', detail: mastery === 'new' ? 'First review' : mastery === 'mastered' ? 'Check-in due' : 'Due' };
    if (mastery === 'mastered') return { key: 'mastered', label: 'Mastered', detail: `Next check ${whenLabel(dueAt, now)}` };
    return { key: 'learning', label: 'Learning', detail: `Next review ${whenLabel(dueAt, now)}` };
}

const CHIP: Record<StatusKey, string> = {
    due: 'bg-gold-50 text-gold-700',
    learning: 'bg-ink-900/5 text-ink-900',
    mastered: 'bg-moss-50 text-moss-600',
    saved: 'border border-dashed border-line-strong text-ink-500',
};

function StatusChip({ status }: { status: Status }) {
    return (
        <motion.div
            className="flex flex-col items-end gap-1.5 flex-shrink-0 text-right"
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 360, damping: 20, delay: 0.15 }}
        >
            <span className={cn('inline-flex items-center gap-1.5 text-xs font-semibold px-2 py-1 rounded-tag', CHIP[status.key])}>
                {status.key === 'due' && <span className="h-1.5 w-1.5 rounded-full bg-gold-700 animate-pulse" aria-hidden="true" />}
                {status.label}
            </span>
            <span className="text-[11px] leading-4 text-ink-500">{status.detail}</span>
        </motion.div>
    );
}

function ViewButton({ onClick, label }: { onClick: () => void; label: string }) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-label={label}
            className="ps-view flex-shrink-0 inline-flex items-center justify-center gap-0.5 h-9 px-3 max-sm:basis-full max-sm:h-10 rounded-control border border-line-strong text-xs font-semibold text-ink-900 hover:bg-ink-900/5 active:bg-ink-900/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-900/30 cursor-pointer"
        >
            View
            <ChevronRight size={13} aria-hidden="true" />
        </button>
    );
}

function EmptyState({ message }: { message: string }) {
    return (
        <div className="text-center py-10 text-ink-500 text-sm font-ui">
            <motion.img
                src={empty}
                width={160}
                height={160}
                className="mx-auto mb-4"
                alt=""
                initial={{ scale: 0.5, rotate: -12 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 300, damping: 16 }}
            />
            {message}
        </div>
    );
}

function Chips<T extends string>({ items, value, onChange, label }: { items: { key: T; label: string }[]; value: T; onChange: (k: T) => void; label: string }) {
    return (
        <div className="ps-chips flex gap-2 font-ui overflow-x-auto" role="group" aria-label={label}>
            {items.map((f, i) => (
                <motion.button
                    initial={{ opacity: 0, scale: 0.6 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 22, delay: i * 0.05 }}
                    whileTap={{ scale: 0.9 }}
                    key={f.key}
                    onClick={() => onChange(f.key)}
                    aria-pressed={value === f.key}
                    className={cn(
                        'ps-chip px-3 min-h-10 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors',
                        value === f.key ? 'is-on bg-ink-900 text-paper' : 'bg-ink-900/5 text-ink-900 hover:bg-ink-900/10'
                    )}
                >
                    {f.label}
                </motion.button>
            ))}
        </div>
    );
}

export function CollectionPage() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const userId = user?.id;
    const [tab, setTab] = useState<Tab>('words');
    const [wordFilter, setWordFilter] = useState<WordFilter>('all');
    const [factFilter, setFactFilter] = useState<WordFilter>('all');
    const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all');
    const [query, setQuery] = useState('');
    const [preview, setPreview] = useState<PreviewItem | null>(null);
    const [words, setWords] = useState<SavedWordRow[]>([]);
    const [facts, setFacts] = useState<SavedFactRow[]>([]);
    const [lists, setLists] = useState<WordList[]>([]);
    const [overview, setOverview] = useState<ReviewOverview | null>(null);
    const [loading, setLoading] = useState(true);
    // Ticks so "in 3 hours" labels and due states move on their own while the page stays open.
    const [now, setNow] = useState(() => Date.now());
    const reduceMotion = usePrefersReducedMotion();
    const [hops, setHops] = useState(0);

    // Re-reads everything. Old data stays on screen while it runs, so nothing flickers.
    const load = useCallback(async () => {
        if (!userId) return;
        const [w, f, o] = await Promise.all([fetchSavedWordsWithStatus(userId), fetchSavedFactsWithStatus(userId), fetchReviewOverview()]);
        setWords(w);
        setFacts(f);
        setOverview(o);
        setNow(Date.now());
        setLoading(false);
    }, [userId]);

    useEffect(() => {
        load();
        const onVisible = () => {
            if (document.visibilityState === 'visible') load();
        };
        document.addEventListener('visibilitychange', onVisible);
        window.addEventListener('focus', load);
        window.addEventListener('online', load);
        const timer = window.setInterval(() => {
            if (document.visibilityState === 'visible') load();
        }, REFRESH_EVERY_MS);
        return () => {
            document.removeEventListener('visibilitychange', onVisible);
            window.removeEventListener('focus', load);
            window.removeEventListener('online', load);
            window.clearInterval(timer);
        };
    }, [load]);

    useEffect(() => {
        getWordLists().then(setLists).catch((e) => console.error('getWordLists failed', e));
    }, []);

    const q = query.trim().toLowerCase();

    const wordRows = useMemo(
        () =>
            words.map((w) => ({
                ...w,
                status: statusOf(
                    w.mastery,
                    w.dueAt,
                    overview?.dueWordIds.has(w.word.id) ?? false,
                    overview?.reviewableWordIds.has(w.word.id) ?? true,
                    now
                ),
            })),
        [words, overview, now]
    );
    const factRows = useMemo(
        () =>
            facts.map((f) => ({
                ...f,
                status: statusOf(
                    f.mastery,
                    f.dueAt,
                    overview?.dueFactIds.has(f.fact.id) ?? false,
                    overview?.reviewableFactIds.has(f.fact.id) ?? true,
                    now
                ),
            })),
        [facts, overview, now]
    );

    const count = (key: StatusKey) => wordRows.filter((w) => w.status.key === key).length;
    const factCount = (key: StatusKey) => factRows.filter((f) => f.status.key === key).length;
    const shownWords = wordRows.filter(
        (w) => (wordFilter === 'all' || w.status.key === wordFilter) && (!q || `${w.word.word} ${w.word.definition}`.toLowerCase().includes(q))
    );
    const shownFacts = factRows.filter((f) => (factFilter === 'all' || f.status.key === factFilter) && (!q || `${f.fact.hook_line} ${f.fact.context_line}`.toLowerCase().includes(q)));

    // The review count comes from the server's own rules, so it always matches what Start review serves.
    const session = overview ? sessionCounts(overview, reviewFilter) : { words: 0, facts: 0, total: 0 };
    const dueAnywhere = overview ? overview.dueWordIds.size + overview.dueFactIds.size : 0;
    const leftForLater = overview ? Math.max(0, (reviewFilter === 'fact' ? 0 : overview.dueWordIds.size) + (reviewFilter === 'word' ? 0 : overview.dueFactIds.size) - session.total) : 0;
    const notInReview = wordRows.filter((w) => w.status.key === 'saved').length + factRows.filter((f) => f.status.key === 'saved').length;
    const minutes = Math.max(1, Math.ceil(session.total / 4));

    const heroState: 'loading' | 'ready' | 'caught-up' | 'empty' =
        loading || !overview ? 'loading' : session.total > 0 ? 'ready' : words.length + facts.length === 0 ? 'empty' : 'caught-up';

    const tabs: { key: Tab; label: string; n: number }[] = [
        { key: 'words', label: 'Words', n: words.length },
        { key: 'facts', label: 'Facts', n: facts.length },
        { key: 'lists', label: 'Lists', n: lists.length },
    ];

    const line =
        heroState === 'ready'
            ? `${session.total} ready. Let's make them stick!`
            : heroState === 'caught-up'
              ? 'All caught up. Nice work!'
              : heroState === 'empty'
                ? "Save a word and I'll quiz you on it."
                : 'Checking your review…';
    const mood = heroState === 'ready' ? 'excited' : heroState === 'caught-up' ? 'proud' : heroState === 'empty' ? 'supportive' : 'thinking';

    return (
        <AppShell title="Review">
            <MotionConfig reducedMotion={reduceMotion ? 'always' : 'never'}>
            <div className={`page-skin py-5 w-full flex flex-col gap-6 home-page${reduceMotion ? '' : ' home-motion'}`}>
                <motion.div className="ps-hero" variants={stagger} initial="hidden" animate="show">
                    <span className="ps-shape ring" aria-hidden="true" />
                    <span className="ps-shape sun" aria-hidden="true" />
                    <svg className="ps-shape star" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M12 0 C12.8 7.5 16.5 11.2 24 12 C16.5 12.8 12.8 16.5 12 24 C11.2 16.5 7.5 12.8 0 12 C7.5 11.2 11.2 7.5 12 0Z" fill="currentColor" />
                    </svg>
                    <div className="ps-greet">
                        <motion.div className="shrink-0" variants={spinIn}>
                            {/* Tap Curi for a hop and a spin. */}
                            <motion.button
                                type="button"
                                className="block"
                                aria-label="Say hi to Curi"
                                onClick={() => setHops((n) => n + 1)}
                                whileTap={{ scale: 0.85 }}
                                animate={hops ? { y: [0, -26, 0], rotate: hops * 360 } : { y: 0, rotate: 0 }}
                                transition={{ duration: 0.6, ease: 'easeOut' }}
                            >
                                <Otter mood={hops % 2 ? 'cheering' : mood} size={64} blink />
                            </motion.button>
                        </motion.div>
                        <motion.div className="min-w-0" variants={pop}>
                            <AnimatePresence mode="wait" initial={false}>
                                <motion.p
                                    key={line}
                                    className="ps-bubble"
                                    initial={{ opacity: 0, scale: 0.7 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.85 }}
                                    transition={{ type: 'spring', stiffness: 420, damping: 22 }}
                                    style={{ originX: 0 }}
                                >
                                    {line}
                                </motion.p>
                            </AnimatePresence>
                        </motion.div>
                    </div>
                    <motion.div variants={stagger}>
                        <motion.p className="ps-mono mb-2" variants={rising}>Saved words &amp; facts</motion.p>
                        <motion.h1 className="ps-h1" variants={stagger}>
                            {['Time', 'to'].map((w) => (
                                <span key={w}>
                                    <motion.span className="inline-block" variants={rising}>{w}</motion.span>{' '}
                                </span>
                            ))}
                            <motion.span className="inline-block" variants={rising}>
                                <span className="ps-accent">
                                    review
                                    <svg className="ps-underline" viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden="true">
                                        <motion.path variants={draw} d="M3 9 Q 19 1 35 8 T 67 8 T 99 8 T 131 8 T 163 8 T 197 7" fill="none" stroke="#F2D24F" strokeWidth="5" strokeLinecap="round" />
                                    </svg>
                                </span>
                                .
                            </motion.span>
                        </motion.h1>
                        <motion.p className="ps-sub mt-3" variants={rising}>Words and facts you've saved. Review them when they're due and they stick.</motion.p>
                    </motion.div>
                </motion.div>

                {/* What to review */}
                {dueAnywhere > 0 && (
                    <Chips
                        label="What to review"
                        value={reviewFilter}
                        onChange={setReviewFilter}
                        items={[
                            { key: 'all', label: 'All' },
                            { key: 'word', label: `Words ${overview ? overview.dueWordIds.size : ''}`.trim() },
                            { key: 'fact', label: `Facts ${overview ? overview.dueFactIds.size : ''}`.trim() },
                        ]}
                    />
                )}

                {/* One card that always says what to do next */}
                <AnimatePresence mode="wait" initial={false}>
                    {heroState === 'loading' && (
                        <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                            <Skeleton className="h-[200px] w-full rounded-card" />
                        </motion.div>
                    )}

                    {heroState === 'ready' && (
                        <motion.section
                            key="ready"
                            variants={scene}
                            initial="hidden"
                            animate="show"
                            exit="exit"
                            aria-label="Review session"
                            className="rounded-card bg-surface border border-line shadow-card overflow-hidden font-ui"
                        >
                            <motion.div variants={rising} className="flex items-center justify-between gap-3 px-5 pt-4">
                                <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-gold-700">
                                    <span className="h-1.5 w-1.5 rounded-full bg-gold-700 animate-pulse" aria-hidden="true" />
                                    Ready to review
                                </span>
                                <span className="inline-flex items-center gap-1 rounded-tag bg-ink-900/5 px-2 py-1 text-[11px] font-semibold text-ink-900">
                                    <Clock size={12} aria-hidden="true" />
                                    About {minutes} min
                                </span>
                            </motion.div>

                            <motion.div variants={pop} className="flex items-end gap-3 px-5 pt-3">
                                <span className="font-display text-[56px] leading-none font-bold text-ink-900 tabular-nums">
                                    <CountUp value={session.total} />
                                </span>
                                <span className="pb-1.5 text-sm text-ink-500">{session.total === 1 ? 'item due today' : 'items due today'}</span>
                            </motion.div>

                            {(session.words > 0 || session.facts > 0) && (
                                <motion.div variants={rising} className="flex flex-wrap gap-2 px-5 pt-4">
                                    {session.words > 0 && (
                                        <span className="inline-flex items-center gap-1.5 rounded-control bg-ink-900/[0.04] px-3 py-1.5 text-xs font-semibold text-ink-900">
                                            <BookOpen size={13} className="text-ember-600" aria-hidden="true" />
                                            {session.words} word{session.words !== 1 ? 's' : ''}
                                        </span>
                                    )}
                                    {session.facts > 0 && (
                                        <span className="inline-flex items-center gap-1.5 rounded-control bg-ink-900/[0.04] px-3 py-1.5 text-xs font-semibold text-ink-900">
                                            <Lightbulb size={13} className="text-gold-700" aria-hidden="true" />
                                            {session.facts} fact{session.facts !== 1 ? 's' : ''}
                                        </span>
                                    )}
                                </motion.div>
                            )}

                            <motion.div variants={pop} className="px-5 pb-5 pt-5">
                                <div className="home-shine !rounded-control">
                                <motion.button
                                    whileTap={{ scale: 0.95 }}
                                    onClick={() => navigate(`/collection/review?filter=${reviewFilter}`)}
                                    className="group flex w-full min-h-12 items-center justify-center gap-1.5 rounded-control bg-ember-600 px-4 text-sm font-semibold text-on-ember transition-colors hover:bg-ember-600/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-ember-500/40 focus-visible:ring-offset-2"
                                >
                                    Start review
                                    <ChevronRight size={16} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                                </motion.button>
                                </div>
                                {leftForLater > 0 && (
                                    <p className="mt-2.5 text-center text-[11px] text-ink-500">{leftForLater} more waiting for your next review</p>
                                )}
                            </motion.div>
                        </motion.section>
                    )}

                    {heroState === 'caught-up' && (
                        <motion.div
                            key="caught-up"
                            variants={scene}
                            initial="hidden"
                            animate="show"
                            exit="exit"
                            className="flex items-center gap-3 rounded-card bg-moss-50 border border-moss-600/20 px-4 py-4 font-ui"
                        >
                            <SpinTick className="flex-shrink-0">
                                <CheckCircle2 size={28} className="text-moss-600" />
                            </SpinTick>
                            <div>
                                <p className="text-sm font-semibold text-moss-600">All caught up</p>
                                <p className="text-xs text-ink-500 mt-0.5">
                                    {overview?.nextDueAt ? `Your next review is ${whenLabel(overview.nextDueAt, now)}.` : 'Nothing is scheduled yet.'}
                                </p>
                            </div>
                        </motion.div>
                    )}

                    {heroState === 'empty' && (
                        <motion.div
                            key="empty"
                            variants={scene}
                            initial="hidden"
                            animate="show"
                            exit="exit"
                            className="flex items-center gap-3 rounded-card bg-ink-900/[0.04] border border-line px-4 py-4 font-ui"
                        >
                            <Sparkles size={26} className="text-ember-600 flex-shrink-0" />
                            <div>
                                <p className="text-sm font-semibold text-ink-900">Nothing saved yet</p>
                                <p className="text-xs text-ink-500 mt-0.5">Tap Save on a word or fact. It lands here and joins your reviews.</p>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* How an item moves, at a glance */}
                {words.length + facts.length > 0 && (
                    <motion.div variants={stagger} initial="hidden" animate="show" className="flex items-center gap-2 text-[11px] text-ink-500 font-ui overflow-x-auto" aria-label="How items move">
                        <motion.span variants={pop} className="rounded-tag bg-gold-50 px-2 py-1 font-semibold text-gold-700 whitespace-nowrap">Review now</motion.span>
                        <ChevronRight size={12} aria-hidden="true" />
                        <motion.span variants={pop} className="rounded-tag bg-ink-900/5 px-2 py-1 font-semibold text-ink-900 whitespace-nowrap">Learning</motion.span>
                        <ChevronRight size={12} aria-hidden="true" />
                        <motion.span variants={pop} className="rounded-tag bg-moss-50 px-2 py-1 font-semibold text-moss-600 whitespace-nowrap">Mastered</motion.span>
                        <span className="ml-1 whitespace-nowrap">Right answers space it out. A miss brings it back tomorrow.</span>
                    </motion.div>
                )}

                {/* Tabs */}
                <div className="ps-chips flex gap-2 font-ui" role="tablist">
                    {tabs.map((t) => (
                        <motion.button
                            whileTap={{ scale: 0.9 }}
                            animate={{ scale: tab === t.key ? [1, 0.94, 1.06, 1] : 1 }}
                            transition={{ duration: 0.35 }}
                            key={t.key}
                            role="tab"
                            aria-selected={tab === t.key}
                            onClick={() => setTab(t.key)}
                            className={cn(
                                'ps-chip px-4 py-2 rounded-control text-sm font-semibold transition-colors',
                                tab === t.key ? 'is-on bg-ink-900 text-paper' : 'bg-surface border border-line text-ink-900 hover:bg-ink-900/5'
                            )}
                        >
                            {t.label} <span className="tabular-nums">{t.n}</span>
                        </motion.button>
                    ))}
                </div>

                {tab !== 'lists' && words.length + facts.length > 0 && (
                    <div className="relative">
                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-500" aria-hidden="true" />
                        <input
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder={`Search your ${tab}`}
                            aria-label={`Search your ${tab}`}
                            className="w-full rounded-control border border-line-strong bg-paper py-2.5 pl-9 pr-9 text-sm text-ink-900 placeholder:text-ink-500 focus:outline-none focus:ring-2 focus:ring-ember-500/30 font-ui"
                        />
                        {query && (
                            <button onClick={() => setQuery('')} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-ink-500 hover:text-ink-900">
                                <X size={14} />
                            </button>
                        )}
                    </div>
                )}

                {tab === 'words' && words.length > 0 && (
                    <Chips
                        label="Filter words"
                        value={wordFilter}
                        onChange={setWordFilter}
                        items={[
                            { key: 'all', label: `All ${words.length}` },
                            { key: 'due', label: `Review now ${count('due')}` },
                            { key: 'learning', label: `Learning ${count('learning')}` },
                            { key: 'mastered', label: `Mastered ${count('mastered')}` },
                        ]}
                    />
                )}

                {tab === 'facts' && facts.length > 0 && (
                    <Chips
                        label="Filter facts"
                        value={factFilter}
                        onChange={setFactFilter}
                        items={[
                            { key: 'all', label: `All ${facts.length}` },
                            { key: 'due', label: `Review now ${factCount('due')}` },
                            { key: 'learning', label: `Learning ${factCount('learning')}` },
                            { key: 'mastered', label: `Mastered ${factCount('mastered')}` },
                        ]}
                    />
                )}

                {notInReview > 0 && tab !== 'lists' && (
                    <p className="text-xs text-ink-500 font-ui -mt-2 leading-5">
                        {notInReview} saved {notInReview !== 1 ? 'items' : 'item'} can't be reviewed yet because {notInReview !== 1 ? 'they have' : 'it has'} no quiz questions. {notInReview !== 1 ? 'They' : 'It'} will join your review once {notInReview !== 1 ? 'they do' : 'it does'}.
                    </p>
                )}

                <AnimatePresence mode="wait" initial={false}>
                    <motion.div key={tab} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.18 }}>
                        {loading ? (
                            <div className="bg-surface rounded-card border border-line shadow-card divide-y divide-line">
                                {[0, 1, 2, 3].map((i) => (
                                    <div key={i} className="flex items-center gap-3 px-4 py-3.5">
                                        <div className="flex-1 space-y-2">
                                            <Skeleton className="h-4 w-1/3" />
                                            <Skeleton className="h-3 w-2/3" />
                                        </div>
                                        <Skeleton className="h-6 w-20" />
                                    </div>
                                ))}
                            </div>
                        ) : tab === 'words' ? (
                            shownWords.length === 0 ? (
                                <EmptyState
                                    message={
                                        words.length === 0
                                            ? 'You haven\'t saved any words yet. Tap "Save word" on a word to keep it here and in your review.'
                                            : 'No words match. Try another filter or search.'
                                    }
                                />
                            ) : (
                                <div className="bg-surface rounded-card border border-line shadow-card divide-y divide-line">
                                    <AnimatePresence>
                                        {shownWords.map(({ word, status }, i) => (
                                            <motion.div
                                                key={word.id}
                                                layout
                                                {...listRow(i)}
                                                className="flex flex-wrap items-center gap-x-3 gap-y-4 px-4 py-5 font-ui"
                                            >
                                                <div className="flex-1 min-w-0">
                                                    <p className="font-display text-base font-bold text-ink-900 truncate">{word.word}</p>
                                                    <p className="mt-1.5 text-xs leading-5 text-ink-500 truncate">{word.definition}</p>
                                                </div>
                                                <StatusChip status={status} />
                                                <ViewButton label={`View ${word.word}`} onClick={() => setPreview({ type: 'word', word })} />
                                            </motion.div>
                                        ))}
                                    </AnimatePresence>
                                </div>
                            )
                        ) : tab === 'facts' ? (
                            shownFacts.length === 0 ? (
                                <EmptyState
                                    message={facts.length === 0 ? "You haven't saved any facts yet. Tap the bookmark on a fact to keep it here." : 'No facts match. Try another filter or search.'}
                                />
                            ) : (
                                <div className="bg-surface rounded-card border border-line shadow-card divide-y divide-line">
                                    <AnimatePresence>
                                        {shownFacts.map(({ fact, status }, i) => (
                                            <motion.div
                                                key={fact.id}
                                                layout
                                                {...listRow(i)}
                                                className="flex flex-wrap items-start gap-x-3 gap-y-4 px-4 py-5 font-ui"
                                            >
                                                <Bookmark size={16} className="text-ember-600 flex-shrink-0 mt-0.5" fill="currentColor" />
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-sm font-semibold text-ink-900">{fact.hook_line}</p>
                                                    <p className="text-xs leading-5 text-ink-500 mt-2 line-clamp-2">{fact.context_line}</p>
                                                </div>
                                                <StatusChip status={status} />
                                                <ViewButton label="View fact" onClick={() => setPreview({ type: 'fact', fact })} />
                                            </motion.div>
                                        ))}
                                    </AnimatePresence>
                                </div>
                            )
                        ) : (
                            <WordListsTab lists={lists} setLists={setLists} savedWords={words.map((w) => w.word)} />
                        )}
                    </motion.div>
                </AnimatePresence>
            </div>
            <ItemPreviewModal item={preview} onClose={() => setPreview(null)} onSavedChange={() => void load()} />
            </MotionConfig>
        </AppShell>
    );
}
