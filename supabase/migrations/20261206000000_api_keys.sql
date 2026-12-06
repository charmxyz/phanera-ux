-- API keys let outside apps (first: the Phanera app for Jira) call /api/v1 on a user's behalf.
-- Only a SHA-256 hash of each key is stored; the key itself is shown once, when it is created.
-- Revoking sets revoked_at, so a revoked key stops working at once and stays listed for the record.
-- Service role only: keys are created, listed and checked by trusted server code, so no RLS policies.
create table if not exists public.api_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  key_hash text not null unique,
  key_prefix text not null,
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);
create index if not exists api_keys_user_idx on public.api_keys (user_id, created_at desc);

alter table public.api_keys enable row level security;
-- api_keys intentionally has no policies: service role only.
