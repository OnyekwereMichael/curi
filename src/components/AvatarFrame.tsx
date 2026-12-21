import type { CSSProperties, ReactNode } from 'react';
import './avatar-frame.css';

export const FRAME_KEYS = ['frame-sunrise', 'frame-evergreen', 'frame-midnight', 'frame-legend-t1-2027'] as const;

/** Limited-edition frames carry a visible record of the season they were earned in. */
const SEASON_LABEL: Record<string, string> = { 'frame-legend-t1-2027': 'Legend: Term 1 2027' };

/**
 * Draws a bought profile frame around any round avatar. With no frame (or an unknown key) it
 * renders the children untouched, so it is safe to wrap every avatar.
 */
export function AvatarFrame({ frame, pad = 3, children, className = '' }: { frame?: string | null; pad?: number; children: ReactNode; className?: string }) {
  if (!frame || !(FRAME_KEYS as readonly string[]).includes(frame)) return <>{children}</>;
  return (
    <span className={`cm-frame ${frame} ${className}`} title={SEASON_LABEL[frame]} style={{ '--cm-pad': `${pad}px` } as CSSProperties}>
      <span className="cm-frame-inner">{children}</span>
    </span>
  );
}
