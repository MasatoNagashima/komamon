// Setup must be imported first to mock localStorage and env vars
import { TEST_PLAYER_TOKEN, hasRealSupabaseCredentials } from '../test/setup-integration'

import { describe, it, expect, afterEach } from 'bun:test'
import { supabase } from '../lib/supabase'
import { createInitialGameState } from '../game/reducer'
import type { GameState } from '../game/types'

// Skip integration tests if real Supabase credentials are not available
const describeOrSkip = hasRealSupabaseCredentials ? describe : describe.skip

if (!hasRealSupabaseCredentials) {
  console.log('⏭️  Skipping integration tests - Supabase credentials not configured')
  console.log('   To run integration tests locally, set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY')
}

// Integration tests - these hit the real Supabase instance
// Test data will be created and cleaned up automatically
// These tests are skipped in CI unless Supabase credentials are configured

describeOrSkip('Online Matchmaking Integration Tests', () => {
  const createdRoomIds: string[] = []
  const createdQueueIds: string[] = []

  afterEach(async () => {
    // Clean up test data
    if (createdRoomIds.length > 0) {
      await supabase.from('rooms').delete().in('id', createdRoomIds)
      createdRoomIds.length = 0
    }
    if (createdQueueIds.length > 0) {
      await supabase.from('matchmaking_queue').delete().in('id', createdQueueIds)
      createdQueueIds.length = 0
    }
  })

  it('オンラインマッチできること - Should successfully create a matched room', async () => {
    const player2Token = 'test-player-2-' + Date.now()
    const roomCode = (Math.random().toString(36).substring(2, 6) + 'XXXX').substring(0, 4).toUpperCase()

    // Create a room simulating successful matchmaking
    // player1_token must match the header token for RLS policy
    const { data: room, error } = await supabase
      .from('rooms')
      .insert({
        code: roomCode,
        player1_token: TEST_PLAYER_TOKEN,
        player2_token: player2Token,
        game_state: createInitialGameState(),
        status: 'playing',
      })
      .select()
      .single()

    expect(error).toBeNull()
    expect(room).toBeTruthy()
    expect(room?.status).toBe('playing')
    expect(room?.player1_token).toBe(TEST_PLAYER_TOKEN)
    expect(room?.player2_token).toBe(player2Token)

    if (room) {
      createdRoomIds.push(room.id)
    }
  })

  it('オンラインマッチで自分のプレイがDBに送ることができること - Should persist game state to DB', async () => {
    const playerToken = TEST_PLAYER_TOKEN
    const roomCode = (Math.random().toString(36).substring(2, 6) + 'XXXX').substring(0, 4).toUpperCase()

    // Create a room
    const { data: room, error: createError } = await supabase
      .from('rooms')
      .insert({
        code: roomCode,
        player1_token: playerToken,
        player2_token: 'opponent-' + Date.now(),
        game_state: createInitialGameState(),
        status: 'playing',
      })
      .select()
      .single()

    expect(createError).toBeNull()
    expect(room).toBeTruthy()

    if (room) {
      createdRoomIds.push(room.id)

      // Simulate a game state change
      const newState: GameState = {
        ...room.game_state,
        turn: 2, // Switch turn
      }

      // Persist to DB
      const { data: updated, error: updateError } = await supabase
        .from('rooms')
        .update({ game_state: newState })
        .eq('id', room.id)
        .select()
        .single()

      expect(updateError).toBeNull()
      expect(updated).toBeTruthy()

      // Verify data was written to DB
      const { data: fetchedRoom } = await supabase
        .from('rooms')
        .select('*')
        .eq('id', room.id)
        .single()

      expect(fetchedRoom).toBeTruthy()
      expect(fetchedRoom?.game_state.turn).toBe(2)
    }
  })

  it('オンラインマッチで相手がプレイ後にデータ取得できること - Should receive opponent updates', async () => {
    const player1Token = TEST_PLAYER_TOKEN
    const player2Token = 'test-player-2-' + Date.now()
    const roomCode = (Math.random().toString(36).substring(2, 6) + 'XXXX').substring(0, 4).toUpperCase()

    // Create a room with both players
    const { data: room, error: createError } = await supabase
      .from('rooms')
      .insert({
        code: roomCode,
        player1_token: player1Token,
        player2_token: player2Token,
        game_state: createInitialGameState(),
        status: 'playing',
      })
      .select()
      .single()

    expect(createError).toBeNull()
    expect(room).toBeTruthy()

    if (room) {
      createdRoomIds.push(room.id)

      // Player 2 makes a move (update game state)
      const newState: GameState = {
        ...room.game_state,
        turn: 2,
      }

      const { error: updateError } = await supabase
        .from('rooms')
        .update({ game_state: newState })
        .eq('id', room.id)

      expect(updateError).toBeNull()

      // Player 1 should be able to fetch the updated state
      const { data: updatedRoom } = await supabase
        .from('rooms')
        .select('*')
        .eq('id', room.id)
        .single()

      expect(updatedRoom).toBeTruthy()
      expect(updatedRoom?.game_state.turn).toBe(2)
    }
  })
})

