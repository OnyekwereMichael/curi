import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Lock } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { PlusBadge } from '../../components/PlusBadge';
import { QuestionCard } from '../../components/QuestionCard';
import { Button } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { useAuth } from '../../contexts/AuthContext';
import { ProLock } from '../../components/ProLock';
import { usePlanAccess } from '../../hooks/usePlanAccess';
import { useSyncedProgress } from '../../hooks/useSyncedProgress';
import { mergeJamb } from '../../lib/sync/merge';
import { paper, PAPER_MINUTES, practiceSet, TOPICS, type Item, type Topic, type TopicKey } from '../../lib/jamb/content';
import { byTopic, certificateNeeds, percent, readJamb, saveJamb, weakest, type JambProgress, type Score } from '../../lib/jamb/progress';
import { lagosDate } from '../../lib/goals/progress';
import { downloadCertificate } from './certificate';
import { shuffled } from '../../lib/shuffle';
import { cn } from '../../lib/utils';

const card = 'rounded-card bg-surface border border-line shadow-card p-4';
const label = 'text-xs font-bold uppercase tracking-wider text-ink-500';
const row = cn(card, 'w-full flex items-center justify-between gap-3 text-left');
const titleOf = (key: TopicKey) => TOPICS.find((t) => t.key === key)!.title;

type View = { at: 'home' } | { at: 'lesson'; topic: Topic } | { at: 'paper'; items: Item[] } | { at: 'result'; items: Item[]; answers: (string | undefined)[] };

export function JambPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isPro, loading } = usePlanAccess();
  const [progress, keep, ready] = useSyncedProgress(user?.id ?? '', 'jamb', readJamb, saveJamb, mergeJamb);
  // My Study Plan links straight to a topic.
  const linked = (useLocation().state as { topic?: TopicKey } | null)?.topic;
  const asked = TOPICS.find((t) => t.key === linked);
  const [view, setView] = useState<View>(asked ? { at: 'lesson', topic: asked } : { at: 'home' });

  function submit(items: Item[], answers: (string | undefined)[]) {
    const topics = byTopic(items, answers);
    const right = items.filter((item, i) => answers[i] === item.row[1]).length;
    keep({ ...progress, papers: [...progress.papers, { date: lagosDate(), right, of: items.length, topics }].slice(-20) });
    setView({ at: 'result', items, answers });
    window.scrollTo(0, 0);
  }

  function practised(topic: TopicKey, score: Score) {
    keep({ ...progress, practice: { ...progress.practice, [topic]: { ...score, sets: (progress.practice[topic]?.sets ?? 0) + 1, on: lagosDate() } } });
  }

  return (
    <AppShell title="JAMB Use of English">
      <div className="py-5 w-full max-w-2xl mx-auto flex flex-col gap-5 font-ui">
        <button
          onClick={() => {
            if (view.at === 'paper' && !window.confirm('Leave the paper? Your answers will be lost.')) return;
            if (view.at === 'home') navigate('/talk');
            else setView({ at: 'home' });
          }}
          className="self-start flex items-center gap-1 text-sm font-semibold text-ink-500"
        >
          <ChevronLeft size={16} /> {view.at === 'home' ? 'Talk with Curi' : 'JAMB prep'}
        </button>
        <div>
          <h1 className="font-display text-display font-bold text-ink-900 flex items-center gap-2 flex-wrap">
            JAMB Use of English <PlusBadge label="Pro" />
          </h1>
          <p className="mt-1 text-sm text-ink-500 leading-6">Lessons, practice and timed papers. These are Curi's own questions, not past JAMB papers.</p>
        </div>

        {loading || !ready ? (
          <Skeleton className="h-64 w-full" />
        ) : view.at === 'lesson' ? (
          <Lesson key={view.topic.key} topic={view.topic} attempt={progress.practice[view.topic.key]?.sets ?? 0} onFinish={(s) => practised(view.topic.key, s)} />
        ) : view.at === 'paper' ? (
          <Paper items={view.items} onSubmit={(answers) => submit(view.items, answers)} />
        ) : view.at === 'result' ? (
          <Result items={view.items} answers={view.answers} onStudy={(key) => setView({ at: 'lesson', topic: TOPICS.find((t) => t.key === key)! })} />
        ) : (
          <Home
            progress={progress}
            isPro={isPro}
            name={String(user?.user_metadata?.full_name ?? user?.user_metadata?.name ?? '')}
            onLesson={(topic) => setView({ at: 'lesson', topic })}
            onPaper={() => setView({ at: 'paper', items: paper(progress.papers.length) })}
          />
        )}
      </div>
    </AppShell>
  );
}

