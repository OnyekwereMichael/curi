import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronRight, Lightbulb, Send } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { PlusRow } from '../../components/PlusRow';
import { MicButton } from '../../components/MicButton';
import { PlusBadge } from '../../components/PlusBadge';
import { AutoTextarea } from '../../components/ui/AutoTextarea';
import { Button } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { finishTalk, getTalkStatus, replyTalk, startChallenge, startOwnTalk, startTalk, type Challenge, type TalkConversation, type TalkStatus } from '../../services/talk';
import { cn } from '../../lib/utils';

const card = 'rounded-card bg-surface border border-line shadow-card p-4';

export function TalkPage() {
  const [status, setStatus] = useState<TalkStatus | null>(null);
  const [conversation, setConversation] = useState<TalkConversation | null>(null);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setStatus(await getTalkStatus());
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'nearest' });
  }, [conversation?.messages.length, conversation?.review]);

  /** Every server action: one at a time, with its error shown in place. */
  async function run(name: string, action: () => Promise<{ conversation: TalkConversation; used: number }>) {
    if (busy) return false;
    setBusy(name);
    setError(null);
    try {
      const result = await action();
      setConversation(result.conversation);
      setStatus((s) => (s ? { ...s, used: result.used } : s));
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(null);
    }
  }

  async function send(event: FormEvent) {
    event.preventDefault();
    const message = draft.trim();
    if (!conversation || !message) return;
    // The draft is only cleared once the reply lands, so a failure loses nothing.
    if (await run('reply', () => replyTalk(conversation.id, message))) setDraft('');
  }

  function leave() {
    setConversation(null);
    setDraft('');
    void load();
  }

  return (
    <AppShell title="Talk with Curi">
      <div className="py-5 w-full max-w-2xl mx-auto flex flex-col gap-5 font-ui">
        <div>
          <h1 className="font-display text-display font-bold text-ink-900">Talk with Curi</h1>
          <p className="mt-1 text-sm text-ink-500 leading-6">
            Practise a real conversation. Curi plays the other person, then shows you what to say better.
          </p>
        </div>

        {error && (
          <p role="alert" className="rounded-control bg-ember-50 px-4 py-2.5 text-sm text-ink-900">
            {error}
          </p>
        )}

        {conversation ? (
          <>
            <p className="text-sm font-semibold text-ink-900 break-words">{conversation.title}</p>
            {conversation.words.length > 0 && !conversation.review && (
              <p className="text-xs text-ink-500">
                Try to use: <span className="font-semibold text-ink-900">{conversation.words.join(', ')}</span>
              </p>
            )}

            <ul className="flex flex-col gap-3" aria-live="polite">
              <Bubble text={conversation.opening} />
              {conversation.messages.map((m, i) => (
                <Bubble key={i} mine={m.role === 'user'} text={m.text} tip={m.tip} />
              ))}
            </ul>

            {conversation.review ? (
              <Review conversation={conversation} onDone={leave} />
            ) : (
              <>
                {conversation.turnsLeft > 0 && (
                  <form onSubmit={send} className="flex items-end gap-2">
                    <AutoTextarea
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      onKeyDown={(e) => {
                        // Enter sends, as it did before; Shift+Enter starts a new line.
                        if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                          e.preventDefault();
                          e.currentTarget.form?.requestSubmit();
                        }
                      }}
                      maxLength={300}
                      aria-label="Your reply"
                      placeholder="Type your reply…"
                      className="flex-1 min-w-0 bg-surface"
                    />
                    <MicButton value={draft} max={300} onChange={setDraft} disabled={!!busy} />
                    <Button type="submit" isLoading={busy === 'reply'} disabled={!draft.trim() || !!busy} aria-label="Send">
                      <Send size={16} />
                    </Button>
                  </form>
                )}
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-ink-500">
                    {conversation.turnsLeft > 0 ? `${conversation.turnsLeft} replies left` : 'Conversation finished'}
                  </span>
                  <Button
                    variant="secondary"
                    onClick={() => run('finish', () => finishTalk(conversation.id))}
                    isLoading={busy === 'finish'}
                    disabled={!!busy || conversation.messages.length === 0}
                  >
                    End and review
                  </Button>
                </div>
              </>
            )}
            <div ref={endRef} />
          </>
        ) : status ? (
          <Picker
            status={status}
            busy={busy}
            onResume={setConversation}
            onStart={(key) => run(key, () => startTalk(key))}
            onStartOwn={(situation) => run('own', () => startOwnTalk(situation))}
            onStartChallenge={(challenge) => run('challenge', () => startChallenge(challenge))}
          />
        ) : error ? (
          <Button variant="secondary" onClick={load} className="self-start">Try again</Button>
        ) : (
          <Skeleton className="h-64 w-full" />
        )}
      </div>
    </AppShell>
  );
}

