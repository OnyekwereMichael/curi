// Curi Plus: after learning a word, write your own sentence using it and get graded by an
// LLM. Free users get 3 checks a day, Plus gets 10 — enforced server-side (claim_ai_coach_usage)
// since this costs real money per call. Fails closed with 503 if ANTHROPIC_API_KEY isn't set.
import { admin, corsHeaders, json, userFromAuthHeader } from "../_shared/plan.ts";

const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY") ?? "";
const MODEL = Deno.env.get("ANTHROPIC_SENTENCE_COACH_MODEL") ?? "claude-haiku-4-5";

interface CoachResult {
  correct: boolean;
  feedback: string;
  rephrase: string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    if (!ANTHROPIC_API_KEY) return json({ error: "The sentence coach is not set up yet" }, 503);

    const user = await userFromAuthHeader(req);
    if (!user) return json({ error: "Invalid session" }, 401);

    const { word, definition, sentence } = await req.json();
    if (typeof word !== "string" || !word || typeof sentence !== "string" || !sentence.trim()) {
      return json({ error: "Missing word or sentence" }, 400);
    }

    // Entitlement check, straight off the service-role tables — edge functions have no
    // auth.uid() context, so they can't call the plan_access_status() RPC (same reason
    // plan-billing never calls it either).
    const [{ data: adminRow }, { data: sub }] = await Promise.all([
      admin.from("admins").select("user_id").eq("user_id", user.id).maybeSingle(),
      admin.from("plan_subscriptions").select("current_period_end").eq("user_id", user.id).maybeSingle(),
    ]);
    const active = !!adminRow || (!!sub && new Date(sub.current_period_end) > new Date());
    const dailyLimit = active ? 10 : 3;

    const today = new Date().toISOString().split("T")[0]; // UTC date, matching dailyPlan.ts's convention
    const { data: claimed, error: claimError } = await admin.rpc("claim_ai_coach_usage", {
      p_user_id: user.id,
      p_limit: dailyLimit,
      p_date: today,
    });
    if (claimError) throw claimError;
    if (claimed < 0) {
      return json(
        { error: `You've used all ${dailyLimit} checks for today. They reset tomorrow.`, usedToday: -claimed, dailyLimit },
        429,
      );
    }

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "x-api-key": ANTHROPIC_API_KEY,
          "anthropic-version": "2023-06-01",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          model: MODEL,
          max_tokens: 300,
          system:
            `You are Curi's sentence coach for English vocabulary learners. A learner studied the word "${word}" ` +
            `(meaning: ${definition ?? "no definition given"}) and wrote a sentence using it. Judge whether it uses ` +
            `the word correctly (right part of speech, right meaning, reasonably natural). Reply with ONLY this JSON, ` +
            `no other text: {"correct": boolean, "feedback": "one short, encouraging line (max ~20 words) naming the ` +
            `mistake if any", "rephrase": "a more natural version of their sentence that still uses the word"}`,
          messages: [{ role: "user", content: `Their sentence: "${sentence}"` }],
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.error?.message ?? `Anthropic ${res.status}`);

      const text = body.content?.find((b: { type: string }) => b.type === "text")?.text ?? "";
      const parsed = JSON.parse(text) as CoachResult;
      return json({ ok: true, ...parsed, usedToday: claimed, dailyLimit });
    } catch (err) {
      // Don't charge the user's daily allowance for an upstream failure.
      await admin.rpc("release_ai_coach_usage", { p_user_id: user.id, p_date: today });
      console.error("ai-sentence-coach upstream failure:", (err as Error).message);
      return json({ error: "The sentence coach is temporarily unavailable. Please try again." }, 502);
    }
  } catch (err) {
    console.error("ai-sentence-coach failed:", (err as Error).message);
    return json({ error: "Something went wrong." }, 500);
  }
});
