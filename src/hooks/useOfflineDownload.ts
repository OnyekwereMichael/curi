import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getDailyPlan } from '../services/dailyPlan';
import { getOfflineBundle, saveOfflineBundle, type OfflineBundle } from '../lib/offlineCache';
import { NARRATION_URL } from '../lib/storyVideo';

function todayUtc(): string {
  return new Date().toISOString().split('T')[0];
}

/** Best-effort only: `navigator.connection` isn't supported everywhere (notably iOS Safari),
 * so an unsupported browser just skips the Wi-Fi check rather than blocking the download. */
function isOnWifi(): boolean | null {
  const conn = (navigator as Navigator & { connection?: { type?: string; effectiveType?: string } }).connection;
  if (!conn) return null;
  if (conn.type) return conn.type === 'wifi';
  return null;
}

export function useOfflineDownload() {
  const { user } = useAuth();
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    getOfflineBundle(user.id).then((bundle) => {
      if (!cancelled && bundle?.date === todayUtc()) setSavedAt(bundle.savedAt);
    });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const download = useCallback(
    async (opts: { confirmOffWifi: () => Promise<boolean> }) => {
      if (!user) return;
      if (isOnWifi() === false) {
        const proceed = await opts.confirmOffWifi();
        if (!proceed) return;
      }

      setDownloading(true);
      setError(null);
      try {
        const [plan, narrationBlob] = await Promise.all([
          getDailyPlan(user.id),
          fetch(NARRATION_URL).then((r) => (r.ok ? r.blob() : null)),
        ]);
        const bundle: Omit<OfflineBundle, 'savedAt'> = { date: todayUtc(), words: plan.words, fact: plan.fact };
        await saveOfflineBundle(user.id, bundle, narrationBlob ?? undefined);
        setSavedAt(new Date().toISOString());
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not save today for offline use.');
      } finally {
        setDownloading(false);
      }
    },
    [user],
  );

  return { savedAt, downloading, error, download };
}
