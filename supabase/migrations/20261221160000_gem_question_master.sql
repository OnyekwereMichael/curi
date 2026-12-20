-- Gem rewards, step 16: Question Master (G7). 8 gems buys one Fact or Fiction question, once a week.
-- The question is reviewed by an admin. Approved: it joins the shared question pool and shows "Question by <name>"
-- in every game it appears in. Rejected: the 8 gems are refunded and the player sees the reason.
-- Applied to production with apply_migration as "gem_question_master"; this file is the same SQL.

alter table public.fof_statements add column if not exists author_name text;

create table if not exists public.fof_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  display_name text not null,
  category text not null check (category in ('sci', 'his', 'ani', 'geo', 'pop', 'afr', 'spt', 'fod', 'mus', 'tec')),
  statement text not null,
  answer boolean not null,
  why text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reject_reason text,
  ledger_id uuid references public.gem_ledger(id),
  refunded boolean not null default false,
  statement_id int,
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid
);
create index if not exists fof_submissions_user_idx on public.fof_submissions (user_id, submitted_at desc);
alter table public.fof_submissions enable row level security;
revoke all on public.fof_submissions from anon, authenticated;

create or replace function public._norm_q(p text) returns text language sql immutable as $$
  select regexp_replace(lower(coalesce(p, '')), '[^a-z0-9]', '', 'g');
$$;

create or replace function public.get_question_master() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); v_wk timestamptz := (public._lagos_monday()::timestamp at time zone 'Africa/Lagos');
begin
  if uid is null then raise exception 'Not signed in'; end if;
  return jsonb_build_object(
    'price', (select price from public.store_items where key = 'question-master'),
    'wallet', public.get_wallet(),
    'used_this_week', exists (select 1 from public.fof_submissions where user_id = uid and status in ('pending', 'approved') and submitted_at >= v_wk),
    'mine', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'statement', s.statement, 'answer', s.answer, 'category', s.category, 'status', s.status,
                'reject_reason', s.reject_reason, 'refunded', s.refunded, 'submitted_at', s.submitted_at) order by s.submitted_at desc)
              from (select * from public.fof_submissions where user_id = uid order by submitted_at desc limit 10) s), '[]'::jsonb));
end $$;

create or replace function public.submit_question(p_statement text, p_answer boolean, p_why text, p_category text) returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); v_price int; v_status text; v_ledger uuid; v_name text; v_full text; v_st text := btrim(coalesce(p_statement, '')); v_why text := btrim(coalesce(p_why, ''));
        v_wk timestamptz := (public._lagos_monday()::timestamp at time zone 'Africa/Lagos');
begin
  if uid is null then raise exception 'Not signed in'; end if;
  select price, status into v_price, v_status from public.store_items where key = 'question-master';
  if v_status is distinct from 'live' then raise exception 'That reward is not on sale yet'; end if;
  if length(v_st) < 20 or length(v_st) > 220 then raise exception 'The statement needs 20 to 220 characters'; end if;
  if length(v_why) < 20 or length(v_why) > 320 then raise exception 'The explanation needs 20 to 320 characters'; end if;
  if p_answer is null then raise exception 'Say whether the statement is true or false'; end if;
  if p_category is null or p_category not in ('sci', 'his', 'ani', 'geo', 'pop', 'afr', 'spt', 'fod', 'mus', 'tec') then raise exception 'Pick a category'; end if;
  if exists (select 1 from public.fof_submissions where user_id = uid and status in ('pending', 'approved') and submitted_at >= v_wk) then
    raise exception 'You have already used this week''s question';
  end if;
  if exists (select 1 from public.fof_statements where public._norm_q(statement) = public._norm_q(v_st))
     or exists (select 1 from public.fof_submissions where status in ('pending', 'approved') and public._norm_q(statement) = public._norm_q(v_st)) then
    raise exception 'That question already exists';
  end if;

  select btrim(coalesce(full_name, '')) into v_full from public.users where id = uid;
  v_name := case
    when nullif(split_part(v_full, ' ', 2), '') is not null then split_part(v_full, ' ', 1) || ' ' || upper(left(split_part(v_full, ' ', 2), 1)) || '.'
    else coalesce(nullif(split_part(v_full, ' ', 1), ''), 'a Curi learner') end;

  v_ledger := public._gem_debit(uid, v_price, 'spend', 'qmaster:' || gen_random_uuid(), 'Question Master');
  insert into public.fof_submissions (user_id, display_name, category, statement, answer, why, ledger_id) values (uid, v_name, p_category, v_st, p_answer, v_why, v_ledger);
  return public.get_question_master();
