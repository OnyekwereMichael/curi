# Curi Plus billing (₦1,500/mo, via Paystack — plus quarterly/yearly/student prices)

Status: **both migrations applied, the four Plus functions deployed and the reminder job scheduled (2026-12-30).**
No Paystack/Anthropic keys have been set by us yet. Until
they are, every paid feature fails closed: entitlement checks return "not active", and
`plan-billing`'s checkout/verify/manage return a friendly "not set up yet" error.

## How it works
- `plan_subscriptions` holds who has paid (or is trialing) and until when. Only edge
  functions write it; the app can never grant itself access.
- `plan_access_status()` (RPC) is the one question the app asks — also returns the AI
  sentence coach's daily usage, the Streak Guard shield cap, and streak-repair
  availability, since nearly every caller needs those in the same breath. Admins always
  get full access, so the owner can test.
- `plan-billing` (signed-in users): `checkout` starts a Paystack payment for one of 4 price
  points, `verify` turns access on right after the redirect back to `/membership`, `manage`
  returns a Paystack link to update a card or cancel, `start_trial` begins the no-card
  7-day trial — this one works with **no Paystack keys at all**.
- `paystack-webhook` (Paystack only, signature-checked, idempotent): renewals extend
  access, cancellations let it run out (access always lasts to `current_period_end`, plus a
  2-day grace), failed payments mark `past_due`.

## To go live (in order)
1. Paystack dashboard: create **4 Plans**, one per price point:
   - Monthly, ₦1,500
   - Quarterly (every 3 months), ₦4,000
   - Yearly, ₦15,000
   - Student monthly, ₦800 (gated behind manual verification — see below)

   Copy each plan code (`PLN_...`).
2. Secrets (Supabase → Edge Functions → Secrets):
   - `PAYSTACK_SECRET_KEY` (already exists from the old Stories setup — reuse it)
   - `PAYSTACK_PLUS_MONTHLY_CODE`, `PAYSTACK_PLUS_QUARTERLY_CODE`, `PAYSTACK_PLUS_YEARLY_CODE`, `PAYSTACK_PLUS_STUDENT_CODE`
   - `PLUS_RETURN_URL` = `https://www.trycuri.app/membership`
   - optional `PLUS_PRICE_MONTHLY_KOBO` / `_QUARTERLY_` / `_YEARLY_` / `_STUDENT_KOBO` (defaults match the prices above; must match the Paystack Plan amounts)
   - `ANTHROPIC_API_KEY` — the AI sentence coach's key. Without it, that feature 503s with "not set up yet"
   - optional `ANTHROPIC_SENTENCE_COACH_MODEL` (defaults to `claude-haiku-4-5`)
3. Apply both migrations, in order:
   - `supabase/migrations/20261230100000_plan_entitlements.sql`
   - `supabase/migrations/20261230110000_plus_trial_reminder.sql`
4. Deploy the functions:
   - `supabase functions deploy plan-billing`
   - `supabase functions deploy paystack-webhook --no-verify-jwt`
   - `supabase functions deploy ai-sentence-coach`
   - `supabase functions deploy send-plus-trial-reminder --no-verify-jwt` (cron sends no login; the function checks its own secret)
   - `supabase functions deploy send-daily-word-notification` (knows Plus members hold 5 shields)
