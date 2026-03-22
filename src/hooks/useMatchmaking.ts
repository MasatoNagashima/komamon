import { useState, useCallback, useEffect, useRef } from 'react'
import { supabase } from '../lib/supabase'
import { getOrCreatePlayerToken } from '../lib/playerToken'
import { createInitialGameState } from '../game/reducer'
import type { Room } from '../game/types'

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
  return Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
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

        // ルームを作成 (current player is always player1 for RLS policy)
        const code = generateRoomCode()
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
          throw new Error('ルームの作成に失敗しました')
        }

        // 相手のマッチングエントリを更新
        await supabase
          .from('matchmaking_queue')
          .update({ status: 'matched', room_id: room.id })
          .eq('id', opponent.id)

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
        throw new Error('マッチングキューへの登録に失敗しました')
      }

      myEntryIdRef.current = entry.id

      // Realtime で相手からのマッチングを待つ
      const channel = supabase
        .channel(`matchmaking:${entry.id}`)
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'matchmaking_queue',
            filter: `id=eq.${entry.id}`,
          },
          async (payload) => {
            const updated = payload.new as MatchmakingEntry
            if (updated.status === 'matched' && updated.room_id) {
              // マッチング成立！
              const { data: room } = await supabase
                .from('rooms')
                .select('*')
                .eq('id', updated.room_id)
                .single()

              if (room) {
                setMatched(true)
                setMatchedRoom(room as Room)
                setSearching(false)
                await cleanup()
              }
            }
          }
        )
        .subscribe()

      channelRef.current = channel

      // 10秒のタイムアウトを設定
      searchTimeoutRef.current = setTimeout(async () => {
        setSearching(false)
        await cleanup()
        // matched が false のままなので、呼び出し側で CPU モードに切り替わる
      }, 10000)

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
