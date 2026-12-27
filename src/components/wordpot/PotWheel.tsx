import { useEffect, useRef, useState, type ReactNode } from 'react';

import { Delete } from 'lucide-react';
import { HelperFx, type Effect } from './HelperFx';

export interface Tile { id: number; char: string }

interface PotWheelProps {
  tiles: Tile[];
  pepper: string | null;
  /** 0 at the start of a level, 1 when the food is about to burn. */
  heat: number;
  burnt: boolean;
  disabled: boolean;
  dark: boolean;
  /** Seconds between smoke swapping two letters, and between oil splashes. Zero is off. */
  smokeEvery: number;
  oilEvery: number;
  /** The helper animation playing now, and the ones that stay for a while. */
  effect: { kind: Effect; n: number } | null;
  lowFire: boolean;
  lantern: boolean;
  onWord: (word: string) => void;
  onPick: (count: number) => void;
  /** Extra buttons either side of Clear and Serve. */
  before: ReactNode;
  after: ReactNode;
}

const FLAME = 'M0 0 C-11 -6 -12 -18 -4 -27 C-4 -19 1 -18 2 -24 C3 -31 0 -36 -2 -40 C10 -34 16 -20 12 -10 C10 -4 6 -1 0 0Z';
const spot = (i: number, total: number) => {
  const a = (i / total) * Math.PI * 2 - Math.PI / 2;
  const r = total > 7 ? 35 : 33;
  return { x: 50 + Math.cos(a) * r, y: 50 + Math.sin(a) * r };
};

/**
 * The pot, seen from above, with the letters floating in it and the fire licking round its sides.
 * Drag across letters to spell, or tap them one by one and press Serve. A keyboard works too.
 */
