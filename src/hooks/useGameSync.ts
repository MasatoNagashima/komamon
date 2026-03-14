import { useEffect, useRef } from 'react'
import { supabase } from '../lib/supabase'
import type { GameAction, GameState, Room } from '../game/types'

interface UseGameSyncOptions {
  room: Room
  dispatch: (action: GameAction) => void
  onRoomUpdate: (room: Room) => void
}

export function useGameSync({ room, dispatch, onRoomUpdate }: UseGameSyncOptions) {
  // Track last known updated_at to avoid processing our own echoed updates
  const lastUpdatedAt = useRef(room.updated_at)

  useEffect(() => {
    const channel = supabase
      .channel(`room:${room.id}`)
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
          // Skip echoes of our own persisted updates
          if (updated.updated_at === lastUpdatedAt.current) return
          lastUpdatedAt.current = updated.updated_at
          onRoomUpdate(updated)
          dispatch({ type: 'SYNC_STATE', payload: updated.game_state as GameState })
        },
      )
      .subscribe()

    return () => {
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
