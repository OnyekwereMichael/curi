> **Retired.** Stories billing was folded into Curi Plus and never went live as its own
> product (no Paystack keys were ever set, `stories-billing` was never deployed). See
> `docs/PLAN_BILLING.md` for the system that replaced it. This file is kept for history only.

# Stories: paid access (₦1,200 / month via Paystack)

Status: **migration APPLIED to production on 2026-12-08** (tables locked down, access check tested). Edge functions are written but NOT deployed, and no Paystack keys are set. Until they are,
the Stories page fails closed: everyone except admins sees the paywall, and tapping Subscribe shows an error.

## How it works
- `story_subscriptions` holds who has paid and until when. Only edge functions write it; the app can never grant itself access.
- `stories_access_status()` (RPC) is the one question the app asks. It also lets admins in, so the owner can test.
- `stories-billing` (signed-in users): `checkout` starts a Paystack payment, `verify` turns access on right after the
  redirect back to `/stories`, `manage` returns a Paystack link to update a card or cancel.
- `paystack-webhook` (Paystack only, signature-checked, idempotent): renewals extend access, cancellations let it run out
  (access always lasts to `current_period_end`, plus a 2-day grace), failed payments mark `past_due`.

## To go live (in order)
1. Paystack dashboard: create a **Plan**, ₦1,200, monthly. Copy its plan code (`PLN_...`).
2. Secrets (Supabase → Edge Functions → Secrets):
   - `PAYSTACK_SECRET_KEY` (the live secret key)
   - `PAYSTACK_STORIES_PLAN_CODE` (the plan code)
   - `STORIES_RETURN_URL` = `https://<your-site>/stories`
   - optional `STORIES_PRICE_KOBO` (default 120000; must match the plan)
3. ~~Apply `supabase/migrations/20261208120000_stories_subscription.sql`.~~ Done 2026-12-08.
4. Deploy the functions:
   - `supabase functions deploy stories-billing`
   - `supabase functions deploy paystack-webhook --no-verify-jwt`
5. Paystack dashboard → Settings → API → **Webhook URL**: `https://<project>.supabase.co/functions/v1/paystack-webhook`
6. Test with Paystack **test keys first**: pay with a test card, confirm access turns on, cancel, confirm access runs to period end.
7. Make yourself an admin to test without paying: `insert into public.admins (user_id) values ('<your user id>');`

## Local viewing without paying (development builds only)
`localStorage.setItem('curi_stories_unlock', '1')` in the browser console, then reload. This is compiled out of production builds.

## Known limits
- The demo story's narration file lives in `public/story/`, which is a public URL. The page is gated, the file is not.
  Real videos should live in a private Storage bucket and be served by signed URL to members only.
- Changing the price means changing the Paystack plan, `STORIES_PRICE_KOBO`, and `src/lib/storiesConfig.ts` together.
