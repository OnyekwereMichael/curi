import type { Variants } from 'framer-motion';

/* Motion spec for the sign-up → onboarding flow.
   Labels are "hidden" / "show" / "exit"; they flow down from FlowLayout, so a
   component only needs `variants` to join the entrance and exit. Do NOT give
   those components their own initial/animate/exit labels — that detaches them
   from the screen transition. `d` is the direction: 1 forward, -1 back. */

const enter = { type: 'spring', stiffness: 240, damping: 24, mass: 0.9 } as const;

/** A block of content: slides in with a slight 3D turn and staggers its own children. */
export const reveal: Variants = {
  hidden: (d: number = 1) => ({ opacity: 0, x: 34 * d, y: 16, rotateY: -12 * d, scale: 0.96 }),
  show: {
    opacity: 1,
    x: 0,
    y: 0,
    rotateY: 0,
    scale: 1,
    transition: { ...enter, delayChildren: 0.08, staggerChildren: 0.065 },
  },
  exit: (d: number = 1) => ({
    opacity: 0,
    x: -44 * d,
    rotateY: 14 * d,
    scale: 0.95,
    transition: { duration: 0.2, ease: [0.4, 0, 1, 1] },
  }),
};

/** A container that only sequences its children. */
export const stagger: Variants = {
  hidden: {},
  show: { transition: { delayChildren: 0.05, staggerChildren: 0.07 } },
  exit: { transition: { staggerChildren: 0.02 } },
};

/** Small things that should bounce into place: cards, chips, tiles, rows. */
export const pop: Variants = {
  hidden: { opacity: 0, y: 22, scale: 0.85 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 360, damping: 22 } },
  exit: { opacity: 0, scale: 0.9, transition: { duration: 0.16 } },
};

/** Mascot / logo: spins up into place. */
export const spinIn: Variants = {
  hidden: { opacity: 0, scale: 0.2, rotate: -140 },
  show: { opacity: 1, scale: 1, rotate: 0, transition: { type: 'spring', stiffness: 220, damping: 16 } },
  exit: { opacity: 0, scale: 0.4, rotate: 120, transition: { duration: 0.22 } },
};

/** Hand-drawn strokes (underlines) that draw themselves. */
export const draw: Variants = {
  hidden: { pathLength: 0, opacity: 0 },
  show: {
    pathLength: 1,
    opacity: 1,
    transition: { pathLength: { delay: 0.35, duration: 0.6, ease: 'easeInOut' }, opacity: { delay: 0.35, duration: 0.05 } },
  },
};

/** How long a success tick stays up before we move on. */
export const SUCCESS_HOLD_MS = 900;
export const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
