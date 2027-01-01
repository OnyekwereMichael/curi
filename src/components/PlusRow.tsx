import { useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { PlusBadge } from './PlusBadge';

/** A locked Curi Plus feature: says what it is and opens the membership page. */
export function PlusRow({ title, body }: { title: string; body: string }) {
  const navigate = useNavigate();
  return (
    <button
      onClick={() => navigate('/membership')}
      className="rounded-card bg-surface border border-line shadow-card p-4 text-left flex items-center justify-between gap-3 w-full"
    >
      <span className="min-w-0">
        <span className="flex items-center gap-2 flex-wrap text-sm font-semibold text-ink-900">
          {title} <PlusBadge />
        </span>
        <span className="block mt-0.5 text-xs text-ink-500">{body}</span>
      </span>
      <ChevronRight size={18} className="text-ink-500 flex-shrink-0" />
    </button>
  );
}
