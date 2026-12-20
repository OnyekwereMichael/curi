-- Gem rewards, step 14: Deep Dive pass (G4). 5 gems unlocks Deep Dive on every covered word for 7 days.
-- A Deep Dive is written in advance (no live AI): origin, the common mistake, a memory trick and two examples set in Nigerian life.
-- Entries are inserted as DRAFTS (approved = false). Nothing shows to players until an admin approves it at /admin/gems.
-- Applied to production with apply_migration as "gem_deep_dive"; this file is the same SQL.

create table if not exists public.word_deep_dives (
  word_id uuid primary key references public.words(id) on delete cascade,
  origin text not null,
  mistake text not null,
  trick text not null,
  examples text[] not null check (cardinality(examples) = 2),
  approved boolean not null default false,
  approved_at timestamptz,
  approved_by uuid,
  created_at timestamptz not null default now()
);
alter table public.word_deep_dives enable row level security;
revoke all on public.word_deep_dives from anon, authenticated;

create table if not exists public.deep_dive_pass (
  user_id uuid primary key references public.users(id) on delete cascade,
  ends_at timestamptz not null,
  buys int not null default 1,
  updated_at timestamptz not null default now()
);
alter table public.deep_dive_pass enable row level security;
revoke all on public.deep_dive_pass from anon, authenticated;

-- ---------- player side ----------
create or replace function public.get_deep_dive_pass() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); v_end timestamptz;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  select ends_at into v_end from public.deep_dive_pass where user_id = uid and ends_at > now();
  return jsonb_build_object(
    'price', (select price from public.store_items where key = 'deep-dive-pass'),
    'wallet', public.get_wallet(),
    'ends_at', v_end,
    'words', coalesce((select jsonb_agg(w.word order by lower(w.word)) from public.word_deep_dives d join public.words w on w.id = d.word_id where d.approved), '[]'::jsonb));
end $$;

create or replace function public.buy_deep_dive() returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); v_price int; v_status text; v_end timestamptz;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  select price, status into v_price, v_status from public.store_items where key = 'deep-dive-pass';
  if v_status is distinct from 'live' then raise exception 'That reward is not on sale yet'; end if;
  select ends_at into v_end from public.deep_dive_pass where user_id = uid and ends_at > now();
  if v_end is not null and v_end > now() + interval '7 days' then raise exception 'You already have plenty of days left'; end if;
  perform public._gem_debit(uid, v_price, 'spend', 'deepdive:' || gen_random_uuid(), 'Deep Dive pass (7 days)');
  insert into public.deep_dive_pass (user_id, ends_at) values (uid, now() + interval '7 days')
  on conflict (user_id) do update set ends_at = greatest(public.deep_dive_pass.ends_at, now()) + interval '7 days', buys = public.deep_dive_pass.buys + 1, updated_at = now();
  return public.get_deep_dive_pass();
end $$;

-- null: no Deep Dive for this word. {locked:true}: it has one, but you have no pass. Otherwise the content.
create or replace function public.get_deep_dive(p_word uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); d public.word_deep_dives%rowtype; v_active boolean;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  select * into d from public.word_deep_dives where word_id = p_word and approved;
  if not found then return null; end if;
  select exists (select 1 from public.deep_dive_pass where user_id = uid and ends_at > now()) into v_active;
  if not v_active then
    return jsonb_build_object('locked', true, 'price', (select price from public.store_items where key = 'deep-dive-pass'));
  end if;
  return jsonb_build_object('locked', false, 'origin', d.origin, 'mistake', d.mistake, 'trick', d.trick, 'examples', to_jsonb(d.examples));
end $$;

-- ---------- admin side ----------
create or replace function public.admin_deep_dive_list() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('word_id', d.word_id, 'word', w.word, 'definition', w.definition, 'origin', d.origin, 'mistake', d.mistake,
           'trick', d.trick, 'examples', to_jsonb(d.examples), 'approved', d.approved) order by d.approved, lower(w.word))
           from public.word_deep_dives d join public.words w on w.id = d.word_id), '[]'::jsonb);
end $$;

create or replace function public.admin_deep_dive_set(p_word uuid, p_approved boolean) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  update public.word_deep_dives set approved = coalesce(p_approved, false),
    approved_at = case when p_approved then now() end, approved_by = case when p_approved then auth.uid() end where word_id = p_word;
  if not found then raise exception 'No such Deep Dive'; end if;
  perform public._admin_log('deep_dive_approve', jsonb_build_object('word_id', p_word), jsonb_build_object('approved', coalesce(p_approved, false)));
  return public.admin_deep_dive_list();
end $$;

create or replace function public.admin_deep_dive_approve_all() returns jsonb language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  update public.word_deep_dives set approved = true, approved_at = now(), approved_by = auth.uid() where not approved;
  get diagnostics n = row_count;
  perform public._admin_log('deep_dive_approve_all', '{}'::jsonb, jsonb_build_object('count', n));
  return public.admin_deep_dive_list();
end $$;

-- Editing puts the entry back to draft so it must be approved again.
create or replace function public.admin_deep_dive_save(p_word uuid, p_origin text, p_mistake text, p_trick text, p_examples jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare ex text[];
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  if jsonb_typeof(p_examples) <> 'array' or jsonb_array_length(p_examples) <> 2 then raise exception 'Give exactly 2 examples'; end if;
  select array_agg(btrim(x)) into ex from jsonb_array_elements_text(p_examples) x;
  if length(btrim(coalesce(p_origin, ''))) < 10 or length(btrim(coalesce(p_mistake, ''))) < 10 or length(btrim(coalesce(p_trick, ''))) < 5 or exists (select 1 from unnest(ex) e where length(e) < 10) then
    raise exception 'Every part needs some text';
  end if;
  update public.word_deep_dives set origin = btrim(p_origin), mistake = btrim(p_mistake), trick = btrim(p_trick), examples = ex,
    approved = false, approved_at = null, approved_by = null where word_id = p_word;
  if not found then raise exception 'No such Deep Dive'; end if;
  perform public._admin_log('deep_dive_edit', jsonb_build_object('word_id', p_word), '{}'::jsonb);
  return public.admin_deep_dive_list();
end $$;

-- ---------- store wiring ----------
do $mig$
declare d text; d0 text;
begin
  d := pg_get_functiondef('public.admin_store_update(text,integer,text)'::regprocedure); d0 := d;
  d := replace(d, '''theme-setter'')', '''theme-setter'', ''deep-dive-pass'')');
  if d = d0 then raise exception 'admin_store_update: replacement did not apply'; end if;
  execute d;
end $mig$;
update public.store_items set status = 'live' where key = 'deep-dive-pass';

do $grants$
declare f text;
begin
  foreach f in array array[
    'get_deep_dive_pass()', 'buy_deep_dive()', 'get_deep_dive(uuid)',
    'admin_deep_dive_list()', 'admin_deep_dive_set(uuid,boolean)', 'admin_deep_dive_approve_all()', 'admin_deep_dive_save(uuid,text,text,text,jsonb)'
  ] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $grants$;
