import { webOrigin } from '../lib/native';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Gem, Link as LinkIcon, Share2, Trophy } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { AvatarFrame } from '../components/AvatarFrame';
import { championName, championTier } from '../components/BadgeMedal';
import { useChampionShare } from '../components/ChampionShare';
import { PageHero } from '../components/PageHero';
import { Avatar } from '../components/ui/Avatar';
import { Skeleton } from '../components/ui/Skeleton';
import { useToast } from '../components/ui/Toast';
import { getHallOfFame, type HallWeek, type HallWinner } from '../services/gems';
import '../components/page-skin.css';

const RANK_STYLE: Record<string, string> = {
  gold: 'bg-[#F2C94C] text-[#5E4100]',
  silver: 'bg-[#D5DCE2] text-[#33414B]',
  bronze: 'bg-[#E2A878] text-[#4A2A0E]',
  top10: 'bg-moss-50 text-moss-600',
};

const lagos = (iso: string, opts: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleDateString(undefined, { ...opts, timeZone: 'Africa/Lagos' });
const range = (startIso: string) => {
  const end = new Date(new Date(startIso).getTime() + 6 * 86400000).toISOString();
  return `${lagos(startIso, { day: 'numeric', month: 'short' })} to ${lagos(end, { day: 'numeric', month: 'short', year: 'numeric' })}`;
};

function WinnerRow({ w, onShare, sharing }: { w: HallWinner; onShare: () => void; sharing: boolean }) {
  const tier = championTier(w.rank);
  return (
    <li className={`flex items-center gap-3 px-4 py-3 font-ui ${w.is_me ? 'bg-gold-50' : ''}`}>
      <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-extrabold tabular-nums ${RANK_STYLE[tier]}`} aria-label={`Rank ${w.rank}`}>
        {w.rank}
      </span>
      <AvatarFrame frame={w.frame} pad={2}>
        <Avatar name={w.name} src={w.avatar_url} size="md" />
      </AvatarFrame>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-ink-900 truncate">
          {w.name}
          {w.is_me && <span className="ml-1.5 text-xs font-medium text-ember-600">You</span>}
        </p>
        <p className="text-[11px] text-ink-500 truncate">{w.title ?? championName(tier)}</p>
      </div>
      <div className="text-right shrink-0">
        <p className="text-sm font-bold text-ink-900 tabular-nums">{w.xp} XP</p>
        <p className="text-[11px] text-moss-600 font-semibold inline-flex items-center gap-0.5">
          <Gem size={10} aria-hidden="true" />+{w.gems}
        </p>
      </div>
      {w.is_me && (
        <button onClick={onShare} disabled={sharing} aria-label="Share your champion card" className="ps-chip is-on grid h-9 w-9 place-items-center shrink-0">
          <Share2 size={14} />
        </button>
      )}
    </li>
  );
}

/** The Hall of Fame (honour A2): every approved week's top 10, permanently. */
export function HallOfFamePage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [weeks, setWeeks] = useState<HallWeek[] | null>(null);
  const [failed, setFailed] = useState(false);
  const { share, node, loading } = useChampionShare();

  const load = useCallback(() => {
    setFailed(false);
    getHallOfFame()
      .then(setWeeks)
      .catch((e) => {
        console.error('getHallOfFame failed', e);
        setFailed(true);
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // A link like /hall-of-fame#week-3 scrolls to that week.
  useEffect(() => {
    if (!weeks || !window.location.hash) return;
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ block: 'start' });
  }, [weeks]);

  async function copyLink(weekNo: number) {
    const url = `${webOrigin()}/hall-of-fame#week-${weekNo}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast('Link copied', { type: 'success' });
    } catch {
      showToast(url, { type: 'info' });
    }
  }

  return (
    <AppShell title="Hall of Fame">
      <div className="page-skin py-5 w-full flex flex-col gap-6">
        <button onClick={() => navigate('/leaderboard')} className="flex items-center gap-1 text-ink-500 hover:text-ink-900 transition-colors text-sm font-ui self-start">
          <ArrowLeft size={16} /> Leaderboard
        </button>

        <PageHero caption="Hall of Fame" title="Where champions" accent="live" sub="Every week's top 10, kept for good. Finish in the top 10 and your name is here for as long as Curi is." bubble="Make the wall. Stay on it forever." mood="proud" />

        {failed && (
          <div className="rounded-card bg-ember-50 px-4 py-4 font-ui text-sm text-ink-900 flex items-center justify-between gap-3">
            <span>Couldn't load the Hall of Fame.</span>
            <button onClick={load} className="ps-chip px-4 min-h-10 text-xs font-bold">Try again</button>
          </div>
        )}

        {!weeks && !failed && <Skeleton className="h-64 w-full rounded-card" />}

        {weeks && weeks.length === 0 && (
          <div className="rounded-card bg-surface border border-line p-6 font-ui text-center flex flex-col items-center gap-2">
            <Trophy className="text-ember-600" aria-hidden="true" />
            <p className="font-display text-lg font-bold text-ink-900">No champions yet</p>
            <p className="text-sm text-ink-500">The first top 10 is crowned when the week of Dec 28 closes. Be one of them.</p>
          </div>
        )}

        {weeks?.map((wk) => (
          <section key={wk.week_start} id={`week-${wk.week_no}`} aria-label={`Week ${wk.week_no}`} className="font-ui scroll-mt-20">
            <div className="flex items-end justify-between gap-3 mb-3">
              <div>
                <p className="ps-mono">{range(wk.week_start)}</p>
                <h2 className="font-display text-heading font-bold text-ink-900 mt-0.5">Week {wk.week_no}</h2>
              </div>
              <button onClick={() => copyLink(wk.week_no)} className="inline-flex items-center gap-1.5 text-xs font-bold text-ink-500 hover:text-ink-900" aria-label={`Copy link to week ${wk.week_no}`}>
                <LinkIcon size={13} aria-hidden="true" /> Copy link
              </button>
            </div>
            <ul className="rounded-card bg-surface border border-line divide-y divide-line overflow-hidden">
              {wk.winners.map((w) => (
                <WinnerRow key={`${w.rank}-${w.name}-${w.xp}`} w={w} sharing={loading} onShare={() => share(wk.week_start)} />
              ))}
            </ul>
          </section>
        ))}

        <p className="text-xs text-ink-500 font-ui leading-5">Only wins approved by our team appear here. Learners who hide themselves from the leaderboard show as "Private learner".</p>
      </div>
      {node}
    </AppShell>
  );
}
