import { useState } from 'react';
import { Check, Coins, Droplets, Flame, Gem, Lamp, Sparkles, Soup, Utensils, Wind, type LucideIcon } from 'lucide-react';
import { GemConfirm } from '../GemConfirm';
import { useToast } from '../ui/Toast';
import { setWalletCache } from '../../hooks/useWallet';
import { COIN_PRICE } from '../../lib/wordPot/engine';
import { buyPotItem, type PotItem, type PotState } from '../../services/wordPot';

const ICONS: Record<string, LucideIcon> = {
  cool_water: Droplets, big_fan: Wind, lantern: Lamp, low_fire: Flame, second_fire: Flame, clay_pot: Soup, golden_ladle: Utensils, party_kitchen: Sparkles,
};

interface Props {
  state: PotState;
  onBought: (s: PotState) => void;
  /** Looks switched off, and a way to flip them. */
  off: string[];
  onToggle: (key: string) => void;
  /** Coins exist only inside Word Pot, so the Gem Store leaves this out. */
  held?: Record<string, number>;
  coins?: { balance: number; bag: Record<string, number>; onBuy: (key: string, coinsLeft: number) => void };
}

/** Word Pot's shelf: helpers come in packs of uses, looks are bought once. Shown on the level map and in the Gem Store. */
export function PotShop({ state, onBought, off, onToggle, coins, held }: Props) {
  const { showToast } = useToast();
  const [confirming, setConfirming] = useState<PotItem | null>(null);
  const [busy, setBusy] = useState(false);
  const balance = state.wallet.balance;

  async function buy() {
    if (!confirming) return;
    setBusy(true);
    try {
      const next = await buyPotItem(confirming.key);
      setWalletCache(next.wallet);
      onBought(next);
      showToast(`${confirming.name} is yours`, { type: 'success' });
    } catch (e) {
      const msg = (e as { message?: string }).message ?? '';
      showToast(/not enough/i.test(msg) ? "You don't have enough gems for that." : "Couldn't complete that. Check your gems and try again.", { type: 'error' });
    } finally {
      setBusy(false);
      setConfirming(null);
    }
  }

  return (
    <section id="word-pot" aria-label="Word Pot helpers" className="font-ui flex flex-col gap-3">
      <div>
        <p className="ps-mono">Word Pot</p>
        <h2 className="font-display text-heading font-bold text-ink-900 mt-0.5">Kitchen helpers</h2>
        <p className="text-xs text-ink-500 mt-0.5">They buy time or clear obstacles. None shows a word, and a level cleared with one earns no XP. You have {balance} gem{balance === 1 ? '' : 's'}.{coins && ' Coins buy one use at a time.'}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {state.items.map((item) => {
          const Icon = ICONS[item.key] ?? Gem;
          const owned = item.uses === null && item.qty > 0;
          return (
            <div key={item.key} className="rounded-card bg-surface border border-line p-4 flex flex-col gap-3">
              <div className="flex items-start gap-3">
                <span className="ps-icon grid h-11 w-11 place-items-center flex-shrink-0"><Icon size={20} /></span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-base font-bold text-ink-900 leading-snug">{item.name}</p>
                  <p className="mt-0.5 text-sm text-ink-500 leading-relaxed">{item.blurb}</p>
                </div>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1 rounded-full bg-gold-50 px-2.5 py-1 text-sm font-bold text-gold-700 tabular-nums">
                  <Gem size={13} aria-hidden="true" />{item.price}
                  <span className="text-xs font-semibold">{item.uses ? ` for ${item.uses}` : ' keep'}</span>
                </span>
                {!!item.uses && <span className="text-xs font-semibold text-ink-500 tabular-nums">You have {item.qty + ((coins?.bag ?? held)?.[item.key] ?? 0)}</span>}
                {owned ? (
                  <button type="button" role="switch" aria-checked={!off.includes(item.key)} onClick={() => onToggle(item.key)} className="ps-chip px-4 min-h-10 text-xs font-bold inline-flex items-center gap-1">
                    {off.includes(item.key) ? 'Use it' : <><Check size={13} />In use</>}
                  </button>
                ) : balance < item.price ? (
                  <span className="text-xs font-semibold text-ink-500">Need {item.price - balance} more</span>
                ) : (
                  <button type="button" onClick={() => setConfirming(item)} className="ps-chip is-on px-4 min-h-10 text-xs font-bold">Buy</button>
                )}
              </div>
              {coins && !!item.uses && (
                <button
                  type="button"
                  disabled={coins.balance < COIN_PRICE[item.key]}
                  onClick={() => { coins.onBuy(item.key, coins.balance - COIN_PRICE[item.key]); showToast(`${item.name} is yours`, { type: 'success' }); }}
                  className="ps-chip min-h-10 px-4 text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-55"
                >
                  <Coins size={13} aria-hidden="true" />Buy 1 for {COIN_PRICE[item.key]} coins
                </button>
              )}
            </div>
          );
        })}
      </div>
      <GemConfirm open={!!confirming} name={confirming?.name ?? ''} price={confirming?.price ?? 0} balance={balance} busy={busy} onCancel={() => setConfirming(null)} onConfirm={buy} />
    </section>
  );
}
