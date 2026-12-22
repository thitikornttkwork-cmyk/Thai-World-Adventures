-- Thai World Adventures: online profiles and cloud progress
-- Run this in Supabase SQL Editor for a NEW project dedicated to this game.

create table if not exists public.game_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'นักผจญภัย',
  profile jsonb not null default '{}'::jsonb,
  completed text[] not null default '{}',
  updated_at timestamptz not null default now()
);

alter table public.game_profiles enable row level security;

drop policy if exists "Players can read their own game profile" on public.game_profiles;
create policy "Players can read their own game profile"
  on public.game_profiles for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Players can create their own game profile" on public.game_profiles;
create policy "Players can create their own game profile"
  on public.game_profiles for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Players can update their own game profile" on public.game_profiles;
create policy "Players can update their own game profile"
  on public.game_profiles for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, update on public.game_profiles to authenticated;
