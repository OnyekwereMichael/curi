-- Gem rewards, step 10: Hall of Fame (A2) and the Champion share card (A3).
-- get_hall_of_fame: every approved gem week with its top 10. Learners who hide themselves from the board appear as
-- "Private learner" (no photo, frame or title). get_champion_card: the signed-in player's own win for one week, for the share card.
-- Applied to production with apply_migration as "gem_hall_of_fame"; this file is the same SQL.

create or replace function public._display_name(p_full text) returns text language sql immutable as $$
  select case
    when nullif(split_part(btrim(coalesce(p_full, '')), ' ', 2), '') is not null
      then split_part(btrim(p_full), ' ', 1) || ' ' || upper(left(split_part(btrim(p_full), ' ', 2), 1)) || '.'
    else coalesce(nullif(split_part(btrim(coalesce(p_full, '')), ' ', 1), ''), 'Learner') end;
$$;

create or replace function public.get_hall_of_fame(p_weeks int default 20) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); v_first timestamptz; v_n int := least(greatest(coalesce(p_weeks, 20), 1), 52);
begin
  if uid is null then raise exception 'Not signed in'; end if;
  select first_gem_week into v_first from public.gem_config;
  return jsonb_build_object('weeks', coalesce((
    select jsonb_agg(w.o order by w.ws desc) from (
      select g.week_start ws, jsonb_build_object(
        'week_start', g.week_start,
        'week_no', floor(extract(epoch from (g.week_start - v_first)) / 604800)::int + 1,
        'winners', (
          select jsonb_agg(jsonb_build_object(
            'rank', wn.rank, 'xp', wn.xp, 'gems', wn.gems, 'is_me', wn.user_id = uid,
            'name', case when coalesce(pr.hide_from_board, false) then 'Private learner' else public._display_name(u.full_name) end,
            'avatar_url', case when coalesce(pr.hide_from_board, false) then null
                               when a.raw_user_meta_data ->> 'avatar_url' ~* '^https?://' then a.raw_user_meta_data ->> 'avatar_url' end,
            'frame', case when coalesce(pr.hide_from_board, false) then null else ue.frame_key end,
            'title', case when coalesce(pr.hide_from_board, false) then null else tc.name end
          ) order by wn.rank, wn.xp desc)
          from public.weekly_winners wn
          join public.users u on u.id = wn.user_id
          left join auth.users a on a.id = wn.user_id
          left join public.user_preferences pr on pr.user_id = wn.user_id
          left join public.user_equipped ue on ue.user_id = wn.user_id
          left join public.cosmetic_items tc on tc.key = ue.title_key
          where wn.week_start = g.week_start and wn.reward_type = 'gems' and wn.review_status = 'approved')
      ) o
      from (select distinct wn.week_start from public.weekly_winners wn
            where wn.reward_type = 'gems' and wn.review_status = 'approved' order by wn.week_start desc limit v_n) g
    ) w), '[]'::jsonb));
end $$;

create or replace function public.get_champion_card(p_week timestamptz) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); r record;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  select wn.rank, wn.xp, wn.gems, wn.week_start, u.full_name,
         floor(extract(epoch from (wn.week_start - (select first_gem_week from public.gem_config))) / 604800)::int + 1 as week_no
    into r
  from public.weekly_winners wn join public.users u on u.id = wn.user_id
  where wn.user_id = uid and wn.week_start = p_week and wn.reward_type = 'gems' and wn.review_status = 'approved';
  if not found then return null; end if;
  return jsonb_build_object('week_no', r.week_no, 'rank', r.rank, 'xp', r.xp, 'gems', r.gems, 'name', public._display_name(r.full_name));
end $$;

revoke all on function public.get_hall_of_fame(int) from public, anon;
revoke all on function public.get_champion_card(timestamptz) from public, anon;
grant execute on function public.get_hall_of_fame(int) to authenticated;
grant execute on function public.get_champion_card(timestamptz) to authenticated;
