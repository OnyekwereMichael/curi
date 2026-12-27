-- Word Pot: saved progress, XP on first clear, and repeat-use helpers bought with gems.
-- Kept apart from store_items so the deployed store does not list items its screen cannot handle.

create table if not exists public.pot_answers (level int primary key, words text[] not null);
create table if not exists public.pot_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  level int not null references public.pot_answers(level),
  stars int not null check (stars between 1 and 3),
  cleared_at timestamptz not null default now(),
  primary key (user_id, level)
);
create table if not exists public.pot_items (
  key text primary key,
  name text not null,
  blurb text not null,
  price int not null check (price > 0),
  uses int check (uses > 0), -- null: a look, bought once and kept
  sort int not null default 0
);
create table if not exists public.pot_stock (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_key text not null references public.pot_items(key),
  qty int not null default 0 check (qty >= 0),
  primary key (user_id, item_key)
);

alter table public.pot_answers enable row level security;
alter table public.pot_progress enable row level security;
alter table public.pot_items enable row level security;
alter table public.pot_stock enable row level security;
revoke all on public.pot_answers, public.pot_progress, public.pot_items, public.pot_stock from anon, authenticated;

insert into public.pot_items (key, name, blurb, price, uses, sort) values
  ('cool_water', 'Cool Water', 'Adds 20 seconds to the pot.', 4, 3, 10),
  ('big_fan', 'Big Fan', 'Blows away smoke, oil and decoy letters for the level.', 4, 3, 20),
  ('lantern', 'Lantern', 'Keeps the pot lit when the light goes.', 3, 3, 30),
  ('low_fire', 'Low Fire', 'Slows the fire to half for 15 seconds.', 4, 3, 40),
  ('second_fire', 'Second Fire', 'Relights a burnt pot with 30 seconds. Plates stay.', 4, 2, 50),
  ('clay_pot', 'Clay Pot', 'Cook in a red clay pot.', 6, null, 60),
  ('golden_ladle', 'Golden Ladle', 'A thick gold trail as you spell.', 6, null, 70),
  ('party_kitchen', 'Party Kitchen', 'Owambe bunting and party drums.', 8, null, 80)
on conflict (key) do nothing;

insert into public.xp_settings (key, value, description) values
  ('cap_wordpot', '25', 'Most XP a player can earn per Lagos day from clearing Word Pot levels')
on conflict (key) do nothing;
insert into public.xp_rules (rule, per, amount, ledger_source, cap_group, enabled, description, needs_timing, amount_from_ctx, counts_toward_ceiling) values
  ('wordpot_clear', 'once', 5, 'wordpot', 'wordpot', true, 'Word Pot: first clear of a level without a gem helper', false, false, true)
on conflict (rule) do nothing;

create or replace function public.get_word_pot() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Not signed in'; end if;
  return jsonb_build_object(
    'stars', coalesce((select jsonb_object_agg(level, stars) from public.pot_progress where user_id = uid), '{}'::jsonb),
    'wallet', public.get_wallet(),
    'items', (
      select jsonb_agg(jsonb_build_object('key', i.key, 'name', i.name, 'blurb', i.blurb, 'price', i.price, 'uses', i.uses,
        'qty', coalesce(s.qty, 0)) order by i.sort)
      from public.pot_items i left join public.pot_stock s on s.item_key = i.key and s.user_id = uid
    ));
end $$;

create or replace function public.buy_pot_item(p_key text) returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); it public.pot_items%rowtype;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  select * into it from public.pot_items where key = p_key;
  if not found then raise exception 'That item does not exist'; end if;
  perform pg_advisory_xact_lock(hashtext('gems:' || uid::text));
  if it.uses is null and exists (select 1 from public.pot_stock where user_id = uid and item_key = it.key and qty > 0) then
    raise exception 'You already own this';
  end if;
  perform public._gem_debit(uid, it.price, 'spend', 'pot:' || it.key || ':' || gen_random_uuid(), 'Word Pot: ' || it.name);
  insert into public.pot_stock as s (user_id, item_key, qty) values (uid, it.key, coalesce(it.uses, 1))
  on conflict (user_id, item_key) do update set qty = s.qty + excluded.qty;
  return public.get_word_pot();
end $$;

create or replace function public.use_pot_item(p_key text) returns int language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); v_left int;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  update public.pot_stock s set qty = qty - 1
    from public.pot_items i
    where s.user_id = uid and s.item_key = p_key and i.key = s.item_key and i.uses is not null and s.qty > 0
    returning s.qty into v_left;
  if v_left is null then raise exception 'You have none left'; end if;
  return v_left;
end $$;

-- A level counts only when the words match, and only after the level before it.
create or replace function public.finish_pot_level(p_level int, p_words text[], p_stars int, p_helped boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); v_answers text[]; v_xp jsonb := jsonb_build_object('awarded', 0);
begin
  if uid is null then raise exception 'Not signed in'; end if;
  select words into v_answers from public.pot_answers where level = p_level;
  if v_answers is null then raise exception 'No such level'; end if;
  if (select array_agg(w order by w) from unnest(p_words) w) is distinct from (select array_agg(w order by w) from unnest(v_answers) w) then
    raise exception 'Those are not the words';
  end if;
  if p_level > 1 and not exists (select 1 from public.pot_progress where user_id = uid and level = p_level - 1) then
    raise exception 'Clear the level before this one first';
  end if;
  insert into public.pot_progress as p (user_id, level, stars) values (uid, p_level, greatest(1, least(3, p_stars)))
  on conflict (user_id, level) do update set stars = greatest(p.stars, excluded.stars);
  if not coalesce(p_helped, false) then
    v_xp := public._award(uid, 'wordpot_clear', 'level:' || p_level);
  end if;
  return v_xp;
end $$;

revoke all on function public.get_word_pot() from public, anon;
revoke all on function public.buy_pot_item(text) from public, anon;
revoke all on function public.use_pot_item(text) from public, anon;
revoke all on function public.finish_pot_level(int, text[], int, boolean) from public, anon;
grant execute on function public.get_word_pot() to authenticated;
grant execute on function public.buy_pot_item(text) to authenticated;
grant execute on function public.use_pot_item(text) to authenticated;
grant execute on function public.finish_pot_level(int, text[], int, boolean) to authenticated;
