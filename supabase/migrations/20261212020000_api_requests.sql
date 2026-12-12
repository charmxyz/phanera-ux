-- A log of /api/v1 requests, for security and support: who called what, when, from where,
-- and what they got back. Requests with a missing, wrong or revoked key are logged too,
-- with the first characters of the key they sent (the same prefix api_keys shows).
-- Rows older than 90 days are deleted by the app as it writes (see src/lib/api/log.ts).
-- Request and response bodies are not stored.

create table if not exists public.api_requests (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  key_id uuid references public.api_keys (id) on delete set null,
  user_id uuid references public.profiles (id) on delete set null,
  key_prefix text,
  method text not null,
  path text not null,
  status integer not null,
  duration_ms integer,
  ip text,
  user_agent text
);

create index if not exists api_requests_created_at_idx on public.api_requests (created_at desc);
create index if not exists api_requests_user_idx on public.api_requests (user_id, created_at desc);

alter table public.api_requests enable row level security;
-- No policies: service role only.
