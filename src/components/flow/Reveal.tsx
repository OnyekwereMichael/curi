import { motion } from 'framer-motion';
import { useFlowDirection } from './direction';
import { pop, reveal } from './variants';

export function Reveal({ children, className }: { children: React.ReactNode; className?: string }) {
  const dir = useFlowDirection();
  return (
    <motion.div className={className} variants={reveal} custom={dir} style={{ transformPerspective: 1000 }}>
      {children}
    </motion.div>
  );
}

/** Bounces its child in with the screen; `picked` gives a second little bounce on selection. */
export function Pop({ children, picked }: { children: React.ReactNode; picked?: boolean }) {
  return (
    <motion.div className="flow-pop" variants={pop}>
      <motion.div
        className="flow-pick"
        initial={false}
        animate={{ scale: picked ? [1, 0.95, 1.045, 1] : 1 }}
        transition={{ duration: 0.38, ease: 'easeOut' }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

/** The tick on a selected card or chip: spins in. */
export function SpinTick({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.span
      className={className}
      style={{ display: 'inline-grid', placeItems: 'center' }}
      initial={{ scale: 0, rotate: -180 }}
      animate={{ scale: 1, rotate: 0 }}
      transition={{ type: 'spring', stiffness: 380, damping: 18 }}
    >
      {children}
    </motion.span>
  );
}
