import { useState } from 'react';
import { postAnnouncement } from '../../services/notifications';

/** Admin page: write a notification that lands in every user's bell. */
export function AnnouncementForm() {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<'sent' | 'failed' | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || sending) return;
    if (!window.confirm('Send this to every user?')) return;
    setSending(true);
    setResult(null);
    try {
      await postAnnouncement(title, body);
      setTitle('');
      setBody('');
      setResult('sent');
    } catch (err) {
      console.warn('postAnnouncement failed', err);
      setResult('failed');
    } finally {
      setSending(false);
    }
  }

  const field = 'w-full rounded-xl border border-ink/15 bg-paper p-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-ember/30';

  return (
    <form onSubmit={submit} className="bg-paper rounded-2xl border border-ink/10 shadow-sm p-5 flex flex-col gap-3">
      <p className="font-bold text-sm text-ink">Announce to everyone</p>
      <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} aria-label="Title" placeholder="Title" className={field} />
      <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={2000} rows={3} aria-label="Message" placeholder="Message (optional)" className={`${field} resize-none`} />
      <div className="flex items-center justify-between gap-3">
        <span role="status" className="text-xs text-faded-ink">
          {result === 'sent' && 'Sent. It is now in everyone’s bell.'}
          {result === 'failed' && 'That didn’t send. Please try again.'}
        </span>
        <button type="submit" disabled={sending || !title.trim()} className="px-4 py-2 rounded-xl bg-ember text-on-ember text-sm font-semibold disabled:opacity-50">
          {sending ? 'Sending...' : 'Send to everyone'}
        </button>
      </div>
    </form>
  );
}
