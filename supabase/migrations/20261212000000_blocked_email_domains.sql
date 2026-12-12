-- Blocks sign-ups from throwaway inboxes, reserved test domains and domains we've had abuse from.
--
-- The check lives in the database because the Supabase anon key is public: anyone can call
-- signInWithOtp directly and skip the app's server action. The server action calls
-- is_email_blocked() first so real people get a clear message instead of a database error.
--
-- Matches the email's domain and every parent domain, so blocking "grokbot.com" also blocks
-- "mail.grokbot.com". To block another domain:
--   insert into public.blocked_email_domains (domain, source) values ('example.org', 'manual');
-- The disposable list is seeded by the next migration.

create table if not exists public.blocked_email_domains (
  domain text primary key check (domain = lower(domain) and domain !~ '^\.|\.$'),
  source text not null default 'manual',
  added_at timestamptz not null default now()
);

alter table public.blocked_email_domains enable row level security;
-- No policies: service role only.

create or replace function public.is_email_blocked(p_email text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  d text := rtrim(lower(split_part(coalesce(p_email, ''), '@', 2)), '.');
  labels text[];
begin
  if d = '' then
    return false;
  end if;
  -- Reserved for testing and documentation (RFC 2606, 6761): no real inbox lives here.
  if d ~ '\.(invalid|test|example|localhost|local|internal)$'
     or d in ('example.com', 'example.net', 'example.org') then
    return true;
  end if;
  labels := string_to_array(d, '.');
  return exists (
    select 1 from public.blocked_email_domains b
    where b.domain in (
      select array_to_string(labels[i:], '.') from generate_subscripts(labels, 1) as i
    )
  );
end;
$$;

revoke all on function public.is_email_blocked(text) from public, anon, authenticated;
grant execute on function public.is_email_blocked(text) to service_role;

create or replace function public.block_disallowed_signup()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.is_email_blocked(new.email) then
    raise exception 'Sign-ups from this email domain are not allowed.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists before_auth_user_created_block on auth.users;
create trigger before_auth_user_created_block
  before insert on auth.users
  for each row execute function public.block_disallowed_signup();

insert into public.blocked_email_domains (domain, source) values
  ('grokbot.com', 'manual'),     -- automated sign-ups (mail.grokbot.com)
  ('mailwal.com', 'manual'),     -- throwaway inbox not yet on the public list
  ('euploading.com', 'manual')   -- security probe, 12 Dec 2026
on conflict (domain) do nothing;
