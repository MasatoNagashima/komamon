import type { PlayerNum } from '../game/types'

interface Props {
  winner: PlayerNum
  myPlayer: PlayerNum
  onRematch: () => void
}

export function GameOverOverlay({ winner, myPlayer, onRematch }: Props) {
  const isWinner = winner === myPlayer
  const winnerName = winner === 1 ? 'キング1' : 'キング2'
  const color = winner === 1 ? '#FF9060' : '#7090FF'

  return (
    <div className="overlay">
      <div className="game-over-box">
        <h2 style={{ color }}>{isWinner ? '🎉 あなたの勝利！' : '😢 あなたの負け'}</h2>
        <p style={{ color }}>{winnerName}の勝ち！</p>
        <button className="btn-end" onClick={onRematch}>
          もう一度遊ぶ
        </button>
      </div>
    </div>
  )
}
