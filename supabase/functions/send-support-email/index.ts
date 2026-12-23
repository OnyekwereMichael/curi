// Emails the other side of a support thread: the user when the team replies, the admins when the user answers.
// The caller only names a reply; who gets mailed and what it says are read from the database here.
import { createClient } from "npm:@supabase/supabase-js@2";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY") ?? "";
const FROM_EMAIL = Deno.env.get("RESEND_FROM_EMAIL") ?? "business@mail.trycuri.app";
const SITE = "https://www.trycuri.app";
const FRESH_MS = 5 * 60_000; // an old reply can't be used to send mail again later
const ADMIN_QUIET_MS = 10 * 60_000; // several quick answers in one thread make one email

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

function corsHeaders(req: Request) {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers":
      req.headers.get("Access-Control-Request-Headers") ?? "authorization, x-client-info, apikey, content-type",
  };
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

async function send(to: string, subject: string, intro: string, quote: string, link: string, label: string) {
  const html = `<div style="background:#F6F4EF;padding:32px 16px;font-family:Helvetica,Arial,sans-serif;color:#1C2B3A">
  <div style="max-width:520px;margin:0 auto;background:#fff;border:1px solid #ece7dd;border-radius:12px;padding:28px">
    <p style="margin:0 0 20px;font-size:18px;font-weight:700">Curi</p>
    <p style="margin:0 0 16px;font-size:15px;line-height:1.6">${escapeHtml(intro)}</p>
    <p style="margin:0 0 24px;padding:12px 16px;background:#FBEFB5;border-radius:8px;font-size:15px;line-height:1.6;white-space:pre-wrap">${escapeHtml(quote)}</p>
    <a href="${link}" style="color:#D8492F;font-weight:600;font-size:15px">${label} &rarr;</a>
  </div>
</div>`;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: `Curi <${FROM_EMAIL}>`, to, subject, html, text: `${intro}\n\n${quote}\n\n${label}: ${link}` }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
}

Deno.serve(async (req) => {
  const headers = { ...corsHeaders(req), "Content-Type": "application/json" };
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });
  if (req.method === "OPTIONS") return new Response("ok", { headers });

  try {
    if (!RESEND_API_KEY) return json({ error: "Email is not configured" }, 503);

    const token = req.headers.get("Authorization")?.replace("Bearer ", "") ?? "";
    const caller = (await db.auth.getUser(token)).data?.user;
    if (!caller) return json({ error: "Unauthorized" }, 401);

    const { replyId } = await req.json().catch(() => ({}));
    const { data: reply } = await db
      .from("feedback_replies")
      .select("id, feedback_id, user_id, from_admin, message, created_at")
      .eq("id", replyId ?? "")
      .maybeSingle();
    if (!reply || Date.now() - Date.parse(reply.created_at) > FRESH_MS) return json({ error: "No such reply" }, 404);

    const { data: admins, error: adminsError } = await db.from("admins").select("user_id");
    if (adminsError) throw adminsError;
    const emailOf = async (id: string) => (await db.auth.admin.getUserById(id)).data?.user?.email;

    if (reply.from_admin) {
      if (!admins.some((a) => a.user_id === caller.id)) return json({ error: "Admins only" }, 403);
      const to = await emailOf(reply.user_id);
      if (to) await send(to, "The Curi team replied to your message", "We replied to the message you sent us:", reply.message, `${SITE}/settings#support`, "Read and reply");
      return json({ sent: !!to });
    }

    if (caller.id !== reply.user_id) return json({ error: "Not your thread" }, 403);
    const { count } = await db
      .from("feedback_replies")
      .select("id", { count: "exact", head: true })
      .eq("feedback_id", reply.feedback_id)
      .eq("from_admin", false)
      .neq("id", reply.id)
      .gte("created_at", new Date(Date.parse(reply.created_at) - ADMIN_QUIET_MS).toISOString());
    if (count) return json({ sent: false, reason: "recently notified" });

    for (const a of admins) {
      const to = await emailOf(a.user_id);
      if (to) await send(to, "A user answered your reply on Curi", `${caller.email ?? "A user"} wrote back:`, reply.message, `${SITE}/admin#feedback`, "Open the inbox");
    }
    return json({ sent: true });
  } catch (err) {
    console.error("send-support-email failed:", err instanceof Error ? err.message : err);
    return json({ error: "Could not send" }, 500);
  }
});
