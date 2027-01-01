import { supabase } from '../lib/superbase';

export interface WalletLot {
  gems: number;
  expires_at: string;
}

export interface WalletEntry {
  kind: 'award' | 'spend' | 'expire' | 'adjust';
  amount: number;
  note: string | null;
  week_start: string | null;
  created_at: string;
}

export interface Wallet {
  balance: number;
  /** Gems grouped by the day they expire, soonest first. */
  expiring: WalletLot[];
  recent: WalletEntry[];
  store_open_at: string;
}

/** Reads the signed-in user's gem wallet. The app can only read it; every change happens on the server. */
export async function getWallet(): Promise<Wallet> {
  const { data, error } = await supabase.rpc('get_wallet');
  if (error) throw error;
  return data as Wallet;
}

export interface ChampionBadge {
  week_start: string;
  /** 1 for the first gem week. */
  week_no: number;
  rank: number;
  tier: 'gold' | 'silver' | 'bronze' | 'top10';
}

/** Every Champion badge a person has earned (approved gem wins only), newest first. */
export async function getChampionBadges(userId?: string): Promise<ChampionBadge[]> {
  const { data, error } = await supabase.rpc('get_champion_badges', { p_user: userId ?? null });
  if (error) throw error;
  return (data ?? []) as ChampionBadge[];
}

export interface StoreItem {
  key: string;
  /** G1 to G10: the reward's code in the plan document. */
  code: string;
  /** 1 starter, 2 influence, 3 prestige. */
  tier: 1 | 2 | 3;
  kind: 'unlock' | 'flow';
  name: string;
  blurb: string;
  price: number;
  icon: string;
  status: 'live' | 'soon';
  owned: boolean;
}

export interface Store {
  wallet: Wallet;
  items: StoreItem[];
}

export async function getStore(): Promise<Store> {
  const { data, error } = await supabase.rpc('get_store');
  if (error) throw error;
  return data as Store;
}

/** Spends gems on a one-off reward. The server checks the balance, so a stale screen can't overspend. */
export async function buyStoreItem(key: string): Promise<Wallet> {
  const { data, error } = await supabase.rpc('buy_store_item', { p_key: key });
  if (error) throw error;
  return (data as { wallet: Wallet }).wallet;
}

export interface CosmeticItem {
  key: string;
  kind: 'frame' | 'title';
  name: string;
  blurb: string;
  price: number;
  status: 'live' | 'soon';
  owned: boolean;
  equipped: boolean;
  /** Set for limited-edition frames that are sold for one term only. */
  season?: { label: string; from: string | null; until: string | null; state: 'upcoming' | 'open' | 'retired'; owners: number } | null;
}

export interface Cosmetics {
  wallet: Wallet;
  items: CosmeticItem[];
}

export async function getCosmetics(): Promise<Cosmetics> {
  const { data, error } = await supabase.rpc('get_cosmetics');
  if (error) throw error;
  return data as Cosmetics;
}

export async function buyCosmetic(key: string): Promise<Cosmetics> {
  const { data, error } = await supabase.rpc('buy_cosmetic', { p_key: key });
  if (error) throw error;
  return data as Cosmetics;
}

/** Wear an owned frame or title, or pass null to take it off. */
export async function equipCosmetic(kind: 'frame' | 'title', key: string | null): Promise<Cosmetics> {
  const { data, error } = await supabase.rpc('equip_cosmetic', { p_kind: kind, p_key: key });
  if (error) throw error;
  return data as Cosmetics;
}

export interface Equipped {
  frame: string | null;
  /** The title's display name, e.g. "The Wordsmith". */
  title: string | null;
}

export async function getEquipped(userId?: string): Promise<Equipped> {
  const { data, error } = await supabase.rpc('get_equipped', { p_user: userId ?? null });
  if (error) throw error;
  return { frame: data?.frame ?? null, title: data?.title ?? null };
}

/** True once the user has bought the share-card themes pack (reward G2). */
export async function hasShareThemes(): Promise<boolean> {
  const { data, error } = await supabase.rpc('has_share_themes');
  if (error) throw error;
  return data === true;
}

