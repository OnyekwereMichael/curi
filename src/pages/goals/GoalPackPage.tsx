import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Award, Bookmark, Check, ChevronLeft, Copy } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { MicButton } from '../../components/MicButton';
import { AutoTextarea } from '../../components/ui/AutoTextarea';
import { Button } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { usePlanAccess } from '../../hooks/usePlanAccess';
import { DAYS, PACKS, type Pack } from '../../lib/goals/packs';
import { blank, canDoDay, gapOptions, lagosDate, wordsForDay } from '../../lib/goals/progress';
import { emptyProgress, type GoalProgress } from '../../services/goals';
import { card, ShareButton } from '../talk/DailyPage';
import { useGoalProgress } from './useGoalProgress';
import { cn } from '../../lib/utils';

const label = 'text-xs font-bold uppercase tracking-wider text-ink-500';

export function GoalPackPage() {
  const { pack: id } = useParams();
  const pack = PACKS.find((p) => p.id === id);
  const navigate = useNavigate();
  const { access, loading } = usePlanAccess();
  const { rows, error, save, reload } = useGoalProgress();

  if (!pack || (!loading && !access.active)) return <Navigate to="/goals" replace />;
  const progress = rows && (rows.find((r) => r.pack === pack.id) ?? emptyProgress(pack.id));

  return (
    <AppShell title={pack.title}>
      <div className="py-5 w-full max-w-2xl mx-auto flex flex-col gap-5 font-ui">
        <button onClick={() => navigate('/goals')} className="self-start flex items-center gap-1 text-sm font-semibold text-ink-500">
          <ChevronLeft size={16} /> Goal Packs
        </button>
        <div>
          <h1 className="font-display text-display font-bold text-ink-900">{pack.title}</h1>
          <p className="mt-1 text-sm text-ink-500 leading-6">{pack.goal}</p>
        </div>

        {error && (
          <div role="alert" className="flex items-center justify-between gap-3 rounded-control bg-ember-50 px-4 py-2.5 text-sm text-ink-900">
            {error}
            <Button variant="secondary" onClick={reload}>Try again</Button>
          </div>
        )}

        {loading || !progress ? (
          !error && <Skeleton className="h-64 w-full" />
        ) : (
          <Body pack={pack} progress={progress} save={save} />
        )}
      </div>
    </AppShell>
  );
}

type Save = ReturnType<typeof useGoalProgress>['save'];

function Body({ pack, progress, save }: { pack: Pack; progress: GoalProgress; save: Save }) {
  const navigate = useNavigate();
  const { days_done: done, first_score: first, final_score: final } = progress;
  const finished = done >= DAYS;
  // While developing, days are not held back, so the whole pack can be tried.
  const open = import.meta.env.DEV || canDoDay(progress.last_done_on);
  const challenge = (stage: 'first' | 'final') => navigate('/talk', { state: { challenge: { pack: pack.id, stage } } });

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <div className="flex justify-between text-xs text-ink-500">
          <span>{done} of {DAYS} days done</span>
          {first != null && <span>Starting score: {first}/100</span>}
        </div>
        <div className="h-2 rounded-full bg-line overflow-hidden" role="progressbar" aria-valuenow={done} aria-valuemin={0} aria-valuemax={DAYS}>
          <div className="h-full bg-ember-500" style={{ width: `${(done / DAYS) * 100}%` }} />
        </div>
      </div>

      {first == null && !finished && (
        <div className={cn(card, 'flex flex-col items-start gap-3')}>
          <p className="text-sm font-semibold text-ink-900">Take your starting challenge</p>
          <p className="text-sm text-ink-500 leading-6">{pack.challenge} Your score today is what you will beat.</p>
          <Button onClick={() => challenge('first')}>Start challenge</Button>
        </div>
      )}

      {finished ? (
        final == null ? (
          <div className={cn(card, 'flex flex-col items-start gap-3')}>
            <p className="text-sm font-semibold text-ink-900">Your Final Challenge is open</p>
            <p className="text-sm text-ink-500 leading-6">{pack.challenge} Use the words and lines you learned.</p>
            <Button onClick={() => challenge('final')}>Take the Final Challenge</Button>
          </div>
        ) : (
          <section className={cn(card, 'flex flex-col items-center gap-3 text-center')} aria-label="Your badge">
            <span className="w-14 h-14 rounded-full bg-ember-50 text-ember-600 flex items-center justify-center">
              <Award size={28} />
            </span>
            <p className="text-sm font-semibold text-ink-900">{pack.title} pack finished</p>
            <p className="font-display text-display font-bold text-ink-900 tabular-nums">
              {first != null ? `${first} → ${final}` : `${final}/100`}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <ShareButton text={`I finished the ${pack.title} pack on Curi and scored ${final}/100${first != null ? `, up from ${first}` : ''}.`} />
              <Button variant="secondary" onClick={() => challenge('final')}>Try again</Button>
            </div>
          </section>
        )
      ) : open ? (
        <Day key={done} pack={pack} day={done + 1} onDone={() => save(pack.id, { days_done: done + 1, last_done_on: lagosDate() })} />
      ) : (
        <div className={card}>
          <p className="flex items-center gap-2 text-sm font-semibold text-moss-600"><Check size={16} /> Today is done</p>
          <p className="mt-1 text-sm text-ink-500">Day {done + 1} opens tomorrow.</p>
        </div>
      )}

      <ReadyLines pack={pack} saved={progress.saved_lines} save={save} />
    </>
  );
}

