import { supabase } from '../lib/superbase';

export interface StreakRepairResult {
  ok: boolean;
  reason?: 'not-signed-in' | 'not-plus' | 'nothing-to-restore' | 'already-used-this-month';
  restoredStreak?: number;
}

/** Curi Plus: restores a broken streak even with 0 shields left, once per calendar month.
 * Fully server-verified (unlike shield earning/spending, which stays client-side) since it's
 * the one genuinely money-relevant streak action. */
export async function repairStreak(): Promise<StreakRepairResult> {
  const { data, error } = await supabase.rpc('use_streak_repair');
  if (error) throw error;
  return data as StreakRepairResult;
}
