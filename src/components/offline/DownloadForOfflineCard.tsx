import { useNavigate } from 'react-router-dom';
import { Check, WifiOff } from 'lucide-react';
import { PlusBadge } from '../PlusBadge';
import { usePlanAccess } from '../../hooks/usePlanAccess';
import { useOfflineDownload } from '../../hooks/useOfflineDownload';
import { shouldShowUpsell, markUpsellShown } from '../../lib/upsellOnce';

/** Curi Plus: download today's word, fact and story for use with no connection. */
export function DownloadForOfflineCard() {
  const navigate = useNavigate();
  const { access } = usePlanAccess();
  const { savedAt, downloading, error, download } = useOfflineDownload();

  async function confirmOffWifi() {
    return window.confirm("You're not on Wi-Fi. Downloading today's content may use mobile data — continue?");
  }

  if (!access.active) {
    const showUpsell = shouldShowUpsell('offline-download-upsell');
    if (showUpsell) markUpsellShown('offline-download-upsell');
    return (
      <button
        onClick={() => navigate('/membership')}
        className="rounded-card bg-surface border border-line shadow-card p-4 flex items-center gap-3 text-left font-ui w-full"
      >
        <span className="w-10 h-10 rounded-full bg-ink-900/5 text-ink-500 flex items-center justify-center flex-shrink-0">
          <WifiOff size={18} />
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-ink-900 flex items-center gap-1.5">Offline mode <PlusBadge /></p>
          <p className="text-xs text-ink-500 mt-0.5">Plus members can download today's content for offline use.</p>
        </div>
      </button>
    );
  }

  return (
    <div className="rounded-card bg-surface border border-line shadow-card p-4 flex items-center gap-3 font-ui">
      <span className="w-10 h-10 rounded-full bg-ember-50 text-ember-600 flex items-center justify-center flex-shrink-0">
        {savedAt ? <Check size={18} /> : <WifiOff size={18} />}
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-ink-900">
          {savedAt ? 'Saved for offline' : "Download today's word, fact and story"}
        </p>
        <p className="text-xs text-ink-500 mt-0.5">
          {error ?? (savedAt ? `Saved at ${new Date(savedAt).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit' })}` : 'Use Wi-Fi for the best experience.')}
        </p>
      </div>
      <button
        onClick={() => download({ confirmOffWifi })}
        disabled={downloading}
        className="px-3 py-2 rounded-control bg-ember-600 text-on-ember text-xs font-semibold hover:brightness-105 disabled:opacity-60 transition-all flex-shrink-0"
      >
        {downloading ? 'Saving…' : savedAt ? 'Refresh' : 'Download'}
      </button>
    </div>
  );
}
