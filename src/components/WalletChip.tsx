import { Link } from 'react-router-dom';
import { Gem } from 'lucide-react';
import { useGemEra } from '../hooks/useGemEra';
import { useWallet } from '../hooks/useWallet';

/** Top-bar gem balance. Appears once gems exist for the user (or the gem weeks have begun) and opens the Gem Store. */
export function WalletChip() {
  const gemEra = useGemEra();
  const { wallet } = useWallet();
  const balance = wallet?.balance ?? 0;
  if (!gemEra && balance <= 0) return null;
  return (
    <Link
      to="/store"
      aria-label={`Gem Store, ${balance} gems`}
      className="flex shrink-0 items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5 rounded-full bg-moss-50 transition-transform hover:-translate-y-0.5"
    >
      <Gem size={16} className="text-moss-600" aria-hidden="true" />
      <span className="font-utility text-sm font-semibold text-ink-900 tabular-nums">{balance}</span>
    </Link>
  );
}
