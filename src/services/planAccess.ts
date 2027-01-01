import { supabase } from '../lib/superbase';
import type { BillingInterval, Tier } from '../lib/planConfig';
import { functionErrorBody } from './functionError';

export interface PlanAccess {
  /** The paid tier; null for a free user. Each tier includes everything below it. */
  plan: 'plus' | 'pro' | 'max' | null;
  /** May this person use Plus features right now? Decided by the server, never by the app. */
  active: boolean;
  status: 'none' | 'trialing' | 'active' | 'non_renewing' | 'past_due' | 'cancelled' | 'admin' | 'family';
  /** True while the subscription will charge again. False once cancelled/trialing (access runs to periodEnd/trialEndsAt). */
  renews: boolean;
  periodEnd: string | null;
  billingInterval: BillingInterval | null;
  trialEndsAt: string | null;
  /** True only if this user has never started a trial before. */
  trialEligible: boolean;
  maxShields: number;
  streakRepairAvailable: boolean;
  aiCoach: { dailyLimit: number; usedToday: number };
}

export const NO_ACCESS: PlanAccess = {
  plan: null,
  active: false,
  status: 'none',
  renews: false,
  periodEnd: null,
  billingInterval: null,
  trialEndsAt: null,
  trialEligible: false,
  maxShields: 2,
  streakRepairAvailable: false,
  aiCoach: { dailyLimit: 3, usedToday: 0 },
};

export async function getPlanAccess(): Promise<PlanAccess> {
  const { data, error } = await supabase.rpc('plan_access_status');
  if (error) throw error;
  return { ...NO_ACCESS, ...(data as Partial<PlanAccess>) };
}

async function billing<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke('plan-billing', { body });
  // The function answers errors with { error: "..." }; show that instead of a generic transport message.
  const message = error ? (await functionErrorBody(error))?.error ?? error.message : null;
  if (message) throw new Error(message);
  return data as T;
}

/** Starts a Paystack payment for the chosen price point; resolves to the Paystack page the person should be sent to. */
export async function startPlanCheckout(tier: Tier, interval: BillingInterval): Promise<string> {
  return (await billing<{ url: string }>({ action: 'checkout', tier, interval })).url;
}

/** After Paystack sends the person back, confirm the payment so access turns on without waiting for the webhook. */
export async function verifyPlanPayment(reference: string): Promise<boolean> {
  return (await billing<{ active: boolean }>({ action: 'verify', reference })).active;
}

/** A Paystack page to update a card or cancel. */
export async function openPlanBilling(): Promise<string> {
  return (await billing<{ url: string }>({ action: 'manage' })).url;
}

/** Begins the no-card 7-day Plus trial. Works even before Paystack is set up. */
export async function startPlusTrial(): Promise<{ active: boolean; trialEndsAt: string }> {
  return billing<{ active: boolean; trialEndsAt: string }>({ action: 'start_trial' });
}
