import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, Gem } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { AvatarFrame } from '../../components/AvatarFrame';
import { GemConfirm } from '../../components/GemConfirm';
import { PageHero } from '../../components/PageHero';
import { Skeleton } from '../../components/ui/Skeleton';
import { Avatar } from '../../components/ui/Avatar';
import { useToast } from '../../components/ui/Toast';
import { useAuth } from '../../contexts/AuthContext';
import { setWalletCache } from '../../hooks/useWallet';
import { buyCosmetic, equipCosmetic, getCosmetics, type CosmeticItem, type Cosmetics } from '../../services/gems';
import '../../components/page-skin.css';

type Tab = 'frame' | 'title';

/** Profile frames and titles (reward G1): preview on your own picture, buy for gems, wear one of each. */
export function WardrobePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [data, setData] = useState<Cosmetics | null>(null);
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState<Tab>('frame');
  const [confirming, setConfirming] = useState<CosmeticItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [working, setWorking] = useState<string | null>(null);

  const fullName = user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email?.split('@')[0] || 'Learner';
  const avatarUrl = user?.user_metadata?.avatar_url as string | undefined;

  const apply = (c: Cosmetics) => {
    setData(c);
    setWalletCache(c.wallet);
  };

  const load = useCallback(() => {
    setFailed(false);
    getCosmetics().then(apply).catch((e) => {
      console.error('getCosmetics failed', e);
      setFailed(true);
    });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const balance = data?.wallet.balance ?? 0;
  const items = data?.items.filter((i) => i.kind === tab) ?? [];
  const wornFrame = data?.items.find((i) => i.kind === 'frame' && i.equipped)?.key ?? null;
  const wornTitle = data?.items.find((i) => i.kind === 'title' && i.equipped)?.name ?? null;

  async function confirmBuy() {
    if (!confirming) return;
    setBusy(true);
    try {
      apply(await buyCosmetic(confirming.key));
      showToast(`${confirming.name} is yours`, { type: 'success' });
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      showToast(/not enough/i.test(msg) ? "You don't have enough gems for that." : /retired/i.test(msg) ? 'That season has ended. This frame is retired.' : /not on sale/i.test(msg) ? 'That is not on sale yet.' : "Couldn't complete that. Nothing was spent.", { type: 'error' });
      load();
    } finally {
      setBusy(false);
      setConfirming(null);
    }
  }

  async function wear(item: CosmeticItem, on: boolean) {
    setWorking(item.key);
    try {
      apply(await equipCosmetic(item.kind, on ? item.key : null));
    } catch {
      showToast("Couldn't change that. Please try again.", { type: 'error' });
    } finally {
      setWorking(null);
    }
  }

  return (
    <AppShell title="Frames and titles">
      <div className="page-skin py-5 w-full flex flex-col gap-6">
        <button onClick={() => navigate('/store')} className="flex items-center gap-1 text-ink-500 hover:text-ink-900 transition-colors text-sm font-ui self-start">
          <ArrowLeft size={16} /> Gem Store
        </button>

        <PageHero caption="Gem Store" title="Make it" accent="yours" sub="A frame around your picture and a title under your name. Everyone sees them, and they are sold nowhere else." />

        {/* Live preview */}
        <section className="rounded-sheet bg-surface border border-line p-5 font-ui flex items-center gap-4" aria-label="Preview">
          <AvatarFrame frame={wornFrame} pad={4}>
            <Avatar name={fullName} src={avatarUrl} size="xl" />
          </AvatarFrame>
          <div className="min-w-0">
            <p className="ps-mono">What others see</p>
            <p className="font-display text-title font-bold text-ink-900 leading-tight truncate">{fullName}</p>
            <p className="text-sm font-semibold text-ember-600 min-h-5">{wornTitle ?? <span className="text-ink-500 font-medium">No title yet</span>}</p>
          </div>
        </section>

        <div className="ps-chips flex gap-2 font-ui" role="tablist">
          {(['frame', 'title'] as Tab[]).map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`ps-chip px-4 min-h-10 text-sm font-bold ${tab === t ? 'is-on' : ''}`}>
              {t === 'frame' ? 'Frames' : 'Titles'}
            </button>
          ))}
          <span className="ml-auto self-center text-xs font-bold text-ink-500 tabular-nums inline-flex items-center gap-1">
            <Gem size={13} aria-hidden="true" /> {data ? balance : '…'}
          </span>
        </div>

        {failed && (
          <div className="rounded-card bg-ember-50 px-4 py-4 font-ui text-sm text-ink-900 flex items-center justify-between gap-3">
            <span>Couldn't load this.</span>
            <button onClick={load} className="ps-chip px-4 min-h-10 text-xs font-bold">Try again</button>
          </div>
        )}

        {!data && !failed && <Skeleton className="h-40 w-full rounded-card" />}

        <div className="grid gap-3 sm:grid-cols-2 font-ui">
          {items.map((i) => {
            const short = i.price - balance;
            return (
              <div key={i.key} className="rounded-card bg-surface border border-line p-4 flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  {i.kind === 'frame' ? (
                    <AvatarFrame frame={i.key} pad={4}>
                      <Avatar name={fullName} src={avatarUrl} size="lg" />
                    </AvatarFrame>
                  ) : (
                    <span className="ps-icon grid h-14 w-14 place-items-center flex-shrink-0 text-lg font-display font-bold">Aa</span>
                  )}
                  <div className="min-w-0">
                    <p className="font-display text-base font-bold text-ink-900 leading-snug">{i.name}</p>
                    <p className="text-sm text-ink-500 leading-snug">{i.blurb}</p>
                    {i.season && (
                      <p className="mt-1 text-xs font-bold text-gold-700">
                        Limited edition · {i.season.label}
                        {i.season.owners > 0 && <span className="font-semibold text-ink-500"> · {i.season.owners} owner{i.season.owners !== 1 ? 's' : ''}</span>}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3">
                  {i.owned ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-moss-50 px-2.5 py-1 text-xs font-bold text-moss-600">
                      <Check size={13} aria-hidden="true" /> {i.equipped ? 'Wearing' : 'Owned'}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-gold-50 px-2.5 py-1 text-sm font-bold text-gold-700 tabular-nums">
                      <Gem size={13} aria-hidden="true" /> {i.price}
                      <span className="sr-only"> gems</span>
                    </span>
                  )}

                  {i.owned ? (
                    <button disabled={working === i.key} onClick={() => wear(i, !i.equipped)} className={`ps-chip px-4 min-h-10 text-xs font-bold ${i.equipped ? '' : 'is-on'}`}>
                      {i.equipped ? 'Take off' : 'Wear'}
                    </button>
                  ) : i.season?.state === 'upcoming' ? (
                    <span className="text-xs font-semibold text-ink-500">Opens {i.season.from ? new Date(i.season.from).toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'Africa/Lagos' }) : 'soon'}</span>
                  ) : short > 0 ? (
                    <span className="text-xs font-semibold text-ink-500">Need {short} more gem{short !== 1 ? 's' : ''}</span>
                  ) : (
                    <button onClick={() => setConfirming(i)} className="ps-chip is-on px-4 min-h-10 text-xs font-bold">Buy</button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <p className="text-xs text-ink-500 font-ui leading-5">You keep frames and titles for good. Only gems expire. You can wear one frame and one title at a time.</p>
      </div>

      <GemConfirm open={!!confirming} name={confirming?.name ?? ''} price={confirming?.price ?? 0} balance={balance} busy={busy} onCancel={() => setConfirming(null)} onConfirm={confirmBuy} />
    </AppShell>
  );
}
