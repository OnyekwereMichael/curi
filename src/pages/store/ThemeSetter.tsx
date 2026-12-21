import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, Gem } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { GemConfirm } from '../../components/GemConfirm';
import { PageHero } from '../../components/PageHero';
import { Skeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../components/ui/Toast';
import { setWalletCache } from '../../hooks/useWallet';
import { bookTheme, getThemeSlots, type ThemeSlots, type ThemeWeek } from '../../services/gems';
import { FOF_CATEGORIES, type FofCategory } from '../../services/factOrFiction';
import '../../components/page-skin.css';

const asDate = (ymd: string) => new Date(`${ymd}T12:00:00Z`);
const weekLabel = (ymd: string) => {
  const end = new Date(asDate(ymd).getTime() + 6 * 86400000);
  const f = (d: Date) => d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' });
  return `${f(asDate(ymd))} to ${f(end)}`;
};
const catName = (c: string) => FOF_CATEGORIES[c as FofCategory] ?? { label: c, icon: '' };

/** Theme Setter (reward G5): pick the Fact or Fiction category for a future week; everyone sees "chosen by you". */
export function ThemeSetterPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [slots, setSlots] = useState<ThemeSlots | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [cat, setCat] = useState<FofCategory | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    getThemeSlots()
      .then((s) => {
        setSlots(s);
        setWalletCache(s.wallet);
      })
      .catch((e) => {
        console.error('getThemeSlots failed', e);
        setFailed(true);
      });
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const balance = slots?.wallet.balance ?? 0;
  const price = slots?.price ?? 10;
  const hasUpcoming = !!slots?.weeks.some((w) => w.booked?.mine);

  function startBooking(w: ThemeWeek) {
    setOpen(open === w.week_start ? null : w.week_start);
    setCat(null);
  }

  async function confirmBook() {
    if (!open || !cat) return;
    setBusy(true);
    try {
      const next = await bookTheme(open, cat);
      setSlots(next);
      setWalletCache(next.wallet);
      setOpen(null);
      showToast(`${FOF_CATEGORIES[cat].label} is your theme`, { type: 'success', description: `Week of ${weekLabel(open)}` });
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      showToast(
        /not enough/i.test(msg) ? "You don't have enough gems for that."
          : /already taken/i.test(msg) ? 'Someone just booked that week.'
          : /already have an upcoming/i.test(msg) ? 'You already have a theme booked. One at a time.'
          : "Couldn't book that. Nothing was spent.",
        { type: 'error' }
      );
      load();
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  return (
    <AppShell title="Theme Setter">
      <div className="page-skin py-5 w-full flex flex-col gap-6">
        <button onClick={() => navigate('/store')} className="flex items-center gap-1 text-ink-500 hover:text-ink-900 transition-colors text-sm font-ui self-start">
          <ArrowLeft size={16} /> Gem Store
        </button>

        <PageHero
          caption="Gem Store"
          title="Set the theme"
          accent="of the week"
          sub={`Choose the Fact or Fiction category for a week. Everyone playing that week sees "Theme of the week, chosen by" your name. One booking a week, ${price} gems.`}
          bubble="Football week? Naija week? You decide."
          mood="excited"
        />

        {failed && (
          <div className="rounded-card bg-ember-50 px-4 py-4 font-ui text-sm text-ink-900 flex items-center justify-between gap-3">
            <span>Couldn't load the weeks.</span>
            <button onClick={load} className="ps-chip px-4 min-h-10 text-xs font-bold">Try again</button>
          </div>
        )}

        {!slots && !failed && <Skeleton className="h-40 w-full rounded-card" />}

        {slots && (
          <p className="text-sm text-ink-500 font-ui inline-flex items-center gap-1.5">
            <Gem size={14} aria-hidden="true" /> You have <strong className="text-ink-900 tabular-nums">{balance}</strong> gems
          </p>
        )}

        {slots?.weeks.map((w) => {
          const isOpen = open === w.week_start;
          const short = price - balance;
          return (
            <section key={w.week_start} className="rounded-card bg-surface border border-line p-5 font-ui flex flex-col gap-4" aria-label={`Week of ${weekLabel(w.week_start)}`}>
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="ps-mono">Week</p>
                  <h2 className="font-display text-lg font-bold text-ink-900">{weekLabel(w.week_start)}</h2>
                </div>
                {w.booked ? (
                  <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold ${w.booked.mine ? 'bg-moss-50 text-moss-600' : 'bg-ink-900/5 text-ink-500'}`}>
                    {w.booked.mine && <Check size={13} aria-hidden="true" />} {w.booked.mine ? 'Yours' : 'Taken'}
                  </span>
                ) : hasUpcoming ? (
                  <span className="text-xs font-semibold text-ink-500">One booking at a time</span>
                ) : short > 0 ? (
                  <span className="text-xs font-semibold text-ink-500">Need {short} more gem{short !== 1 ? 's' : ''}</span>
                ) : (
                  <button onClick={() => startBooking(w)} className="ps-chip is-on px-4 min-h-10 text-xs font-bold" aria-expanded={isOpen}>
                    {isOpen ? 'Close' : 'Book this week'}
                  </button>
                )}
              </div>

              {w.booked && (
                <p className="text-sm text-ink-900 leading-relaxed">
                  <span aria-hidden="true">{catName(w.booked.category).icon} </span>
                  <strong>{catName(w.booked.category).label}</strong>, chosen by {w.booked.mine ? 'you' : w.booked.by}.
                </p>
              )}

              {isOpen && !w.booked && (
                <div className="flex flex-col gap-4 border-t border-line pt-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-ink-500">Pick the category</p>
                  <div className="grid gap-2 grid-cols-2 sm:grid-cols-3" role="radiogroup" aria-label="Category">
                    {(Object.keys(FOF_CATEGORIES) as FofCategory[]).map((k) => (
                      <button
                        key={k}
                        role="radio"
                        aria-checked={cat === k}
                        onClick={() => setCat(k)}
                        className={`text-left rounded-control border px-3 py-2.5 text-sm font-bold text-ink-900 transition-colors ${cat === k ? 'border-ink-900 bg-ink-900/5' : 'border-line hover:border-ink-900/40'}`}
                      >
                        <span aria-hidden="true">{FOF_CATEGORIES[k].icon} </span>{FOF_CATEGORIES[k].label}
                      </button>
                    ))}
                  </div>
                  <button disabled={!cat} onClick={() => setConfirming(true)} className="ps-chip is-on px-5 min-h-11 text-sm font-bold self-start disabled:opacity-50">
                    Book for {price} gems
                  </button>
                </div>
              )}
            </section>
          );
        })}

        <p className="text-xs text-ink-500 font-ui leading-5">
          You can book next week or any of the three after it, one at a time. Weeks run Monday to Sunday, Lagos time. During your week, a Fact or Fiction room where nobody has picked a category plays your theme, and players can switch to it in one tap. Your first name and last initial are shown. A booking never changes anyone's XP or rank, and it can't be cancelled or refunded by you.
        </p>
      </div>

      <GemConfirm
        open={confirming}
        name={open && cat ? `${FOF_CATEGORIES[cat].label} as the theme for ${weekLabel(open)}` : 'this slot'}
        price={price}
        balance={balance}
        busy={busy}
        onCancel={() => setConfirming(false)}
        onConfirm={confirmBook}
      />
    </AppShell>
  );
}
