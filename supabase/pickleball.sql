-- Pickleball Showdown on Supabase (applied to the Plumb CA project as migration
-- "pickleball_showdown_players_saves"). All tables are prefixed pb_ so they stay
-- apart from Plumb's own tables. Requires Auth > Anonymous sign-ins to be ON.

create table public.pb_players (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 3 and 16 and name ~ '^[A-Za-z0-9 _.-]+$'),
  avatar text not null default 'pro' check (char_length(avatar) <= 16),
  career_beaten smallint not null default 0 check (career_beaten between 0 and 8),
  drill_stars smallint not null default 0 check (drill_stars between 0 and 15),
  cpu_wins integer not null default 0 check (cpu_wins >= 0),
  cpu_losses integer not null default 0 check (cpu_losses >= 0),
  rating integer not null default 1200,          -- online rating: match server only
  ranked_wins integer not null default 0,
  ranked_losses integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index pb_players_name_lower on public.pb_players (lower(name));
create index pb_players_career on public.pb_players (career_beaten desc, drill_stars desc);
create index pb_players_rating on public.pb_players (rating desc);

create table public.pb_saves (
  player_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb check (pg_column_size(data) < 16384),
  updated_at timestamptz not null default now()
);

alter table public.pb_players enable row level security;
alter table public.pb_saves enable row level security;
create policy "pb players are public" on public.pb_players for select to anon, authenticated using (true);
create policy "pb player creates own row" on public.pb_players for insert to authenticated with check ((select auth.uid()) = id);
create policy "pb player updates own row" on public.pb_players for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "pb save owner reads" on public.pb_saves for select to authenticated using ((select auth.uid()) = player_id);
create policy "pb save owner writes" on public.pb_saves for insert to authenticated with check ((select auth.uid()) = player_id);
create policy "pb save owner updates" on public.pb_saves for update to authenticated using ((select auth.uid()) = player_id) with check ((select auth.uid()) = player_id);

revoke all on public.pb_players from anon, authenticated;
grant select on public.pb_players to anon, authenticated;
grant insert (id, name, avatar, career_beaten, drill_stars, cpu_wins, cpu_losses) on public.pb_players to authenticated;
grant update (name, avatar, career_beaten, drill_stars, cpu_wins, cpu_losses, updated_at) on public.pb_players to authenticated;
revoke all on public.pb_saves from anon, authenticated;
grant select, insert, update on public.pb_saves to authenticated;

create or replace function public.pb_touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
create trigger pb_players_touch before update on public.pb_players for each row execute function public.pb_touch();
create trigger pb_saves_touch before update on public.pb_saves for each row execute function public.pb_touch();

-- ranked seasons (match server writes these with the service role)
alter table public.pb_players add column if not exists season text not null default '';
alter table public.pb_players add column if not exists best_rating integer not null default 1200;
create index if not exists pb_players_season_rating on public.pb_players (season, rating desc);
