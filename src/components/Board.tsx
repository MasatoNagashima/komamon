import { Cell } from './Cell'
import { ROWS, COLS } from '../game/constants'
import type { GameState, PlayerNum, UIState } from '../game/types'

interface Props {
  gameState: GameState
  uiState: UIState
  myPlayer: PlayerNum
  onCellClick: (row: number, col: number) => void
  disabled: boolean
}

export function Board({ gameState, uiState, myPlayer, onCellClick, disabled }: Props) {
  const rows = Array.from({ length: ROWS }, (_, i) => i)
  const cols = Array.from({ length: COLS }, (_, i) => i)
  // Player 2 sees a 180° rotated board so their pieces appear at the bottom
  if (myPlayer === 2) {
    rows.reverse()
    cols.reverse()
  }

  return (
    <div className="board">
      {rows.map(row => (
        <div key={row} className="board-row">
          {cols.map(col => (
            <Cell
              key={col}
              row={row}
              col={col}
              cell={gameState.board[row][col]}
              selected={uiState.selected}
              moves={uiState.moves}
              phase={gameState.phase}
              onClick={disabled ? () => {} : () => onCellClick(row, col)}
            />
          ))}
        </div>
      ))}
    </div>
  )
}
