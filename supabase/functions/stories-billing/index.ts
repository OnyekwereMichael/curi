// Authenticated billing actions for Stories. The app sends { action }, we talk to Paystack with the secret key.
//   checkout  → start a Paystack payment for the Stories plan, returns { url }
//   verify    → after Paystack redirects back, confirm the payment and turn access on right away, returns { active }
//   manage    → a Paystack link where the member can update their card or cancel, returns { url }
import { activate, admin, corsHeaders, json, paystack, PAYSTACK_SECRET, PLAN_CODE, PRICE_KOBO, RETURN_URL, userFromAuthHeader } from "../_shared/stories.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    if (!PAYSTACK_SECRET || !PLAN_CODE || !RETURN_URL) return json({ error: "Payments are not set up yet" }, 503);

    const user = await userFromAuthHeader(req);
    if (!user) return json({ error: "Invalid session" }, 401);
    if (!user.email) return json({ error: "Your account needs an email address to subscribe" }, 400);

    const { action, reference } = await req.json();

    if (action === "checkout") {
      const data = await paystack("/transaction/initialize", {
        method: "POST",
        body: JSON.stringify({
          email: user.email,
          amount: PRICE_KOBO,
          currency: "NGN",
          plan: PLAN_CODE, // the plan sets the recurring charge
          callback_url: RETURN_URL,
          metadata: { user_id: user.id, product: "stories" },
        }),
      });
      return json({ url: data.authorization_url, reference: data.reference });
    }

    if (action === "verify") {
      if (typeof reference !== "string" || !reference) return json({ error: "Missing reference" }, 400);
      const tx = await paystack(`/transaction/verify/${encodeURIComponent(reference)}`);
      // Only the account that started this payment can claim it.
      if (tx.status !== "success" || tx.metadata?.user_id !== user.id || tx.metadata?.product !== "stories") {
        return json({ active: false });
      }
      await activate({
        userId: user.id,
        customerCode: tx.customer?.customer_code,
        reference: tx.reference,
        paidAt: tx.paid_at,
        amountKobo: tx.amount,
        currency: tx.currency,
      });
      return json({ active: true });
    }

    if (action === "manage") {
      const { data: sub } = await admin.from("story_subscriptions").select("provider_subscription_code").eq("user_id", user.id).maybeSingle();
      if (!sub?.provider_subscription_code) return json({ error: "No subscription to manage yet. It appears a minute after your first payment." }, 404);
      const data = await paystack(`/subscription/${sub.provider_subscription_code}/manage/link`);
      return json({ url: data.link });
    }

    return json({ error: "Unknown action" }, 400);
  } catch (err) {
    console.error("stories-billing failed:", (err as Error).message);
    return json({ error: "Something went wrong with the payment. You have not been charged twice." }, 500);
  }
});
