-- Gem rewards, step 11: admin tools. Every function checks is_admin() and writes to admin_audit_log.
--   wallets:  find a learner, see their gem ledger, add or remove gems with a reason
--   store:    change prices, pause or restart a reward (frames/titles too)
--   Word of the Day: the shortlist, and cancelling a booking (with or without refund)
--   Vault:    write a weekly set (words and facts), set it live, or delete a draft
-- Gem approval itself reuses admin_review_winner (Step 2).
-- Applied to production with apply_migration as "gem_admin_tools"; this file is the same SQL.

create or replace function public._admin_log(p_action text, p_target jsonb, p_detail jsonb) returns void
language sql security definer set search_path = public as $$
  insert into public.admin_audit_log (admin_id, action, target, detail) values (auth.uid(), p_action, p_target, p_detail);
$$;
revoke all on function public._admin_log(text, jsonb, jsonb) from public, anon, authenticated;

-- ---------- wallets ----------
create or replace function public.admin_gem_find_user(p_q text) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  if length(btrim(coalesce(p_q, ''))) < 3 then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', u.id, 'email', u.email, 'name', u.full_name))
    from (select id, email, full_name from public.users
          where strpos(lower(coalesce(email, '')), lower(btrim(p_q))) > 0 or strpos(lower(coalesce(full_name, '')), lower(btrim(p_q))) > 0
          order by created_at desc limit 10) u), '[]'::jsonb);
end $$;

create or replace function public.admin_gem_wallet(p_user uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_bal int; v_lots jsonb; v_recent jsonb; v_u record;
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  select id, email, full_name into v_u from public.users where id = p_user;
  if not found then raise exception 'No such user'; end if;
  select coalesce(sum(remaining), 0) into v_bal from public.gem_ledger where user_id = p_user and remaining > 0 and expires_at > now();
  select coalesce(jsonb_agg(jsonb_build_object('gems', g, 'expires_at', e) order by e), '[]'::jsonb) into v_lots
    from (select date_trunc('day', expires_at) e, sum(remaining)::int g from public.gem_ledger where user_id = p_user and remaining > 0 and expires_at > now() group by 1) s;
  select coalesce(jsonb_agg(to_jsonb(r) order by r.created_at desc), '[]'::jsonb) into v_recent
    from (select kind, amount, note, week_start, created_at, created_by is not null as by_admin from public.gem_ledger where user_id = p_user order by created_at desc limit 50) r;
  return jsonb_build_object('id', v_u.id, 'email', v_u.email, 'name', v_u.full_name, 'balance', v_bal, 'expiring', v_lots, 'recent', v_recent);
end $$;

create or replace function public.admin_gem_adjust(p_user uuid, p_amount int, p_reason text) returns jsonb language plpgsql security definer set search_path = public as $$
declare v_reason text := btrim(coalesce(p_reason, ''));
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  if p_amount is null or p_amount = 0 or abs(p_amount) > 100 then raise exception 'Enter an amount from 1 to 100 (negative to remove)'; end if;
  if length(v_reason) < 3 then raise exception 'Give a reason'; end if;
  if not exists (select 1 from public.users where id = p_user) then raise exception 'No such user'; end if;
  if p_amount > 0 then
    perform public._gem_credit(p_user, p_amount, 'adjust', null, 'admin:' || gen_random_uuid(), 'Admin: ' || v_reason, auth.uid());
  else
    perform public._gem_debit(p_user, -p_amount, 'adjust', 'admin:' || gen_random_uuid(), 'Admin: ' || v_reason, auth.uid());
  end if;
  perform public._admin_log('gem_adjust', jsonb_build_object('user_id', p_user), jsonb_build_object('amount', p_amount, 'reason', v_reason));
  return public.admin_gem_wallet(p_user);
end $$;

-- ---------- store prices and status ----------
create or replace function public.admin_store_items() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  return jsonb_build_object(
    'items', coalesce((select jsonb_agg(jsonb_build_object(
      'key', i.key, 'code', i.code, 'tier', i.tier, 'name', i.name, 'price', i.price, 'status', i.status,
      'private', i.only_users is not null,
      'sold', case i.key
        when 'profile-frames-titles' then (select count(*) from public.user_cosmetics)
        when 'vault-card' then (select count(*) from public.vault_unlocks)
        when 'word-of-the-day' then (select count(*) from public.wotd_bookings)
        else (select count(*) from public.gem_purchases p where p.item_key = i.key) end) order by i.sort) from public.store_items i), '[]'::jsonb),
    'cosmetics', coalesce((select jsonb_agg(jsonb_build_object(
      'key', c.key, 'kind', c.kind, 'name', c.name, 'price', c.price, 'status', c.status,
      'sold', (select count(*) from public.user_cosmetics uc where uc.item_key = c.key)) order by c.sort) from public.cosmetic_items c), '[]'::jsonb));
end $$;

create or replace function public.admin_store_update(p_key text, p_price int, p_status text) returns jsonb language plpgsql security definer set search_path = public as $$
declare it public.store_items%rowtype;
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  select * into it from public.store_items where key = p_key;
  if not found then raise exception 'No such reward'; end if;
  if p_price is null or p_price < 1 or p_price > 100 then raise exception 'Price must be 1 to 100 gems'; end if;
  if p_status not in ('live', 'soon') then raise exception 'Bad status'; end if;
  -- Only rewards that are built can be switched on.
  if p_status = 'live' and it.key not in ('profile-frames-titles', 'share-card-themes', 'vault-card', 'word-of-the-day') and it.kind <> 'unlock' then
    raise exception 'That reward is not built yet';
  end if;
  update public.store_items set price = p_price, status = p_status where key = p_key;
  perform public._admin_log('store_update', jsonb_build_object('key', p_key),
    jsonb_build_object('price', jsonb_build_array(it.price, p_price), 'status', jsonb_build_array(it.status, p_status)));
  return public.admin_store_items();
end $$;

create or replace function public.admin_cosmetic_update(p_key text, p_price int, p_status text) returns jsonb language plpgsql security definer set search_path = public as $$
declare it public.cosmetic_items%rowtype;
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  select * into it from public.cosmetic_items where key = p_key;
  if not found then raise exception 'No such item'; end if;
  if p_price is null or p_price < 1 or p_price > 100 then raise exception 'Price must be 1 to 100 gems'; end if;
  if p_status not in ('live', 'soon') then raise exception 'Bad status'; end if;
  update public.cosmetic_items set price = p_price, status = p_status where key = p_key;
  perform public._admin_log('cosmetic_update', jsonb_build_object('key', p_key),
    jsonb_build_object('price', jsonb_build_array(it.price, p_price), 'status', jsonb_build_array(it.status, p_status)));
  return public.admin_store_items();
end $$;

-- ---------- Word of the Day ----------
create or replace function public.admin_wotd_overview() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  return jsonb_build_object(
    'shortlist', coalesce((select jsonb_agg(jsonb_build_object('id', w.id, 'word', w.word) order by lower(w.word))
                           from public.wotd_shortlist s join public.words w on w.id = s.word_id), '[]'::jsonb),
    'bookings', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'day', b.day, 'word', w.word, 'by', b.display_name, 'email', u.email,
                           'upcoming', b.day > (now() at time zone 'utc')::date) order by b.day desc)
                          from public.wotd_bookings b join public.words w on w.id = b.word_id left join public.users u on u.id = b.user_id), '[]'::jsonb));
