// Curi Plus: after learning a word, write your own sentence using it and get graded by an
// LLM. Free users get 3 checks a day, Plus gets 10 — enforced server-side (claim_ai_coach_usage)
// since this costs real money per call. Fails closed with 503 if OPENAI_API_KEY isn't set.
import { admin, corsHeaders, json, userFromAuthHeader } from "../_shared/plan.ts";
import { askJson, OPENAI_API_KEY } from "../_shared/openai.ts";

interface CoachResult {
  correct: boolean;
  feedback: string;
  rephrase: string;
}

const SCHEMA = {
  type: "object",
  properties: { correct: { type: "boolean" }, feedback: { type: "string" }, rephrase: { type: "string" } },
  required: ["correct", "feedback", "rephrase"],
  additionalProperties: false,
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    if (!OPENAI_API_KEY) return json({ error: "The sentence coach is not set up yet" }, 503);

    const user = await userFromAuthHeader(req);
    if (!user) return json({ error: "Invalid session" }, 401);

    const { word, definition, sentence } = await req.json();
    if (typeof word !== "string" || !word || typeof sentence !== "string" || !sentence.trim()) {
      return json({ error: "Missing word or sentence" }, 400);
    }
    // Every character is paid for, so cap what a caller can send.
    if (word.length > 60 || sentence.length > 300 || String(definition ?? "").length > 600) {
      return json({ error: "Keep your sentence under 300 characters." }, 400);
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
      const parsed = await askJson<CoachResult>(
        `You are Curi's sentence coach for English vocabulary learners. A learner studied the word "${word}" ` +
          `(meaning: ${definition ?? "no definition given"}) and wrote a sentence using it. Judge whether it uses ` +
          `the word correctly (right part of speech, right meaning, reasonably natural). The learner may be a ` +
          `teenager, so keep it suitable for all ages. feedback: one short, encouraging line (max about 20 words) ` +
          `naming the mistake if any. rephrase: a more natural version of their sentence that still uses the word.`,
        [{ role: "user", content: `Their sentence: "${sentence}"` }],
        SCHEMA,
      );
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
