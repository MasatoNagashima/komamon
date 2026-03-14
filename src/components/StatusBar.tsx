import type { GameState, PlayerNum } from '../game/types'

interface Props {
  gameState: GameState
  myPlayer: PlayerNum
}

function getPhaseMessage(gameState: GameState, myPlayer: PlayerNum): string {
  const isMyTurn = gameState.turn === myPlayer

  if (gameState.over) return ''

  switch (gameState.phase) {
    case 'dialga2':
      return isMyTurn
        ? 'ディアルガ：2回目の移動（取れません）/ もう一度クリックでスキップ'
        : '相手がディアルガの2回目を選択中…'
    case 'palkia-swap':
      return isMyTurn
        ? 'パルキア：交換する自分の駒を選んでください'
        : '相手がパルキアの交換先を選択中…'
    default:
      if (!isMyTurn) return '相手のターン…'
      return gameState.selectedPos ? '移動先を選んでください' : '動かす駒を選んでください'
  }
}

export function StatusBar({ gameState, myPlayer }: Props) {
  const isMyTurn = gameState.turn === myPlayer
  const turnColor = gameState.turn === 1 ? '#FF9060' : '#7090FF'

  return (
    <div className="status-bar">
      {gameState.over ? (
        <span style={{ color: gameState.winner === 1 ? '#FF9060' : '#7090FF', fontWeight: 'bold' }}>
          {gameState.winner === myPlayer ? '🎉 あなたの勝利！' : '😢 相手の勝利'}
        </span>
      ) : (
        <>
          <span style={{ color: turnColor, fontWeight: 'bold' }}>
            {isMyTurn ? 'あなたのターン' : '相手のターン'}
          </span>
          <span className="phase-message">{getPhaseMessage(gameState, myPlayer)}</span>
        </>
      )}
    </div>
  )
}
