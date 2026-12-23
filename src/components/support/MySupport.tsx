import { useEffect, useState } from 'react';
import { getMyThreads, lastUserActivity, markRepliesRead, type SupportThread } from '../../services/support';
import { Thread } from './Thread';

/** The user's own messages to us, and our answers. Shows nothing until they have sent one. */
export function MySupport({ userId, refresh }: { userId: string; refresh?: unknown }) {
  const [threads, setThreads] = useState<SupportThread[]>([]);

  useEffect(() => {
    getMyThreads(userId)
      .then((list) => {
        setThreads(list);
        // They are on screen now, so they count as read.
        if (list.some((t) => t.replies.some((r) => r.from_admin && !r.read_at))) return markRepliesRead();
      })
      .catch((e) => console.warn('getMyThreads failed', e));
  }, [userId, refresh]);

  // Arriving from the "we replied" notice: the threads load late, so scroll once they're in.
  const loaded = threads.length > 0;
  useEffect(() => {
    if (loaded && window.location.hash === '#support') document.getElementById('support')?.scrollIntoView({ block: 'start' });
  }, [loaded]);

  if (threads.length === 0) return null;

  return (
    <div id="support" className="mt-4 flex flex-col gap-3">
      <p className="ps-mono">Your messages</p>
      {[...threads].sort((a, b) => lastUserActivity(b.created_at, b.replies) - lastUserActivity(a.created_at, a.replies)).map((t) => (
        <div key={t.id} className="rounded-card bg-surface border border-line p-4">
          <p className="text-sm font-semibold text-ink-900 font-ui whitespace-pre-wrap break-words">{t.message}</p>
          {t.replies.length === 0 ? (
            <p className="mt-1 text-xs text-ink-500 font-ui">Sent. We'll reply here.</p>
          ) : (
            <Thread
              feedbackId={t.id}
              ownerId={userId}
              replies={t.replies}
              onSent={(reply) => setThreads((all) => all.map((x) => (x.id === t.id ? { ...x, replies: [...x.replies, reply] } : x)))}
            />
          )}
        </div>
      ))}
    </div>
  );
}
