// How each streak milestone looks and what it says. The list of milestone days
// itself lives in streakLogic.ts (MILESTONES); add a tier here for every new one.

export type StreakOutfit = 'band' | 'shades' | 'party' | 'cape' | 'cap' | 'crown';

export interface StreakTier {
  days: number;
  title: string;
  line: string;
  /** Screen background, top to bottom. */
  bg: [string, string, string];
  /** The big flame behind Curi: outer and inner colour. */
  flame: [string, string];
  outfit: StreakOutfit[];
}

export const STREAK_TIERS: StreakTier[] = [
  { days: 3, title: 'Warming up', line: 'Three days in a row. The spark is lit.',
    bg: ['#FF8F6B', '#F96D4A', '#B93F24'], flame: ['#FFC94D', '#FFE7A3'], outfit: [] },
  { days: 5, title: 'On a roll', line: 'Five days straight. You keep coming back.',
    bg: ['#FF6FA5', '#EC4B86', '#A3245A'], flame: ['#FFB454', '#FFE0A8'], outfit: ['band'] },
  { days: 7, title: 'One full week', line: 'Seven days. This is how habits start.',
    bg: ['#FFA61F', '#FB9400', '#B35F00'], flame: ['#FFE600', '#FFF68F'], outfit: ['shades'] },
  { days: 14, title: 'Fortnight', line: 'Two whole weeks. Time to celebrate.',
    bg: ['#1FC7A6', '#0FA98C', '#066452'], flame: ['#C6F65A', '#EEFFB8'], outfit: ['party'] },
  { days: 30, title: 'One month', line: "A month of showing up. That's not luck.",
    bg: ['#9B6BFF', '#7C49EE', '#46249B'], flame: ['#FF9BE4', '#FFD6F4'], outfit: ['cape', 'shades'] },
  { days: 60, title: 'Scholar', line: 'Sixty days. You know more than you realise.',
    bg: ['#3E9BFF', '#2176E8', '#0E3F8F'], flame: ['#7EF0FF', '#CFFBFF'], outfit: ['cap'] },
  { days: 100, title: 'Century', line: 'Most people never get here. You did.',
    bg: ['#FF5A3C', '#E02F2F', '#7E0F24'], flame: ['#FFD21F', '#FFF0A0'], outfit: ['crown', 'shades'] },
  { days: 180, title: 'Half a year', line: 'Six months of curiosity. Extraordinary.',
    bg: ['#2F3B78', '#1D2556', '#0A0E28'], flame: ['#8FA2FF', '#D3DBFF'], outfit: ['cape', 'crown'] },
  { days: 365, title: 'Legend', line: 'A whole year, every single day. Legendary.',
    bg: ['#3A2A08', '#1D1503', '#080600'], flame: ['#F2B90F', '#FFE588'], outfit: ['cape', 'crown', 'shades'] },
];

/** The tier for a streak length: the highest one reached, or the first for very short streaks. */
export function getStreakTier(days: number): StreakTier {
  return [...STREAK_TIERS].reverse().find((t) => days >= t.days) ?? STREAK_TIERS[0];
}

/** The next milestone after this streak length, or null past the last one. */
export function getNextTier(days: number): StreakTier | null {
  return STREAK_TIERS.find((t) => t.days > days) ?? null;
}
