import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Gem, Plus, RefreshCw, Search, ShieldCheck, Trash2 } from 'lucide-react';
import { isAdmin } from '../../services/prizes';
import { lagosWeekStart } from '../../services/adminReview';
import {
  adjustGems, cancelWotd, createVaultSet, deleteVaultSet, findUsers, getAdminStore, getAdminVault, getAdminWallet, getAdminWotd,
  approveAllDeepDives, cancelTheme, createPoll, getAdminCouncil, setPoll, getAdminDeepDives, getAdminQuestions, getAdminTheme, reviewQuestion, saveDeepDive, setDeepDiveApproved, searchWords, setShortlist, setVaultStatus, updateCosmetic, updateStoreItem,
  type AdminCouncil, type AdminDeepDive, type AdminQuestion, type AdminStore, type AdminThemeBooking, type AdminVaultSet, type AdminWallet, type AdminWotd, type CardDraft, type FoundUser,
} from '../../services/adminGems';

type Tab = 'wallets' | 'store' | 'wotd' | 'theme' | 'deepdive' | 'questions' | 'council' | 'vault';
const TABS: { key: Tab; label: string }[] = [
  { key: 'wallets', label: 'Wallets' },
  { key: 'store', label: 'Store' },
  { key: 'wotd', label: 'Word of the Day' },
  { key: 'theme', label: 'Theme Setter' },
  { key: 'deepdive', label: 'Deep Dive' },
  { key: 'questions', label: 'Questions' },
  { key: 'council', label: 'Council' },
  { key: 'vault', label: 'Vault' },
];

const input = 'w-full px-3 py-2 text-sm rounded-lg border border-ink/15 bg-paper text-ink';
const btn = 'px-4 py-2 text-sm rounded-lg bg-moss text-paper font-semibold disabled:opacity-60';
const btn2 = 'px-3.5 py-2 text-sm rounded-lg border border-ink/15 text-ink hover:bg-ink/5 disabled:opacity-60';
const card = 'rounded-xl border border-ink/10 bg-paper p-4 sm:p-5';
const date = (iso: string, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) => new Date(iso).toLocaleDateString(undefined, { ...o, timeZone: 'Africa/Lagos' });
const errText = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong');

function Notice({ msg, onClose }: { msg: { ok: boolean; text: string } | null; onClose: () => void }) {
  if (!msg) return null;
  return (
    <div role="alert" className={`rounded-lg border px-4 py-3 text-sm flex items-start justify-between gap-3 ${msg.ok ? 'border-moss/30 bg-moss-50 text-moss-600' : 'border-ember-500/30 bg-ember-50 text-ember-600'}`}>
      <span>{msg.text}</span>
      <button onClick={onClose} className="font-semibold">Dismiss</button>
    </div>
  );
}