end $$;

create or replace function public.admin_wotd_search_words(p_q text) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  if length(btrim(coalesce(p_q, ''))) < 2 then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'word', x.word) order by lower(x.word))
    from (select distinct on (lower(word)) id, word from public.words
          where not is_vault and strpos(lower(word), lower(btrim(p_q))) > 0 order by lower(word), publish_date desc limit 15) x), '[]'::jsonb);
end $$;

create or replace function public.admin_wotd_shortlist_set(p_word uuid, p_on boolean) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  if p_on then
    if not exists (select 1 from public.words where id = p_word and not is_vault) then raise exception 'No such word'; end if;
    insert into public.wotd_shortlist (word_id) values (p_word) on conflict do nothing;
  else
    -- A word that someone has already booked stays until that booking is cancelled or has passed.
    if exists (select 1 from public.wotd_bookings where word_id = p_word and day > (now() at time zone 'utc')::date) then
      raise exception 'That word has an upcoming booking';
    end if;
    delete from public.wotd_shortlist where word_id = p_word;
  end if;
  perform public._admin_log('wotd_shortlist', jsonb_build_object('word_id', p_word), jsonb_build_object('on', p_on));
  return public.admin_wotd_overview();
end $$;

create or replace function public.admin_wotd_cancel(p_booking uuid, p_refund boolean) returns jsonb language plpgsql security definer set search_path = public as $$
declare b public.wotd_bookings%rowtype; v_amt int;
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  select * into b from public.wotd_bookings where id = p_booking;
  if not found then raise exception 'No such booking'; end if;
  if b.day <= (now() at time zone 'utc')::date then raise exception 'That day has started, so it cannot be cancelled'; end if;
  select -amount into v_amt from public.gem_ledger where id = b.ledger_id;
  delete from public.wotd_bookings where id = p_booking;
  if coalesce(p_refund, false) and v_amt > 0 then
    perform public._gem_credit(b.user_id, v_amt, 'adjust', null, 'admin:' || gen_random_uuid(), 'Refund: Word of the Day ' || b.day, auth.uid());
  end if;
  perform public._admin_log('wotd_cancel', jsonb_build_object('booking_id', p_booking, 'user_id', b.user_id, 'day', b.day), jsonb_build_object('refund', coalesce(p_refund, false), 'gems', v_amt));
  return public.admin_wotd_overview();
