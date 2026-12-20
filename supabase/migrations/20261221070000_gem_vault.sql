-- Gem rewards, step 8: Vault cards (G3).
-- A Vault set is 5 rare words/facts that appear in no other list. A card costs 3 gems, saves itself to the
-- buyer's Review, and owning every card in a set earns the Collector badge.
--
-- Vault content lives in public.words / public.facts (Review and saving need the foreign keys), so it is fenced off:
--   1. is_vault rows are dated 2099, so the daily-word and daily-fact pickers (publish_date <= today) never choose them;
--   2. the read policy hides a vault row from everyone except people who unlocked that card;
--   3. the quiz, daily-challenge and duel pickers that draw from ALL words skip vault rows.
-- Applied to production with apply_migration as "gem_vault"; this file is the same SQL.

alter table public.words add column if not exists is_vault boolean not null default false;
alter table public.facts add column if not exists is_vault boolean not null default false;

create table if not exists public.vault_sets (
  id uuid primary key default gen_random_uuid(),
  week_start timestamptz not null unique,
  title text not null,
  status text not null default 'draft' check (status in ('draft', 'live')),
  created_at timestamptz not null default now()
);
create table if not exists public.vault_cards (
  id uuid primary key default gen_random_uuid(),
  set_id uuid not null references public.vault_sets(id) on delete cascade,
  position int not null,
  kind text not null check (kind in ('word', 'fact')),
  ref_id uuid not null,
  teaser text not null,
  price int not null default 3 check (price > 0),
  unique (set_id, position)
);
create table if not exists public.vault_unlocks (
  user_id uuid not null references auth.users(id) on delete cascade,
  card_id uuid not null references public.vault_cards(id) on delete cascade,
  ref_id uuid not null,
  ledger_id uuid,
  created_at timestamptz not null default now(),
  primary key (user_id, card_id)
);
create index if not exists vault_unlocks_user_ref on public.vault_unlocks (user_id, ref_id);

alter table public.vault_sets enable row level security;
alter table public.vault_cards enable row level security;
alter table public.vault_unlocks enable row level security;
drop policy if exists vault_unlocks_own_read on public.vault_unlocks;
create policy vault_unlocks_own_read on public.vault_unlocks for select to authenticated using (user_id = auth.uid());
revoke all on public.vault_sets, public.vault_cards from anon, authenticated;
revoke all on public.vault_unlocks from anon;
revoke insert, update, delete, truncate on public.vault_unlocks from authenticated;

-- 2. Read policy: a vault row is visible only to people who unlocked it.
drop policy if exists "Authenticated users can read words" on public.words;
create policy "Authenticated users can read words" on public.words for select to authenticated
  using (not is_vault or exists (select 1 from public.vault_unlocks u where u.user_id = auth.uid() and u.ref_id = words.id));
drop policy if exists "Authenticated users can read facts" on public.facts;
create policy "Authenticated users can read facts" on public.facts for select to authenticated
  using (not is_vault or exists (select 1 from public.vault_unlocks u where u.user_id = auth.uid() and u.ref_id = facts.id));

-- 3. Pickers that draw from every word must skip vault rows.
do $mig$
declare
  d text;
  fn text;
  pairs text[][] := array[
    ['_add_word_item', 'where lower(word) <> lower(w.word)) d', 'where lower(word) <> lower(w.word) and not is_vault) d'],
    ['_add_word_item', 'where id <> w.id and definition <> w.definition) d', 'where id <> w.id and definition <> w.definition and not is_vault) d'],
    ['_ensure_daily_challenge', 'from public.words where lower(word) <> lower(w.word) order by lower(word), id', 'from public.words where lower(word) <> lower(w.word) and not is_vault order by lower(word), id'],
    ['_ensure_daily_challenge', 'select distinct on (lower(word)) id, word, definition from public.words order by lower(word), id', 'select distinct on (lower(word)) id, word, definition from public.words where not is_vault order by lower(word), id'],
    ['_seed_duel_rounds', 'from public.words where lower(word) <> lower(w.word) order by lower(word), random()', 'from public.words where lower(word) <> lower(w.word) and not is_vault order by lower(word), random()'],
    ['_seed_duel_rounds', 'select distinct on (lower(word)) id, word, definition from public.words order by lower(word), random()', 'select distinct on (lower(word)) id, word, definition from public.words where not is_vault order by lower(word), random()'],
    ['start_quiz', 'x.word_id = w.id)', 'x.word_id = w.id) and (not w.is_vault or w.id in (select word_id from public.user_word_progress where user_id = uid))']
  ];
  i int;
  oldt text; newt text; n int;
