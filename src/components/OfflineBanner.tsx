import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { getOfflineBundle } from '../lib/offlineCache';

function todayUtc(): string {
  return new Date().toISOString().split('T')[0];
}

/** Real — navigator.onLine + the online/offline events. Copy reflects whether a Curi Plus
 * same-day download actually exists, rather than assuming one does. */
export function OfflineBanner() {
  const { user } = useAuth();
  const [offline, setOffline] = useState(() => typeof navigator !== 'undefined' && !navigator.onLine);
  const [hasBundle, setHasBundle] = useState(false);

  useEffect(() => {
    const goOffline = () => setOffline(true);
    const goOnline = () => setOffline(false);
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
    };
  }, []);

  useEffect(() => {
    if (!offline || !user) return;
    let cancelled = false;
    getOfflineBundle(user.id).then((bundle) => {
      if (!cancelled) setHasBundle(bundle?.date === todayUtc());
    });
    return () => {
      cancelled = true;
    };
  }, [offline, user]);

  if (!offline) return null;

  return (
    <div className="bg-night text-cream px-4 py-2.5 flex items-center gap-2 text-sm font-ui font-medium">
      <WifiOff size={15} className="flex-shrink-0" />
      {hasBundle
        ? "You're offline. Today's word, fact and story are saved — everything else needs a connection."
        : "You're offline. Reconnect to see today's word and fact."}
    </div>
  );
}
