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
      <p className="lobby-subtitle">モンスター将棋バトル</p>

      <div className="game-description">
        <p>
        　将棋をベースにした対戦ゲーム。<br />
          それぞれの駒モンが特殊なスキルを持っています。
        </p>
      </div>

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
    </div>
  )
}
