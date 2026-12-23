import { useId, type ComponentType } from 'react';
import { Flame, BookOpen, Star, CircleCheck, Crown, Trophy, Swords, Rocket, Lock, Award, Archive, Lightbulb, RotateCcw, CalendarCheck, Target, Users, CalendarDays, type LucideProps } from 'lucide-react';

export type BadgeTier = 'ember' | 'ink' | 'moss' | 'gold' | 'silver' | 'bronze' | 'top10';

const ICONS: Record<string, ComponentType<LucideProps>> = {
  streak: Flame,
  words: BookOpen,
  mastered: Star,
  quizzes: CircleCheck,
  perfect: Crown,
  duel_wins: Trophy,
  duels: Swords,
  topic: Rocket,
  champion: Award,
  vault: Archive,
  facts: Lightbulb,
  reviews: RotateCcw,
  challenges: CalendarCheck,
  challenge_perfect: Target,
  friends: Users,
  days: CalendarDays,
};

interface Palette { rim: [string, string]; face: [string, string]; ribbon: string; icon: string }

const PALETTES: Record<BadgeTier | 'locked', Palette> = {
  gold: { rim: ['#FFE98A', '#B9840F'], face: ['#FFD84D', '#E0A412'], ribbon: '#C73B20', icon: '#5E4100' },
  ember: { rim: ['#FFA67C', '#A93217'], face: ['#F5775B', '#C73B20'], ribbon: '#17241F', icon: '#FFFFFF' },
  moss: { rim: ['#C4DDB4', '#33503A'], face: ['#86B07F', '#3F5B45'], ribbon: '#C73B20', icon: '#FFFFFF' },
  ink: { rim: ['#9FB0A9', '#101A16'], face: ['#41524B', '#17241F'], ribbon: '#C96F53', icon: '#F2D24F' },
  silver: { rim: ['#F7F9FB', '#8794A0'], face: ['#E6EBEF', '#AAB5BF'], ribbon: '#17241F', icon: '#33414B' },
  bronze: { rim: ['#F2BE8F', '#85491D'], face: ['#DB9A60', '#A5622A'], ribbon: '#C73B20', icon: '#FFFFFF' },
  top10: { rim: ['#C2E5DB', '#2B6A5E'], face: ['#72B8A8', '#2F6E62'], ribbon: '#17241F', icon: '#FFFFFF' },
  locked: { rim: ['#DDD8C8', '#BDB7A3'], face: ['#EAE6D8', '#D3CDBA'], ribbon: '#CFC9B6', icon: '#A29C88' },
};