/* ----------------------------- Wallets ----------------------------- */
function WalletsTab({ say }: { say: (ok: boolean, t: string) => void }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<FoundUser[] | null>(null);
  const [w, setW] = useState<AdminWallet | null>(null);
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  async function search() {
    setBusy(true);
    try {
      setResults(await findUsers(q));
    } catch (e) {
      say(false, errText(e));
    } finally {
      setBusy(false);
    }
  }
  async function open(id: string) {
    try {
      setW(await getAdminWallet(id));
      setResults(null);
    } catch (e) {
      say(false, errText(e));
    }
  }
  async function adjust() {
    const n = Number(amount);
    if (!w || !Number.isInteger(n) || n === 0) return say(false, 'Enter a whole number of gems, negative to remove.');
    if (reason.trim().length < 3) return say(false, 'Write a short reason. It is saved in the audit log.');
    if (!window.confirm(`${n > 0 ? 'Add' : 'Remove'} ${Math.abs(n)} gems ${n > 0 ? 'to' : 'from'} ${w.name ?? w.email}?\n\nReason: ${reason.trim()}\n\nThis is logged.`)) return;
    setBusy(true);
    try {
      setW(await adjustGems(w.id, n, reason));
      setAmount('');
      setReason('');
      say(true, `${n > 0 ? 'Added' : 'Removed'} ${Math.abs(n)} gems.`);
    } catch (e) {
      say(false, errText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <form className={`${card} flex gap-2`} onSubmit={(e) => { e.preventDefault(); void search(); }}>
        <input className={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a learner by email or name (3+ letters)" aria-label="Find a learner" />
        <button className={btn} disabled={busy || q.trim().length < 3} type="submit"><Search size={16} className="inline -mt-0.5 mr-1" />Find</button>
      </form>

      {results && (
        <div className={`${card} flex flex-col gap-1`}>
          {results.length === 0 && <p className="text-sm text-faded-ink">Nobody matches.</p>}
          {results.map((u) => (
            <button key={u.id} onClick={() => open(u.id)} className="text-left px-3 py-2 rounded-lg hover:bg-ink/5 text-sm">
              <span className="font-semibold text-ink">{u.name ?? 'No name'}</span> <span className="text-faded-ink">{u.email}</span>
            </button>
          ))}
        </div>
      )}

      {w && (
        <div className={`${card} flex flex-col gap-4`}>
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <p className="font-display text-xl font-bold text-ink">{w.name ?? 'No name'}</p>
              <p className="text-sm text-faded-ink">{w.email}</p>
            </div>
            <p className="font-display text-3xl font-bold text-ink flex items-center gap-2"><Gem size={22} className="text-gold-700" />{w.balance}</p>
          </div>

          {w.expiring.length > 0 && (
            <ul className="text-sm text-faded-ink space-y-0.5">
              {w.expiring.map((l) => <li key={l.expires_at}>{l.gems} gems expire on {date(l.expires_at)}</li>)}
            </ul>
          )}

          <div className="grid gap-2 sm:grid-cols-[120px_1fr_auto] items-end border-t border-ink/10 pt-4">
            <label className="text-xs font-semibold text-faded-ink">Amount (negative removes)
              <input className={`${input} mt-1`} value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="numeric" placeholder="e.g. 5 or -3" />
            </label>
            <label className="text-xs font-semibold text-faded-ink">Reason (saved in the audit log)
              <input className={`${input} mt-1`} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Goodwill for a failed payment" />
            </label>
            <button className={btn} disabled={busy} onClick={adjust}>Apply</button>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-faded-ink mb-2">Last 50 entries</p>
            <div className="rounded-lg border border-ink/10 divide-y divide-ink/10 max-h-80 overflow-y-auto">
              {w.recent.length === 0 && <p className="p-3 text-sm text-faded-ink">No gems yet.</p>}
              {w.recent.map((r, i) => (
                <div key={i} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                  <div className="min-w-0">
                    <p className="text-ink truncate">{r.note ?? r.kind}{r.by_admin && <span className="ml-2 text-[10px] font-bold uppercase text-gold-700">admin</span>}</p>
                    <p className="text-[11px] text-faded-ink">{r.kind} · {date(r.created_at, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</p>
                  </div>
                  <span className={`font-bold tabular-nums ${r.amount > 0 ? 'text-moss' : 'text-faded-ink'}`}>{r.amount > 0 ? '+' : ''}{r.amount}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------ Store ------------------------------ */
function PriceRow({ name, sub, price, status, sold, locked, onSave }: { name: string; sub: string; price: number; status: 'live' | 'soon'; sold: number; locked?: boolean; onSave: (price: number, status: string) => Promise<void> }) {
  const [p, setP] = useState(String(price));
  const [s, setS] = useState<string>(status);
  const [busy, setBusy] = useState(false);
  useEffect(() => { setP(String(price)); setS(status); }, [price, status]);
  const dirty = Number(p) !== price || s !== status;
  return (
    <div className="grid gap-2 sm:grid-cols-[1fr_90px_130px_auto] items-center px-3 py-2.5">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-ink truncate">{name}</p>
        <p className="text-[11px] text-faded-ink">{sub} · {sold} bought</p>
      </div>
      <input className={input} value={p} onChange={(e) => setP(e.target.value)} inputMode="numeric" aria-label={`${name} price`} />
      <select className={input} value={s} onChange={(e) => setS(e.target.value)} aria-label={`${name} status`} disabled={locked}>
        <option value="live">On sale</option>
        <option value="soon">{locked ? 'Coming soon' : 'Paused / soon'}</option>
      </select>
      <button className={btn2} disabled={!dirty || busy} onClick={async () => { setBusy(true); try { await onSave(Number(p), s); } finally { setBusy(false); } }}>Save</button>
    </div>
  );
}

function StoreTab({ say }: { say: (ok: boolean, t: string) => void }) {
  const [data, setData] = useState<AdminStore | null>(null);
  const load = useCallback(() => { getAdminStore().then(setData).catch((e) => say(false, errText(e))); }, [say]);
  useEffect(load, [load]);
  const BUILT = ['profile-frames-titles', 'share-card-themes', 'vault-card', 'word-of-the-day', 'theme-setter', 'deep-dive-pass', 'question-master', 'council-seat', 'champion-room'];
  if (!data) return <p className="text-sm text-faded-ink">Loading…</p>;
  const save = (fn: typeof updateStoreItem) => async (key: string, price: number, status: string) => {
    try { setData(await fn(key, price, status)); say(true, 'Saved.'); } catch (e) { say(false, errText(e)); }
  };
  return (
    <div className="flex flex-col gap-4">
      <div className={`${card} !p-0`}>
        <p className="px-4 pt-4 pb-2 text-xs font-semibold uppercase tracking-wide text-faded-ink">Rewards</p>
        <div className="divide-y divide-ink/10">
          {data.items.map((i) => (
            <PriceRow key={i.key} name={`${i.code} ${i.name}`} sub={`Tier ${i.tier}${i.private ? ' · private test' : ''}`} price={i.price} status={i.status} sold={i.sold}
              locked={!BUILT.includes(i.key) && i.status === 'soon'} onSave={(p, s) => save(updateStoreItem)(i.key, p, s)} />
          ))}
        </div>
      </div>
      <div className={`${card} !p-0`}>
        <p className="px-4 pt-4 pb-2 text-xs font-semibold uppercase tracking-wide text-faded-ink">Frames and titles</p>
        <div className="divide-y divide-ink/10">
          {data.cosmetics.map((c) => (
            <PriceRow key={c.key} name={c.name} sub={c.kind} price={c.price} status={c.status} sold={c.sold} onSave={(p, s) => save(updateCosmetic)(c.key, p, s)} />
          ))}
        </div>
      </div>
      <p className="text-xs text-faded-ink">Price changes apply to future buys only. Rewards that are not built yet cannot be switched on. Every change is logged.</p>
    </div>
  );
}

/* --------------------------- Word of the Day --------------------------- */
function WotdTab({ say }: { say: (ok: boolean, t: string) => void }) {
  const [data, setData] = useState<AdminWotd | null>(null);
  const [q, setQ] = useState('');
  const [found, setFound] = useState<{ id: string; word: string }[]>([]);
  const load = useCallback(() => { getAdminWotd().then(setData).catch((e) => say(false, errText(e))); }, [say]);
  useEffect(load, [load]);

  useEffect(() => {
    if (q.trim().length < 2) { setFound([]); return; }
    const t = setTimeout(() => { searchWords(q).then(setFound).catch(() => setFound([])); }, 250);
    return () => clearTimeout(t);
  }, [q]);

  if (!data) return <p className="text-sm text-faded-ink">Loading…</p>;
  const inList = new Set(data.shortlist.map((s) => s.id));
  const act = async (p: Promise<AdminWotd>, okText: string) => { try { setData(await p); say(true, okText); } catch (e) { say(false, errText(e)); } };

  return (
    <div className="flex flex-col gap-4">
      <div className={card}>
        <p className="text-xs font-semibold uppercase tracking-wide text-faded-ink mb-2">Bookings</p>
        {data.bookings.length === 0 && <p className="text-sm text-faded-ink">Nobody has booked a day yet.</p>}
        <div className="divide-y divide-ink/10">
          {data.bookings.map((b) => (
            <div key={b.id} className="flex items-center justify-between gap-3 py-2.5 flex-wrap">
              <div className="min-w-0 text-sm">
                <p className="font-semibold text-ink">{b.word} <span className="font-normal text-faded-ink">on {new Date(`${b.day}T12:00:00Z`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })}</span></p>
                <p className="text-[11px] text-faded-ink">{b.by} · {b.email}</p>
              </div>
              {b.upcoming ? (
                <div className="flex gap-2">
                  <button className={btn2} onClick={() => window.confirm(`Cancel and refund ${b.by}'s booking of "${b.word}"?`) && act(cancelWotd(b.id, true), 'Cancelled and refunded.')}>Cancel + refund</button>
                  <button className={btn2} onClick={() => window.confirm(`Cancel ${b.by}'s booking WITHOUT a refund?`) && act(cancelWotd(b.id, false), 'Cancelled, no refund.')}>Cancel only</button>
                </div>
              ) : <span className="text-xs text-faded-ink">Done</span>}
            </div>
          ))}
        </div>
      </div>

      <div className={card}>
        <p className="text-xs font-semibold uppercase tracking-wide text-faded-ink mb-2">Shortlist ({data.shortlist.length})</p>
        <div className="flex flex-wrap gap-2 mb-4">
          {data.shortlist.map((s) => (
            <span key={s.id} className="inline-flex items-center gap-1.5 rounded-full bg-ink/5 pl-3 pr-1.5 py-1 text-sm text-ink">
              {s.word}
              <button aria-label={`Remove ${s.word}`} onClick={() => act(setShortlist(s.id, false), `${s.word} removed.`)} className="grid h-5 w-5 place-items-center rounded-full hover:bg-ink/10"><Trash2 size={12} /></button>
            </span>
          ))}
        </div>
        <input className={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the word list to add a word" aria-label="Search words" />
        {found.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {found.map((f) => (
              <button key={f.id} disabled={inList.has(f.id)} onClick={() => act(setShortlist(f.id, true), `${f.word} added.`)} className={`${btn2} !py-1.5`}>
                <Plus size={13} className="inline -mt-0.5 mr-1" />{f.word}{inList.has(f.id) ? ' (on list)' : ''}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------------------- Theme Setter ---------------------------- */
function ThemeTab({ say }: { say: (ok: boolean, t: string) => void }) {
  const [rows, setRows] = useState<AdminThemeBooking[] | null>(null);
  const load = useCallback(() => { getAdminTheme().then(setRows).catch((e) => say(false, errText(e))); }, [say]);
  useEffect(load, [load]);
  if (!rows) return <p className="text-sm text-faded-ink">Loading…</p>;
  const act = async (p: Promise<AdminThemeBooking[]>, okText: string) => { try { setRows(await p); say(true, okText); } catch (e) { say(false, errText(e)); } };
  return (
    <div className={card}>
      <p className="text-xs font-semibold uppercase tracking-wide text-faded-ink mb-2">Bookings</p>
      {rows.length === 0 && <p className="text-sm text-faded-ink">Nobody has booked a theme yet.</p>}
      <div className="divide-y divide-ink/10">
        {rows.map((b) => (
          <div key={b.id} className="flex items-center justify-between gap-3 py-2.5 flex-wrap">
            <div className="min-w-0 text-sm">
              <p className="font-semibold text-ink">{b.category.toUpperCase()} <span className="font-normal text-faded-ink">week of {new Date(`${b.week}T12:00:00Z`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })}</span></p>
              <p className="text-[11px] text-faded-ink">{b.by} · {b.email}</p>
            </div>
            {b.upcoming ? (
              <div className="flex gap-2">
                <button className={btn2} onClick={() => window.confirm(`Cancel and refund ${b.by}'s theme booking?`) && act(cancelTheme(b.id, true), 'Cancelled and refunded.')}>Cancel + refund</button>
                <button className={btn2} onClick={() => window.confirm(`Cancel ${b.by}'s theme booking WITHOUT a refund?`) && act(cancelTheme(b.id, false), 'Cancelled, no refund.')}>Cancel only</button>
              </div>
            ) : <span className="text-xs text-faded-ink">Started</span>}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ----------------------------- Deep Dive ----------------------------- */
function DeepDiveRow({ d, act }: { d: AdminDeepDive; act: (p: Promise<AdminDeepDive[]>, ok: string) => void }) {
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState({ origin: d.origin, mistake: d.mistake, trick: d.trick, e1: d.examples[0] ?? '', e2: d.examples[1] ?? '' });
  useEffect(() => { setF({ origin: d.origin, mistake: d.mistake, trick: d.trick, e1: d.examples[0] ?? '', e2: d.examples[1] ?? '' }); }, [d]);
  const ta = 'w-full px-3 py-2 text-sm rounded-lg border border-ink/15 bg-paper text-ink';
  return (
    <div className="py-3">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <button className="text-left" onClick={() => setOpen((v) => !v)}>
          <span className="font-semibold text-ink">{d.word}</span> <span className="text-xs text-faded-ink">{open ? 'hide' : 'read'}</span>
        </button>
        <div className="flex items-center gap-2">
          <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${d.approved ? 'bg-moss-50 text-moss-600' : 'bg-gold-50 text-gold-700'}`}>{d.approved ? 'Approved' : 'Draft'}</span>
          <button className={btn2} onClick={() => act(setDeepDiveApproved(d.word_id, !d.approved), d.approved ? 'Back to draft.' : 'Approved.')}>{d.approved ? 'Unapprove' : 'Approve'}</button>
        </div>
      </div>
      {open && !edit && (
        <div className="mt-3 text-sm text-ink space-y-2">
          <p className="text-xs text-faded-ink">Meaning: {d.definition}</p>
          <p><b>Origin:</b> {d.origin}</p>
          <p><b>Common mistake:</b> {d.mistake}</p>
          <p><b>Trick:</b> {d.trick}</p>
          <p><b>Examples:</b> “{d.examples[0]}” / “{d.examples[1]}”</p>
          <button className={btn2} onClick={() => setEdit(true)}>Edit (returns it to draft)</button>
        </div>
      )}
      {open && edit && (
        <div className="mt-3 flex flex-col gap-2">
          <textarea className={ta} rows={2} value={f.origin} onChange={(e) => setF({ ...f, origin: e.target.value })} aria-label="Origin" />
          <textarea className={ta} rows={2} value={f.mistake} onChange={(e) => setF({ ...f, mistake: e.target.value })} aria-label="Common mistake" />
          <input className={ta} value={f.trick} onChange={(e) => setF({ ...f, trick: e.target.value })} aria-label="Trick" />
          <input className={ta} value={f.e1} onChange={(e) => setF({ ...f, e1: e.target.value })} aria-label="Example 1" />
          <input className={ta} value={f.e2} onChange={(e) => setF({ ...f, e2: e.target.value })} aria-label="Example 2" />
          <div className="flex gap-2">
            <button className={btn} onClick={() => { act(saveDeepDive(d.word_id, f.origin, f.mistake, f.trick, [f.e1, f.e2]), 'Saved as a draft.'); setEdit(false); }}>Save</button>
            <button className={btn2} onClick={() => setEdit(false)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}

function DeepDiveTab({ say }: { say: (ok: boolean, t: string) => void }) {
  const [rows, setRows] = useState<AdminDeepDive[] | null>(null);
  const load = useCallback(() => { getAdminDeepDives().then(setRows).catch((e) => say(false, errText(e))); }, [say]);
  useEffect(load, [load]);
  if (!rows) return <p className="text-sm text-faded-ink">Loading…</p>;
  const act = async (p: Promise<AdminDeepDive[]>, okText: string) => { try { setRows(await p); say(true, okText); } catch (e) { say(false, errText(e)); } };
  const drafts = rows.filter((r) => !r.approved).length;
  return (
    <div className={card}>
      <div className="flex items-center justify-between gap-3 flex-wrap mb-2">
        <p className="text-sm text-ink"><b>{rows.length - drafts}</b> approved, <b>{drafts}</b> drafts. Players only see approved ones.</p>
        {drafts > 0 && <button className={btn} onClick={() => window.confirm(`Approve all ${drafts} drafts? Have you read them?`) && act(approveAllDeepDives(), 'All approved.')}>Approve all drafts</button>}
      </div>
      <div className="divide-y divide-ink/10">
        {rows.map((d) => <DeepDiveRow key={d.word_id} d={d} act={act} />)}
      </div>
    </div>
  );
}

/* ------------------------------ Questions ------------------------------ */
function QuestionRow({ q, act }: { q: AdminQuestion; act: (p: Promise<AdminQuestion[]>, ok: string) => void }) {
  const [f, setF] = useState({ statement: q.statement, why: q.why, answer: q.answer, category: q.category, reason: '' });
  useEffect(() => { setF({ statement: q.statement, why: q.why, answer: q.answer, category: q.category, reason: '' }); }, [q]);
  const pending = q.status === 'pending';
  return (
    <div className="py-3 flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <p className="text-xs text-faded-ink">{q.by} · {q.email} · {q.category.toUpperCase()}</p>
        <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${q.status === 'approved' ? 'bg-moss-50 text-moss-600' : q.status === 'rejected' ? 'bg-ember-50 text-ember-600' : 'bg-gold-50 text-gold-700'}`}>{q.status}</span>
      </div>
      {pending ? (
        <>
          <textarea className={input} rows={2} value={f.statement} onChange={(e) => setF({ ...f, statement: e.target.value })} aria-label="Statement" />
          <textarea className={input} rows={2} value={f.why} onChange={(e) => setF({ ...f, why: e.target.value })} aria-label="Why" />
          <div className="flex items-center gap-2 flex-wrap">
            <select className={`${input} !w-auto`} value={f.answer ? 'true' : 'false'} onChange={(e) => setF({ ...f, answer: e.target.value === 'true' })} aria-label="Answer"><option value="true">True</option><option value="false">False</option></select>
            <input className={`${input} !w-24`} value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} aria-label="Category code" />
            <button className={btn} onClick={() => act(reviewQuestion(q.id, 'approved', { statement: f.statement, why: f.why, answer: f.answer, category: f.category }), 'Approved. It is now in the game.')}>Approve</button>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <input className={input} value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} placeholder="Reason for rejecting (the player sees it)" aria-label="Reject reason" />
            <button className={btn2} onClick={() => window.confirm('Reject and refund the gems?') && act(reviewQuestion(q.id, 'rejected', { reason: f.reason }), 'Rejected and refunded.')}>Reject + refund</button>
          </div>
        </>
      ) : (
        <p className="text-sm text-ink">“{q.statement}” <span className="text-faded-ink">({q.answer ? 'True' : 'False'}){q.reject_reason ? ` · ${q.reject_reason}` : ''}</span></p>
      )}
    </div>
  );
}

function QuestionsTab({ say }: { say: (ok: boolean, t: string) => void }) {
  const [rows, setRows] = useState<AdminQuestion[] | null>(null);
  const load = useCallback(() => { getAdminQuestions().then(setRows).catch((e) => say(false, errText(e))); }, [say]);
  useEffect(load, [load]);
  if (!rows) return <p className="text-sm text-faded-ink">Loading…</p>;
  const act = async (p: Promise<AdminQuestion[]>, okText: string) => { try { setRows(await p); say(true, okText); } catch (e) { say(false, errText(e)); } };
  const pending = rows.filter((r) => r.status === 'pending').length;
  return (
    <div className={card}>
      <p className="text-sm text-ink mb-2"><b>{pending}</b> waiting for review. Check every fact before approving. You can edit the wording, the answer and the category first.</p>
      {rows.length === 0 && <p className="text-sm text-faded-ink">No questions yet.</p>}
      <div className="divide-y divide-ink/10">{rows.map((q) => <QuestionRow key={q.id} q={q} act={act} />)}</div>
    </div>
  );
}

/* ------------------------------- Council ------------------------------- */
function CouncilTab({ say }: { say: (ok: boolean, t: string) => void }) {
  const [data, setData] = useState<AdminCouncil | null>(null);
  const [q, setQ] = useState('');
  const [opts, setOpts] = useState('');
  const [days, setDays] = useState('7');
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => { getAdminCouncil().then(setData).catch((e) => say(false, errText(e))); }, [say]);
  useEffect(load, [load]);
  if (!data) return <p className="text-sm text-faded-ink">Loading…</p>;
  const act = async (p: Promise<AdminCouncil>, okText: string) => { try { setData(await p); say(true, okText); return true; } catch (e) { say(false, errText(e)); return false; } };
  async function create(live: boolean) {
    setBusy(true);
    const ok = await act(createPoll(q, opts.split('\n').map((x) => x.trim()).filter(Boolean), Number(days), live), live ? 'Poll is live.' : 'Saved as a draft.');
    if (ok) { setQ(''); setOpts(''); }
    setBusy(false);
  }
  return (
    <div className="flex flex-col gap-4">
      <div className={`${card} flex flex-col gap-3`}>
        <p className="text-sm text-ink"><b>{data.holders}</b> seat holder{data.holders !== 1 ? 's' : ''} right now. Only holders can vote. Everyone sees the result once a poll closes.</p>
        <input className={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Question, e.g. Which new game mode should we try first?" />
        <textarea className={input} rows={4} value={opts} onChange={(e) => setOpts(e.target.value)} placeholder={'One option per line (2 to 5)'} />
        <div className="flex items-center gap-2 flex-wrap">
          <label className="text-xs font-semibold text-faded-ink">Runs for (days)
            <input className={`${input} mt-1 !w-24`} value={days} onChange={(e) => setDays(e.target.value)} inputMode="numeric" />
          </label>
          <button className={btn} disabled={busy} onClick={() => create(true)}>Post live</button>
          <button className={btn2} disabled={busy} onClick={() => create(false)}>Save as draft</button>
        </div>
      </div>
      {data.polls.length === 0 && <p className="text-sm text-faded-ink">No polls yet.</p>}
      {data.polls.map((p) => {
        const total = p.counts.reduce((a, b) => a + b, 0);
        return (
          <div key={p.id} className={card}>
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <p className="font-semibold text-ink">{p.question}</p>
              <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${p.open ? 'bg-moss-50 text-moss-600' : p.status === 'draft' ? 'bg-gold-50 text-gold-700' : 'bg-ink/5 text-faded-ink'}`}>{p.open ? 'Open' : p.status === 'draft' ? 'Draft' : 'Closed'}</span>
            </div>
            <ul className="mt-2 text-sm text-ink space-y-0.5">
              {p.options.map((o, i) => <li key={i}>{o} <span className="text-faded-ink">· {p.counts[i] ?? 0} vote{(p.counts[i] ?? 0) !== 1 ? 's' : ''}{total > 0 ? ` (${Math.round(((p.counts[i] ?? 0) / total) * 100)}%)` : ''}</span></li>)}
            </ul>
            <div className="mt-3 flex gap-2 flex-wrap">
              {p.status === 'draft' && <button className={btn2} onClick={() => window.confirm('Open this poll now?') && act(setPoll(p.id, 'live'), 'Poll is live.')}>Set live</button>}
              {p.open && <button className={btn2} onClick={() => window.confirm('Close this poll now?') && act(setPoll(p.id, 'close'), 'Poll closed.')}>Close now</button>}
              {p.votes === 0 && <button className={btn2} onClick={() => window.confirm('Delete this poll?') && act(setPoll(p.id, 'delete'), 'Deleted.')}>Delete</button>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------- Vault ------------------------------- */
const blankCard = (): CardDraft => ({
  kind: 'word', teaser: '', price: '3',
  word: { word: '', definition: '', example: '', pronunciation: '' },
  fact: {
    hook: '', context: '', bullets: ['', '', '', ''], topic: '',
    quiz: [{ question: '', correct: '', wrong: ['', '', ''] }, { question: '', correct: '', wrong: ['', '', ''] }],
  },
});

function CardEditor({ i, c, onChange, onRemove }: { i: number; c: CardDraft; onChange: (c: CardDraft) => void; onRemove: () => void }) {
  const set = (patch: Partial<CardDraft>) => onChange({ ...c, ...patch });
  return (
    <div className="rounded-lg border border-ink/10 p-3 flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-bold text-ink">Card {i + 1}</p>
        <div className="flex items-center gap-2">
          <select className={`${input} !w-auto`} value={c.kind} onChange={(e) => set({ kind: e.target.value as 'word' | 'fact' })} aria-label="Card type">
            <option value="word">Word</option>
            <option value="fact">Fact</option>
          </select>
          <input className={`${input} !w-20`} value={c.price} onChange={(e) => set({ price: e.target.value })} inputMode="numeric" aria-label="Price in gems" />
          <button onClick={onRemove} aria-label={`Remove card ${i + 1}`} className="grid h-9 w-9 place-items-center rounded-lg border border-ink/15 hover:bg-ink/5"><Trash2 size={14} /></button>
        </div>
      </div>
      <input className={input} value={c.teaser} onChange={(e) => set({ teaser: e.target.value })} placeholder="Teaser shown while locked (do not give the word away)" />
      {c.kind === 'word' ? (
        <>
          <div className="grid gap-2 sm:grid-cols-2">
            <input className={input} value={c.word.word} onChange={(e) => set({ word: { ...c.word, word: e.target.value } })} placeholder="Word" />
            <input className={input} value={c.word.pronunciation} onChange={(e) => set({ word: { ...c.word, pronunciation: e.target.value } })} placeholder="Pronunciation (optional), e.g. per-spih-KAY-shus" />
          </div>
          <input className={input} value={c.word.definition} onChange={(e) => set({ word: { ...c.word, definition: e.target.value } })} placeholder="Definition" />
          <input className={input} value={c.word.example} onChange={(e) => set({ word: { ...c.word, example: e.target.value } })} placeholder="Example sentence" />
        </>
      ) : (
        <>
          <input className={input} value={c.fact.hook} onChange={(e) => set({ fact: { ...c.fact, hook: e.target.value } })} placeholder="Hook line (the headline)" />
          <input className={input} value={c.fact.context} onChange={(e) => set({ fact: { ...c.fact, context: e.target.value } })} placeholder="Context line" />
          <div className="grid gap-2 sm:grid-cols-2">
            {c.fact.bullets.map((b, bi) => (
              <input key={bi} className={input} value={b} placeholder={`Bullet ${bi + 1}`}
                onChange={(e) => { const bullets = [...c.fact.bullets] as CardDraft['fact']['bullets']; bullets[bi] = e.target.value; set({ fact: { ...c.fact, bullets } }); }} />
            ))}
          </div>
          <input className={input} value={c.fact.topic} onChange={(e) => set({ fact: { ...c.fact, topic: e.target.value } })} placeholder="Topic (optional), e.g. History" />
          {c.fact.quiz.map((q, qi) => (
            <div key={qi} className="rounded-lg bg-ink/[0.03] p-2 flex flex-col gap-2">
              <p className="text-xs font-semibold text-faded-ink">Review question {qi + 1} (needed so the fact can be reviewed)</p>
              <input className={input} value={q.question} placeholder="Question"
                onChange={(e) => { const quiz = [...c.fact.quiz] as CardDraft['fact']['quiz']; quiz[qi] = { ...q, question: e.target.value }; set({ fact: { ...c.fact, quiz } }); }} />
              <input className={input} value={q.correct} placeholder="Right answer"
                onChange={(e) => { const quiz = [...c.fact.quiz] as CardDraft['fact']['quiz']; quiz[qi] = { ...q, correct: e.target.value }; set({ fact: { ...c.fact, quiz } }); }} />
              <div className="grid gap-2 sm:grid-cols-3">
                {q.wrong.map((wv, wi) => (
                  <input key={wi} className={input} value={wv} placeholder={`Wrong answer ${wi + 1}`}
                    onChange={(e) => { const quiz = [...c.fact.quiz] as CardDraft['fact']['quiz']; const wrong = [...q.wrong] as [string, string, string]; wrong[wi] = e.target.value; quiz[qi] = { ...q, wrong }; set({ fact: { ...c.fact, quiz } }); }} />
                ))}
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

function VaultTab({ say }: { say: (ok: boolean, t: string) => void }) {
  const [sets, setSets] = useState<AdminVaultSet[] | null>(null);
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState('');
  const weekOptions = Array.from({ length: 9 }, (_, n) => lagosWeekStart(-(n + 1)));
  const [week, setWeek] = useState(weekOptions[0]);
  const [cards, setCards] = useState<CardDraft[]>(() => Array.from({ length: 5 }, blankCard));
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => { getAdminVault().then((d) => setSets(d.sets)).catch((e) => say(false, errText(e))); }, [say]);
  useEffect(load, [load]);

  async function create() {
    const payload = cards.map((c) => ({
      kind: c.kind, teaser: c.teaser, price: c.price,
      ...(c.kind === 'word' ? { word: c.word } : { fact: { ...c.fact, quiz: c.fact.quiz } }),
    }));
    setBusy(true);
    try {
      const d = await createVaultSet(title, week, payload);
      setSets(d.sets);
      setCreating(false);
      setTitle('');
      setCards(Array.from({ length: 5 }, blankCard));
      say(true, 'Saved as a draft. Preview it in the app (admins see drafts), then set it live.');
    } catch (e) {
      say(false, errText(e));
    } finally {
      setBusy(false);
    }
  }
  const run = async (p: Promise<{ sets: AdminVaultSet[] }>, okText: string) => { try { setSets((await p).sets); say(true, okText); } catch (e) { say(false, errText(e)); } };

  if (!sets) return <p className="text-sm text-faded-ink">Loading…</p>;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <button className={btn} onClick={() => setCreating((v) => !v)}><Plus size={15} className="inline -mt-0.5 mr-1" />{creating ? 'Close' : 'New set'}</button>
      </div>

      {creating && (
        <div className={`${card} flex flex-col gap-3`}>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="text-xs font-semibold text-faded-ink">Title
              <input className={`${input} mt-1`} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Sharp minds" />
            </label>
            <label className="text-xs font-semibold text-faded-ink">Opens (Monday 00:00 Lagos)
              <select className={`${input} mt-1`} value={week} onChange={(e) => setWeek(e.target.value)}>
                {weekOptions.map((w) => <option key={w} value={w}>{date(w, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</option>)}
              </select>
            </label>
          </div>
          {cards.map((c, i) => (
            <CardEditor key={i} i={i} c={c} onChange={(n) => setCards(cards.map((x, xi) => (xi === i ? n : x)))} onRemove={() => setCards(cards.filter((_, xi) => xi !== i))} />
          ))}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <button className={btn2} disabled={cards.length >= 10} onClick={() => setCards([...cards, blankCard()])}><Plus size={14} className="inline -mt-0.5 mr-1" />Add card</button>
            <button className={btn} disabled={busy || cards.length === 0} onClick={create}>Save as draft</button>
          </div>
          <p className="text-xs text-faded-ink">Words that already exist in the main word list are refused, because Vault words must be rare. A new set is saved as a draft and players cannot see it until you set it live.</p>
        </div>
      )}

      {sets.length === 0 && <p className="text-sm text-faded-ink">No sets yet.</p>}
      {sets.map((s) => (
        <div key={s.id} className={card}>
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <p className="font-display text-lg font-bold text-ink">{s.title}</p>
              <p className="text-xs text-faded-ink">Opens {date(s.week_start, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} · {s.unlocks} unlocks</p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${s.status === 'live' ? 'bg-moss-50 text-moss-600' : 'bg-gold-50 text-gold-700'}`}>{s.status === 'live' ? 'Live' : 'Draft'}</span>
              {s.status === 'draft' ? (
                <>
                  <button className={btn2} onClick={() => window.confirm(`Set "${s.title}" live? Players see it from ${date(s.week_start)}.`) && run(setVaultStatus(s.id, 'live'), 'Set is live.')}>Set live</button>
                  <button className={btn2} onClick={() => window.confirm(`Delete the draft "${s.title}" and its cards?`) && run(deleteVaultSet(s.id), 'Draft deleted.')}>Delete</button>
                </>
              ) : (
                s.unlocks === 0 && <button className={btn2} onClick={() => run(setVaultStatus(s.id, 'draft'), 'Back to draft.')}>Back to draft</button>
              )}
            </div>
          </div>
          <ul className="mt-3 divide-y divide-ink/10 text-sm">
            {s.cards.map((c) => (
              <li key={c.position} className="flex items-center justify-between gap-3 py-2">
                <span className="min-w-0"><span className="text-faded-ink mr-2">{c.position}.</span><span className="font-semibold text-ink">{c.label}</span> <span className="text-faded-ink">({c.kind}) · {c.teaser}</span>{c.detail && <span className="block text-xs text-faded-ink mt-0.5">{c.detail}</span>}</span>
                <span className="text-xs text-faded-ink shrink-0">{c.price} gems · {c.unlocks} unlocks</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------- Page ------------------------------- */
export function AdminGems() {
  const navigate = useNavigate();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [tab, setTab] = useState<Tab>('wallets');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const say = useCallback((ok: boolean, text: string) => setMsg({ ok, text }), []);

  useEffect(() => { isAdmin().then(setAllowed); }, []);

  if (allowed === null) return <div className="min-h-screen bg-paper p-8 text-faded-ink text-sm">Checking access…</div>;
  if (!allowed) {
    return (
      <div className="min-h-screen bg-paper flex flex-col items-center justify-center gap-3 p-8 text-center">
        <ShieldCheck size={28} className="text-faded-ink" />
        <p className="font-display text-xl font-bold text-ink">Admins only</p>
        <button onClick={() => navigate('/home')} className="mt-2 px-4 py-2 text-sm rounded-lg border border-ink/15 text-ink hover:bg-ink/5">Back to Home</button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper p-4 sm:p-8">
      <div className="max-w-4xl mx-auto flex flex-col gap-5">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-moss text-xs font-semibold uppercase tracking-wider mb-1"><ShieldCheck size={14} /><span>Admin Access Only</span></div>
            <h1 className="font-display text-3xl font-bold text-ink flex items-center gap-2"><Gem size={26} className="text-gold-700" /> Gems</h1>
            <p className="text-faded-ink text-sm mt-1 max-w-xl">Wallets, store prices, Word of the Day and Vault sets. Weekly gem winners are approved on the Winner review page. Every change here is logged.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => navigate('/admin')} className={`${btn2} flex items-center gap-1.5`}><ArrowLeft size={16} /> Admin</button>
            <button onClick={() => navigate('/admin/review')} className={`${btn2} flex items-center gap-1.5`}><RefreshCw size={16} /> Winner review</button>
          </div>
        </header>

        <nav className="flex gap-2 flex-wrap" role="tablist">
          {TABS.map((t) => (
            <button key={t.key} role="tab" aria-selected={tab === t.key} onClick={() => { setTab(t.key); setMsg(null); }}
              className={`px-4 py-2 text-sm rounded-lg font-semibold border ${tab === t.key ? 'bg-ink text-paper border-ink' : 'border-ink/15 text-ink hover:bg-ink/5'}`}>
              {t.label}
            </button>
          ))}
        </nav>

        <Notice msg={msg} onClose={() => setMsg(null)} />

        {tab === 'wallets' && <WalletsTab say={say} />}
        {tab === 'store' && <StoreTab say={say} />}
        {tab === 'wotd' && <WotdTab say={say} />}
        {tab === 'theme' && <ThemeTab say={say} />}
        {tab === 'deepdive' && <DeepDiveTab say={say} />}
        {tab === 'questions' && <QuestionsTab say={say} />}
        {tab === 'council' && <CouncilTab say={say} />}
        {tab === 'vault' && <VaultTab say={say} />}
      </div>
    </div>
  );
}
