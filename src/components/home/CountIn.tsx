import { useEffect, useRef, useState } from 'react';
import { animate, useInView } from 'framer-motion';
import { usePrefersReducedMotion } from '../../lib/useReducedMotionPref';

/** A number that counts up from zero the first time it is seen, and eases to later values. */
export function CountIn({ value, delay = 0.2, format = String }: { value: number; delay?: number; format?: (n: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true });
  const reduce = usePrefersReducedMotion();
  const [shown, setShown] = useState(0);
  const from = useRef(0);

  useEffect(() => {
    if (reduce || !seen) return;
    const controls = animate(from.current, value, {
      duration: 0.9,
      delay,
      ease: 'easeOut',
      onUpdate: (v) => {
        from.current = v;
        setShown(Math.round(v));
      },
    });
    return () => controls.stop();
  }, [value, seen, reduce, delay]);

  return <span ref={ref}>{format(reduce ? value : shown)}</span>;
}
