import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Archive, BookOpen, Check, Clock, Crown, Frame, Gem, Mic, Palette, PenLine, Sparkles, Sun, Vote, type LucideIcon,
} from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { PageHero } from '../../components/PageHero';
import { GemConfirm } from '../../components/GemConfirm';
import { ShieldShop } from '../../components/ShieldShop';
import { Skeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../components/ui/Toast';
import { setWalletCache } from '../../hooks/useWallet';
import { buyStoreItem, getStore, type Store, type StoreItem } from '../../services/gems';
import { PotShop } from '../../components/wordpot/PotShop';
import { getWordPot, type PotState } from '../../services/wordPot';
import { loadProgress, saveProgress } from '../../lib/wordPot/progress';
import { useAuth } from '../../contexts/AuthContext';
import { GEM_ERA, formatStoreOpenDate } from '../../lib/leaderboardConfig';
import '../../components/page-skin.css';

const ICONS: Record<string, LucideIcon> = {
  frame: Frame, palette: Palette, vault: Archive, book: BookOpen, wand: Sparkles, sun: Sun, pen: PenLine, vote: Vote, mic: Mic, crown: Crown, gem: Gem,
};

const TIERS: { tier: 1 | 2 | 3; caption: string; title: string; blurb: string }[] = [
  { tier: 1, caption: 'Tier 1', title: 'Starter rewards', blurb: 'Quick wins you feel right away.' },
  { tier: 2, caption: 'Tier 2', title: 'Influence rewards', blurb: 'Shape what everyone else sees.' },
  { tier: 3, caption: 'Tier 3', title: 'Prestige rewards', blurb: 'Worth saving up for.' },
];

const expiryDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

/** Rewards that open their own screen. */
const ROUTES: Record<string, string> = { 'profile-frames-titles': '/store/frames', 'vault-card': '/store/vault', 'word-of-the-day': '/store/word-of-the-day', 'theme-setter': '/store/theme-setter', 'deep-dive-pass': '/store/deep-dive', 'question-master': '/store/question-master', 'council-seat': '/store/council', 'champion-room': '/store/champion-room', 'seasonal-legend-frame': '/store/frames' };

function ItemCard({ item, balance, onBuy }: { item: StoreItem; balance: number; onBuy: (i: StoreItem) => void }) {
  const navigate = useNavigate();
  const Icon = ICONS[item.icon] ?? Gem;
  const live = item.status === 'live';
  const short = item.price - balance;

  return (
    <div className={`rounded-card bg-surface border border-line p-4 font-ui flex flex-col gap-3 ${live ? '' : 'opacity-90'}`}>
      <div className="flex items-start gap-3">
        <span className="ps-icon grid h-11 w-11 place-items-center flex-shrink-0">
          <Icon size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-base font-bold text-ink-900 leading-snug">{item.name}</p>
          <p className="mt-0.5 text-sm text-ink-500 leading-relaxed">{item.blurb}</p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1 rounded-full bg-gold-50 px-2.5 py-1 text-sm font-bold text-gold-700 tabular-nums">
          <Gem size={13} aria-hidden="true" />
          {item.price}
          <span className="sr-only"> gems</span>
        </span>

        {item.owned ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-moss-50 px-3 py-1.5 text-xs font-bold text-moss-600">
            <Check size={13} aria-hidden="true" /> Owned
          </span>
        ) : live && item.kind === 'unlock' ? (
          short > 0 ? (
            <span className="text-xs font-semibold text-ink-500">Need {short} more gem{short !== 1 ? 's' : ''}</span>
          ) : (
            <button onClick={() => onBuy(item)} className="ps-chip is-on px-4 min-h-10 text-xs font-bold">
              Buy
            </button>
          )
        ) : live && ROUTES[item.key] ? (
          <button onClick={() => navigate(ROUTES[item.key])} className="ps-chip is-on px-4 min-h-10 text-xs font-bold">
            Browse
          </button>
        ) : live ? (
          <span className="text-xs font-semibold text-moss-600">On sale</span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-ink-900/5 px-3 py-1.5 text-xs font-bold text-ink-500">
            <Clock size={12} aria-hidden="true" /> Coming soon
          </span>
        )}
      </div>
    </div>
  );
}

