-- Gem rewards, step 17: Curi Council seat (G8). 12 gems = a 4-week seat. Seat holders vote on small product choices
-- that an admin posts as polls. Votes are one per poll and cannot be changed. A holder sees the counts after voting;
-- once a poll closes, everyone signed in sees the result with the number of votes.
-- Applied to production with apply_migration as "gem_council"; this file is the same SQL.

create table if not exists public.council_seats (
  user_id uuid primary key references public.users(id) on delete cascade,
  ends_at timestamptz not null,
  buys int not null default 1,
  updated_at timestamptz not null default now()
);
create table if not exists public.council_polls (
  id uuid primary key default gen_random_uuid(),
  question text not null check (length(question) between 10 and 200),
  options text[] not null check (cardinality(options) between 2 and 5),
  status text not null default 'draft' check (status in ('draft', 'live')),
  opens_at timestamptz,
  closes_at timestamptz,
  created_by uuid,
  created_at timestamptz not null default now()
);
create table if not exists public.council_votes (
  poll_id uuid not null references public.council_polls(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  option_idx int not null,
  created_at timestamptz not null default now(),
  primary key (poll_id, user_id)
);
alter table public.council_seats enable row level security;
alter table public.council_polls enable row level security;
alter table public.council_votes enable row level security;
revoke all on public.council_seats, public.council_polls, public.council_votes from anon, authenticated;

-- Counts per option as a json array, e.g. [3,0,5].
create or replace function public._council_counts(p_poll uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(coalesce(c.n, 0) order by g.i), '[]'::jsonb)
  from public.council_polls p
  cross join lateral generate_series(0, cardinality(p.options) - 1) g(i)
  left join (select option_idx, count(*) n from public.council_votes where poll_id = p_poll group by option_idx) c on c.option_idx = g.i
  where p.id = p_poll;
$$;

create or replace function public.get_council() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); v_end timestamptz;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  select ends_at into v_end from public.council_seats where user_id = uid and ends_at > now();
  return jsonb_build_object(
    'price', (select price from public.store_items where key = 'council-seat'),
    'wallet', public.get_wallet(),
    'seat_ends_at', v_end,
    'holders', (select count(*) from public.council_seats where ends_at > now()),
    'polls', coalesce((
      select jsonb_agg(x.o order by x.sortkey desc) from (
        select p.closes_at sortkey, jsonb_build_object(
          'id', p.id, 'question', p.question, 'options', to_jsonb(p.options), 'closes_at', p.closes_at,
          'open', p.closes_at > now(),
          'my_vote', (select option_idx from public.council_votes v where v.poll_id = p.id and v.user_id = uid),
          'counts', case when p.closes_at <= now() or exists (select 1 from public.council_votes v where v.poll_id = p.id and v.user_id = uid) then public._council_counts(p.id) end
        ) o
        from public.council_polls p
        where p.status = 'live' and p.opens_at <= now() and (p.closes_at <= now() or v_end is not null)
        order by p.closes_at desc limit 12
      ) x), '[]'::jsonb));
end $$;

create or replace function public.buy_council_seat() returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); v_price int; v_status text; v_end timestamptz;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  select price, status into v_price, v_status from public.store_items where key = 'council-seat';
  if v_status is distinct from 'live' then raise exception 'That reward is not on sale yet'; end if;
  select ends_at into v_end from public.council_seats where user_id = uid and ends_at > now();
  if v_end is not null and v_end > now() + interval '14 days' then raise exception 'You already have plenty of days left'; end if;
  perform public._gem_debit(uid, v_price, 'spend', 'council:' || gen_random_uuid(), 'Curi Council seat (4 weeks)');
  insert into public.council_seats (user_id, ends_at) values (uid, now() + interval '28 days')
  on conflict (user_id) do update set ends_at = greatest(public.council_seats.ends_at, now()) + interval '28 days', buys = public.council_seats.buys + 1, updated_at = now();
  return public.get_council();
end $$;

create or replace function public.cast_council_vote(p_poll uuid, p_option int) returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); p public.council_polls%rowtype;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  if not exists (select 1 from public.council_seats where user_id = uid and ends_at > now()) then raise exception 'You need a Council seat to vote'; end if;
  select * into p from public.council_polls where id = p_poll and status = 'live' and opens_at <= now();
  if not found then raise exception 'That poll is not open'; end if;
  if p.closes_at <= now() then raise exception 'That poll has closed'; end if;
  if p_option is null or p_option < 0 or p_option >= cardinality(p.options) then raise exception 'Pick one of the options'; end if;
  begin
    insert into public.council_votes (poll_id, user_id, option_idx) values (p_poll, uid, p_option);
  exception when unique_violation then
    raise exception 'You have already voted';
  end;
  return public.get_council();
