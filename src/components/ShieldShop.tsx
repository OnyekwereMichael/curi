import { useState } from 'react';
import { Gem, Shield } from 'lucide-react';
import { GemConfirm } from './GemConfirm';
import { useStreak } from './useStreak';
import { useToast } from './ui/Toast';
import { buyStreakShield, SHIELD_MAX, SHIELD_PRICE, type Wallet } from '../services/gems';

/** The Gem Store's Streak Shield. Bought as often as wanted, up to the most a person may hold. */
export function ShieldShop({ balance, onBought }: { balance: number; onBought: (wallet: Wallet) => void }) {
  const { showToast } = useToast();
  const { shieldCount, loading } = useStreak();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const full = shieldCount >= SHIELD_MAX;
  const short = SHIELD_PRICE - balance;

  async function buy() {
    setBusy(true);
    try {
      onBought(await buyStreakShield());
      // The header and this card read the new count.
      window.dispatchEvent(new Event('streak-updated'));
      showToast('Streak Shield added', { type: 'success' });
    } catch (e) {
      const msg = (e as { message?: string }).message ?? '';
      showToast(/not enough/i.test(msg) ? "You don't have enough gems for that." : /most shields/i.test(msg) ? 'You already hold the most shields.' : "Couldn't complete that. Nothing was spent.", { type: 'error' });
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  return (
    <section aria-label="Streak Shields" className="font-ui">
      <div className="rounded-card bg-surface border border-line p-4 flex flex-col gap-3">
        <div className="flex items-start gap-3">
          <span className="ps-icon grid h-11 w-11 place-items-center flex-shrink-0">
            <Shield size={20} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-display text-base font-bold text-ink-900 leading-snug">Streak Shield</p>
            <p className="mt-0.5 text-sm text-ink-500 leading-relaxed">
              Brings your streak back if you miss a day. {loading ? '' : `You have ${shieldCount} of ${SHIELD_MAX}.`}
            </p>
          </div>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1 rounded-full bg-gold-50 px-2.5 py-1 text-sm font-bold text-gold-700 tabular-nums">
            <Gem size={13} aria-hidden="true" />
            {SHIELD_PRICE}
            <span className="sr-only"> gems</span>
          </span>
          {full ? (
            <span className="text-xs font-semibold text-moss-600">You're fully shielded</span>
          ) : short > 0 ? (
            <span className="text-xs font-semibold text-ink-500">Need {short} more gem{short !== 1 ? 's' : ''}</span>
          ) : (
            <button onClick={() => setConfirming(true)} disabled={loading} className="ps-chip is-on px-4 min-h-10 text-xs font-bold">
              Buy
            </button>
          )}
        </div>
      </div>
      <GemConfirm open={confirming} name="a Streak Shield" price={SHIELD_PRICE} balance={balance} busy={busy} onCancel={() => setConfirming(false)} onConfirm={buy} />
    </section>
  );
}
