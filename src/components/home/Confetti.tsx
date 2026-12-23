import { useState } from 'react';
import { motion } from 'framer-motion';
import { usePrefersReducedMotion } from '../../lib/useReducedMotionPref';

const COLORS = ['var(--ember-500)', 'var(--gold-500)', 'var(--moss-600)'];

/** One burst of falling paper for a win. Keep it outside animated wrappers: it is position: fixed. */
export function Confetti({ count = 36 }: { count?: number }) {
  const reduce = usePrefersReducedMotion();
  const [bits] = useState(() =>
    Array.from({ length: count }, (_, i) => ({
      left: Math.random() * 100,
      drift: Math.random() * 160 - 80,
      turn: Math.random() * 720 - 360,
      time: 1.6 + Math.random() * 1.4,
      delay: Math.random() * 0.4,
      color: COLORS[i % COLORS.length],
    })),
  );
  if (reduce) return null;
  return (
    <div className="fixed inset-0 z-50 overflow-hidden pointer-events-none" aria-hidden="true">
      {bits.map((b, i) => (
        <motion.span
          key={i}
          className="absolute block w-2 h-3 rounded-[2px]"
          style={{ left: `${b.left}%`, top: -20, background: b.color }}
          initial={{ x: 0, y: 0, rotate: 0 }}
          animate={{ x: b.drift, y: window.innerHeight + 40, rotate: b.turn }}
          transition={{ duration: b.time, delay: b.delay, ease: 'easeIn' }}
        />
      ))}
    </div>
  );
}
