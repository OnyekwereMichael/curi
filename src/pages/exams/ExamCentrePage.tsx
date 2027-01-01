import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { PlusBadge } from '../../components/PlusBadge';
import { ProLock } from '../../components/ProLock';
import { QuestionCard } from '../../components/QuestionCard';
import { Button } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { useAuth } from '../../contexts/AuthContext';
import { usePlanAccess } from '../../hooks/usePlanAccess';
import { useSyncedProgress } from '../../hooks/useSyncedProgress';
import {
  mark, MINUTES_PER_SUBJECT, MOST_SUBJECTS, newAttempt, PER_SUBJECT, readAttempt, readResults, saveAttempt, saveResults,
  subjectName, SUBJECTS, type Attempt, type Result, type SubjectKey,
} from '../../lib/examCentre/paper';
import { mergeExams } from '../../lib/sync/merge';
import { cn } from '../../lib/utils';

const card = 'rounded-card bg-surface border border-line shadow-card p-4';
const label = 'text-xs font-bold uppercase tracking-wider text-ink-500';
const chip = (on: boolean) => cn('rounded-control border px-4 py-2 text-sm font-semibold text-ink-900', on ? 'bg-ember-50 border-ember-500' : 'bg-surface border-line');

const total = (r: Result) => Object.values(r.subjects).reduce((sum, t) => ({ right: sum.right + t.right, of: sum.of + t.of }), { right: 0, of: 0 });
const percent = (right: number, of: number) => (of ? Math.round((right / of) * 100) : 0);

