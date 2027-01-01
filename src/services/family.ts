import { supabase } from '../lib/superbase';

export type Family =
  | { role: 'none' }
  | { role: 'member'; active: boolean; ownerName: string | null }
  | { role: 'owner'; code: string; members: { id: string; name: string | null; joinedAt: string }[] };

async function call<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(name, args);
  if (error) throw new Error(error.message);
  return data as T;
}

export const getFamily = () => call<Family>('family_status');
/** The owner's name, or null when the link no longer works. */
export const previewFamily = (code: string) => call<string | null>('family_preview', { p_code: code });
export const joinFamily = (code: string) => call('family_join', { p_code: code });
export const leaveFamily = () => call('family_leave');
export const removeMember = (id: string) => call('family_remove', { p_member: id });
export const newFamilyLink = () => call('family_new_code');
