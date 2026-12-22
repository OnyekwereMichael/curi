import { AnimatePresence, motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { slide } from './home/variants';
import { cn } from '../lib/utils';
import { Button } from './ui/Button';

export type PlanRowState = 'done' | 'now' | 'next';

interface PlanRowProps {
  state: PlanRowState;
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  actionLabel?: string;
  onAction?: () => void;
  /** The reward chip (an `XpChip`/`RuleXpChip`), shown on the side of the row. */
  reward?: React.ReactNode;
}

/** One row of the home "plan" — a word, a fact, or the quiz — in its done/now/next state. */
export function PlanRow({ state, icon, title, subtitle, actionLabel, onAction, reward }: PlanRowProps) {
  return (
    <motion.div
      variants={slide}
      whileTap={{ scale: 0.98 }}
      className={cn(
        'flex items-center gap-3 rounded-control px-3 py-3 transition-colors font-ui',
        state === 'now' && 'bg-ember-50'
      )}
    >
      <div
        className={cn(
          'w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0',
          state === 'done' && 'home-burst bg-moss-50 text-moss-600',
          state === 'now' && 'home-now bg-ember-600 text-on-ember',
          state === 'next' && 'border-2 border-dashed border-line-strong text-ink-500'
        )}
      >
        {/* Finishing a task spins the tick in over the old icon. */}
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={state === 'done' ? 'done' : 'todo'}
            className="grid place-items-center"
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            exit={{ scale: 0, rotate: 180 }}
            transition={{ type: 'spring', stiffness: 320, damping: 18 }}
          >
            {state === 'done' ? <Check size={18} /> : icon}
          </motion.span>
        </AnimatePresence>
      </div>
      <div className="flex-1 min-w-0">
        <p className={cn('text-sm font-semibold font-ui', state === 'done' ? 'home-struck text-ink-900/60 line-through' : 'text-ink-900')}>
          {title}
        </p>
        <p className="text-xs text-ink-500 font-ui truncate">{subtitle}</p>
      </div>
      {reward}
      {state === 'now' && actionLabel && (
        <span className="home-shine">
          <Button variant="primary" className="px-4 py-2 text-xs flex-shrink-0" onClick={onAction}>
            {actionLabel}
          </Button>
        </span>
      )}
      {state === 'done' && <span className="text-xs font-medium text-moss-600 flex-shrink-0">Done</span>}
      {state === 'next' && <span className="text-xs font-medium text-ink-500 flex-shrink-0">Next</span>}
    </motion.div>
  );
}
