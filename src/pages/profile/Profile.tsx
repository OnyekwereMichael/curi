import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Settings as SettingsIcon, Flame, BookOpen, Users, Trophy, ChevronRight, Gem } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { BadgeMedal, badgeHint, championName, championWeek } from '../../components/BadgeMedal';
import { ChampionMark } from '../../components/ChampionMark';
import { useAuth } from '../../contexts/AuthContext';
import { useStreak } from '../../components/useStreak';
import { fetchWordStats, type WordStats } from '../../services/progress';
import { getProfileExtras, type ProfileExtras } from '../../services/profile';
import { getChampionBadges, getEquipped, type ChampionBadge, type Equipped } from '../../services/gems';
import { AvatarFrame } from '../../components/AvatarFrame';
import { useWallet } from '../../hooks/useWallet';
import { useChampionShare } from '../../components/ChampionShare';
import '../../components/page-skin.css';

const SHELF_PREVIEW = 6;

export function ProfilePage() {
  const navigate = useNavigate();
  const { hash, state } = useLocation();
  const highlight: string[] = state?.highlight ?? [];
  const { user } = useAuth();
  const { currentStreak, longestStreak } = useStreak();
  const [wordStats, setWordStats] = useState<WordStats>({ wordsLearned: 0, topicsExplored: 0 });
  const [extras, setExtras] = useState<ProfileExtras | null>(null);
  const [shelfExpanded, setShelfExpanded] = useState(false);
  const [champion, setChampion] = useState<ChampionBadge[]>([]);
  const { wallet } = useWallet();
  const championShare = useChampionShare();
  const [equipped, setEquipped] = useState<Equipped>({ frame: null, title: null });

  useEffect(() => {
    if (user) fetchWordStats(user.id).then(setWordStats);
  }, [user]);

  useEffect(() => {
    getEquipped().then(setEquipped).catch((e) => console.error('getEquipped failed', e));
  }, []);

  useEffect(() => {
    getChampionBadges().then(setChampion).catch((e) => console.error('getChampionBadges failed', e));
  }, []);

  useEffect(() => {
    getProfileExtras().then(setExtras).catch((e) => console.error('getProfileExtras failed', e));
  }, []);

  // Arriving from a badge notice: open the whole shelf and bring it into view.
  useEffect(() => {
    if (hash !== '#trophies' || !extras) return;
    setShelfExpanded(true);
    const timer = setTimeout(() => document.getElementById('trophies')?.scrollIntoView({ behavior: 'smooth' }), 300);
    return () => clearTimeout(timer);
  }, [hash, extras]);

  const fullName =
    user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email?.split('@')[0] || 'Learner';
  const avatarUrl = user?.user_metadata?.avatar_url;
  const initial = fullName.charAt(0).toUpperCase();

  const badges = extras?.badges ?? [];
  const earnedCount = badges.filter((b) => b.earned).length;
  const shown = shelfExpanded ? badges : badges.slice(0, SHELF_PREVIEW);
  const pct = extras ? Math.min(100, (extras.level.xp / extras.level.xpForNextLevel) * 100) : 0;

  const stats = [
    { icon: Flame, value: currentStreak, label: 'day streak' },
    { icon: BookOpen, value: wordStats.wordsLearned, label: 'words learned' },
    extras?.friendsCount != null
      ? { icon: Users, value: extras.friendsCount, label: 'friends' }
      : { icon: Trophy, value: longestStreak, label: 'best streak' },
  ];

  return (
    <AppShell title="You">
      <div className="page-skin py-5 w-full flex flex-col gap-6">
        {/* Identity card */}
        <section className="pf-card rounded-sheet bg-surface border border-line overflow-hidden font-ui">
          <div className="p-5 flex flex-col gap-4">
            <div className="flex items-center gap-4">
              <div className="relative flex-shrink-0">
                <AvatarFrame frame={equipped.frame} pad={4}>
                  {avatarUrl ? (
                    <img src={avatarUrl} alt={fullName} className={`${equipped.frame ? '' : 'pf-avatar '}w-[72px] h-[72px] rounded-full object-cover`} />
                  ) : (
                    <div className={`${equipped.frame ? '' : 'pf-avatar '}w-[72px] h-[72px] rounded-full bg-ember-600 text-on-ember flex items-center justify-center text-2xl font-display font-bold`}>
                      {initial}
                    </div>
                  )}
                </AvatarFrame>
                {extras && (
                  <span className="pf-level absolute -bottom-1 -right-1 grid h-7 w-7 place-items-center rounded-full text-xs font-extrabold">
                    {extras.level.level}
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                {extras && <p className="ps-mono">{extras.level.title}</p>}
                <h1 className="font-display text-title font-bold text-ink-900 leading-tight truncate mt-0.5">{fullName}</h1>
                {equipped.title && <p className="text-sm font-bold text-ember-600 mt-0.5">{equipped.title}</p>}
                {champion[0] && <ChampionMark rank={champion[0].rank} weekNo={champion[0].week_no} className="mt-1.5" />}
              </div>

              <button
                onClick={() => navigate('/settings')}
                aria-label="Settings"
                className="ps-chip grid h-10 w-10 flex-shrink-0 place-items-center !p-0"
              >
                <SettingsIcon size={18} />
              </button>
            </div>

            {extras && (
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-ink-900 mb-1.5">
                  <span>Level {extras.level.level}</span>
                  <span className="text-ink-500">
                    {extras.level.xp} / {extras.level.xpForNextLevel} XP
                  </span>
                </div>
                <div className="ps-progress h-3.5 rounded-full bg-ink-900/10 overflow-hidden">
                  <div className="ps-progress-fill h-full rounded-full bg-gold-500 transition-all duration-500" style={{ width: `${pct}%` }} />
                </div>
                <p className="mt-1.5 text-[11px] text-ink-500">Next: Level {extras.level.level + 1} · {extras.level.nextTitle}</p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 border-t-2 border-ink-900/90 divide-x-2 divide-ink-900/90">
            {stats.map(({ icon: Icon, value, label }) => (
              <div key={label} className="flex flex-col items-center gap-0.5 py-3.5">
                <Icon size={16} className="text-ember-500" aria-hidden="true" />
                <p className="text-2xl font-display font-bold text-ink-900 leading-none mt-1">{value}</p>
                <p className="text-[11px] font-semibold text-ink-500">{label}</p>
              </div>
            ))}
          </div>
        </section>

        <button
          onClick={() => navigate('/store')}
          className="rounded-card bg-surface border border-line px-4 py-3.5 flex items-center gap-3 text-left font-ui hover:-translate-y-0.5 transition-transform"
        >
          <span className="ps-icon grid h-11 w-11 place-items-center flex-shrink-0">
            <Gem size={20} />
          </span>
          <span className="flex-1">
            <span className="block text-sm font-bold text-ink-900">Gem Store</span>
            <span className="block text-xs text-ink-500 mt-0.5">{wallet ? `${wallet.balance} gem${wallet.balance !== 1 ? 's' : ''} in your wallet` : 'Spend gems on badges, frames and more'}</span>
          </span>
          <ChevronRight size={18} className="text-ink-500" aria-hidden="true" />
        </button>

        <button
          onClick={() => navigate('/friends')}
          className="rounded-card bg-surface border border-line px-4 py-3.5 flex items-center gap-3 text-left font-ui hover:-translate-y-0.5 transition-transform"
        >
          <span className="ps-icon grid h-11 w-11 place-items-center flex-shrink-0">
            <Users size={20} />
          </span>
          <span className="flex-1">
            <span className="block text-sm font-bold text-ink-900">Friends and streak buddies</span>
            <span className="block text-xs text-ink-500 mt-0.5">Add friends, keep each other's streaks alive</span>
          </span>
          <ChevronRight size={18} className="text-ink-500" aria-hidden="true" />
        </button>

        {/* Champion honours: one medal per approved weekly win */}
        {champion.length > 0 && (
          <section aria-label="Champion honours" className="font-ui">
            <p className="ps-mono">Honours</p>
            <div className="flex items-end justify-between gap-3 mb-3">
              <h2 className="font-display text-heading font-bold text-ink-900 mt-0.5">Weekly champion</h2>
              <button onClick={() => navigate('/hall-of-fame')} className="text-xs font-bold text-ember-600 hover:underline">Hall of Fame</button>
            </div>
            <p className="text-xs text-ink-500 mb-3 -mt-1">Tap a medal to share it.</p>
            <div className="pf-shelf grid grid-cols-3 sm:grid-cols-4 gap-x-2.5 gap-y-5">
              {champion.map((c) => (
                <button
                  key={c.week_start}
                  type="button"
                  onClick={() => championShare.share(c.week_start)}
                  aria-label={`Share your ${championName(c.tier)} card`}
                  className="pf-slot flex flex-col items-center text-center"
                >
                  <div className="pf-medal-wrap">
                    <BadgeMedal kind="champion" tier={c.tier} size={64} />
                  </div>
                  <div className="pf-plank" />
                  <p className="mt-2 text-xs font-bold leading-tight text-ink-900">{championName(c.tier)}</p>
                  <p className="mt-0.5 text-[10px] leading-snug text-ink-500">{championWeek(c.week_no) || 'Weekly win'}</p>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Badge shelf */}
        {extras && (
          <section id="trophies" aria-label="Badges" className="font-ui scroll-mt-20">
            <div className="flex items-end justify-between gap-3 mb-3">
              <div>
                <p className="ps-mono">Collection</p>
                <h2 className="font-display text-heading font-bold text-ink-900 mt-0.5">Trophy shelf</h2>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-ink-900 tabular-nums">
                  {earnedCount} <span className="text-ink-500 font-semibold">/ {badges.length}</span>
                </p>
                <div className="ps-progress mt-1 h-2.5 w-24 rounded-full bg-ink-900/10 overflow-hidden">
                  <div
                    className="ps-progress-fill h-full rounded-full bg-gold-500"
                    style={{ width: `${badges.length ? (earnedCount / badges.length) * 100 : 0}%` }}
                  />
                </div>
              </div>
            </div>

            {earnedCount === 0 && (
              <p className="text-xs text-ink-500 mb-3">Keep your streak going and finish quizzes to earn your first badge.</p>
            )}

            <div className="pf-shelf grid grid-cols-3 sm:grid-cols-4 gap-x-2.5 gap-y-5">
              {shown.map((b) => (
                <div key={b.key} className={`pf-slot flex flex-col items-center text-center rounded-card ${highlight.includes(b.key) ? 'ring-2 ring-gold-500 bg-gold-50 py-2' : ''}`} title={b.earned ? b.name : badgeHint(b.kind, b.threshold, b.param)}>
                  <div className="pf-medal-wrap">
                    <BadgeMedal kind={b.kind} tier={b.color} locked={!b.earned} size={64} />
                  </div>
                  <div className="pf-plank" />
                  <p className={`mt-2 text-xs font-bold leading-tight ${b.earned ? 'text-ink-900' : 'text-ink-500'}`}>{b.name}</p>
                  <p className="mt-0.5 text-[10px] leading-snug text-ink-500">
                    {b.earned ? (b.earnedAt ? `Earned ${new Date(b.earnedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}` : 'Earned') : badgeHint(b.kind, b.threshold, b.param)}
                  </p>
                </div>
              ))}
            </div>

            {badges.length > SHELF_PREVIEW && (
              <button
                onClick={() => setShelfExpanded((v) => !v)}
                className="ps-chip mt-5 mx-auto block px-5 min-h-10 text-xs font-bold"
              >
                {shelfExpanded ? 'Show less' : `See all ${badges.length} badges`}
              </button>
            )}
          </section>
        )}
      </div>
      {championShare.node}
    </AppShell>
  );
}
