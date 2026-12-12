-- The API is on request: people ask by email, and the founder turns it on per account.
-- Only accounts with api_access can create keys. Keys that already exist keep working.
--
-- Grant:  update public.profiles set api_access = true  where email = 'someone@example.com';
-- Remove: update public.profiles set api_access = false where email = 'someone@example.com';
--         (and revoke their keys: update public.api_keys set revoked_at = now()
--          where user_id = (select id from public.profiles where email = '…') and revoked_at is null;)
--
-- Users can't change this themselves: profiles has a select-only policy for them.

alter table public.profiles add column if not exists api_access boolean not null default false;

-- Everyone who already has a working key keeps API access.
update public.profiles p set api_access = true
where exists (select 1 from public.api_keys k where k.user_id = p.id and k.revoked_at is null);
