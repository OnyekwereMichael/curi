-- Fifteen more achievements. They pay no XP: people who already qualify get them at
-- their next sync, and that must not move the leaderboard.
insert into public.badges (key, name, kind, threshold, param, color, xp) values
  ('streak-3',          'Warming up',        'streak',            3,   null, 'ember', 0),
  ('streak-14',         'Fortnight',         'streak',            14,  null, 'ember', 0),
  ('words-100',         'Hundred words',     'words',             100, null, 'moss',  0),
  ('words-250',         'Word hoard',        'words',             250, null, 'gold',  0),
  ('quizzes-10',        'Quiz regular',      'quizzes',           10,  null, 'ink',   0),
  ('quizzes-50',        'Quiz veteran',      'quizzes',           50,  null, 'gold',  0),
  ('mastered-50',       'Fifty mastered',    'mastered',          50,  null, 'gold',  0),
  ('duel-wins-10',      'Duel champ',        'duel_wins',         10,  null, 'gold',  0),
  ('facts-10',          'Curious mind',      'facts',             10,  null, 'moss',  0),
  ('facts-50',          'Fact machine',      'facts',             50,  null, 'ink',   0),
  ('reviews-50',        'Sharp memory',      'reviews',           50,  null, 'moss',  0),
  ('challenge-7',       'Challenger',        'challenges',        7,   null, 'ember', 0),
  ('challenge-perfect', 'Clean sweep',       'challenge_perfect', 1,   null, 'gold',  0),
  ('friends-3',         'Good company',      'friends',           3,   null, 'ink',   0),
  ('days-30',           'Regular',           'days',              30,  null, 'ember', 0)
on conflict (key) do nothing;

-- How far a user is on the new kinds, counted from what the server itself recorded.
create or replace function public._badge_progress(p_uid uuid, p_kind text) returns bigint
language sql stable security definer set search_path = public as $$
  select case p_kind
    when 'facts' then (select count(distinct fact_id) from fact_checks where user_id = p_uid and passed)
    when 'reviews' then (select count(*) from quiz_session_items i join quiz_sessions s on s.id = i.session_id
                         where s.user_id = p_uid and s.kind = 'review' and i.is_correct)
    when 'challenges' then (select count(*) from (select challenge_date from daily_challenge_answers
                            where user_id = p_uid group by challenge_date having count(*) >= 5) d)
    when 'challenge_perfect' then (select count(*) from (select challenge_date from daily_challenge_answers
                                   where user_id = p_uid and correct group by challenge_date having count(*) >= 5) d)
    when 'friends' then (select count(distinct case when user_id = p_uid then friend_id else user_id end)
                         from friendships where status = 'accepted' and p_uid in (user_id, friend_id))
    when 'days' then (select count(distinct activity_date) from user_activity_log where user_id = p_uid and quiz_completed)
    else 0 end;
$$;
revoke all on function public._badge_progress(uuid, text) from public, anon, authenticated;

-- Teach the existing sync to ask it about kinds it doesn't know.
do $$
declare def text := pg_get_functiondef('public._sync_xp_for(uuid, date)'::regprocedure);
begin
  if position('_badge_progress' in def) > 0 then return; end if;
  if position('else 0 end;' in def) = 0 then raise exception '_sync_xp_for has changed; badge patch not applied'; end if;
  execute replace(def, 'else 0 end;', 'else public._badge_progress(uid, b.kind) end;');
end $$;
