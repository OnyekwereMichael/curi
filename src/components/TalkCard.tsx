import { useNavigate } from 'react-router-dom';
import { ChevronRight, MessagesSquare } from 'lucide-react';

/** Home entry point for Talk with Curi. */
export function TalkCard() {
  const navigate = useNavigate();
  return (
    <button
      onClick={() => navigate('/talk')}
      className="rounded-card bg-surface border border-line shadow-card p-4 flex items-center gap-3 text-left font-ui w-full"
    >
      <span className="w-10 h-10 rounded-full bg-ember-50 text-ember-600 flex items-center justify-center flex-shrink-0">
        <MessagesSquare size={18} />
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-semibold text-ink-900">Talk with Curi</span>
        <span className="block text-xs text-ink-500 mt-0.5">Practise an interview or a real conversation.</span>
      </span>
      <ChevronRight size={18} className="text-ink-500 flex-shrink-0" />
    </button>
  );
}
