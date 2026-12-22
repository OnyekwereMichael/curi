import { useState } from 'react';
import { motion } from 'framer-motion';
import { Otter, type OtterMood } from './Otter';
import { draw, pop, spinIn, stagger } from './flow/variants';
import { word } from './home/variants';
import './page-skin.css';

interface PageHeroProps {
  /** Small mono caption above the title. */
  caption: string;
  /** Title text before the accent word. */
  title: string;
  /** The orange, underlined word. */
  accent: string;
  /** Text after the accent word (usually "."). */
  after?: string;
  sub?: string;
  /** Otter speech bubble. Leave out for no mascot. */
  bubble?: string;
  mood?: OtterMood;
  /** Play the entrance and let Curi be tapped. Screens switch this on one at a time. */
  animated?: boolean;
}

/** The shared page header from the new design: otter + bubble, mono caption, big title with a curly underlined word. Use inside `.page-skin`. */
export function PageHero({ caption, title, accent, after = '.', sub, bubble, mood = 'excited', animated }: PageHeroProps) {
  const [hops, setHops] = useState(0);
  // Without an animated parent these variants do nothing, so other screens render as before.
  const start = animated ? { initial: 'hidden', animate: 'show' } : {};
  const otter = <Otter mood={hops % 2 ? 'cheering' : mood} size={64} blink={animated} />;

  return (
    <motion.div className="ps-hero" variants={stagger} {...start}>
      <span className="ps-shape ring" aria-hidden="true" />
      <span className="ps-shape sun" aria-hidden="true" />
      <svg className="ps-shape star" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 0 C12.8 7.5 16.5 11.2 24 12 C16.5 12.8 12.8 16.5 12 24 C11.2 16.5 7.5 12.8 0 12 C7.5 11.2 11.2 7.5 12 0Z" fill="currentColor" />
      </svg>
      {bubble && (
        <div className="ps-greet">
          {animated ? (
            <motion.div className="shrink-0" variants={spinIn}>
              <motion.button
                type="button"
                className="block"
                aria-label="Say hi to Curi"
                onClick={() => setHops((n) => n + 1)}
                whileTap={{ scale: 0.85 }}
                animate={hops ? { y: [0, -26, 0], rotate: hops * 360 } : { y: 0, rotate: 0 }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
              >
                {otter}
              </motion.button>
            </motion.div>
          ) : (
            otter
          )}
          <motion.p className="ps-bubble" variants={pop}>{bubble}</motion.p>
        </div>
      )}
      <motion.div variants={stagger}>
        <motion.p className="ps-mono mb-2" variants={word}>{caption}</motion.p>
        <motion.h1 className="ps-h1" variants={stagger}>
          {title.split(' ').map((w, i) => (
            <span key={i}>
              <motion.span className="inline-block" variants={word}>{w}</motion.span>{' '}
            </span>
          ))}
          <motion.span className="inline-block" variants={word}>
          <span className="ps-accent">
            {accent}
            <svg className="ps-underline" viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden="true">
              <motion.path variants={draw} d="M3 9 Q 19 1 35 8 T 67 8 T 99 8 T 131 8 T 163 8 T 197 7" fill="none" stroke="#F2D24F" strokeWidth="5" strokeLinecap="round" />
            </svg>
          </span>
          {after}
          </motion.span>
        </motion.h1>
        {sub && <motion.p className="ps-sub mt-3" variants={word}>{sub}</motion.p>}
      </motion.div>
    </motion.div>
  );
}
