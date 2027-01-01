import { useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';

/** Shown where a Pro or Max feature is locked, with the way to get it. */
export function ProLock({ text, tier = 'pro' }: { text: string; tier?: 'pro' | 'max' }) {
  const navigate = useNavigate();
  return (
    <div className="rounded-card bg-surface border border-line shadow-card p-4 flex items-start gap-3">
      <Lock size={16} className="mt-1 flex-shrink-0 text-ink-500" />
      <p className="text-sm text-ink-900">
        {text}{' '}
        <button onClick={() => navigate(`/membership?plan=${tier}`)} className="font-semibold text-ember-600">
          See Curi {tier === 'max' ? 'Max' : 'Pro'}
        </button>
      </p>
    </div>
  );
}
