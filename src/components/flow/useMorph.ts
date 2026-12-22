import { useLayoutEffect, useRef } from 'react';

/**
 * Squeezes a full-width pill button into a circle while `busy`, and stretches
 * it back afterwards. Widths are measured so CSS can transition between them.
 * The slot keeps the original width so nothing around the button shifts.
 */
export function useMorph(busy: boolean) {
  const slotRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const fullWidth = useRef(0);

  useLayoutEffect(() => {
    const button = buttonRef.current;
    const slot = slotRef.current;
    if (!button || !slot) return;

    if (busy) {
      if (!button.style.width) {
        fullWidth.current = button.offsetWidth;
        slot.style.minWidth = `${fullWidth.current}px`;
        button.style.width = `${fullWidth.current}px`;
        void button.offsetWidth; // commit the start width before shrinking
      }
      button.style.width = `${button.offsetHeight}px`;
      return;
    }

    if (!button.style.width) return;
    button.style.width = `${fullWidth.current}px`;
    const timer = setTimeout(() => {
      button.style.width = '';
      slot.style.minWidth = '';
    }, 450);
    return () => clearTimeout(timer);
  }, [busy]);

  return { slotRef, buttonRef };
}
