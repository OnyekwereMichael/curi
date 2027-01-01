-- JAMB scores, the study plan and Reading Room progress, so they follow a learner to a new
-- phone. No XP or rewards hang on it, so the learner may write their own.

create table if not exists public.learner_progress (
  user_id    uuid        not null references auth.users(id) on delete cascade,
  kind       text        not null check (kind in ('jamb', 'plan', 'reading')),
  data       jsonb       not null check (pg_column_size(data) < 20000),
  updated_at timestamptz not null default now(),
  primary key (user_id, kind)
);

alter table public.learner_progress enable row level security;
revoke all on public.learner_progress from anon;
grant select, insert, update on public.learner_progress to authenticated;

drop policy if exists learner_progress_own on public.learner_progress;
create policy learner_progress_own on public.learner_progress for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
