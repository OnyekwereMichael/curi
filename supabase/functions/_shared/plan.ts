// Shared by plan-billing and paystack-webhook. Server-only: uses the service role key and
// the Paystack secret. Generalizes _shared/stories.ts for a multi-price-point paid tier.
import { createClient } from "npm:@supabase/supabase-js@2";

export const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

export const PAYSTACK_SECRET = Deno.env.get("PAYSTACK_SECRET_KEY") ?? "";

export type BillingInterval = "monthly" | "quarterly" | "yearly" | "student_monthly";
export const BILLING_INTERVALS: BillingInterval[] = ["monthly", "quarterly", "yearly", "student_monthly"];

export type Tier = "plus" | "pro" | "max";
export const TIERS: Tier[] = ["plus", "pro", "max"];
/** A higher rank includes everything below it. */
export const TIER_RANK: Record<Tier, number> = { plus: 1, pro: 2, max: 3 };
export const TIER_NAME: Record<Tier, string> = { plus: "Curi Plus", pro: "Curi Pro", max: "Curi Max" };
export const isTier = (value: unknown): value is Tier => TIERS.includes(value as Tier);

const env = (name: string) => Deno.env.get(name) ?? "";
const price = (name: string, fallback: number) => Number(Deno.env.get(name) ?? fallback);

/** One Paystack Plan code per price point, created in the dashboard. Fixes the price, not the app. */
export const PLAN_CODES: Record<Tier, Record<BillingInterval, string>> = {
  plus: {
    monthly: env("PAYSTACK_PLUS_MONTHLY_CODE"),
    quarterly: env("PAYSTACK_PLUS_QUARTERLY_CODE"),
    yearly: env("PAYSTACK_PLUS_YEARLY_CODE"),
    student_monthly: env("PAYSTACK_PLUS_STUDENT_CODE"),
  },
  pro: {
    monthly: env("PAYSTACK_PRO_MONTHLY_CODE"),
    quarterly: env("PAYSTACK_PRO_QUARTERLY_CODE"),
    yearly: env("PAYSTACK_PRO_YEARLY_CODE"),
    student_monthly: env("PAYSTACK_PRO_STUDENT_CODE"),
  },
  max: {
    monthly: env("PAYSTACK_MAX_MONTHLY_CODE"),
    quarterly: env("PAYSTACK_MAX_QUARTERLY_CODE"),
    yearly: env("PAYSTACK_MAX_YEARLY_CODE"),
    student_monthly: "", // Max has no student price.
  },
};

export const PRICE_KOBO: Record<Tier, Record<BillingInterval, number>> = {
  plus: {
    monthly: price("PLUS_PRICE_MONTHLY_KOBO", 150000), // ₦1,500
    quarterly: price("PLUS_PRICE_QUARTERLY_KOBO", 400000), // ₦4,000
    yearly: price("PLUS_PRICE_YEARLY_KOBO", 1500000), // ₦15,000
    student_monthly: price("PLUS_PRICE_STUDENT_KOBO", 80000), // ₦800
  },
  pro: {
    monthly: price("PRO_PRICE_MONTHLY_KOBO", 240000), // ₦2,400
    quarterly: price("PRO_PRICE_QUARTERLY_KOBO", 650000), // ₦6,500
    yearly: price("PRO_PRICE_YEARLY_KOBO", 2400000), // ₦24,000
    student_monthly: price("PRO_PRICE_STUDENT_KOBO", 130000), // ₦1,300
  },
  max: {
    monthly: price("MAX_PRICE_MONTHLY_KOBO", 450000), // ₦4,500
    quarterly: price("MAX_PRICE_QUARTERLY_KOBO", 1200000), // ₦12,000
    yearly: price("MAX_PRICE_YEARLY_KOBO", 4500000), // ₦45,000
    student_monthly: Infinity, // Not sold, so no payment can ever match it.
  },
};

/** Where Paystack sends people back to after paying, e.g. https://trycuri.app/membership */
export const RETURN_URL = Deno.env.get("PLUS_RETURN_URL") ?? "";

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

