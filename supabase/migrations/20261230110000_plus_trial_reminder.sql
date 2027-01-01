-- Curi Plus: a reminder (in-app banner + email) in the last 48h of the no-card 7-day trial.
-- Claimed once per subscription (trial_reminder_sent_at), same pattern as claim_evening_nudges,
-- so an overlapping or retried cron run can never send it twice.
alter table public.plan_subscriptions add column if not exists trial_reminder_sent_at timestamptz;

create or replace function public.claim_plus_trial_reminders(
  p_claim boolean default true,
  p_now timestamptz default now()
)
returns table (o_user_id uuid, o_email text, o_trial_ends_at timestamptz)
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  with cand as (
    select s.user_id as uid, a.email::text as email, s.trial_ends_at as ends
    from public.plan_subscriptions s
    join auth.users a on a.id = s.user_id
    where s.status = 'trialing'
      and s.trial_ends_at is not null
      and s.trial_ends_at between p_now and p_now + interval '48 hours'
      and s.trial_reminder_sent_at is null
      and a.email is not null
  ),
  claimed as (
    update public.plan_subscriptions s
       set trial_reminder_sent_at = p_now
      from cand
     where p_claim and s.user_id = cand.uid
    returning s.user_id as cid
  )
  select cand.uid, cand.email, cand.ends
  from cand
  where not p_claim or cand.uid in (select cid from claimed);
end;
$$;

-- Server-only: lists other users' emails.
revoke all on function public.claim_plus_trial_reminders(boolean, timestamptz) from public, anon, authenticated;
grant execute on function public.claim_plus_trial_reminders(boolean, timestamptz) to service_role;
