#!/usr/bin/env bun
/**
 * Test script to verify Supabase Realtime is working correctly
 *
 * Usage: bun run scripts/test-realtime.ts
 *
 * This will:
 * 1. Create a test room
 * 2. Subscribe to updates
 * 3. Update the room
 * 4. Verify the update is received via Realtime
 * 5. Clean up test data
 */

import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.VITE_SUPABASE_URL
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ Missing environment variables!')
  console.error('Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY')
  process.exit(1)
}

const testToken = 'test-realtime-' + Date.now()

const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  global: {
    headers: {
      'x-player-token': testToken
    }
  }
})

console.log('🔧 Testing Supabase Realtime setup...\n')

async function testRealtime() {
  let roomId: string | null = null
  let subscriptionWorked = false

  try {
    // Step 1: Create a test room
    console.log('1️⃣ Creating test room...')
    const roomCode = Math.random().toString(36).substring(2, 6).toUpperCase()
    const { data: room, error: createError } = await supabase
      .from('rooms')
      .insert({
        code: roomCode,
        player1_token: testToken,
        player2_token: 'opponent-' + Date.now(),
        game_state: {
          board: Array(6).fill(null).map(() => Array(5).fill(null)),
          turn: 1,
          phase: 'select',
          specialMode: false,
          selectedPos: null,
          captured: { 1: [], 2: [] },
          dropPiece: null,
          revivals: { 1: [], 2: [] },
          revivePiece: null,
          over: false,
          winner: null,
        },
        status: 'playing',
      })
      .select()
      .single()

    if (createError || !room) {
      console.error('❌ Failed to create room:', createError)
      return false
    }

    roomId = room.id
    console.log('✅ Room created:', roomId)

    // Step 2: Set up subscription
    console.log('\n2️⃣ Setting up Realtime subscription...')
    const channel = supabase
      .channel(`test-${roomId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'rooms',
          filter: `id=eq.${roomId}`,
        },
        (payload) => {
          console.log('✅ Realtime update received!')
          console.log('   Updated room:', payload.new)
          subscriptionWorked = true
        }
      )
      .subscribe((status) => {
        console.log('📡 Subscription status:', status)
      })

    // Wait for subscription to be established
    await new Promise(resolve => setTimeout(resolve, 2000))

    // Step 3: Update the room
    console.log('\n3️⃣ Updating room to trigger Realtime...')
    const { error: updateError } = await supabase
      .from('rooms')
      .update({
        game_state: {
          ...room.game_state,
          turn: 2,
        }
      })
      .eq('id', roomId)

    if (updateError) {
      console.error('❌ Failed to update room:', updateError)
      await supabase.removeChannel(channel)
      return false
    }

    console.log('✅ Room updated')

    // Wait for Realtime update
    console.log('\n4️⃣ Waiting for Realtime update (5 seconds)...')
    await new Promise(resolve => setTimeout(resolve, 5000))

    // Clean up
    await supabase.removeChannel(channel)

    // Step 4: Verify
    if (subscriptionWorked) {
      console.log('\n✅ SUCCESS! Realtime is working correctly.')
      return true
    } else {
      console.log('\n❌ FAILED! No Realtime update received.')
      console.log('\nPossible issues:')
      console.log('1. Realtime is not enabled for the rooms table')
      console.log('2. RLS policies are blocking the subscription')
      console.log('3. Realtime replication is not configured')
      console.log('\nTo fix:')
      console.log('1. Go to Supabase Dashboard → Database → Replication')
      console.log('2. Enable replication for the "rooms" table')
      console.log('3. Verify RLS policies allow SELECT for participants')
      return false
    }

  } finally {
    // Clean up test room
    if (roomId) {
      console.log('\n5️⃣ Cleaning up test room...')
      await supabase.from('rooms').delete().eq('id', roomId)
      console.log('✅ Cleanup complete')
    }
  }
}

// Run the test
testRealtime()
  .then((success) => {
    process.exit(success ? 0 : 1)
  })
  .catch((error) => {
    console.error('❌ Test failed with error:', error)
    process.exit(1)
  })