export interface VaultWord {
  id: string;
  word: string;
  definition: string;
  example: string;
  pronunciation: string | null;
}
export interface VaultFact {
  id: string;
  hook: string;
  context: string;
  bullets: string[];
}
export interface VaultCard {
  id: string;
  position: number;
  kind: 'word' | 'fact';
  /** A hint shown while the card is locked. */
  teaser: string;
  price: number;
  unlocked: boolean;
  /** Only present once unlocked. */
  content: (VaultWord | VaultFact) | null;
}
export interface VaultSet {
  id: string;
  title: string;
  week_start: string;
  /** 'draft' sets are only ever returned to admins. */
  status: 'draft' | 'live';
  week_no: number;
  total: number;
  owned: number;
  cards: VaultCard[];
}
export interface Vault {
  wallet: Wallet;
  /** When the next live set opens, or null if none is scheduled. */
  next_drop: string | null;
  sets: VaultSet[];
}

export async function getVault(): Promise<Vault> {
  const { data, error } = await supabase.rpc('get_vault');
  if (error) throw error;
  return data as Vault;
}

/** Spends the card's price, saves it to Review, and tells you if that completed the set (Collector badge). */
export async function unlockVaultCard(cardId: string): Promise<{ wallet: Wallet; collectorEarned: boolean }> {
  const { data, error } = await supabase.rpc('unlock_vault_card', { p_card: cardId });
  if (error) throw error;
  return { wallet: data.wallet as Wallet, collectorEarned: !!data.collector_earned };
}

export interface WotdWeek {
  /** Monday of the week (YYYY-MM-DD). */
  week_start: string;
  /** Days of this week that can still be booked (YYYY-MM-DD). */
  days: string[];
  booked: { day: string; word: string; by: string; mine: boolean } | null;
}
export interface WotdSlots {
  price: number;
  today: string;
  wallet: Wallet;
  shortlist: { id: string; word: string; definition: string }[];
  weeks: WotdWeek[];
}

export async function getWotdSlots(): Promise<WotdSlots> {
  const { data, error } = await supabase.rpc('get_wotd_slots');
  if (error) throw error;
  return data as WotdSlots;
}

/** Books one day as the Word of the Day (10 gems, one booking a week). */
export async function bookWordOfTheDay(day: string, wordId: string): Promise<WotdSlots> {
  const { data, error } = await supabase.rpc('book_word_of_the_day', { p_day: day, p_word: wordId });
  if (error) throw error;
  return data as WotdSlots;
}

export interface HallWinner {
  rank: number;
  xp: number;
  gems: number;
  is_me: boolean;
  name: string;
  avatar_url: string | null;
  frame: string | null;
  title: string | null;
}
export interface HallWeek {
  week_start: string;
  week_no: number;
  winners: HallWinner[];
}

/** Every approved gem week, newest first, with its top 10. */
export async function getHallOfFame(weeks = 20): Promise<HallWeek[]> {
  const { data, error } = await supabase.rpc('get_hall_of_fame', { p_weeks: weeks });
  if (error) throw error;
  return ((data as { weeks: HallWeek[] }).weeks ?? []).map((w) => ({ ...w, winners: w.winners ?? [] }));
}

export interface ChampionCard {
  week_no: number;
  rank: number;
  xp: number;
  gems: number;
  name: string;
}

/** The signed-in player's own approved win for one week (null if they have none), for the share card. */
export async function getChampionCard(weekStart: string): Promise<ChampionCard | null> {
  const { data, error } = await supabase.rpc('get_champion_card', { p_week: weekStart });
  if (error) throw error;
  return (data as ChampionCard | null) ?? null;
}

export interface ThemeWeek {
  /** Monday of the week (YYYY-MM-DD, Lagos). */
  week_start: string;
  booked: { category: string; by: string; mine: boolean } | null;
}
export interface ThemeSlots {
  price: number;
  wallet: Wallet;
  weeks: ThemeWeek[];
}
export interface CurrentTheme { category: string; by: string }

export async function getThemeSlots(): Promise<ThemeSlots> {
  const { data, error } = await supabase.rpc('get_theme_slots');
  if (error) throw error;
  return data as ThemeSlots;
}

/** Books a week's Fact or Fiction theme (10 gems, one upcoming booking each). */
export async function bookTheme(week: string, category: string): Promise<ThemeSlots> {
  const { data, error } = await supabase.rpc('book_theme', { p_week: week, p_category: category });
  if (error) throw error;
  return data as ThemeSlots;
}

/** This week's theme, or null when nobody booked it. */
export async function getCurrentTheme(): Promise<CurrentTheme | null> {
  const { data, error } = await supabase.rpc('get_current_theme');
  if (error) throw error;
  return (data as CurrentTheme | null) ?? null;
}

export interface DeepDivePass {
  price: number;
  wallet: Wallet;
  /** When the active pass ends, or null if there is none. */
  ends_at: string | null;
  /** Every word that has an approved Deep Dive. */
  words: string[];
}
export type DeepDive =
  | { locked: true; price: number }
  | { locked: false; origin: string; mistake: string; trick: string; examples: string[] };

