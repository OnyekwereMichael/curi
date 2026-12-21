import { useEffect, useState } from 'react';
import { getWallet, type Wallet } from '../services/gems';

let cache: Wallet | null = null;
let inflight: Promise<void> | null = null;
const subs = new Set<() => void>();
const notify = () => subs.forEach((f) => f());

export function setWalletCache(w: Wallet) {
  cache = w;
  notify();
}

export function refreshWallet(): Promise<void> {
  inflight ??= getWallet()
    .then(setWalletCache)
    .catch((e) => console.error('getWallet failed', e))
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

/** The signed-in user's gem wallet, shared by every component that shows it. */
export function useWallet() {
  const [, tick] = useState(0);
  useEffect(() => {
    const f = () => tick((n) => n + 1);
    subs.add(f);
    if (!cache) void refreshWallet();
    return () => {
      subs.delete(f);
    };
  }, []);
  return { wallet: cache, refresh: refreshWallet };
}
