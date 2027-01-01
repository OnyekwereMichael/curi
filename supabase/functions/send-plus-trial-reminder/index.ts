// supabase/functions/send-plus-trial-reminder/index.ts
//
// Curi Plus: a reminder email in the last 48h of the no-card 7-day trial, so it never ends as
// a surprise. Run hourly by cron (see supabase/manual/schedule_plus_trial_reminder.sql). The
// database decides who is due and marks them claimed in the same step
// (claim_plus_trial_reminders), so an overlapping or retried run can never email anyone twice.
//
// Call with ?dry_run=1 to see how many people WOULD be emailed, without sending or claiming.
import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY") ?? "";
const FROM_EMAIL = Deno.env.get("RESEND_FROM_EMAIL") ?? "business@mail.trycuri.app";
const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

function dayLabel(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long" });
}

function emailHtml(trialEndsAt: string): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#F6F4EF;font-family:'Plus Jakarta Sans','Helvetica Neue',Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px;">
    <tr><td align="center">
      <table width="520" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;border:1px solid #ece7dd;overflow:hidden;">
        <tr><td style="padding:32px 32px 0;">
          <p style="margin:0;color:#1C2B3A;font-size:18px;font-weight:700;letter-spacing:-0.3px;">Curi</p>
        </td></tr>
        <tr><td style="padding:24px 32px 0;">
          <p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#1C2B3A;font-weight:700;">
            Your Plus trial ends ${dayLabel(trialEndsAt)}
          </p>
          <p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#3E4C56;">
            You've had Talk with Curi, Goal Packs, Curi Mysteries and the daily Exam Drill. Add a
            plan before your trial ends to keep them — nothing is charged until you do.
          </p>
        </td></tr>
        <tr><td style="padding:0 32px 28px;">
          <table cellpadding="0" cellspacing="0">
            <tr><td style="border-radius:10px;background:#D8492F;">
              <a href="https://www.trycuri.app/membership" style="display:inline-block;padding:13px 28px;color:#ffffff;font-weight:600;font-size:15px;text-decoration:none;">
                Keep Curi Plus
              </a>
            </td></tr>
          </table>
        </td></tr>
        <tr><td style="padding:24px 32px 28px;">
          <p style="margin:0;font-size:11.5px;line-height:1.6;color:#A9B2B8;">
            If you'd rather not continue, there's nothing to do — your trial simply ends and
            nothing is charged.
          </p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

Deno.serve(async (req) => {
  try {
    // Only cron (which reads the secret from Vault) may trigger sends. Fails closed on any error.
    const { data: authorised } = await supabase.rpc("check_cron_secret", {
      p_secret: req.headers.get("x-cron-secret"),
    });
    if (authorised !== true) return json({ error: "Unauthorized" }, 401);

    const dryRun = new URL(req.url).searchParams.get("dry_run") === "1";

    // Checked before claiming: a claimed reminder is never retried.
    if (!dryRun && !RESEND_API_KEY) return json({ error: "Email is not set up yet" }, 503);

    const { data: due, error } = await supabase.rpc("claim_plus_trial_reminders", { p_claim: !dryRun });
    if (error) throw error;

    if (dryRun) return json({ dry_run: true, would_send_to: due?.length ?? 0 });
    let sent = 0;
    let failed = 0;

    for (const row of due ?? []) {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: `Curi <${FROM_EMAIL}>`,
          to: row.o_email,
          subject: "Your Curi Plus trial ends soon",
          html: emailHtml(row.o_trial_ends_at),
        }),
      });
      if (res.ok) sent++;
      else {
        failed++;
        console.error(`Resend error for ${row.o_email}:`, await res.text());
      }
    }

    return json({ due: due?.length ?? 0, sent, failed });
  } catch (err) {
    console.error("Plus trial reminder job failed:", (err as Error).message);
    return json({ error: (err as Error).message }, 500);
  }
});
