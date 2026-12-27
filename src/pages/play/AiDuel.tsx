import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MotionConfig, motion } from 'framer-motion';
import { Bot, X } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { PageHero } from '../../components/PageHero';
import { Otter } from '../../components/Otter';
import { Button } from '../../components/ui/Button';
import { Confetti } from '../../components/home/Confetti';
import { pop, stagger } from '../../components/flow/variants';
import { supabase } from '../../lib/superbase';
import { arcade } from '../../lib/arcadeSound';
import { BOTS, ROUND_SECONDS, botTurn, makeQuestions, type BotTurn, type Difficulty, type Question } from '../../lib/aiDuel/engine';
import { usePrefersReducedMotion } from '../../lib/useReducedMotionPref';
import { cn } from '../../lib/utils';
import '../../components/home/home.css';
import '../../components/page-skin.css';

const REVEAL_MS = 1900;

interface Match {
  level: Difficulty;
  questions: Question[];
  index: number;
  mine: number;
  theirs: number;
  turn: BotTurn;
  elapsed: number;
  picked: string | null;
  botDone: boolean;
  /** Who took the round. Null while it is still open. */
  winner: 'me' | 'bot' | 'none' | null;
}

/** One second of the round, then settle it if someone has it or nobody can. */
function step(m: Match, dt: number): Match {
  if (m.winner) return m;
  const elapsed = m.elapsed + dt;
  const q = m.questions[m.index];
  if (!m.botDone && elapsed >= m.turn.at) {
    if (m.turn.option === q.answer) return { ...m, elapsed, botDone: true, theirs: m.theirs + 1, winner: 'bot' };
    return { ...m, elapsed, botDone: true, winner: m.picked ? 'none' : null };
  }
  return { ...m, elapsed, winner: elapsed >= ROUND_SECONDS ? 'none' : null };
}

function answer(m: Match, option: string): Match {
  if (m.winner || m.picked) return m;
  if (option === m.questions[m.index].answer) return { ...m, picked: option, mine: m.mine + 1, winner: 'me' };
  return { ...m, picked: option, winner: m.botDone ? 'none' : null };
}

