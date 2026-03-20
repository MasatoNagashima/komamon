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

  // ── dialga2 phase ──────────────────────────────────────────────────────────
  if (phase === 'dialga2') {
    return (
      <div className="action-panel">
        <button className="btn-end" onClick={() => dispatch({ type: 'SKIP_DIALGA2' })}>
          2回目をスキップ（ターン終了）
        </button>
      </div>
    )
  }

  // ── palkia-swap phase ──────────────────────────────────────────────────────
  if (phase === 'palkia-swap') {
    return (
      <div className="action-panel">
        <button className="btn-cancel" onClick={() => dispatch({ type: 'CANCEL' })}>
          キャンセル
        </button>
      </div>
    )
  }

  // ── no piece selected ──────────────────────────────────────────────────────
  if (!selectedPos) return null

  const piece = board[selectedPos.row][selectedPos.col]
  if (!piece || piece.player !== myPlayer) return null

  const buttons: React.ReactNode[] = []

  // Ho-Oh: toggle knight move
  if (piece.type === 'hooh' && !piece.specialUsed) {
    buttons.push(
      <button
        key="hooh"
        className={specialMode ? 'btn-active' : 'btn-special'}
        onClick={() => dispatch({ type: 'TOGGLE_SPECIAL' })}
      >
        {specialMode ? '▶ ナイト移動中（戻す）' : '特殊移動：ナイト（1回のみ）'}
      </button>,
    )
  }

  // Lugia: toggle king move
  if (piece.type === 'lugia' && !piece.specialUsed) {
    buttons.push(
      <button
        key="lugia"
        className={specialMode ? 'btn-active' : 'btn-special'}
        onClick={() => dispatch({ type: 'TOGGLE_SPECIAL' })}
      >
        {specialMode ? '▶ 王移動中（戻す）' : '特殊移動：王（1回のみ）'}
      </button>,
    )
  }

  // Palkia: swap mode
  if (piece.type === 'palkia') {
    buttons.push(
      <button key="palkia" className="btn-special" onClick={() => dispatch({ type: 'ENTER_PALKIA_SWAP' })}>
        駒交換
      </button>,
    )
  }

  // Giratina: protection mode
  if (piece.type === 'giratina' && !piece.specialUsed) {
    buttons.push(
      <button key="giratina" className="btn-special" onClick={() => dispatch({ type: 'GIRATINA_PROTECT' })}>
        守護（2ターン無敵）
      </button>,
    )
  }

  // Rayquaza: mega evolution
  if (piece.type === 'rayquaza' && !piece.specialUsed) {
    buttons.push(
      <button key="rayquaza" className="btn-special" onClick={() => dispatch({ type: 'RAYQUAZA_MEGA_EVOLVE' })}>
        メガ進化（1ターン消費）
      </button>,
    )
  }

  // Gyarados: front row capture
  if (piece.type === 'gyarados') {
    const targets = getFrontRowTargets(board, selectedPos, myPlayer)
    if (targets.length > 0) {
      buttons.push(
        <button key="gyarados" className="btn-special" onClick={() => dispatch({ type: 'GYARADOS_FRONT_ROW' })}>
          前列一掃！
        </button>,
      )
    }
  }

  if (buttons.length === 0) return null

  return <div className="action-panel">{buttons}</div>
}
