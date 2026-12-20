import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, Gem, Landmark } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { GemConfirm } from '../../components/GemConfirm';
import { PageHero } from '../../components/PageHero';
import { Skeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../components/ui/Toast';
import { setWalletCache } from '../../hooks/useWallet';
import { buyCouncilSeat, castCouncilVote, getCouncil, type Council, type CouncilPoll } from '../../services/gems';
import '../../components/page-skin.css';

const daysLeft = (iso: string) => Math.max(1, Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000));
const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'Africa/Lagos' });

function PollCard({ poll, hasSeat, onVote, busy }: { poll: CouncilPoll; hasSeat: boolean; onVote: (id: string, i: number) => void; busy: boolean }) {
  const total = (poll.counts ?? []).reduce((a, b) => a + b, 0);
  const canVote = poll.open && hasSeat && poll.my_vote === null;
  return (
    <section className="rounded-card bg-surface border border-line p-5 font-ui flex flex-col gap-3" aria-label={poll.question}>
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-display text-lg font-bold text-ink-900">{poll.question}</h2>
        <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${poll.open ? 'bg-moss-50 text-moss-600' : 'bg-ink-900/5 text-ink-500'}`}>
          {poll.open ? `Closes ${day(poll.closes_at)}` : `Closed ${day(poll.closes_at)}`}
        </span>
      </div>
      <div className="flex flex-col gap-2">
        {poll.options.map((o, i) => {
          const n = poll.counts?.[i] ?? 0;
          const pct = total > 0 ? Math.round((n / total) * 100) : 0;
          const mine = poll.my_vote === i;
          if (canVote) {
            return (
              <button key={i} disabled={busy} onClick={() => onVote(poll.id, i)} className="text-left rounded-control border border-line px-3.5 py-3 text-sm font-semibold text-ink-900 hover:border-ink-900/40 transition-colors disabled:opacity-60">
                {o}
              </button>
            );
          }
          return (
            <div key={i} className={`relative overflow-hidden rounded-control border px-3.5 py-3 text-sm ${mine ? 'border-ink-900' : 'border-line'}`}>
              {poll.counts && <span aria-hidden="true" className="absolute inset-y-0 left-0 bg-ink-900/5" style={{ width: `${pct}%` }} />}
              <span className="relative flex items-center justify-between gap-3">
                <span className="font-semibold text-ink-900 inline-flex items-center gap-1.5">{mine && <Check size={14} aria-hidden="true" />}{o}</span>
                {poll.counts && <span className="text-xs text-ink-500 tabular-nums">{n} vote{n !== 1 ? 's' : ''} · {pct}%</span>}
              </span>
            </div>
          );
        })}
      </div>
      {poll.open && !hasSeat && <p className="text-xs text-ink-500">You need a Council seat to vote.</p>}
      {poll.open && hasSeat && poll.my_vote !== null && <p className="text-xs text-ink-500">Thanks for voting. Results are final when the poll closes. {total} vote{total !== 1 ? 's' : ''} so far.</p>}
    </section>
  );
}

/** Curi Council seat (reward G8): 4 weeks of voting on small product choices, with the vote counts shown. */
export function CouncilPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [c, setC] = useState<Council | null>(null);
  const [failed, setFailed] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    getCouncil().then((d) => { setC(d); setWalletCache(d.wallet); }).catch((e) => { console.error('getCouncil failed', e); setFailed(true); });
  }, []);
  useEffect(() => { load(); }, [load]);

  const price = c?.price ?? 12;
  const balance = c?.wallet.balance ?? 0;
  const hasSeat = !!c?.seat_ends_at;
  const canRenew = !c?.seat_ends_at || new Date(c.seat_ends_at).getTime() <= Date.now() + 14 * 86400000;
  const short = price - balance;

  async function buy() {
    setBusy(true);
    try {
      const next = await buyCouncilSeat();
      setC(next);
      setWalletCache(next.wallet);
      showToast('You have a Council seat', { type: 'success', description: next.seat_ends_at ? `${daysLeft(next.seat_ends_at)} days` : undefined });
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      showToast(/not enough/i.test(msg) ? "You don't have enough gems for that." : /plenty of days/i.test(msg) ? 'You can renew in your last 2 weeks.' : "Couldn't buy that. Nothing was spent.", { type: 'error' });
      load();
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  async function vote(poll: string, option: number) {
    setBusy(true);
    try {
      const next = await castCouncilVote(poll, option);
      setC(next);
      showToast('Vote counted', { type: 'success' });
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      showToast(/already voted/i.test(msg) ? 'You already voted on that.' : /need a council seat/i.test(msg) ? 'Your seat has ended.' : /closed|not open/i.test(msg) ? 'That poll has closed.' : "Couldn't save your vote.", { type: 'error' });
      load();
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell title="Curi Council">
      <div className="page-skin py-5 w-full flex flex-col gap-6">
        <button onClick={() => navigate('/store')} className="flex items-center gap-1 text-ink-500 hover:text-ink-900 transition-colors text-sm font-ui self-start">
          <ArrowLeft size={16} /> Gem Store
        </button>

        <PageHero
          caption="Gem Store"
          title="Join the Curi"
          accent="Council"
          sub={`A seat lasts 4 weeks. Council members vote on small choices about Curi, like which story to make next or which game mode to try first. Every vote counts, and results are shown with the number of votes. ${price} gems.`}
          bubble="Help decide what Curi builds next."
          mood="excited"
        />

        {failed && (
          <div className="rounded-card bg-ember-50 px-4 py-4 font-ui text-sm text-ink-900 flex items-center justify-between gap-3">
            <span>Couldn't load this.</span>
            <button onClick={load} className="ps-chip px-4 min-h-10 text-xs font-bold">Try again</button>
          </div>
        )}
        {!c && !failed && <Skeleton className="h-40 w-full rounded-card" />}

        {c && (
          <section className="rounded-card bg-surface border border-line p-5 font-ui flex flex-col gap-4">
            <p className="text-sm text-ink-500 inline-flex items-center gap-1.5">
              <Gem size={14} aria-hidden="true" /> You have <strong className="text-ink-900 tabular-nums">{balance}</strong> gems · <strong className="text-ink-900 tabular-nums">{c.holders}</strong> Council member{c.holders !== 1 ? 's' : ''}
            </p>
            {hasSeat && c.seat_ends_at ? (
              <p className="text-sm text-ink-900 inline-flex items-center gap-2"><Landmark size={16} className="text-ember-600 shrink-0" aria-hidden="true" /> Your seat is active: <strong>{daysLeft(c.seat_ends_at)} days left</strong>.</p>
            ) : (
              <p className="text-sm text-ink-500">You don't have a seat right now.</p>
            )}
            {!canRenew ? (
              <p className="text-xs font-semibold text-ink-500">You can renew in your last 2 weeks.</p>
            ) : short > 0 ? (
              <p className="text-xs font-semibold text-ink-500">Need {short} more gem{short !== 1 ? 's' : ''}</p>
            ) : (
              <button onClick={() => setConfirming(true)} className="ps-chip is-on px-5 min-h-11 text-sm font-bold self-start">
                {hasSeat ? `Renew for ${price} gems` : `Take a seat for ${price} gems`}
              </button>
            )}
          </section>
        )}

        {c && c.polls.length === 0 && (
          <p className="text-sm text-ink-500 font-ui">{hasSeat ? 'No poll is open right now. New ones are posted from time to time.' : 'Closed polls and their results will show here. Take a seat to vote on open ones.'}</p>
        )}
        {c?.polls.map((p) => <PollCard key={p.id} poll={p} hasSeat={hasSeat} onVote={vote} busy={busy} />)}

        <p className="text-xs text-ink-500 font-ui leading-5">
          Votes are private: others see only the totals. You can vote once on each poll and can't change it. The Council advises, and Curi makes the final call. A seat is not refundable and never changes anyone's XP or rank.
        </p>
      </div>

      <GemConfirm open={confirming} name={hasSeat ? '4 more weeks on the Council' : 'a 4-week Council seat'} price={price} balance={balance} busy={busy} onCancel={() => setConfirming(false)} onConfirm={buy} />
    </AppShell>
  );
}
