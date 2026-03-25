import { useEffect, useRef } from 'react'
import { supabase } from '../lib/supabase'
import { getOrCreatePlayerToken } from '../lib/playerToken'
import type { GameAction, GameState, Room } from '../game/types'

interface UseGameSyncOptions {
  room: Room
  dispatch: (action: GameAction) => void
  onRoomUpdate: (room: Room) => void
}

export function useGameSync({ room, dispatch, onRoomUpdate }: UseGameSyncOptions) {
  // Track last known updated_at to avoid processing our own echoed updates
  const lastUpdatedAt = useRef(room.updated_at)
  const pollingRef = useRef<number | null>(null)

  // Store callbacks in refs to avoid stale closures without triggering re-subscriptions
  const dispatchRef = useRef(dispatch)
  const onRoomUpdateRef = useRef(onRoomUpdate)

  // Keep refs up to date
  useEffect(() => {
    dispatchRef.current = dispatch
    onRoomUpdateRef.current = onRoomUpdate
  })

  useEffect(() => {
    // Make channel name unique per client to avoid conflicts
    const playerToken = getOrCreatePlayerToken()
    const channelName = `game-${room.id}-${playerToken.slice(0, 8)}`

    const syncFromRoom = (updated: Room) => {
      if (updated.updated_at === lastUpdatedAt.current) {
        return
      }

      lastUpdatedAt.current = updated.updated_at
      onRoomUpdateRef.current(updated)
      dispatchRef.current({ type: 'SYNC_STATE', payload: updated.game_state as GameState })
    }

    const clearPolling = () => {
      if (pollingRef.current) {
        window.clearInterval(pollingRef.current)
        pollingRef.current = null
      }
    }

    const startPollingFallback = () => {
      if (pollingRef.current) return

      console.warn('Realtime unavailable, starting polling fallback')
      pollingRef.current = window.setInterval(async () => {
        const { data, error } = await supabase
          .from('rooms')
          .select('*')
          .eq('id', room.id)
          .single()

        if (error || !data) {
          console.error('Polling fallback failed to fetch room:', room.id, error)
          return
        }

        syncFromRoom(data as Room)
      }, 1000)
    }

    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'rooms',
          filter: `id=eq.${room.id}`,
        },
        (payload) => {
          const updated = payload.new as Room
          syncFromRoom(updated)
        },
      )
      .subscribe((status, err) => {
        if (status === 'CHANNEL_ERROR') {
          console.error('Game sync subscription error. Check Realtime settings in Supabase Dashboard')
          if (err) console.error('Subscription error details:', err)
          startPollingFallback()
        } else if (status === 'SUBSCRIBED') {
          clearPolling()
        } else if (status === 'TIMED_OUT' || status === 'CLOSED') {
          console.warn('Realtime channel not active, using polling fallback')
          startPollingFallback()
        }
      })

    return () => {
      clearPolling()
      supabase.removeChannel(channel)
    }
  }, [room.id])

  // Update lastUpdatedAt when we persist (called externally)
  function markPersisted(updatedAt: string) {
    lastUpdatedAt.current = updatedAt
  }

  return { markPersisted }
}
