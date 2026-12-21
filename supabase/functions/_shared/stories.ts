// Shared by stories-billing and paystack-webhook. Server-only: uses the service role key and the Paystack secret.
import { createClient } from "npm:@supabase/supabase-js@2";

export const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

export const PAYSTACK_SECRET = Deno.env.get("PAYSTACK_SECRET_KEY") ?? "";
/** The Paystack plan (NGN 1,200 / monthly) created in the dashboard. It fixes the price, not the app. */
export const PLAN_CODE = Deno.env.get("PAYSTACK_STORIES_PLAN_CODE") ?? "";
export const PRICE_KOBO = Number(Deno.env.get("STORIES_PRICE_KOBO") ?? "120000");
/** Where Paystack sends people back to after paying, e.g. https://curi.example/stories */
export const RETURN_URL = Deno.env.get("STORIES_RETURN_URL") ?? "";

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
/** A month of access, plus 2 days so a renewal that posts late never locks a paying member out. */
const periodEndFrom = (paidAt?: string, nextPayment?: string) => {
  if (nextPayment) return new Date(new Date(nextPayment).getTime() + 2 * DAY).toISOString();
  const base = paidAt ? new Date(paidAt).getTime() : Date.now();
  return new Date(base + 33 * DAY).toISOString();
};

/** A paid, successful charge for the Stories plan: turn access on (or extend it). Idempotent per reference. */
export async function activate(opts: {
  userId: string;
  customerCode?: string;
  reference: string;
  paidAt?: string;
  amountKobo: number;
  currency: string;
}) {
  if (opts.currency !== "NGN" || opts.amountKobo < PRICE_KOBO) throw new Error("Payment does not match the Stories price");
  const { error } = await admin.from("story_subscriptions").upsert(
    {
      user_id: opts.userId,
      status: "active",
      current_period_end: periodEndFrom(opts.paidAt),
      provider: "paystack",
      provider_customer_code: opts.customerCode ?? null,
      last_reference: opts.reference,
      amount_kobo: opts.amountKobo,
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

export { periodEndFrom };
