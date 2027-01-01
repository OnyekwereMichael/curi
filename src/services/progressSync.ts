import { supabase } from '../lib/superbase';

export type ProgressKind = 'jamb' | 'plan' | 'reading' | 'mysteries' | 'exams' | 'kids';

/** One save at a time per record, so an older one cannot land after a newer one. */
const queue = new Map<string, Promise<unknown>>();

/**
 * Reads the database copy, merges this device's into it, saves and returns the result.
 * If the read fails nothing is written, so a bad connection cannot wipe saved work.
 */
export function syncProgress<T>(userId: string, kind: ProgressKind, local: T, merge: (remote: T, local: T) => T): Promise<T> {
  const id = `${userId}:${kind}`;
  const run = (queue.get(id) ?? Promise.resolve()).then(async () => {
    const { data, error } = await supabase.from('learner_progress').select('data').eq('user_id', userId).eq('kind', kind).maybeSingle();
    if (error) return local;
    const merged = data ? merge(data.data as T, local) : local;
    if (merged && JSON.stringify(merged) !== JSON.stringify(data?.data)) {
      await supabase.from('learner_progress').upsert({ user_id: userId, kind, data: merged, updated_at: new Date().toISOString() });
    }
    return merged;
  }).catch(() => local);
  queue.set(id, run);
  return run;
}
