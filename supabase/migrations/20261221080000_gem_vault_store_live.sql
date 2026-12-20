-- Gem rewards, step 8: switch Vault cards on in the Gem Store.
-- Applied to production with apply_migration as "gem_vault_store_live"; this file is the same SQL.
update public.store_items set status = 'live' where key = 'vault-card';
