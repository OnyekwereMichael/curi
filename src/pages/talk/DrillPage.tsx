import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { PlusRow } from '../../components/PlusRow';
import { QuestionCard } from '../../components/QuestionCard';
import { Button } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { useAuth } from '../../contexts/AuthContext';
import { usePlanAccess } from '../../hooks/usePlanAccess';
import { KINDS, todaysDrill, weekStart, type Question } from '../../lib/exam/drill';
import { lagosDate } from '../../lib/goals/progress';
import { cn } from '../../lib/utils';
import { getDrillResults, saveDrillResult, type DrillResult } from '../../services/drill';
import { card, ShareButton } from './DailyPage';


interface Answer {
  question: Question;
  chosen: string;
}

const isRight = (a: Answer) => a.chosen === a.question.row[1];

export function DrillPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { access, loading } = usePlanAccess();
  const [week, setWeek] = useState<DrillResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [finished, setFinished] = useState<Answer[] | null>(null);
  const [unsaved, setUnsaved] = useState<DrillResult | null>(null);
  const [today] = useState(() => lagosDate());

  const load = useCallback(() => {
    if (!user) return;
    setError(null);
    getDrillResults(user.id, weekStart(today)).then(setWeek, (e: Error) => setError(e.message));
  }, [user, today]);

  useEffect(load, [load]);

  async function save(result: DrillResult) {
    setError(null);
    try {
      await saveDrillResult(result);
      setUnsaved(null);
      setWeek((list) => (list?.some((r) => r.day === result.day) ? list : [...(list ?? []), result]));
    } catch (e) {
      setUnsaved(result);
      setError((e as Error).message);
    }
  }

  function finish(answers: Answer[]) {
    setQuestions(null);
    setFinished(answers);
    void save({ day: today, score: answers.filter(isRight).length, total: answers.length });
  }

  const done = week?.find((r) => r.day === today);
  // While developing, the day's drill can be taken again to try it out.
  const canStart = !!week && (import.meta.env.DEV || (!done && (access.active || week.length === 0)));
  const weekScore = week?.reduce((sum, r) => sum + r.score, 0) ?? 0;
  const weekTotal = week?.reduce((sum, r) => sum + r.total, 0) ?? 0;

  return (
    <AppShell title="Exam Drill">
      <div className="py-5 w-full max-w-2xl mx-auto flex flex-col gap-5 font-ui">
        <button onClick={() => navigate('/talk')} className="self-start flex items-center gap-1 text-sm font-semibold text-ink-500">
          <ChevronLeft size={16} /> Talk with Curi
        </button>
        <div>
          <h1 className="font-display text-display font-bold text-ink-900">Exam Drill</h1>
          <p className="mt-1 text-sm text-ink-500 leading-6">
            Ten English questions of the kind JAMB, WAEC and aptitude tests ask, each one explained.
          </p>
        </div>

        {error && (
          <div role="alert" className="flex items-center justify-between gap-3 rounded-control bg-ember-50 px-4 py-2.5 text-sm text-ink-900">
            {error}
            <Button variant="secondary" onClick={() => (unsaved ? save(unsaved) : load())}>Try again</Button>
          </div>
        )}

        {loading || !week ? (
          !error && <Skeleton className="h-64 w-full" />
        ) : questions ? (
          <Quiz questions={questions} onDone={finish} />
        ) : (
          <>
            {finished ? (
              <Results answers={finished} />
            ) : (
              <div className={cn(card, 'flex flex-col items-start gap-3')}>
                {done ? (
                  <>
                    <p className="font-display text-display font-bold text-ink-900 tabular-nums">{done.score}/{done.total}</p>
                    <p className="text-sm text-ink-900">Today's drill is done. There are ten new questions tomorrow.</p>
                  </>
                ) : (
                  <p className="text-sm text-ink-900">
                    {canStart ? "Today's ten are ready. No timer, take your time." : "You've had your free drill for this week."}
                  </p>
                )}
                {canStart && (
                  <Button onClick={() => setQuestions(todaysDrill())}>{done ? 'Take it again (testing)' : 'Start drill'}</Button>
                )}
              </div>
            )}

            {weekTotal > 0 && (
              <p className="text-sm font-semibold text-ink-900">
                This week: {weekScore}/{weekTotal} over {week.length} {week.length === 1 ? 'day' : 'days'}.
              </p>
            )}

            {!access.active && <PlusRow title="Drill every day" body="Free members get one drill a week." />}
          </>
        )}
      </div>
    </AppShell>
  );
}

function Quiz({ questions, onDone }: { questions: Question[]; onDone: (answers: Answer[]) => void }) {
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [chosen, setChosen] = useState<string | null>(null);
  const question = questions[answers.length];

  function next() {
    const all = [...answers, { question, chosen: chosen! }];
    setChosen(null);
    if (all.length === questions.length) onDone(all);
    else setAnswers(all);
  }

  const kind = KINDS.find((k) => k.kind === question.kind)!;
  return (
    <QuestionCard
      key={question.row[0]}
      row={question.row}
      heading={`${answers.length + 1} of ${questions.length} · ${kind.label}`}
      hint={kind.ask}
      chosen={chosen ?? undefined}
      onChoose={setChosen}
      reveal
    >
      {chosen && (
        <Button onClick={next} className="self-start">
          {answers.length + 1 === questions.length ? 'See my score' : 'Next'}
        </Button>
      )}
    </QuestionCard>
  );
}

function Results({ answers }: { answers: Answer[] }) {
  const score = answers.filter(isRight).length;

  return (
    <div className={cn(card, 'flex flex-col gap-3')} aria-label="Your result">
      <p className="font-display text-display font-bold text-ink-900 tabular-nums">{score}/{answers.length}</p>
      <ul className="flex flex-col gap-1">
        {KINDS.map(({ kind, label: name }) => {
          const of = answers.filter((a) => a.question.kind === kind);
          return (
            <li key={kind} className="flex justify-between text-sm text-ink-900">
              <span>{name}</span>
              <span className="tabular-nums">{of.filter(isRight).length}/{of.length}</span>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap gap-2">
        <ShareButton text={`I scored ${score}/${answers.length} on today's Curi Exam Drill. Can you beat it?`} />
      </div>
    </div>
  );
}
