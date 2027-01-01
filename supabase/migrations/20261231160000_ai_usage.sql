-- Daily caps for AI features that cost money per call (Snap & Understand). Server-only.

create table if not exists public.ai_usage (
  user_id uuid    not null references auth.users(id) on delete cascade,
  kind    text    not null,
  day     date    not null,
  count   integer not null default 0,
  primary key (user_id, kind, day)
);
alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from anon, authenticated;

-- One statement, so two calls at once cannot both take the last place.
create or replace function public.claim_ai_usage(p_user_id uuid, p_kind text, p_day date, p_limit integer)
returns boolean
language plpgsql security definer set search_path = public as $$
declare v_count integer;
begin
  insert into public.ai_usage (user_id, kind, day, count) values (p_user_id, p_kind, p_day, 1)
  on conflict (user_id, kind, day) do update set count = ai_usage.count + 1 where ai_usage.count < p_limit
  returning count into v_count;
  return v_count is not null;
end;
$$;
revoke all on function public.claim_ai_usage(uuid, text, date, integer) from public, anon, authenticated;
grant execute on function public.claim_ai_usage(uuid, text, date, integer) to service_role;

create or replace function public.release_ai_usage(p_user_id uuid, p_kind text, p_day date)
returns void
language sql security definer set search_path = public as $$
  update public.ai_usage set count = greatest(count - 1, 0)
  where user_id = p_user_id and kind = p_kind and day = p_day;
$$;
revoke all on function public.release_ai_usage(uuid, text, date) from public, anon, authenticated;
grant execute on function public.release_ai_usage(uuid, text, date) to service_role;
