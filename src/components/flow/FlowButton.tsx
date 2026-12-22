import { Button } from '../ui/Button';
import { cn } from '../../lib/utils';
import { MorphFace } from './MorphFace';
import { useMorph } from './useMorph';

interface Props extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'quiet';
  isLoading?: boolean;
  success?: boolean;
  /** Spacing classes for the wrapper (margins go here, not on the button). */
  slotClassName?: string;
}

/** The app's standard Button with the loader → tick morph, for the flow screens. */
export function FlowButton({ isLoading, success, disabled, className, slotClassName, children, ...props }: Props) {
  const busy = !!isLoading || !!success;
  const { slotRef, buttonRef } = useMorph(busy);
  return (
    <div ref={slotRef} className={cn('flow-slot', slotClassName)}>
      <Button
        ref={buttonRef}
        disabled={disabled || busy}
        className={cn('flow-morph w-full', busy && 'is-busy', success && 'is-done', className)}
        {...props}
      >
        <MorphFace busy={busy} done={success}>
          {children}
        </MorphFace>
      </Button>
    </div>
  );
}
