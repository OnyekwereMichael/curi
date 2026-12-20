import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, BookmarkCheck, Gem, Lock, Share2, Sparkles } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { GemConfirm } from '../../components/GemConfirm';
import { PageHero } from '../../components/PageHero';
import { ShareCardModal } from '../../components/ShareCardModal';
import { Skeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../components/ui/Toast';
import { setWalletCache } from '../../hooks/useWallet';
import { getVault, unlockVaultCard, type Vault, type VaultCard, type VaultFact, type VaultSet, type VaultWord } from '../../services/gems';
import type { ShareData } from '../../components/useShareCard';
import '../../components/page-skin.css';

const weekLabel = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

function LockedCard({ card, balance, onUnlock }: { card: VaultCard; balance: number; onUnlock: (c: VaultCard) => void }) {
  const short = card.price - balance;
  return (
    <div className="rounded-card border border-line bg-ink-900 text-paper p-5 font-ui flex flex-col gap-4 min-h-[210px] relative overflow-hidden">
      <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-gold-500/15" aria-hidden="true" />
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-gold-500">
        <Lock size={13} aria-hidden="true" /> {card.kind === 'word' ? 'Rare word' : 'Rare fact'}
      </div>
      <p className="font-display text-lg font-bold leading-snug flex-1">{card.teaser}</p>
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1 rounded-full bg-paper/10 px-2.5 py-1 text-sm font-bold tabular-nums">
          <Gem size={13} aria-hidden="true" /> {card.price}
          <span className="sr-only"> gems</span>
        </span>
        {short > 0 ? (
          <span className="text-xs font-semibold text-paper/70">Need {short} more gem{short !== 1 ? 's' : ''}</span>
        ) : (
          <button onClick={() => onUnlock(card)} className="ps-chip is-on px-4 min-h-10 text-xs font-bold text-ink-900">
            Unlock
          </button>
        )}
      </div>
    </div>
  );
}

function OpenCard({ card, onShare, onReview }: { card: VaultCard; onShare: (d: ShareData) => void; onReview: () => void }) {
  const isWord = card.kind === 'word';
  const w = card.content as VaultWord | null;
  const f = card.content as VaultFact | null;
  if (!card.content) return null;

  const share = () =>
    onShare(
      isWord
        ? { type: 'word', word: w!.word, definition: w!.definition, exampleSentence: w!.example }
        : { type: 'fact', hookLine: f!.hook, contextLine: f!.context, bullets: f!.bullets }
    );

  return (
    <div className="rounded-card border border-line bg-surface p-5 font-ui flex flex-col gap-3">
      <p className="ps-mono">{isWord ? 'Vault word' : 'Vault fact'}</p>
      {isWord ? (
        <>
          <div>
            <h3 className="font-display text-title font-bold text-ink-900 leading-tight">{w!.word}</h3>
            {w!.pronunciation && <p className="text-sm text-ink-500 mt-0.5">{w!.pronunciation}</p>}
          </div>
          <p className="text-sm text-ink-900 leading-relaxed">{w!.definition}</p>
          <p className="text-sm text-ink-500 leading-relaxed border-l-2 border-ember-600 pl-3">“{w!.example}”</p>
        </>
      ) : (
        <>
          <h3 className="font-display text-lg font-bold text-ink-900 leading-snug">{f!.hook}</h3>
          <p className="text-sm text-ink-500 leading-relaxed">{f!.context}</p>
          <ul className="text-sm text-ink-900 space-y-1.5 list-disc pl-5">
            {f!.bullets.map((b, i) => (
              <li key={i}>{b}</li>
            ))}
          </ul>
        </>
      )}
      <div className="flex items-center justify-between gap-2 pt-1">
        <button onClick={onReview} className="inline-flex items-center gap-1.5 text-xs font-bold text-moss-600 hover:underline">
          <BookmarkCheck size={14} aria-hidden="true" /> In your Review
        </button>
        <button onClick={share} className="ps-chip px-4 min-h-10 text-xs font-bold inline-flex items-center gap-1.5">
          <Share2 size={13} aria-hidden="true" /> Share
        </button>
      </div>
    </div>
  );
}

/** Vault cards (reward G3): a weekly set of five rare words and facts, three gems a card, saved to Review when unlocked. */
export function VaultPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [vault, setVault] = useState<Vault | null>(null);
  const [failed, setFailed] = useState(false);
  const [confirming, setConfirming] = useState<VaultCard | null>(null);
  const [busy, setBusy] = useState(false);
  const [shareData, setShareData] = useState<ShareData | null>(null);

  const load = useCallback(() => {
    setFailed(false);
    getVault()
      .then((v) => {
        setVault(v);
        setWalletCache(v.wallet);
      })
      .catch((e) => {
        console.error('getVault failed', e);
        setFailed(true);
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const balance = vault?.wallet.balance ?? 0;

  async function confirmUnlock() {
    if (!confirming) return;
    setBusy(true);
    try {
      const res = await unlockVaultCard(confirming.id);
      setWalletCache(res.wallet);
      showToast('Unlocked and saved to your Review', { type: 'success' });
      if (res.collectorEarned) showToast('You earned the Collector badge', { type: 'success', description: 'You own every card in this set.' });
      load();
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      showToast(/not enough/i.test(msg) ? "You don't have enough gems for that." : /already own/i.test(msg) ? 'You already own this card.' : "Couldn't unlock that. Nothing was spent.", { type: 'error' });
      load();
    } finally {
      setBusy(false);
      setConfirming(null);
    }
  }

  const sets = vault?.sets ?? [];

  return (
    <AppShell title="The Vault">
      <div className="page-skin py-5 w-full flex flex-col gap-7">
        <button onClick={() => navigate('/store')} className="flex items-center gap-1 text-ink-500 hover:text-ink-900 transition-colors text-sm font-ui self-start">
          <ArrowLeft size={16} /> Gem Store
        </button>

        <PageHero
          caption="Vault"
          title="Words nobody else"
          accent="has"
          sub="Five rare words and facts every week, found in no other list. Unlock a card for 3 gems and it goes straight to your Review. Own the full set to earn the Collector badge."
          bubble="Say something sharp this week."
          mood="curious"
        />

        {failed && (
          <div className="rounded-card bg-ember-50 px-4 py-4 font-ui text-sm text-ink-900 flex items-center justify-between gap-3">
            <span>Couldn't load the Vault.</span>
            <button onClick={load} className="ps-chip px-4 min-h-10 text-xs font-bold">Try again</button>
          </div>
        )}

        {!vault && !failed && <Skeleton className="h-52 w-full rounded-card" />}

        {vault && sets.length === 0 && (
          <div className="rounded-card bg-surface border border-line p-6 font-ui text-center flex flex-col items-center gap-2">
            <Sparkles className="text-ember-600" aria-hidden="true" />
            <p className="font-display text-lg font-bold text-ink-900">{vault.next_drop ? `The next set opens ${weekLabel(vault.next_drop)}` : 'The first set opens Monday, Dec 28'}</p>
            <p className="text-sm text-ink-500">A new set of five lands every Monday. Earn gems in the weekly top 10 to unlock them.</p>
          </div>
        )}

        {vault?.next_drop && sets.length > 0 && (
          <p className="text-xs font-ui text-ink-500 inline-flex items-center gap-1.5">
            <Sparkles size={13} aria-hidden="true" /> Next drop: {weekLabel(vault.next_drop)} (Monday)
          </p>
        )}

        {sets.map((set: VaultSet) => (
          <section key={set.id} aria-label={set.title} className="font-ui flex flex-col gap-3">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="ps-mono">
                  Week {set.week_no} · from {weekLabel(set.week_start)}
                  {set.status === 'draft' && ' · DRAFT (only you can see this)'}
                </p>
                <h2 className="font-display text-heading font-bold text-ink-900 mt-0.5">{set.title}</h2>
              </div>
              <div className="text-right shrink-0">
                <p className="text-xs font-bold text-ink-500 tabular-nums">
                  {set.owned} / {set.total} owned
                </p>
                <div className="mt-1 h-2 w-24 rounded-full bg-ink-900/10 overflow-hidden" role="progressbar" aria-valuenow={set.owned} aria-valuemin={0} aria-valuemax={set.total} aria-label="Cards owned in this set">
                  <div className="h-full bg-gold-500" style={{ width: `${set.total ? (set.owned / set.total) * 100 : 0}%` }} />
                </div>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {set.cards.map((c) =>
                c.unlocked ? (
                  <OpenCard key={c.id} card={c} onShare={setShareData} onReview={() => navigate('/collection')} />
                ) : (
                  <LockedCard key={c.id} card={c} balance={balance} onUnlock={setConfirming} />
                )
              )}
            </div>
            {set.total > 0 && set.owned === set.total && (
              <p className="text-sm font-semibold text-moss-600">Full set. Collector badge earned.</p>
            )}
          </section>
        ))}

        <p className="text-xs text-ink-500 font-ui leading-5">
          Cards you unlock are yours for good and stay in your Review. Only gems expire. Vault cards never change your XP or leaderboard rank.
        </p>
      </div>

      <GemConfirm
        open={!!confirming}
        name={confirming ? (confirming.kind === 'word' ? 'a Vault word' : 'a Vault fact') : ''}
        price={confirming?.price ?? 0}
        balance={balance}
        busy={busy}
        onCancel={() => setConfirming(null)}
        onConfirm={confirmUnlock}
      />
      <ShareCardModal isOpen={!!shareData} onClose={() => setShareData(null)} data={shareData} />
    </AppShell>
  );
}
