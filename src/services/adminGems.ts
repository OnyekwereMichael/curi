import { supabase } from '../lib/superbase';

/** Every admin gem call is checked on the server (is_admin) and written to the audit log. */
async function call<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
}

export interface FoundUser { id: string; email: string | null; name: string | null }
export interface AdminWallet {
  id: string;
  email: string | null;
  name: string | null;
  balance: number;
  expiring: { gems: number; expires_at: string }[];
  recent: { kind: string; amount: number; note: string | null; week_start: string | null; created_at: string; by_admin: boolean }[];
}
export const findUsers = (q: string) => call<FoundUser[]>('admin_gem_find_user', { p_q: q });
export const getAdminWallet = (user: string) => call<AdminWallet>('admin_gem_wallet', { p_user: user });
export const adjustGems = (user: string, amount: number, reason: string) => call<AdminWallet>('admin_gem_adjust', { p_user: user, p_amount: amount, p_reason: reason });

export interface AdminStoreItem { key: string; code: string; tier: number; name: string; price: number; status: 'live' | 'soon'; private: boolean; sold: number }
export interface AdminCosmetic { key: string; kind: 'frame' | 'title'; name: string; price: number; status: 'live' | 'soon'; sold: number }
export interface AdminStore { items: AdminStoreItem[]; cosmetics: AdminCosmetic[] }
export const getAdminStore = () => call<AdminStore>('admin_store_items');
export const updateStoreItem = (key: string, price: number, status: string) => call<AdminStore>('admin_store_update', { p_key: key, p_price: price, p_status: status });
export const updateCosmetic = (key: string, price: number, status: string) => call<AdminStore>('admin_cosmetic_update', { p_key: key, p_price: price, p_status: status });

export interface AdminWotd {
  shortlist: { id: string; word: string }[];
  bookings: { id: string; day: string; word: string; by: string; email: string | null; upcoming: boolean }[];
}
export const getAdminWotd = () => call<AdminWotd>('admin_wotd_overview');
export const searchWords = (q: string) => call<{ id: string; word: string }[]>('admin_wotd_search_words', { p_q: q });
export const setShortlist = (word: string, on: boolean) => call<AdminWotd>('admin_wotd_shortlist_set', { p_word: word, p_on: on });
export const cancelWotd = (booking: string, refund: boolean) => call<AdminWotd>('admin_wotd_cancel', { p_booking: booking, p_refund: refund });

export interface AdminVaultSet {
  id: string;
  title: string;
  week_start: string;
  status: 'draft' | 'live';
  unlocks: number;
  cards: { position: number; kind: 'word' | 'fact'; teaser: string; price: number; label: string | null; unlocks: number; detail: string | null }[];
}
export interface WordDraft { word: string; definition: string; example: string; pronunciation: string }
export interface QuizDraft { question: string; correct: string; wrong: [string, string, string] }
export interface FactDraft { hook: string; context: string; bullets: [string, string, string, string]; topic: string; quiz: [QuizDraft, QuizDraft] }
export interface CardDraft { kind: 'word' | 'fact'; teaser: string; price: string; word: WordDraft; fact: FactDraft }

export const getAdminVault = () => call<{ sets: AdminVaultSet[] }>('admin_vault_overview');
export const createVaultSet = (title: string, weekStart: string, cards: unknown[]) =>
  call<{ sets: AdminVaultSet[] }>('admin_vault_create_set', { p_title: title, p_week_start: weekStart, p_cards: cards });
export const setVaultStatus = (set: string, status: 'draft' | 'live') => call<{ sets: AdminVaultSet[] }>('admin_vault_set_status', { p_set: set, p_status: status });
export const deleteVaultSet = (set: string) => call<{ sets: AdminVaultSet[] }>('admin_vault_delete_set', { p_set: set });

export interface AdminThemeBooking { id: string; week: string; category: string; by: string; email: string | null; upcoming: boolean }
export const getAdminTheme = () => call<AdminThemeBooking[]>('admin_theme_overview');
export const cancelTheme = (booking: string, refund: boolean) => call<AdminThemeBooking[]>('admin_theme_cancel', { p_booking: booking, p_refund: refund });

export interface AdminDeepDive { word_id: string; word: string; definition: string; origin: string; mistake: string; trick: string; examples: string[]; approved: boolean }
export const getAdminDeepDives = () => call<AdminDeepDive[]>('admin_deep_dive_list');
export const setDeepDiveApproved = (word: string, approved: boolean) => call<AdminDeepDive[]>('admin_deep_dive_set', { p_word: word, p_approved: approved });
export const approveAllDeepDives = () => call<AdminDeepDive[]>('admin_deep_dive_approve_all');
export const saveDeepDive = (word: string, origin: string, mistake: string, trick: string, examples: string[]) =>
  call<AdminDeepDive[]>('admin_deep_dive_save', { p_word: word, p_origin: origin, p_mistake: mistake, p_trick: trick, p_examples: examples });

export interface AdminQuestion {
  id: string;
  by: string;
  email: string | null;
  category: string;
  statement: string;
  answer: boolean;
  why: string;
  status: 'pending' | 'approved' | 'rejected';
  reject_reason: string | null;
  submitted_at: string;
}
export const getAdminQuestions = () => call<AdminQuestion[]>('admin_question_list');
export const reviewQuestion = (id: string, decision: 'approved' | 'rejected', o: { reason?: string; statement?: string; answer?: boolean; why?: string; category?: string } = {}) =>
  call<AdminQuestion[]>('admin_question_review', { p_id: id, p_decision: decision, p_reason: o.reason ?? null, p_statement: o.statement ?? null, p_answer: o.answer ?? null, p_why: o.why ?? null, p_category: o.category ?? null });

export interface AdminPoll { id: string; question: string; options: string[]; status: 'draft' | 'live'; opens_at: string | null; closes_at: string | null; open: boolean; counts: number[]; votes: number }
export interface AdminCouncil { holders: number; polls: AdminPoll[] }
export const getAdminCouncil = () => call<AdminCouncil>('admin_council_list');
export const createPoll = (question: string, options: string[], days: number, live: boolean) =>
  call<AdminCouncil>('admin_council_create_poll', { p_question: question, p_options: options, p_days: days, p_live: live });
export const setPoll = (poll: string, action: 'live' | 'close' | 'delete') => call<AdminCouncil>('admin_council_set', { p_poll: poll, p_action: action });