function Home({ progress, isPro, name, onLesson, onPaper }: {
  progress: JambProgress;
  isPro: boolean;
  name: string;
  onLesson: (topic: Topic) => void;
  onPaper: () => void;
}) {
  const last = progress.papers.at(-1);
  const weak = last && weakest(last.topics);
  const needs = certificateNeeds(progress);
  const best = progress.papers.reduce((top, p) => Math.max(top, percent(p)), 0);
  const [certName, setCertName] = useState(name);

  return (
    <>
      {!isPro && <ProLock text="The first lesson is free. The rest comes with Curi Pro." />}

      {last && (
        <div className={card}>
          <p className={label}>Your report</p>
          <p className="mt-1 text-sm text-ink-900">
            Last paper {last.right}/{last.of} ({percent(last)}%). Best {best}%.
          </p>
          {weak && <p className="text-sm font-semibold text-ink-900">Work on: {titleOf(weak)}.</p>}
        </div>
      )}

      <button onClick={onPaper} disabled={!isPro} className={cn(row, 'disabled:opacity-60')}>
        <span>
          <span className="block text-sm font-bold text-ink-900">Timed practice paper</span>
          <span className="block text-xs text-ink-500">40 questions in {PAPER_MINUTES} minutes, marked at the end.</span>
        </span>
        {isPro ? <ChevronRight size={18} /> : <Lock size={16} />}
      </button>

      <div className="flex flex-col gap-3">
        <p className={label}>Lessons and practice</p>
        <ul className="flex flex-col gap-3">
          {TOPICS.map((topic, i) => {
            const done = progress.practice[topic.key];
            const open = isPro || i === 0;
            return (
              <li key={topic.key}>
                <button onClick={() => onLesson(topic)} disabled={!open} className={cn(row, 'disabled:opacity-60')}>
                  <span>
                    <span className="block text-sm font-bold text-ink-900">{topic.title}</span>
                    <span className="block text-xs text-ink-500">{done ? `Last practice ${done.right}/${done.of}` : 'Not practised yet'}</span>
                  </span>
                  {open ? <ChevronRight size={18} /> : <Lock size={16} />}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {isPro && (
        <div className={cn(card, 'flex flex-col gap-2')} aria-label="Certificate">
          <p className={label}>Certificate</p>
          {needs.length ? (
            <ul className="text-sm text-ink-900 list-disc pl-5">
              {needs.map((n) => <li key={n}>{n}</li>)}
            </ul>
          ) : (
            <>
              <label className="text-sm text-ink-900" htmlFor="cert-name">Name on your certificate</label>
              <input
                id="cert-name"
                value={certName}
                onChange={(e) => setCertName(e.target.value)}
                maxLength={40}
                className="rounded-control border border-line-strong bg-paper px-3 py-2 text-sm text-ink-900"
              />
              <Button onClick={() => downloadCertificate(certName.trim(), best, lagosDate())} disabled={!certName.trim()} className="self-start">
                Download certificate
              </Button>
              <p className="text-xs text-ink-500">It shows you finished Curi's practice. It is not an official JAMB result.</p>
            </>
          )}
        </div>
      )}
    </>
  );
}

function Passage({ text }: { text: string }) {
  return <p className="rounded-card border border-dashed border-line-strong bg-paper p-4 text-sm text-ink-900 leading-7">{text}</p>;
}

/** The topic's short lesson, then a practice set with each answer explained at once. */
function Lesson({ topic, attempt, onFinish }: { topic: Topic; attempt: number; onFinish: (score: Score) => void }) {
  const [set, setSet] = useState(attempt);
  const [items, setItems] = useState<Item[] | null>(null);
  const [answers, setAnswers] = useState<string[]>([]);
  const [at, setAt] = useState(0);
  const done = !!items && at === items.length;
  const right = items?.filter((item, i) => answers[i] === item.row[1]).length ?? 0;

  function next() {
    if (at + 1 === items!.length) onFinish({ right, of: items!.length });
    setAt(at + 1);
  }

  function start() {
    setItems(practiceSet(topic.key, set));
    setSet(set + 1);
    setAnswers([]);
    setAt(0);
  }

  if (!items || done) {
    return (
      <div className={cn(card, 'flex flex-col items-start gap-3')}>
        {done && <p className="font-display text-display font-bold text-ink-900 tabular-nums">{right}/{items.length}</p>}
        <p className="text-sm font-bold text-ink-900">{topic.title}</p>
        <ul className="list-disc pl-5 text-sm text-ink-900 leading-6">
          {topic.lesson.map((point) => <li key={point}>{point}</li>)}
        </ul>
        <Button onClick={start}>{done ? 'Practise another set' : 'Start practice'}</Button>
      </div>
    );
  }

  const item = items[at];
  return (
    <>
      {item.passage && <Passage text={item.passage} />}
      <QuestionCard
        key={at}
        row={item.row}
        heading={`${at + 1} of ${items.length} · ${topic.title}`}
        chosen={answers[at]}
        reveal
        onChoose={(option) => setAnswers((a) => Object.assign([...a], { [at]: option }))}
      >
        {answers[at] !== undefined && (
          <Button onClick={next} className="self-start">{at + 1 === items.length ? 'See my score' : 'Next'}</Button>
        )}
      </QuestionCard>
    </>
  );
}

/** A timed paper: answers can be changed until it is handed in or time runs out. */
function Paper({ items, onSubmit }: { items: Item[]; onSubmit: (answers: (string | undefined)[]) => void }) {
  const [answers, setAnswers] = useState<(string | undefined)[]>(() => Array(items.length).fill(undefined));
  const [at, setAt] = useState(0);
  // Counted from a fixed end time, so a sleeping phone or background tab cannot stretch it.
  const [endsAt] = useState(() => Date.now() + PAPER_MINUTES * 60_000);
  const [left, setLeft] = useState(PAPER_MINUTES * 60);
  const [orders] = useState(() => items.map((item) => shuffled(item.row.slice(1, 5))));
  const unanswered = answers.filter((a) => a === undefined).length;

  useEffect(() => {
    const timer = setInterval(() => setLeft(Math.max(0, Math.round((endsAt - Date.now()) / 1000))), 500);
    return () => clearInterval(timer);
  }, [endsAt]);

  useEffect(() => {
    if (left === 0) onSubmit(answers);
    // Hand in once, when the clock reaches zero.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left]);

  function handIn() {
    if (unanswered && !window.confirm(`${unanswered} questions are unanswered. Hand in anyway?`)) return;
    onSubmit(answers);
  }

  const item = items[at];
  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-bold text-ink-900 tabular-nums" role="timer">
          {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')} left
        </p>
        <Button variant="secondary" onClick={handIn}>Hand in</Button>
      </div>

      {item.passage && <Passage text={item.passage} />}
      <QuestionCard
        key={at}
        row={item.row}
        options={orders[at]}
        heading={`${at + 1} of ${items.length} · ${titleOf(item.topic)}`}
        chosen={answers[at]}
        reveal={false}
        onChoose={(option) => setAnswers((a) => a.map((v, i) => (i === at ? option : v)))}
      >
        <div className="flex justify-between gap-2">
          <Button variant="secondary" onClick={() => setAt(at - 1)} disabled={at === 0}>Back</Button>
          <Button onClick={() => setAt(at + 1)} disabled={at === items.length - 1}>Next</Button>
        </div>
      </QuestionCard>

      <div className="flex flex-wrap gap-1.5" aria-label="Jump to a question">
        {items.map((_, i) => (
          <button
            key={i}
            onClick={() => setAt(i)}
            aria-label={`Question ${i + 1}${answers[i] === undefined ? ', unanswered' : ''}`}
            aria-current={i === at}
            className={cn(
              'h-9 w-9 rounded-control border text-xs font-semibold text-ink-900 tabular-nums',
              i === at ? 'border-ember-500' : 'border-line',
              answers[i] === undefined ? 'bg-surface' : 'bg-ember-50',
            )}
          >
            {i + 1}
          </button>
        ))}
      </div>
    </>
  );
}

function Result({ items, answers, onStudy }: { items: Item[]; answers: (string | undefined)[]; onStudy: (key: TopicKey) => void }) {
  const topics = byTopic(items, answers);
  const weak = weakest(topics);
  const right = items.filter((item, i) => answers[i] === item.row[1]).length;

  return (
    <>
      <div className={cn(card, 'flex flex-col gap-3')} aria-label="Your result">
        <p className="font-display text-display font-bold text-ink-900 tabular-nums">
          {right}/{items.length} <span className="text-base text-ink-500">({percent({ right, of: items.length })}%)</span>
        </p>
        <ul className="flex flex-col gap-1">
          {TOPICS.filter((t) => topics[t.key]).map((t) => (
            <li key={t.key} className="flex justify-between text-sm text-ink-900">
              <span>{t.title}</span>
              <span className="tabular-nums">{topics[t.key]!.right}/{topics[t.key]!.of}</span>
            </li>
          ))}
        </ul>
        {weak && <Button onClick={() => onStudy(weak)} className="self-start">Study {titleOf(weak)}</Button>}
      </div>

      <p className={label}>Every answer explained</p>
      {items.map((item, i) => (
        <div key={i} className="flex flex-col gap-2">
          {item.passage && item.passage !== items[i - 1]?.passage && <Passage text={item.passage} />}
          {/* An unanswered question is shown with its answer too. */}
          <QuestionCard row={item.row} heading={`${i + 1}${answers[i] === undefined ? ' · not answered' : ''}`} chosen={answers[i] ?? ''} reveal onChoose={() => {}} />
        </div>
      ))}
    </>
  );
}
