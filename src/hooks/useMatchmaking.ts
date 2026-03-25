import { useState, useCallback, useEffect, useRef } from 'react'
import { supabase } from '../lib/supabase'
import { getOrCreatePlayerToken } from '../lib/playerToken'
import { createInitialGameState } from '../game/reducer'
import type { Room } from '../game/types'

// Matchmaking configuration constants
const MATCHMAKING_TIMEOUT_MS = 10_000 // 10 seconds to find opponent before fallback to CPU
const MATCHMAKING_CLEANUP_DELAY_MS = 5_000 // 5 second delay before cleaning up opponent's entry
const ROOM_CODE_LENGTH = 4 // Length of generated room codes

interface MatchmakingEntry {
  id: string
  player_token: string
  room_id: string | null
  status: 'searching' | 'matched' | 'expired'
  created_at: string
  updated_at: string
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
  return Array.from({ length: ROOM_CODE_LENGTH }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
}

export function useMatchmaking() {
  const [searching, setSearching] = useState(false)
  const [matched, setMatched] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [matchedRoom, setMatchedRoom] = useState<Room | null>(null)

  const playerToken = getOrCreatePlayerToken()
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null)
  const myEntryIdRef = useRef<string | null>(null)

  const cleanup = useCallback(async () => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current)
      searchTimeoutRef.current = null
    }
    if (channelRef.current) {
      await supabase.removeChannel(channelRef.current)
      channelRef.current = null
    }
    if (myEntryIdRef.current) {
      await supabase
        .from('matchmaking_queue')
        .delete()
        .eq('id', myEntryIdRef.current)
      myEntryIdRef.current = null
    }
  }, [])

  const startMatchmaking = useCallback(async (): Promise<Room | null> => {
    setSearching(true)
    setMatched(false)
    setError(null)
    setMatchedRoom(null)

    try {
      // 既存のエントリをクリーンアップ
      await supabase
        .from('matchmaking_queue')
        .delete()
        .eq('player_token', playerToken)

      // マッチング可能な相手を探す
      const { data: opponents } = await supabase
        .from('matchmaking_queue')
        .select('*')
        .eq('status', 'searching')
        .is('room_id', null)
        .neq('player_token', playerToken)
        .order('created_at', { ascending: true })
        .limit(1)

      if (opponents && opponents.length > 0) {
        // 相手が見つかった - ルームを作成してマッチング成立
        const opponent = opponents[0] as MatchmakingEntry
        console.log('🎯 Found opponent:', opponent.id)

        // ルームを作成 (current player is always player1 for RLS policy)
        const code = generateRoomCode()
        console.log('🏗️ Creating room with code:', code)
        const { data: room, error: roomErr } = await supabase
          .from('rooms')
          .insert({
            code,
            player1_token: playerToken,
            player2_token: opponent.player_token,
            game_state: createInitialGameState(),
            status: 'playing',
          })
          .select()
          .single()

        if (roomErr || !room) {
          console.error('Room creation failed:', roomErr)
          setError('ルームの作成に失敗しました')
          setSearching(false)
          return null
        }
        console.log('✅ Room created:', room.id)

        // 相手のマッチングエントリを更新
        console.log('📤 Updating opponent entry:', opponent.id, '→ matched with room:', room.id)
        const { error: updateErr } = await supabase
          .from('matchmaking_queue')
          .update({ status: 'matched', room_id: room.id })
          .eq('id', opponent.id)

        if (updateErr) {
          console.error('Failed to update opponent entry:', updateErr)
        } else {
          console.log('✅ Opponent entry updated successfully')
        }

        // Clean up opponent's entry after a short delay to ensure they received the update
        setTimeout(async () => {
          console.log('🧹 Cleaning up opponent matchmaking entry:', opponent.id)
          await supabase
            .from('matchmaking_queue')
            .delete()
            .eq('id', opponent.id)
        }, MATCHMAKING_CLEANUP_DELAY_MS)

        console.log('🎮 Player 2 entering game immediately')
        setMatched(true)
        setMatchedRoom(room as Room)
        setSearching(false)
        return room as Room
      }

      // 相手が見つからない - キューに追加して待機
      const { data: entry, error: entryErr } = await supabase
        .from('matchmaking_queue')
        .insert({
          player_token: playerToken,
          status: 'searching',
        })
        .select()
        .single()

      if (entryErr || !entry) {
        console.error('Failed to register in matchmaking queue:', entryErr)
        setError('マッチングキューへの登録に失敗しました')
        setSearching(false)
        return null
      }

      myEntryIdRef.current = entry.id
      console.log('📌 Created matchmaking entry:', entry.id)
      console.log('👂 Setting up Realtime subscription...')

      // Realtime で相手からのマッチングを待つ
      const channel = supabase
        .channel(`matchmaking-${entry.id}`)
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'matchmaking_queue',
            filter: `id=eq.${entry.id}`,
          },
          async (payload) => {
            console.log('🔔 Matchmaking UPDATE received:', payload)
            const updated = payload.new as MatchmakingEntry
            console.log('📝 Updated entry:', updated)
            console.log('✅ Status check:', updated.status === 'matched', 'Room ID:', updated.room_id)

            if (updated.status === 'matched' && updated.room_id) {
              console.log('🎉 Match confirmed! Fetching room...')
              // マッチング成立！
              // Clear timeout first to prevent CPU fallback
              if (searchTimeoutRef.current) {
                clearTimeout(searchTimeoutRef.current)
                searchTimeoutRef.current = null
                console.log('⏰ Timeout cleared')
              }

              const { data: room, error: roomError } = await supabase
                .from('rooms')
                .select('*')
                .eq('id', updated.room_id)
                .single()

              console.log('🏠 Room fetch result:', { room: !!room, error: roomError })

              if (room) {
                console.log('✨ Setting matched state with room:', room.code)
                setMatched(true)
                setMatchedRoom(room as Room)
                setSearching(false)
                await cleanup()
              } else {
                console.error('Failed to fetch room:', roomError)
              }
            } else {
              console.log('⏭️ Skipping - not a match or no room_id')
            }
          }
        )
        .subscribe((status) => {
          console.log('📡 Matchmaking subscription status:', status)
          if (status === 'SUBSCRIBED') {
            console.log('✅ Subscription active! Listening for updates on entry:', entry.id)
          } else if (status === 'CHANNEL_ERROR') {
            console.error('Matchmaking subscription error')
          } else if (status === 'CLOSED') {
            console.log('🔌 Subscription closed')
          }
        })

      channelRef.current = channel
      console.log('💾 Channel reference stored')

      // Set timeout for matchmaking
      searchTimeoutRef.current = setTimeout(async () => {
        setSearching(false)
        await cleanup()
        // matched が false のままなので、呼び出し側で CPU モードに切り替わる
      }, MATCHMAKING_TIMEOUT_MS)

      return null
    } catch (err) {
      setError(err instanceof Error ? err.message : 'マッチングに失敗しました')
      setSearching(false)
      await cleanup()
      return null
    }
  }, [playerToken, cleanup])

  const cancelMatchmaking = useCallback(async () => {
    setSearching(false)
    await cleanup()
  }, [cleanup])

  useEffect(() => {
    return () => {
      cleanup()
    }
  }, [cleanup])

  return {
    searching,
    matched,
    matchedRoom,
    error,
    startMatchmaking,
    cancelMatchmaking,
  }
}
