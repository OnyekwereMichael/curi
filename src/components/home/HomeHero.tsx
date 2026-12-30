import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Otter, type OtterMood } from '../Otter';
import { ShieldProgress } from '../ShieldProgress';
import { draw, pop, spinIn, stagger } from '../flow/variants';
import { word } from './variants';

interface Props {
  greeting: string;
  firstName: string;
  mood: OtterMood;
  line: string;
  summary: string;
  currentStreak: number;
  shieldCount: number;
  /** 2 for free users, 5 for Curi Plus — from plan_access_status(), not a hardcoded constant. */
  maxShields: number;
}

/** The top of Home: mascot, greeting, headline and Shields, arriving in order. */
export function HomeHero({ greeting, firstName, mood, line, summary, currentStreak, shieldCount, maxShields }: Props) {
  const [hops, setHops] = useState(0);

  return (
    <motion.div className="ps-hero" variants={stagger} initial="hidden" animate="show">
      <span className="ps-shape ring" aria-hidden="true" />
      <span className="ps-shape sun" aria-hidden="true" />
      <svg className="ps-shape star" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 0 C12.8 7.5 16.5 11.2 24 12 C16.5 12.8 12.8 16.5 12 24 C11.2 16.5 7.5 12.8 0 12 C7.5 11.2 11.2 7.5 12 0Z" fill="currentColor" />
      </svg>

      <div className="ps-greet">
        <motion.div className="shrink-0" variants={spinIn}>
          {/* Tap Curi for a hop and a spin. */}
          <motion.button
            type="button"
            className="block"
            aria-label="Say hi to Curi"
            onClick={() => setHops((n) => n + 1)}
            whileTap={{ scale: 0.85 }}
            animate={hops ? { y: [0, -26, 0], rotate: hops * 360 } : { y: 0, rotate: 0 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
          >
            <Otter mood={hops % 2 ? 'cheering' : mood} size={64} blink />
          </motion.button>
        </motion.div>
        <motion.div className="min-w-0" variants={pop}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={line}
              className="ps-bubble"
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85 }}
              transition={{ type: 'spring', stiffness: 420, damping: 22 }}
              style={{ originX: 0 }}
            >
              {line}
            </motion.p>
          </AnimatePresence>
        </motion.div>
      </div>

      <motion.div variants={stagger}>
        <motion.p className="ps-mono mb-2" variants={word}>{greeting}</motion.p>
        <motion.h1 className="ps-h1" variants={stagger}>
          {[`${firstName},`, 'here\u2019s', 'your'].map((w, i) => (
            <span key={i}>
              <motion.span className="inline-block" variants={word}>{w}</motion.span>{' '}
            </span>
          ))}
          <motion.span className="inline-block" variants={word}>
            <span className="ps-accent">
              daily dose
              <svg className="ps-underline" viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden="true">
                <motion.path variants={draw} d="M3 9 Q 19 1 35 8 T 67 8 T 99 8 T 131 8 T 163 8 T 197 7" fill="none" stroke="#F2D24F" strokeWidth="5" strokeLinecap="round" />
              </svg>
            </span>
            .
          </motion.span>
        </motion.h1>
        <motion.p className="ps-sub mt-3" variants={word}>{summary}</motion.p>
        <motion.div className="mt-4 cursor-pointer" variants={pop} whileTap={{ scale: 0.97 }}>
          <ShieldProgress currentStreak={currentStreak} shieldCount={shieldCount} maxShields={maxShields} />
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
