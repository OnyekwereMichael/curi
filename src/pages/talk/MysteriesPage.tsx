import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ChevronLeft, ChevronRight, Lock, Search } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { PlusRow } from '../../components/PlusRow';
import { Button } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { useAuth } from '../../contexts/AuthContext';
import { usePlanAccess } from '../../hooks/usePlanAccess';
import { useSyncedProgress } from '../../hooks/useSyncedProgress';
import { mergeMysteries } from '../../lib/sync/merge';
import { EPISODES, type Episode, type Option } from '../../lib/mysteries/episodes';
import { lockOf, readProgress, saveProgress } from '../../lib/mysteries/progress';
import { shuffled } from '../../lib/shuffle';
import { cn } from '../../lib/utils';
import { card, ShareButton } from './DailyPage';

const label = 'text-xs font-bold uppercase tracking-wider text-ink-500';
const ids = EPISODES.map((e) => e.id);

export function MysteriesPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { access, loading } = usePlanAccess();
  const [progress, keep, ready] = useSyncedProgress(user?.id ?? '', 'mysteries', readProgress, saveProgress, mergeMysteries);
  const [playing, setPlaying] = useState<Episode | null>(null);

  function close(episode: Episode, solved: boolean, clues: number) {
    const before = progress[episode.id];
    // A case stays solved, and keeps its best clue count, when it is replayed.
    const next = { ...progress, [episode.id]: { solved: solved || !!before?.solved, clues: Math.max(clues, before?.clues ?? 0) } };
    keep(next);
  }

  return (
    <AppShell title="Curi Mysteries">
      <div className="py-5 w-full max-w-2xl mx-auto flex flex-col gap-5 font-ui">
        <button
          onClick={() => (playing ? setPlaying(null) : navigate('/talk'))}
          className="self-start flex items-center gap-1 text-sm font-semibold text-ink-500"
        >
          <ChevronLeft size={16} /> {playing ? 'All cases' : 'Talk with Curi'}
        </button>
        <div>
          <h1 className="font-display text-display font-bold text-ink-900">{playing?.title ?? 'Curi Mysteries'}</h1>
          <p className="mt-1 text-sm text-ink-500 leading-6">
            {playing?.opening ?? 'One story, and you are the detective. Ask well and people tell you more.'}
          </p>
        </div>

        {loading || !ready ? (
          <Skeleton className="h-64 w-full" />
        ) : playing ? (
          <Case
            key={playing.id}
            episode={playing}
            onClose={(solved, clues) => close(playing, solved, clues)}
            onLeave={() => setPlaying(null)}
          />
        ) : (
          <>
            <ul className="flex flex-col gap-3">
              {EPISODES.map((episode, i) => {
                const lock = lockOf(i, ids, progress, access.active);
                const done = progress[episode.id];
                return (
                  <li key={episode.id}>
                    <button
                      disabled={lock === 'earlier'}
                      onClick={() => (lock === 'plus' ? navigate('/membership') : setPlaying(episode))}
                      className={cn(card, 'w-full flex items-center justify-between gap-3 text-left disabled:opacity-60')}
                    >
                      <span>
                        <span className={label}>Case {i + 1}</span>
                        <span className="block text-sm font-bold text-ink-900">{episode.title}</span>
                        <span className="block text-xs text-ink-500">
                          {done?.solved
                            ? `Solved · ${done.clues} of ${episode.beats.length} secret clues`
                            : lock === 'plus'
                              ? 'Curi Plus'
                              : lock === 'earlier'
                                ? 'Solve the case before this one'
                                : 'Open'}
                        </span>
                      </span>
                      {done?.solved ? <Check size={18} className="text-moss-600" /> : lock === 'open' ? <ChevronRight size={18} /> : <Lock size={16} />}
                    </button>
                  </li>
                );
              })}
            </ul>
            {!access.active && <PlusRow title="Follow the whole story" body="The first case is free. Plus opens the rest." />}
          </>
        )}
      </div>
    </AppShell>
  );
}

