import { Cell } from './Cell'
import { ROWS, COLS } from '../game/constants'
import type { GameState, UIState } from '../game/types'

interface Props {
  gameState: GameState
  uiState: UIState
  onCellClick: (row: number, col: number) => void
  disabled: boolean
}

export function Board({ gameState, uiState, onCellClick, disabled }: Props) {
  return (
    <div className="board">
      {Array.from({ length: ROWS }, (_, row) => (
        <div key={row} className="board-row">
          {Array.from({ length: COLS }, (_, col) => (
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