export async function paystack(path: string, init: RequestInit = {}) {
  const res = await fetch(`https://api.paystack.co${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${PAYSTACK_SECRET}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body?.status === false) throw new Error(body?.message ?? `Paystack ${res.status}`);
  return body.data;
}

const DAY = 86_400_000;
const INTERVAL_MONTHS: Record<BillingInterval, number> = { monthly: 1, quarterly: 3, yearly: 12, student_monthly: 1 };

/** The period this payment bought, plus 2 days so a renewal that posts late never locks a paying member out. */
export const periodEndFrom = (interval: BillingInterval, paidAt?: string) => {
  const end = paidAt ? new Date(paidAt) : new Date();
  end.setUTCMonth(end.getUTCMonth() + INTERVAL_MONTHS[interval]);
  return new Date(end.getTime() + 2 * DAY).toISOString();
};

/** Stops an old Paystack subscription, so a member who switches is not charged for both. */
export async function retireSubscription(code?: string | null, token?: string | null) {
  if (!code || !token) return;
  try {
    await paystack("/subscription/disable", { method: "POST", body: JSON.stringify({ code, token }) });
  } catch (err) {
    // Already disabled, or Paystack is unreachable. Logged so it can be cancelled by hand.
    console.error(`could not disable subscription ${code}:`, (err as Error).message);
  }
}

/** A paid, successful charge: turn access on (or extend/upgrade it). Idempotent per reference. */
export async function activatePlan(opts: {
  userId: string;
  customerCode?: string;
  reference: string;
  paidAt?: string;
  amountKobo: number;
  currency: string;
  tier: Tier;
  interval: BillingInterval;
}) {
  if (opts.currency !== "NGN" || opts.amountKobo < PRICE_KOBO[opts.tier][opts.interval]) {
    throw new Error("Payment does not match the price");
  }
  const periodEnd = periodEndFrom(opts.interval, opts.paidAt);
  const { data: existing, error: readError } = await admin
    .from("plan_subscriptions")
    .select("plan, last_reference, current_period_end, provider_plan_code, provider_subscription_code, provider_email_token")
    .eq("user_id", opts.userId)
    .maybeSingle();
  if (readError) throw readError;

  if (existing) {
    // The same charge arrives from both verify and the webhook, and an old reference can be
    // replayed. Neither may undo a later cancellation or shorten access already paid for.
    if (existing.last_reference === opts.reference) return;
    const rank = TIER_RANK[opts.tier];
    const oldRank = TIER_RANK[existing.plan as Tier] ?? 0;
    const active = new Date(existing.current_period_end) > new Date();
    // An old Plus renewal must never take Pro away from someone who has upgraded.
    if (active && rank < oldRank) return;
    if (existing.last_reference && rank <= oldRank && new Date(existing.current_period_end) >= new Date(periodEnd)) return;
    if (new Date(periodEnd) <= new Date()) return;
  }

  const planCode = PLAN_CODES[opts.tier][opts.interval];
  const switched = !!existing?.provider_plan_code && existing.provider_plan_code !== planCode;
  if (switched) await retireSubscription(existing.provider_subscription_code, existing.provider_email_token);

  const { error } = await admin.from("plan_subscriptions").upsert(
    {
      user_id: opts.userId,
      plan: opts.tier,
      status: "active",
      billing_interval: opts.interval,
      price_kobo: opts.amountKobo,
      current_period_end: periodEnd,
      provider: "paystack",
      provider_customer_code: opts.customerCode ?? null,
      provider_plan_code: planCode,
      // The new subscription's codes arrive in their own webhook.
      ...(switched ? { provider_subscription_code: null, provider_email_token: null } : {}),
      last_reference: opts.reference,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
  if (error) throw error;
}

export async function userFromAuthHeader(req: Request) {
  const token = req.headers.get("Authorization")?.replace("Bearer ", "");
  if (!token) return null;
  const { data, error } = await admin.auth.getUser(token);
  return error || !data?.user ? null : data.user;
}

/** Which tier and interval does this Paystack plan code belong to? Used by the webhook on
 * renewals, which carry the plan code but not our own checkout metadata. */
export function planForCode(planCode?: string): { tier: Tier; interval: BillingInterval } | null {
  if (!planCode) return null;
  for (const tier of TIERS) {
    for (const interval of BILLING_INTERVALS) if (PLAN_CODES[tier][interval] === planCode) return { tier, interval };
  }
  return null;
}
