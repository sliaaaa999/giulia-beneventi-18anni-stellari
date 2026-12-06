-- La galassia del diciottesimo: classifica condivisa, partite, costellazioni.
-- Script idempotente: puo essere applicato piu volte senza perdere dati.

-- ---------------------------------------------------------------- tabelle ---

create table if not exists public.galaxy_players (
  id uuid primary key default gen_random_uuid(),
  nickname text not null,
  best_score integer not null default 0,
  missions_completed integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists galaxy_players_nickname_unique
  on public.galaxy_players (lower(nickname));

create table if not exists public.galaxy_games (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.galaxy_players(id) on delete cascade,
  score integer not null default 0,
  stars_collected integer not null default 0,
  client_token uuid,
  duration_seconds integer not null default 30,
  created_at timestamptz not null default now()
);

create unique index if not exists galaxy_games_client_token_unique
  on public.galaxy_games (client_token) where client_token is not null;

create index if not exists galaxy_games_player_idx
  on public.galaxy_games (player_id, created_at desc);

create table if not exists public.galaxy_constellations (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null unique references public.galaxy_players(id) on delete cascade,
  nickname text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.galaxy_settings (
  id integer primary key default 1 check (id = 1),
  duration_seconds integer not null default 30,
  effect_level text not null default 'full',
  updated_at timestamptz not null default now()
);

create table if not exists public.galaxy_admin (
  id integer primary key default 1 check (id = 1),
  passcode text not null
);

insert into public.galaxy_settings (id) values (1) on conflict (id) do nothing;

-- Passcode iniziale dell'area riservata: Stellare2027 (si puo cambiare qui).
insert into public.galaxy_admin (id, passcode)
values (1, 'Stellare2027')
on conflict (id) do nothing;

-- -------------------------------------------------------------------- RLS ---

alter table public.galaxy_players enable row level security;
alter table public.galaxy_games enable row level security;
alter table public.galaxy_constellations enable row level security;
alter table public.galaxy_settings enable row level security;
alter table public.galaxy_admin enable row level security;

grant select on public.galaxy_players to anon, authenticated;
grant select on public.galaxy_games to anon, authenticated;
grant select on public.galaxy_constellations to anon, authenticated;
grant select on public.galaxy_settings to anon, authenticated;
revoke all on public.galaxy_admin from anon, authenticated;

drop policy if exists "Public can read players" on public.galaxy_players;
create policy "Public can read players" on public.galaxy_players
  for select to anon, authenticated using (true);

drop policy if exists "Public can read games" on public.galaxy_games;
create policy "Public can read games" on public.galaxy_games
  for select to anon, authenticated using (true);

drop policy if exists "Public can read constellations" on public.galaxy_constellations;
create policy "Public can read constellations" on public.galaxy_constellations
  for select to anon, authenticated using (true);

drop policy if exists "Public can read settings" on public.galaxy_settings;
create policy "Public can read settings" on public.galaxy_settings
  for select to anon, authenticated using (true);

-- --------------------------------------------------------------- viste -------

create or replace view public.galaxy_leaderboard
with (security_invoker = true) as
select
  p.id,
  p.nickname,
  p.best_score,
  p.missions_completed,
  p.created_at,
  p.updated_at,
  (select max(g.created_at) from public.galaxy_games g where g.player_id = p.id) as last_played_at
from public.galaxy_players p;

grant select on public.galaxy_leaderboard to anon, authenticated;

-- ------------------------------------------------------------- utility ------

create or replace function public.galaxy_clean_nickname(p text)
returns text
language plpgsql
immutable
as $$
declare
  v text;
begin
  v := btrim(regexp_replace(coalesce(p, ''), '\s+', ' ', 'g'));
  if char_length(v) < 2 or char_length(v) > 24 then
    return null;
  end if;
  if v !~ '^[A-Za-zÀ-ÖØ-öø-ÿĀ-ž0-9 ._''-]+$' then
    return null;
  end if;
  if v !~ '[A-Za-zÀ-ÖØ-öø-ÿĀ-ž]' then
    return null;
  end if;
  return v;
end;
$$;

create or replace function public.galaxy_admin_ok(p_passcode text)
returns boolean
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_pass text;
begin
  select passcode into v_pass from public.galaxy_admin where id = 1;
  if v_pass is null or p_passcode is null then
    return false;
  end if;
  return v_pass = p_passcode;
end;
$$;

-- --------------------------------------------------------- lettura pubblica --

create or replace function public.galaxy_check_nickname(p_nickname text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_nick text := public.galaxy_clean_nickname(p_nickname);
  v_best integer;
begin
  if v_nick is null then
    return jsonb_build_object('ok', false, 'error', 'nickname_non_valido');
  end if;
  select best_score into v_best
    from public.galaxy_players
   where lower(nickname) = lower(v_nick);
  return jsonb_build_object(
    'ok', true,
    'nickname', v_nick,
    'available', v_best is null,
    'best_score', coalesce(v_best, 0)
  );
end;
$$;

-- ------------------------------------------------------- registrazione partita

create or replace function public.galaxy_submit_game(
  p_nickname text,
  p_score integer,
  p_stars integer,
  p_duration integer,
  p_token uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_nick text := public.galaxy_clean_nickname(p_nickname);
  v_player public.galaxy_players;
  v_max_stars integer;
  v_last timestamptz;
  v_new_record boolean := false;
begin
  if v_nick is null then
    return jsonb_build_object('ok', false, 'error', 'nickname_non_valido');
  end if;
  if p_duration is null or p_duration < 10 or p_duration > 300 then
    return jsonb_build_object('ok', false, 'error', 'durata_non_valida');
  end if;
  if p_score is null or p_score < 0 or p_stars is null or p_stars < 0 then
    return jsonb_build_object('ok', false, 'error', 'punteggio_non_valido');
  end if;
  -- Limiti fisici: una stella ogni ~0.3s e massimo 25 punti per stella.
  v_max_stars := ceil(p_duration / 0.30)::integer + 6;
  if p_stars > v_max_stars or p_score > p_stars * 25 then
    return jsonb_build_object('ok', false, 'error', 'punteggio_non_valido');
  end if;
  if p_token is null then
    return jsonb_build_object('ok', false, 'error', 'token_mancante');
  end if;

  select * into v_player
    from public.galaxy_players
   where lower(nickname) = lower(v_nick);

  -- Stesso invio ripetuto: si restituisce lo stato, senza scrivere due volte.
  if exists (select 1 from public.galaxy_games where client_token = p_token) then
    return jsonb_build_object(
      'ok', true,
      'duplicate', true,
      'nickname', v_nick,
      'best_score', coalesce(v_player.best_score, 0),
      'missions_completed', coalesce(v_player.missions_completed, 0),
      'new_record', false
    );
  end if;

  -- Anti-flood: al massimo una partita ogni 2 secondi per giocatore.
  if v_player.id is not null then
    select max(created_at) into v_last
      from public.galaxy_games where player_id = v_player.id;
    if v_last is not null and v_last > now() - interval '2 seconds' then
      return jsonb_build_object('ok', false, 'error', 'troppo_veloce');
    end if;
  end if;

  if v_player.id is null then
    begin
      insert into public.galaxy_players (nickname) values (v_nick) returning * into v_player;
    exception when unique_violation then
      select * into v_player from public.galaxy_players where lower(nickname) = lower(v_nick);
    end;
  end if;

  insert into public.galaxy_games (player_id, score, stars_collected, client_token, duration_seconds)
  values (v_player.id, p_score, p_stars, p_token, p_duration);

  v_new_record := p_score > v_player.best_score;

  update public.galaxy_players
     set best_score = greatest(best_score, p_score),
         missions_completed = missions_completed + 1,
         updated_at = now()
   where id = v_player.id
   returning * into v_player;

  insert into public.galaxy_constellations (player_id, nickname)
  values (v_player.id, v_player.nickname)
  on conflict (player_id) do nothing;

  return jsonb_build_object(
    'ok', true,
    'duplicate', false,
    'player_id', v_player.id,
    'nickname', v_player.nickname,
    'best_score', v_player.best_score,
    'missions_completed', v_player.missions_completed,
    'new_record', v_new_record
  );
end;
$$;

create or replace function public.galaxy_add_star(p_nickname text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_nick text := public.galaxy_clean_nickname(p_nickname);
  v_player public.galaxy_players;
begin
  if v_nick is null then
    return jsonb_build_object('ok', false, 'error', 'nickname_non_valido');
  end if;

  select * into v_player
    from public.galaxy_players
   where lower(nickname) = lower(v_nick);

  if v_player.id is null then
    begin
      insert into public.galaxy_players (nickname) values (v_nick) returning * into v_player;
    exception when unique_violation then
      select * into v_player from public.galaxy_players where lower(nickname) = lower(v_nick);
    end;
  end if;

  insert into public.galaxy_constellations (player_id, nickname)
  values (v_player.id, v_player.nickname)
  on conflict (player_id) do nothing;

  return jsonb_build_object('ok', true, 'nickname', v_player.nickname, 'player_id', v_player.id);
end;
$$;

-- ------------------------------------------------------------------ admin ---

create or replace function public.galaxy_admin_check(p_passcode text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select public.galaxy_admin_ok(p_passcode);
$$;

create or replace function public.galaxy_admin_update(
  p_passcode text,
  p_duration integer,
  p_effect text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.galaxy_admin_ok(p_passcode) then
    return jsonb_build_object('ok', false, 'error', 'non_autorizzato');
  end if;
  if p_duration is not null and (p_duration < 10 or p_duration > 300) then
    return jsonb_build_object('ok', false, 'error', 'durata_non_valida');
  end if;
  if p_effect is not null and p_effect not in ('soft', 'full', 'max') then
    return jsonb_build_object('ok', false, 'error', 'effetti_non_validi');
  end if;

  update public.galaxy_settings
     set duration_seconds = coalesce(p_duration, duration_seconds),
         effect_level = coalesce(p_effect, effect_level),
         updated_at = now()
   where id = 1;

  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.galaxy_admin_delete_player(
  p_passcode text,
  p_player_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.galaxy_admin_ok(p_passcode) then
    return jsonb_build_object('ok', false, 'error', 'non_autorizzato');
  end if;
  delete from public.galaxy_players where id = p_player_id;
  return jsonb_build_object('ok', true);
end;
$$;

-- ------------------------------------------------------------ permissions ---

revoke all on function public.galaxy_clean_nickname(text) from anon, authenticated;
revoke all on function public.galaxy_admin_ok(text) from anon, authenticated;
revoke all on function public.galaxy_submit_game(text, integer, integer, integer, uuid) from anon, authenticated;
revoke all on function public.galaxy_add_star(text) from anon, authenticated;
revoke all on function public.galaxy_check_nickname(text) from anon, authenticated;
revoke all on function public.galaxy_admin_check(text) from anon, authenticated;
revoke all on function public.galaxy_admin_update(text, integer, text) from anon, authenticated;
revoke all on function public.galaxy_admin_delete_player(text, uuid) from anon, authenticated;

grant execute on function public.galaxy_check_nickname(text) to anon, authenticated;
grant execute on function public.galaxy_submit_game(text, integer, integer, integer, uuid) to anon, authenticated;
grant execute on function public.galaxy_add_star(text) to anon, authenticated;
grant execute on function public.galaxy_admin_check(text) to anon, authenticated;
grant execute on function public.galaxy_admin_update(text, integer, text) to anon, authenticated;
grant execute on function public.galaxy_admin_delete_player(text, uuid) to anon, authenticated;