function Case({ episode, onClose, onLeave }: {
  episode: Episode;
  onClose: (solved: boolean, clues: number) => void;
  onLeave: () => void;
}) {
  const [picks, setPicks] = useState<Option[]>([]);
  const [accused, setAccused] = useState<string | null>(null);
  const [order] = useState(() => episode.beats.map((b) => shuffled(b.options)));
  const secrets = picks.flatMap((p) => (p.secret ? [p.secret] : []));
  const atVerdict = picks.length === episode.beats.length;
  const solved = accused === episode.answer;
  const shown = episode.beats.slice(0, picks.length + 1);

  function accuse(name: string) {
    setAccused(name);
    onClose(name === episode.answer, secrets.length);
  }

  function retry() {
    setPicks([]);
    setAccused(null);
  }

  return (
    <div className="flex flex-col gap-4">
      {shown.map((beat, i) => (
        <section key={beat.who + i} className="flex flex-col gap-3">
          {beat.clue && (
            <div className="rounded-card border border-dashed border-line-strong bg-paper p-3">
              <p className={cn(label, 'flex items-center gap-1')}><Search size={12} /> {beat.clue.from}</p>
              <p className="mt-1 text-sm text-ink-900 leading-6">{beat.clue.text}</p>
            </div>
          )}
          <div className={card}>
            <p className={label}>{beat.who}</p>
            <p className="mt-1 text-sm text-ink-900 leading-6">"{beat.line}"</p>
          </div>
          {picks[i] ? (
            <>
              <p className="self-end max-w-[85%] rounded-card bg-ember-50 px-4 py-2.5 text-sm text-ink-900">{picks[i].text}</p>
              <p className="text-sm text-ink-900">
                <span className="font-semibold">{beat.who}:</span> "{picks[i].reply}"
              </p>
              <p className={cn('text-xs', picks[i].secret ? 'font-semibold text-moss-600' : 'text-ink-500')}>
                {picks[i].secret ? `Secret clue. ${picks[i].secret}` : 'They kept something back.'}
              </p>
            </>
          ) : (
            <ul className="flex flex-col gap-2" aria-label="Choose your reply">
              {order[i].map((option) => (
                <li key={option.text}>
                  <button
                    onClick={() => setPicks([...picks, option])}
                    className="w-full text-left rounded-control border border-line-strong bg-paper px-4 py-2.5 text-sm leading-6 text-ink-900"
                  >
                    {option.text}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}

      {atVerdict && !accused && (
        <section className={cn(card, 'flex flex-col gap-2')} aria-label="Verdict">
          <p className="text-sm font-bold text-ink-900">{episode.question}</p>
          {episode.suspects.map((name) => (
            <Button key={name} variant="secondary" onClick={() => accuse(name)}>{name}</Button>
          ))}
        </section>
      )}

      {accused && (
        <section className={cn(card, 'flex flex-col gap-3')} aria-label="Result">
          <p className={cn('font-display text-title font-bold', solved ? 'text-moss-600' : 'text-ink-900')}>
            {solved ? 'Case solved' : 'Not quite'}
          </p>
          {solved ? (
            <>
              <p className="text-sm text-ink-900 leading-6">{episode.proof}</p>
              <p className="text-sm font-semibold text-ink-900 leading-6">{episode.cliffhanger}</p>
              <p className="text-xs text-ink-500">You won {secrets.length} of {episode.beats.length} secret clues.</p>
            </>
          ) : (
            <p className="text-sm text-ink-900">The proof is in what you have read and heard. Look again.</p>
          )}
          <div className="flex flex-wrap gap-2">
            {solved ? (
              <>
                <Button onClick={onLeave}>Next case</Button>
                <ShareButton text={`I solved "${episode.title}" on Curi Mysteries. Can you?`} />
              </>
            ) : (
              <Button onClick={retry}>Try the case again</Button>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
