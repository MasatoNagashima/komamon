import { getFrontRowTargets } from '../game/moves'
import type { GameAction, GameState, PlayerNum } from '../game/types'

interface Props {
  gameState: GameState
  myPlayer: PlayerNum
  dispatch: (action: GameAction) => void
}

export function ActionPanel({ gameState, myPlayer, dispatch }: Props) {
  const { phase, selectedPos, turn, board, specialMode, over } = gameState
  const isMyTurn = turn === myPlayer

  if (over || !isMyTurn) return null

  if (phase === 'tengu2') {
    return (
      <div className="action-panel">
        <button className="btn-end" onClick={() => dispatch({ type: 'SKIP_TENGU2' })}>
          2回目をスキップ（ターン終了）
        </button>
      </div>
    )
  }

  if (phase === 'witch-swap') {
    return (
      <div className="action-panel">
        <button className="btn-cancel" onClick={() => dispatch({ type: 'CANCEL' })}>
          キャンセル
        </button>
      </div>
    )
  }

  if (!selectedPos) return null

  const piece = board[selectedPos.row][selectedPos.col]
  if (!piece || piece.player !== myPlayer) return null

  const buttons: React.ReactNode[] = []

  if (piece.type === 'devil' && !piece.specialUsed) {
    buttons.push(
      <button
        key="devil"
        className={specialMode ? 'btn-active' : 'btn-special'}
        onClick={() => dispatch({ type: 'TOGGLE_SPECIAL' })}
      >
        {specialMode ? '▶ 特殊移動中（戻す）' : '特殊移動（1回のみ）'}
      </button>,
    )
  }

  if (piece.type === 'angel' && !piece.specialUsed) {
    buttons.push(
      <button
        key="angel"
        className={specialMode ? 'btn-active' : 'btn-special'}
        onClick={() => dispatch({ type: 'TOGGLE_SPECIAL' })}
      >
        {specialMode ? '▶ 特殊移動中（戻す）' : '特殊移動（1回のみ）'}
      </button>,
    )
  }

  if (piece.type === 'witch') {
    buttons.push(
      <button key="witch" className="btn-special" onClick={() => dispatch({ type: 'ENTER_WITCH_SWAP' })}>
        駒交換
      </button>,
    )
  }

  if (piece.type === 'vampire' && !piece.specialUsed) {
    buttons.push(
      <button key="vampire" className="btn-special" onClick={() => dispatch({ type: 'VAMPIRE_PROTECT' })}>
        守護（2ターン無敵）
      </button>,
    )
  }

  if (piece.type === 'elf' && !piece.specialUsed) {
    buttons.push(
      <button key="elf" className="btn-special" onClick={() => dispatch({ type: 'ELF_AWAKEN' })}>
        覚醒（1ターン消費）
      </button>,
    )
  }

  if (piece.type === 'dragon') {
    const targets = getFrontRowTargets(board, selectedPos, myPlayer)
    if (targets.length > 0) {
      buttons.push(
        <button key="dragon" className="btn-special" onClick={() => dispatch({ type: 'DRAGON_FRONT_ROW' })}>
          前列一掃！
        </button>,
      )
    }
  }

  if (buttons.length === 0) return null

  return <div className="action-panel">{buttons}</div>
}
