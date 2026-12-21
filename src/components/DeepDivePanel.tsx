import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Gem, Telescope } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { getDeepDive, type DeepDive } from '../services/gems';

/**
 * Deep Dive (gem reward G4): extra detail for a word, open for 7 days after a pass is bought.
 * Shows nothing for words without an approved Deep Dive, and nothing when signed out.
 */
export function DeepDivePanel({ wordId }: { wordId: string }) {
  const { user } = useAuth();
  const [dd, setDd] = useState<DeepDive | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setDd(null);
    setOpen(false);
    if (!user || !wordId) return;
    let alive = true;
    getDeepDive(wordId).then((d) => alive && setDd(d)).catch(() => alive && setDd(null));
    return () => { alive = false; };
  }, [user, wordId]);

  if (!dd) return null;

  if (dd.locked) {
    return (
      <Link to="/store/deep-dive" className="flex items-center justify-between gap-3 rounded-control border border-line px-3.5 py-3 font-ui text-sm hover:bg-ink-900/5 transition-colors">
        <span className="inline-flex items-center gap-2 text-ink-900 font-semibold"><Telescope size={16} className="text-ember-600" aria-hidden="true" /> Deep Dive available</span>
        <span className="inline-flex items-center gap-1 text-xs font-bold text-ink-500"><Gem size={12} aria-hidden="true" /> {dd.price} gems for 7 days</span>
      </Link>
    );
  }

  const items: { label: string; body: string }[] = [
    { label: 'Where it comes from', body: dd.origin },
    { label: 'Common mistake', body: dd.mistake },
    { label: 'A trick to remember it', body: dd.trick },
  ];
  return (
    <div className="rounded-control border border-line font-ui">
      <button onClick={() => setOpen((v) => !v)} aria-expanded={open} className="w-full flex items-center justify-between gap-3 px-3.5 py-3 text-sm font-semibold text-ink-900">
        <span className="inline-flex items-center gap-2"><Telescope size={16} className="text-ember-600" aria-hidden="true" /> Deep Dive</span>
        <ChevronDown size={16} className={`transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        <div className="flex flex-col gap-3 px-3.5 pb-4 border-t border-line pt-3">
          {items.map((i) => (
            <div key={i.label}>
              <p className="text-ink-500 text-[11px] font-bold uppercase tracking-wide mb-1">{i.label}</p>
              <p className="text-sm text-ink-900 leading-relaxed">{i.body}</p>
            </div>
          ))}
          <div>
            <p className="text-ink-500 text-[11px] font-bold uppercase tracking-wide mb-1">In everyday Nigerian life</p>
            <ul className="flex flex-col gap-1.5 list-none p-0 m-0">
              {dd.examples.map((e, i) => (
                <li key={i} className="text-sm text-ink-900/80 italic leading-relaxed pl-3 border-l-2 border-ember-500/25">"{e}"</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
