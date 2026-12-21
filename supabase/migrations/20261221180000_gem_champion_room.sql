-- Gem rewards, step 18: Champion Room (G9). A weekly champion spends 20 gems to host one public showcase
-- Fact or Fiction game: champion banner, a category of their choice, and a "Live now" strip on the Play page.
-- Anyone can join free while it is in the lobby. Only one showcase room is live at a time (the slot is the scarce part).
-- No private rooms, no custom packs, no results export: those stay Pro host tools.
-- Applied to production with apply_migration as "gem_champion_room"; this file is the same SQL.

alter table public.fof_rooms add column if not exists is_showcase boolean not null default false;
alter table public.fof_rooms add column if not exists showcase_by text;
alter table public.fof_rooms add column if not exists showcase_week timestamptz;

-- A showcase room keeps the champion's category; joiners' picks do not change it.
create or replace function public._fof_cats(p_room uuid) returns text[] language sql stable security definer set search_path = public as $$
  select case
    when sr.is_showcase then sr.categories
    when cardinality(u) > 0 then u
    when t.category is not null then array[t.category]
    else array['sci','his','ani','geo','pop','afr','spt','fod','mus','tec']
  end
  from (select coalesce(array_agg(distinct c order by c), '{}') as u
        from (select unnest(picks) c from public.fof_players where room_id = p_room and left_at is null) x) y
  left join lateral (select category from public.theme_bookings where week_monday = public._lagos_monday()) t on true
  left join lateral (select is_showcase, categories from public.fof_rooms where id = p_room) sr on true;
$$;

-- The room state carries the banner info.
do $mig$
declare d text; d0 text;
begin
  d := pg_get_functiondef('public.fof_get_state(uuid)'::regprocedure); d0 := d;
  d := replace(d, '''categories'', v_cats,', '''categories'', v_cats, ''showcase'', case when r.is_showcase then jsonb_build_object(''by'', r.showcase_by, ''week'', r.showcase_week) end,');
  if d = d0 then raise exception 'fof_get_state: replacement did not apply'; end if;
  execute d;
end $mig$;

-- The live showcase room, if any (lobby or playing, not expired).
create or replace function public._live_showcase() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('code', r.code, 'by', r.showcase_by, 'week', r.showcase_week, 'category', r.categories[1],
    'status', r.status, 'players', (select count(*) from public.fof_players p where p.room_id = r.id and p.left_at is null),
    'host_id', r.host_id)
  from public.fof_rooms r
  where r.is_showcase and r.status in ('lobby', 'playing') and r.expires_at > now()
  order by r.created_at desc limit 1;
$$;

create or replace function public.get_live_showcase() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  return public._live_showcase() - 'host_id';
end $$;

create or replace function public.get_champion_room() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); v_win timestamptz; v_live jsonb;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  select max(week_start) into v_win from public.weekly_winners where user_id = uid and rank = 1 and review_status = 'approved';
  v_live := public._live_showcase();
  return jsonb_build_object(
    'price', (select price from public.store_items where key = 'champion-room'),
    'wallet', public.get_wallet(),
    'eligible', v_win is not null,
    'last_win', v_win,
    'live', v_live - 'host_id',
    'mine', case when v_live is not null and (v_live ->> 'host_id')::uuid = uid then v_live ->> 'code' end);
end $$;

create or replace function public.buy_champion_room(p_category text) returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); v_price int; v_status text; v_win timestamptz; v_full text; v_name text;
        v_code text; v_room uuid; letters text := 'ABCDEFGHJKLMNPQRSTUVWXYZ'; i int;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  perform pg_advisory_xact_lock(hashtext('champion_room'));
  select price, status into v_price, v_status from public.store_items where key = 'champion-room';
  if v_status is distinct from 'live' then raise exception 'That reward is not on sale yet'; end if;
  select max(week_start) into v_win from public.weekly_winners where user_id = uid and rank = 1 and review_status = 'approved';
  if v_win is null then raise exception 'Only a weekly champion can host a Champion Room'; end if;
  if p_category is null or p_category not in ('sci', 'his', 'ani', 'geo', 'pop', 'afr', 'spt', 'fod', 'mus', 'tec') then raise exception 'Pick a category'; end if;
  if public._live_showcase() is not null then raise exception 'A Champion Room is already live. Try again when it ends'; end if;

  select btrim(coalesce(full_name, '')) into v_full from public.users where id = uid;
  v_name := case
    when nullif(split_part(v_full, ' ', 2), '') is not null then split_part(v_full, ' ', 1) || ' ' || upper(left(split_part(v_full, ' ', 2), 1)) || '.'
    else coalesce(nullif(split_part(v_full, ' ', 1), ''), 'A Curi champion') end;

  for i in 1..30 loop
    v_code := (select string_agg(substr(letters, 1 + floor(random() * length(letters))::int, 1), '') from generate_series(1, 4));
    exit when not exists (select 1 from public.fof_rooms where code = v_code and status in ('lobby','playing','finished'))
          and not exists (select 1 from public.game_rooms where code = v_code and status in ('lobby','playing'));
    v_code := null;
  end loop;
  if v_code is null then raise exception 'Could not create a room, try again'; end if;

  perform public._gem_debit(uid, v_price, 'spend', 'champroom:' || gen_random_uuid(), 'Champion Room');
  update public.fof_rooms set status = 'closed' where host_id = uid and status = 'lobby';
  insert into public.fof_rooms (code, host_id, categories, is_showcase, showcase_by, showcase_week, expires_at)
  values (v_code, uid, array[p_category], true, v_name, v_win, now() + interval '2 hours') returning id into v_room;
  perform public._fof_add_player(v_room, uid);
  return jsonb_build_object('room_id', v_room, 'code', v_code);
end $$;

do $mig$
declare d text; d0 text;
begin
  d := pg_get_functiondef('public.admin_store_update(text,integer,text)'::regprocedure); d0 := d;
  d := replace(d, '''council-seat'')', '''council-seat'', ''champion-room'')');
  if d = d0 then raise exception 'admin_store_update: replacement did not apply'; end if;
  execute d;
end $mig$;
update public.store_items set status = 'live' where key = 'champion-room';

do $grants$
declare f text;
begin
  foreach f in array array['get_live_showcase()', 'get_champion_room()', 'buy_champion_room(text)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
  revoke all on function public._live_showcase() from public, anon, authenticated;
end $grants$;
