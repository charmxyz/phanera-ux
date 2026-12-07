-- Top-up credits: one-off packs that Startup subscribers buy through Stripe Checkout.
-- Unlike the monthly allowance (and manual credits in public.usage), they never expire.
--   purchase: positive quantity, one row per Checkout Session (unique, so the webhook and the
--             return page can both record it without adding the credits twice)
--   spend:    negative quantity, tied to the test it paid for; deleted again if that test is refunded
-- Balance = sum(quantity). Only trusted server code (service role) writes here.
create table if not exists public.topup_credits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  test_id uuid references public.tests (id) on delete set null,
  quantity integer not null check (quantity <> 0),
  stripe_checkout_session_id text unique,
  amount_paid integer, -- minor units (pence)
  currency text,
  created_at timestamptz not null default now()
);
create index if not exists topup_credits_user_idx on public.topup_credits (user_id, created_at desc);
create index if not exists topup_credits_test_idx on public.topup_credits (test_id);

alter table public.topup_credits enable row level security;
create policy "own topup credits" on public.topup_credits for select to authenticated using (user_id = (select auth.uid()));
