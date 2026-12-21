-- Gem rewards, step 6: profile frames and titles (reward G1), and the leaderboard reading them.
-- The tables and cosmetic functions are the SQL applied as "gem_frames_titles".
-- get_leaderboard at the bottom is a snapshot of the function as it runs in production. It also carries
-- the step 3 badge fields and the step 4 xp_to_top10 field. (The applied patch wrote the frame/title keys twice
-- in the row object; jsonb keeps one, so the duplicate is dropped here with no change in output.)

create table if not exists public.cosmetic_items (
  key text primary key,
  kind text not null check (kind in ('frame', 'title')),
  name text not null,
  blurb text not null default '',
  price int not null check (price > 0),
  sort int not null default 0,
  status text not null default 'live' check (status in ('live', 'soon'))
);
create table if not exists public.user_cosmetics (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_key text not null references public.cosmetic_items(key),
  acquired_at timestamptz not null default now(),
  ledger_id uuid,
  primary key (user_id, item_key)
);
create table if not exists public.user_equipped (
  user_id uuid primary key references auth.users(id) on delete cascade,
  frame_key text references public.cosmetic_items(key),
  title_key text references public.cosmetic_items(key),
  updated_at timestamptz not null default now()
);
alter table public.cosmetic_items enable row level security;
alter table public.user_cosmetics enable row level security;
alter table public.user_equipped enable row level security;
drop policy if exists user_cosmetics_own_read on public.user_cosmetics;
create policy user_cosmetics_own_read on public.user_cosmetics for select to authenticated using (user_id = auth.uid());
drop policy if exists user_equipped_own_read on public.user_equipped;
create policy user_equipped_own_read on public.user_equipped for select to authenticated using (user_id = auth.uid());
revoke all on public.cosmetic_items from anon, authenticated;
revoke insert, update, delete, truncate on public.user_cosmetics, public.user_equipped from anon, authenticated;
revoke all on public.user_cosmetics, public.user_equipped from anon;

insert into public.cosmetic_items (key, kind, name, blurb, price, sort) values
 ('frame-sunrise', 'frame', 'Sunrise', 'A warm golden ring around your picture.', 4, 10),
 ('frame-evergreen', 'frame', 'Evergreen', 'A fresh green ring with leaf marks.', 4, 20),
 ('frame-midnight', 'frame', 'Midnight', 'Deep blue with a slow shimmer.', 4, 30),
 ('title-wordsmith', 'title', 'The Wordsmith', 'For people who love getting words right.', 4, 110),
 ('title-fact-hunter', 'title', 'Fact Hunter', 'Always chasing the next surprising fact.', 4, 120),
 ('title-streak-keeper', 'title', 'Streak Keeper', 'Never misses a day.', 4, 130),
 ('title-word-wizard', 'title', 'Word Wizard', 'Makes vocabulary look like magic.', 4, 140)
on conflict (key) do nothing;

update public.store_items set status = 'live' where key = 'profile-frames-titles';

create or replace function public.get_cosmetics() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); eq public.user_equipped%rowtype;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  select * into eq from public.user_equipped where user_id = uid;
  return jsonb_build_object('wallet', public.get_wallet(), 'items', coalesce((
    select jsonb_agg(jsonb_build_object(
      'key', c.key, 'kind', c.kind, 'name', c.name, 'blurb', c.blurb, 'price', c.price, 'status', c.status,
      'owned', exists (select 1 from public.user_cosmetics uc where uc.user_id = uid and uc.item_key = c.key),
      'equipped', c.key in (eq.frame_key, eq.title_key)
    ) order by c.sort) from public.cosmetic_items c), '[]'::jsonb));
end $$;

create or replace function public.equip_cosmetic(p_kind text, p_key text) returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Not signed in'; end if;
  if p_kind not in ('frame', 'title') then raise exception 'Unknown kind'; end if;
  if p_key is not null then
    if not exists (select 1 from public.cosmetic_items where key = p_key and kind = p_kind) then raise exception 'That item does not exist'; end if;
    if not exists (select 1 from public.user_cosmetics where user_id = uid and item_key = p_key) then raise exception 'You do not own this'; end if;
  end if;
  insert into public.user_equipped (user_id) values (uid) on conflict (user_id) do nothing;
  if p_kind = 'frame' then update public.user_equipped set frame_key = p_key, updated_at = now() where user_id = uid;
  else update public.user_equipped set title_key = p_key, updated_at = now() where user_id = uid; end if;
  return public.get_cosmetics();
end $$;

create or replace function public.buy_cosmetic(p_key text) returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); it public.cosmetic_items%rowtype; v_ledger uuid; eq public.user_equipped%rowtype;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  select * into it from public.cosmetic_items where key = p_key;
  if not found or it.status <> 'live' then raise exception 'That item is not on sale'; end if;
  if exists (select 1 from public.user_cosmetics where user_id = uid and item_key = it.key) then raise exception 'You already own this'; end if;
  v_ledger := public._gem_debit(uid, it.price, 'spend', 'cosmetic:' || it.key, 'Bought ' || it.name);
  insert into public.user_cosmetics (user_id, item_key, ledger_id) values (uid, it.key, v_ledger);
  -- Wear it straight away if that slot is empty.
  select * into eq from public.user_equipped where user_id = uid;
  if not found or (it.kind = 'frame' and eq.frame_key is null) or (it.kind = 'title' and eq.title_key is null) then
    perform public.equip_cosmetic(it.kind, it.key);
  end if;
  return public.get_cosmetics();
end $$;

