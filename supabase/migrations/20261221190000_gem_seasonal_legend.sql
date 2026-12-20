-- Gem rewards, step 19: Seasonal Legend frame (G10). A limited-edition animated frame sold for one school term only,
-- then retired for good. Owners keep and can wear it forever; nobody can buy it after the term ends.
-- Applied to production with apply_migration as "gem_seasonal_legend"; this file is the same SQL.
-- To change a season's dates: update public.cosmetic_items set sells_from = ..., sells_until = ... where key = 'frame-legend-t1-2027';

alter table public.cosmetic_items add column if not exists season_label text;
alter table public.cosmetic_items add column if not exists sells_from timestamptz;
alter table public.cosmetic_items add column if not exists sells_until timestamptz;

insert into public.cosmetic_items (key, kind, name, blurb, price, sort, status, season_label, sells_from, sells_until)
values ('frame-legend-t1-2027', 'frame', 'Legend: Term 1 2027',
        'Animated gold and ember. Sold only in Term 1 2027, then gone for good. Whoever wears it was here.',
        25, 40, 'live', 'Term 1 2027', '2027-01-31T23:00:00Z', '2027-04-03T23:00:00Z')
on conflict (key) do nothing;

create or replace function public.get_cosmetics() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); eq public.user_equipped%rowtype;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  select * into eq from public.user_equipped where user_id = uid;
  return jsonb_build_object('wallet', public.get_wallet(), 'items', coalesce((
    select jsonb_agg(jsonb_build_object(
      'key', c.key, 'kind', c.kind, 'name', c.name, 'blurb', c.blurb, 'price', c.price,
      'status', case when c.sells_from is not null and now() < c.sells_from then 'soon' else c.status end,
      'owned', o.owned,
      'equipped', c.key in (eq.frame_key, eq.title_key),
      'season', case when c.season_label is null then null else jsonb_build_object(
        'label', c.season_label, 'from', c.sells_from, 'until', c.sells_until,
        'state', case when c.sells_from is not null and now() < c.sells_from then 'upcoming'
                      when c.sells_until is not null and now() >= c.sells_until then 'retired' else 'open' end,
        'owners', (select count(*) from public.user_cosmetics x where x.item_key = c.key)) end
    ) order by c.sort)
    from public.cosmetic_items c
    cross join lateral (select exists (select 1 from public.user_cosmetics uc where uc.user_id = uid and uc.item_key = c.key) owned) o
    -- A retired season frame is only shown to the people who own it.
    where not (c.sells_until is not null and now() >= c.sells_until and not o.owned)), '[]'::jsonb));
end $$;

do $mig$
declare d text; d0 text;
begin
  d := pg_get_functiondef('public.buy_cosmetic(text)'::regprocedure); d0 := d;
  d := replace(d, 'raise exception ''That item is not on sale''; end if;',
    'raise exception ''That item is not on sale''; end if;' || E'\n' ||
    '  if it.sells_from is not null and now() < it.sells_from then raise exception ''That item is not on sale yet''; end if;' || E'\n' ||
    '  if it.sells_until is not null and now() >= it.sells_until then raise exception ''That season has ended and this frame is retired''; end if;');
  if d = d0 then raise exception 'buy_cosmetic: replacement did not apply'; end if;
  execute d;
end $mig$;

do $mig$
declare d text; d0 text;
begin
  d := pg_get_functiondef('public.admin_store_update(text,integer,text)'::regprocedure); d0 := d;
  d := replace(d, '''champion-room'')', '''champion-room'', ''seasonal-legend-frame'')');
  if d = d0 then raise exception 'admin_store_update: replacement did not apply'; end if;
  execute d;
end $mig$;
update public.store_items set status = 'live' where key = 'seasonal-legend-frame';