/** A struck-metal medal with a ribbon. Locked medals are a flat grey silhouette with a padlock. */
export function BadgeMedal({ kind, tier, locked = false, size = 84 }: { kind: string; tier: BadgeTier; locked?: boolean; size?: number }) {
  const uid = useId().replace(/:/g, '');
  const p = PALETTES[locked ? 'locked' : tier] ?? PALETTES.ink;
  const Icon = ICONS[kind] ?? Star;
  const w = size;
  const h = Math.round(size * 1.16);
  return (
    <div className="relative" style={{ width: w, height: h }} aria-hidden="true">
      <svg viewBox="0 0 96 112" width={w} height={h} className={locked ? '' : 'drop-shadow-[0_3px_0_rgba(23,36,31,0.35)]'}>
        <defs>
          <linearGradient id={`rim${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={p.rim[0]} /><stop offset="1" stopColor={p.rim[1]} />
          </linearGradient>
          <radialGradient id={`face${uid}`} cx="0.35" cy="0.3" r="0.9">
            <stop offset="0" stopColor={p.face[0]} /><stop offset="1" stopColor={p.face[1]} />
          </radialGradient>
          <clipPath id={`clip${uid}`}><circle cx="48" cy="66" r="29" /></clipPath>
        </defs>
        {/* ribbon */}
        <path d="M26 0 H46 L58 46 H38 Z" fill={p.ribbon} />
        <path d="M70 0 H50 L38 46 H58 Z" fill={p.ribbon} opacity="0.85" />
        <path d="M26 0 H46 L48 8 H29 Z" fill="#000" opacity="0.12" />
        {/* medal */}
        <circle cx="48" cy="66" r="40" fill={`url(#rim${uid})`} stroke="#17241F" strokeWidth="2.5" />
        <circle cx="48" cy="66" r="34" fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="1.5" strokeDasharray="2 4" />
        <circle cx="48" cy="66" r="29" fill={`url(#face${uid})`} stroke="#17241F" strokeOpacity="0.55" strokeWidth="1.5" />
        <g clipPath={`url(#clip${uid})`}>
          <ellipse cx="38" cy="50" rx="26" ry="13" fill="#fff" opacity={locked ? 0.25 : 0.32} transform="rotate(-24 38 50)" />
        </g>
      </svg>
      <div className="absolute inset-x-0 flex items-center justify-center" style={{ top: Math.round(h * 0.59 - w * 0.2), height: w * 0.4 }}>
        <Icon size={Math.round(w * 0.33)} strokeWidth={2.4} color={p.icon} fill={!locked && (kind === 'streak' || kind === 'mastered') ? p.icon : 'none'} fillOpacity={0.25} />
      </div>
      {locked && (
        <span className="absolute right-0 bottom-1 grid place-items-center rounded-full bg-ink-900 text-paper" style={{ width: w * 0.28, height: w * 0.28 }}>
          <Lock size={Math.round(w * 0.15)} />
        </span>
      )}
    </div>
  );
}

/** What it takes to earn a badge, in plain words. */
export function badgeHint(kind: string, threshold: number, param?: string | null): string {
  const n = threshold;
  switch (kind) {
    case 'streak': return `${n}-day streak`;
    case 'words': return n === 1 ? 'Learn your first word' : `Learn ${n} words`;
    case 'mastered': return n === 1 ? 'Master your first item' : `Master ${n} items`;
    case 'quizzes': return n === 1 ? 'Finish a quiz' : `Finish ${n} quizzes`;
    case 'perfect': return n === 1 ? 'Score 100% on a quiz' : `${n} perfect quizzes`;
    case 'duels': return n === 1 ? 'Play a duel' : `Play ${n} duels`;
    case 'duel_wins': return n === 1 ? 'Win a duel' : `Win ${n} duels`;
    case 'facts': return `Pass ${n} fact checks`;
    case 'reviews': return `Get ${n} review answers right`;
    case 'challenges': return n === 1 ? 'Finish a daily challenge' : `Finish ${n} daily challenges`;
    case 'challenge_perfect': return 'Score 5/5 on a daily challenge';
    case 'friends': return n === 1 ? 'Add a friend' : `Add ${n} friends`;
    case 'days': return `Finish a quiz on ${n} different days`;
    case 'vault': return 'Own every card in a Vault set';
    case 'topic': return `Explore ${param ?? 'a topic'} ${n} times`;
    default: return 'Keep playing to unlock';
  }
}

export type ChampionTier = 'gold' | 'silver' | 'bronze' | 'top10';

export function championTier(rank: number): ChampionTier {
  return rank === 1 ? 'gold' : rank === 2 ? 'silver' : rank === 3 ? 'bronze' : 'top10';
}

/** "Gold Champion", "Silver Champion", "Bronze Champion" or "Top 10". */
export function championName(tier: ChampionTier): string {
  return tier === 'top10' ? 'Top 10' : `${tier[0].toUpperCase()}${tier.slice(1)} Champion`;
}

/** "Week 3" for real gem weeks; empty for anything outside the competition's range. */
export function championWeek(weekNo: number | null | undefined): string {
  return weekNo != null && weekNo >= 1 && weekNo <= 520 ? `Week ${weekNo}` : '';
}
