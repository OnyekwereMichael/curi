-- Curi Plus (Phase 0): a general paid-entitlements system, generalizing the Stories-only
-- billing pattern (story_subscriptions / stories_access_status()) into one that works for
-- any future tier. Nothing here is live until Paystack/Anthropic secrets are set — every
-- new function below fails closed exactly like stories-billing does today.

-- ───────────────────────── plan_subscriptions ─────────────────────────
-- One row per user_id (not per user_id+plan): a user holds exactly one paid tier at a
-- time, so there's never a need to pick-the-highest-tier across multiple rows. Upgrading
-- to a future 'pro'/'family' tier later is a one-line widening of the check constraint.
create table if not exists public.plan_subscriptions (
  user_id                    uuid primary key references auth.users(id) on delete cascade,
  plan                       text        not null default 'plus' check (plan in ('plus')),
  status                     text        not null check (status in ('trialing','active','non_renewing','past_due','cancelled')),
  billing_interval           text        check (billing_interval in ('monthly','quarterly','yearly','student_monthly')),
  price_kobo                 integer,
  -- Set once, never cleared: blocks a second free trial even after cancelling.
  trial_started_at           timestamptz,
  trial_ends_at              timestamptz,
  -- "Access lasts until this instant" for BOTH trial and paid states — current_period_end
  -- is set to trial_ends_at while trialing, same field the paid lifecycle already uses.
  current_period_end         timestamptz not null,
  provider                   text        not null default 'paystack',
  provider_customer_code     text,
  provider_subscription_code text,
  provider_email_token       text,
  provider_plan_code         text,
  last_reference             text,
  -- Manual-verification hook for the student price; no admin UI yet, set via SQL editor.
  student_verified           boolean     not null default false,
  created_at                 timestamptz not null default now(),
  updated_at                 timestamptz not null default now()
);
create index if not exists plan_subscriptions_customer_idx on public.plan_subscriptions (provider_customer_code);
alter table public.plan_subscriptions enable row level security;
revoke all on public.plan_subscriptions from anon, authenticated;
-- No policies on purpose, exactly like story_subscriptions: service-role writes only,
-- reads go through plan_access_status().

-- payment_events (webhook idempotency) is reused as-is from the Stories migration; nothing
-- to add here.

-- ───────────────────────── ai_coach_usage ─────────────────────────
-- Server-enforced daily cap on the AI sentence coach: this costs real money per call, so
-- the limit can't be a client-side check.
create table if not exists public.ai_coach_usage (
  user_id    uuid not null references auth.users(id) on delete cascade,
  usage_date date not null,
  count      integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, usage_date)
);
alter table public.ai_coach_usage enable row level security;
revoke all on public.ai_coach_usage from anon, authenticated;

-- Atomic "claim one more check, or tell me I'm capped" — avoids a racy select-then-update
-- from the edge function. Returns the new count, or -(current count) if already at the cap.
create or replace function public.claim_ai_coach_usage(p_user_id uuid, p_limit integer, p_date date)
returns integer
language plpgsql security definer set search_path = public as $$
declare v_count integer;
begin
  insert into public.ai_coach_usage (user_id, usage_date, count, updated_at)
  values (p_user_id, p_date, 1, now())
  on conflict (user_id, usage_date) do update
    set count = ai_coach_usage.count + 1, updated_at = now()
    where ai_coach_usage.count < p_limit
  returning count into v_count;

  if v_count is null then
    select count into v_count from public.ai_coach_usage where user_id = p_user_id and usage_date = p_date;
    return -coalesce(v_count, p_limit);
  end if;
  return v_count;
end;
$$;
revoke all on function public.claim_ai_coach_usage(uuid, integer, date) from public, anon, authenticated;
grant execute on function public.claim_ai_coach_usage(uuid, integer, date) to service_role;

-- A refund for when the claim succeeded but the Anthropic call then failed — a transient
-- upstream error shouldn't cost the user one of their daily checks.
create or replace function public.release_ai_coach_usage(p_user_id uuid, p_date date)
returns void
language sql security definer set search_path = public as $$
  update public.ai_coach_usage set count = greatest(count - 1, 0), updated_at = now()
  where user_id = p_user_id and usage_date = p_date;
$$;
revoke all on function public.release_ai_coach_usage(uuid, date) from public, anon, authenticated;
grant execute on function public.release_ai_coach_usage(uuid, date) to service_role;

-- ───────────────────────── Streak repair (Plus-only, once a month) ─────────────────────────
alter table public.users add column if not exists streak_repair_used_at timestamptz;

