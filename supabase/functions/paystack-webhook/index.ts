// Paystack → us. Deploy with --no-verify-jwt (Paystack has no Supabase login); the signature is the proof.
// Keeps access in step with Paystack: renewals extend it, cancellations let it run out, failed payments flag it.
// Handles every price point of Curi Plus, Pro and Max (was Stories-only).
import {
  activatePlan,
  admin,
  isTier,
  json,
  PAYSTACK_SECRET,
  planForCode,
  retireSubscription,
  type BillingInterval,
} from "../_shared/plan.ts";

const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

async function validSignature(raw: string, signature: string | null) {
  if (!signature || !PAYSTACK_SECRET) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(PAYSTACK_SECRET), { name: "HMAC", hash: "SHA-512" }, false, ["sign"]);
  const expected = hex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(raw)));
  if (expected.length !== signature.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
  return diff === 0;
}

async function userIdForCustomer(customerCode?: string) {
  if (!customerCode) return null;
  const { data } = await admin.from("plan_subscriptions").select("user_id").eq("provider_customer_code", customerCode).maybeSingle();
  return data?.user_id ?? null;
}

Deno.serve(async (req) => {
  const raw = await req.text();
  if (!(await validSignature(raw, req.headers.get("x-paystack-signature")))) return json({ error: "Bad signature" }, 401);

  const event = JSON.parse(raw);
  const d = event.data ?? {};
  const eventId = `${event.event}:${d.id ?? d.reference ?? d.subscription_code ?? crypto.randomUUID()}`;

  // Already handled this delivery (Paystack retries): acknowledge and stop.
  const { error: dup } = await admin.from("payment_events").insert({ provider: "paystack", event_id: eventId, event_type: event.event, payload: event });
  if (dup?.code === "23505") return json({ ok: true, duplicate: true });
  if (dup) throw dup;

  try {
    // Ignore anything that is not one of our plans (the same Paystack account may sell other things).
    const planCode: string | undefined = d.plan?.plan_code ?? (typeof d.plan === "string" ? d.plan : undefined);
    if (planCode && !planForCode(planCode)) return json({ ok: true, ignored: true });

    switch (event.event) {
      case "charge.success": {
        // First payment carries our user id + interval in metadata. Renewals do not, so find
        // the member by their Paystack customer, and derive the interval from the plan code.
        const metaInterval = d.metadata?.product === "plus" ? (d.metadata?.interval as BillingInterval) : undefined;
        const userId = metaInterval ? d.metadata?.user_id : await userIdForCustomer(d.customer?.customer_code);
        const fromCode = planForCode(planCode);
        const interval = metaInterval ?? fromCode?.interval;
        const tier = metaInterval && isTier(d.metadata?.tier) ? d.metadata.tier : fromCode?.tier ?? "plus";
        if (userId && interval) {
          await activatePlan({
            userId, tier, interval,
            customerCode: d.customer?.customer_code,
            reference: d.reference,
            paidAt: d.paid_at,
            amountKobo: d.amount,
            currency: d.currency,
          });
        }
        break;
      }
      case "subscription.create": {
        // Carries the codes needed to let a member manage or cancel. Match by customer.
        const userId = await userIdForCustomer(d.customer?.customer_code);
        // Paystack can send this before charge.success has saved the customer. Fail so it
        // retries; dropping it would leave the member unable to manage or cancel.
        if (!userId) throw new Error("No member for this customer yet");
        const { data: old } = await admin.from("plan_subscriptions")
          .select("provider_subscription_code, provider_email_token").eq("user_id", userId).maybeSingle();
        if (old?.provider_subscription_code !== d.subscription_code) {
          await retireSubscription(old?.provider_subscription_code, old?.provider_email_token);
        }
        const { error } = await admin.from("plan_subscriptions").update({
          ...(planCode ? { provider_plan_code: planCode } : {}),
          provider_subscription_code: d.subscription_code,
          provider_email_token: d.email_token,
          updated_at: new Date().toISOString(),
        }).eq("user_id", userId);
        if (error) throw error;
        break;
      }
      case "subscription.not_renew":
      case "subscription.disable": {
        // They keep access until the period they paid for ends; it just stops renewing.
        await admin.from("plan_subscriptions").update({
          status: event.event === "subscription.disable" ? "cancelled" : "non_renewing",
          updated_at: new Date().toISOString(),
        }).eq("provider_subscription_code", d.subscription_code ?? d.subscription?.subscription_code);
        break;
      }
      case "invoice.payment_failed": {
        await admin.from("plan_subscriptions").update({ status: "past_due", updated_at: new Date().toISOString() })
          .eq("provider_subscription_code", d.subscription?.subscription_code ?? d.subscription_code);
        break;
      }
    }
    return json({ ok: true });
  } catch (err) {
    console.error("paystack-webhook failed:", (err as Error).message);
    // Forget the event so Paystack's retry is processed instead of skipped as a duplicate.
    await admin.from("payment_events").delete().eq("provider", "paystack").eq("event_id", eventId);
    return json({ error: "retry" }, 500);
  }
});
