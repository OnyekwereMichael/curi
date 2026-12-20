import { useCallback, useState } from 'react';
import { ShareCardModal } from './ShareCardModal';
import { useToast } from './ui/Toast';
import { getChampionCard } from '../services/gems';
import type { ShareData } from './useShareCard';

/**
 * Opens the weekly Champion share card for one of the player's own wins. Render `node` once on the page and call
 * `share(weekStart)` from any button. Only approved wins have a card, so the server decides what can be shared.
 */
export function useChampionShare() {
  const { showToast } = useToast();
  const [data, setData] = useState<ShareData | null>(null);
  const [loading, setLoading] = useState(false);

  const share = useCallback(
    async (weekStart: string) => {
      setLoading(true);
      try {
        const c = await getChampionCard(weekStart);
        if (!c) {
          showToast('That win has no card yet.', { type: 'info' });
          return;
        }
        setData({ type: 'champion', weekNo: c.week_no, rank: c.rank, xp: c.xp, gems: c.gems, name: c.name });
      } catch (e) {
        console.error('getChampionCard failed', e);
        showToast("Couldn't make your card. Please try again.", { type: 'error' });
      } finally {
        setLoading(false);
      }
    },
    [showToast]
  );

  const node = <ShareCardModal isOpen={!!data} onClose={() => setData(null)} data={data} />;
  return { share, node, loading };
}
