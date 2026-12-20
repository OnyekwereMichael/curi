-- Gem rewards, step 2: weekly gem award.
-- From gem_config.first_gem_week, a closed week ranks the top 10 (min 50 XP) as PENDING gem winners.
-- Gems are credited only when an admin approves the winner. A disqualified or rejected winner gets nothing
-- and nobody is moved up. Weeks before first_gem_week keep the cash flow exactly as it was.

alter table public.weekly_winners
  add column if not exists reward_type text not null default 'cash' check (reward_type in ('cash', 'gems')),
  add column if not exists gems int not null default 0 check (gems >= 0),
  add column if not exists gems_credited_at timestamptz;

alter table public.weekly_winners drop constraint if exists weekly_winners_rank_check;
alter table public.weekly_winners add constraint weekly_winners_rank_check check (rank >= 1 and rank <= 10);

do $mig$
declare d text; d0 text;
begin
  ---------------------------------------------------------------- finalize_weekly_cycle
  d := pg_get_functiondef('public.finalize_weekly_cycle(timestamptz)'::regprocedure); d0 := d;
  d := replace(d, 'v_participants int; v_winners int; v_done int := 0;',
                  'v_participants int; v_winners int; v_done int := 0; gc public.gem_config%rowtype; v_gem boolean;');
  d := replace(d, E'  v_first := date_trunc(''week'', cfg.competition_start',
                  E'  select * into gc from public.gem_config;\n  v_first := date_trunc(''week'', cfg.competition_start');
  d := replace(d, E'    insert into public.weekly_cycles (week_start, week_end, participants, winners, min_weekly_xp, currency, prizes)\n    values (w, v_end, 0, 0, cfg.min_weekly_xp, cfg.currency, cfg.prizes);',
                  E'    v_gem := w >= gc.first_gem_week;\n    insert into public.weekly_cycles (week_start, week_end, participants, winners, min_weekly_xp, currency, prizes)\n    values (w, v_end, 0, 0, case when v_gem then gc.min_weekly_xp else cfg.min_weekly_xp end,\n            case when v_gem then ''GEMS'' else cfg.currency end, case when v_gem then gc.awards else cfg.prizes end);');
  d := replace(d, E'    insert into public.weekly_winners (week_start, week_end, rank, user_id, xp, prize_amount, currency, claim_deadline, reached_at, review_status)',
                  E'    if not v_gem then\n    insert into public.weekly_winners (week_start, week_end, rank, user_id, xp, prize_amount, currency, claim_deadline, reached_at, review_status)');
  d := replace(d, E'    where r.week_start = w and r.rank <= 3 and r.xp >= cfg.min_weekly_xp\n    on conflict do nothing;',
                  E'    where r.week_start = w and r.rank <= 3 and r.xp >= cfg.min_weekly_xp\n    on conflict do nothing;\n    else\n    insert into public.weekly_winners (week_start, week_end, rank, user_id, xp, prize_amount, currency, claim_deadline, reached_at, review_status, reward_type, gems)\n    select w, v_end, r.rank, r.user_id, r.xp, 0, ''GEMS'', null, r.reached_at, ''pending'', ''gems'', a.gems\n    from public.weekly_results r\n    join lateral (select (e ->> ''gems'')::int as gems from jsonb_array_elements(gc.awards) e\n                  where r.rank between (e ->> ''from'')::int and (e ->> ''to'')::int limit 1) a on true\n    where r.week_start = w and r.rank <= gc.top_n and r.xp >= gc.min_weekly_xp\n    on conflict do nothing;\n    end if;');
  if d = d0 or (length(d) - length(d0)) < 900 then raise exception 'finalize_weekly_cycle: replacements did not all apply'; end if;
  execute d;

  ---------------------------------------------------------------- admin_review_winner
  d := pg_get_functiondef('public.admin_review_winner(uuid,text,text)'::regprocedure); d0 := d;
  d := replace(d, E'  if p_decision = ''approved'' then\n    update public.weekly_winners set review_status = ''approved''',
    E'  if p_decision = ''approved'' and wn.reward_type = ''gems'' then\n    update public.weekly_winners set review_status = ''approved'', reviewed_by = auth.uid(), reviewed_at = now(), review_notes = p_notes,\n           paid_status = ''paid'', paid_at = now(), paid_by = auth.uid(), payment_reference = ''gems'', gems_credited_at = now()\n     where id = wn.id;\n    perform public._gem_credit(wn.user_id, wn.gems, ''award'', wn.week_start, ''week:'' || to_char(wn.week_start at time zone ''UTC'', ''YYYY-MM-DD"T"HH24:MI''),\n            ''Finished '' || public._ordinal(wn.rank) || '' for the week'', auth.uid());\n    insert into public.prize_notifications (user_id, week_start, winner_id, kind, title, body)\n    values (wn.user_id, wn.week_start, wn.id, ''winner'', ''You finished '' || public._ordinal(wn.rank) || '' this week! 🏆'',\n            ''You earned '' || wn.gems || '' gems and a Champion badge. Open the Gem Store to spend them.'')\n    on conflict do nothing;\n    return jsonb_build_object(''status'', ''approved'', ''gems'', wn.gems);\n  end if;\n\n  if p_decision = ''approved'' then\n    update public.weekly_winners set review_status = ''approved''');
  if d = d0 then raise exception 'admin_review_winner: replacement did not apply'; end if;
  execute d;

  ---------------------------------------------------------------- admin screens show the reward type
  d := pg_get_functiondef('public.admin_week_review(timestamptz)'::regprocedure); d0 := d;
  d := replace(d, '''prize_amount'', wn.prize_amount, ''currency'', wn.currency,', '''prize_amount'', wn.prize_amount, ''reward_type'', wn.reward_type, ''gems'', wn.gems, ''currency'', wn.currency,');
  if d = d0 then raise exception 'admin_week_review: replacement did not apply'; end if;
  execute d;

  d := pg_get_functiondef('public.admin_list_winners(text)'::regprocedure); d0 := d;
  d := replace(d, '''prize_amount'', wn.prize_amount, ''currency'', wn.currency,', '''prize_amount'', wn.prize_amount, ''reward_type'', wn.reward_type, ''gems'', wn.gems, ''currency'', wn.currency,');
  if d = d0 then raise exception 'admin_list_winners: replacement did not apply'; end if;
  execute d;
end $mig$;
