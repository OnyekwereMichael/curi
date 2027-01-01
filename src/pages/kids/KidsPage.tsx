import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { PlusBadge } from '../../components/PlusBadge';
import { ProLock } from '../../components/ProLock';
import { Button } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { useAuth } from '../../contexts/AuthContext';
import { usePlanAccess } from '../../hooks/usePlanAccess';
import { useSyncedProgress } from '../../hooks/useSyncedProgress';
import {
  addSeconds, AGES, change, LIMITS, mergeKids, MOST_CHILDREN, newChild, playingChild, readKids, remove, saveKids,
  setPlayingChild, shown, today, type Child, type Kids,
} from '../../lib/kids/progress';
import { supabase } from '../../lib/superbase';
import { PinForm } from './PinForm';
import { PlayScreen } from './PlayScreen';

const card = 'rounded-card bg-surface border border-line shadow-card p-4';
const label = 'text-xs font-bold uppercase tracking-wider text-ink-500';
const field = 'rounded-control border border-line bg-paper px-3 py-2.5 text-sm text-ink-900';

export function KidsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isMax, loading } = usePlanAccess();
  const userId = user?.id ?? '';
  const [kids, keep, ready] = useSyncedProgress(userId, 'kids', readKids, saveKids, mergeKids);
  const [playing, setPlaying] = useState(() => playingChild(userId));
  // Timers and games save in quick succession, so each change starts from the last one.
  const latest = useRef(kids);
  latest.current = kids;

  function update(edit: (k: Kids) => Kids) {
    latest.current = edit(latest.current);
    keep(latest.current);
  }

  function play(id: string | null) {
    setPlayingChild(userId, id);
    setPlaying(id);
    window.scrollTo(0, 0);
  }

  async function forgotPin() {
    update((k) => ({ ...k, pin: '', pinAt: Date.now() }));
    setPlayingChild(userId, null);
    // Signing back in is what proves this is the grown-up.
    await supabase.auth.signOut();
  }

  const child = shown(kids).find((c) => c.id === playing);
  if (playing && (loading || (!ready && !child))) return <Skeleton className="h-screen w-full" />;
  if (child) {
    return (
      <PlayScreen
        key={child.id}
        child={child}
        full={isMax}
        pin={kids.pin}
        onEdit={(edit) => update((k) => change(k, child.id, edit))}
        onSeconds={(s) => update((k) => change(k, child.id, (c) => addSeconds(c, s)))}
        onExit={() => play(null)}
        onForgotPin={() => void forgotPin()}
      />
    );
  }

  const children = shown(kids);
  // Without Max there is one profile, to try the sample with.
  const seats = isMax ? MOST_CHILDREN : 1;

  return (
    <AppShell title="Curi Kids">
      <div className="py-5 w-full max-w-2xl mx-auto flex flex-col gap-5 font-ui">
        <button onClick={() => navigate('/talk')} className="self-start flex items-center gap-1 text-sm font-semibold text-ink-500">
          <ChevronLeft size={16} /> Talk with Curi
        </button>
        <div>
          <h1 className="font-display text-display font-bold text-ink-900 flex items-center gap-2 flex-wrap">
            Curi Kids <PlusBadge label="Max" />
          </h1>
          <p className="mt-1 text-sm text-ink-500 leading-6">
            Picture words, games and letter tracing for ages 6 to 12. No chat, no ads, no leaderboard. This page is for grown-ups.
          </p>
        </div>

        {loading || !ready ? (
          <Skeleton className="h-64 w-full" />
        ) : (
          <>
            {!isMax && <ProLock tier="max" text="Try the Animals words and Find it free. Everything else comes with Curi Max." />}
            {!kids.pin && children.length > 0 && (
              <div className={card}>
                <PinForm label="Choose a new 4-digit parent PIN" action="Save PIN" onSubmit={(pin) => update((k) => ({ ...k, pin, pinAt: Date.now() }))} />
              </div>
            )}
            {children.map((c) => (
              <Profile
                key={c.id}
                child={c}
                onPlay={kids.pin ? () => play(c.id) : undefined}
                onLimit={(limit) => update((k) => change(k, c.id, (x) => ({ ...x, limit, changed: Date.now() })))}
                onRemove={() => update((k) => remove(k, c.id))}
              />
            ))}
            {children.length < seats && (
              <AddChild
                needsPin={!kids.pin}
                onAdd={(name, age, pin) =>
                  update((k) => ({ ...k, ...(pin ? { pin, pinAt: Date.now() } : {}), children: [...k.children, newChild(name, age)] }))
                }
              />
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}

function Profile({ child, onPlay, onLimit, onRemove }: { child: Child; onPlay?: () => void; onLimit: (minutes: number) => void; onRemove: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const week = Array.from({ length: 7 }, (_, i) => today(new Date(Date.now() - i * 86_400_000)));
  const stats = [
    ['Words with a star', Object.keys(child.stars).length],
    ['Letters traced', `${child.traced.length} of 26`],
    ['Minutes today', Math.round((child.days[today()] ?? 0) / 60)],
    ['Minutes in 7 days', Math.round(week.reduce((sum, d) => sum + (child.days[d] ?? 0), 0) / 60)],
  ] as const;

  return (
    <div className={`${card} ph-no-capture flex flex-col gap-3`}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-base font-bold text-ink-900">{child.name}, {child.age}</p>
        <Button onClick={onPlay} disabled={!onPlay}>Start playing</Button>
      </div>
      <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {stats.map(([name, value]) => (
          <div key={name} className="rounded-control bg-paper px-3 py-2">
            <dt className="text-xs text-ink-500">{name}</dt>
            <dd className="text-base font-bold text-ink-900">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <label className="text-sm text-ink-900 flex items-center gap-2">
          Time a day
          <select value={child.limit} onChange={(e) => onLimit(Number(e.target.value))} className={field}>
            {LIMITS.map((m) => <option key={m} value={m}>{m} min</option>)}
          </select>
        </label>
        {confirming ? (
          <span className="flex items-center gap-3 text-sm">
            <button onClick={onRemove} className="font-semibold text-ember-600">Delete {child.name}'s progress</button>
            <button onClick={() => setConfirming(false)} className="text-ink-500">Keep</button>
          </span>
        ) : (
          <button onClick={() => setConfirming(true)} className="text-sm text-ink-500">Remove</button>
        )}
      </div>
    </div>
  );
}

function AddChild({ needsPin, onAdd }: { needsPin: boolean; onAdd: (name: string, age: number, pin: string) => void }) {
  const [name, setName] = useState('');
  const [age, setAge] = useState(7);
  const [pin, setPin] = useState('');
  const [agreed, setAgreed] = useState(false);
  const ready = name.trim() && agreed && (!needsPin || pin.length === 4);

  return (
    <form
      className={`${card} ph-no-capture flex flex-col gap-3`}
      onSubmit={(e) => {
        e.preventDefault();
        if (!ready) return;
        onAdd(name, age, needsPin ? pin : '');
        setName('');
        setAgreed(false);
      }}
    >
      <p className={label}>Add a child</p>
      <div className="flex gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} placeholder="First name only" aria-label="Child's first name" className={`${field} flex-1 min-w-0`} />
        <select value={age} onChange={(e) => setAge(Number(e.target.value))} aria-label="Age" className={field}>
          {AGES.map((a) => <option key={a} value={a}>Age {a}</option>)}
        </select>
      </div>
      {needsPin && (
        <label className="text-sm text-ink-900 flex items-center gap-2 flex-wrap">
          Choose a 4-digit parent PIN
          <input type="password" inputMode="numeric" autoComplete="off" maxLength={4} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} className={`${field} w-24 text-center tracking-[0.4em]`} />
        </label>
      )}
      <label className="text-sm text-ink-900 flex items-start gap-2">
        <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-1" />
        <span>I am 18 or older and this child's parent or guardian, and I agree to Curi saving their first name, age and progress.</span>
      </label>
      <Button type="submit" disabled={!ready}>Add child</Button>
    </form>
  );
}
