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

  useEffect(() => {
    console.log('🎮 Setting up game sync for room:', room.id)

    // Make channel name unique per client to avoid conflicts
    const playerToken = getOrCreatePlayerToken()
    const channelName = `game-${room.id}-${playerToken.slice(0, 8)}`
    console.log('📺 Channel name:', channelName)

    const syncFromRoom = (updated: Room, source: 'realtime' | 'polling') => {
      console.log(`📝 ${source} room update! updated_at:`, updated.updated_at, 'last:', lastUpdatedAt.current)

      if (updated.updated_at === lastUpdatedAt.current) {
        console.log(`🔄 Skipping ${source} update - already applied`)
        return
      }

      console.log(`✅ Syncing game state from opponent via ${source}`)
      lastUpdatedAt.current = updated.updated_at
      onRoomUpdate(updated)
      dispatch({ type: 'SYNC_STATE', payload: updated.game_state as GameState })
    }

    const clearPolling = () => {
      if (pollingRef.current) {
        window.clearInterval(pollingRef.current)
        pollingRef.current = null
      }
    }

    const startPollingFallback = () => {
      if (pollingRef.current) return

      console.warn('⚠️ Realtime unavailable, starting polling fallback')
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

        syncFromRoom(data as Room, 'polling')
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
          console.log('🔔 Room UPDATE received:', updated.id)
          syncFromRoom(updated, 'realtime')
        },
      )
      .subscribe((status, err) => {
        console.log('📡 Game sync subscription status:', status)
        if (status === 'CHANNEL_ERROR') {
          console.error('Game sync subscription error. Check Realtime settings in Supabase Dashboard')
          if (err) console.error('Subscription error details:', err)
          startPollingFallback()
        } else if (status === 'SUBSCRIBED') {
          console.log('✅ Successfully subscribed to room updates')
          clearPolling()
        } else if (status === 'TIMED_OUT' || status === 'CLOSED') {
          console.warn('⚠️ Realtime channel not active, using polling fallback')
          startPollingFallback()
        }
      })

    return () => {
      console.log('🔌 Cleaning up game sync')
      clearPolling()
      supabase.removeChannel(channel)
    }
  // Only re-subscribe when room.id changes (i.e. joining a different room).
  // dispatch (from useReducer) and onRoomUpdate are intentionally excluded:
  // including them would cause unnecessary re-subscriptions on every render.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room.id])

  // Update lastUpdatedAt when we persist (called externally)
  function markPersisted(updatedAt: string) {
    lastUpdatedAt.current = updatedAt
  }

  return { markPersisted }
}