create or replace function public.use_streak_repair() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_active boolean;
  v_lost_streak integer;
  v_last_used timestamptz;
  v_now timestamptz := now();
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'reason', 'not-signed-in'); end if;

  select (public.is_admin() or exists (
    select 1 from public.plan_subscriptions s where s.user_id = auth.uid() and s.current_period_end > v_now
  )) into v_active;
  if not v_active then return jsonb_build_object('ok', false, 'reason', 'not-plus'); end if;

  select lost_streak, streak_repair_used_at into v_lost_streak, v_last_used from public.users where id = auth.uid();
  if coalesce(v_lost_streak, 0) <= 0 then return jsonb_build_object('ok', false, 'reason', 'nothing-to-restore'); end if;
  if v_last_used is not null and date_trunc('month', v_last_used) = date_trunc('month', v_now) then
    return jsonb_build_object('ok', false, 'reason', 'already-used-this-month');
  end if;

  update public.users set
    current_streak = v_lost_streak,
    lost_streak = 0,
    -- "Yesterday" (YYYY-MM-DD), matching streakLogic.ts's recover()/shiftDate(-1) convention
    -- so today's quiz completion still counts as a normal +1 rather than a fresh restart.
    last_active_date = (v_now at time zone 'utc')::date - 1,
    streak_repair_used_at = v_now
  where id = auth.uid();

  return jsonb_build_object('ok', true, 'restoredStreak', v_lost_streak);
end;
$$;
revoke execute on function public.use_streak_repair() from public, anon;
grant execute on function public.use_streak_repair() to authenticated;

-- ───────────────────────── plan_access_status() ─────────────────────────
-- The one question the app asks: "what am I entitled to?". Generalizes stories_access_status().
create or replace function public.plan_access_status() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  r public.plan_subscriptions;
  v_ai_count integer;
  v_active boolean;
  v_repair_used_at timestamptz;
  v_today date := (now() at time zone 'utc')::date;
begin
  if auth.uid() is null then
    return jsonb_build_object(
      'plan', null, 'active', false, 'status', 'none', 'renews', false,
      'periodEnd', null, 'billingInterval', null, 'trialEndsAt', null, 'trialEligible', false,
      'maxShields', 2, 'streakRepairAvailable', false,
      'aiCoach', jsonb_build_object('dailyLimit', 3, 'usedToday', 0)
    );
  end if;

  select coalesce(count, 0) into v_ai_count from public.ai_coach_usage where user_id = auth.uid() and usage_date = v_today;
  select streak_repair_used_at into v_repair_used_at from public.users where id = auth.uid();

  if public.is_admin() then
    return jsonb_build_object(
      'plan', 'plus', 'active', true, 'status', 'admin', 'renews', false,
      'periodEnd', null, 'billingInterval', null, 'trialEndsAt', null, 'trialEligible', false,
      'maxShields', 5, 'streakRepairAvailable', true,
      'aiCoach', jsonb_build_object('dailyLimit', 10, 'usedToday', coalesce(v_ai_count, 0))
    );
  end if;

  select * into r from public.plan_subscriptions where user_id = auth.uid();
  if not found then
    return jsonb_build_object(
      'plan', null, 'active', false, 'status', 'none', 'renews', false,
      'periodEnd', null, 'billingInterval', null, 'trialEndsAt', null, 'trialEligible', true,
      'maxShields', 2, 'streakRepairAvailable', false,
      'aiCoach', jsonb_build_object('dailyLimit', 3, 'usedToday', coalesce(v_ai_count, 0))
    );
  end if;

  -- past_due/non_renewing/cancelled keep access until period end, same as Stories.
  v_active := r.current_period_end > now();

  return jsonb_build_object(
    'plan', 'plus',
    'active', v_active,
    'status', r.status,
    'renews', r.status = 'active',
    'periodEnd', r.current_period_end,
    'billingInterval', r.billing_interval,
    'trialEndsAt', r.trial_ends_at,
    'trialEligible', r.trial_started_at is null,
    'maxShields', case when v_active then 5 else 2 end,
    'streakRepairAvailable', v_active and (v_repair_used_at is null or date_trunc('month', v_repair_used_at) <> date_trunc('month', now())),
    'aiCoach', jsonb_build_object('dailyLimit', case when v_active then 10 else 3 end, 'usedToday', coalesce(v_ai_count, 0))
  );
end;
$$;
revoke execute on function public.plan_access_status() from public, anon;
grant execute on function public.plan_access_status() to authenticated;

-- ───────────────────────── Student-price manual verification ─────────────────────────
-- No admin UI yet: run `select public.set_student_verified('<user-uuid>', true);` from the
-- SQL editor once the founder has decided what proof to require and checked it by hand.
create or replace function public.set_student_verified(p_user_id uuid, p_verified boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  -- session_user is 'postgres' in the SQL editor, where there is no signed-in admin to check.
  if not (public.is_admin() or session_user = 'postgres') then raise exception 'not authorized'; end if;
  insert into public.plan_subscriptions (user_id, plan, status, current_period_end, student_verified)
  values (p_user_id, 'plus', 'cancelled', now(), p_verified)
  on conflict (user_id) do update set student_verified = excluded.student_verified, updated_at = now();
end;
$$;
revoke execute on function public.set_student_verified(uuid, boolean) from public, anon;
grant execute on function public.set_student_verified(uuid, boolean) to authenticated;
