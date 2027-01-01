import { useEffect, useRef, useState } from 'react';
import { Lock } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { addStar, addTraced, secondsLeft, type Child } from '../../lib/kids/progress';
import { resumeTracking, stopTracking } from '../../lib/kids/privacy';
import { FREE_THEME, THEMES } from '../../lib/kids/words';
import { cn } from '../../lib/utils';
import { FindIt, PictureWords, SpellIt } from './Games';
import { PinForm } from './PinForm';
import { TraceLetter } from './TraceLetter';

const ACTIVITIES = [
  { id: 'words', title: '🖼️ Words' },
  { id: 'find', title: '🔎 Find it' },
  { id: 'spell', title: '🔤 Spell it' },
  { id: 'trace', title: '✏️ Trace' },
] as const;
type Activity = (typeof ACTIVITIES)[number]['id'];

const chip = (on: boolean) => cn('rounded-control border px-4 py-2 text-sm font-bold text-ink-900 disabled:opacity-40', on ? 'bg-ember-50 border-ember-500' : 'bg-surface border-line');
const SAVE_EVERY = 10;

interface Props {
  child: Child;
  /** True with Curi Max; without it only the sample is open. */
  full: boolean;
  pin: string;
  onEdit: (edit: (child: Child) => Child) => void;
  onSeconds: (seconds: number) => void;
  onExit: () => void;
  onForgotPin: () => void;
}

/** The child's own screen: no app menu, no chat, no ads, no leaderboard. */
export function PlayScreen({ child, full, pin, onEdit, onSeconds, onExit, onForgotPin }: Props) {
  const [activity, setActivity] = useState<Activity>('words');
  const [themeId, setThemeId] = useState(FREE_THEME);
  const [asking, setAsking] = useState(false);
  const [unsaved, setUnsaved] = useState(0);
  const theme = THEMES.find((t) => t.id === themeId)!;
  const left = Math.max(0, secondsLeft(child) - unsaved);
  const over = left <= 0;

  useEffect(() => {
    stopTracking();
    return resumeTracking;
  }, []);

  // Time counts only while the screen is actually showing.
  const pending = useRef(0);
  const save = useRef(onSeconds);
  save.current = onSeconds;
  useEffect(() => {
    if (over || asking) return;
    const flush = () => {
      if (pending.current) save.current(pending.current);
      pending.current = 0;
      setUnsaved(0);
    };
    const timer = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      pending.current += 1;
      setUnsaved(pending.current);
      if (pending.current >= SAVE_EVERY) flush();
    }, 1000);
    return () => {
      clearInterval(timer);
      flush();
    };
  }, [over, asking]);

  // The last few seconds must be saved before the limit screen takes over.
  useEffect(() => {
    if (over && pending.current) {
      save.current(pending.current);
      pending.current = 0;
      setUnsaved(0);
    }
  }, [over]);

  const star = (word: string) => onEdit((c) => addStar(c, word));

  return (
    <div className="min-h-screen bg-paper font-ui">
      <div className="max-w-2xl mx-auto p-4 flex flex-col gap-4">
        <header className="flex items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-ink-900">Hi, {child.name}!</h1>
            {!over && <p className="text-xs text-ink-500">{Math.ceil(left / 60)} min left today</p>}
          </div>
          <button onClick={() => setAsking(!asking)} className="flex items-center gap-1 text-sm font-semibold text-ink-500">
            <Lock size={14} /> Grown-ups
          </button>
        </header>

        {asking ? (
          <div className="rounded-card bg-surface border border-line p-4 flex flex-col items-start gap-3">
            <PinForm label="Enter the parent PIN to leave" action="Leave" onSubmit={(entered) => (entered === pin ? onExit() : false)} />
            <button onClick={onForgotPin} className="text-xs font-semibold text-ember-600">Forgot it? Sign out and reset the PIN</button>
            <Button variant="secondary" onClick={() => setAsking(false)}>Back to playing</Button>
          </div>
        ) : over ? (
          <div className="rounded-card bg-surface border border-line p-8 flex flex-col items-center gap-3 text-center" role="status">
            <span className="text-7xl" aria-hidden>🌙</span>
            <p className="text-xl font-bold text-ink-900">All done for today!</p>
            <p className="text-sm text-ink-500">Come back tomorrow.</p>
          </div>
        ) : (
          <>
            <nav className="flex flex-wrap gap-2" aria-label="Activities">
              {ACTIVITIES.map((a) => (
                <button key={a.id} onClick={() => setActivity(a.id)} aria-pressed={activity === a.id} disabled={!full && (a.id === 'spell' || a.id === 'trace')} className={chip(activity === a.id)}>
                  {a.title}
                </button>
              ))}
            </nav>
            {activity !== 'trace' && (
              <div className="flex flex-wrap gap-2" aria-label="Themes" role="group">
                {THEMES.map((t) => (
                  <button key={t.id} onClick={() => setThemeId(t.id)} aria-pressed={themeId === t.id} disabled={!full && t.id !== FREE_THEME} className={chip(themeId === t.id)}>
                    {t.picture} {t.title}
                  </button>
                ))}
              </div>
            )}
            {activity === 'words' && <PictureWords theme={theme} stars={child.stars} />}
            {activity === 'find' && <FindIt key={themeId} theme={theme} choices={child.age <= 8 ? 3 : 4} onStar={star} />}
            {activity === 'spell' && <SpellIt key={themeId} theme={theme} longest={child.age <= 7 ? 5 : 12} onStar={star} />}
            {activity === 'trace' && <TraceLetter traced={child.traced} onTraced={(letter) => onEdit((c) => addTraced(c, letter))} />}
          </>
        )}
      </div>
    </div>
  );
}
