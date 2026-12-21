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

-- ===== App Store requirements: offensive-name filter, player reports, in-app account deletion =====

-- Names: block offensive words, also when spelled with digits or separators (f.u_c-k, sh1t).
-- Keep this list in step with src/names.js.
create or replace function public.pb_name_ok(n text) returns boolean
language sql immutable set search_path = '' as $$
  select not exists (
    select 1 from unnest(array[
      'fuck','fuk','fck','shit','bitch','btch','cunt','dick','cock','pussy','penis','vagina','boob','tits','titty',
      'slut','whore','fag','nigger','nigga','nigg','chink','kike','gook','wetback','tranny','retard',
      'rapist','nazi','hitler','kkk','porn','jizz','dildo','horny','milf','bastard',
      'asshole','twat','wank','prick','bollock','molest','pedophile','paedo','incest','killyourself','suicide',
      'terrorist','heil','dyke','negro','beaner','raghead','towelhead','skank','douche','sexy'
    ]) as w
    where translate(regexp_replace(lower(n), '[ _.-]', '', 'g'), '013457@$', 'oieastas') like '%' || w || '%'
  );
$$;
alter table public.pb_players drop constraint if exists pb_players_name_clean;
alter table public.pb_players add constraint pb_players_name_clean check (public.pb_name_ok(name));

-- Reports: a player can report another (once each). Nobody can read reports through the API.
create table if not exists public.pb_reports (
  id bigint generated always as identity primary key,
  reporter uuid not null default auth.uid() references auth.users(id) on delete cascade,
  reported uuid not null references public.pb_players(id) on delete cascade,
  reason text not null check (reason in ('name','cheating','quitting','other')),
  note text check (char_length(note) <= 300),
  created_at timestamptz not null default now(),
  unique (reporter, reported),
  check (reporter <> reported)
);
alter table public.pb_reports enable row level security;
create policy "pb player files own reports" on public.pb_reports for insert to authenticated with check ((select auth.uid()) = reporter);
revoke all on public.pb_reports from anon, authenticated;
grant insert (reported, reason, note) on public.pb_reports to authenticated;

-- three different players reporting someone hides them from leaderboards until reviewed
alter table public.pb_players add column if not exists flagged boolean not null default false;
create or replace function public.pb_flag_reported() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.pb_reports where reported = new.reported) >= 3 then
    update public.pb_players set flagged = true where id = new.reported;
  end if;
  return new;
end $$;
drop trigger if exists pb_reports_flag on public.pb_reports;
create trigger pb_reports_flag after insert on public.pb_reports for each row execute function public.pb_flag_reported();
revoke execute on function public.pb_flag_reported() from public, anon, authenticated;

-- Delete my account (Apple guideline 5.1.1(v)). Removes the player's game data. The sign-in itself is
-- removed only for the game's guest accounts, so another app's account in this project is never deleted here.
create or replace function public.pb_delete_me() returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not signed in'; end if;
  delete from public.pb_reports where reporter = uid or reported = uid;
  delete from public.pb_saves where player_id = uid;
  delete from public.pb_players where id = uid;
  delete from auth.users where id = uid and is_anonymous;
end $$;
revoke execute on function public.pb_delete_me() from public, anon;
grant execute on function public.pb_delete_me() to authenticated;
