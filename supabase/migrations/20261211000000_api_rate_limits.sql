-- Per-key rate limits for /api/v1.
--
-- Each key allows a number of requests per minute (30 unless its owner raises it in Settings).
-- Requests are counted in fixed one-minute windows, one row per key per window. Only the
-- current window is kept: the first request of a new window deletes the key's older rows.

alter table public.api_keys
  add column if not exists rate_limit_per_minute integer not null default 30
  check (rate_limit_per_minute between 1 and 300);

create table if not exists public.api_rate_limits (
  key_id uuid not null references public.api_keys (id) on delete cascade,
  window_start timestamptz not null,
  requests integer not null default 0,
  primary key (key_id, window_start)
);

alter table public.api_rate_limits enable row level security;
-- api_rate_limits intentionally has no policies: service role only.

-- Counts one request for a key and returns the count so far this minute, the key's limit and
-- when the window resets. Returns no row for an unknown key. Atomic, so parallel requests
-- are all counted.
create or replace function public.api_rate_limit_hit(p_key_id uuid)
returns table (used integer, max_per_minute integer, resets_at timestamptz)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  w timestamptz := date_trunc('minute', now());
  n integer;
  lim integer;
begin
  select k.rate_limit_per_minute into lim from public.api_keys k where k.id = p_key_id;
  if lim is null then
    return;
  end if;

  insert into public.api_rate_limits as r (key_id, window_start, requests)
  values (p_key_id, w, 1)
  on conflict (key_id, window_start) do update set requests = r.requests + 1
  returning r.requests into n;

  if n = 1 then
    delete from public.api_rate_limits r where r.key_id = p_key_id and r.window_start < w;
  end if;

  return query select n, lim, w + interval '1 minute';
end;
$$;

-- Functions in public are callable by anyone through the Data API unless revoked.
revoke all on function public.api_rate_limit_hit(uuid) from public, anon, authenticated;
grant execute on function public.api_rate_limit_hit(uuid) to service_role;
