-- Curi Plus: Talk with Curi (role-play conversation practice).
-- The server owns every conversation: the browser never supplies history or counts, so the
-- limits (which cost real money) cannot be bypassed. Service role only; no client access.

create table if not exists public.talk_conversations (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid        not null references auth.users(id) on delete cascade,
  scenario      text        not null,
  target_words  jsonb       not null default '[]'::jsonb,
  messages      jsonb       not null default '[]'::jsonb,
  turns         integer     not null default 0,
  -- Set on the first reply. A conversation counts against the limit from this moment.
  first_turn_at timestamptz,
  -- Held while a model call is in flight, so two requests cannot run at once.
  busy_until    timestamptz,
  review        jsonb,
  created_at    timestamptz not null default now()
);
create index if not exists talk_conversations_user_idx on public.talk_conversations (user_id, first_turn_at desc);
alter table public.talk_conversations enable row level security;
revoke all on public.talk_conversations from anon, authenticated;

-- Atomically claim one reply in a conversation, enforcing the per-period conversation limit.
create or replace function public.claim_talk_turn(
  p_conversation uuid, p_user_id uuid, p_limit integer, p_since timestamptz, p_max_turns integer
) returns text
language plpgsql security definer set search_path = public as $$
declare
  r public.talk_conversations;
  v_used integer;
begin
  -- One claim at a time per person, so two new conversations cannot both take the last slot.
  perform pg_advisory_xact_lock(hashtext('talk:' || p_user_id::text));

  select * into r from public.talk_conversations where id = p_conversation and user_id = p_user_id;
  if not found then return 'missing'; end if;
  if r.review is not null then return 'finished'; end if;
  if r.busy_until is not null and r.busy_until > now() then return 'busy'; end if;
  if r.turns >= p_max_turns then return 'full'; end if;

  if r.first_turn_at is null then
    select count(*) into v_used from public.talk_conversations
      where user_id = p_user_id and first_turn_at >= p_since;
    if v_used >= p_limit then return 'capped'; end if;
  end if;

  update public.talk_conversations set
    turns = turns + 1,
    first_turn_at = coalesce(first_turn_at, now()),
    busy_until = now() + interval '90 seconds'
  where id = p_conversation;
  return 'ok';
end;
$$;
revoke all on function public.claim_talk_turn(uuid, uuid, integer, timestamptz, integer) from public, anon, authenticated;
grant execute on function public.claim_talk_turn(uuid, uuid, integer, timestamptz, integer) to service_role;

-- Give the reply back when the model call failed.
create or replace function public.release_talk_turn(p_conversation uuid)
returns void
language sql security definer set search_path = public as $$
  update public.talk_conversations set
    turns = greatest(turns - 1, 0),
    first_turn_at = case when turns <= 1 then null else first_turn_at end,
    busy_until = null
  where id = p_conversation;
$$;
revoke all on function public.release_talk_turn(uuid) from public, anon, authenticated;
grant execute on function public.release_talk_turn(uuid) to service_role;
