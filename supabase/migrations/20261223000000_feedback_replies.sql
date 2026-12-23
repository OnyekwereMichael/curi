-- Support replies: a private thread under each feedback message, between that user and an admin.

create table public.feedback_replies (
  id uuid primary key default gen_random_uuid(),
  feedback_id uuid not null references public.feedback(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade, -- the thread's owner, not the author
  from_admin boolean not null default false,
  message text not null check (char_length(btrim(message)) between 1 and 2000),
  created_at timestamptz not null default now(),
  read_at timestamptz -- when the owner saw an admin reply
);

create index feedback_replies_owner on public.feedback_replies (user_id, created_at);
create index feedback_replies_thread on public.feedback_replies (feedback_id, created_at);

alter table public.feedback_replies enable row level security;

-- Signed-in users may read, and add only these columns: no editing, deleting or back-dating.
revoke all on public.feedback_replies from anon, authenticated;
grant select on public.feedback_replies to authenticated;
grant insert (feedback_id, user_id, from_admin, message) on public.feedback_replies to authenticated;

-- A user can now read back their own messages (they could only send before). Admins read all.
create policy "Read own feedback or admin" on public.feedback
  for select to authenticated using (auth.uid() = user_id or public.is_admin());

create policy "Read own replies or admin" on public.feedback_replies
  for select to authenticated using (auth.uid() = user_id or public.is_admin());

-- Both kinds of reply must sit under a message that belongs to the thread's owner.
create policy "Admin replies" on public.feedback_replies
  for insert to authenticated with check (
    from_admin and public.is_admin()
    and exists (select 1 from public.feedback f where f.id = feedback_id and f.user_id = feedback_replies.user_id)
  );

create policy "Owner replies" on public.feedback_replies
  for insert to authenticated with check (
    not from_admin and auth.uid() = user_id
    and exists (select 1 from public.feedback f where f.id = feedback_id and f.user_id = auth.uid())
  );

create function public.mark_support_read() returns void
language sql security definer set search_path = public as $$
  update public.feedback_replies set read_at = now()
  where user_id = auth.uid() and from_admin and read_at is null;
$$;
revoke all on function public.mark_support_read() from public, anon;
grant execute on function public.mark_support_read() to authenticated;