describeOrSkip('Room Match Integration Tests', () => {
  const createdRoomIds: string[] = []

  afterEach(async () => {
    // Clean up test data
    if (createdRoomIds.length > 0) {
      await supabase.from('rooms').delete().in('id', createdRoomIds)
      createdRoomIds.length = 0
    }
  })

  it('ルームマッチできること - Should create and join room successfully', async () => {
    const player1Token = TEST_PLAYER_TOKEN
    const roomCode = (Math.random().toString(36).substring(2, 6) + 'XXXX').substring(0, 4).toUpperCase()

    // Player 1 creates a room
    const { data: room, error: createError } = await supabase
      .from('rooms')
      .insert({
        code: roomCode,
        player1_token: player1Token,
        game_state: createInitialGameState(),
        status: 'waiting',
      })
      .select()
      .single()

    expect(createError).toBeNull()
    expect(room).toBeTruthy()
    expect(room?.status).toBe('waiting')
    expect(room?.code).toBe(roomCode)

    if (room) {
      createdRoomIds.push(room.id)

      // Player 2 joins the room
      const player2Token = 'test-player-2-' + Date.now()
      const { data: joinedRoom, error: joinError } = await supabase
        .from('rooms')
        .update({ player2_token: player2Token, status: 'playing' })
        .eq('id', room.id)
        .select()
        .single()

      expect(joinError).toBeNull()
      expect(joinedRoom).toBeTruthy()
      expect(joinedRoom?.status).toBe('playing')
      expect(joinedRoom?.player2_token).toBe(player2Token)
    }
  })

  it('ルームマッチで自分のプレイがDBに送ることができること - Should persist own moves to DB', async () => {
    const playerToken = TEST_PLAYER_TOKEN
    const roomCode = (Math.random().toString(36).substring(2, 6) + 'XXXX').substring(0, 4).toUpperCase()

    // Create a room
    const { data: room, error: createError } = await supabase
      .from('rooms')
      .insert({
        code: roomCode,
        player1_token: playerToken,
        game_state: createInitialGameState(),
        status: 'waiting',
      })
      .select()
      .single()

    expect(createError).toBeNull()
    expect(room).toBeTruthy()

    if (room) {
      createdRoomIds.push(room.id)

      // Make a move (change game state)
      const newState: GameState = {
        ...room.game_state,
        turn: 2,
      }

      // Persist to DB
      const { data: updated, error: updateError } = await supabase
        .from('rooms')
        .update({ game_state: newState })
        .eq('id', room.id)
        .select('updated_at')
        .single()

      expect(updateError).toBeNull()
      expect(updated).toBeTruthy()
      expect(updated?.updated_at).toBeTruthy()

      // Verify it was written
      const { data: fetchedRoom } = await supabase
        .from('rooms')
        .select('game_state')
        .eq('id', room.id)
        .single()

      expect(fetchedRoom?.game_state.turn).toBe(2)
    }
  })

  it('ルームマッチで相手がプレイ後にデータ取得できること - Should fetch opponent moves from DB', async () => {
    const player1Token = TEST_PLAYER_TOKEN
    const player2Token = 'test-player-2-' + Date.now()
    const roomCode = (Math.random().toString(36).substring(2, 6) + 'XXXX').substring(0, 4).toUpperCase()

    // Player 1 creates room
    const { data: room, error: createError } = await supabase
      .from('rooms')
      .insert({
        code: roomCode,
        player1_token: player1Token,
        game_state: createInitialGameState(),
        status: 'waiting',
      })
      .select()
      .single()

    expect(createError).toBeNull()
    expect(room).toBeTruthy()

    if (room) {
      createdRoomIds.push(room.id)

      // Player 2 joins
      const { data: joinedRoom, error: joinError } = await supabase
        .from('rooms')
        .update({ player2_token: player2Token, status: 'playing' })
        .eq('id', room.id)
        .select()
        .single()

      expect(joinError).toBeNull()
      expect(joinedRoom).toBeTruthy()

      // Player 1 makes a move
      const newState: GameState = {
        ...room.game_state,
        turn: 2,
      }
      const { error: updateError } = await supabase
        .from('rooms')
        .update({ game_state: newState })
        .eq('id', room.id)

      expect(updateError).toBeNull()

      // Player 2 fetches the updated state
      const { data: refetchedRoom } = await supabase
        .from('rooms')
        .select('*')
        .eq('id', room.id)
        .single()

      expect(refetchedRoom).toBeTruthy()
      expect(refetchedRoom?.game_state.turn).toBe(2)
    }
  })
})
