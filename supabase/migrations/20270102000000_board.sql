-- The board: a kanban for working through findings (/dashboard/board).
--
-- Each account has one board. Its columns (To do, In progress, Done) are created on the first visit, and
-- every finding gets a card. People can add their own columns, cards and fields.
-- Same security model as the other tables: signed-in users can read their own rows, and only
-- trusted server code writes. Safe to run more than once.

create table if not exists public.board_columns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  -- 'todo', 'in_progress' or 'done' for the starting columns, null for added ones. Unique, so two
  -- first visits at once can't create them twice.
  key text,
  name text not null,
  position double precision not null,
  -- Cards in this column count as finished.
  is_done boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, key),
  unique (id, user_id)
);
create index if not exists board_columns_user_idx on public.board_columns (user_id, position);

-- Fields people add themselves. They show on every card; the values are in board_cards.props.
create table if not exists public.board_fields (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  type text not null check (type in ('text', 'number', 'date', 'checkbox', 'url')),
  position double precision not null,
  created_at timestamptz not null default now()
);
create index if not exists board_fields_user_idx on public.board_fields (user_id, position);

create table if not exists public.board_cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  column_id uuid not null,
  -- Null for cards people add themselves. Unique, so a finding is never on the board twice.
  finding_id uuid unique references public.findings (id) on delete set null,
  website_id uuid references public.websites (id) on delete set null,
  title text not null,
  notes text not null default '',
  priority text not null default 'none' check (priority in ('urgent', 'high', 'medium', 'low', 'none')),
  owner text,
  due_date date,
  labels text[] not null default '{}',
  -- { "<board_fields.id>": value }
  props jsonb not null default '{}'::jsonb,
  position double precision not null,
  completed_at timestamptz,
  -- Set when a finding's card is removed: the row stays, so the finding isn't added again.
  removed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- A card's column always belongs to the same account.
  foreign key (column_id, user_id) references public.board_columns (id, user_id)
);
create index if not exists board_cards_user_idx on public.board_cards (user_id, column_id, position);

alter table public.board_columns enable row level security;
alter table public.board_fields enable row level security;
alter table public.board_cards enable row level security;

drop policy if exists "own board columns" on public.board_columns;
create policy "own board columns" on public.board_columns for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "own board fields" on public.board_fields;
create policy "own board fields" on public.board_fields for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "own board cards" on public.board_cards;
create policy "own board cards" on public.board_cards for select to authenticated using (user_id = (select auth.uid()));

-- Tell the Data API about the new tables straight away.
notify pgrst, 'reload schema';