export async function getDeepDivePass(): Promise<DeepDivePass> {
  const { data, error } = await supabase.rpc('get_deep_dive_pass');
  if (error) throw error;
  return data as DeepDivePass;
}

/** Buys (or extends) a 7-day Deep Dive pass for 5 gems. */
export async function buyDeepDive(): Promise<DeepDivePass> {
  const { data, error } = await supabase.rpc('buy_deep_dive');
  if (error) throw error;
  return data as DeepDivePass;
}

/** null when the word has no approved Deep Dive. */
export async function getDeepDive(wordId: string): Promise<DeepDive | null> {
  const { data, error } = await supabase.rpc('get_deep_dive', { p_word: wordId });
  if (error) throw error;
  return (data as DeepDive | null) ?? null;
}

export interface QuestionSubmission {
  id: string;
  statement: string;
  answer: boolean;
  category: string;
  status: 'pending' | 'approved' | 'rejected';
  reject_reason: string | null;
  refunded: boolean;
  submitted_at: string;
}
export interface QuestionMaster {
  price: number;
  wallet: Wallet;
  used_this_week: boolean;
  mine: QuestionSubmission[];
}

export async function getQuestionMaster(): Promise<QuestionMaster> {
  const { data, error } = await supabase.rpc('get_question_master');
  if (error) throw error;
  return data as QuestionMaster;
}

/** Sends one Fact or Fiction question for review (8 gems, one a week; refunded if it is rejected). */
export async function submitQuestion(statement: string, answer: boolean, why: string, category: string): Promise<QuestionMaster> {
  const { data, error } = await supabase.rpc('submit_question', { p_statement: statement, p_answer: answer, p_why: why, p_category: category });
  if (error) throw error;
  return data as QuestionMaster;
}

export interface CouncilPoll {
  id: string;
  question: string;
  options: string[];
  closes_at: string;
  open: boolean;
  my_vote: number | null;
  /** Votes per option. Only present after you vote, or once the poll has closed. */
  counts: number[] | null;
}
export interface Council {
  price: number;
  wallet: Wallet;
  seat_ends_at: string | null;
  holders: number;
  polls: CouncilPoll[];
}

export async function getCouncil(): Promise<Council> {
  const { data, error } = await supabase.rpc('get_council');
  if (error) throw error;
  return data as Council;
}

/** Buys (or renews) a 4-week Council seat for 12 gems. */
export async function buyCouncilSeat(): Promise<Council> {
  const { data, error } = await supabase.rpc('buy_council_seat');
  if (error) throw error;
  return data as Council;
}

export async function castCouncilVote(poll: string, option: number): Promise<Council> {
  const { data, error } = await supabase.rpc('cast_council_vote', { p_poll: poll, p_option: option });
  if (error) throw error;
  return data as Council;
}

export interface LiveShowcase {
  code: string;
  by: string;
  week: string;
  category: string;
  status: 'lobby' | 'playing';
  players: number;
}
export interface ChampionRoom {
  price: number;
  wallet: Wallet;
  /** True once you have an approved first-place finish. */
  eligible: boolean;
  last_win: string | null;
  live: LiveShowcase | null;
  /** The code of your own live room, if you are hosting one. */
  mine: string | null;
}

export async function getChampionRoom(): Promise<ChampionRoom> {
  const { data, error } = await supabase.rpc('get_champion_room');
  if (error) throw error;
  return data as ChampionRoom;
}

/** The public showcase game running now, if there is one. Shown in the Play page's Live now strip. */
export async function getLiveShowcase(): Promise<LiveShowcase | null> {
  const { data, error } = await supabase.rpc('get_live_showcase');
  if (error) throw error;
  return (data as LiveShowcase | null) ?? null;
}

/** Spends 20 gems to open a public Fact or Fiction showcase room in the chosen category. */
export async function buyChampionRoom(category: string): Promise<{ code: string }> {
  const { data, error } = await supabase.rpc('buy_champion_room', { p_category: category });
  if (error) throw error;
  return { code: (data as { code: string }).code };
}

/** Display only: buy_streak_shield() fixes the price and the limit on the server. */
export const SHIELD_PRICE = 3;
export const SHIELD_MAX = 5;

export async function buyStreakShield(): Promise<Wallet> {
  const { data, error } = await supabase.rpc('buy_streak_shield');
  if (error) throw error;
  return (data as { wallet: Wallet }).wallet;
}
