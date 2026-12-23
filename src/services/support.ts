import { supabase } from '../lib/superbase';

export interface Reply {
  id: string;
  feedback_id: string;
  from_admin: boolean;
  message: string;
  created_at: string;
  read_at: string | null;
}

export interface SupportThread {
  id: string;
  message: string;
  created_at: string;
  replies: Reply[];
}

const REPLY_COLUMNS = 'id, feedback_id, from_admin, message, created_at, read_at';

export function groupByThread(replies: Reply[]) {
  const map: Record<string, Reply[]> = {};
  for (const r of replies) (map[r.feedback_id] ??= []).push(r);
  return map;
}

/** The signed-in user's own messages with their replies, newest first. */
export async function getMyThreads(userId: string): Promise<SupportThread[]> {
  const [messages, replies] = await Promise.all([
    supabase.from('feedback').select('id, message, created_at').eq('user_id', userId).order('created_at', { ascending: false }).limit(10),
    supabase.from('feedback_replies').select(REPLY_COLUMNS).eq('user_id', userId).order('created_at'),
  ]);
  if (messages.error) throw messages.error;
  if (replies.error) throw replies.error;
  const byThread = groupByThread(replies.data);
  return messages.data.map((m) => ({ ...m, replies: byThread[m.id] ?? [] }));
}

/** Every reply, for the admin inbox (row security only allows this to admins). */
export async function getAllReplies(): Promise<Record<string, Reply[]>> {
  const { data, error } = await supabase.from('feedback_replies').select(REPLY_COLUMNS).order('created_at');
  if (error) throw error;
  return groupByThread(data);
}

export async function sendReply(feedbackId: string, ownerId: string, message: string, fromAdmin: boolean): Promise<Reply> {
  const { data, error } = await supabase
    .from('feedback_replies')
    .insert({ feedback_id: feedbackId, user_id: ownerId, from_admin: fromAdmin, message: message.trim() })
    .select(REPLY_COLUMNS)
    .single();
  if (error) throw error;
  // The reply is saved either way; a failed email only gets logged.
  void supabase.functions
    .invoke('send-support-email', { body: { replyId: data.id } })
    .then(({ error: mailError }) => mailError && console.warn('support email failed', mailError));
  return data;
}

export async function getUnreadReplyCount(userId: string): Promise<number> {
  const { data, error } = await supabase.from('feedback_replies').select('id').eq('user_id', userId).eq('from_admin', true).is('read_at', null);
  if (error) throw error;
  return data.length;
}

export async function markRepliesRead() {
  const { error } = await supabase.rpc('mark_support_read');
  if (error) throw error;
}

const SEEN_KEY = 'curi:support-inbox-seen';
export const markAdminInboxSeen = () => localStorage.setItem(SEEN_KEY, new Date().toISOString());

/** Admins: answers from users since the inbox was last opened on this device. */
export async function getNewUserAnswerCount(): Promise<number> {
  const since = localStorage.getItem(SEEN_KEY) ?? new Date(0).toISOString();
  const { data, error } = await supabase.from('feedback_replies').select('id').eq('from_admin', false).gt('created_at', since);
  if (error) throw error;
  return data.length;
}

/** When the user last wrote in this thread, so their answer brings it back to the top. */
export const lastUserActivity = (createdAt: string, replies: Reply[] = []) =>
  Math.max(Date.parse(createdAt), ...replies.filter((r) => !r.from_admin).map((r) => Date.parse(r.created_at)));
