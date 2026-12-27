-- "Test me" on a word: the second question is the word's tricky one (quiz_bank.source = 'tricky'), falling back to
-- the old fill-in-the-blank. Tricky items are kept out of every other quiz. The 200 questions are already stored as
-- drafts; this approves them.
do $do$
declare d text; n text;
begin
  d := pg_get_functiondef('public._add_bank_item(uuid,integer,text,uuid)'::regprocedure);
  n := replace(d, $a$qb.status = 'approved'$a$, $b$qb.status = 'approved' and qb.source is distinct from 'tricky'$b$);
  if n = d then raise exception '_add_bank_item not changed'; end if;
  execute n;

  d := pg_get_functiondef('public.start_quiz(text,uuid)'::regprocedure);
  n := replace(d, $a$if public._add_word_item(s.id, v_idx, p_word_id, 'cloze') then$a$,
    $b$if public._add_tricky_item(s.id, v_idx, p_word_id) then
      v_idx := v_idx + 1;
    elsif public._add_word_item(s.id, v_idx, p_word_id, 'cloze') then$b$);
  if n = d then raise exception 'start_quiz not changed'; end if;
  execute n;
end $do$;

create or replace function public._add_tricky_item(p_session uuid, p_idx integer, p_word uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare b public.quiz_bank%rowtype;
begin
  select * into b from public.quiz_bank
  where item_type = 'word' and item_id = p_word and source = 'tricky' and status = 'approved'
  order by random() limit 1;
  if not found then return false; end if;
  insert into public.quiz_session_items (session_id, idx, kind, word_id, prompt, options, correct, explanation, bank_id)
  values (p_session, p_idx, 'word', p_word, b.question,
          (select jsonb_agg(o order by random()) from unnest(b.wrong || b.correct) o), b.correct, b.explanation, b.id);
  return true;
end $$;
revoke execute on function public._add_tricky_item(uuid, integer, uuid) from public, anon, authenticated;

update public.quiz_bank set status = 'approved' where source = 'tricky';
