import { useCallback, useEffect, useState } from 'react';
import { syncProgress, type ProgressKind } from '../services/progressSync';

/**
 * Progress kept on the device and in the database. `ready` turns true once the database copy
 * has been merged in, or after a few seconds on a slow connection.
 */
export function useSyncedProgress<T>(
  userId: string,
  kind: ProgressKind,
  read: (userId: string) => T,
  save: (userId: string, value: T) => void,
  merge: (remote: T, local: T) => T,
) {
  const [value, setValue] = useState(() => read(userId));
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!userId) return;
    let live = true;
    const slow = setTimeout(() => setReady(true), 4000);
    void syncProgress(userId, kind, read(userId), merge).then((merged) => {
      if (!live) return;
      // Anything done while waiting is newer than what was fetched.
      const next = merge(merged, read(userId));
      save(userId, next);
      setValue(next);
      setReady(true);
    });
    return () => {
      live = false;
      clearTimeout(slow);
    };
  }, [userId, kind, read, save, merge]);

  const keep = useCallback(
    (next: T) => {
      setValue(next);
      save(userId, next);
      void syncProgress(userId, kind, next, merge);
    },
    [userId, kind, save, merge],
  );

  return [value, keep, ready] as const;
}
