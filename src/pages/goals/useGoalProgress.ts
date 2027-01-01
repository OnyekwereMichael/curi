import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getGoalProgress, saveGoalProgress, type GoalProgress } from '../../services/goals';

/** The signed-in learner's progress in every pack. */
export function useGoalProgress() {
  const { user } = useAuth();
  const [rows, setRows] = useState<GoalProgress[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!user) return;
    setError(null);
    getGoalProgress(user.id).then(setRows, (e: Error) => setError(e.message));
  }, [user]);

  useEffect(load, [load]);

  /** Shows the change only once it is saved, so nothing looks done that isn't. */
  async function save(pack: string, change: Parameters<typeof saveGoalProgress>[2]) {
    if (!user) return false;
    setError(null);
    try {
      await saveGoalProgress(user.id, pack, change);
      load();
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  }

  return { rows, error, save, reload: load };
}
