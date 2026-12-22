import { useRef, useState } from 'react';
import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { Otter } from '../../components/Otter';
import { Button } from '../../components/ui/Button';
import { QuizQuestionCard } from '../../components/QuizQuestionCard';
import { startReviewQuiz, answerQuiz, type QuizQuestion, type QuizResult, type ReviewFilter } from '../../services/quiz';
import { syncXpAndNotify } from '../../services/xp';
import { fetchReviewOverview, whenLabel } from '../../services/review';
import '../../components/page-skin.css';
import '../../components/home/home.css';
import { pop, spinIn } from '../../components/flow/variants';
import { scene, word as rising } from '../../components/home/variants';
import { CountIn } from '../../components/home/CountIn';
import { usePrefersReducedMotion } from '../../lib/useReducedMotionPref';

type Stage = 'loading' | 'nothing' | 'error' | 'intro' | 'asking' | 'done';

/** Spaced-repetition session: the server picks the due words, grades each answer and schedules the next review. */
export function ReviewSessionPage() {
  const navigate = useNavigate();
  const reduceMotion = usePrefersReducedMotion();
  const [params] = useSearchParams();
  const raw = params.get('filter');
  const filter: ReviewFilter = raw === 'word' || raw === 'fact' ? raw : 'all';
  const noun = filter === 'fact' ? 'fact' : filter === 'word' ? 'word' : 'item';
  const [stage, setStage] = useState<Stage>('loading');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [result, setResult] = useState<QuizResult | null>(null);
  const sessionId = useRef<string | null>(null);
  const finalResult = useRef<QuizResult | null>(null);
  // When the next review comes due, so "nothing due" and "done" can say when to come back.
  const [nextDueAt, setNextDueAt] = useState<string | null>(null);
  const loadNextDue = () => fetchReviewOverview().then((o) => setNextDueAt(o?.nextDueAt ?? null));

  useEffect(() => {
    startReviewQuiz(filter)
      .then((s) => {
        sessionId.current = s.session_id;
        setQuestions(s.questions);
        setIndex(s.answered);
        setStage(s.answered > 0 ? 'asking' : 'intro');
      })
      .catch((e) => {
        console.error('startQuiz(review) failed', e);
        // "Nothing to quiz" is a normal empty state; anything else (network, signed out) is a real error.
        const msg = e instanceof Error ? e.message : '';
        if (/nothing to quiz|already done/i.test(msg)) {
          loadNextDue();
          setStage('nothing');
        } else {
          setStage('error');
        }
      });
  }, [filter]);

  async function grade(option: string) {
    const graded = await answerQuiz(sessionId.current!, questions[index].idx, option, questions[index].token);
    if (graded.done) finalResult.current = graded.result;
    return { correct: graded.correct, correctAnswer: graded.correct_answer, explanation: graded.explanation };
  }

  function handleAnswered(wasCorrect: boolean) {
    if (wasCorrect) setCorrect((c) => c + 1);
    if (index + 1 >= questions.length) {
      setResult(finalResult.current);
      setStage('done');
      syncXpAndNotify();
      loadNextDue();
    } else {
      setIndex((i) => i + 1);
    }
  }

  return (
    <AppShell title="Review">
      <MotionConfig reducedMotion={reduceMotion ? 'always' : 'never'}>
      <div className={`page-skin py-5 max-w-md mx-auto w-full flex flex-col gap-5 min-h-[70vh] home-page${reduceMotion ? '' : ' home-motion'}`}>
        {stage === 'asking' && (
          <motion.div className="flex items-center gap-3" initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }}>
            <button onClick={() => navigate('/collection')} aria-label="Close" className="text-ink-500 hover:text-ink-900">
              <X size={20} />
            </button>
            <div className="ps-progress flex-1 h-1.5 rounded-full bg-ink-900/10 overflow-hidden">
              <div
                className="ps-progress-fill h-full bg-gold-500 rounded-full transition-all duration-300"
                style={{ width: `${(index / questions.length) * 100}%` }}
              />
            </div>
            <span className="text-xs text-ink-500 font-ui flex-shrink-0">
              {index + 1}/{questions.length}
            </span>
          </motion.div>
        )}

        {/* Each stage turns away and the next turns in, so the session reads as one flow. */}
        <AnimatePresence mode="wait">
        <motion.div key={stage} variants={scene} initial="hidden" animate="show" exit="exit" className="flex-1 flex flex-col">
        {stage === 'loading' && (
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-3">
            <motion.div variants={spinIn}>
              <Otter mood="thinking" size={72} breathe />
            </motion.div>
            <motion.p variants={rising} className="text-sm text-ink-500">Getting your review ready…</motion.p>
          </div>
        )}

        {stage === 'nothing' && (
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-3">
            <motion.div variants={spinIn}>
              <Otter mood="sleepy" size={88} />
            </motion.div>
            <motion.h1 variants={rising} className="font-display text-title font-bold text-ink-900">All caught up</motion.h1>
            <motion.p variants={rising} className="text-sm text-ink-500 max-w-xs leading-6">
              {nextDueAt
                ? `Nothing is due right now. Your next review is ${whenLabel(nextDueAt)}.`
                : 'Nothing is due right now. Save a few more words or facts to build your review.'}
            </motion.p>
            <motion.div variants={pop} className="w-full flex justify-center [&>*]:max-w-full" whileTap={{ scale: 0.95 }}>
              <Button onClick={() => navigate('/collection')} className="mt-2">
                Back to Review
              </Button>
            </motion.div>
          </div>
        )}

        {stage === 'error' && (
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-3">
            <motion.div variants={spinIn}>
              <Otter mood="supportive" size={88} />
            </motion.div>
            <motion.h1 variants={rising} className="font-display text-title font-bold text-ink-900">Couldn't start your review</motion.h1>
            <motion.p variants={rising} className="text-sm text-ink-500 max-w-xs">Check your connection and try again.</motion.p>
            <motion.div variants={pop} className="w-full flex justify-center [&>*]:max-w-full" whileTap={{ scale: 0.95 }}>
              <Button onClick={() => window.location.reload()} className="mt-2">
                Try again
              </Button>
            </motion.div>
            <motion.div variants={pop} className="w-full flex justify-center [&>*]:max-w-full" whileTap={{ scale: 0.95 }}>
              <button onClick={() => navigate('/collection')} className="text-sm text-ink-500 hover:text-ink-900 font-ui">
                Back to Review
              </button>
            </motion.div>
          </div>
        )}

        {stage === 'intro' && (
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-4">
            <motion.div variants={spinIn}>
              <Otter mood="thinking" size={88} />
            </motion.div>
            <motion.h1 variants={rising} className="ps-h1" style={{ fontSize: "2rem" }}>Today's <span className="ps-accent">review</span></motion.h1>
            <motion.p variants={rising} className="text-sm text-ink-500 max-w-xs">
              {questions.length} saved {noun}{questions.length !== 1 ? 's' : ''} ready to practise. Answer each question; the ones you
              get right come back later.
            </motion.p>
            <motion.div variants={pop} className="w-full flex justify-center [&>*]:max-w-full" whileTap={{ scale: 0.95 }}>
              <Button onClick={() => setStage('asking')} className="w-full">
                Start today's review
              </Button>
            </motion.div>
            <motion.div variants={pop} className="w-full flex justify-center [&>*]:max-w-full" whileTap={{ scale: 0.95 }}>
              <button onClick={() => navigate('/collection')} className="text-sm text-ink-500 hover:text-ink-900 font-ui">
                Not now
              </button>
            </motion.div>
          </div>
        )}

        {stage === 'asking' && questions[index] && (
          <div className="flex-1 flex flex-col justify-center">
            <QuizQuestionCard
              key={index}
              question={questions[index].question}
              options={questions[index].options}
              onSelect={grade}
              onAnswered={handleAnswered}
              animated
            />
          </div>
        )}

        {stage === 'done' && (
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-4">
            <motion.div variants={spinIn}>
              <Otter mood="proud" size={100} />
            </motion.div>
            <motion.h1 variants={rising} className="font-display text-title font-bold text-ink-900">
              <CountIn value={correct} /> of {questions.length} recalled.
            </motion.h1>
            <motion.p variants={rising} className="text-sm text-ink-500 max-w-xs">
              Ones you got right come back later; the ones you missed return tomorrow.
              {result && result.xp > 0 ? ` +${result.xp} XP.` : ''}
            </motion.p>
            {nextDueAt && <motion.p variants={rising} className="text-xs font-semibold text-gold-700 bg-gold-50 px-3 py-1.5 rounded-tag">Next review {whenLabel(nextDueAt)}</motion.p>}
            <motion.div variants={pop} className="w-full flex justify-center [&>*]:max-w-full" whileTap={{ scale: 0.95 }}>
              <Button onClick={() => navigate('/collection')} className="w-full">
                Back to Review
              </Button>
            </motion.div>
          </div>
        )}
        </motion.div>
        </AnimatePresence>
      </div>
      </MotionConfig>
    </AppShell>
  );
}
