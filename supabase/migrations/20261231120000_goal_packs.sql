-- Curi Plus: Goal Packs. A learner saves their own days and Ready Lines; challenge scores are
-- written only by the server (talk-with-curi), so a shared badge cannot be typed in by hand.

create table if not exists public.goal_progress (
  user_id      uuid        not null default auth.uid() references auth.users(id) on delete cascade,
  pack         text        not null check (pack in ('interview', 'university', 'office', 'speaking')),
  days_done    integer     not null default 0 check (days_done between 0 and 30),
  last_done_on date,
  saved_lines  jsonb       not null default '{}'::jsonb check (pg_column_size(saved_lines) < 8000),
  first_score  integer     check (first_score between 0 and 100),
  final_score  integer     check (final_score between 0 and 100),
  updated_at   timestamptz not null default now(),
  primary key (user_id, pack)
);
alter table public.goal_progress enable row level security;

revoke all on public.goal_progress from anon, authenticated;
grant select on public.goal_progress to authenticated;
grant insert (user_id, pack, days_done, last_done_on, saved_lines) on public.goal_progress to authenticated;
grant update (user_id, pack, days_done, last_done_on, saved_lines) on public.goal_progress to authenticated;

drop policy if exists goal_progress_own on public.goal_progress;
create policy goal_progress_own on public.goal_progress for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
