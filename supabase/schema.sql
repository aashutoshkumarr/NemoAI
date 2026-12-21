-- Nemo AI — Supabase Database Schema
-- Paste this into Supabase Dashboard -> SQL Editor -> New Query -> Run

-- 1. User Financial Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default 'Friend',
  email text,
  currency text not null default 'INR' check (currency in ('INR', 'USD')),
  monthly_income numeric not null default 0,
  fixed_expenses numeric not null default 0,
  total_debt numeric not null default 0,
  current_savings numeric not null default 0,
  primary_goal text not null default 'Emergency Fund',
  onboarding_completed boolean not null default false,
  updated_at timestamptz not null default now()
);

-- 2. Transactions
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  amount numeric not null check (amount >= 0),
  type text not null check (type in ('income', 'expense')),
  category text not null default 'Other',
  date date not null default current_date,
  source text not null default 'manual',
  notes text default '',
  created_at timestamptz not null default now()
);

-- 3. Monthly Budgets
create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null,
  limit_amount numeric not null default 0,
  unique (user_id, category)
);

-- 4. Savings Goals
create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  target numeric not null,
  current numeric not null default 0,
  deadline text default '',
  icon text default 'flag',
  color text default '#14B8A6',
  created_at timestamptz not null default now()
);

-- 5. Reminders
create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  due_date text not null,
  amount numeric not null default 0,
  completed boolean not null default false,
  created_at timestamptz not null default now()
);

-- 6. Chat History
create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  text text not null,
  source text default 'gemini',
  created_at timestamptz not null default now()
);

-- 7. Uploaded Statements Metadata
create table if not exists public.statements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  filename text not null,
  storage_path text,
  imported_count integer not null default 0,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;
alter table public.goals enable row level security;
alter table public.reminders enable row level security;
alter table public.chat_messages enable row level security;
alter table public.statements enable row level security;

-- RLS Policies (users can only read/write their own rows)
create policy "profiles_own" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "transactions_own" on public.transactions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "budgets_own" on public.budgets for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "goals_own" on public.goals for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "reminders_own" on public.reminders for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "chat_messages_own" on public.chat_messages for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "statements_own" on public.statements for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Auto-create profile row on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)));
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Optional Storage Bucket (run in Supabase Dashboard -> Storage -> Create bucket 'statements', Private)
