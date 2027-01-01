-- Curi Plus trial-ending reminder, hourly job. Applied 2026-12-30. For a fresh project, run this once the migration
-- (20261230110000_plus_trial_reminder.sql) is applied and send-plus-trial-reminder is deployed.
--
-- The caller secret lives only in Supabase Vault ('cron_secret', already created by migration
-- 20261128100000) and is checked inside the database by check_cron_secret(). It is never in
-- code, git, or an edge-function secret.
--
-- Each trialing user is picked once, in the 48 hours before their trial ends, and claimed in
-- the same step (claim_plus_trial_reminders) so an overlapping or retried run can't email twice.
--
-- To see who would be emailed right now, without sending anything, run in the SQL editor:
--   select count(*) from public.claim_plus_trial_reminders(false);
--
-- To turn it off again:
--   select cron.unschedule('plus-trial-reminder-hourly');

select cron.schedule('plus-trial-reminder-hourly', '0 * * * *', $$
  select net.http_post(
    url := 'https://yetfoyuysgqksjwrelow.supabase.co/functions/v1/send-plus-trial-reminder',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')
    ),
    body := '{}'::jsonb
  )
$$);
