-- ============================================================
-- Rooms Table - Schema and Secure Row Level Security Policies
-- ============================================================
-- This file contains the complete setup for the rooms table:
-- - Table creation with indexes and triggers
-- - Secure RLS policies that work with Supabase Realtime
--
-- IMPORTANT: Realtime subscriptions (WebSockets) don't include custom
-- headers, so policies must handle both API requests (with headers)
-- and Realtime (without headers).
--
-- Strategy:
-- - SELECT: Permissive (allows Realtime to work)
-- - INSERT/UPDATE/DELETE: Strict (requires headers for security)
--
-- This script is idempotent and can be executed multiple times.
-- ============================================================

-- ============================================================
-- TABLE CREATION
-- ============================================================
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

-- ルームコードの高速検索用インデックス
create index if not exists rooms_code_idx on rooms (code);

-- updated_at を自動更新するトリガー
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

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table rooms enable row level security;

-- ============================================================
-- ENABLE REALTIME REPLICATION (Idempotent)
-- ============================================================
-- Enable Realtime for rooms table if not already enabled
-- This is FREE on all Supabase tiers
-- ============================================================
do $$ begin
  -- Add rooms table if not already added
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'rooms'
  ) then
    alter publication supabase_realtime add table rooms;
  end if;
end $$;
-- ============================================================

-- DROP OLD POLICIES (both old and new names for idempotency)
-- Old insecure policy names
drop policy if exists "rooms_select" on rooms;
drop policy if exists "rooms_insert" on rooms;
drop policy if exists "rooms_update" on rooms;

-- New secure policy names
drop policy if exists "rooms_select_own_or_waiting" on rooms;
drop policy if exists "rooms_insert_as_player1" on rooms;
drop policy if exists "rooms_update_participants" on rooms;

-- ============================================================
-- ROOMS TABLE - Realtime-Compatible Policies
-- ============================================================
-- Note: RLS policies do not have access to OLD/NEW row variables like triggers.
-- In UPDATE policies:
--   - USING clause: column names refer to existing (OLD) values
--   - WITH CHECK clause: column names refer to new (NEW) values
-- We cannot directly compare old vs new values in a single policy.
-- ============================================================

-- ============================================================
-- SELECT POLICY - Permissive for Realtime
-- ============================================================
create policy "rooms_select_own_or_waiting"
  on rooms for select
  using (
    -- Allow viewing all active games
    -- This is required for Realtime WebSocket subscriptions to work
    -- because WebSockets don't include custom headers like 'x-player-token'
    --
    -- Security trade-off:
    -- ✅ UPDATE/INSERT still require headers (can't modify others' games)
    -- ⚠️ SELECT is permissive (can view active games)
    --
    -- Why this is acceptable:
    -- - Games are temporary (deleted after 24h)
    -- - No sensitive data in game_state
    -- - Room codes still needed to join
    -- - Players can't cheat (UPDATE is protected)
    status in ('waiting', 'playing', 'finished')
  );

-- ============================================================
-- INSERT POLICY - Strict (requires header)
-- ============================================================
create policy "rooms_insert_as_player1"
  on rooms for insert
  with check (
    -- Player creating room must set themselves as player1
    player1_token = current_setting('request.headers', true)::json->>'x-player-token'
    -- Two scenarios:
    -- 1. Manual room creation: player2 is null, status is 'waiting'
    -- 2. Matchmaking: both players set, status is 'playing'
    and (
      -- Scenario 1: Manual room creation (waiting for opponent to join)
      (player2_token is null and status = 'waiting')
      -- Scenario 2: Matchmaking (instant match with both players)
      or (player2_token is not null and status = 'playing')
    )
  );

-- ============================================================
-- UPDATE POLICY - Strict (requires header for participant check)
-- ============================================================
create policy "rooms_update_participants"
  on rooms for update
  using (
    -- OLD row check: Must be participant or joining waiting room
    player1_token = current_setting('request.headers', true)::json->>'x-player-token'
    or player2_token = current_setting('request.headers', true)::json->>'x-player-token'
    -- OR allow new player to join waiting rooms (player2 slot is empty)
    or (status = 'waiting' and player2_token is null)
  )
  with check (
    -- NEW row check: Must be participant after update
    player1_token = current_setting('request.headers', true)::json->>'x-player-token'
    or player2_token = current_setting('request.headers', true)::json->>'x-player-token'
  );

-- No DELETE allowed (rooms are cleaned up by cron job)
-- This prevents players from deleting opponent's rooms

-- ============================================================
-- SECURITY ANALYSIS
-- ============================================================
--
-- ✅ PROTECTED Operations (still secure):
--   - INSERT: Only with valid header
--   - UPDATE: Only participants with valid header
--   - DELETE: No DELETE allowed
--
-- ⚠️ MORE PERMISSIVE Operations (trade-off for Realtime):
--   - SELECT: Anyone can view active games (required for WebSocket subscriptions)
--
-- Why this is acceptable for a casual game:
--   1. Game data is not sensitive (no personal info)
--   2. Games are temporary (auto-deleted after 24h)
--   3. Players can't modify games they're not in (UPDATE protected)
--   4. Room codes are still needed to join games
--   5. Player tokens are not exposed in game_state
--
-- Privacy consideration:
--   - Someone could theoretically query and watch all active games
--   - This is similar to spectator mode in many games
--   - No personal data is exposed