5. Paystack dashboard → Settings → API → **Webhook URL**: `https://<project>.supabase.co/functions/v1/paystack-webhook` (same URL as before — it's the same endpoint, just updated code).
6. Test with Paystack **test keys first**: pay with a test card on each of the 3 payable price points, confirm access turns on, cancel, confirm access runs to period end. Separately, test `start_trial` — it needs no Paystack keys at all, so it should work from day one.
7. Make yourself an admin to test without paying: `insert into public.admins (user_id) values ('<your user id>');`
8. Run `supabase/manual/schedule_plus_trial_reminder.sql` once in the SQL editor, to turn on the
   hourly trial-reminder email job (reuses the existing `RESEND_API_KEY`/`RESEND_FROM_EMAIL`
   secrets from `send-welcome-email` — nothing new to set for the email itself).

## Student pricing
There's no verification flow built — a student picks the student price, and `checkout`
returns a 403 asking them to email proof, until the founder runs:
```sql
select public.set_student_verified('<user-uuid>', true);
```
by hand after checking whatever they sent in.

## Local viewing without paying (development builds only)
`localStorage.setItem('curi_plus_unlock', '1')` in the browser console, then reload. This is compiled out of production builds.

## Known limits
- The demo story's narration file lives in `public/story/`, which is a public URL. The page is gated for the full/animated experience, but the file itself is not. Real videos should live in a private Storage bucket and be served by signed URL to members only. (Inherited from the old Stories setup — not fixed by this pass.)
- Changing a price means changing the matching Paystack Plan, its `PLUS_PRICE_*_KOBO` secret, and `src/lib/planConfig.ts` together.
- Only one row per user in `plan_subscriptions` — a user upgrading from one interval to another (e.g. monthly → yearly) overwrites the row rather than stacking time; this hasn't been a concern since nothing is live yet, worth revisiting once real billing-interval switches happen.

## Talk with Curi (migration applied and function deployed 2026-12-31; frontend not on main)
- Done: migration `20261231100000_talk_with_curi.sql` and function `talk-with-curi`. Redeploy the function after editing it.
- Talk with Curi and the sentence coach use OpenAI: set `OPENAI_API_KEY`; optional `OPENAI_MODEL`
  (defaults to `gpt-6-luna`). The `ANTHROPIC_*` settings mentioned above are no longer used.
- Limits (in the function): Plus 3 conversations a day, free 1 a week, 6 replies each.

## Curi Pro (₦2,400) — added 2027-01-01
- Same functions as Plus; `checkout` takes `tier` (`plus` or `pro`).
- Paystack: create 4 more Plans (₦2,400 monthly, ₦6,500 quarterly, ₦24,000 yearly, ₦1,300 student monthly) and
  set `PAYSTACK_PRO_MONTHLY_CODE`, `PAYSTACK_PRO_QUARTERLY_CODE`, `PAYSTACK_PRO_YEARLY_CODE`,
  `PAYSTACK_PRO_STUDENT_CODE`. Optional `PRO_PRICE_*_KOBO`.
- Apply `20261231180000_curi_pro_plan.sql` **before** deploying `plan-billing` and `paystack-webhook`, and deploy
  both **before** the new frontend (the old `plan-billing` ignores `tier` and would charge for Plus).
- Upgrading Plus → Pro stops the old Paystack subscription; unused Plus days are not refunded. A Pro member
  cannot buy Plus until Pro ends.

## Curi Max (₦4,500) — code added 2027-01-01, not deployed
- Paystack: create 3 Plans (₦4,500 monthly, ₦12,000 quarterly, ₦45,000 annually) and set
  `PAYSTACK_MAX_MONTHLY_CODE`, `PAYSTACK_MAX_QUARTERLY_CODE`, `PAYSTACK_MAX_YEARLY_CODE`.
  Optional `MAX_PRICE_*_KOBO`. Max has no student price.
- No new migration: `20261231210000_family_seats.sql` already allows `max`.
- Redeploy `plan-billing` and `paystack-webhook` (no verify JWT) **before** the new frontend.
## Curi Kids — migration applied 2027-01-01, frontend not deployed
- Done: migration `20261231230000_kids_progress.sql`.
- Get the parent consent wording and Privacy Policy reviewed by a lawyer before selling it.

## Seven paid features (2027-01-01) — replaces the feature lists above
- Plus: Snap & Quiz, My Study Plan. Pro: + JAMB prep, Exam Centre. Max: + Curi Tutor, Curi Kids, Four seats.
- The list lives in `src/lib/features.ts`; the menu, paywall and membership page are built from it.
- Talk with Curi, Goal Packs, Mysteries, Exam Drill, Real Talk, Spot the Blunder, Reading Room, the sentence
  coach and the offline download card were removed from the app. Their database tables remain, and the
  `talk-with-curi` and `ai-sentence-coach` functions are still deployed until deleted on Supabase.
- Redeploy `snap-study` so Plus members can use it (the live copy still asks for Pro).