end $$;

-- ---------- Vault ----------
create or replace function public.admin_vault_overview() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  return jsonb_build_object('sets', coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', s.id, 'title', s.title, 'week_start', s.week_start, 'status', s.status,
      'unlocks', (select count(*) from public.vault_unlocks u join public.vault_cards c on c.id = u.card_id where c.set_id = s.id),
      'cards', coalesce((select jsonb_agg(jsonb_build_object('position', c.position, 'kind', c.kind, 'teaser', c.teaser, 'price', c.price,
          'label', case c.kind when 'word' then (select word from public.words where id = c.ref_id) else (select left(hook_line, 70) from public.facts where id = c.ref_id) end,
          'unlocks', (select count(*) from public.vault_unlocks u where u.card_id = c.id)) order by c.position)
        from public.vault_cards c where c.set_id = s.id), '[]'::jsonb)
    ) order by s.week_start desc) from public.vault_sets s), '[]'::jsonb));
end $$;

create or replace function public.admin_vault_create_set(p_title text, p_week_start timestamptz, p_cards jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_set uuid; c jsonb; i int := 0; v_ref uuid; v_kind text; v_lagos timestamp; v_price int; q jsonb; v_quiz jsonb; w jsonb; f jsonb; b text; nb int;
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  if length(btrim(coalesce(p_title, ''))) < 2 or length(btrim(p_title)) > 60 then raise exception 'Give the set a title (2 to 60 characters)'; end if;
  v_lagos := p_week_start at time zone 'Africa/Lagos';
  if extract(isodow from v_lagos) <> 1 or v_lagos::time <> time '00:00' then raise exception 'The week must start on a Monday at 00:00 Lagos time'; end if;
  if p_cards is null or jsonb_typeof(p_cards) <> 'array' or jsonb_array_length(p_cards) not between 1 and 10 then raise exception 'A set needs 1 to 10 cards'; end if;
  if exists (select 1 from public.vault_sets where week_start = p_week_start) then raise exception 'There is already a set for that week'; end if;

  insert into public.vault_sets (week_start, title, status) values (p_week_start, btrim(p_title), 'draft') returning id into v_set;
  for c in select * from jsonb_array_elements(p_cards) loop
    i := i + 1; v_kind := c ->> 'kind';
    if length(btrim(coalesce(c ->> 'teaser', ''))) < 3 then raise exception 'Card %: write a teaser', i; end if;
    v_price := coalesce(nullif(c ->> 'price', '')::int, 3);
    if v_price < 1 or v_price > 20 then raise exception 'Card %: price must be 1 to 20 gems', i; end if;
    if v_kind = 'word' then
      w := c -> 'word';
      if length(btrim(coalesce(w ->> 'word', ''))) < 2 or length(btrim(coalesce(w ->> 'definition', ''))) < 5 or length(btrim(coalesce(w ->> 'example', ''))) < 5 then
        raise exception 'Card %: a word needs the word, a definition and an example sentence', i;
      end if;
      if exists (select 1 from public.words where lower(word) = lower(btrim(w ->> 'word'))) then
        raise exception 'Card %: "%" is already in the main word list, so it is not rare', i, btrim(w ->> 'word');
      end if;
      insert into public.words (word, definition, example_sentence, pronunciation, category, level, styles, publish_date, is_vault)
      values (btrim(w ->> 'word'), btrim(w ->> 'definition'), btrim(w ->> 'example'), nullif(btrim(coalesce(w ->> 'pronunciation', '')), ''),
              'vocabulary', 'advanced', array['writer', 'exam'], date '2099-12-31', true) returning id into v_ref;
    elsif v_kind = 'fact' then
      f := c -> 'fact';
      nb := 0;
      for b in select jsonb_array_elements_text(coalesce(f -> 'bullets', '[]'::jsonb)) loop if length(btrim(b)) >= 3 then nb := nb + 1; end if; end loop;
      if length(btrim(coalesce(f ->> 'hook', ''))) < 5 or length(btrim(coalesce(f ->> 'context', ''))) < 5 or nb <> 4 then
        raise exception 'Card %: a fact needs a hook, context and exactly 4 bullets', i;
      end if;
      v_quiz := '[]'::jsonb;
      for q in select * from jsonb_array_elements(coalesce(f -> 'quiz', '[]'::jsonb)) loop
        if length(btrim(coalesce(q ->> 'question', ''))) < 5 or length(btrim(coalesce(q ->> 'correct', ''))) < 1 or jsonb_typeof(q -> 'wrong') <> 'array' or jsonb_array_length(q -> 'wrong') <> 3 then
          raise exception 'Card %: each quiz question needs a question, the right answer and 3 wrong answers', i;
        end if;
        v_quiz := v_quiz || jsonb_build_array(jsonb_build_object('question', btrim(q ->> 'question'), 'correct', btrim(q ->> 'correct'), 'wrong', q -> 'wrong'));
      end loop;
      if jsonb_array_length(v_quiz) < 2 then raise exception 'Card %: a fact needs at least 2 quiz questions so it can be reviewed', i; end if;
      insert into public.facts (hook_line, context_line, bullet_1, bullet_2, bullet_3, bullet_4, category, topic, publish_date, is_vault, quiz_questions)
      values (btrim(f ->> 'hook'), btrim(f ->> 'context'), btrim(f -> 'bullets' ->> 0), btrim(f -> 'bullets' ->> 1), btrim(f -> 'bullets' ->> 2), btrim(f -> 'bullets' ->> 3),
              lower(coalesce(nullif(btrim(f ->> 'topic'), ''), 'general')), coalesce(nullif(btrim(f ->> 'topic'), ''), 'General'), date '2099-12-31', true, v_quiz)
      returning id into v_ref;
    else
      raise exception 'Card %: kind must be word or fact', i;
    end if;
    insert into public.vault_cards (set_id, position, kind, ref_id, teaser, price) values (v_set, i, v_kind, v_ref, btrim(c ->> 'teaser'), v_price);
  end loop;
  perform public._admin_log('vault_create_set', jsonb_build_object('set_id', v_set), jsonb_build_object('title', btrim(p_title), 'week_start', p_week_start, 'cards', i));
  return public.admin_vault_overview();
end $$;

create or replace function public.admin_vault_set_status(p_set uuid, p_status text) returns jsonb language plpgsql security definer set search_path = public as $$
declare s public.vault_sets%rowtype;
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  select * into s from public.vault_sets where id = p_set;
  if not found then raise exception 'No such set'; end if;
  if p_status not in ('draft', 'live') then raise exception 'Bad status'; end if;
  if p_status = 'live' and not exists (select 1 from public.vault_cards where set_id = p_set) then raise exception 'The set has no cards'; end if;
  if p_status = 'draft' and exists (select 1 from public.vault_unlocks u join public.vault_cards c on c.id = u.card_id where c.set_id = p_set) then
    raise exception 'Players already own cards from this set, so it cannot go back to draft';
  end if;
  update public.vault_sets set status = p_status where id = p_set;
  perform public._admin_log('vault_set_status', jsonb_build_object('set_id', p_set), jsonb_build_object('status', jsonb_build_array(s.status, p_status)));
  return public.admin_vault_overview();
end $$;

create or replace function public.admin_vault_delete_set(p_set uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare s public.vault_sets%rowtype;
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  select * into s from public.vault_sets where id = p_set;
  if not found then raise exception 'No such set'; end if;
  if s.status <> 'draft' then raise exception 'Only a draft can be deleted'; end if;
  if exists (select 1 from public.vault_unlocks u join public.vault_cards c on c.id = u.card_id where c.set_id = p_set) then raise exception 'Players already own cards from this set'; end if;
  delete from public.words where id in (select ref_id from public.vault_cards where set_id = p_set and kind = 'word');
  delete from public.facts where id in (select ref_id from public.vault_cards where set_id = p_set and kind = 'fact');
  delete from public.vault_sets where id = p_set;
  perform public._admin_log('vault_delete_set', jsonb_build_object('set_id', p_set), jsonb_build_object('title', s.title));
  return public.admin_vault_overview();
end $$;

do $grants$
declare f text;
begin
  foreach f in array array[
    'admin_gem_find_user(text)', 'admin_gem_wallet(uuid)', 'admin_gem_adjust(uuid,integer,text)',
    'admin_store_items()', 'admin_store_update(text,integer,text)', 'admin_cosmetic_update(text,integer,text)',
    'admin_wotd_overview()', 'admin_wotd_search_words(text)', 'admin_wotd_shortlist_set(uuid,boolean)', 'admin_wotd_cancel(uuid,boolean)',
    'admin_vault_overview()', 'admin_vault_create_set(text,timestamptz,jsonb)', 'admin_vault_set_status(uuid,text)', 'admin_vault_delete_set(uuid)'
  ] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $grants$;
