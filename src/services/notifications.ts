import { supabase } from '../lib/superbase';

export interface Notice {
  id: string;
  title: string;
  body: string;
  link: string | null;
  created_at: string;
}

/** The latest notifications for this user (their own plus announcements) and when they last looked. */
export async function getInbox(userId: string): Promise<{ items: Notice[]; seenAt: string }> {
  const [list, seen] = await Promise.all([
    supabase.from('notifications').select('id, title, body, link, created_at').order('created_at', { ascending: false }).limit(30),
    supabase.from('notification_seen').select('seen_at').eq('user_id', userId).maybeSingle(),
  ]);
  if (list.error) throw list.error;
  if (seen.error) throw seen.error;
  return { items: list.data, seenAt: seen.data?.seen_at ?? new Date(0).toISOString() };
}

export async function markInboxSeen() {
  const { error } = await supabase.rpc('mark_notifications_seen');
  if (error) throw error;
}

/** Admins only (the database enforces it): a notification every user sees. */
export async function postAnnouncement(title: string, body: string) {
  const { error } = await supabase.from('notifications').insert({ title: title.trim(), body: body.trim() });
  if (error) throw error;
}
