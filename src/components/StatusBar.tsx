import type { GameState, PlayerNum, Piece } from '../game/types'

interface Props {
  gameState: GameState
  myPlayer: PlayerNum
}

function getPhaseMessage(gameState: GameState, myPlayer: PlayerNum): string {
  const isMyTurn = gameState.turn === myPlayer

  if (gameState.over) return ''

  switch (gameState.phase) {
    case 'tengu2':
      return isMyTurn
        ? '天狗：2回目の移動（取れません）/ もう一度クリックでスキップ'
        : '相手が天狗の2回目を選択中…'
    case 'witch-swap':
      return isMyTurn
        ? 'ウィッチ：交換する自分の駒を選んでください'
        : '相手がウィッチの交換先を選択中…'
    default:
      if (!isMyTurn) return '相手のターン…'
      return gameState.selectedPos ? '移動先を選んでください' : '動かす駒を選んでください'
  }
}

function getProtectedPieces(gameState: GameState): { player: PlayerNum; piece: Piece; count: number }[] {
  const protectedPieces: { player: PlayerNum; piece: Piece; count: number }[] = []

  for (let row = 0; row < gameState.board.length; row++) {
    for (let col = 0; col < gameState.board[row].length; col++) {
      const piece = gameState.board[row][col]
      if (piece && piece.protection && piece.protection > 0) {
        protectedPieces.push({ player: piece.player, piece, count: piece.protection })
      }
    }
  }

  return protectedPieces
}

export function StatusBar({ gameState, myPlayer }: Props) {
  const isMyTurn = gameState.turn === myPlayer
  const turnColor = gameState.turn === 1 ? '#FF9060' : '#7090FF'
  const protectedPieces = getProtectedPieces(gameState)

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
          {protectedPieces.length > 0 && (
            <div className="protection-status">
              {protectedPieces.map((p, idx) => (
                <span key={idx} className={`protection-indicator p${p.player}`}>
                  🛡️ {p.player === myPlayer ? '自分' : '相手'}の吸血鬼 (残り{p.count}ターン)
                </span>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
