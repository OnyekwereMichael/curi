import { Sparkles } from 'lucide-react';

/** Shared gold "Plus" pill, used anywhere a Plus-only feature is marked. */
export function PlusBadge({ label = 'Plus' }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-gold-50 text-gold-700 text-[11px] font-bold uppercase tracking-wider px-2.5 py-1">
      <Sparkles size={12} /> {label}
    </span>
  );
}
