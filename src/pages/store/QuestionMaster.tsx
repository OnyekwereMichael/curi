import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, Clock, Gem, X } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { GemConfirm } from '../../components/GemConfirm';
import { PageHero } from '../../components/PageHero';
import { Skeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../components/ui/Toast';
import { setWalletCache } from '../../hooks/useWallet';
import { getQuestionMaster, submitQuestion, type QuestionMaster } from '../../services/gems';
import { FOF_CATEGORIES, type FofCategory } from '../../services/factOrFiction';
import '../../components/page-skin.css';

const field = 'w-full rounded-control border border-line bg-paper px-3 py-2.5 text-sm text-ink-900 font-ui focus:outline-none focus:ring-2 focus:ring-ember-500';

/** Question Master (reward G7): write one Fact or Fiction question a week. We review it; if it passes it joins the game with your name on it. */
export function QuestionMasterPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [data, setData] = useState<QuestionMaster | null>(null);
  const [failed, setFailed] = useState(false);
  const [statement, setStatement] = useState('');
  const [answer, setAnswer] = useState<boolean | null>(null);
  const [why, setWhy] = useState('');
  const [cat, setCat] = useState<FofCategory | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    getQuestionMaster()
      .then((d) => { setData(d); setWalletCache(d.wallet); })
      .catch((e) => { console.error('getQuestionMaster failed', e); setFailed(true); });
  }, []);
  useEffect(() => { load(); }, [load]);

  const price = data?.price ?? 8;
  const balance = data?.wallet.balance ?? 0;
  const st = statement.trim();
  const wy = why.trim();
  const ready = st.length >= 20 && st.length <= 220 && wy.length >= 20 && wy.length <= 320 && answer !== null && !!cat;
  const short = price - balance;

  async function confirmSubmit() {
    if (!ready || answer === null || !cat) return;
    setBusy(true);
    try {
      const next = await submitQuestion(st, answer, wy, cat);
      setData(next);
      setWalletCache(next.wallet);
      setStatement(''); setWhy(''); setAnswer(null); setCat(null);
      showToast('Question sent for review', { type: 'success', description: 'We will check it. If it is not accepted, your gems come back.' });
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      showToast(
        /not enough/i.test(msg) ? "You don't have enough gems for that."
          : /already used/i.test(msg) ? "You've already used this week's question."
          : /already exists/i.test(msg) ? 'That question is already in the game.'
          : /characters/i.test(msg) ? msg
          : "Couldn't send that. Nothing was spent.",
        { type: 'error' }
      );
      load();
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  return (
    <AppShell title="Question Master">
      <div className="page-skin py-5 w-full flex flex-col gap-6">
        <button onClick={() => navigate('/store')} className="flex items-center gap-1 text-ink-500 hover:text-ink-900 transition-colors text-sm font-ui self-start">
          <ArrowLeft size={16} /> Gem Store
        </button>

        <PageHero
          caption="Gem Store"
          title="Write a question"
          accent="for everyone"
          sub={`Write one Fact or Fiction statement. Our team checks it. If it passes, it joins the game with "Question by" your name. One a week, ${price} gems, and your gems come back if it is not accepted.`}
          bubble="Stump a whole room with your own question."
          mood="excited"
        />

        {failed && (
          <div className="rounded-card bg-ember-50 px-4 py-4 font-ui text-sm text-ink-900 flex items-center justify-between gap-3">
            <span>Couldn't load this.</span>
            <button onClick={load} className="ps-chip px-4 min-h-10 text-xs font-bold">Try again</button>
          </div>
        )}
        {!data && !failed && <Skeleton className="h-56 w-full rounded-card" />}

        {data && (
          <section className="rounded-card bg-surface border border-line p-5 font-ui flex flex-col gap-4">
            <p className="text-sm text-ink-500 inline-flex items-center gap-1.5">
              <Gem size={14} aria-hidden="true" /> You have <strong className="text-ink-900 tabular-nums">{balance}</strong> gems
            </p>

            {data.used_this_week ? (
              <p className="text-sm text-ink-900">You've used this week's question. You can send another from Monday.</p>
            ) : (
              <>
                <label className="flex flex-col gap-1.5 text-xs font-bold uppercase tracking-wide text-ink-500">
                  The statement (true or false)
                  <textarea className={field} rows={3} maxLength={220} value={statement} onChange={(e) => setStatement(e.target.value)} placeholder="Write a clear statement that is either true or false." />
                  <span className="text-[11px] font-normal normal-case tabular-nums">{st.length}/220 (at least 20)</span>
                </label>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-ink-500 mb-2">Is it true or false?</p>
                  <div className="flex gap-2" role="radiogroup" aria-label="Answer">
                    {[true, false].map((v) => (
                      <button key={String(v)} role="radio" aria-checked={answer === v} onClick={() => setAnswer(v)} className={`ps-chip px-5 min-h-10 text-sm font-bold ${answer === v ? 'is-on' : ''}`}>{v ? 'True' : 'False'}</button>
                    ))}
                  </div>
                </div>
                <label className="flex flex-col gap-1.5 text-xs font-bold uppercase tracking-wide text-ink-500">
                  Why (shown after the answer is revealed)
                  <textarea className={field} rows={3} maxLength={320} value={why} onChange={(e) => setWhy(e.target.value)} placeholder="Explain the answer in a sentence or two, with a fact someone can check." />
                  <span className="text-[11px] font-normal normal-case tabular-nums">{wy.length}/320 (at least 20)</span>
                </label>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-ink-500 mb-2">Category</p>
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
                  <button disabled={!ready} onClick={() => setConfirming(true)} className="ps-chip is-on px-5 min-h-11 text-sm font-bold self-start disabled:opacity-50">Send for {price} gems</button>
                )}
              </>
            )}
          </section>
        )}

        {data && data.mine.length > 0 && (
          <section className="font-ui flex flex-col gap-3" aria-label="Your questions">
            <h2 className="font-display text-lg font-bold text-ink-900">Your questions</h2>
            {data.mine.map((m) => (
              <div key={m.id} className="rounded-card bg-surface border border-line p-4 flex flex-col gap-2">
                <p className="text-sm text-ink-900">“{m.statement}”</p>
                <p className="text-xs text-ink-500">{m.answer ? 'True' : 'False'} · {FOF_CATEGORIES[m.category as FofCategory]?.label ?? m.category}</p>
                {m.status === 'pending' && <span className="inline-flex items-center gap-1 text-xs font-bold text-gold-700"><Clock size={13} aria-hidden="true" /> Waiting for review</span>}
                {m.status === 'approved' && <span className="inline-flex items-center gap-1 text-xs font-bold text-moss-600"><Check size={13} aria-hidden="true" /> Live in Fact or Fiction</span>}
                {m.status === 'rejected' && (
                  <span className="text-xs text-ink-900">
                    <span className="inline-flex items-center gap-1 font-bold text-ember-600"><X size={13} aria-hidden="true" /> Not accepted</span>
                    {m.reject_reason && <> · {m.reject_reason}</>}
                    {m.refunded && <> · Your gems were returned.</>}
                  </span>
                )}
              </div>
            ))}
          </section>
        )}

        <p className="text-xs text-ink-500 font-ui leading-5">
          Questions should be accurate, clear and kind. We may edit the wording, fix the answer, or pick a better category before it goes live. Your first name and last initial are shown on it. A question never changes anyone's XP or rank.
        </p>
      </div>

      <GemConfirm open={confirming} name="your Fact or Fiction question" price={price} balance={balance} busy={busy} onCancel={() => setConfirming(false)} onConfirm={confirmSubmit} />
    </AppShell>
  );
}
