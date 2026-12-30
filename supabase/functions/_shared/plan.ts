// Shared by plan-billing and paystack-webhook. Server-only: uses the service role key and
// the Paystack secret. Generalizes _shared/stories.ts for a multi-price-point paid tier.
import { createClient } from "npm:@supabase/supabase-js@2";

export const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

export const PAYSTACK_SECRET = Deno.env.get("PAYSTACK_SECRET_KEY") ?? "";

export type BillingInterval = "monthly" | "quarterly" | "yearly" | "student_monthly";
export const BILLING_INTERVALS: BillingInterval[] = ["monthly", "quarterly", "yearly", "student_monthly"];

/** One Paystack Plan code per price point, created in the dashboard. Fixes the price, not the app. */
export const PLUS_PLAN_CODES: Record<BillingInterval, string> = {
  monthly: Deno.env.get("PAYSTACK_PLUS_MONTHLY_CODE") ?? "",
  quarterly: Deno.env.get("PAYSTACK_PLUS_QUARTERLY_CODE") ?? "",
  yearly: Deno.env.get("PAYSTACK_PLUS_YEARLY_CODE") ?? "",
  student_monthly: Deno.env.get("PAYSTACK_PLUS_STUDENT_CODE") ?? "",
};

export const PLUS_PRICE_KOBO: Record<BillingInterval, number> = {
  monthly: Number(Deno.env.get("PLUS_PRICE_MONTHLY_KOBO") ?? "150000"), // ₦1,500
  quarterly: Number(Deno.env.get("PLUS_PRICE_QUARTERLY_KOBO") ?? "400000"), // ₦4,000
  yearly: Number(Deno.env.get("PLUS_PRICE_YEARLY_KOBO") ?? "1500000"), // ₦15,000
  student_monthly: Number(Deno.env.get("PLUS_PRICE_STUDENT_KOBO") ?? "80000"), // ₦800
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
/** A period of access, plus 2 days so a renewal that posts late never locks a paying member out. */
export const periodEndFrom = (paidAt?: string, nextPayment?: string) => {
  if (nextPayment) return new Date(new Date(nextPayment).getTime() + 2 * DAY).toISOString();
  const base = paidAt ? new Date(paidAt).getTime() : Date.now();
  return new Date(base + 33 * DAY).toISOString();
};

/** A paid, successful charge for Plus: turn access on (or extend/upgrade it). Idempotent per reference. */
export async function activatePlan(opts: {
  userId: string;
  customerCode?: string;
  reference: string;
  paidAt?: string;
  amountKobo: number;
  currency: string;
  interval: BillingInterval;
}) {
  if (opts.currency !== "NGN" || opts.amountKobo < PLUS_PRICE_KOBO[opts.interval]) {
    throw new Error("Payment does not match the Plus price");
  }
  const { error } = await admin.from("plan_subscriptions").upsert(
    {
      user_id: opts.userId,
      plan: "plus",
      status: "active",
      billing_interval: opts.interval,
      price_kobo: opts.amountKobo,
      current_period_end: periodEndFrom(opts.paidAt),
      provider: "paystack",
      provider_customer_code: opts.customerCode ?? null,
      provider_plan_code: PLUS_PLAN_CODES[opts.interval],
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

/** Reverse-lookup: which billing interval does this Paystack plan code belong to? Used by the
 * webhook on renewals, which carry the plan code but not our own checkout metadata. */
export function intervalForPlanCode(planCode?: string): BillingInterval | null {
  if (!planCode) return null;
  for (const interval of BILLING_INTERVALS) if (PLUS_PLAN_CODES[interval] === planCode) return interval;
  return null;
}
