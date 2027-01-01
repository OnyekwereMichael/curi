import { supabase } from '../lib/superbase';

export interface DrillResult {
  day: string;
  score: number;
  total: number;
}

export async function getDrillResults(userId: string, since: string): Promise<DrillResult[]> {
  const { data, error } = await supabase
    .from('drill_results')
    .select('day, score, total')
    .eq('user_id', userId)
    .gte('day', since)
    .order('day');
  if (error) throw new Error('We could not load your drill. Please try again.');
  return data as DrillResult[];
}

/** The first result of a day is the one that counts. */
export async function saveDrillResult(result: DrillResult) {
  const { error } = await supabase.from('drill_results').upsert(result, { onConflict: 'user_id,day', ignoreDuplicates: true });
  if (error) throw new Error('Your score was not saved. Check your connection and try again.');
}
