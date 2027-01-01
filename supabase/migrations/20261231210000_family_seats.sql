-- Curi Max: Four seats. The owner of a Max plan shares a link; up to three people join and get
-- everything in Pro on their own accounts. The AI allowances are shared across the family.

alter table public.plan_subscriptions drop constraint if exists plan_subscriptions_plan_check;
alter table public.plan_subscriptions add constraint plan_subscriptions_plan_check check (plan in ('plus', 'pro', 'max'));

create table if not exists public.family_members (
  id        uuid primary key default gen_random_uuid(),
  owner_id  uuid not null references auth.users(id) on delete cascade,
  member_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  -- Kept after leaving, so seats cannot be passed round to many people.
  left_at   timestamptz
);
create unique index if not exists family_members_one_family on public.family_members (member_id) where left_at is null;
create index if not exists family_members_owner_idx on public.family_members (owner_id);

create table if not exists public.family_invites (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  code     text not null unique
);

alter table public.family_members enable row level security;
alter table public.family_invites enable row level security;
revoke all on public.family_members, public.family_invites from anon, authenticated;

create or replace function public.has_max(p_user_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = p_user_id)
      or exists (select 1 from public.plan_subscriptions
                  where user_id = p_user_id and plan = 'max' and current_period_end > now());
$$;

-- The one answer to "what has this person got?": their tier, and whose allowance they spend.
create or replace function public.plan_seat(p_user_id uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_owner uuid; v_plan text;
begin
  if public.has_max(p_user_id) then
    return jsonb_build_object('tier', 'max', 'pool', p_user_id, 'family', false);
  end if;
  select owner_id into v_owner from public.family_members where member_id = p_user_id and left_at is null;
  if v_owner is not null and public.has_max(v_owner) then
    return jsonb_build_object('tier', 'max', 'pool', v_owner, 'family', true);
  end if;
  select plan into v_plan from public.plan_subscriptions where user_id = p_user_id and current_period_end > now();
  return jsonb_build_object('tier', v_plan, 'pool', p_user_id, 'family', false);
end $$;

-- Everyone who spends from one allowance.
create or replace function public.family_ids(p_pool uuid) returns uuid[]
language sql stable security definer set search_path = public as $$
  select array[p_pool] || case when public.has_max(p_pool)
    then array(select member_id from public.family_members where owner_id = p_pool and left_at is null)
    else '{}'::uuid[] end;
$$;

revoke all on function public.has_max(uuid), public.plan_seat(uuid), public.family_ids(uuid) from public, anon, authenticated;
grant execute on function public.has_max(uuid), public.plan_seat(uuid), public.family_ids(uuid) to service_role;

-- What the Family screen shows. An owner gets an invite code the first time.
create or replace function public.family_status() returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); v_owner uuid; v_code text;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  select owner_id into v_owner from public.family_members where member_id = uid and left_at is null;
  if v_owner is not null and not public.has_max(uid) then
    return jsonb_build_object('role', 'member', 'active', public.has_max(v_owner),
      'ownerName', (select full_name from public.users where id = v_owner));
  end if;
  if not public.has_max(uid) then return jsonb_build_object('role', 'none'); end if;
  insert into public.family_invites (owner_id, code)
  values (uid, substr(replace(gen_random_uuid()::text, '-', ''), 1, 12))
  on conflict (owner_id) do nothing;
  select code into v_code from public.family_invites where owner_id = uid;
  return jsonb_build_object('role', 'owner', 'code', v_code, 'members', coalesce((
    select jsonb_agg(jsonb_build_object('id', m.member_id, 'name', u.full_name, 'joinedAt', m.joined_at) order by m.joined_at)
      from public.family_members m left join public.users u on u.id = m.member_id
     where m.owner_id = uid and m.left_at is null), '[]'::jsonb));
end $$;

-- Whose family is this link? Shown before anyone agrees to join.
create or replace function public.family_preview(p_code text) returns text
language sql stable security definer set search_path = public as $$
  select coalesce(u.full_name, 'A Curi member')
    from public.family_invites i left join public.users u on u.id = i.owner_id
   where i.code = p_code and public.has_max(i.owner_id) and auth.uid() is not null;
$$;

