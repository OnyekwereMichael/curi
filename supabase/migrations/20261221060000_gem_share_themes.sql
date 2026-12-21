-- Gem rewards, step 7: share-card themes (G2). One 4-gem purchase unlocks Gold, Midnight and Harmattan for good.
-- Uses the existing store purchase flow; this only switches the item on and adds an ownership check for the app.
-- Applied to production with apply_migration as "gem_share_themes"; this file is the same SQL.
update public.store_items set kind = 'unlock', status = 'live' where key = 'share-card-themes';

create or replace function public.has_share_themes() returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and exists (select 1 from public.gem_purchases where user_id = auth.uid() and item_key = 'share-card-themes');
$$;
revoke all on function public.has_share_themes() from public, anon;
grant execute on function public.has_share_themes() to authenticated;
