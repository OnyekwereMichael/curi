-- Gem rewards, step 5: Gem Store catalogue, purchases and the buy function.
-- Applied to production with apply_migration as "gem_store_core"; this file is the same SQL.

create table if not exists public.store_items (
  key text primary key,
  code text not null,
  tier int not null check (tier between 1 and 3),
  kind text not null check (kind in ('unlock', 'flow')),
  name text not null,
  blurb text not null,
  price int not null check (price > 0),
  icon text not null default 'gem',
  sort int not null default 0,
  status text not null default 'soon' check (status in ('live', 'soon')),
  only_users uuid[]
);

create table if not exists public.gem_purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_key text not null references public.store_items(key),
  price int not null,
  ledger_id uuid,
  created_at timestamptz not null default now()
);
create unique index if not exists gem_purchases_one_unlock on public.gem_purchases (user_id, item_key);
create index if not exists gem_purchases_user_idx on public.gem_purchases (user_id, created_at desc);

alter table public.store_items enable row level security;
alter table public.gem_purchases enable row level security;
drop policy if exists gem_purchases_own_read on public.gem_purchases;
create policy gem_purchases_own_read on public.gem_purchases for select to authenticated using (user_id = auth.uid());
revoke all on public.store_items from anon, authenticated;
revoke insert, update, delete, truncate on public.gem_purchases from anon, authenticated;
revoke all on public.gem_purchases from anon;

insert into public.store_items (key, code, tier, kind, name, blurb, price, icon, sort) values
 ('profile-frames-titles', 'G1', 1, 'flow', 'Profile frames and titles', 'A frame around your picture and a title under your name. Sold nowhere else.', 4, 'frame', 10),
 ('share-card-themes', 'G2', 1, 'flow', 'Share-card themes', 'Gold, midnight, harmattan: make your shared results look different.', 4, 'palette', 20),
 ('vault-card', 'G3', 1, 'flow', 'Vault cards', 'Rare, impressive words and facts that appear in no other list. New set every week.', 3, 'vault', 30),
 ('deep-dive-pass', 'G4', 1, 'flow', 'Deep Dive pass (7 days)', 'Origins, common mistakes, memory tricks and Nigerian examples on the most-learned words.', 5, 'book', 40),
 ('theme-setter', 'G5', 2, 'flow', 'Theme Setter', 'Choose next week''s Daily Challenge or Fact or Fiction theme. Your name is shown to everyone.', 10, 'wand', 50),
 ('word-of-the-day', 'G6', 2, 'flow', 'Word of the Day by you', 'Pick the word of the day from an approved list. Everyone sees "chosen by you".', 10, 'sun', 60),
 ('question-master', 'G7', 2, 'flow', 'Question Master', 'Write one Fact or Fiction question. If it passes review, it goes live with your name.', 8, 'pen', 70),
 ('council-seat', 'G8', 2, 'flow', 'Curi Council seat (4 weeks)', 'Vote on small product choices: story topics, word sets, new game modes.', 12, 'vote', 80),
 ('champion-room', 'G9', 3, 'flow', 'Champion Room', 'Host a public showcase game of Fact or Fiction with a champion banner and a "Live now" spot.', 20, 'mic', 90),
 ('seasonal-legend-frame', 'G10', 3, 'flow', 'Seasonal Legend frame', 'A limited animated frame, released for one term only and then retired for good.', 25, 'crown', 100)
on conflict (key) do nothing;

create or replace function public.get_store() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Not signed in'; end if;
  return jsonb_build_object(
    'wallet', public.get_wallet(),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'key', i.key, 'code', i.code, 'tier', i.tier, 'kind', i.kind, 'name', i.name, 'blurb', i.blurb,
        'price', i.price, 'icon', i.icon, 'status', i.status,
        'owned', exists (select 1 from public.gem_purchases p where p.user_id = uid and p.item_key = i.key)
      ) order by i.sort)
      from public.store_items i where i.only_users is null or uid = any (i.only_users)
    ), '[]'::jsonb));
end $$;

create or replace function public.buy_store_item(p_key text) returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); it public.store_items%rowtype; v_ledger uuid;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  select * into it from public.store_items where key = p_key and (only_users is null or uid = any (only_users));
  if not found then raise exception 'That reward does not exist'; end if;
  if it.status <> 'live' or it.kind <> 'unlock' then raise exception 'That reward is not on sale yet'; end if;
  if exists (select 1 from public.gem_purchases where user_id = uid and item_key = it.key) then raise exception 'You already own this'; end if;
  v_ledger := public._gem_debit(uid, it.price, 'spend', 'item:' || it.key, 'Bought ' || it.name);
  insert into public.gem_purchases (user_id, item_key, price, ledger_id) values (uid, it.key, it.price, v_ledger);
  return jsonb_build_object('ok', true, 'wallet', public.get_wallet());
end $$;

revoke all on function public.get_store() from public, anon;
revoke all on function public.buy_store_item(text) from public, anon;
grant execute on function public.get_store() to authenticated;
grant execute on function public.buy_store_item(text) to authenticated;
