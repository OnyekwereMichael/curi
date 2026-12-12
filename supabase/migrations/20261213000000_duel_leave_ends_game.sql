-- QA Bug 11: leave_duel_room only acted while the room was still in the 'lobby' state, so
-- leaving mid-game (via the Leave button, the browser back button, or closing the tab) was a
-- silent no-op — the room kept going and the remaining player never found out.
-- Leaving a 'playing' room now ends it; the remaining player's score stands and the frontend
-- tells current_round < total_rounds apart from a normal finish to show "left the duel" copy,
-- with no new columns needed for that.
create or replace function public.leave_duel_room(p_room uuid)
returns void language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); r public.game_rooms;
begin
  select * into r from public.game_rooms where id = p_room for update;
  if not found or not public.is_room_member(p_room) then return; end if;

  if r.status = 'lobby' then
    if r.host_id = uid then
      update public.game_rooms set status = 'cancelled' where id = p_room;
    else
      delete from public.game_players where room_id = p_room and user_id = uid;
    end if;
  elsif r.status = 'playing' then
    update public.game_rooms set status = 'finished' where id = p_room;
  end if;
end $$;