/** Each word of the day: read it, then pick it into its sentence. */
function Day({ pack, day, onDone }: { pack: Pack; day: number; onDone: () => Promise<boolean> }) {
  const words = wordsForDay(pack, day);
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const word = words[at];
  const right = picked === word.word;
  const last = at === words.length - 1;

  async function next() {
    if (!last) {
      setAt(at + 1);
      setPicked(null);
      return;
    }
    setSaving(true);
    await onDone();
    setSaving(false);
  }

  return (
    <section className={cn(card, 'flex flex-col gap-3')} aria-label={`Day ${day}`}>
      <p className={label}>Day {day} · word {at + 1} of {words.length}</p>
      <div>
        <p className="font-display text-xl font-bold text-ink-900">{word.word}</p>
        <p className="text-sm text-ink-500">{word.meaning}</p>
      </div>
      <p className="text-sm text-ink-900 leading-6">{right ? word.sentence : blank(word)}</p>
      <div className="flex flex-wrap gap-2">
        {gapOptions(pack, word).map((option) => (
          <button
            key={option}
            onClick={() => setPicked(option)}
            disabled={right}
            className={cn(
              'rounded-control border px-4 py-2 text-sm font-semibold text-ink-900',
              picked !== option ? 'bg-paper border-line-strong' : right ? 'bg-surface border-moss-600' : 'bg-ember-50 border-ember-500',
            )}
          >
            {option}
          </button>
        ))}
      </div>
      <p className="text-xs text-ink-500" role="status">
        {picked && !right ? 'Not that one. Try again.' : ''}
      </p>
      {right && (
        <Button onClick={next} isLoading={saving} className="self-start">{last ? `Finish day ${day}` : 'Next word'}</Button>
      )}
    </section>
  );
}

function ReadyLines({ pack, saved, save }: { pack: Pack; saved: Record<string, string>; save: Save }) {
  const [copied, setCopied] = useState<number | null>(null);
  const [editing, setEditing] = useState<{ at: number; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function put(at: number, text: string | null) {
    setBusy(true);
    const next = { ...saved };
    if (text) next[at] = text;
    else delete next[at];
    if (await save(pack.id, { saved_lines: next })) setEditing(null);
    setBusy(false);
  }

  async function copy(at: number, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(at);
    } catch {
      // no clipboard access: the line is still on screen to copy by hand
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <p className={label}>Ready Lines</p>
      <ul className="flex flex-col gap-3">
        {pack.lines.map((line, i) => {
          const mine = saved[i];
          const text = mine ?? line.text;
          return (
            <li key={line.when} className={cn(card, 'flex flex-col gap-2')}>
              <p className="text-xs font-semibold text-ink-500">{line.when}{mine && ' · saved'}</p>
              {editing?.at === i ? (
                <>
                  <AutoTextarea
                    value={editing.text}
                    onChange={(e) => setEditing({ at: i, text: e.target.value })}
                    aria-label={`Your version of: ${line.when}`}
                    rows={3}
                    maxLength={400}
                    className="bg-paper"
                  />
                  <div className="flex gap-2">
                    <Button onClick={() => put(i, editing.text.trim() || null)} isLoading={busy}>Save</Button>
                    <Button variant="quiet" onClick={() => setEditing(null)}>Cancel</Button>
                    <MicButton
                      value={editing.text}
                      max={400}
                      onChange={(text) => setEditing((e) => e && { ...e, text })}
                      disabled={busy}
                    />
                  </div>
                </>
              ) : (
                <>
                  <p className="text-sm text-ink-900 leading-6 break-words">{text}</p>
                  <div className="flex flex-wrap gap-4 text-xs font-semibold text-ember-600">
                    <button onClick={() => copy(i, text)} className="flex items-center gap-1">
                      <Copy size={13} /> {copied === i ? 'Copied' : 'Copy'}
                    </button>
                    <button onClick={() => setEditing({ at: i, text })}>Make it yours</button>
                    <button onClick={() => put(i, mine ? null : line.text)} disabled={busy} aria-pressed={!!mine} className="flex items-center gap-1">
                      <Bookmark size={13} /> {mine ? 'Remove' : 'Save'}
                    </button>
                  </div>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