export function ExamCentrePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isMax, loading } = usePlanAccess();
  const userId = user?.id ?? '';
  const [attempt, setAttempt] = useState(() => readAttempt(userId));
  const [results, keep, ready] = useSyncedProgress(userId, 'exams', readResults, saveResults, mergeExams);
  const [params, setParams] = useSearchParams();
  const sitting = !!attempt && !attempt.finishedAt;
  const showResult = !!attempt?.finishedAt && params.get('view') === 'result';

  function update(next: Attempt) {
    setAttempt(next);
    saveAttempt(userId, next);
  }

  function finish(done: Attempt) {
    const closed = { ...done, finishedAt: Math.min(Date.now(), done.endsAt) };
    update(closed);
    keep(mergeExams(results, [mark(closed)]));
    setParams({ view: 'result' });
    window.scrollTo(0, 0);
  }

  return (
    <AppShell title="Exam Centre">
      <div className="py-5 w-full max-w-2xl mx-auto flex flex-col gap-5 font-ui">
        <button
          onClick={() => (showResult ? setParams({}) : navigate('/talk'))}
          className="self-start flex items-center gap-1 text-sm font-semibold text-ink-500"
        >
          <ChevronLeft size={16} /> {showResult ? 'Exam Centre' : 'Talk with Curi'}
        </button>
        <div>
          <h1 className="font-display text-display font-bold text-ink-900 flex items-center gap-2 flex-wrap">
            Exam Centre <PlusBadge label="Max" />
          </h1>
          {!sitting && !showResult && (
            <p className="mt-1 text-sm text-ink-500 leading-6">
              Timed practice papers like the real thing: {PER_SUBJECT} questions and {MINUTES_PER_SUBJECT} minutes for each subject. These are Curi's own questions, not past JAMB papers.
            </p>
          )}
        </div>

        {loading || !ready ? (
          <Skeleton className="h-64 w-full" />
        ) : !isMax ? (
          <ProLock tier="max" text="The Exam Centre comes with Curi Max." />
        ) : sitting ? (
          <Paper attempt={attempt} onChange={update} onFinish={finish} />
        ) : showResult ? (
          <Marked attempt={attempt!} />
        ) : (
          <>
            <Setup onStart={(keys) => update(newAttempt(keys))} />
            {attempt && (
              <Button variant="secondary" onClick={() => setParams({ view: 'result' })}>Go over your last paper</Button>
            )}
            {results.length > 0 && (
              <div className="flex flex-col gap-3">
                <p className={label}>Your results</p>
                {results.map((r) => (
                  <div key={r.at} className={cn(card, 'flex items-center justify-between gap-3')}>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-ink-900">{(Object.keys(r.subjects) as SubjectKey[]).map(subjectName).join(', ')}</span>
                      <span className="block text-xs text-ink-500">{new Date(r.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}</span>
                    </span>
                    <span className="font-display text-title font-bold text-ink-900 tabular-nums">{percent(total(r).right, total(r).of)}%</span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}

function Setup({ onStart }: { onStart: (keys: SubjectKey[]) => void }) {
  const [picked, setPicked] = useState<SubjectKey[]>([]);
  const toggle = (key: SubjectKey) =>
    setPicked((all) => (all.includes(key) ? all.filter((k) => k !== key) : all.length < MOST_SUBJECTS ? [...all, key] : all));

  return (
    <div className={cn(card, 'flex flex-col gap-3')}>
      <p className={label}>Pick up to {MOST_SUBJECTS} subjects</p>
      <div className="flex flex-wrap gap-2">
        {SUBJECTS.map((s) => (
          <button key={s.key} aria-pressed={picked.includes(s.key)} onClick={() => toggle(s.key)} className={chip(picked.includes(s.key))}>
            {s.name}
          </button>
        ))}
      </div>
      <p className="text-xs text-ink-500">
        {picked.length ? `${picked.length * PER_SUBJECT} questions in ${picked.length * MINUTES_PER_SUBJECT} minutes. ` : ''}
        The clock keeps running if you leave.
      </p>
      <Button onClick={() => onStart(picked)} disabled={!picked.length} className="self-start">Start the paper</Button>
    </div>
  );
}

function Paper({ attempt, onChange, onFinish }: { attempt: Attempt; onChange: (a: Attempt) => void; onFinish: (a: Attempt) => void }) {
  const { questions, answers, endsAt } = attempt;
  const [at, setAt] = useState(0);
  const seconds = useCallback(() => Math.max(0, Math.round((endsAt - Date.now()) / 1000)), [endsAt]);
  const [left, setLeft] = useState(seconds);
  const q = questions[at];
  const subjects = [...new Set(questions.map((x) => x.subject))];

  useEffect(() => {
    const timer = setInterval(() => setLeft(seconds()), 500);
    return () => clearInterval(timer);
  }, [seconds]);

  useEffect(() => {
    // Also covers a paper whose time ran out while the app was closed.
    if (left === 0) onFinish(attempt);
    // Hand in once, when the clock reaches zero.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left]);

  function handIn() {
    const unanswered = answers.filter((a) => a === null).length;
    if (unanswered && !window.confirm(`${unanswered} questions are unanswered. Hand in anyway?`)) return;
    onFinish(attempt);
  }

  const clock = `${Math.floor(left / 3600) ? `${Math.floor(left / 3600)}:` : ''}${String(Math.floor(left / 60) % 60).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-bold text-ink-900 tabular-nums" role="timer">{clock} left</p>
        <Button variant="secondary" onClick={handIn}>Hand in</Button>
      </div>
      {subjects.length > 1 && (
        <div className="flex flex-wrap gap-2" aria-label="Subjects">
          {subjects.map((key) => (
            <button key={key} aria-pressed={key === q.subject} onClick={() => setAt(questions.findIndex((x) => x.subject === key))} className={chip(key === q.subject)}>
              {subjectName(key)}
            </button>
          ))}
        </div>
      )}
      <QuestionCard
        key={at}
        row={q.row}
        options={q.options}
        heading={`${at + 1} of ${questions.length} · ${subjectName(q.subject)}`}
        hint={q.subject !== 'english' ? undefined : q.topic === 'Similar meanings' ? 'Choose the word closest in meaning to the one in capitals.' : q.topic === 'Opposites' ? 'Choose the opposite of the word in capitals.' : undefined}
        chosen={answers[at] ?? undefined}
        reveal={false}
        onChoose={(option) => onChange({ ...attempt, answers: answers.map((v, i) => (i === at ? option : v)) })}
      >
        <div className="flex justify-between gap-2">
          <Button variant="secondary" onClick={() => setAt(at - 1)} disabled={at === 0}>Back</Button>
          <Button onClick={() => setAt(at + 1)} disabled={at === questions.length - 1}>Next</Button>
        </div>
      </QuestionCard>
      <div className="flex flex-wrap gap-1.5" aria-label="Jump to a question">
        {questions.map((x, i) =>
          x.subject !== q.subject ? null : (
            <button
              key={i}
              onClick={() => setAt(i)}
              aria-label={`Question ${i + 1}${answers[i] === null ? ', unanswered' : ''}`}
              aria-current={i === at}
              className={cn('h-9 w-9 rounded-control border text-xs font-semibold text-ink-900 tabular-nums', i === at ? 'border-ember-500' : 'border-line', answers[i] === null ? 'bg-surface' : 'bg-ember-50')}
            >
              {i + 1}
            </button>
          ),
        )}
      </div>
    </>
  );
}

function Marked({ attempt }: { attempt: Attempt }) {
  const navigate = useNavigate();
  const result = mark(attempt);
  const score = total(result);
  const missed = attempt.questions.flatMap((q, i) => (attempt.answers[i] === q.row[1] ? [] : [{ q, given: attempt.answers[i] }]));

  return (
    <>
      <div className={cn(card, 'flex flex-col gap-3')} aria-label="Your result">
        <p className="font-display text-display font-bold text-ink-900 tabular-nums">
          {score.right}/{score.of} <span className="text-base text-ink-500">({percent(score.right, score.of)}%)</span>
        </p>
        <ul className="flex flex-col gap-1">
          {(Object.keys(result.subjects) as SubjectKey[]).map((key) => (
            <li key={key} className="flex justify-between text-sm text-ink-900">
              <span>{subjectName(key)}</span>
              <span className="tabular-nums">{result.subjects[key]!.right}/{result.subjects[key]!.of}</span>
            </li>
          ))}
        </ul>
      </div>

      {result.weak.length > 0 && (
        <div className={cn(card, 'flex flex-col gap-1')}>
          <p className={label}>Work on these</p>
          {result.weak.map((w) => (
            <p key={w.subject + w.topic} className="flex justify-between gap-3 text-sm text-ink-900">
              <span>{subjectName(w.subject)}: {w.topic}</span>
              <span className="tabular-nums">{w.right}/{w.of}</span>
            </p>
          ))}
        </div>
      )}

      {missed.length > 0 && <p className={label}>What you missed</p>}
      {missed.map(({ q, given }) => (
        <div key={q.row[0]} className={cn(card, 'flex flex-col gap-2 text-sm leading-6')}>
          <p className={label}>{subjectName(q.subject)} · {q.topic}</p>
          <p className="font-semibold text-ink-900">{q.row[0]}</p>
          <p className="text-ink-500">{given === null ? 'Not answered.' : `You chose: ${given}`}</p>
          <p className="text-moss-600 font-semibold">Answer: {q.row[1]}</p>
          <p className="text-xs text-ink-500">{q.row[5]}</p>
          <button
            onClick={() => navigate('/tutor', { state: { question: `${subjectName(q.subject)}, ${q.topic}. ${q.row[0]} The answer is "${q.row[1]}". Why?` } })}
            className="self-start text-sm font-semibold text-ember-600"
          >
            Explain with Curi Tutor
          </button>
        </div>
      ))}
    </>
  );
}
