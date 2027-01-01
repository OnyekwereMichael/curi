import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Share2 } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { PlusRow } from '../../components/PlusRow';
import { Button } from '../../components/ui/Button';
import { usePlanAccess } from '../../hooks/usePlanAccess';
import { dailyIndex } from '../../lib/realLife/daily';
import { cn } from '../../lib/utils';

export const card = 'rounded-card bg-surface border border-line shadow-card p-4';

/** Shared frame for a once-a-day game: today's item for everyone, earlier ones for Plus. */
export function DailyPage<T extends { id: string; title: string }>({ title, intro, items, children }: {
  title: string;
  intro: string;
  items: T[];
  children: (item: T, plus: boolean) => ReactNode;
}) {
  const navigate = useNavigate();
  const { access, loading } = usePlanAccess();
  const [daysAgo, setDaysAgo] = useState(0);
  const item = items[dailyIndex(items.length, daysAgo)];

  return (
    <AppShell title={title}>
      <div className="py-5 w-full max-w-2xl mx-auto flex flex-col gap-5 font-ui">
        <button onClick={() => navigate('/talk')} className="self-start flex items-center gap-1 text-sm font-semibold text-ink-500">
          <ChevronLeft size={16} /> Talk with Curi
        </button>
        <div>
          <h1 className="font-display text-display font-bold text-ink-900">{title}</h1>
          <p className="mt-1 text-sm text-ink-500 leading-6">{intro}</p>
        </div>

        <div key={item.id} className="flex flex-col gap-4">
          <p className="text-xs font-bold uppercase tracking-wider text-ink-500">
            {daysAgo === 0 ? 'Today' : `${daysAgo} ${daysAgo === 1 ? 'day' : 'days'} ago`} · {item.title}
          </p>
          {children(item, access.active)}
        </div>

        {loading ? null : access.active ? (
          <div className="flex flex-col gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-ink-500">Earlier ones</p>
            <ul className="flex flex-wrap gap-2">
              {items.map((_, ago) => (
                <li key={ago}>
                  <button
                    onClick={() => setDaysAgo(ago)}
                    aria-pressed={ago === daysAgo}
                    className={cn(
                      'rounded-control border px-3 py-1.5 text-xs font-semibold text-ink-900',
                      ago === daysAgo ? 'bg-ember-50 border-ember-500' : 'bg-surface border-line',
                    )}
                  >
                    {ago === 0 ? 'Today' : items[dailyIndex(items.length, ago)].title}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <PlusRow title="Play earlier ones" body="Free members get a new one every day." />
        )}
      </div>
    </AppShell>
  );
}

export function ShareButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const message = `${text} ${window.location.href}`;
    try {
      if (navigator.share) await navigator.share({ text: message });
      else {
        await navigator.clipboard.writeText(message);
        setCopied(true);
      }
    } catch {
      // closing the share sheet is not an error
    }
  }

  return (
    <Button variant="secondary" onClick={share}>
      <Share2 size={16} /> {copied ? 'Copied' : 'Share'}
    </Button>
  );
}
