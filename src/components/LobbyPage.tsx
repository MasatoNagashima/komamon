import { useState } from 'react'
import type { Room } from '../game/types'

interface Props {
  onRoomReady: (room: Room) => void
  onCpuGame: () => void
  onOnlineBattle: () => void
  createRoom: () => Promise<Room | null>
  joinRoom: (code: string) => Promise<Room | null>
  loading: boolean
  error: string | null
}

export function LobbyPage({ onRoomReady, onCpuGame, onOnlineBattle, createRoom, joinRoom, loading, error }: Props) {
  const [joinCode, setJoinCode] = useState('')
  const [mode, setMode] = useState<'top' | 'join'>('top')

  async function handleCreate() {
    const room = await createRoom()
    if (room) onRoomReady(room)
  }

  async function handleJoin() {
    if (joinCode.trim().length !== 4) return
    const room = await joinRoom(joinCode)
    if (room) onRoomReady(room)
  }

  return (
    <div className="lobby">
      <h1 className="lobby-title">駒モン</h1>
      <p className="lobby-subtitle">ポケモン将棋バトル</p>

      {mode === 'top' && (
        <div className="lobby-buttons">
          <button className="btn-primary btn-large" onClick={onOnlineBattle} disabled={loading}>
            オンライン対戦
          </button>
          <button className="btn-primary btn-large" onClick={onCpuGame} disabled={loading}>
            CPU対戦
          </button>
          <button className="btn-primary btn-large" onClick={handleCreate} disabled={loading}>
            {loading ? '作成中…' : 'ルームを作成'}
          </button>
          <button className="btn-secondary btn-large" onClick={() => setMode('join')} disabled={loading}>
            ルームに参加
          </button>
        </div>
      )}

      {mode === 'join' && (
        <div className="join-form">
          <p>ルームコード（4文字）を入力してください</p>
          <input
            className="code-input"
            value={joinCode}
            onChange={e => setJoinCode(e.target.value.toUpperCase())}
            maxLength={4}
            placeholder="ABCD"
            autoFocus
          />
          <div className="lobby-buttons">
            <button
              className="btn-primary"
              onClick={handleJoin}
              disabled={loading || joinCode.trim().length !== 4}
            >
              {loading ? '参加中…' : '参加する'}
            </button>
            <button className="btn-secondary" onClick={() => setMode('top')}>
              戻る
            </button>
          </div>
        </div>
      )}

      {error && <p className="error-msg">{error}</p>}

      <div className="legend">
        <h3>駒の能力</h3>
        <ul>
          <li>👑 サトシ/シゲル ― 王と同じ動き</li>
          <li>👿 デビル ― 王の動き / 1回だけナイトの動き</li>
          <li>👼 エンジェル ― ナイトの動き / 1回だけ王の動き</li>
          <li>👺 天狗 ― 王の動き・毎ターン2回移動可（駒を取った場合は即座にターン終了）</li>
          <li>🧙‍♀️ ウィッチ ― 王の動き / 自分の駒と位置を交換</li>
          <li>🐟 コイキング ― 前方1マス（敵陣2列目で進化）</li>
          <li>🐉 ギャラドス ― クイーンの動き / 目の前の列を全て取る</li>
        </ul>
      </div>
    </div>
  )
}
