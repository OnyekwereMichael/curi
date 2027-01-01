-- Curi Plus: Fix My Mistakes. A learner's own mistakes, gathered from Talk with Curi (written by
-- the server) and the two quick games (written by their browser). No XP or rewards hang on these.

create table if not exists public.mistakes (
  id         bigint generated always as identity primary key,
  user_id    uuid        not null default auth.uid() references auth.users(id) on delete cascade,
  source     text        not null check (source in ('talk', 'real-talk', 'blunder')),
  wrong      text        not null check (char_length(wrong) between 1 and 400),
  better     text        not null check (char_length(better) between 1 and 400),
  why        text        not null default '' check (char_length(why) <= 400),
  -- Correct answers in a row, on different days. Three and it is fixed.
  streak     integer     not null default 0 check (streak between 0 and 3),
  due_on     date        not null default ((now() at time zone 'Africa/Lagos')::date),
  fixed_at   timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, wrong)
);
alter table public.mistakes enable row level security;

revoke all on public.mistakes from anon, authenticated;
grant select, insert, update, delete on public.mistakes to authenticated;

drop policy if exists mistakes_own on public.mistakes;
create policy mistakes_own on public.mistakes for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Start people off with the corrections from conversations they have already had.
insert into public.mistakes (user_id, source, wrong, better, why)
select c.user_id, 'talk', left(m->>'said', 400), left(m->>'better', 400), left(coalesce(m->>'why', ''), 400)
from public.talk_conversations c, jsonb_array_elements(coalesce(c.review->'mistakes', '[]'::jsonb)) m
where coalesce(m->>'said', '') <> '' and coalesce(m->>'better', '') <> '' and m->>'said' <> m->>'better'
on conflict (user_id, wrong) do nothing;
