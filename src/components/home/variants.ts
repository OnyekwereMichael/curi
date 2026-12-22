import type { Variants } from 'framer-motion';

/* Home screen motion. Same rule as the sign-up flow: "hidden" / "show" labels
   flow down the tree, so a child only needs `variants` to join in. Where there
   is no animated parent these do nothing and the component renders as usual.
   No transformPerspective here: at rest nothing may keep a transform, or it
   would trap fixed-position children. */

export const spring = { type: 'spring', stiffness: 260, damping: 24 } as const;

/** A whole section rising into place, then sequencing what's inside it. */
export const rise: Variants = {
  hidden: { opacity: 0, y: 36, scale: 0.96 },
  show: (delay: number = 0) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { ...spring, delay, delayChildren: delay + 0.08, staggerChildren: 0.07 },
  }),
};

/** A list row sliding in from the side. */
export const slide: Variants = {
  hidden: { opacity: 0, x: 36 },
  show: { opacity: 1, x: 0, transition: spring },
};

/** A headline word lifting into line. */
export const word: Variants = {
  hidden: { opacity: 0, y: '0.6em', rotate: 7 },
  show: { opacity: 1, y: 0, rotate: 0, transition: { type: 'spring', stiffness: 320, damping: 20 } },
};

/** A calendar day flipping up; the grid staggers these into a ripple. */
export const day: Variants = {
  hidden: { opacity: 0, scale: 0, rotate: -60 },
  show: { opacity: 1, scale: 1, rotate: 0, transition: { type: 'spring', stiffness: 380, damping: 18 } },
};

/** When a section counts as on screen. Plays once, so scrolling back stays calm. */
export const inView = { once: true, amount: 'some', margin: '0px 0px -40px 0px' } as const;

/** One screen state handing over to the next: it turns in, sequences its children, turns away.
    Children use delay-free variants (pop, spinIn, word) so the stagger applies. */
export const scene: Variants = {
  hidden: { opacity: 0, x: 48, rotate: 2 },
  show: { opacity: 1, x: 0, rotate: 0, transition: { ...spring, delayChildren: 0.08, staggerChildren: 0.08 } },
  exit: { opacity: 0, x: -48, rotate: -2, transition: { duration: 0.18 } },
};

/** A list row entering on its own clock; later rows follow, capped so long lists don't drag. */
export const listRow = (i: number) => ({
  initial: { opacity: 0, x: 36 },
  animate: { opacity: 1, x: 0, transition: { ...spring, delay: Math.min(i, 8) * 0.06 } },
  exit: { opacity: 0, x: -36, transition: { duration: 0.18 } },
});

/** A podium place: 3rd, then 2nd, then the winner. Its crown, face and step follow. */
export const podiumSpot: Variants = {
  hidden: { opacity: 0, y: 50 },
  show: (delay: number = 0) => ({ opacity: 1, y: 0, transition: { ...spring, delay, delayChildren: delay + 0.1, staggerChildren: 0.07 } }),
};

/** The podium step grows up from the floor. */
export const grow: Variants = {
  hidden: { scaleY: 0 },
  show: { scaleY: 1, transition: { type: 'spring', stiffness: 220, damping: 14 } },
};

/** A crown or medal dropping onto its owner. */
export const drop: Variants = {
  hidden: { opacity: 0, y: -34, rotate: -50 },
  show: { opacity: 1, y: 0, rotate: 0, transition: { type: 'spring', stiffness: 300, damping: 11 } },
};
