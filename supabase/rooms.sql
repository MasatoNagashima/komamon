-- IMPORTANT: Realtime subscriptions (WebSockets) don't include custom
-- headers, so policies must handle both API requests (with headers)
-- and Realtime (without headers).
--
-- Strategy:
-- - SELECT: Permissive (allows Realtime to work)
-- - INSERT/UPDATE/DELETE: Strict (requires headers for security)
create table if not exists rooms (
  id             uuid        primary key default gen_random_uuid(),
  code           char(4)     not null unique,
  player1_token  text        not null,
  player2_token  text,
  game_state     jsonb       not null,
  status         text        not null default 'waiting'
                             check (status in ('waiting','playing','finished')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists rooms_code_idx on rooms (code);

create or replace function touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists rooms_updated_at on rooms;
create trigger rooms_updated_at
  before update on rooms
  for each row execute procedure touch_updated_at();

alter table rooms enable row level security;

do $$ begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'rooms'
  ) then
    alter publication supabase_realtime add table rooms;
  end if;
end $$;

drop policy if exists "rooms_select" on rooms;
drop policy if exists "rooms_insert" on rooms;
drop policy if exists "rooms_update" on rooms;
drop policy if exists "rooms_select_own_or_waiting" on rooms;
drop policy if exists "rooms_insert_as_player1" on rooms;
drop policy if exists "rooms_update_participants" on rooms;

-- Note: RLS policies do not have access to OLD/NEW row variables like triggers.
-- In UPDATE policies:
--   - USING clause: column names refer to existing (OLD) values
--   - WITH CHECK clause: column names refer to new (NEW) values

-- SELECT POLICY - Permissive for Realtime
-- Required for Realtime WebSocket subscriptions to work
-- Security trade-off: SELECT is permissive but UPDATE/INSERT require headers
create policy "rooms_select_own_or_waiting"
  on rooms for select
  using (status in ('waiting', 'playing', 'finished'));

-- INSERT POLICY - Strict (requires header)
-- Player creating room must set themselves as player1
-- Scenario 1: Manual room creation (player2 is null, status is 'waiting')
-- Scenario 2: Matchmaking (both players set, status is 'playing')
create policy "rooms_insert_as_player1"
  on rooms for insert
  with check (
    player1_token = current_setting('request.headers', true)::json->>'x-player-token'
    and (
      (player2_token is null and status = 'waiting')
      or (player2_token is not null and status = 'playing')
    )
  );

-- UPDATE POLICY - Strict (requires header for participant check)
create policy "rooms_update_participants"
  on rooms for update
  using (
    player1_token = current_setting('request.headers', true)::json->>'x-player-token'
    or player2_token = current_setting('request.headers', true)::json->>'x-player-token'
    or (status = 'waiting' and player2_token is null)
  )
  with check (
    player1_token = current_setting('request.headers', true)::json->>'x-player-token'
    or player2_token = current_setting('request.headers', true)::json->>'x-player-token'
  );

-- No DELETE allowed - rooms are cleaned up by cron job to prevent players from deleting opponent's rooms
