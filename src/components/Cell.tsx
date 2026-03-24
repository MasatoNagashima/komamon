import { Piece } from './Piece'
import type { BoardCell, GamePhase, MoveOption, Position, Piece as PieceType, PlayerNum } from '../game/types'

interface Props {
  row: number
  col: number
  cell: BoardCell
  selected: Position | null
  moves: MoveOption[]
  phase: GamePhase
  myPlayer: PlayerNum
  onClick: () => void
  onPieceInfoClick?: (piece: PieceType) => void
}

function getCellClass(
  row: number,
  col: number,
  selected: Position | null,
  moves: MoveOption[],
  phase: GamePhase,
): string {
  if (selected?.row === row && selected?.col === col) return 'cell selected'

  const move = moves.find(m => m.row === row && m.col === col)
  if (!move) return 'cell'

  if (move.swap) return 'cell swap-target'
  if (phase === 'tengu2') return 'cell tengu-move'
  if (move.capture) return 'cell valid-capture'
  return 'cell valid-move'
}

export function Cell({ row, col, cell, selected, moves, phase, myPlayer, onClick, onPieceInfoClick }: Props) {
  const className = getCellClass(row, col, selected, moves, phase)

  return (
    <div className={className} onClick={onClick}>
      {cell && (
        <Piece
          piece={cell}
          myPlayer={myPlayer}
          onInfoClick={onPieceInfoClick ? () => onPieceInfoClick(cell) : undefined}
        />
      )}
      {cell?.specialUsed && <span className="special-used-badge">済</span>}
    </div>
  )
}
