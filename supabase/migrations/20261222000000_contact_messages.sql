-- Messages sent from the /contact form. Read them in the Supabase table editor.

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  full_name text not null,
  email text not null,
  message text not null,
  consent_to_contact boolean not null
);

create index if not exists contact_messages_created_at_idx on public.contact_messages (created_at desc);

alter table public.contact_messages enable row level security;
-- No policies: service role only.
