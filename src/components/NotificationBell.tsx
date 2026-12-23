import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { getInbox, markInboxSeen, type Notice } from '../services/notifications';
import { cn } from '../lib/utils';
import { BADGES_UNLOCKED_EVENT } from './BadgeUnlock';

const CHECK_MS = 60_000;

const when = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

/** The navbar bell: unread count, and a panel listing everything sent to this user. */
export function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [items, setItems] = useState<Notice[]>([]);
  const [seenAt, setSeenAt] = useState('');
  const [open, setOpen] = useState(false);
  // What was unread when the panel opened stays highlighted while it is open.
  const [fresh, setFresh] = useState<string[]>([]);
  const root = useRef<HTMLDivElement>(null);

  const load = useCallback(() => {
    if (!user || document.visibilityState !== 'visible') return;
    getInbox(user.id)
      .then((inbox) => {
        setItems(inbox.items);
        setSeenAt(inbox.seenAt);
      })
      .catch((e) => console.warn('getInbox failed', e));
  }, [user]);

  useEffect(() => {
    load();
    const timer = setInterval(load, CHECK_MS);
    document.addEventListener('visibilitychange', load);
    window.addEventListener(BADGES_UNLOCKED_EVENT, load);
    return () => {
      window.removeEventListener(BADGES_UNLOCKED_EVENT, load);
      clearInterval(timer);
      document.removeEventListener('visibilitychange', load);
    };
  }, [load, pathname]);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const escape = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  const unread = items.filter((n) => Date.parse(n.created_at) > Date.parse(seenAt));

  function toggle() {
    if (!open && unread.length) {
      setFresh(unread.map((n) => n.id));
      setSeenAt(unread[0].created_at); // newest first; a wrong device clock cannot leave the badge stuck
      markInboxSeen().catch((e) => console.warn('markInboxSeen failed', e));
    }
    setOpen((o) => !o);
  }

  return (
    // Not positioned on purpose: the panel hangs from the header, so it fits on narrow phones.
    <div ref={root} className="shrink-0">
      <button
        onClick={toggle}
        aria-label={unread.length ? `Notifications, ${unread.length} unread` : 'Notifications'}
        aria-expanded={open}
        className="relative block p-1.5 sm:p-2 rounded-full text-ink-500 hover:text-ink-900 hover:bg-ink-900/5 transition-colors"
      >
        <Bell className="w-5 h-5 sm:w-[22px] sm:h-[22px]" />
        {unread.length > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 grid place-items-center rounded-full bg-ember-600 text-on-ember text-[10px] font-bold leading-none">
            {unread.length > 9 ? '9+' : unread.length}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            role="dialog"
            aria-label="Notifications"
            className="absolute right-2 sm:right-6 top-full mt-2 w-[min(24rem,calc(100vw-1rem))] max-h-[70vh] overflow-y-auto rounded-card bg-surface border-2 border-ink-900 shadow-modal font-ui"
          >
            <p className="px-4 py-3 text-sm font-bold text-ink-900 border-b border-line">Notifications</p>
            {items.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-ink-500">Nothing yet. We'll let you know here.</p>
            ) : (
              <ul className="divide-y divide-line">
                {items.map((n) => (
                  <li key={n.id}>
                    <button
                      onClick={() => {
                        setOpen(false);
                        if (n.link) navigate(n.link === '/profile' ? '/profile#trophies' : n.link); // the only profile notice is a badge
                      }}
                      className={cn('w-full text-left px-4 py-3 hover:bg-ink-900/5', fresh.includes(n.id) && 'bg-gold-50')}
                    >
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="text-sm font-semibold text-ink-900">{n.title}</span>
                        <span className="text-[11px] text-ink-500 whitespace-nowrap">{when(n.created_at)}</span>
                      </span>
                      {n.body && <span className="block mt-0.5 text-sm text-ink-500 leading-relaxed whitespace-pre-wrap break-words">{n.body}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
