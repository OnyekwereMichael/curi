import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Crown, Gem } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { GemConfirm } from '../../components/GemConfirm';
import { PageHero } from '../../components/PageHero';
import { Skeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../components/ui/Toast';
import { setWalletCache } from '../../hooks/useWallet';
import { buyChampionRoom, getChampionRoom, type ChampionRoom } from '../../services/gems';
import { FOF_CATEGORIES, type FofCategory } from '../../services/factOrFiction';
import '../../components/page-skin.css';

/** Champion Room (reward G9): a weekly champion hosts one public showcase Fact or Fiction game. */
export function ChampionRoomPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [c, setC] = useState<ChampionRoom | null>(null);
  const [failed, setFailed] = useState(false);
  const [cat, setCat] = useState<FofCategory | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    getChampionRoom().then((d) => { setC(d); setWalletCache(d.wallet); }).catch((e) => { console.error('getChampionRoom failed', e); setFailed(true); });
  }, []);
  useEffect(() => { load(); }, [load]);

  const price = c?.price ?? 20;
  const balance = c?.wallet.balance ?? 0;
  const short = price - balance;

  async function open() {
    if (!cat) return;
    setBusy(true);
    try {
      const { code } = await buyChampionRoom(cat);
      showToast('Your Champion Room is open', { type: 'success', description: 'Players can join from the Play page.' });
      navigate(`/play/fof/${code}`);
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      showToast(
        /not enough/i.test(msg) ? "You don't have enough gems for that."
          : /already live/i.test(msg) ? 'Another Champion Room is live right now. Try again when it ends.'
          : /weekly champion/i.test(msg) ? 'Only a weekly champion can host one.'
          : "Couldn't open the room. Nothing was spent.",
        { type: 'error' }
      );
      load();
      setBusy(false);
      setConfirming(false);
    }
  }

  return (
    <AppShell title="Champion Room">
      <div className="page-skin py-5 w-full flex flex-col gap-6">
        <button onClick={() => navigate('/store')} className="flex items-center gap-1 text-ink-500 hover:text-ink-900 transition-colors text-sm font-ui self-start">
          <ArrowLeft size={16} /> Gem Store
        </button>

        <PageHero
          caption="Gem Store"
          title="Host a"
          accent="Champion Room"
          sub={`Weekly champions can open one public Fact or Fiction game. It gets a champion banner, a category you choose, and a spot in the Live now strip on the Play page. Anyone can join free. Only one room runs at a time. ${price} gems.`}
          bubble="Be the star of a live game."
          mood="cheering"
        />

        {failed && (
          <div className="rounded-card bg-ember-50 px-4 py-4 font-ui text-sm text-ink-900 flex items-center justify-between gap-3">
            <span>Couldn't load this.</span>
            <button onClick={load} className="ps-chip px-4 min-h-10 text-xs font-bold">Try again</button>
          </div>
        )}
        {!c && !failed && <Skeleton className="h-48 w-full rounded-card" />}

        {c && (
          <section className="rounded-card bg-surface border border-line p-5 font-ui flex flex-col gap-4">
            <p className="text-sm text-ink-500 inline-flex items-center gap-1.5">
              <Gem size={14} aria-hidden="true" /> You have <strong className="text-ink-900 tabular-nums">{balance}</strong> gems
            </p>

            {!c.eligible ? (
              <p className="text-sm text-ink-900 inline-flex items-start gap-2">
                <Crown size={16} className="text-ember-600 shrink-0 mt-0.5" aria-hidden="true" />
                <span>This is for weekly champions. Finish first on the weekly leaderboard and it unlocks for you.</span>
              </p>
            ) : c.mine ? (
              <div className="flex flex-col gap-3">
                <p className="text-sm text-ink-900">Your Champion Room is live.</p>
                <button onClick={() => navigate(`/play/fof/${c.mine}`)} className="ps-chip is-on px-5 min-h-11 text-sm font-bold self-start">Go to your room</button>
              </div>
            ) : c.live ? (
              <p className="text-sm text-ink-900">A Champion Room hosted by <strong>{c.live.by}</strong> is live right now. Only one runs at a time, so check back when it ends.</p>
            ) : (
              <>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-ink-500 mb-2">Choose the category</p>
                  <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Category">
                    {(Object.keys(FOF_CATEGORIES) as FofCategory[]).map((k) => (
                      <button key={k} role="radio" aria-checked={cat === k} onClick={() => setCat(k)} className={`ps-chip px-3 min-h-10 text-xs font-bold ${cat === k ? 'is-on' : ''}`}>
                        <span aria-hidden="true">{FOF_CATEGORIES[k].icon} </span>{FOF_CATEGORIES[k].label}
                      </button>
                    ))}
                  </div>
                </div>
                {short > 0 ? (
                  <p className="text-xs font-semibold text-ink-500">Need {short} more gem{short !== 1 ? 's' : ''}</p>
                ) : (
                  <button disabled={!cat} onClick={() => setConfirming(true)} className="ps-chip is-on px-5 min-h-11 text-sm font-bold self-start disabled:opacity-50">Open the room for {price} gems</button>
                )}
              </>
            )}
          </section>
        )}

        <p className="text-xs text-ink-500 font-ui leading-5">
          You'll be the host: you choose the rounds and the timer, and start the game once players have joined. The room closes after 2 hours or when the game ends. Champion Room is a public showcase only, with no private rooms or question packs. It never changes anyone's XP or rank.
        </p>
      </div>

      <GemConfirm open={confirming} name="a Champion Room" price={price} balance={balance} busy={busy} onCancel={() => setConfirming(false)} onConfirm={open} />
    </AppShell>
  );
}
