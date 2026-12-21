import { useEffect, useState } from 'react';
import { isGemEra } from '../lib/leaderboardConfig';

/** False until the first gem week starts, then true. Flips by itself while the page is open. */
export function useGemEra(): boolean {
  const [gem, setGem] = useState(() => isGemEra());
  useEffect(() => {
    if (gem) return;
    const id = setInterval(() => setGem(isGemEra()), 15000);
    return () => clearInterval(id);
  }, [gem]);
  return gem;
}
