-- Stories (paid feature): who has paid, and the one function the app asks "may this user watch?".
-- Payments go through Paystack (NGN 1,200 a month). Only the service role (edge functions) writes here;
-- the app can never grant itself access. Access lasts until current_period_end, so someone who cancels
-- keeps what they paid for, and a renewal that lands a little late does not lock them out (2-day grace is added
-- by the billing code when it sets current_period_end).

create table if not exists public.story_subscriptions (
  user_id                    uuid primary key references auth.users(id) on delete cascade,
  status                     text        not null check (status in ('active', 'non_renewing', 'past_due', 'cancelled')),
  current_period_end         timestamptz not null,
  provider                   text        not null default 'paystack',
  provider_customer_code     text,
  provider_subscription_code text,
  provider_email_token       text,
  last_reference             text,
  amount_kobo                integer     not null default 120000,
  created_at                 timestamptz not null default now(),
  updated_at                 timestamptz not null default now()
);
create index if not exists story_subscriptions_customer_idx on public.story_subscriptions (provider_customer_code);
alter table public.story_subscriptions enable row level security;
revoke all on public.story_subscriptions from anon, authenticated;
-- No policies on purpose: read it through stories_access_status(), write it only from edge functions.

-- Every webhook delivery is recorded once, so a retried delivery can never double-apply.
create table if not exists public.payment_events (
  provider    text        not null,
  event_id    text        not null,
  event_type  text        not null,
  payload     jsonb       not null,
  received_at timestamptz not null default now(),
  primary key (provider, event_id)
);
alter table public.payment_events enable row level security;
revoke all on public.payment_events from anon, authenticated;

-- The single source of truth for "may this person use Stories?". Admins always may (so the owner can test).
create or replace function public.stories_access_status() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  r public.story_subscriptions;
begin
  if auth.uid() is null then
    return jsonb_build_object('active', false, 'status', 'none');
  end if;
  if public.is_admin() then
    return jsonb_build_object('active', true, 'status', 'admin', 'renews', false, 'periodEnd', null);
  end if;
  select * into r from public.story_subscriptions where user_id = auth.uid();
  if not found then
    return jsonb_build_object('active', false, 'status', 'none');
  end if;
  return jsonb_build_object(
    'active',    r.current_period_end > now(),
    'status',    r.status,
    'renews',    r.status = 'active',
    'periodEnd', r.current_period_end
  );
end;
$$;
revoke execute on function public.stories_access_status() from public, anon;
grant execute on function public.stories_access_status() to authenticated;
