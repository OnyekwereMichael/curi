-- Gem rewards, step 13: Theme Setter (G5). One 10-gem booking a week, first come first served.
-- The booker picks one Fact or Fiction category for a future leaderboard week (Lagos Monday to Sunday).
-- During that week: a banner shows "Theme of the week, chosen by <name>", a button sets the player's picks to it,
-- and a room where nobody has picked anything plays that category instead of everything.
-- (The Daily Challenge is words only and has no categories, so it is not themed.)
-- Applied to production with apply_migration as "gem_theme_setter"; this file is the same SQL.

create table if not exists public.theme_bookings (
  id uuid primary key default gen_random_uuid(),
  week_monday date not null unique,
  category text not null check (category in ('sci', 'his', 'ani', 'geo', 'pop', 'afr', 'spt', 'fod', 'mus', 'tec')),
  user_id uuid not null references public.users(id) on delete cascade,
  display_name text not null,
  ledger_id uuid references public.gem_ledger(id),
  created_at timestamptz not null default now()
);
alter table public.theme_bookings enable row level security;
revoke all on public.theme_bookings from anon, authenticated;

-- Monday (Lagos) of the leaderboard week that contains p_ts.
create or replace function public._lagos_monday(p_ts timestamptz default now()) returns date
language sql immutable set search_path = public as $$
  select date_trunc('week', p_ts at time zone 'Africa/Lagos')::date;
$$;

create or replace function public.get_current_theme() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r record;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select category, display_name into r from public.theme_bookings where week_monday = public._lagos_monday();
  if not found then return null; end if;
  return jsonb_build_object('category', r.category, 'by', r.display_name);
end $$;

create or replace function public.get_theme_slots() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); v_price int;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  select price into v_price from public.store_items where key = 'theme-setter';
  return jsonb_build_object(
    'price', v_price,
    'wallet', public.get_wallet(),
    'weeks', (
      select jsonb_agg(jsonb_build_object(
        'week_start', m.mon,
        'booked', (select jsonb_build_object('category', b.category, 'by', b.display_name, 'mine', b.user_id = uid)
                   from public.theme_bookings b where b.week_monday = m.mon)) order by m.mon)
      from (select (public._lagos_monday() + (i * 7)) mon from generate_series(1, 4) i) m));
end $$;

create or replace function public.book_theme(p_week date, p_category text) returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); v_price int; v_status text; v_ledger uuid; v_name text; v_full text; v_first date := public._lagos_monday() + 7;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  select price, status into v_price, v_status from public.store_items where key = 'theme-setter';
  if v_status is distinct from 'live' then raise exception 'That reward is not on sale yet'; end if;
  if p_week is null or p_week < v_first or p_week > v_first + 21 or extract(isodow from p_week) <> 1 then raise exception 'That week cannot be booked'; end if;
  if p_category is null or p_category not in ('sci', 'his', 'ani', 'geo', 'pop', 'afr', 'spt', 'fod', 'mus', 'tec') then raise exception 'Pick one of the categories'; end if;
  if exists (select 1 from public.theme_bookings where week_monday = p_week) then raise exception 'That week is already taken'; end if;
  -- One theme a week from a player is plenty: they may hold only one upcoming booking at a time.
  if exists (select 1 from public.theme_bookings where user_id = uid and week_monday >= v_first) then
    raise exception 'You already have an upcoming theme booked';
  end if;

  select btrim(coalesce(full_name, '')) into v_full from public.users where id = uid;
  v_name := case
    when nullif(split_part(v_full, ' ', 2), '') is not null then split_part(v_full, ' ', 1) || ' ' || upper(left(split_part(v_full, ' ', 2), 1)) || '.'
    else coalesce(nullif(split_part(v_full, ' ', 1), ''), 'a Curi learner') end;

  v_ledger := public._gem_debit(uid, v_price, 'spend', 'theme:' || p_week, 'Theme Setter: week of ' || p_week);
  begin
    insert into public.theme_bookings (week_monday, category, user_id, display_name, ledger_id) values (p_week, p_category, uid, v_name, v_ledger);
  exception when unique_violation then
    raise exception 'That week is already taken';
  end;
  return public.get_theme_slots();
end $$;

-- A room where nobody has picked a category plays this week's theme instead of everything.
create or replace function public._fof_cats(p_room uuid) returns text[] language sql stable security definer set search_path = public as $$
  select case
    when cardinality(u) > 0 then u
    when t.category is not null then array[t.category]
    else array['sci','his','ani','geo','pop','afr','spt','fod','mus','tec']
  end
  from (select coalesce(array_agg(distinct c order by c), '{}') as u
        from (select unnest(picks) c from public.fof_players where room_id = p_room and left_at is null) x) y
  left join lateral (select category from public.theme_bookings where week_monday = public._lagos_monday()) t on true;
$$;

-- Admin: see and cancel bookings.
create or replace function public.admin_theme_overview() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'week', b.week_monday, 'category', b.category, 'by', b.display_name, 'email', u.email,
                    'upcoming', b.week_monday > public._lagos_monday()) order by b.week_monday desc)
                   from public.theme_bookings b left join public.users u on u.id = b.user_id), '[]'::jsonb);
end $$;

create or replace function public.admin_theme_cancel(p_booking uuid, p_refund boolean) returns jsonb language plpgsql security definer set search_path = public as $$
declare b public.theme_bookings%rowtype; v_amt int;
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  select * into b from public.theme_bookings where id = p_booking;
  if not found then raise exception 'No such booking'; end if;
  if b.week_monday <= public._lagos_monday() then raise exception 'That week has started, so it cannot be cancelled'; end if;
  select -amount into v_amt from public.gem_ledger where id = b.ledger_id;
  delete from public.theme_bookings where id = p_booking;
  if coalesce(p_refund, false) and v_amt > 0 then
    perform public._gem_credit(b.user_id, v_amt, 'adjust', null, 'admin:' || gen_random_uuid(), 'Refund: Theme Setter ' || b.week_monday, auth.uid());
  end if;
  perform public._admin_log('theme_cancel', jsonb_build_object('booking_id', p_booking, 'user_id', b.user_id, 'week', b.week_monday), jsonb_build_object('refund', coalesce(p_refund, false), 'gems', v_amt));
  return public.admin_theme_overview();
end $$;

-- Let the admin store tab switch Theme Setter on (the 'built' list in admin_store_update).
do $mig$
declare d text; d0 text;
begin
  d := pg_get_functiondef('public.admin_store_update(text,integer,text)'::regprocedure); d0 := d;
  d := replace(d, '''word-of-the-day'')', '''word-of-the-day'', ''theme-setter'')');
  if d = d0 then raise exception 'admin_store_update: replacement did not apply'; end if;
  execute d;
end $mig$;

update public.store_items set status = 'live' where key = 'theme-setter';

do $grants$
declare f text;
begin
  foreach f in array array[
    'get_current_theme()', 'get_theme_slots()', 'book_theme(date,text)', 'admin_theme_overview()', 'admin_theme_cancel(uuid,boolean)'
  ] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $grants$;