create or replace function public.family_join(p_code text) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); v_owner uuid;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  select owner_id into v_owner from public.family_invites where code = p_code;
  if v_owner is null or not public.has_max(v_owner) then raise exception 'That invite link is no longer valid'; end if;
  if v_owner = uid then raise exception 'That is your own invite link'; end if;
  if public.has_max(uid) then raise exception 'You have your own Max plan'; end if;
  -- One join at a time per family, so two people cannot both take the last seat.
  perform pg_advisory_xact_lock(hashtext('family:' || v_owner::text));
  if exists (select 1 from public.family_members where member_id = uid and left_at is null) then
    raise exception 'You are already in a family';
  end if;
  if (select count(*) from public.family_members where owner_id = v_owner and left_at is null) >= 3 then
    raise exception 'That family is full';
  end if;
  if (select count(*) from public.family_members where owner_id = v_owner and joined_at > now() - interval '30 days') >= 6 then
    raise exception 'That family has changed too often this month';
  end if;
  insert into public.family_members (owner_id, member_id) values (v_owner, uid);
end $$;

create or replace function public.family_leave() returns void
language sql security definer set search_path = public as $$
  update public.family_members set left_at = now() where member_id = auth.uid() and left_at is null;
$$;

create or replace function public.family_remove(p_member uuid) returns void
language sql security definer set search_path = public as $$
  update public.family_members set left_at = now()
   where owner_id = auth.uid() and member_id = p_member and left_at is null;
$$;

-- A fresh link, so an old one that travelled too far stops working.
create or replace function public.family_new_code() returns void
language sql security definer set search_path = public as $$
  update public.family_invites set code = substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)
   where owner_id = auth.uid();
$$;

revoke all on function public.family_status(), public.family_preview(text), public.family_join(text),
  public.family_leave(), public.family_remove(uuid), public.family_new_code() from public, anon;
grant execute on function public.family_status(), public.family_preview(text), public.family_join(text),
  public.family_leave(), public.family_remove(uuid), public.family_new_code() to authenticated;

-- The conversation limit, streak repair and membership answer now count family seats.
create or replace function public.claim_talk_turn(
  p_conversation uuid, p_user_id uuid, p_limit integer, p_since timestamptz, p_max_turns integer
) returns text
language plpgsql security definer set search_path = public as $$
declare
  r public.talk_conversations;
  v_used integer;
  -- A family spends one allowance between them.
  v_pool uuid := (public.plan_seat(p_user_id)->>'pool')::uuid;
begin
  -- One claim at a time per person, so two new conversations cannot both take the last slot.
  perform pg_advisory_xact_lock(hashtext('talk:' || v_pool::text));

  select * into r from public.talk_conversations where id = p_conversation and user_id = p_user_id;
  if not found then return 'missing'; end if;
  if r.review is not null then return 'finished'; end if;
  if r.busy_until is not null and r.busy_until > now() then return 'busy'; end if;
  if r.turns >= p_max_turns then return 'full'; end if;

  if r.first_turn_at is null then
    select count(*) into v_used from public.talk_conversations
      where user_id = any(public.family_ids(v_pool)) and first_turn_at >= p_since;
    if v_used >= p_limit then return 'capped'; end if;
  end if;

  update public.talk_conversations set
    turns = turns + 1,
    first_turn_at = coalesce(first_turn_at, now()),
    busy_until = now() + interval '90 seconds'
  where id = p_conversation;
  return 'ok';
end;
$$;

create or replace function public.use_streak_repair() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_active boolean;
  v_lost_streak integer;
  v_last_used timestamptz;
  v_now timestamptz := now();
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'reason', 'not-signed-in'); end if;

  v_active := public.plan_seat(auth.uid())->>'tier' is not null;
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

  if (public.plan_seat(auth.uid())->>'family')::boolean then
    return jsonb_build_object(
      'plan', 'max', 'active', true, 'status', 'family', 'renews', false,
      'periodEnd', null, 'billingInterval', null, 'trialEndsAt', null, 'trialEligible', false,
      'maxShields', 5, 'streakRepairAvailable', v_repair_used_at is null or date_trunc('month', v_repair_used_at) <> date_trunc('month', now()),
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