/** Word Duel on your own: the computer is the other player. Nothing is saved and no XP is at stake. */
export function AiDuelPage() {
  const navigate = useNavigate();
  const reduceMotion = usePrefersReducedMotion();
  const [match, setMatch] = useState<Match | null>(null);
  const [finished, setFinished] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const words = useRef<{ word: string; definition: string }[]>([]);

  async function start(level: Difficulty) {
    arcade.unlock();
    setLoading(true);
    setError(null);
    try {
      if (!words.current.length) {
        const { data, error: e } = await supabase.from('words').select('word, definition').eq('is_vault', false).limit(1000);
        if (e) throw e;
        words.current = data ?? [];
      }
      const questions = makeQuestions(words.current);
      if (!questions.length) throw new Error('Not enough words');
      setFinished(false);
      setMatch({ level, questions, index: 0, mine: 0, theirs: 0, turn: botTurn(questions[0], level), elapsed: 0, picked: null, botDone: false, winner: null });
      arcade.start();
    } catch (e) {
      console.warn('solo duel start failed', e);
      setError("Couldn't load the words. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  const playing = !!match && !finished;
  const open = playing && !match.winner;

  useEffect(() => {
    if (!open) return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.5, (now - last) / 1000);
      last = now;
      setMatch((m) => (m ? step(m, dt) : m));
    }, 100);
    return () => window.clearInterval(id);
  }, [open]);

  const winner = match?.winner ?? null;
  useEffect(() => {
    if (!winner) return;
    if (winner === 'me') arcade.correct();
    else if (winner === 'bot') arcade.wrong();
    const id = window.setTimeout(() => {
      setMatch((m) => {
        if (!m) return m;
        const index = m.index + 1;
        if (index >= m.questions.length) {
          setFinished(true);
          return m;
        }
        return { ...m, index, turn: botTurn(m.questions[index], m.level), elapsed: 0, picked: null, botDone: false, winner: null };
      });
    }, REVEAL_MS);
    return () => window.clearTimeout(id);
  }, [winner]);

  const q = match?.questions[match.index];
  const secondsLeft = match ? Math.max(0, ROUND_SECONDS - match.elapsed) : 0;

  return (
    <AppShell title="Solo Word Duel">
      <MotionConfig reducedMotion={reduceMotion ? 'always' : 'never'}>
        <div className={`page-skin py-5 w-full flex flex-col gap-5 font-ui home-page${reduceMotion ? '' : ' home-motion'}`}>
          {!match && (
            <>
              <PageHero caption="Word Duel" title="You against the" accent="computer" sub="Five rounds. The first right answer takes the point." bubble="No friend online? I found you a rival." mood="excited" />
              <div className="flex flex-col gap-3">
                {(Object.keys(BOTS) as Difficulty[]).map((level) => (
                  <button key={level} type="button" disabled={loading} onClick={() => void start(level)} className="w-full rounded-card bg-surface border border-line shadow-card p-4 flex items-center gap-3 text-left disabled:opacity-60">
                    <span className="ps-icon grid h-11 w-11 place-items-center flex-shrink-0"><Bot size={20} /></span>
                    <span className="flex-1">
                      <span className="block font-display text-base font-bold text-ink-900">{BOTS[level].name}</span>
                      <span className="block text-sm text-ink-500">{BOTS[level].blurb}</span>
                    </span>
                  </button>
                ))}
              </div>
              {error && <p className="text-sm text-ember-600 text-center" role="alert">{error}</p>}
              <button type="button" onClick={() => navigate('/play')} className="self-center text-sm font-semibold text-ink-500 min-h-11">Back to Play</button>
            </>
          )}

          {playing && q && (
            <>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-9 h-9 rounded-full bg-ember-600 text-on-ember flex items-center justify-center text-xs font-bold">You</span>
                  <motion.span key={match.mine} initial={{ scale: 2 }} animate={{ scale: 1 }} className="inline-block font-display text-2xl font-bold text-ink-900">{match.mine}</motion.span>
                </div>
                <span className="text-xs text-ink-500">Round {match.index + 1} of {match.questions.length}</span>
                <div className="flex items-center gap-2">
                  <motion.span key={match.theirs} initial={{ scale: 2 }} animate={{ scale: 1 }} className="inline-block font-display text-2xl font-bold text-ink-900">{match.theirs}</motion.span>
                  <span className="w-9 h-9 rounded-full bg-moss-600 text-paper flex items-center justify-center" aria-label="Computer"><Bot size={18} /></span>
                  <button type="button" onClick={() => setMatch(null)} aria-label="Leave game" className="ml-1 p-2 text-ink-500"><X size={18} /></button>
                </div>
              </div>

              <div className="h-2 rounded-full bg-ink-900/10 overflow-hidden">
                <div className={cn('h-full rounded-full', secondsLeft < 5 ? 'bg-ember-600' : 'bg-gold-500')} style={{ width: `${(secondsLeft / ROUND_SECONDS) * 100}%` }} />
              </div>

              <motion.div key={match.index} variants={stagger} initial="hidden" animate="show" className="flex flex-col gap-5">
                <motion.div variants={pop} className="bg-ink-900 text-paper rounded-card p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-gold-500 mb-2">Which word means</p>
                  <p className="font-display text-lg font-bold leading-snug">{q.definition}</p>
                </motion.div>
                <motion.div variants={stagger} className="grid grid-cols-2 gap-2.5">
                  {q.options.map((opt) => {
                    const chosen = match.picked === opt;
                    // The answer shows only once the round is over, so a wrong pick doesn't give it away early.
                    const right = !!match.winner && opt === q.answer;
                    const wrong = chosen && opt !== q.answer;
                    return (
                      <motion.div key={opt} variants={pop} className="grid">
                        <button
                          type="button"
                          onClick={() => setMatch((m) => (m ? answer(m, opt) : m))}
                          disabled={!!match.picked || !!match.winner}
                          className={cn(
                            'rounded-card border-2 py-4 px-3 min-h-16 text-sm font-semibold',
                            right ? 'border-moss-600 bg-moss-50 text-moss-600'
                              : wrong ? 'border-ember-500 bg-ember-50 text-ember-600'
                                : 'border-line bg-surface text-ink-900',
                            !right && !wrong && (match.picked || match.winner) && 'opacity-55',
                          )}
                        >
                          {opt}
                        </button>
                      </motion.div>
                    );
                  })}
                </motion.div>
              </motion.div>

              <p className="text-sm font-semibold text-ink-500 text-center min-h-5" role="status">
                {match.winner === 'me' && 'You got the point.'}
                {match.winner === 'bot' && 'The computer got there first.'}
                {match.winner === 'none' && 'Nobody takes this one.'}
                {!match.winner && (match.botDone ? 'The computer missed. Your chance.' : match.picked ? 'Not that one. The computer is thinking…' : '')}
              </p>
            </>
          )}

          {match && finished && (
            <motion.div variants={stagger} initial="hidden" animate="show" className="flex flex-col items-center text-center gap-4 py-6">
              {match.mine > match.theirs && <Confetti />}
              <motion.div variants={pop}><Otter mood={match.mine >= match.theirs ? 'cheering' : 'supportive'} size={92} /></motion.div>
              <motion.h1 variants={pop} className="font-display text-title font-bold text-ink-900">
                {match.mine > match.theirs ? 'You won' : match.mine === match.theirs ? "It's a tie" : 'The computer won'}
              </motion.h1>
              <motion.p variants={pop} className="text-sm text-ink-500">{match.mine} to {match.theirs} on {BOTS[match.level].name}.</motion.p>
              <motion.div variants={pop} className="w-full flex flex-col gap-3">
                <Button onClick={() => void start(match.level)} disabled={loading}>Play again</Button>
                <button type="button" onClick={() => setMatch(null)} className="min-h-11 text-sm font-semibold text-ink-900">Change difficulty</button>
                <button type="button" onClick={() => navigate('/play')} className="min-h-11 text-sm font-semibold text-ink-500">Back to Play</button>
              </motion.div>
            </motion.div>
          )}
        </div>
      </MotionConfig>
    </AppShell>
  );
}
