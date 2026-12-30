// Authenticated billing actions for Curi Plus. The app sends { action, ... }, we talk to
// Paystack with the secret key. Generalizes stories-billing for a multi-price-point tier.
//   checkout    → start a Paystack payment for the chosen price point, returns { url }
//   verify      → after Paystack redirects back, confirm the payment and turn access on, returns { active }
//   manage      → a Paystack link where the member can update their card or cancel, returns { url }
//   start_trial → begin the no-card 7-day trial, no Paystack call at all, returns { active, trialEndsAt }
import {
  activatePlan,
  admin,
  corsHeaders,
  intervalForPlanCode,
  json,
  paystack,
  PAYSTACK_SECRET,
  PLUS_PLAN_CODES,
  PLUS_PRICE_KOBO,
  RETURN_URL,
  userFromAuthHeader,
  type BillingInterval,
} from "../_shared/plan.ts";

const TRIAL_DAYS = 7;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const user = await userFromAuthHeader(req);
    if (!user) return json({ error: "Invalid session" }, 401);

    const { action, reference, interval } = await req.json();

    if (action === "checkout") {
      if (!PAYSTACK_SECRET || !RETURN_URL) return json({ error: "Payments are not set up yet" }, 503);
      const billingInterval = interval as BillingInterval;
      const planCode = PLUS_PLAN_CODES[billingInterval];
      if (!planCode) return json({ error: "Payments are not set up yet" }, 503);
      if (!user.email) return json({ error: "Your account needs an email address to subscribe" }, 400);

      if (billingInterval === "student_monthly") {
        const { data: sub } = await admin.from("plan_subscriptions").select("student_verified").eq("user_id", user.id).maybeSingle();
        if (!sub?.student_verified) {
          return json({ error: "Student pricing needs verification first — email us a photo of your student ID." }, 403);
        }
      }

      const data = await paystack("/transaction/initialize", {
        method: "POST",
        body: JSON.stringify({
          email: user.email,
          amount: PLUS_PRICE_KOBO[billingInterval],
          currency: "NGN",
          plan: planCode,
          callback_url: RETURN_URL,
          metadata: { user_id: user.id, product: "plus", interval: billingInterval },
        }),
      });
      return json({ url: data.authorization_url, reference: data.reference });
    }

    if (action === "verify") {
      if (typeof reference !== "string" || !reference) return json({ error: "Missing reference" }, 400);
      const tx = await paystack(`/transaction/verify/${encodeURIComponent(reference)}`);
      // metadata.interval is set by our own checkout above and should always be present here;
      // the plan-code fallback only guards against an edge case where it's somehow missing.
      const txInterval = (tx.metadata?.interval as BillingInterval) ?? intervalForPlanCode(typeof tx.plan === "string" ? tx.plan : tx.plan?.plan_code);
      if (tx.status !== "success" || tx.metadata?.user_id !== user.id || tx.metadata?.product !== "plus" || !txInterval) {
        return json({ active: false });
      }
      await activatePlan({
        userId: user.id,
        customerCode: tx.customer?.customer_code,
        reference: tx.reference,
        paidAt: tx.paid_at,
        amountKobo: tx.amount,
        currency: tx.currency,
        interval: txInterval,
      });
      return json({ active: true });
    }

    if (action === "manage") {
      const { data: sub } = await admin.from("plan_subscriptions").select("provider_subscription_code").eq("user_id", user.id).maybeSingle();
      if (!sub?.provider_subscription_code) return json({ error: "No subscription to manage yet. It appears a minute after your first payment." }, 404);
      const data = await paystack(`/subscription/${sub.provider_subscription_code}/manage/link`);
      return json({ url: data.link });
    }

    if (action === "start_trial") {
      const { data: existing } = await admin
        .from("plan_subscriptions")
        .select("trial_started_at, status, current_period_end")
        .eq("user_id", user.id)
        .maybeSingle();
      if (existing?.trial_started_at) return json({ error: "You've already used your Plus trial." }, 400);
      if (existing && new Date(existing.current_period_end) > new Date()) {
        return json({ error: "You're already a Plus member." }, 400);
      }

      const now = new Date();
      const trialEndsAt = new Date(now.getTime() + TRIAL_DAYS * 86_400_000);
      const { error } = await admin.from("plan_subscriptions").upsert(
        {
          user_id: user.id,
          plan: "plus",
          status: "trialing",
          trial_started_at: now.toISOString(),
          trial_ends_at: trialEndsAt.toISOString(),
          current_period_end: trialEndsAt.toISOString(),
          provider: "paystack",
          updated_at: now.toISOString(),
        },
        { onConflict: "user_id" },
      );
      if (error) throw error;
      return json({ active: true, trialEndsAt: trialEndsAt.toISOString() });
    }

    return json({ error: "Unknown action" }, 400);
  } catch (err) {
    console.error("plan-billing failed:", (err as Error).message);
    return json({ error: "Something went wrong with the payment. You have not been charged twice." }, 500);
  }
});