end $$;

-- Admin.
create or replace function public.admin_council_list() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  return jsonb_build_object(
    'holders', (select count(*) from public.council_seats where ends_at > now()),
    'polls', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'question', p.question, 'options', to_jsonb(p.options), 'status', p.status,
        'opens_at', p.opens_at, 'closes_at', p.closes_at, 'open', p.status = 'live' and p.opens_at <= now() and p.closes_at > now(),
        'counts', public._council_counts(p.id), 'votes', (select count(*) from public.council_votes v where v.poll_id = p.id)) order by p.created_at desc)
      from public.council_polls p), '[]'::jsonb));
end $$;

create or replace function public.admin_council_create_poll(p_question text, p_options jsonb, p_days int, p_live boolean) returns jsonb language plpgsql security definer set search_path = public as $$
declare opts text[]; v_id uuid;
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  if jsonb_typeof(p_options) <> 'array' then raise exception 'Give the options as a list'; end if;
  select array_agg(btrim(x)) into opts from jsonb_array_elements_text(p_options) x where length(btrim(x)) > 0;
  if opts is null or cardinality(opts) < 2 or cardinality(opts) > 5 then raise exception 'A poll needs 2 to 5 options'; end if;
  if exists (select 1 from unnest(opts) o where length(o) > 80) then raise exception 'Keep each option under 80 characters'; end if;
  if length(btrim(coalesce(p_question, ''))) < 10 or length(btrim(p_question)) > 200 then raise exception 'The question needs 10 to 200 characters'; end if;
  if p_days is null or p_days < 1 or p_days > 28 then raise exception 'A poll runs 1 to 28 days'; end if;
  insert into public.council_polls (question, options, status, opens_at, closes_at, created_by)
  values (btrim(p_question), opts, case when p_live then 'live' else 'draft' end, case when p_live then now() end, case when p_live then now() + make_interval(days => p_days) end, auth.uid())
  returning id into v_id;
  -- Drafts remember their length in closes_at relative to opens_at when set live; store days in a comment-free way:
  if not p_live then update public.council_polls set closes_at = now() + make_interval(days => p_days) where id = v_id; end if;
  perform public._admin_log('council_create', jsonb_build_object('poll_id', v_id), jsonb_build_object('live', p_live, 'days', p_days));
  return public.admin_council_list();
end $$;

-- Set a draft live (it opens now and runs for the length it was created with), or close a live poll now.
create or replace function public.admin_council_set(p_poll uuid, p_action text) returns jsonb language plpgsql security definer set search_path = public as $$
declare p public.council_polls%rowtype; v_len interval;
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  select * into p from public.council_polls where id = p_poll for update;
  if not found then raise exception 'No such poll'; end if;
  if p_action = 'live' then
    if p.status = 'live' then raise exception 'It is already live'; end if;
    v_len := greatest(p.closes_at - p.created_at, interval '1 day');
    update public.council_polls set status = 'live', opens_at = now(), closes_at = now() + v_len where id = p_poll;
  elsif p_action = 'close' then
    if p.status <> 'live' or p.closes_at <= now() then raise exception 'It is not open'; end if;
    update public.council_polls set closes_at = now() where id = p_poll;
  elsif p_action = 'delete' then
    if exists (select 1 from public.council_votes where poll_id = p_poll) then raise exception 'It already has votes, so it cannot be deleted'; end if;
    delete from public.council_polls where id = p_poll;
  else
    raise exception 'Bad action';
  end if;
  perform public._admin_log('council_' || p_action, jsonb_build_object('poll_id', p_poll), '{}'::jsonb);
  return public.admin_council_list();
end $$;

do $mig$
declare d text; d0 text;
begin
  d := pg_get_functiondef('public.admin_store_update(text,integer,text)'::regprocedure); d0 := d;
  d := replace(d, '''question-master'')', '''question-master'', ''council-seat'')');
  if d = d0 then raise exception 'admin_store_update: replacement did not apply'; end if;
  execute d;
end $mig$;
update public.store_items set status = 'live' where key = 'council-seat';

do $grants$
declare f text;
begin
  foreach f in array array[
    'get_council()', 'buy_council_seat()', 'cast_council_vote(uuid,integer)',
    'admin_council_list()', 'admin_council_create_poll(text,jsonb,integer,boolean)', 'admin_council_set(uuid,text)'
  ] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
  revoke all on function public._council_counts(uuid) from public, anon, authenticated;
end $grants$;
