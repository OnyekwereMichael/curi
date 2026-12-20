import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Gem } from 'lucide-react';
import { Button } from './ui/Button';
import './page-skin.css';

/** "Spend N gems?" confirmation shared by every Gem Store purchase. */
export function GemConfirm({
  open, name, price, balance, busy, onCancel, onConfirm,
}: { open: boolean; name: string; price: number; balance: number; busy: boolean; onCancel: () => void; onConfirm: () => void }) {
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4 bg-ink-900/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={busy ? undefined : onCancel}>
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="buy-title"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ type: 'spring', stiffness: 340, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="page-skin w-full max-w-sm bg-paper rounded-sheet border border-line p-6 font-ui text-center flex flex-col items-center gap-3"
          >
            <span className="ps-icon grid h-14 w-14 place-items-center">
              <Gem size={26} />
            </span>
            <h2 id="buy-title" className="font-display text-title font-bold text-ink-900">Spend {price} gems?</h2>
            <p className="text-sm text-ink-500">
              You'll get <strong className="text-ink-900">{name}</strong>. This can't be undone, and gems can't be refunded.
            </p>
            <p className="rounded-control bg-ink-900/5 px-4 py-2 text-sm font-semibold text-ink-900 tabular-nums w-full">
              {balance} <span className="text-ink-500">→</span> {balance - price} gems
            </p>
            <Button className="w-full" onClick={onConfirm} disabled={busy}>
              {busy ? 'Buying…' : `Spend ${price} gems`}
            </Button>
            <button onClick={onCancel} disabled={busy} className="text-sm font-medium text-ink-500 hover:text-ink-900 disabled:opacity-50">
              Cancel
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
