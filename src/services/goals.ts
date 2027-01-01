import { supabase } from '../lib/superbase';

export interface GoalProgress {
  pack: string;
  days_done: number;
  last_done_on: string | null;
  saved_lines: Record<string, string>;
  first_score: number | null;
  final_score: number | null;
}

export const emptyProgress = (pack: string): GoalProgress => ({
  pack, days_done: 0, last_done_on: null, saved_lines: {}, first_score: null, final_score: null,
});

export async function getGoalProgress(userId: string): Promise<GoalProgress[]> {
  const { data, error } = await supabase
    .from('goal_progress')
    .select('pack, days_done, last_done_on, saved_lines, first_score, final_score')
    .eq('user_id', userId);
  if (error) throw new Error('We could not load your progress. Please try again.');
  return data as GoalProgress[];
}

/** Only the learner's own fields; scores are written by the server. */
export async function saveGoalProgress(
  userId: string,
  pack: string,
  change: Partial<Pick<GoalProgress, 'days_done' | 'last_done_on' | 'saved_lines'>>,
) {
  const { error } = await supabase
    .from('goal_progress')
    .upsert({ user_id: userId, pack, ...change }, { onConflict: 'user_id,pack' });
  if (error) throw new Error('That was not saved. Check your connection and try again.');
}
