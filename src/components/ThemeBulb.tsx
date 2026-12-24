import { useEffect, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { animate, motion, useMotionValue, useTransform } from 'framer-motion';
import { useTheme } from '../contexts/ThemeContext';
import { usePrefersReducedMotion } from '../lib/useReducedMotionPref';
import { feedback } from '../lib/feedback';
import './theme-bulb.css';

/** Cord length at rest, in px. */
const CORD = 46;
/** How far the bulb must be pulled down before letting go switches the theme. */
const TRIGGER = 42;
const MAX_PULL = 120;
const MAX_SIDE = 70;
const USED_KEY = 'curi_bulb_used';

function hasUsedBulb() {
  try {
    return localStorage.getItem(USED_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * A light bulb hanging on a cord: pull it down (or tap it) to switch between light and dark.
 * The screen dips to black while the theme swaps, with the bulb staying on top of it.
 * Put it inside a `position: relative` box; it hangs from that box's top right corner.
 */
export function ThemeBulb() {
  const { resolvedTheme, setTheme } = useTheme();
  const reduceMotion = usePrefersReducedMotion();
  const lit = resolvedTheme === 'light';

  const [dragging, setDragging] = useState(false);
  const [armed, setArmed] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [used, setUsed] = useState(hasUsedBulb);

  // Offset of the bulb from where it rests.
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const veil = useMotionValue(0);
  const cordEnd = useTransform(y, (v) => CORD + v);
  // Keep the bulb in line with the cord.
  const angle = useTransform(() => (-Math.atan2(x.get(), CORD + y.get()) * 180) / Math.PI);

  const drag = useRef<{ px: number; py: number; ox: number; oy: number; moved: boolean } | null>(null);
  const swallowClick = useRef(false);
  const busy = useRef(false);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // Drop in with a little swing when the page opens.
  useEffect(() => {
    if (reduceMotion) return;
    y.set(-34);
    x.set(20);
    const a = animate(y, 0, { type: 'spring', stiffness: 160, damping: 10 });
    const b = animate(x, 0, { type: 'spring', stiffness: 60, damping: 3.5 });
    return () => {
      a.stop();
      b.stop();
    };
  }, [reduceMotion, x, y]);

  // Until the first use, give itself a small tug now and then so people notice it moves.
  useEffect(() => {
    if (used || dragging || reduceMotion) return;
    const id = window.setInterval(() => {
      if (!busy.current) animate(y, [0, 14, -3, 0], { duration: 0.7, ease: 'easeInOut' });
    }, 3800);
    return () => window.clearInterval(id);
  }, [used, dragging, reduceMotion, y]);

  /** Spring back up, swinging like a pendulum. */
  function release(kick: number) {
    if (reduceMotion) {
      x.set(0);
      y.set(0);
      return;
    }
    animate(y, 0, { type: 'spring', stiffness: 300, damping: 11 });
    animate(x, 0, { type: 'spring', stiffness: 70, damping: 3.5, velocity: kick });
  }

  async function switchTheme() {
    if (busy.current) return;
    busy.current = true;
    const next = lit ? 'dark' : 'light';
    feedback.toggle(next === 'light');
    setUsed(true);
    try {
      localStorage.setItem(USED_KEY, '1');
    } catch {
      // Private mode: the hint tug just comes back next visit.
    }

    if (reduceMotion) {
      setTheme(next);
      busy.current = false;
      return;
    }

    setSwitching(true);
    await animate(veil, 1, { duration: 0.34, delay: 0.12, ease: 'easeIn' });
    // Swap while the screen is covered, so nothing is seen changing colour piece by piece.
    flushSync(() => setTheme(next));
    if (alive.current) {
      await animate(veil, 0, { duration: 0.5, delay: 0.1, ease: 'easeOut' });
      setSwitching(false);
    }
    busy.current = false;
  }

  function onPointerDown(e: React.PointerEvent<HTMLButtonElement>) {
    if (busy.current || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    x.stop();
    y.stop();
    drag.current = { px: e.clientX, py: e.clientY, ox: x.get(), oy: y.get(), moved: false };
    swallowClick.current = false;
    setDragging(true);
  }

  function onPointerMove(e: React.PointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.px;
    const dy = e.clientY - d.py;
    if (Math.hypot(dx, dy) > 6) d.moved = true;
    const pull = Math.max(-18, Math.min(MAX_PULL, d.oy + dy));
    x.set(Math.max(-MAX_SIDE, Math.min(MAX_SIDE, d.ox + dx)));
    y.set(pull);
    const ready = pull >= TRIGGER;
    if (ready !== armed) {
      setArmed(ready);
      if (ready) feedback.tap(); // the "click" of the pull switch
    }
  }

  function endDrag(cancelled: boolean) {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    setDragging(false);
    setArmed(false);
    // A real drag decides here; a plain tap is left to onClick.
    swallowClick.current = d.moved;
    const pulled = d.moved && !cancelled && y.get() >= TRIGGER;
    if (d.moved) release(-x.get() * 4);
    if (pulled) void switchTheme();
  }

  /** Tap, Enter or Space: pull the cord for them. */
  async function onClick() {
    if (swallowClick.current) {
      swallowClick.current = false;
      return;
    }
    if (busy.current) return;
    if (!reduceMotion) {
      await animate(y, TRIGGER + 16, { duration: 0.18, ease: 'easeOut' });
      release(110);
    }
    void switchTheme();
  }

  return (
    <>
      <div className="tb-anchor" style={{ zIndex: switching ? 95 : 10 }}>
        <svg className="tb-cord" width="1" height="1" aria-hidden="true">
          <motion.line x1={0} y1={0} x2={x} y2={cordEnd} />
        </svg>

        <motion.div className="tb-hang" style={{ x, y, top: CORD }}>
          <motion.button
            type="button"
            className={`tb-bulb${lit ? ' is-lit' : ''}${dragging ? ' is-dragging' : ''}`}
            style={{ rotate: angle }}
            data-no-feedback
            aria-label={`Pull to switch to ${lit ? 'dark' : 'light'} mode`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={() => endDrag(false)}
            onPointerCancel={() => endDrag(true)}
            onClick={onClick}
          >
            <span className="tb-glow" aria-hidden="true" />
            <svg width="30" height="50" viewBox="0 0 30 50" aria-hidden="true">
              <rect x="10" y="0" width="10" height="9" rx="2" fill="#1d1d1f" />
              <rect x="9" y="8" width="12" height="10" rx="1.5" fill="#a8842f" />
              <path d="M9 11.5h12M9 14.5h12" stroke="#6f5418" strokeWidth="1" />
              <path
                className="tb-glass"
                d="M10.5 18 h9 c0 6 8.5 9 8.5 18 a13 13 0 0 1 -26 0 c0 -9 8.5 -12 8.5 -18 z"
              />
              <path className="tb-filament" d="M12.5 19 L12 31 q1.5 -3 3 0 t3 0 L17.500 19" />
              <path d="M6.5 35 q0 -5 4 -9" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </motion.button>

          <span className="tb-hint" aria-hidden="true">
            {armed ? 'Let go!' : dragging ? 'Keep pulling' : 'Pull me'}
            {!armed && <span className="tb-arrow">↓</span>}
          </span>
        </motion.div>
      </div>

      {switching && createPortal(<motion.div className="tb-veil" style={{ opacity: veil }} />, document.body)}
    </>
  );
}
