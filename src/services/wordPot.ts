import { supabase } from '../lib/superbase';
import type { Wallet } from './gems';

export interface PotItem {
  key: string;
  name: string;
  blurb: string;
  price: number;
  /** Uses in one pack, or null for a look that is bought once and kept. */
  uses: number | null;
  qty: number;
}

export interface PotState {
  /** Level number to best stars. */
  stars: Record<string, number>;
  wallet: Wallet;
  items: PotItem[];
}

export async function getWordPot(): Promise<PotState> {
  const { data, error } = await supabase.rpc('get_word_pot');
  if (error) throw error;
  return data as PotState;
}

export async function buyPotItem(key: string): Promise<PotState> {
  const { data, error } = await supabase.rpc('buy_pot_item', { p_key: key });
  if (error) throw error;
  return data as PotState;
}

/** Takes one use from stock and returns how many are left. */
export async function spendPotItem(key: string): Promise<number> {
  const { data, error } = await supabase.rpc('use_pot_item', { p_key: key });
  if (error) throw error;
  return data as number;
}

export async function finishPotLevel(level: number, words: string[], stars: number, helped: boolean): Promise<{ awarded: number; reason?: string }> {
  const { data, error } = await supabase.rpc('finish_pot_level', { p_level: level, p_words: words, p_stars: stars, p_helped: helped });
  if (error) throw error;
  return data as { awarded: number; reason?: string };
}