begin
  for i in 1 .. array_length(pairs, 1) loop
    fn := pairs[i][1]; oldt := pairs[i][2]; newt := pairs[i][3];
    select pg_get_functiondef(p.oid) into d from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = fn;
    if d is null then raise exception 'function % not found', fn; end if;
    n := (length(d) - length(replace(d, oldt, ''))) / length(oldt);
    if n <> 1 then raise exception '% : expected exactly one match, found % for: %', fn, n, oldt; end if;
    execute replace(d, oldt, newt);
  end loop;
end $mig$;

-- Collector badge: never earned through the XP loop (kind 'vault' has no counter), only by completing a Vault set. No XP.
insert into public.badges (key, name, kind, threshold, param, color, xp)
values ('collector', 'Collector', 'vault', 1, null, 'gold', 0) on conflict (key) do nothing;

create or replace function public.get_vault() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); adm boolean;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  adm := coalesce(public.is_admin(), false);
  return jsonb_build_object('wallet', public.get_wallet(), 'sets', coalesce((
    select jsonb_agg(x.o order by x.wk desc) from (
      select s.week_start wk, jsonb_build_object(
        'id', s.id, 'title', s.title, 'week_start', s.week_start, 'status', s.status,
        'week_no', floor(extract(epoch from (s.week_start - (select first_gem_week from public.gem_config))) / 604800)::int + 1,
        'total', (select count(*) from public.vault_cards c where c.set_id = s.id),
        'owned', (select count(*) from public.vault_cards c join public.vault_unlocks u on u.card_id = c.id and u.user_id = uid where c.set_id = s.id),
        'cards', coalesce((
          select jsonb_agg(cc.card order by cc.pos) from (
            select c.position pos, jsonb_build_object(
              'id', c.id, 'position', c.position, 'kind', c.kind, 'teaser', c.teaser, 'price', c.price,
              'unlocked', exists (select 1 from public.vault_unlocks u where u.user_id = uid and u.card_id = c.id),
              'content', case when exists (select 1 from public.vault_unlocks u where u.user_id = uid and u.card_id = c.id) then
                case c.kind
                  when 'word' then (select jsonb_build_object('id', w.id, 'word', w.word, 'definition', w.definition, 'example', w.example_sentence, 'pronunciation', w.pronunciation) from public.words w where w.id = c.ref_id)
                  else (select jsonb_build_object('id', f.id, 'hook', f.hook_line, 'context', f.context_line, 'bullets', jsonb_build_array(f.bullet_1, f.bullet_2, f.bullet_3, f.bullet_4)) from public.facts f where f.id = c.ref_id)
                end end
            ) card from public.vault_cards c where c.set_id = s.id
          ) cc), '[]'::jsonb)
      ) o
      from public.vault_sets s
      where (s.status = 'live' and s.week_start <= now()) or adm
      order by s.week_start desc limit 8
    ) x), '[]'::jsonb));
end $$;

create or replace function public.unlock_vault_card(p_card uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); c public.vault_cards%rowtype; s public.vault_sets%rowtype;
  v_ledger uuid; v_name text; v_total int; v_owned int; v_ins int; v_collector boolean := false;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  select * into c from public.vault_cards where id = p_card;
  if not found then raise exception 'That card does not exist'; end if;
  select * into s from public.vault_sets where id = c.set_id;
  if not ((s.status = 'live' and s.week_start <= now()) or coalesce(public.is_admin(), false)) then raise exception 'That card does not exist'; end if;
  if exists (select 1 from public.vault_unlocks where user_id = uid and card_id = c.id) then raise exception 'You already own this'; end if;

  v_name := case when c.kind = 'word' then (select word from public.words where id = c.ref_id)
                 else (select left(hook_line, 60) from public.facts where id = c.ref_id) end;
  v_ledger := public._gem_debit(uid, c.price, 'spend', 'vault:' || c.id, 'Vault card: ' || coalesce(v_name, 'card'));
  insert into public.vault_unlocks (user_id, card_id, ref_id, ledger_id) values (uid, c.id, c.ref_id, v_ledger);

  -- Save it to Review straight away.
  if c.kind = 'word' then
    insert into public.user_word_progress (user_id, word_id, saved) values (uid, c.ref_id, true)
    on conflict (user_id, word_id) do update set saved = true;
  else
    insert into public.user_fact_progress (user_id, fact_id, saved) values (uid, c.ref_id, true)
    on conflict (user_id, fact_id) do update set saved = true;
  end if;

  select count(*) into v_total from public.vault_cards where set_id = c.set_id;
  select count(*) into v_owned from public.vault_cards k join public.vault_unlocks u on u.card_id = k.id and u.user_id = uid where k.set_id = c.set_id;
  if v_total > 0 and v_owned = v_total then
    insert into public.user_badges (user_id, badge_key) values (uid, 'collector') on conflict do nothing;
    get diagnostics v_ins = row_count;
    v_collector := v_ins > 0;
  end if;
  return jsonb_build_object('ok', true, 'collector_earned', v_collector, 'wallet', public.get_wallet());
