import { supabase } from '../lib/superbase';

export interface StoriesAccess {
  /** May this person use Stories right now? Decided by the server, never by the app. */
  active: boolean;
  status: 'none' | 'active' | 'non_renewing' | 'past_due' | 'cancelled' | 'admin';
  /** True while the subscription will charge again. False once cancelled (access runs to periodEnd). */
  renews: boolean;
  periodEnd: string | null;
}

export const NO_ACCESS: StoriesAccess = { active: false, status: 'none', renews: false, periodEnd: null };

export async function getStoriesAccess(): Promise<StoriesAccess> {
  const { data, error } = await supabase.rpc('stories_access_status');
  if (error) throw error;
  return { ...NO_ACCESS, ...(data as Partial<StoriesAccess>) };
}

async function billing<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke('stories-billing', { body });
  // The function answers errors with { error: "..." }; show that instead of a generic transport message.
  const message = (data as { error?: string } | null)?.error ?? error?.message;
  if (message) throw new Error(message);
  return data as T;
}

/** Starts a Paystack payment; resolves to the Paystack page the person should be sent to. */
export async function startStoriesCheckout(): Promise<string> {
  return (await billing<{ url: string }>({ action: 'checkout' })).url;
}

/** After Paystack sends the person back, confirm the payment so access turns on without waiting for the webhook. */
export async function verifyStoriesPayment(reference: string): Promise<boolean> {
  return (await billing<{ active: boolean }>({ action: 'verify', reference })).active;
}

/** A Paystack page to update a card or cancel. */
export async function openStoriesBilling(): Promise<string> {
  return (await billing<{ url: string }>({ action: 'manage' })).url;
}
