import { useState, type ChangeEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Camera, ChevronLeft, ChevronRight } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { MicButton } from '../../components/MicButton';
import { PlusBadge } from '../../components/PlusBadge';
import { ProLock } from '../../components/ProLock';
import { QuestionCard } from '../../components/QuestionCard';
import { AutoTextarea } from '../../components/ui/AutoTextarea';
import { Button } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { useAuth } from '../../contexts/AuthContext';
import { usePlanAccess } from '../../hooks/usePlanAccess';
import { shrinkPhoto } from '../../services/snap';
import { askTutor, rememberLesson, savedLessons, type Lesson } from '../../services/tutor';
import { cn } from '../../lib/utils';

const card = 'rounded-card bg-surface border border-line shadow-card p-4';
const label = 'text-xs font-bold uppercase tracking-wider text-ink-500';
const MAX = 1000;

export function TutorPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isMax, loading } = usePlanAccess();
  const userId = user?.id ?? '';
  const [lessons, setLessons] = useState(() => savedLessons(userId));
  const [lesson, setLesson] = useState<Lesson | null>(null);
  // The Exam Centre sends a missed question here, ready to ask.
  const sent = (useLocation().state as { question?: string } | null)?.question;
  const [text, setText] = useState(() => (sent ?? '').slice(0, MAX));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function ask(input: () => Promise<{ text: string; image?: string }>) {
    setBusy(true);
    setError(null);
    try {
      const made = await askTutor(await input());
      setLessons(rememberLesson(userId, made));
      setLesson(made);
      setText('');
    } catch (e) {
      // What was typed stays, so it can be sent again.
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function photo(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ''; // the same picture can be chosen again
    if (!file) return;
    void ask(async () => ({
      text,
      image: await shrinkPhoto(file).catch(() => {
        throw new Error('That picture could not be opened. Try a JPG or PNG.');
      }),
    }));
  }

  return (
    <AppShell title="Curi Tutor">
      <div className="py-5 w-full max-w-2xl mx-auto flex flex-col gap-5 font-ui">
        <button
          onClick={() => (lesson ? setLesson(null) : navigate('/talk'))}
          className="self-start flex items-center gap-1 text-sm font-semibold text-ink-500"
        >
          <ChevronLeft size={16} /> {lesson ? 'New question' : 'Talk with Curi'}
        </button>
        <div>
          <h1 className="font-display text-display font-bold text-ink-900 flex items-center gap-2 flex-wrap">
            {lesson?.subject || 'Curi Tutor'} <PlusBadge label="Max" />
          </h1>
          <p className="mt-1 text-sm text-ink-500 leading-6">
            {lesson ? 'Explained by AI, which can make mistakes. Check important answers with your book or teacher.' : 'Ask a question from any subject. Get it explained step by step, then try one yourself.'}
          </p>
        </div>

        {error && <p role="alert" className="rounded-control bg-ember-50 px-4 py-2.5 text-sm text-ink-900">{error}</p>}

        {loading ? (
          <Skeleton className="h-64 w-full" />
        ) : !isMax ? (
          <ProLock tier="max" text="Curi Tutor comes with Curi Max." />
        ) : busy ? (
          <div role="status" className="flex flex-col gap-3">
            <p className="text-sm text-ink-900">Working through your question. This can take a minute.</p>
            <Skeleton className="h-48 w-full" />
          </div>
        ) : lesson ? (
          <Explained lesson={lesson} />
        ) : (
          <>
            <div className={cn(card, 'flex flex-col gap-3')}>
              <AutoTextarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={MAX} aria-label="Your question" placeholder="For example: Solve 3x + 5 = 20" className="bg-paper" />
              <div className="flex items-center gap-2 flex-wrap">
                <Button onClick={() => ask(async () => ({ text }))} disabled={text.trim().length < 8}>Explain it</Button>
                <MicButton value={text} max={MAX} onChange={setText} />
                <label className="cursor-pointer inline-flex items-center gap-2 rounded-control border border-line-strong bg-paper px-4 py-2.5 text-sm font-semibold text-ink-900">
                  <Camera size={16} /> Photo
                  <input type="file" accept="image/*" onChange={photo} className="sr-only" />
                </label>
              </div>
              <p className="text-xs text-ink-500">20 questions a day for your family. Your question or photo is sent to our AI provider and is not saved by Curi.</p>
            </div>

            {lessons.length > 0 && (
              <div className="flex flex-col gap-3">
                <p className={label}>Recent questions on this device</p>
                {lessons.map((l, i) => (
                  <button key={i} onClick={() => setLesson(l)} className={cn(card, 'flex items-center justify-between gap-3 text-left')}>
                    <span className="min-w-0">
                      <span className={label}>{l.subject}</span>
                      <span className="block truncate text-sm font-semibold text-ink-900">{l.question}</span>
                    </span>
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

function Explained({ lesson }: { lesson: Lesson }) {
  const [chosen, setChosen] = useState<string>();
  const p = lesson.practice;

  return (
    <>
      <p className={cn(card, 'text-sm font-semibold text-ink-900 leading-6 whitespace-pre-wrap')}>{lesson.question}</p>
      <ol className="flex flex-col gap-3" aria-label="Steps">
        {lesson.steps.map((step, i) => (
          <li key={i} className={cn(card, 'text-sm text-ink-900 leading-7 whitespace-pre-wrap')}>
            <span className={cn(label, 'block')}>Step {i + 1}</span>
            {step}
          </li>
        ))}
      </ol>
      <p className="rounded-card bg-moss-50 border border-moss-600/20 p-4 text-sm font-semibold text-ink-900">Answer: {lesson.answer}</p>
      {p && (
        <QuestionCard
          row={[p.question, p.answer, p.wrong[0], p.wrong[1], p.wrong[2], p.why]}
          heading="Now you try"
          chosen={chosen}
          reveal
          onChoose={setChosen}
        />
      )}
    </>
  );
}
