-- Gem rewards, step 9: Word of the Day by @you (G6).
-- A winner spends 10 gems to book one day (one booking a week) and picks the word from an approved shortlist.
-- That day, the booked word is first in every player's plan, shown as "chosen by <name>".
-- Days are plan dates (UTC dates, as get_or_build_daily_plan uses). Only days after today can be booked, so no plan
-- that already exists is changed. Applied to production with apply_migration as "gem_word_of_the_day".

create table if not exists public.wotd_shortlist (
  word_id uuid primary key references public.words(id) on delete cascade,
  added_at timestamptz not null default now()
);
create table if not exists public.wotd_bookings (
  id uuid primary key default gen_random_uuid(),
  day date not null unique,
  week_monday date not null unique,
  word_id uuid not null references public.words(id),
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null,
  ledger_id uuid,
  created_at timestamptz not null default now()
);
alter table public.wotd_shortlist enable row level security;
alter table public.wotd_bookings enable row level security;
revoke all on public.wotd_shortlist, public.wotd_bookings from anon, authenticated;

-- First shortlist: twelve well-known advanced words from the main list.
insert into public.wotd_shortlist (word_id)
select distinct on (lower(w.word)) w.id from public.words w
where not w.is_vault and lower(w.word) in ('zeitgeist', 'sanguine', 'quixotic', 'magnanimous', 'obfuscate', 'perfunctory', 'ineffable', 'laconic', 'austere', 'capricious', 'ostensibly', 'juxtapose')
order by lower(w.word), w.publish_date desc
on conflict do nothing;

update public.store_items set status = 'live' where key = 'word-of-the-day';

-- Who booked a day, for the planner and the app. Security definer so the planner (which runs as the player) can read it.
create or replace function public._wotd_for(p_date date) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('word_id', b.word_id, 'by', b.display_name) from public.wotd_bookings b where b.day = p_date;
$$;
revoke all on function public._wotd_for(date) from public, anon;
grant execute on function public._wotd_for(date) to authenticated;

create or replace function public.get_wotd_slots() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); v_today date := (now() at time zone 'utc')::date; v_price int;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  select price into v_price from public.store_items where key = 'word-of-the-day';
  return jsonb_build_object(
    'price', v_price,
    'today', v_today,
    'wallet', public.get_wallet(),
    'shortlist', coalesce((select jsonb_agg(jsonb_build_object('id', w.id, 'word', w.word, 'definition', w.definition) order by lower(w.word))
                           from public.wotd_shortlist s join public.words w on w.id = s.word_id), '[]'::jsonb),
    'weeks', coalesce((
      select jsonb_agg(x.o order by x.mon) from (
        select m.mon, jsonb_build_object(
          'week_start', m.mon,
          'days', coalesce((select jsonb_agg(d::date order by d) from generate_series(m.mon::timestamp, (m.mon + 6)::timestamp, interval '1 day') d
                            where d::date > v_today and d::date <= v_today + 28), '[]'::jsonb),
          'booked', (select jsonb_build_object('day', b.day, 'word', w.word, 'by', b.display_name, 'mine', b.user_id = uid)
                     from public.wotd_bookings b join public.words w on w.id = b.word_id where b.week_monday = m.mon)
        ) o
        from (select (date_trunc('week', v_today::timestamp) + (i * interval '7 days'))::date mon from generate_series(0, 4) i) m
      ) x
      where jsonb_array_length(x.o -> 'days') > 0 or jsonb_typeof(x.o -> 'booked') = 'object'), '[]'::jsonb));
end $$;

create or replace function public.book_word_of_the_day(p_day date, p_word uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); v_today date := (now() at time zone 'utc')::date; v_price int; v_status text; v_ledger uuid; v_name text; v_full text;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  select price, status into v_price, v_status from public.store_items where key = 'word-of-the-day';
  if v_status is distinct from 'live' then raise exception 'That reward is not on sale yet'; end if;
  if p_day is null or p_day <= v_today or p_day > v_today + 28 then raise exception 'That day cannot be booked'; end if;
  if not exists (select 1 from public.wotd_shortlist where word_id = p_word) then raise exception 'That word is not on the shortlist'; end if;
  if exists (select 1 from public.wotd_bookings where week_monday = date_trunc('week', p_day::timestamp)::date or day = p_day) then
    raise exception 'That week is already taken';
  end if;

  select btrim(coalesce(full_name, '')) into v_full from public.users where id = uid;
  v_name := case
    when nullif(split_part(v_full, ' ', 2), '') is not null then split_part(v_full, ' ', 1) || ' ' || upper(left(split_part(v_full, ' ', 2), 1)) || '.'
    else coalesce(nullif(split_part(v_full, ' ', 1), ''), 'a Curi learner') end;

  v_ledger := public._gem_debit(uid, v_price, 'spend', 'wotd:' || p_day, 'Word of the Day: ' || p_day);
  begin
    insert into public.wotd_bookings (day, week_monday, word_id, user_id, display_name, ledger_id)
    values (p_day, date_trunc('week', p_day::timestamp)::date, p_word, uid, v_name, v_ledger);
  exception when unique_violation then
    raise exception 'That week is already taken';
  end;
  return public.get_wotd_slots();
end $$;

revoke all on function public.get_wotd_slots() from public, anon;
revoke all on function public.book_word_of_the_day(date, uuid) from public, anon;
grant execute on function public.get_wotd_slots() to authenticated;
grant execute on function public.book_word_of_the_day(date, uuid) to authenticated;

-- The planner: on a booked day the booked word is always first in the plan, and the plan reports who chose it.
do $mig$
declare
  d text; n int; i int;
  pairs text[][] := array[
    ['  personalised boolean;' || chr(10) || 'begin', '  personalised boolean;' || chr(10) || '  v_wotd uuid;' || chr(10) || 'begin'],
    ['  if personalised then' || chr(10) || '    if cardinality(plan.word_ids) > v_n then',
     '  -- Word of the Day by a winner: the booked word comes first in everyone''s plan for that day.' || chr(10) ||
     '  v_wotd := (public._wotd_for(p_date) ->> ''word_id'')::uuid;' || chr(10) ||
     '  if v_wotd is not null and plan.word_ids[1] is distinct from v_wotd then' || chr(10) ||
     '    update public.daily_plans set word_ids = (array_prepend(v_wotd, array_remove(plan.word_ids, v_wotd)))[1:greatest(v_n, 1)]' || chr(10) ||
     '    where user_id = uid and plan_date = p_date and completed_at is null;' || chr(10) ||
     '    select * into plan from public.daily_plans where user_id = uid and plan_date = p_date;' || chr(10) ||
     '  end if;' || chr(10) || chr(10) ||
     '  if personalised then' || chr(10) || '    if cardinality(plan.word_ids) > v_n then'],
    ['''fact'', (select to_jsonb(f) from public.facts f where f.id = plan.fact_id)',
     '''fact'', (select to_jsonb(f) from public.facts f where f.id = plan.fact_id),' || chr(10) || '    ''wotd'', public._wotd_for(p_date)']
  ];
begin
  select pg_get_functiondef('public.get_or_build_daily_plan(date)'::regprocedure) into d;
  for i in 1 .. array_length(pairs, 1) loop
    n := (length(d) - length(replace(d, pairs[i][1], ''))) / length(pairs[i][1]);
    if n <> 1 then raise exception 'get_or_build_daily_plan: expected one match, found % for patch %', n, i; end if;
    d := replace(d, pairs[i][1], pairs[i][2]);
  end loop;
  execute d;
end $mig$;
