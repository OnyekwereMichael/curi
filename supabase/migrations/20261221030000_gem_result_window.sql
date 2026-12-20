-- Gem rewards, step 4: result window for gem weeks.
-- get_my_results now returns tenth_xp (XP of 10th place, for the "N XP from the top 10" message)
-- and reward_type / gems on the winner block. Cash claims stay cash-only.
-- This file is a snapshot of the function as it runs in production, written after it was applied
-- with apply_migration. The matching get_leaderboard change (xp_to_top10) is in
-- 20261221050000_gem_frames_titles.sql, because that function also reads the frames tables.

CREATE OR REPLACE FUNCTION public.get_my_results()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare uid uuid := auth.uid(); v_unseen jsonb; v_claims jsonb;
begin
  if uid is null then raise exception 'Not signed in'; end if;

  select jsonb_build_object(
      'week_start', r.week_start, 'week_end', c.week_end, 'rank', r.rank, 'xp', r.xp,
      'participants', c.participants, 'min_weekly_xp', c.min_weekly_xp, 'currency', c.currency,
      'third_xp', (select t.xp from public.weekly_results t where t.week_start = r.week_start and t.rank = 3),
      'tenth_xp', (select t.xp from public.weekly_results t where t.week_start = r.week_start and t.rank = (select top_n from public.gem_config)),
      'winner', (select jsonb_build_object('id', wn.id, 'rank', wn.rank, 'prize_amount', wn.prize_amount,
                         'currency', wn.currency, 'status', wn.paid_status, 'claim_deadline', wn.claim_deadline,
                         'reward_type', wn.reward_type, 'gems', wn.gems)
                 from public.weekly_winners wn where wn.week_start = r.week_start and wn.user_id = uid and wn.review_status = 'approved'),
      'removal', (select jsonb_build_object('reason', d.notes)
                  from public.winner_review_decisions d
                  where d.week_start = r.week_start and d.user_id = uid and d.status = 'disqualified'))
    into v_unseen
  from public.weekly_results r join public.weekly_cycles c on c.week_start = r.week_start
  where r.user_id = uid and r.seen_at is null and c.finalized_at > now() - interval '21 days'
    and not exists (select 1 from public.weekly_winners p where p.week_start = r.week_start and p.user_id = uid and p.review_status = 'pending')
  order by exists (select 1 from public.weekly_winners x where x.week_start = r.week_start and x.user_id = uid and x.review_status = 'approved') desc,
           exists (select 1 from public.winner_review_decisions z where z.week_start = r.week_start and z.user_id = uid and z.status = 'disqualified') desc,
           r.week_start desc
  limit 1;

  select coalesce(jsonb_agg(jsonb_build_object(
           'id', wn.id, 'week_start', wn.week_start, 'rank', wn.rank, 'xp', wn.xp,
           'prize_amount', wn.prize_amount, 'currency', wn.currency, 'status', wn.paid_status,
           'claim_deadline', wn.claim_deadline, 'submitted_at', wn.submitted_at, 'paid_at', wn.paid_at,
           'bank_name', po.bank_name, 'account_last4', right(po.account_number, 4), 'account_name', po.account_name
         ) order by wn.week_start desc), '[]'::jsonb)
    into v_claims
  from public.weekly_winners wn
  left join public.winner_payouts po on po.winner_id = wn.id
  where wn.user_id = uid and wn.reward_type = 'cash' and wn.review_status = 'approved' and wn.created_at > now() - interval '60 days'
    and wn.paid_status in ('pending', 'submitted', 'paid', 'expired');

  return jsonb_build_object('unseen', v_unseen, 'claims', v_claims);
end $function$;
