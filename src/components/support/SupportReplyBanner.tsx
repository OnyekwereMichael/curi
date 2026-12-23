import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { MessageSquare } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { getUnreadReplyCount, getNewUserAnswerCount, markAdminInboxSeen } from '../../services/support';
import { supabase } from '../../lib/superbase';

const CHECK_MS = 60_000;

const STYLE = 'flex items-center justify-center gap-2 bg-gold-50 border-b border-line px-4 py-2.5 text-sm font-semibold text-gold-700 font-ui';

/** Tells a user we answered them, and tells an admin a user wrote back. Checked on each page and once a minute. */
export function SupportReplyBanner() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [unread, setUnread] = useState(0);
  const [answers, setAnswers] = useState(0);

  useEffect(() => {
    if (!user) return;
    if (pathname === '/admin') markAdminInboxSeen();
    const check = async () => {
      if (document.visibilityState !== 'visible') return;
      getUnreadReplyCount(user.id).then(setUnread).catch(() => setUnread(0));
      const { data: isAdmin } = await supabase.rpc('is_admin');
      if (isAdmin) getNewUserAnswerCount().then(setAnswers).catch(() => setAnswers(0));
    };
    check();
    const timer = setInterval(check, CHECK_MS);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, [user, pathname]);

  return (
    <>
      {unread > 0 && pathname !== '/settings' && (
        <Link to="/settings#support" className={STYLE}>
          <MessageSquare size={16} aria-hidden="true" />
          The Curi team replied to your message. Read it
        </Link>
      )}
      {answers > 0 && !pathname.startsWith('/admin') && (
        <Link to="/admin#feedback" className={STYLE}>
          <MessageSquare size={16} aria-hidden="true" />
          {answers === 1 ? 'A user answered your reply' : `${answers} new answers from users`}. Open the inbox
        </Link>
      )}
    </>
  );
}