/** The Gem Store: wallet, expiry, and every reward in three tiers. Spending needs one confirmation tap. */
export function GemStorePage() {
  const { showToast } = useToast();
  const [store, setStore] = useState<Store | null>(null);
  const [failed, setFailed] = useState(false);
  const [confirming, setConfirming] = useState<StoreItem | null>(null);
  const [busy, setBusy] = useState(false);
  const userId = useAuth().user?.id ?? 'guest';
  const [pot, setPot] = useState<PotState | null>(null);
  const [potOff, setPotOff] = useState(() => loadProgress(userId).off);
  const togglePot = (key: string) => {
    const off = potOff.includes(key) ? potOff.filter((k) => k !== key) : [...potOff, key];
    setPotOff(off);
    saveProgress(userId, { ...loadProgress(userId), off });
  };
  const storeOpen = Date.now() >= GEM_ERA.storeOpensAt.getTime();

  const load = useCallback(() => {
    setFailed(false);
    getStore()
      .then((s) => {
        setStore(s);
        setWalletCache(s.wallet);
      })
      .catch((e) => {
        console.error('getStore failed', e);
        setFailed(true);
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // The Word Pot shelf is left out if its service can't be reached.
  useEffect(() => {
    getWordPot().then(setPot).catch((e) => console.warn('getWordPot failed', e));
  }, []);

  async function confirmBuy() {
    if (!confirming || !store) return;
    setBusy(true);
    try {
      const wallet = await buyStoreItem(confirming.key);
      setWalletCache(wallet);
      setStore({ ...store, wallet, items: store.items.map((i) => (i.key === confirming.key ? { ...i, owned: true } : i)) });
      showToast(`${confirming.name} is yours`, { type: 'success' });
      setConfirming(null);
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      showToast(/not enough/i.test(msg) ? "You don't have enough gems for that." : /already own/i.test(msg) ? 'You already own this.' : "Couldn't complete that. Nothing was spent.", { type: 'error' });
      setConfirming(null);
      load();
    } finally {
      setBusy(false);
    }
  }

  const wallet = store?.wallet;
  const balance = wallet?.balance ?? 0;
  const next = wallet?.expiring[0];

  return (
    <AppShell title="Gem Store">
      <div className="page-skin py-5 w-full flex flex-col gap-7">
        <PageHero
          caption="Gem Store"
          title="Spend your"
          accent="gems"
          sub="Gems come from finishing in the weekly top 10. Spend them on status and exclusive rewards. They can't be traded or cashed out."
          bubble="Your wins turn into something real here."
          mood="excited"
        />

        {/* Wallet */}
        <section className="rounded-sheet bg-surface border border-line p-5 font-ui flex flex-col gap-4" aria-label="Your wallet">
          <div className="flex items-center gap-4">
            <span className="ps-icon grid h-14 w-14 place-items-center flex-shrink-0">
              <Gem size={26} />
            </span>
            <div className="min-w-0">
              <p className="ps-mono">Your wallet</p>
              <p className="font-display text-display font-bold text-ink-900 leading-tight tabular-nums">
                {failed ? '–' : wallet ? balance : <Skeleton className="h-9 w-16 inline-block align-middle" />}{' '}
                <span className="text-base font-semibold text-ink-500">gems</span>
              </p>
            </div>
          </div>

          {wallet && next && (
            <div className="rounded-control bg-gold-50 px-4 py-3 text-sm text-ink-900 leading-6">
              <p>
                <strong>{next.gems} gem{next.gems !== 1 ? 's' : ''}</strong> expire{next.gems === 1 ? 's' : ''} on {expiryDate(next.expires_at)}. Spending uses the gems that expire first.
              </p>
              {wallet.expiring.length > 1 && (
                <ul className="mt-1 text-xs text-ink-500 space-y-0.5">
                  {wallet.expiring.slice(1).map((l) => (
                    <li key={l.expires_at}>
                      {l.gems} more on {expiryDate(l.expires_at)}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {wallet && !next && (
            <p className="text-sm text-ink-500">
              No gems yet. Finish in the weekly top {GEM_ERA.topN} with at least 50 XP to earn some. Gems last {GEM_ERA.expiryWeeks} weeks.
            </p>
          )}

          {!storeOpen && (
            <p className="text-xs text-ink-500">
              The store opens {formatStoreOpenDate()}. Gems you earn before then are kept safe, and the {GEM_ERA.expiryWeeks}-week expiry starts when the store opens.
            </p>
          )}
        </section>

        {failed && (
          <div className="rounded-card bg-ember-50 px-4 py-4 font-ui text-sm text-ink-900 flex items-center justify-between gap-3">
            <span>Couldn't load the store.</span>
            <button onClick={load} className="ps-chip px-4 min-h-10 text-xs font-bold">Try again</button>
          </div>
        )}

        {!store && !failed && (
          <div className="grid gap-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-32 w-full rounded-card" />
            ))}
          </div>
        )}

        {store && (
          <ShieldShop
            balance={balance}
            onBought={(next) => {
              setWalletCache(next);
              setStore({ ...store, wallet: next });
            }}
          />
        )}

        {store &&
          TIERS.map((t) => {
            const items = store.items.filter((i) => i.tier === t.tier);
            if (items.length === 0) return null;
            const lo = Math.min(...items.map((i) => i.price));
            const hi = Math.max(...items.map((i) => i.price));
            return (
              <section key={t.tier} aria-label={t.title} className="font-ui">
                <div className="flex items-end justify-between gap-3 mb-3">
                  <div>
                    <p className="ps-mono">{t.caption}</p>
                    <h2 className="font-display text-heading font-bold text-ink-900 mt-0.5">{t.title}</h2>
                    <p className="text-xs text-ink-500 mt-0.5">{t.blurb}</p>
                  </div>
                  <span className="text-xs font-bold text-ink-500 tabular-nums whitespace-nowrap">{lo === hi ? lo : `${lo} to ${hi}`} gems</span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {items.map((i) => (
                    <ItemCard key={i.key} item={i} balance={balance} onBuy={setConfirming} />
                  ))}
                </div>
              </section>
            );
          })}

        {pot && wallet && (
          <PotShop
            held={loadProgress(userId).bag}
            state={{ ...pot, wallet }}
            onBought={(next) => { setPot(next); setStore((s) => (s ? { ...s, wallet: next.wallet } : s)); }}
            off={potOff}
            onToggle={togglePot}
          />
        )}

        {wallet && wallet.recent.length > 0 && (
          <section aria-label="Recent activity" className="font-ui">
            <p className="ps-mono">Wallet</p>
            <h2 className="font-display text-heading font-bold text-ink-900 mt-0.5 mb-3">Recent activity</h2>
            <div className="rounded-card bg-surface border border-line divide-y divide-line">
              {wallet.recent.map((r, i) => (
                <div key={i} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink-900 truncate">{r.note ?? (r.kind === 'expire' ? 'Expired' : r.kind === 'award' ? 'Weekly reward' : 'Adjustment')}</p>
                    <p className="text-[11px] text-ink-500">{new Date(r.created_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</p>
                  </div>
                  <span className={`text-sm font-bold tabular-nums ${r.amount > 0 ? 'text-moss-600' : 'text-ink-500'}`}>
                    {r.amount > 0 ? '+' : ''}
                    {r.amount}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        <p className="text-xs text-ink-500 font-ui leading-5">
          Gems can't be transferred, gifted, traded or cashed out. Nothing here changes your XP or leaderboard rank, and nothing here is a paid-plan feature.
        </p>
      </div>

      <GemConfirm open={!!confirming} name={confirming?.name ?? ''} price={confirming?.price ?? 0} balance={balance} busy={busy} onCancel={() => setConfirming(null)} onConfirm={confirmBuy} />
    </AppShell>
  );
}
