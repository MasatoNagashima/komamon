-- ============================================================
-- Secure Row Level Security Policies
-- ============================================================
-- This file replaces the overly permissive RLS policies
-- with proper security measures.
--
-- Apply this after schema.sql and matchmaking.sql
-- ============================================================

-- DROP OLD INSECURE POLICIES
drop policy if exists "rooms_select" on rooms;
drop policy if exists "rooms_insert" on rooms;
drop policy if exists "rooms_update" on rooms;

drop policy if exists "matchmaking_select" on matchmaking_queue;
drop policy if exists "matchmaking_insert" on matchmaking_queue;
drop policy if exists "matchmaking_update" on matchmaking_queue;
drop policy if exists "matchmaking_delete" on matchmaking_queue;

-- ============================================================
-- ROOMS TABLE - Secure Policies
-- ============================================================
-- Note: RLS policies do not have access to OLD/NEW row variables like triggers.
-- In UPDATE policies:
--   - USING clause: column names refer to existing (OLD) values
--   - WITH CHECK clause: column names refer to new (NEW) values
-- We cannot directly compare old vs new values in a single policy.
-- ============================================================

-- Players can SELECT rooms they're participating in OR rooms waiting for players
create policy "rooms_select_own_or_waiting"
  on rooms for select
  using (
    -- Allow access if player is either player1 or player2
    player1_token = current_setting('request.headers', true)::json->>'x-player-token'
    or player2_token = current_setting('request.headers', true)::json->>'x-player-token'
    -- OR allow access to rooms in 'waiting' status (so players can join)
    or status = 'waiting'
  );

-- Only allow INSERT when player token is provided and matches player1
create policy "rooms_insert_as_player1"
  on rooms for insert
  with check (
    -- Player creating room must set themselves as player1
    player1_token = current_setting('request.headers', true)::json->>'x-player-token'
    -- Player2 must be null (room just created)
    and player2_token is null
    -- Status must be 'waiting'
    and status = 'waiting'
  );

-- Only allow UPDATE by participating players
create policy "rooms_update_participants"
  on rooms for update
  using (
    -- Must be a participant (checked against OLD values)
    player1_token = current_setting('request.headers', true)::json->>'x-player-token'
    or player2_token = current_setting('request.headers', true)::json->>'x-player-token'
  )
  with check (
    -- After update, player must still be a participant (checked against NEW values)
    player1_token = current_setting('request.headers', true)::json->>'x-player-token'
    or player2_token = current_setting('request.headers', true)::json->>'x-player-token'
  );

-- No DELETE allowed (rooms are cleaned up by cron job)
-- This prevents players from deleting opponent's rooms

-- ============================================================
-- MATCHMAKING_QUEUE TABLE - Secure Policies
-- ============================================================

-- Players can only see their own queue entry and searching entries
create policy "matchmaking_select_own_or_searching"
  on matchmaking_queue for select
  using (
    player_token = current_setting('request.headers', true)::json->>'x-player-token'
    or status = 'searching'  -- Allow seeing searching entries for matchmaking
  );

-- Only allow INSERT with player's own token
create policy "matchmaking_insert_own"
  on matchmaking_queue for insert
  with check (
    player_token = current_setting('request.headers', true)::json->>'x-player-token'
    and status = 'searching'
    and room_id is null
  );

-- Only allow UPDATE of own entry
create policy "matchmaking_update_own"
  on matchmaking_queue for update
  using (
    -- Can only update if it's your entry (checked against OLD values)
    player_token = current_setting('request.headers', true)::json->>'x-player-token'
  )
  with check (
    -- After update, player_token must still match (checked against NEW values)
    player_token = current_setting('request.headers', true)::json->>'x-player-token'
  );

-- Only allow DELETE of own entry
create policy "matchmaking_delete_own"
  on matchmaking_queue for delete
  using (
    player_token = current_setting('request.headers', true)::json->>'x-player-token'
  );

-- ============================================================
-- NOTES ON REMAINING LIMITATIONS
-- ============================================================
--
-- These policies significantly improve security but have limitations:
--
-- 1. Player Token Spoofing:
--    - Tokens are stored in localStorage and can be copied
--    - An attacker who obtains a player's token can impersonate them
--    - Mitigation: Consider implementing Supabase Auth with real accounts
--
-- 2. Game State Validation:
--    - RLS cannot validate complex game logic (illegal moves, etc.)
--    - Determined cheaters could craft valid-looking but illegal game states
--    - Mitigation: Implement server-side validation via Edge Functions
--
-- 3. Limited Change Validation:
--    - RLS policies cannot compare old vs new values directly
--    - We cannot enforce strict status transitions (waiting -> playing -> finished)
--    - Players could potentially manipulate their own player_token if they want
--    - Mitigation: For critical validations, use database triggers or Edge Functions
--
-- 4. Rate Limiting:
--    - No built-in rate limiting in RLS
--    - Spamming is still possible (though harder)
--    - Mitigation: Use Supabase Edge Functions with rate limiting middleware
--
-- For production use, consider:
-- - Implementing Supabase Auth (replace localStorage tokens with real auth)
-- - Adding database triggers for stricter validation (status transitions, token immutability)
-- - Adding Edge Functions for game state validation
-- - Setting up rate limiting at the API Gateway level
--
-- ============================================================
