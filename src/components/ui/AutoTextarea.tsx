import { useLayoutEffect, useRef, type TextareaHTMLAttributes } from 'react';
import { cn } from '../../lib/utils';

/** A text box that grows with what is in it, so nothing typed or spoken is hidden. */
export function AutoTextarea({ className, value, rows = 1, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const ref = useRef<HTMLTextAreaElement>(null);

  // Before paint, so the box never flickers at the wrong height.
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    box.style.height = 'auto';
    box.style.height = `${box.scrollHeight + box.offsetHeight - box.clientHeight}px`;
  }, [value]);

  return (
    <textarea
      ref={ref}
      value={value}
      rows={rows}
      className={cn(
        'w-full border border-line-strong rounded-control px-3 py-2.5 text-sm leading-6 text-ink-900 placeholder:text-ink-500/60 focus:outline-none focus:ring-2 focus:ring-ink-900/10 resize-none overflow-hidden',
        className,
      )}
      {...props}
    />
  );
}
