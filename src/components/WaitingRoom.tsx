import { useEffect } from 'react'
import { supabase } from '../lib/supabase'
import type { Room } from '../game/types'

interface Props {
  room: Room
  onOpponentJoined: (room: Room) => void
  onLeave: () => void
}

export function WaitingRoom({ room, onOpponentJoined, onLeave }: Props) {
  useEffect(() => {
    const channel = supabase
      .channel(`waiting:${room.id}`)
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
          if (updated.player2_token) {
            onOpponentJoined(updated)
          }
        },
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [room.id]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="lobby">
      <h1 className="lobby-title">駒モン</h1>
      <div className="waiting-box">
        <p>ルームを作成しました</p>
        <div className="room-code-display">
          <span className="room-code-label">ルームコード</span>
          <span className="room-code">{room.code}</span>
        </div>
        <p className="waiting-hint">このコードを相手に伝えてください</p>
        <div className="waiting-spinner">⏳ 相手を待っています…</div>
        <button className="btn-secondary" onClick={onLeave}>
          キャンセル
        </button>
      </div>
    </div>
  )
}
