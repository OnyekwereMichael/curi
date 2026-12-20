-- Follow-up to QA Bug 11 (duel_leave_ends_game): leaving via Leave / back / closing the tab is
-- caught by leave_duel_room, but dropping off the network fires no browser event at all.
-- Every client already calls get_duel_state every ~4s, so that call doubles as a heartbeat.
-- If the opponent of a 'playing' room hasn't been seen for 25s, the room is ended the same
-- way a leave ends it (status -> 'finished', frontend shows "left the duel / win by forfeit").
--
-- The heartbeat lives in its own table, NOT game_players: game_players is in the realtime
-- publication, so heartbeating there would wake every client, which would refresh, which
-- would heartbeat again.
create table if not exists public.game_presence (
  room_id uuid not null references public.game_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  last_seen_at timestamptz not null default now(),
  primary key (room_id, user_id)
);
alter table public.game_presence enable row level security; -- no policies: only the definer functions touch it

create or replace function public.get_duel_state(p_room uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.game_rooms; v_grace constant interval := interval '25 seconds';
begin
  if not public.is_room_member(p_room) then raise exception 'Not in this game'; end if;

  insert into public.game_presence (room_id, user_id, last_seen_at) values (p_room, auth.uid(), now())
  on conflict (room_id, user_id) do update set last_seen_at = excluded.last_seen_at;

  select * into r from public.game_rooms where id = p_room;

  -- A player with no heartbeat yet is judged from the round start, so a slow-loading
  -- opponent gets the same grace instead of an instant forfeit.
  if r.status = 'playing' and exists (
       select 1 from public.game_players p
       left join public.game_presence s on s.room_id = p.room_id and s.user_id = p.user_id
       where p.room_id = p_room and p.user_id <> auth.uid()
         and coalesce(s.last_seen_at, r.round_started_at) < now() - v_grace) then
    update public.game_rooms set status = 'finished' where id = p_room and status = 'playing';
    select * into r from public.game_rooms where id = p_room;
  end if;

  return jsonb_build_object(
    'server_now', now(),
    'room', jsonb_build_object('id', r.id, 'code', r.code, 'status', r.status, 'host_id', r.host_id,
       'current_round', r.current_round, 'round_started_at', r.round_started_at,
       'total_rounds', (r.settings->>'rounds')::int, 'round_seconds', (r.settings->>'round_seconds')::int,
       'rematch_room_id', r.rematch_room_id),
    'players', (select coalesce(jsonb_agg(jsonb_build_object('user_id', user_id, 'name', name, 'score', score) order by joined_at), '[]'::jsonb)
                from public.game_players where room_id = p_room),
    'rounds', (select coalesce(jsonb_agg(jsonb_build_object('round', round, 'question', prompt->>'question', 'options', prompt->'options') order by round), '[]'::jsonb)
               from public.game_rounds where room_id = p_room and round <= greatest(r.current_round, 1)),
    'answers', (select coalesce(jsonb_agg(jsonb_build_object('round', round, 'user_id', user_id, 'correct', correct)), '[]'::jsonb)
                from public.game_answers where room_id = p_room)
  );
end $$;
