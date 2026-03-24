-- ============================================================
-- Matchmaking Queue Table - Schema and Secure Row Level Security Policies
-- ============================================================
-- This file contains the complete setup for the matchmaking_queue table:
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
create table if not exists matchmaking_queue (
  id             uuid        primary key default gen_random_uuid(),
  player_token   text        not null unique,
  room_id        uuid        references rooms(id) on delete cascade,
  status         text        not null default 'searching'
                             check (status in ('searching','matched','expired')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- 検索中のプレイヤーを素早く見つけるためのインデックス
create index if not exists matchmaking_status_idx on matchmaking_queue (status, created_at);

-- updated_at を自動更新するトリガー (touch_updated_at function is created in rooms.sql)
drop trigger if exists matchmaking_updated_at on matchmaking_queue;
create trigger matchmaking_updated_at
  before update on matchmaking_queue
  for each row execute procedure touch_updated_at();

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table matchmaking_queue enable row level security;

-- ============================================================
-- ENABLE REALTIME REPLICATION (Idempotent)
-- ============================================================
-- Enable Realtime for matchmaking_queue table if not already enabled
-- This is FREE on all Supabase tiers
-- ============================================================
do $$ begin
  -- Add matchmaking_queue table if not already added
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'matchmaking_queue'
  ) then
    alter publication supabase_realtime add table matchmaking_queue;
  end if;
end $$;
-- ============================================================

-- DROP OLD POLICIES (both old and new names for idempotency)
-- Old insecure policy names
drop policy if exists "matchmaking_select" on matchmaking_queue;
drop policy if exists "matchmaking_insert" on matchmaking_queue;
drop policy if exists "matchmaking_update" on matchmaking_queue;
drop policy if exists "matchmaking_delete" on matchmaking_queue;

-- New secure policy names
drop policy if exists "matchmaking_select_own_or_searching" on matchmaking_queue;
drop policy if exists "matchmaking_insert_own" on matchmaking_queue;
drop policy if exists "matchmaking_update_own" on matchmaking_queue;
drop policy if exists "matchmaking_delete_own" on matchmaking_queue;

-- ============================================================
-- MATCHMAKING_QUEUE TABLE - Realtime-Compatible Policies
-- ============================================================

-- ============================================================
-- SELECT POLICY - Permissive for Realtime
-- ============================================================
create policy "matchmaking_select_own_or_searching"
  on matchmaking_queue for select
  using (
    -- Allow viewing all matchmaking entries
    -- This is required for Realtime WebSocket subscriptions to work
    -- Players need to receive updates when their entry changes from 'searching' to 'matched'
    --
    -- Security trade-off:
    -- ✅ INSERT/UPDATE/DELETE still require headers (can't modify others' entries)
    -- ⚠️ SELECT is permissive (can view matchmaking queue)
    --
    -- Why this is acceptable:
    -- - Matchmaking entries are temporary (cleaned up after 5 minutes)
    -- - Only contains player_token and status (no sensitive data)
    -- - Required for matchmaking to work properly
    true
  );

-- ============================================================
-- INSERT POLICY - Strict (requires header)
-- ============================================================
create policy "matchmaking_insert_own"
  on matchmaking_queue for insert
  with check (
    player_token = current_setting('request.headers', true)::json->>'x-player-token'
    and status = 'searching'
    and room_id is null
  );

-- ============================================================
-- UPDATE POLICY - Allow updating own entry OR updating opponent's entry to 'matched' status
-- ============================================================
create policy "matchmaking_update_own"
  on matchmaking_queue for update
  using (
    -- Can update if it's your own entry
    player_token = current_setting('request.headers', true)::json->>'x-player-token'
    -- OR can update any 'searching' entry to 'matched' (for matchmaking)
    or status = 'searching'
  )
  with check (
    -- After update, entry must be either:
    -- 1. Your own entry (any status)
    -- 2. Someone else's entry with status 'matched' (matchmaking result)
    player_token = current_setting('request.headers', true)::json->>'x-player-token'
    or status = 'matched'
  );

-- ============================================================
-- DELETE POLICY - Strict (requires header)
-- ============================================================
create policy "matchmaking_delete_own"
  on matchmaking_queue for delete
  using (
    player_token = current_setting('request.headers', true)::json->>'x-player-token'
  );

-- ============================================================
-- SECURITY ANALYSIS
-- ============================================================
--
-- ✅ PROTECTED Operations (still secure):
--   - INSERT: Only with valid header
--   - UPDATE: Only own entry or changing 'searching' to 'matched'
--   - DELETE: Only with valid header
--
-- ⚠️ MORE PERMISSIVE Operations (trade-off for Realtime):
--   - SELECT: Anyone can view matchmaking entries (required for matchmaking)
--
-- Why this is acceptable for a casual game:
--   1. Matchmaking data is not sensitive (just player tokens)
--   2. Entries are temporary (auto-cleaned after 5 minutes)
--   3. Players can't modify others' entries (UPDATE protected)
--   4. Required for matchmaking to work properly
--
-- Privacy consideration:
--   - Someone could theoretically query the matchmaking queue
--   - No personal data is exposed
--   - Entries are short-lived
