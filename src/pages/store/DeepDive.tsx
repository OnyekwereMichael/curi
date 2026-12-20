import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Gem, Telescope } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { GemConfirm } from '../../components/GemConfirm';
import { PageHero } from '../../components/PageHero';
import { Skeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../components/ui/Toast';
import { setWalletCache } from '../../hooks/useWallet';
import { buyDeepDive, getDeepDivePass, type DeepDivePass } from '../../services/gems';
import '../../components/page-skin.css';

const daysLeft = (iso: string) => Math.max(1, Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000));

/** Deep Dive pass (reward G4): 7 days of extra detail on every covered word. */
export function DeepDivePage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [pass, setPass] = useState<DeepDivePass | null>(null);
  const [failed, setFailed] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    getDeepDivePass()
      .then((p) => { setPass(p); setWalletCache(p.wallet); })
      .catch((e) => { console.error('getDeepDivePass failed', e); setFailed(true); });
  }, []);
  useEffect(() => { load(); }, [load]);

  const price = pass?.price ?? 5;
  const balance = pass?.wallet.balance ?? 0;
  const active = !!pass?.ends_at;
  const tooMany = !!pass?.ends_at && new Date(pass.ends_at).getTime() > Date.now() + 7 * 86400000;
  const short = price - balance;

  async function confirmBuy() {
    setBusy(true);
    try {
      const next = await buyDeepDive();
      setPass(next);
      setWalletCache(next.wallet);
      showToast('Deep Dive is on', { type: 'success', description: next.ends_at ? `${daysLeft(next.ends_at)} days left` : undefined });
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      showToast(/not enough/i.test(msg) ? "You don't have enough gems for that." : /plenty of days/i.test(msg) ? 'You already have plenty of days left.' : "Couldn't buy that. Nothing was spent.", { type: 'error' });
      load();
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  return (
    <AppShell title="Deep Dive">
      <div className="page-skin py-5 w-full flex flex-col gap-6">
        <button onClick={() => navigate('/store')} className="flex items-center gap-1 text-ink-500 hover:text-ink-900 transition-colors text-sm font-ui self-start">
          <ArrowLeft size={16} /> Gem Store
        </button>

        <PageHero
          caption="Gem Store"
          title="Go deeper"
          accent="on every word"
          sub={`For 7 days, words with a Deep Dive show where they come from, the mistake people make, a trick to remember them, and two examples from everyday Nigerian life. ${price} gems.`}
          bubble="Not just what a word means. Why it sticks."
          mood="excited"
        />

        {failed && (
          <div className="rounded-card bg-ember-50 px-4 py-4 font-ui text-sm text-ink-900 flex items-center justify-between gap-3">
            <span>Couldn't load this.</span>
            <button onClick={load} className="ps-chip px-4 min-h-10 text-xs font-bold">Try again</button>
          </div>
        )}
        {!pass && !failed && <Skeleton className="h-40 w-full rounded-card" />}

        {pass && (
          <section className="rounded-card bg-surface border border-line p-5 font-ui flex flex-col gap-4">
            <p className="text-sm text-ink-500 inline-flex items-center gap-1.5">
              <Gem size={14} aria-hidden="true" /> You have <strong className="text-ink-900 tabular-nums">{balance}</strong> gems
            </p>
            {active && pass.ends_at ? (
              <p className="text-sm text-ink-900 inline-flex items-center gap-2">
                <Telescope size={16} className="text-ember-600 shrink-0" aria-hidden="true" />
                <span>Your pass is on: <strong>{daysLeft(pass.ends_at)} day{daysLeft(pass.ends_at) !== 1 ? 's' : ''} left</strong>.</span>
              </p>
            ) : (
              <p className="text-sm text-ink-500">You don't have a pass right now.</p>
            )}
            {tooMany ? (
              <p className="text-xs font-semibold text-ink-500">You have plenty of days left. Come back when it runs low.</p>
            ) : short > 0 ? (
              <p className="text-xs font-semibold text-ink-500">Need {short} more gem{short !== 1 ? 's' : ''}</p>
            ) : (
              <button onClick={() => setConfirming(true)} className="ps-chip is-on px-5 min-h-11 text-sm font-bold self-start">
                {active ? `Add 7 days for ${price} gems` : `Start 7 days for ${price} gems`}
              </button>
            )}
          </section>
        )}

        {pass && (
          <section className="rounded-card bg-surface border border-line p-5 font-ui flex flex-col gap-3">
            <h2 className="font-display text-lg font-bold text-ink-900">Words with a Deep Dive ({pass.words.length})</h2>
            {pass.words.length === 0 ? (
              <p className="text-sm text-ink-500">The first set is being checked and will appear here soon.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {pass.words.map((w) => <span key={w} className="rounded-full bg-ink-900/5 px-3 py-1 text-xs font-semibold text-ink-900">{w}</span>)}
              </div>
            )}
          </section>
        )}

        <p className="text-xs text-ink-500 font-ui leading-5">
          Deep Dives are written and checked by our team, not generated live. Look for the Deep Dive panel under a word in Learn and Today. A pass runs for 7 days from when you buy it. Buying again adds 7 more days, up to 14 at a time. Passes cannot be refunded, and they never change anyone's XP or rank.
        </p>
      </div>

      <GemConfirm open={confirming} name={active ? '7 more days of Deep Dive' : 'a 7-day Deep Dive pass'} price={price} balance={balance} busy={busy} onCancel={() => setConfirming(false)} onConfirm={confirmBuy} />
    </AppShell>
  );
}
