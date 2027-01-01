-- Streak Shields can be bought with gems: 3 each, up to 5 held. Earning one every 7 days is
-- unchanged. The charge and the shield happen together or not at all.

create or replace function public.buy_streak_shield() returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); v_held int;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  -- Locked, so two taps cannot both pass the limit.
  select coalesce(shield_count, 0) into v_held from public.users where id = uid for update;
  if not found then raise exception 'No account'; end if;
  if v_held >= 5 then raise exception 'You already hold the most shields'; end if;
  perform public._gem_debit(uid, 3, 'spend', 'shield', 'Bought a Streak Shield');
  update public.users set shield_count = v_held + 1 where id = uid;
  return jsonb_build_object('ok', true, 'shields', v_held + 1, 'wallet', public.get_wallet());
end $$;

revoke all on function public.buy_streak_shield() from public, anon;
grant execute on function public.buy_streak_shield() to authenticated;
