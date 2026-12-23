import { useState } from 'react';
import { sendReply, type Reply } from '../../services/support';
import { cn } from '../../lib/utils';

const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

interface Props {
  feedbackId: string;
  ownerId: string;
  replies: Reply[];
  /** True on the admin page: decides who is "You" and who the new reply comes from. */
  asAdmin?: boolean;
  onSent: (reply: Reply) => void;
}

/** The replies under one feedback message, and the box to add one. */
export function Thread({ feedbackId, ownerId, replies, asAdmin = false, onSent }: Props) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    setFailed(false);
    try {
      onSent(await sendReply(feedbackId, ownerId, text, asAdmin));
      setText('');
      setOpen(false);
    } catch (err) {
      console.warn('sendReply failed', err);
      setFailed(true);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="mt-2 flex flex-col gap-2 font-ui">
      {replies.map((r) => {
        const mine = r.from_admin === asAdmin;
        return (
          <div key={r.id} className={cn('max-w-[85%] rounded-card px-3 py-2', mine ? 'self-end bg-gold-50' : 'self-start bg-ink-900/5')}>
            <p className="text-[11px] font-semibold text-ink-500">
              {mine ? 'You' : r.from_admin ? 'Curi team' : 'User'} · {when(r.created_at)}
            </p>
            <p className="text-sm text-ink-900 leading-relaxed whitespace-pre-wrap break-words">{r.message}</p>
          </div>
        );
      })}

      {open ? (
        <form onSubmit={submit} className="flex flex-col gap-2">
          <textarea
            autoFocus
            rows={3}
            maxLength={2000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-label="Your reply"
            placeholder="Write your reply"
            className="w-full rounded-control border border-line-strong bg-paper p-3 text-sm text-ink-900 resize-none focus:outline-none focus:ring-2 focus:ring-ember-500/30"
          />
          {failed && <p role="alert" className="text-xs text-ember-600">That didn't send. Please try again.</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 rounded-control text-sm font-semibold text-ink-500">Cancel</button>
            <button type="submit" disabled={sending || !text.trim()} className="px-4 py-2 rounded-control bg-ember-600 text-on-ember text-sm font-semibold disabled:opacity-50">
              {sending ? 'Sending...' : 'Send reply'}
            </button>
          </div>
        </form>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className="self-start text-sm font-semibold text-ember-600 py-1">
          Reply
        </button>
      )}
    </div>
  );
}
