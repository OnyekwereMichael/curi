-- Gem rewards, step 1: config, wallet ledger, expiry.
-- Source: docs/gem-rewards (v1 ideas). Gems cannot be transferred, gifted, traded or cashed out,
-- expire 8 weeks after they are earned, and can only change through the server functions below.

create table if not exists public.gem_config (
  id boolean primary key default true check (id),
  top_n int not null default 10,
  min_weekly_xp int not null default 50,
  -- [{"from":1,"to":1,"gems":10}, ...]
  awards jsonb not null,
  expiry_weeks int not null default 8,
  -- The 8-week clock starts no earlier than this, so nobody loses gems before the store opens.
  store_open_at timestamptz not null,
  -- First leaderboard week that pays gems instead of cash (Mon 28 Dec 2026 00:00 Lagos).
  first_gem_week timestamptz not null
);
insert into public.gem_config (awards, store_open_at, first_gem_week) values (
  '[{"from":1,"to":1,"gems":10},{"from":2,"to":3,"gems":6},{"from":4,"to":10,"gems":3}]'::jsonb,
  '2027-01-03T23:00:00Z', '2026-12-27T23:00:00Z')
on conflict (id) do nothing;

create table if not exists public.gem_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('award', 'spend', 'expire', 'adjust')),
  amount int not null check (amount <> 0),
  -- Credits (award / positive adjust) are "lots": how many of them are still unspent.
  remaining int,
  expires_at timestamptz,
  week_start timestamptz,
  ref text,
  note text,
  created_by uuid,
  created_at timestamptz not null default now(),
  constraint gem_ledger_shape check (
    (amount > 0 and remaining is not null and remaining >= 0 and remaining <= amount and expires_at is not null)
    or (amount < 0 and remaining is null)
  )
);
create index if not exists gem_ledger_user_idx on public.gem_ledger (user_id, created_at desc);
create index if not exists gem_ledger_lots_idx on public.gem_ledger (user_id, expires_at) where remaining > 0;
-- One award per user per reference (the week), even if the job runs twice.
create unique index if not exists gem_ledger_one_award on public.gem_ledger (user_id, ref) where kind = 'award';

alter table public.gem_config enable row level security;
alter table public.gem_ledger enable row level security;
drop policy if exists gem_config_read on public.gem_config;
create policy gem_config_read on public.gem_config for select to authenticated using (true);
drop policy if exists gem_ledger_own_read on public.gem_ledger;
create policy gem_ledger_own_read on public.gem_ledger for select to authenticated using (user_id = auth.uid());
revoke insert, update, delete, truncate on public.gem_ledger from anon, authenticated;
revoke insert, update, delete, truncate on public.gem_config from anon, authenticated;
revoke all on public.gem_ledger from anon;

-- Credit gems. Returns the new lot id, or null if this award was already given.
create or replace function public._gem_credit(p_uid uuid, p_amount int, p_kind text, p_week timestamptz, p_ref text, p_note text, p_by uuid default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare cfg public.gem_config%rowtype; v_id uuid;
begin
  if p_kind not in ('award', 'adjust') then raise exception 'Bad credit kind'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'Credit must be positive'; end if;
  select * into cfg from public.gem_config;
  insert into public.gem_ledger (user_id, kind, amount, remaining, expires_at, week_start, ref, note, created_by)
  values (p_uid, p_kind, p_amount, p_amount, greatest(now(), cfg.store_open_at) + make_interval(weeks => cfg.expiry_weeks), p_week, p_ref, p_note, p_by)
  on conflict (user_id, ref) where kind = 'award' do nothing
  returning id into v_id;
  return v_id;
end $$;

-- Spend or revoke gems, oldest (soonest to expire) first. Raises if the balance is too low.
create or replace function public._gem_debit(p_uid uuid, p_amount int, p_kind text, p_ref text, p_note text, p_by uuid default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare lot record; v_left int := p_amount; v_take int; v_avail int; v_id uuid;
begin
  if p_kind not in ('spend', 'adjust') then raise exception 'Bad debit kind'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'Amount must be positive'; end if;
  perform pg_advisory_xact_lock(hashtext('gems:' || p_uid::text));
  select coalesce(sum(remaining), 0) into v_avail from public.gem_ledger where user_id = p_uid and remaining > 0 and expires_at > now();
  if v_avail < p_amount then raise exception 'Not enough gems'; end if;
  for lot in select id, remaining from public.gem_ledger where user_id = p_uid and remaining > 0 and expires_at > now() order by expires_at, created_at for update loop
    exit when v_left = 0;
    v_take := least(lot.remaining, v_left);
    update public.gem_ledger set remaining = remaining - v_take where id = lot.id;
    v_left := v_left - v_take;
  end loop;
  insert into public.gem_ledger (user_id, kind, amount, ref, note, created_by) values (p_uid, p_kind, -p_amount, p_ref, p_note, p_by) returning id into v_id;
  return v_id;
end $$;

-- Write the "expire" ledger entries for lots past their date. Balances never depend on this running
-- (expired lots stop counting on their own); it only keeps the record complete.
create or replace function public._gem_expire() returns int language plpgsql security definer set search_path = public as $$
declare lot record; n int := 0;
begin
  for lot in select id, user_id, remaining from public.gem_ledger where remaining > 0 and expires_at <= now() for update skip locked loop
    insert into public.gem_ledger (user_id, kind, amount, ref, note) values (lot.user_id, 'expire', -lot.remaining, 'lot:' || lot.id, 'Expired');
    update public.gem_ledger set remaining = 0 where id = lot.id;
    n := n + 1;
  end loop;
  return n;
end $$;

-- What the app reads: balance, when gems expire, and recent activity.
create or replace function public.get_wallet() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); v_bal int; v_lots jsonb; v_recent jsonb;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  select coalesce(sum(remaining), 0) into v_bal from public.gem_ledger where user_id = uid and remaining > 0 and expires_at > now();
  select coalesce(jsonb_agg(jsonb_build_object('gems', g, 'expires_at', e) order by e), '[]'::jsonb) into v_lots
  from (select date_trunc('day', expires_at) as e, sum(remaining)::int as g from public.gem_ledger where user_id = uid and remaining > 0 and expires_at > now() group by 1) s;
  select coalesce(jsonb_agg(to_jsonb(r) order by r.created_at desc), '[]'::jsonb) into v_recent
  from (select kind, amount, note, week_start, created_at from public.gem_ledger where user_id = uid order by created_at desc limit 20) r;
  return jsonb_build_object('balance', v_bal, 'expiring', v_lots, 'recent', v_recent,
    'store_open_at', (select store_open_at from public.gem_config));
end $$;

revoke all on function public._gem_credit(uuid, int, text, timestamptz, text, text, uuid) from public, anon, authenticated;
revoke all on function public._gem_debit(uuid, int, text, text, text, uuid) from public, anon, authenticated;
revoke all on function public._gem_expire() from public, anon, authenticated;
revoke all on function public.get_wallet() from public, anon;
grant execute on function public.get_wallet() to authenticated;

do $$ begin
  perform cron.schedule('gem-expiry', '5 23 * * *', 'select public._gem_expire()');
exception when others then raise notice 'gem-expiry cron not scheduled: %', sqlerrm;
end $$;
