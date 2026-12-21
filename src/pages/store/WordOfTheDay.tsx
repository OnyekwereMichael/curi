import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Check, Gem } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { GemConfirm } from '../../components/GemConfirm';
import { PageHero } from '../../components/PageHero';
import { Skeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../components/ui/Toast';
import { setWalletCache } from '../../hooks/useWallet';
import { bookWordOfTheDay, getWotdSlots, type WotdSlots, type WotdWeek } from '../../services/gems';
import '../../components/page-skin.css';

// Dates are plain YYYY-MM-DD strings; build them at noon UTC so no timezone can shift the day.
const asDate = (ymd: string) => new Date(`${ymd}T12:00:00Z`);
const dayLabel = (ymd: string) => asDate(ymd).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const longDay = (ymd: string) => asDate(ymd).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const weekLabel = (ymd: string) => {
  const end = new Date(asDate(ymd).getTime() + 6 * 86400000);
  const f = (d: Date) => d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' });
  return `${f(asDate(ymd))} to ${f(end)}`;
};

/** Word of the Day by @you (reward G6): book one day a week, pick a word from the shortlist, everyone sees "chosen by you". */
export function WordOfTheDayPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [slots, setSlots] = useState<WotdSlots | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState<string | null>(null); // week_start being booked
  const [day, setDay] = useState<string | null>(null);
  const [wordId, setWordId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    getWotdSlots()
      .then((s) => {
        setSlots(s);
        setWalletCache(s.wallet);
      })
      .catch((e) => {
        console.error('getWotdSlots failed', e);
        setFailed(true);
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const balance = slots?.wallet.balance ?? 0;
  const price = slots?.price ?? 10;
  const chosenWord = slots?.shortlist.find((w) => w.id === wordId);

  function startBooking(w: WotdWeek) {
    setOpen(open === w.week_start ? null : w.week_start);
    setDay(w.days[0] ?? null);
    setWordId(null);
  }

  async function confirmBook() {
    if (!day || !wordId) return;
    setBusy(true);
    try {
      const next = await bookWordOfTheDay(day, wordId);
      setSlots(next);
      setWalletCache(next.wallet);
      setOpen(null);
      showToast(`${chosenWord?.word ?? 'Your word'} will be the Word of the Day`, { type: 'success', description: longDay(day) });
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      showToast(
        /not enough/i.test(msg) ? "You don't have enough gems for that." : /already taken/i.test(msg) ? 'Someone just booked that week.' : "Couldn't book that. Nothing was spent.",
        { type: 'error' }
      );
      load();
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  return (
    <AppShell title="Word of the Day">
      <div className="page-skin py-5 w-full flex flex-col gap-6">
        <button onClick={() => navigate('/store')} className="flex items-center gap-1 text-ink-500 hover:text-ink-900 transition-colors text-sm font-ui self-start">
          <ArrowLeft size={16} /> Gem Store
        </button>

        <PageHero
          caption="Gem Store"
          title="Be the Word of the Day"
          accent="chooser"
          sub={`Pick one day and a word from our shortlist. That day, every learner sees it first, marked "chosen by" your name. One booking a week, ${price} gems.`}
          bubble="The page everyone opens, with your name on it."
          mood="excited"
        />

        {failed && (
          <div className="rounded-card bg-ember-50 px-4 py-4 font-ui text-sm text-ink-900 flex items-center justify-between gap-3">
            <span>Couldn't load the slots.</span>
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
                ) : short > 0 ? (
                  <span className="text-xs font-semibold text-ink-500">Need {short} more gem{short !== 1 ? 's' : ''}</span>
                ) : (
                  <button onClick={() => startBooking(w)} className="ps-chip is-on px-4 min-h-10 text-xs font-bold" aria-expanded={isOpen}>
                    {isOpen ? 'Close' : 'Book this week'}
                  </button>
                )}
              </div>

              {w.booked && (
                <p className="text-sm text-ink-900 leading-relaxed inline-flex items-center gap-2">
                  <CalendarDays size={15} className="text-ember-600 shrink-0" aria-hidden="true" />
                  <span>
                    <strong>{w.booked.word}</strong> on {longDay(w.booked.day)}, chosen by {w.booked.mine ? 'you' : w.booked.by}.
                  </span>
                </p>
              )}

              {isOpen && !w.booked && (
                <div className="flex flex-col gap-4 border-t border-line pt-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-ink-500 mb-2">1. Pick the day</p>
                    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Day">
                      {w.days.map((d) => (
                        <button key={d} role="radio" aria-checked={day === d} onClick={() => setDay(d)} className={`ps-chip px-3 min-h-10 text-xs font-bold ${day === d ? 'is-on' : ''}`}>
                          {dayLabel(d)}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-ink-500 mb-2">2. Pick the word</p>
                    <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Word">
                      {slots.shortlist.map((s) => (
                        <button
                          key={s.id}
                          role="radio"
                          aria-checked={wordId === s.id}
                          onClick={() => setWordId(s.id)}
                          className={`text-left rounded-control border px-3 py-2.5 transition-colors ${wordId === s.id ? 'border-ink-900 bg-ink-900/5' : 'border-line hover:border-ink-900/40'}`}
                        >
                          <span className="block text-sm font-bold text-ink-900">{s.word}</span>
                          <span className="block text-xs text-ink-500 leading-snug line-clamp-2">{s.definition}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <button disabled={!day || !wordId} onClick={() => setConfirming(true)} className="ps-chip is-on px-5 min-h-11 text-sm font-bold self-start disabled:opacity-50">
                    Book for {price} gems
                  </button>
                </div>
              )}
            </section>
          );
        })}

        {slots && slots.weeks.length === 0 && <p className="text-sm text-ink-500 font-ui">No weeks are open right now. Check back soon.</p>}

        <p className="text-xs text-ink-500 font-ui leading-5">
          Bookings start tomorrow at the earliest and can't be cancelled or refunded. Your first name and last initial are shown to everyone. Words come from a shortlist we choose, and a booking never changes anyone's XP or rank.
        </p>
      </div>

      <GemConfirm
        open={confirming}
        name={day && chosenWord ? `${chosenWord.word} as the Word of the Day on ${longDay(day)}` : 'this slot'}
        price={price}
        balance={balance}
        busy={busy}
        onCancel={() => setConfirming(false)}
        onConfirm={confirmBook}
      />
    </AppShell>
  );
}