create or replace function public.get_equipped(p_user uuid default null) returns jsonb language sql stable security definer set search_path = public as $$
  select case when auth.uid() is null then null else (
    select jsonb_build_object('frame', e.frame_key, 'title', t.name)
    from (select 1) x
    left join public.user_equipped e on e.user_id = coalesce(p_user, auth.uid())
    left join public.cosmetic_items t on t.key = e.title_key
  ) end;
$$;

revoke all on function public.get_cosmetics() from public, anon;
revoke all on function public.equip_cosmetic(text, text) from public, anon;
revoke all on function public.buy_cosmetic(text) from public, anon;
revoke all on function public.get_equipped(uuid) from public, anon;
grant execute on function public.get_cosmetics() to authenticated;
grant execute on function public.equip_cosmetic(text, text) to authenticated;
grant execute on function public.buy_cosmetic(text) to authenticated;
grant execute on function public.get_equipped(uuid) to authenticated;

CREATE OR REPLACE FUNCTION public.get_leaderboard(p_period text DEFAULT 'week'::text, p_limit integer DEFAULT 25, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  cfg public.leaderboard_config%rowtype;
  v_week timestamptz := date_trunc('week', now() at time zone 'Africa/Lagos') at time zone 'Africa/Lagos';
  v_from timestamptz; v_end timestamptz;
  v_limit int := least(greatest(coalesce(p_limit, 25), 1), 100);
  v_offset int := greatest(coalesce(p_offset, 0), 0);
  v_result jsonb;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  if p_period not in ('week', 'all') then raise exception 'Invalid period'; end if;
  select * into cfg from public.leaderboard_config limit 1;

  v_from := case when now() < cfg.competition_start then v_week else greatest(v_week, cfg.competition_start) end;
  v_end := case when now() < cfg.competition_start then cfg.competition_start + interval '7 days' else v_week + interval '7 days' end;

  with scored as (
    select u.id,
           case
             when nullif(split_part(btrim(u.full_name), ' ', 2), '') is not null
               then split_part(btrim(u.full_name), ' ', 1) || ' ' || upper(left(split_part(btrim(u.full_name), ' ', 2), 1)) || '.'
             else coalesce(nullif(split_part(btrim(u.full_name), ' ', 1), ''), 'Learner')
           end as name,
           case when a.raw_user_meta_data ->> 'avatar_url' ~* '^https?://' then a.raw_user_meta_data ->> 'avatar_url' end as avatar_url,
           case when p_period = 'all' then coalesce(t.xp, 0) else coalesce(w.xp, 0) end as xp,
           case when p_period = 'all' then coalesce(t.last_at, 'infinity'::timestamptz) else coalesce(w.last_at, 'infinity'::timestamptz) end as tie_at,
           bd.rank as badge_rank, bd.week_no as badge_week_no, ue.frame_key as frame_key, tc.name as title_name
    from public.users u
    left join lateral (
      select wn.rank, floor(extract(epoch from (wn.week_start - (select first_gem_week from public.gem_config))) / 604800)::int + 1 as week_no
      from public.weekly_winners wn
      where wn.user_id = u.id and wn.reward_type = 'gems' and wn.review_status = 'approved'
      order by wn.week_start desc limit 1) bd on true
    left join public.user_equipped ue on ue.user_id = u.id
    left join public.cosmetic_items tc on tc.key = ue.title_key
    left join auth.users a on a.id = u.id
    left join public.user_preferences pr on pr.user_id = u.id
    left join (select user_id, sum(amount)::int as xp, max(created_at) as last_at
               from public.xp_events where created_at >= v_from group by user_id) w on w.user_id = u.id
    left join (select user_id, sum(amount)::int as xp, max(created_at) as last_at
               from public.xp_events group by user_id) t on t.user_id = u.id
    where not coalesce(pr.hide_from_board, false)
      and u.id not in (select user_id from public.xp_excluded_users)
  ),
  ranked as (
    select s.*,
           row_number() over (order by s.xp desc, s.tie_at asc, s.id) as rank,
           lag(s.xp) over (order by s.xp desc, s.tie_at asc, s.id) as prev_xp
    from scored s
  ),
  podium as (select min(xp) filter (where rank = 3) as third_xp, min(xp) filter (where rank = (select top_n from public.gem_config)) as tenth_xp from ranked)
  select jsonb_build_object(
    'period_start', v_from, 'period_end', v_end, 'competition_start', cfg.competition_start, 'min_weekly_xp', cfg.min_weekly_xp,
    'total', (select count(*) from ranked),
    'rows', coalesce((
      select jsonb_agg(jsonb_build_object('rank', r.rank, 'id', r.id, 'name', r.name, 'avatar_url', r.avatar_url, 'xp', r.xp, 'is_me', r.id = uid, 'badge_rank', r.badge_rank, 'badge_week_no', r.badge_week_no, 'frame', r.frame_key, 'title', r.title_name) order by r.rank)
      from (select * from ranked order by rank offset v_offset limit v_limit) r
    ), '[]'::jsonb),
    'me', (
      select jsonb_build_object('rank', r.rank, 'id', r.id, 'name', r.name, 'avatar_url', r.avatar_url, 'xp', r.xp, 'is_me', true, 'badge_rank', r.badge_rank, 'badge_week_no', r.badge_week_no, 'frame', r.frame_key, 'title', r.title_name,
        'xp_to_next', case when r.rank > 1 then r.prev_xp - r.xp + 1 end,
        'xp_to_podium', case when r.rank > 3 then pd.third_xp - r.xp + 1 end,
        'xp_to_top10', case when r.rank > (select top_n from public.gem_config) then pd.tenth_xp - r.xp + 1 end)
      from ranked r, podium pd where r.id = uid
    )
  ) into v_result;
  return v_result;
end $function$;
