-- MarketMind AI — Supabase schema
-- Run in Supabase: your project → SQL Editor → New query → paste this whole
-- file → Run. User accounts themselves are handled automatically by
-- Supabase Auth (the built-in auth.users table) — this just adds the two
-- tables the app needs on top of that, plus the security rules that make
-- sure each person can only ever see and edit their own data.

create extension if not exists "pgcrypto";

-- Each row = one ticker one user is watching.
create table if not exists public.watchlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  ticker text not null,
  created_at timestamptz not null default now(),
  unique (user_id, ticker)
);

-- Each row = one holding in one user's portfolio.
create table if not exists public.portfolio_holdings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  ticker text not null,
  name text,
  sector text,
  shares numeric not null check (shares > 0),
  avg_cost numeric not null check (avg_cost >= 0),
  created_at timestamptz not null default now()
);

-- Row Level Security: without this, ANY signed-in user could read or edit
-- everyone else's data through the public anon key. This is the piece that
-- makes it safe for that key to be public in the frontend code.
alter table public.watchlist enable row level security;
alter table public.portfolio_holdings enable row level security;

-- Policies dropped-then-created so this whole script is safe to re-run
-- (Postgres has no CREATE POLICY IF NOT EXISTS, unlike CREATE TABLE).
drop policy if exists "select own watchlist" on public.watchlist;
create policy "select own watchlist" on public.watchlist
  for select using (auth.uid() = user_id);
drop policy if exists "insert own watchlist" on public.watchlist;
create policy "insert own watchlist" on public.watchlist
  for insert with check (auth.uid() = user_id);
drop policy if exists "delete own watchlist" on public.watchlist;
create policy "delete own watchlist" on public.watchlist
  for delete using (auth.uid() = user_id);

drop policy if exists "select own holdings" on public.portfolio_holdings;
create policy "select own holdings" on public.portfolio_holdings
  for select using (auth.uid() = user_id);
drop policy if exists "insert own holdings" on public.portfolio_holdings;
create policy "insert own holdings" on public.portfolio_holdings
  for insert with check (auth.uid() = user_id);
drop policy if exists "update own holdings" on public.portfolio_holdings;
create policy "update own holdings" on public.portfolio_holdings
  for update using (auth.uid() = user_id);
drop policy if exists "delete own holdings" on public.portfolio_holdings;
create policy "delete own holdings" on public.portfolio_holdings
  for delete using (auth.uid() = user_id);