function Bubble({ text, tip, mine }: { text: string; tip?: string; mine?: boolean }) {
  return (
    <li className={cn('flex flex-col gap-1 max-w-[85%]', mine ? 'self-end items-end' : 'self-start items-start')}>
      <p className={cn('rounded-card px-4 py-2.5 text-sm leading-6', mine ? 'bg-ember-50 text-ink-900' : 'bg-surface border border-line text-ink-900')}>
        {text}
      </p>
      {tip && (
        <p className="flex items-start gap-1.5 text-xs text-ink-500 leading-5">
          <Lightbulb size={13} className="mt-0.5 flex-shrink-0 text-gold-700" aria-hidden="true" />
          {tip}
        </p>
      )}
    </li>
  );
}

function Picker({ status, busy, onStart, onStartOwn, onStartChallenge, onResume }: {
  status: TalkStatus;
  busy: string | null;
  onStart: (key: string) => void;
  onStartOwn: (situation: string) => void;
  onStartChallenge: (challenge: Challenge) => void;
  onResume: (c: TalkConversation) => void;
}) {
  const navigate = useNavigate();
  const out = status.used >= status.limit;
  // A Goal Pack sends its challenge here; it only starts when the learner taps.
  const challenge = (useLocation().state as { challenge?: Challenge } | null)?.challenge;
  return (
    <>
      {status.open && (
        <Button onClick={() => onResume(status.open!)}>Continue your conversation</Button>
      )}

      <p className="text-xs text-ink-500">
        {status.used} of {status.limit} {status.plus ? 'conversations used today' : 'free conversation used this week'}
      </p>

      {challenge && status.plus && (
        <div className={cn(card, 'flex items-center justify-between gap-3')}>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-ink-900">
              Your {challenge.stage === 'first' ? 'starting' : 'Final'} Challenge
            </span>
            <span className="block mt-0.5 text-xs text-ink-500">Reply at least 4 times to get a score out of 100.</span>
          </span>
          <Button onClick={() => onStartChallenge(challenge)} isLoading={busy === 'challenge'} disabled={out || !!busy}>Start</Button>
        </div>
      )}

      {out && !status.plus ? (
        <button onClick={() => navigate('/membership')} className={cn(card, 'text-left flex items-center justify-between gap-3')}>
          <span className="text-sm text-ink-900">
            <PlusBadge /> gives you 3 conversations a day.
          </span>
          <ChevronRight size={18} className="text-ink-500" />
        </button>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {status.scenarios.map((s) => (
            <li key={s.key}>
              <button
                onClick={() => onStart(s.key)}
                disabled={out || !!busy}
                className={cn(card, 'w-full text-left flex items-center justify-between gap-3 disabled:opacity-60')}
              >
                <span className="text-sm font-semibold text-ink-900">{busy === s.key ? 'Starting…' : s.title}</span>
                <ChevronRight size={18} className="text-ink-500" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {status.plus ? (
        <OwnSituation busy={busy} out={out} onStart={onStartOwn} />
      ) : (
        <PlusRow title="Practise your own situation" body="Rehearse the interview or talk you really have coming up." />
      )}

      <DailyGames />
    </>
  );
}

/** Plus: the learner says what is coming up, and Curi plays the other person. */
function OwnSituation({ busy, out, onStart }: { busy: string | null; out: boolean; onStart: (situation: string) => void }) {
  // Real Talk can send a situation here, ready to start.
  const passed = (useLocation().state as { situation?: string } | null)?.situation;
  const [situation, setSituation] = useState(passed ?? '');
  const ready = situation.trim().length >= 10;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (ready && !out) onStart(situation.trim());
      }}
      className={cn(card, 'flex flex-col gap-3')}
    >
      <label htmlFor="own-situation" className="text-sm font-semibold text-ink-900">Practise your own situation</label>
      <AutoTextarea
        id="own-situation"
        value={situation}
        onChange={(e) => setSituation(e.target.value)}
        maxLength={200}
        rows={2}
        placeholder="I have an interview at a bank on Friday."
        className="bg-paper"
      />
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-ink-500">Say what is happening and who you will talk to.</span>
        <div className="flex items-center gap-2">
          <MicButton value={situation} max={200} onChange={setSituation} disabled={!!busy} />
          <Button type="submit" isLoading={busy === 'own'} disabled={!ready || out || !!busy}>Start</Button>
        </div>
      </div>
    </form>
  );
}

function Review({ conversation, onDone }: { conversation: TalkConversation; onDone: () => void }) {
  const review = conversation.review!;
  return (
    <section className={cn(card, 'flex flex-col gap-4')} aria-label="Your review">
      {review.score != null && (
        <p className="font-display text-display font-bold text-ink-900 tabular-nums">{review.score}/100</p>
      )}
      <p className="text-sm font-semibold text-moss-600">{review.praise}</p>
      {review.mistakes.length > 0 && (
        <ul className="flex flex-col gap-3">
          {review.mistakes.map((m, i) => (
            <li key={i} className="text-sm leading-6">
              <p className="text-ink-500 line-through">{m.said}</p>
              <p className="text-ink-900 font-semibold">{m.better}</p>
              <p className="text-xs text-ink-500">{m.why}</p>
            </li>
          ))}
        </ul>
      )}
      {review.words.length > 0 && (
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-ink-500">Words worth knowing</p>
          <ul className="mt-1.5 flex flex-col gap-1 text-sm text-ink-900">
            {review.words.map((w) => (
              <li key={w.word}><span className="font-semibold">{w.word}</span>: {w.meaning}</li>
            ))}
          </ul>
        </div>
      )}
      <Button onClick={onDone} className="self-start">Done</Button>
    </section>
  );
}

/** The other things to do from here: Goal Packs and two quick daily games. */
function DailyGames() {
  const navigate = useNavigate();
  const games = [
    { to: '/mysteries', title: 'Curi Mysteries', body: 'Question people, read the clues and solve the case.' },
    { to: '/drill', title: 'Exam Drill', body: 'Ten exam-style English questions a day.' },
    { to: '/plan', title: 'My Study Plan (Pro)', body: 'What to practise today, counting down to your date.' },
    { to: '/snap', title: 'Snap & Understand (Pro)', body: 'Photograph your notes, get them explained and quizzed.' },
    { to: '/reading', title: 'Reading Room (Pro)', body: 'A story or idea, a chapter at a time, with audio and questions.' },
    { to: '/kids', title: 'Curi Kids (Max)', body: 'Picture words, games and tracing for ages 6 to 12.' },
    { to: '/exams', title: 'Exam Centre (Max)', body: 'Timed practice papers in up to four subjects.' },
    { to: '/tutor', title: 'Curi Tutor (Max)', body: 'Any school subject, explained step by step.' },
    { to: '/jamb', title: 'JAMB Use of English (Pro)', body: 'Lessons, timed papers and a certificate.' },
    { to: '/goals', title: 'Goal Packs', body: '30 days to get ready for an interview, campus, work or a speech.' },
    { to: '/talk/real', title: 'Real Talk', body: 'Choose your reply and see how they take it.' },
    { to: '/talk/blunder', title: 'Spot the Blunder', body: 'Find the mistakes in a chat against the clock.' },
  ];
  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs font-bold uppercase tracking-wider text-ink-500">More practice</p>
      {games.map((g) => (
        <button key={g.to} onClick={() => navigate(g.to)} className={cn(card, 'text-left flex items-center justify-between gap-3')}>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-ink-900">{g.title}</span>
            <span className="block mt-0.5 text-xs text-ink-500">{g.body}</span>
          </span>
          <ChevronRight size={18} className="text-ink-500 flex-shrink-0" />
        </button>
      ))}
    </div>
  );
}