end $$;

revoke all on function public.get_vault() from public, anon;
revoke all on function public.unlock_vault_card(uuid) from public, anon;
grant execute on function public.get_vault() to authenticated;
grant execute on function public.unlock_vault_card(uuid) to authenticated;

-- First set: opens Monday 28 Dec 2026 (Lagos). Four words and one fact, dated 2099 so no daily picker can choose them.
do $seed$
declare v_set uuid; w1 uuid; w2 uuid; w3 uuid; w4 uuid; f1 uuid;
begin
  if exists (select 1 from public.vault_sets) then return; end if;
  if exists (select 1 from public.words where lower(word) in ('perspicacious', 'obsequious', 'pellucid', 'sesquipedalian')) then
    raise exception 'a seed word already exists in the main list';
  end if;
  insert into public.words (word, definition, example_sentence, pronunciation, category, level, styles, publish_date, is_vault) values
    ('Perspicacious', 'Quick to notice and understand things that are not obvious.', 'The perspicacious editor spotted the error that three proofreaders had missed.', 'per-spih-KAY-shus', 'vocabulary', 'advanced', array['writer','exam'], date '2099-12-31', true)
    returning id into w1;
  insert into public.words (word, definition, example_sentence, pronunciation, category, level, styles, publish_date, is_vault) values
    ('Obsequious', 'Too eager to please or obey, in a way that seems fake.', 'The obsequious assistant laughed at every joke his manager made, even the bad ones.', 'ub-SEEK-wee-us', 'vocabulary', 'advanced', array['writer','exam'], date '2099-12-31', true)
    returning id into w2;
  insert into public.words (word, definition, example_sentence, pronunciation, category, level, styles, publish_date, is_vault) values
    ('Pellucid', 'Easy to understand because it is expressed very clearly.', 'Her pellucid explanation made the hardest part of the lesson feel simple.', 'peh-LOO-sid', 'vocabulary', 'advanced', array['writer','exam'], date '2099-12-31', true)
    returning id into w3;
  insert into public.words (word, definition, example_sentence, pronunciation, category, level, styles, publish_date, is_vault) values
    ('Sesquipedalian', 'Fond of using long words; also used for a very long word.', 'The professor''s sesquipedalian speeches left most of the room reaching for a dictionary.', 'ses-kwih-pih-DAY-lee-un', 'vocabulary', 'advanced', array['writer','exam'], date '2099-12-31', true)
    returning id into w4;
  insert into public.facts (hook_line, context_line, bullet_1, bullet_2, bullet_3, bullet_4, category, topic, publish_date, is_vault, quiz_questions) values (
    'Nigeria''s Nok people were sculpting life-size terracotta figures over 2,000 years ago.',
    'The Nok culture flourished on the Jos Plateau from about 1500 BCE to 200 CE and left behind some of the oldest known sculpture in sub-Saharan Africa.',
    'The culture is named after the village of Nok, where tin miners first found the figures in 1928.',
    'The figures show carefully modelled hairstyles, jewellery and expressive faces.',
    'They are among the oldest known sculptures from sub-Saharan Africa.',
    'Nok sites also show some of the earliest iron smelting in West Africa.',
    'history', 'History', date '2099-12-31', true,
    '[{"question":"Which Nigerian culture is known for some of the oldest sculpture in sub-Saharan Africa?","correct":"The Nok culture","wrong":["The Sokoto Caliphate","The Oyo Empire","The Kanem-Bornu Empire"]},
      {"question":"How were the first Nok figures found?","correct":"By tin miners on the Jos Plateau","wrong":["By farmers near Lagos","By divers off the coast","By railway builders in Kano"]}]'::jsonb)
    returning id into f1;

  insert into public.vault_sets (week_start, title, status) values ('2026-12-27T23:00:00Z', 'Sharp minds', 'live') returning id into v_set;
  insert into public.vault_cards (set_id, position, kind, ref_id, teaser) values
    (v_set, 1, 'word', w1, 'Notice what everyone else misses.'),
    (v_set, 2, 'word', w2, 'A word for people who try too hard to please.'),
    (v_set, 3, 'word', w3, 'Writing so clear you can see right through it.'),
    (v_set, 4, 'word', w4, 'A very long word that describes long words.'),
    (v_set, 5, 'fact', f1, 'Sculptures older than most empires.');
end $seed$;
