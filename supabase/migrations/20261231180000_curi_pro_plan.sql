-- Curi Pro can be bought: allow it in plan_subscriptions and report which tier a member has.

alter table public.plan_subscriptions drop constraint if exists plan_subscriptions_plan_check;
alter table public.plan_subscriptions add constraint plan_subscriptions_plan_check check (plan in ('plus', 'pro'));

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
    'plan', r.plan,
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
