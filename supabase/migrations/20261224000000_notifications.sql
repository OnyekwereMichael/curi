-- The notification bell: one inbox per user, plus announcements everyone sees.

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade, -- null = an announcement for everyone
  title text not null check (char_length(btrim(title)) between 1 and 120),
  body text not null default '' check (char_length(body) <= 2000),
  link text check (link is null or link like '/%'), -- in-app paths only
  created_at timestamptz not null default now()
);
create index notifications_owner on public.notifications (user_id, created_at desc);

-- When each user last opened the bell; anything newer counts as unread.
create table public.notification_seen (
  user_id uuid primary key references auth.users(id) on delete cascade,
  seen_at timestamptz not null default now()
);

alter table public.notifications enable row level security;
alter table public.notification_seen enable row level security;
revoke all on public.notifications, public.notification_seen from anon, authenticated;
grant select, delete on public.notifications to authenticated;
grant insert (title, body, link) on public.notifications to authenticated; -- user_id stays null
grant select on public.notification_seen to authenticated;

create policy "Read own and announcements" on public.notifications
  for select to authenticated using (user_id is null or user_id = auth.uid());
create policy "Admins announce" on public.notifications
  for insert to authenticated with check (public.is_admin() and user_id is null);
create policy "Admins remove announcements" on public.notifications
  for delete to authenticated using (public.is_admin() and user_id is null);
create policy "Read own seen time" on public.notification_seen
  for select to authenticated using (user_id = auth.uid());

create function public.mark_notifications_seen() returns void
language sql security definer set search_path = public as $$
  insert into public.notification_seen (user_id, seen_at)
  select auth.uid(), now() where auth.uid() is not null
  on conflict (user_id) do update set seen_at = excluded.seen_at;
$$;
revoke all on function public.mark_notifications_seen() from public, anon;
grant execute on function public.mark_notifications_seen() to authenticated;

-- Filling the inbox. A failure here must never undo the reply, prize or badge that caused it.
create function public.notify_from_event() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  begin
    if tg_table_name = 'feedback_replies' then
      if new.from_admin then
        insert into notifications (user_id, title, body, link)
        values (new.user_id, 'The Curi team replied to your message', left(new.message, 300), '/settings#support');
      else
        insert into notifications (user_id, title, body, link)
        select a.user_id, 'A user answered your reply', left(new.message, 300), '/admin#feedback' from admins a;
      end if;
    elsif tg_table_name = 'prize_notifications' then
      insert into notifications (user_id, title, body, link)
      values (new.user_id, left(new.title, 120), left(new.body, 2000), '/leaderboard');
    elsif tg_table_name = 'user_badges' then
      insert into notifications (user_id, title, body, link)
      select new.user_id, 'You earned a badge', b.name, '/profile' from badges b where b.key = new.badge_key;
    end if;
  exception when others then
    raise warning 'notify_from_event(%) failed: %', tg_table_name, sqlerrm;
  end;
  return new;
end $$;
revoke all on function public.notify_from_event() from public, anon, authenticated;

create trigger notify_reply after insert on public.feedback_replies for each row execute function public.notify_from_event();
create trigger notify_prize after insert on public.prize_notifications for each row execute function public.notify_from_event();
create trigger notify_badge after insert on public.user_badges for each row execute function public.notify_from_event();

-- The first announcement: what's new.
insert into public.notifications (title, body, link) values (
  'Curi has a fresh new feel',
  'The app now moves with you: livelier screens and games, a new Fact or Fiction look, faster tabs, and you can now read our replies to your feedback right here.',
  '/play'
);