end $$;

-- Admin review.
create or replace function public.admin_question_list() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'by', s.display_name, 'email', u.email, 'category', s.category, 'statement', s.statement,
            'answer', s.answer, 'why', s.why, 'status', s.status, 'reject_reason', s.reject_reason, 'submitted_at', s.submitted_at)
            order by (s.status = 'pending') desc, s.submitted_at desc)
          from (select * from public.fof_submissions order by submitted_at desc limit 100) s left join public.users u on u.id = s.user_id), '[]'::jsonb);
end $$;

create or replace function public.admin_question_review(p_id uuid, p_decision text, p_reason text default null, p_statement text default null, p_answer boolean default null, p_why text default null, p_category text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare s public.fof_submissions%rowtype; v_st text; v_why text; v_cat text; v_ans boolean; nid int; v_amt int;
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  select * into s from public.fof_submissions where id = p_id for update;
  if not found then raise exception 'No such question'; end if;
  if s.status <> 'pending' then raise exception 'That question was already reviewed'; end if;
  if p_decision = 'approved' then
    v_st := btrim(coalesce(nullif(p_statement, ''), s.statement)); v_why := btrim(coalesce(nullif(p_why, ''), s.why));
    v_cat := coalesce(p_category, s.category); v_ans := coalesce(p_answer, s.answer);
    if length(v_st) < 20 or length(v_st) > 220 or length(v_why) < 20 or length(v_why) > 320 then raise exception 'Check the text lengths'; end if;
    if v_cat not in ('sci', 'his', 'ani', 'geo', 'pop', 'afr', 'spt', 'fod', 'mus', 'tec') then raise exception 'Bad category'; end if;
    perform pg_advisory_xact_lock(hashtext('fof_statements_id'));
    select coalesce(max(id), 0) + 1 into nid from public.fof_statements;
    insert into public.fof_statements (id, category, statement, answer, why, author_name) values (nid, v_cat, v_st, v_ans, v_why, s.display_name);
    update public.fof_submissions set status = 'approved', statement_id = nid, statement = v_st, why = v_why, category = v_cat, answer = v_ans, reviewed_at = now(), reviewed_by = auth.uid() where id = p_id;
    perform public._admin_log('question_approve', jsonb_build_object('submission_id', p_id, 'user_id', s.user_id), jsonb_build_object('statement_id', nid));
  elsif p_decision = 'rejected' then
    if length(btrim(coalesce(p_reason, ''))) < 5 then raise exception 'Write a short reason. The player will see it.'; end if;
    select -amount into v_amt from public.gem_ledger where id = s.ledger_id;
    if v_amt > 0 then
      perform public._gem_credit(s.user_id, v_amt, 'adjust', null, 'admin:' || gen_random_uuid(), 'Refund: Question Master', auth.uid());
    end if;
    update public.fof_submissions set status = 'rejected', reject_reason = btrim(p_reason), refunded = coalesce(v_amt, 0) > 0, reviewed_at = now(), reviewed_by = auth.uid() where id = p_id;
    perform public._admin_log('question_reject', jsonb_build_object('submission_id', p_id, 'user_id', s.user_id), jsonb_build_object('reason', btrim(p_reason), 'refunded_gems', v_amt));
  else
    raise exception 'Bad decision';
  end if;
  return public.admin_question_list();
end $$;

-- Show "Question by <name>" in the game.
do $mig$
declare d text; d0 text;
begin
  d := pg_get_functiondef('public.fof_get_state(uuid)'::regprocedure); d0 := d;
  d := replace(d, '''text'', st.statement);', '''text'', st.statement, ''by'', st.author_name);');
  if d = d0 then raise exception 'fof_get_state: replacement did not apply'; end if;
  execute d;

  d := pg_get_functiondef('public.admin_store_update(text,integer,text)'::regprocedure); d0 := d;
  d := replace(d, '''deep-dive-pass'')', '''deep-dive-pass'', ''question-master'')');
  if d = d0 then raise exception 'admin_store_update: replacement did not apply'; end if;
  execute d;
end $mig$;
update public.store_items set status = 'live' where key = 'question-master';

do $grants$
declare f text;
begin
  foreach f in array array[
    'get_question_master()', 'submit_question(text,boolean,text,text)', 'admin_question_list()',
    'admin_question_review(uuid,text,text,text,boolean,text,text)'
  ] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $grants$;
