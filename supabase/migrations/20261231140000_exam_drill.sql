-- Curi Plus: Exam Drill. One result per learner per day, for the weekly score and the free
-- weekly drill. No XP or rewards hang on it, so the learner's browser writes it.

create table if not exists public.drill_results (
  user_id    uuid        not null default auth.uid() references auth.users(id) on delete cascade,
  day        date        not null,
  score      integer     not null check (score >= 0 and score <= total),
  total      integer     not null check (total between 1 and 10),
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);
alter table public.drill_results enable row level security;

revoke all on public.drill_results from anon, authenticated;
-- No update or delete: a day's first score stands.
grant select, insert on public.drill_results to authenticated;

drop policy if exists drill_results_own on public.drill_results;
create policy drill_results_own on public.drill_results for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Missed drill questions also go to Fix My Mistakes.
alter table public.mistakes drop constraint if exists mistakes_source_check;
alter table public.mistakes add constraint mistakes_source_check
  check (source in ('talk', 'real-talk', 'blunder', 'drill'));
