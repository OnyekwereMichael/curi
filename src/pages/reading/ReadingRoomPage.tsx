import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ChevronLeft, ChevronRight, Lock, Square, Volume2 } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { PlusBadge } from '../../components/PlusBadge';
import { QuestionCard } from '../../components/QuestionCard';
import { Button } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { useAuth } from '../../contexts/AuthContext';
import { ProLock } from '../../components/ProLock';
import { usePlanAccess } from '../../hooks/usePlanAccess';
import { useSyncedProgress } from '../../hooks/useSyncedProgress';
import { mergeReading } from '../../lib/sync/merge';
import { BOOKS, type Book, type Chapter } from '../../lib/reading/books';
import { chapterKey, readReading, saveReading } from '../../lib/reading/progress';
import { cn } from '../../lib/utils';
import { useReadAloud } from './useReadAloud';

const card = 'rounded-card bg-surface border border-line shadow-card p-4';
const label = 'text-xs font-bold uppercase tracking-wider text-ink-500';
const row = cn(card, 'w-full flex items-center justify-between gap-3 text-left disabled:opacity-60');
const SHELVES = [
  { shelf: 'story', title: "This month's story" },
  { shelf: 'idea', title: 'Big ideas, short' },
] as const;

export function ReadingRoomPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isPro, loading } = usePlanAccess();
  const userId = user?.id ?? '';
  const [progress, keep, ready] = useSyncedProgress(userId, 'reading', readReading, saveReading, mergeReading);
  const [book, setBook] = useState<Book | null>(null);
  const [chapter, setChapter] = useState<number | null>(null);

  // The first chapter of the story is the free sample.
  const open = (b: Book, i: number) => isPro || (b.id === BOOKS[0].id && i === 0);

  function finish(b: Book, i: number, right: number) {
    keep({ ...progress, [chapterKey(b.id, i)]: right });
  }

  function show(b: Book, i: number) {
    setBook(b);
    setChapter(i);
    window.scrollTo(0, 0);
  }

  function back() {
    if (chapter !== null && book && book.chapters.length > 1) setChapter(null);
    else if (book) {
      setBook(null);
      setChapter(null);
    } else navigate('/talk');
  }

  return (
    <AppShell title="Reading Room">
      <div className="py-5 w-full max-w-2xl mx-auto flex flex-col gap-5 font-ui">
        <button onClick={back} className="self-start flex items-center gap-1 text-sm font-semibold text-ink-500">
          <ChevronLeft size={16} /> {book ? 'Back' : 'Talk with Curi'}
        </button>
        <div>
          <h1 className="font-display text-display font-bold text-ink-900 flex items-center gap-2 flex-wrap">
            {book?.title ?? 'Reading Room'} <PlusBadge label="Pro" />
          </h1>
          <p className="mt-1 text-sm text-ink-500 leading-6">
            {book?.blurb ?? 'Read a chapter at a time, with a voice, hard words explained and a few questions.'}
          </p>
        </div>

        {loading || !ready ? (
          <Skeleton className="h-64 w-full" />
        ) : book && chapter !== null ? (
          <Read
            key={`${book.id}:${chapter}`}
            chapter={book.chapters[chapter]}
            onFinish={(right) => finish(book, chapter, right)}
            onNext={chapter + 1 < book.chapters.length && open(book, chapter + 1) ? () => show(book, chapter + 1) : undefined}
          />
        ) : book ? (
          <ul className="flex flex-col gap-3">
            {book.chapters.map((c, i) => (
              <li key={c.title}>
                <button onClick={() => show(book, i)} disabled={!open(book, i)} className={row}>
                  <span>
                    <span className={label}>Chapter {i + 1}</span>
                    <span className="block text-sm font-bold text-ink-900">{c.title}</span>
                  </span>
                  {progress[chapterKey(book.id, i)] !== undefined ? (
                    <Check size={18} className="text-moss-600" aria-label="Read" />
                  ) : open(book, i) ? <ChevronRight size={18} /> : <Lock size={16} />}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <>
            {!isPro && <ProLock text="The first chapter is free. The rest comes with Curi Pro." />}
            {SHELVES.map(({ shelf, title }) => (
              <div key={shelf} className="flex flex-col gap-3">
                <p className={label}>{title}</p>
                {BOOKS.filter((b) => b.shelf === shelf).map((b) => {
                  const done = b.chapters.filter((_, i) => progress[chapterKey(b.id, i)] !== undefined).length;
                  const many = b.chapters.length > 1;
                  return (
                    <button
                      key={b.id}
                      onClick={() => (many ? setBook(b) : show(b, 0))}
                      disabled={!many && !open(b, 0)}
                      className={row}
                    >
                      <span>
                        <span className="block text-sm font-bold text-ink-900">{b.title}</span>
                        <span className="block text-xs text-ink-500">{b.blurb}</span>
                        {done > 0 && <span className="block text-xs font-semibold text-moss-600">{many ? `${done} of ${b.chapters.length} chapters read` : 'Read'}</span>}
                      </span>
                      {many || open(b, 0) ? <ChevronRight size={18} className="flex-shrink-0" /> : <Lock size={16} className="flex-shrink-0" />}
                    </button>
                  );
                })}
              </div>
            ))}
            <div className={card}>
              <p className={label}>JAMB novel</p>
              <p className="mt-1 text-sm text-ink-900">Chapter help for the set book is coming once the book for this year is confirmed.</p>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}

function Read({ chapter, onFinish, onNext }: { chapter: Chapter; onFinish: (right: number) => void; onNext?: () => void }) {
  const voice = useReadAloud();
  const [simple, setSimple] = useState(false);
  const [answers, setAnswers] = useState<string[]>([]);
  const answered = answers.filter(Boolean).length;
  const right = chapter.questions.filter((q, i) => answers[i] === q[1]).length;

  function answer(i: number, option: string) {
    const next = Object.assign([...answers], { [i]: option });
    setAnswers(next);
    if (next.filter(Boolean).length === chapter.questions.length) {
      onFinish(chapter.questions.filter((q, k) => next[k] === q[1]).length);
    }
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {voice.supported && (
          <Button variant="secondary" onClick={() => (voice.speaking ? voice.stop() : voice.read(chapter.paragraphs))}>
            {voice.speaking ? <Square size={16} /> : <Volume2 size={16} />} {voice.speaking ? 'Stop' : 'Listen'}
          </Button>
        )}
        <Button variant="secondary" onClick={() => setSimple(!simple)} aria-pressed={simple}>
          {simple ? 'Hide summary' : 'In simple English'}
        </Button>
      </div>
      {simple && <p className="rounded-card bg-ember-50 px-4 py-3 text-sm text-ink-900 leading-6">{chapter.summary}</p>}

      <article className={cn(card, 'flex flex-col gap-4')}>
        {chapter.paragraphs.map((p) => (
          <p key={p} className="text-base text-ink-900 leading-8">{p}</p>
        ))}
      </article>

      <div className={cn(card, 'flex flex-col gap-2')}>
        <p className={label}>Hard words</p>
        <dl className="flex flex-col gap-1">
          {chapter.words.map(([word, meaning]) => (
            <div key={word} className="text-sm text-ink-900">
              <dt className="inline font-bold">{word}: </dt>
              <dd className="inline">{meaning}</dd>
            </div>
          ))}
        </dl>
      </div>

      <p className={label}>Check you followed</p>
      {chapter.questions.map((q, i) => (
        <QuestionCard key={q[0]} row={q} heading={`${i + 1} of ${chapter.questions.length}`} chosen={answers[i]} reveal onChoose={(option) => answer(i, option)} />
      ))}
      {answered === chapter.questions.length && (
        <div className={cn(card, 'flex flex-col items-start gap-3')} role="status">
          <p className="text-sm font-bold text-ink-900">Chapter finished. {right} of {chapter.questions.length} right.</p>
          {onNext && <Button onClick={onNext}>Next chapter</Button>}
        </div>
      )}
    </>
  );
}
