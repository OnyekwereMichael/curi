import { motion } from 'framer-motion';
import { inView, rise } from './variants';

/** Reveals a section as it scrolls into view. Collapses when its content renders nothing. */
export function Rise({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div className={`home-rise ${className}`} variants={rise} custom={delay} initial="hidden" whileInView="show" viewport={inView}>
      {children}
    </motion.div>
  );
}
