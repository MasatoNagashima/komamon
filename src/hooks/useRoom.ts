import { useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { getOrCreatePlayerToken } from '../lib/playerToken'
import { createInitialGameState } from '../game/reducer'
import type { GameState, PlayerNum, Room } from '../game/types'

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ' // no I/O to avoid confusion
  return Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
}

export interface UseRoomReturn {
  room: Room | null
  myPlayer: PlayerNum | null
  loading: boolean
  error: string | null
  createRoom: () => Promise<Room | null>
  joinRoom: (code: string) => Promise<Room | null>
  joinRoomById: (roomId: string) => Promise<Room | null>
  persistGameState: (roomId: string, state: GameState) => Promise<string | null>
}

export function useRoom(): UseRoomReturn {
  const [room, setRoom] = useState<Room | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const playerToken = getOrCreatePlayerToken()

  const myPlayer: PlayerNum | null = room
    ? room.player1_token === playerToken
      ? 1
      : room.player2_token === playerToken
        ? 2
        : null
    : null

  const createRoom = useCallback(async (): Promise<Room | null> => {
    setLoading(true)
    setError(null)

    try {
      // Retry up to 3 times for code collision
      for (let attempt = 0; attempt < 3; attempt++) {
        const code = generateRoomCode()
        const { data, error: err } = await supabase
          .from('rooms')
          .insert({
            code,
            player1_token: playerToken,
            game_state: createInitialGameState(),
            status: 'waiting',
          })
          .select()
          .single()

        if (!err && data) {
          setRoom(data as Room)
          setLoading(false)
          return data as Room
        }

        // Unique constraint violation on code — try again
        if (err?.code !== '23505') {
          console.error('Failed to create room:', err)
          setError('ルームの作成に失敗しました')
          setLoading(false)
          return null
        }
      }

      console.error('Failed to create room after 3 attempts')
      setError('ルームの作成に失敗しました（再試行してください）')
      setLoading(false)
      return null
    } catch (err) {
      console.error('Unexpected error creating room:', err)
      setError('ルームの作成中に予期しないエラーが発生しました')
      setLoading(false)
      return null
    }
  }, [playerToken])

  const joinRoom = useCallback(async (code: string): Promise<Room | null> => {
    setLoading(true)
    setError(null)

    try {
      const { data: existing, error: fetchErr } = await supabase
        .from('rooms')
        .select('*')
        .eq('code', code.toUpperCase().trim())
        .single()

      if (fetchErr || !existing) {
        console.error('Room not found:', code, fetchErr)
        setError('ルームが見つかりません')
        setLoading(false)
        return null
      }

      const row = existing as Room

      if (row.player1_token === playerToken) {
        // Rejoining own room as P1 (e.g., after refresh)
        setRoom(row)
        setLoading(false)
        return row
      }

      if (row.player2_token === playerToken) {
        // Rejoining as P2
        setRoom(row)
        setLoading(false)
        return row
      }

      if (row.status !== 'waiting') {
        console.error('Room not available:', code, 'status:', row.status)
        setError('このルームはすでに対戦中か終了しています')
        setLoading(false)
        return null
      }

      const { data, error: updateErr } = await supabase
        .from('rooms')
        .update({ player2_token: playerToken, status: 'playing' })
        .eq('id', row.id)
        .select()
        .single()

      if (updateErr || !data) {
        console.error('Failed to join room:', updateErr)
        setError('ルームへの参加に失敗しました')
        setLoading(false)
        return null
      }

      const joined = data as Room
      setRoom(joined)
      setLoading(false)
      return joined
    } catch (err) {
      console.error('Unexpected error joining room:', err)
      setError('ルーム参加中に予期しないエラーが発生しました')
      setLoading(false)
      return null
    }
  }, [playerToken])

  const joinRoomById = useCallback(async (roomId: string): Promise<Room | null> => {
    setLoading(true)
    setError(null)

    try {
      const { data: existing, error: fetchErr } = await supabase
        .from('rooms')
        .select('*')
        .eq('id', roomId)
        .single()

      if (fetchErr || !existing) {
        console.error('Room not found by ID:', roomId, fetchErr)
        setError('ルームが見つかりません')
        setLoading(false)
        return null
      }

      const row = existing as Room
      setRoom(row)
      setLoading(false)
      return row
    } catch (err) {
      console.error('Unexpected error joining room by ID:', err)
      setError('ルーム取得中に予期しないエラーが発生しました')
      setLoading(false)
      return null
    }
  }, [])

  const persistGameState = useCallback(async (roomId: string, state: GameState): Promise<string | null> => {
    try {
      const { data, error } = await supabase
        .from('rooms')
        .update({
          game_state: state,
          status: state.over ? 'finished' : 'playing',
        })
        .eq('id', roomId)
        .select('updated_at')
        .single()

      if (error || !data) {
        console.error('Failed to persist game state:', roomId, error)
        return null
      }

      return data.updated_at
    } catch (err) {
      console.error('Unexpected error persisting game state:', roomId, err)
      return null
    }
  }, [])

  return { room, myPlayer, loading, error, createRoom, joinRoom, joinRoomById, persistGameState }
}
