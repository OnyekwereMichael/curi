-- Gem rewards, step 3: Champion badge (honour A1).
-- A badge comes from an APPROVED gem win: 1st gold, 2nd silver, 3rd bronze, 4th to 10th "Top 10".
-- Nothing is stored separately: the badge is the approved winner row, so a disqualified win never shows.

-- Gem winners are not cash claims: keep them out of the "claims" list the prize screens read.
do $mig$
declare d text; d0 text;
begin
  d := pg_get_functiondef('public.get_my_results()'::regprocedure); d0 := d;
  d := replace(d, E'where wn.user_id = uid and wn.review_status = ''approved'' and wn.created_at > now() - interval ''60 days''',
                  E'where wn.user_id = uid and wn.reward_type = ''cash'' and wn.review_status = ''approved'' and wn.created_at > now() - interval ''60 days''');
  if d = d0 then raise exception 'get_my_results: replacement did not apply'; end if;
  execute d;

  -- Leaderboard rows carry the person's latest badge.
  d := pg_get_functiondef('public.get_leaderboard(text,integer,integer)'::regprocedure); d0 := d;
  d := replace(d, E'end as tie_at\n    from public.users u',
    E'end as tie_at,\n           bd.rank as badge_rank, bd.week_no as badge_week_no\n    from public.users u\n    left join lateral (\n      select wn.rank, floor(extract(epoch from (wn.week_start - (select first_gem_week from public.gem_config))) / 604800)::int + 1 as week_no\n      from public.weekly_winners wn\n      where wn.user_id = u.id and wn.reward_type = ''gems'' and wn.review_status = ''approved''\n      order by wn.week_start desc limit 1) bd on true');
  d := replace(d, E'''xp'', r.xp, ''is_me'', r.id = uid)', E'''xp'', r.xp, ''is_me'', r.id = uid, ''badge_rank'', r.badge_rank, ''badge_week_no'', r.badge_week_no)');
  d := replace(d, E'''xp'', r.xp, ''is_me'', true,', E'''xp'', r.xp, ''is_me'', true, ''badge_rank'', r.badge_rank, ''badge_week_no'', r.badge_week_no,');
  if position('bd.rank as badge_rank' in d) = 0 or position('''is_me'', r.id = uid, ''badge_rank''' in d) = 0 or position('''is_me'', true, ''badge_rank''' in d) = 0 then raise exception 'get_leaderboard: replacements did not apply'; end if;
  execute d;
end $mig$;

-- Every champion badge a person has earned, newest first.
create or replace function public.get_champion_badges(p_user uuid default null)
returns jsonb language sql stable security definer set search_path = public as $$
  select case when auth.uid() is null then null else coalesce((
    select jsonb_agg(jsonb_build_object(
             'week_start', wn.week_start,
             'week_no', floor(extract(epoch from (wn.week_start - gc.first_gem_week)) / 604800)::int + 1,
             'rank', wn.rank,
             'tier', case wn.rank when 1 then 'gold' when 2 then 'silver' when 3 then 'bronze' else 'top10' end
           ) order by wn.week_start desc)
    from public.weekly_winners wn, public.gem_config gc
    where wn.user_id = coalesce(p_user, auth.uid()) and wn.reward_type = 'gems' and wn.review_status = 'approved'
  ), '[]'::jsonb) end;
$$;
revoke all on function public.get_champion_badges(uuid) from public, anon;
grant execute on function public.get_champion_badges(uuid) to authenticated;
