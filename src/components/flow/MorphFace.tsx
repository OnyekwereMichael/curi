import { motion } from 'framer-motion';

/** The two faces of a morphing button: its label, and the loader / tick on top. */
export function MorphFace({ busy, done, children }: { busy: boolean; done?: boolean; children: React.ReactNode }) {
  return (
    <>
      <span className="flow-label">{children}</span>
      {busy && (
        <span className="flow-busy" aria-hidden="true">
          {done ? (
            <motion.svg width="26" height="26" viewBox="0 0 24 24" fill="none">
              <motion.path
                d="M4 12.5 L10 18 L20 6.5"
                stroke="currentColor"
                strokeWidth="3.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: 0.08, duration: 0.32, ease: 'easeOut' }}
              />
            </motion.svg>
          ) : (
            <span className="flow-dots">
              <i />
              <i />
              <i />
            </span>
          )}
        </span>
      )}
      {busy && <span className="sr-only">{done ? 'Done' : 'Loading'}</span>}
    </>
  );
}