export function PotWheel({ tiles, pepper, heat, burnt, disabled, dark, smokeEvery, oilEvery, effect, lowFire, lantern, onWord, onPick, before, after }: PotWheelProps) {
  /** Chosen tile ids, in order. */
  const [path, setPath] = useState<number[]>([]);
  const [order, setOrder] = useState(() => tiles.map((t) => t.id));
  const [oiled, setOiled] = useState<number | null>(null);
  const pathRef = useRef<number[]>([]);
  const drag = useRef<{ moved: boolean } | null>(null);
  const buttons = useRef(new Map<number, HTMLButtonElement>());

  // Tiles can leave (the fan clears a decoy), so drop ids that are gone.
  const shown = order.filter((id) => tiles.some((t) => t.id === id));
  const charOf = (id: number) => tiles.find((t) => t.id === id)?.char ?? '';
  const slot = (id: number) => spot(shown.indexOf(id), shown.length);

  const update = (next: number[]) => {
    pathRef.current = next;
    setPath(next);
  };

  const add = (id: number | undefined) => {
    const p = pathRef.current;
    if (id === undefined) return false;
    if (id === oiled) {
      setOiled(null); // wiping takes the touch
      return false;
    }
    if (p.length > 1 && p[p.length - 2] === id) update(p.slice(0, -1)); // slide back to undo
    else if (!p.includes(id)) update([...p, id]);
    else return false;
    onPick(pathRef.current.length);
    return true;
  };

  const serve = () => {
    const word = pathRef.current.map(charOf).join('');
    update([]);
    if (word) onWord(word);
  };

  const under = (x: number, y: number) =>
    shown.find((id) => {
      const r = buttons.current.get(id)?.getBoundingClientRect();
      return !!r && Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2) < r.width * 0.55;
    });

  // Smoke shuffles two letters, but never while a word is being spelled.
  useEffect(() => {
    if (disabled || !smokeEvery) return;
    const id = window.setInterval(() => {
      if (pathRef.current.length) return;
      setOrder((o) => {
        const next = [...o];
        const a = Math.floor(Math.random() * next.length);
        const b = (a + 1 + Math.floor(Math.random() * (next.length - 1))) % next.length;
        [next[a], next[b]] = [next[b], next[a]];
        return next;
      });
    }, smokeEvery * 1000);
    return () => window.clearInterval(id);
  }, [disabled, smokeEvery]);

  useEffect(() => {
    if (disabled || !oilEvery) return;
    const id = window.setInterval(() => {
      const free = tiles.filter((t) => !pathRef.current.includes(t.id));
      if (free.length) setOiled(free[Math.floor(Math.random() * free.length)].id);
    }, oilEvery * 1000);
    return () => window.clearInterval(id);
  }, [disabled, oilEvery, tiles]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (disabled || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        serve();
      } else if (e.key === 'Backspace') update(pathRef.current.slice(0, -1));
      else if (e.key.length === 1) {
        add(shown.find((id) => charOf(id) === e.key.toUpperCase() && !pathRef.current.includes(id)));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="wp-cook">
      <p className={`wp-word${path.length ? ' is-live' : ''}`} aria-live="polite">{path.map(charOf).join('')}</p>
      <div className={`wp-stove${heat > 0.75 && !burnt ? ' is-rattling' : ''}${burnt ? ' is-burnt' : ''}${dark ? ' is-dark' : ''}${shown.length > 7 ? ' is-crowded' : ''}${lowFire ? ' is-low-fire' : ''}${effect?.kind === 'cool_water' ? ' is-doused' : ''}`}>
        {effect && <HelperFx key={effect.n} effect={effect.kind} />}
        {lantern && (
          <svg className="wp-hung" viewBox="0 0 40 60" aria-hidden="true">
            <path d="M20 0 V10" stroke="#8FA5B4" strokeWidth="3" />
            <path d="M10 18 H30 L26 10 H14 Z M8 50 H32 V56 H8 Z" fill="#C0673F" stroke="#17241F" strokeWidth="2" />
            <rect x="11" y="18" width="18" height="32" rx="7" fill="#FFE482" stroke="#17241F" strokeWidth="2" />
            <path d="M20 27 C26 34 24 42 20 42 C16 42 14 34 20 27Z" fill="#E8472A" />
          </svg>
        )}
        <svg className="wp-wood" viewBox="0 0 200 60" aria-hidden="true">
          {[-16, 16].map((turn) => (
            <g key={turn} transform={`rotate(${turn} 100 30)`}>
              <rect x="14" y="21" width="172" height="18" rx="9" fill="#6b4226" />
              <path d="M30 27 H120 M70 33 H164" stroke="#4a2c18" strokeWidth="2" strokeLinecap="round" />
              <ellipse cx="180" cy="30" rx="6" ry="9" fill="#C0915F" />
              <ellipse cx="20" cy="30" rx="6" ry="9" fill="#C0915F" />
            </g>
          ))}
        </svg>
        <svg className="wp-fire" viewBox="-100 -100 200 200" aria-hidden="true">
          {Array.from({ length: 18 }, (_, i) => (
            <g key={i} transform={`rotate(${i * 20}) translate(0 -73) scale(${(burnt ? 1.2 : 0.65 + heat * 0.55) * (i % 2 ? 0.8 : 1)})`}>
              <g className="wp-flame" style={{ animationDelay: `${(i % 5) * -0.13}s` }}>
                <path d={FLAME} fill="var(--ember-500)" />
                <path d={FLAME} fill="var(--gold-500)" transform="scale(0.55)" />
              </g>
            </g>
          ))}
        </svg>
        {(
          <div className={`wp-smoke${heat <= 0.55 && !burnt && !smokeEvery ? ' is-steam' : ''}`} aria-hidden="true">
            {[18, 38, 56, 74].map((left, i) => <span key={left} style={{ left: `${left}%`, animationDelay: `${i * 0.6}s` }} />)}
          </div>
        )}
        <div
          className="wp-pot"
          onPointerDown={(e) => {
            if (disabled) return;
            const id = under(e.clientX, e.clientY);
            if (id === undefined) return;
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { moved: false };
            add(id);
          }}
          onPointerMove={(e) => {
            if (!drag.current || !pathRef.current.length) return;
            const id = under(e.clientX, e.clientY);
            if (id !== pathRef.current[pathRef.current.length - 1] && add(id)) drag.current.moved = true;
          }}
          onPointerUp={() => {
            // A plain tap keeps the letter, so words can also be tapped out.
            if (drag.current?.moved && !disabled) serve();
            drag.current = null;
          }}
          onPointerCancel={() => {
            drag.current = null;
            update([]);
          }}
        >
          <svg className="wp-string" viewBox="0 0 100 100" aria-hidden="true">
            <polyline points={path.map((id) => `${slot(id).x},${slot(id).y}`).join(' ')} />
          </svg>
          {tiles.map(({ id, char }) => {
            const at = slot(id);
            return (
              <button
                key={id}
                ref={(el) => { if (el) buttons.current.set(id, el); else buttons.current.delete(id); }}
                type="button"
                disabled={disabled}
                className={`wp-letter${path.includes(id) ? ' is-on' : ''}${char === pepper ? ' is-pepper' : ''}${oiled === id && !disabled ? ' is-oiled' : ''}`}
                style={{ left: `${at.x}%`, top: `${at.y}%` }}
                aria-label={oiled === id ? 'Oil splash, press to wipe' : char === pepper ? `${char}, pepper letter` : char}
                // Pointer input is handled by the pot; this is for keyboard and screen reader users.
                onClick={(e) => { if (e.detail === 0) add(id); }}
              >
                {oiled === id && !disabled ? '' : char}
              </button>
            );
          })}
        </div>
      </div>
      <div className="wp-actions">
        {before}
        <button type="button" className="wp-tool" onClick={() => update([])} disabled={disabled || !path.length}><Delete size={18} />Clear</button>
        <button type="button" className="wp-primary wp-serve" onClick={serve} disabled={disabled || path.length < 2}>Serve word</button>
        {after}
      </div>
    </div>
  );
}
