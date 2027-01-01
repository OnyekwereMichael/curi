import { useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, ChevronLeft, ChevronRight } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { PlusBadge } from '../../components/PlusBadge';
import { QuestionCard } from '../../components/QuestionCard';
import { AutoTextarea } from '../../components/ui/AutoTextarea';
import { Button } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { useAuth } from '../../contexts/AuthContext';
import { ProLock } from '../../components/ProLock';
import { usePlanAccess } from '../../hooks/usePlanAccess';
import { explainPassage, makeStudyPage, rememberPage, savedPages, shrinkPhoto, type StudyPage } from '../../services/snap';
import { cn } from '../../lib/utils';

const card = 'rounded-card bg-surface border border-line shadow-card p-4';
const label = 'text-xs font-bold uppercase tracking-wider text-ink-500';

export function SnapPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isPro, loading } = usePlanAccess();
  const userId = user?.id ?? '';
  const [pages, setPages] = useState(() => savedPages(userId));
  const [page, setPage] = useState<StudyPage | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function make(input: () => Promise<{ text: string } | { image: string }>) {
    setBusy(true);
    setError(null);
    try {
      const made = await makeStudyPage(await input());
      setPages(rememberPage(userId, made));
      setPage(made);
      setText('');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function photo(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ''; // the same picture can be chosen again
    if (!file) return;
    void make(async () => ({
      image: await shrinkPhoto(file).catch(() => {
        throw new Error('That picture could not be opened. Try a JPG or PNG.');
      }),
    }));
  }

  return (
    <AppShell title="Snap & Understand">
      <div className="py-5 w-full max-w-2xl mx-auto flex flex-col gap-5 font-ui">
        <button
          onClick={() => (page ? setPage(null) : navigate('/talk'))}
          className="self-start flex items-center gap-1 text-sm font-semibold text-ink-500"
        >
          <ChevronLeft size={16} /> {page ? 'New page' : 'Talk with Curi'}
        </button>
        <div>
          <h1 className="font-display text-display font-bold text-ink-900 flex items-center gap-2 flex-wrap">
            {page?.title || 'Snap & Understand'} <PlusBadge label="Pro" />
          </h1>
          <p className="mt-1 text-sm text-ink-500 leading-6">
            {page ? 'Made by AI from your page. Check anything important against your book.' : 'Photograph your notes or a book page. Get it explained, then quiz yourself.'}
          </p>
        </div>

        {error && <p role="alert" className="rounded-control bg-ember-50 px-4 py-2.5 text-sm text-ink-900">{error}</p>}

        {loading ? (
          <Skeleton className="h-64 w-full" />
        ) : !isPro ? (
          <ProLock text="Snap & Understand comes with Curi Pro." />
        ) : busy ? (
          <div role="status" className="flex flex-col gap-3">
            <p className="text-sm text-ink-900">Reading your page and writing questions. This can take a minute.</p>
            <Skeleton className="h-48 w-full" />
          </div>
        ) : page ? (
          <Study page={page} />
        ) : (
          <>
            <div className={cn(card, 'flex flex-col gap-3')}>
              <label className="self-start cursor-pointer inline-flex items-center gap-2 rounded-control bg-ember-600 px-5 py-3 text-sm font-bold text-paper">
                <Camera size={18} /> Add a photo
                <input type="file" accept="image/*" onChange={photo} className="sr-only" />
              </label>
              <p className={label}>Or paste your notes</p>
              <AutoTextarea value={text} onChange={(e) => setText(e.target.value)} rows={4} maxLength={6000} aria-label="Your notes" className="bg-paper" />
              <Button onClick={() => make(async () => ({ text }))} disabled={text.trim().length < 80} className="self-start">
                Make my quiz
              </Button>
              <p className="text-xs text-ink-500">Up to 5 pages a day. Your photo or text is sent to our AI provider and is not saved by Curi.</p>
            </div>

            {pages.length > 0 && (
              <div className="flex flex-col gap-3">
                <p className={label}>Recent pages on this device</p>
                {pages.map((p, i) => (
                  <button key={i} onClick={() => setPage(p)} className={cn(card, 'flex items-center justify-between gap-3 text-left')}>
                    <span className="text-sm font-semibold text-ink-900">{p.title}</span>
                    <ChevronRight size={18} className="flex-shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}

const TABS = ['Read', 'Quiz', 'Flashcards'] as const;

function Study({ page }: { page: StudyPage }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Read');

  return (
    <>
      <div className="flex gap-2" role="tablist">
        {TABS.map((name) => (
          <button
            key={name}
            role="tab"
            aria-selected={tab === name}
            onClick={() => setTab(name)}
            className={cn('rounded-control border px-4 py-2 text-sm font-semibold text-ink-900', tab === name ? 'bg-ember-50 border-ember-500' : 'bg-surface border-line')}
          >
            {name}
          </button>
        ))}
      </div>
      {/* All three stay mounted, so answers and explanations survive switching. */}
      <div hidden={tab !== 'Read'}><Read paragraphs={page.paragraphs} /></div>
      <div hidden={tab !== 'Quiz'}><Quiz quiz={page.quiz} /></div>
      <div hidden={tab !== 'Flashcards'}><Cards cards={page.cards} /></div>
    </>
  );
}

function Read({ paragraphs }: { paragraphs: string[] }) {
  const [explained, setExplained] = useState<Record<number, { explanation: string; example: string }>>({});
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function explain(i: number) {
    if (explained[i] || busy !== null) return;
    setBusy(i);
    setError(null);
    try {
      const result = await explainPassage(paragraphs[i]);
      setExplained((all) => ({ ...all, [i]: result }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-ink-500">Tap any part you don't understand.</p>
      {error && <p role="alert" className="text-xs text-ember-600">{error}</p>}
      {paragraphs.map((text, i) => (
        <div key={i} className="flex flex-col gap-2">
          <button onClick={() => explain(i)} aria-busy={busy === i} className={cn(card, 'text-left text-sm text-ink-900 leading-7')}>
            {text}
          </button>
          {busy === i && <p role="status" className="text-xs text-ink-500">Explaining…</p>}
          {explained[i] && (
            <div className="rounded-card bg-ember-50 px-4 py-3 text-sm text-ink-900 leading-6">
              <p>{explained[i].explanation}</p>
              {explained[i].example && <p className="mt-2 text-ink-500">For example: {explained[i].example}</p>}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function Quiz({ quiz }: { quiz: StudyPage['quiz'] }) {
  const [answers, setAnswers] = useState<(string | undefined)[]>([]);
  // Changing the round reshuffles the options for another go.
  const [round, setRound] = useState(0);
  const answered = answers.filter((a) => a !== undefined).length;
  const right = quiz.filter((q, i) => answers[i] === q.answer).length;

  if (!quiz.length) return <p className="text-sm text-ink-500">This page was too short for a quiz.</p>;

  return (
    <div className="flex flex-col gap-3">
      {quiz.map((q, i) => (
        <QuestionCard
          key={`${round}-${i}`}
          row={[q.question, q.answer, q.wrong[0], q.wrong[1], q.wrong[2], q.why]}
          heading={`${i + 1} of ${quiz.length}`}
          chosen={answers[i]}
          reveal
          onChoose={(option) => setAnswers((a) => Object.assign([...a], { [i]: option }))}
        />
      ))}
      {answered === quiz.length && (
        <div className={cn(card, 'flex flex-col items-start gap-3')} role="status">
          <p className="font-display text-display font-bold text-ink-900 tabular-nums">{right}/{quiz.length}</p>
          <Button
            variant="secondary"
            onClick={() => {
              setAnswers([]);
              setRound(round + 1);
            }}
          >
            Try again
          </Button>
        </div>
      )}
    </div>
  );
}

function Cards({ cards }: { cards: StudyPage['cards'] }) {
  const [at, setAt] = useState(0);
  const [flipped, setFlipped] = useState(false);

  if (!cards.length) return <p className="text-sm text-ink-500">This page was too short for flashcards.</p>;

  function go(to: number) {
    setAt(to);
    setFlipped(false);
  }

  return (
    <div className="flex flex-col gap-3">
      <button onClick={() => setFlipped(!flipped)} className={cn(card, 'min-h-48 flex flex-col items-center justify-center gap-3 text-center', flipped && 'bg-ember-50')}>
        <span className={label}>{at + 1} of {cards.length} · tap to turn</span>
        <span className="text-base font-semibold text-ink-900">{flipped ? cards[at].back : cards[at].front}</span>
      </button>
      <div className="flex justify-between gap-2">
        <Button variant="secondary" onClick={() => go(at - 1)} disabled={at === 0}>Back</Button>
        <Button onClick={() => go(at + 1)} disabled={at === cards.length - 1}>Next</Button>
      </div>
    </div>
  );
}
